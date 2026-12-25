const db = require('../config/db');
const { generateCode } = require('../utils/helpers');
const { getOrCreateGuestUserId } = require('../utils/guestUser');

exports.createReport = async (req, res) => {
  try {
    const { title, building, room, category_id, priority, description } = req.body;

    if (!title || !building || !category_id || !description) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ các thông tin bắt buộc!' });
    }
    const userId = req.user ? req.user.id : await getOrCreateGuestUserId();

    let [loc] = await db.query('SELECT id FROM locations WHERE building = ? AND room = ?', [building, room || 'N/A']);
    let locationId;
    if (loc.length > 0) {
      locationId = loc[0].id;
    } else {
      const [newLoc] = await db.query(
        'INSERT INTO locations (campus, building, room) VALUES (?, ?, ?)',
        ['Khuôn viên trường', building, room || 'N/A']
      );
      locationId = newLoc.insertId;
    }

    const code = generateCode();
    const [reportResult] = await db.query(
      `INSERT INTO reports (code, user_id, category_id, location_id, title, description, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'received')`,
      [code, userId, category_id, locationId, title, description, priority || 'medium']
    );

    const reportId = reportResult.insertId;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await db.query(
          'INSERT INTO report_images (report_id, image_path, image_type) VALUES (?, ?, ?)',
          [reportId, `/uploads/${file.filename}`, 'evidence']
        );
      }
    }

    await db.query(
      'INSERT INTO report_history (report_id, actor_id, action, new_status, note) VALUES (?, ?, ?, ?, ?)',
      [reportId, userId, 'Tạo phản ánh', 'received', 'Người dùng đã gửi thông tin phản ánh sự cố']
    );

    res.status(201).json({ success: true, message: 'Gửi phản ánh thành công!', code, reportId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Lỗi ghi nhận phản ánh vào CSDL!' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const [categories] = await db.query(
      "SELECT id, name, description FROM categories WHERE status = 'active' ORDER BY name"
    );
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Không thể truy xuất danh mục sự cố!' });
  }
};

exports.getLocations = async (req, res) => {
  try {
    const [locations] = await db.query(
      'SELECT id, campus, building, room, description FROM locations ORDER BY campus, building, room'
    );
    res.json({ success: true, data: locations });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Không thể truy xuất vị trí!' });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const ownReportsOnly = req.query.mine === 'true';
    if (ownReportsOnly && !req.user) {
      return res.status(401).json({ success: false, message: 'Đăng nhập để xem lịch sử cá nhân.' });
    }
    const query = `
      SELECT 
        r.id, r.code, r.title, r.description, r.status, r.priority, r.created_at,
        u.fullname AS sender_name, u.role AS sender_role,
        c.name AS category_name,
        l.building, l.room,
        CONCAT(l.building, ' - ', l.room) AS location_display,
        tech.fullname AS tech_name,
        a.technician_id
      FROM reports r
      JOIN users u ON r.user_id = u.id
      JOIN categories c ON r.category_id = c.id
      JOIN locations l ON r.location_id = l.id
      LEFT JOIN assignments a ON r.id = a.report_id
      LEFT JOIN users tech ON a.technician_id = tech.id
      ${ownReportsOnly ? 'WHERE r.user_id = ?' : ''}
      ORDER BY r.created_at DESC
    `;
    const [reports] = await db.query(query, ownReportsOnly ? [req.user.id] : []);
    const [images] = await db.query('SELECT report_id, image_path FROM report_images ORDER BY id ASC');
    const imagesByReport = new Map();
    for (const row of images) {
      if (!imagesByReport.has(row.report_id)) {
        imagesByReport.set(row.report_id, []);
      }
      imagesByReport.get(row.report_id).push(row.image_path);
    }
    const data = reports.map(report => ({
      ...report,
      images: imagesByReport.get(report.id) || []
    }));
    res.json({ success: true, data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Không thể truy xuất dữ liệu phản ánh!' });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    const [reports] = await db.query(
      `SELECT r.*, c.name AS category_name, l.building, l.room, u.fullname AS sender_name
       FROM reports r
       JOIN categories c ON r.category_id = c.id
       JOIN locations l ON r.location_id = l.id
       JOIN users u ON r.user_id = u.id
       WHERE r.id = ? OR r.code = ?`,
      [id, id]
    );

    if (reports.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự cố này!' });
    }

    const report = reports[0];
    const [images] = await db.query('SELECT * FROM report_images WHERE report_id = ?', [report.id]);
    const [history] = await db.query(
      `SELECT h.*, u.fullname AS actor_name FROM report_history h 
       JOIN users u ON h.actor_id = u.id WHERE h.report_id = ? ORDER BY h.created_at DESC`,
      [report.id]
    );

    res.json({ success: true, data: { ...report, images, history } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Lỗi tải chi tiết phản ánh!' });
  }
};