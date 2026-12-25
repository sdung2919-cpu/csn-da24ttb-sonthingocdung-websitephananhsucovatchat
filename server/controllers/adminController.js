const db = require('../config/db');
const { sendAssignmentEmail } = require('../mailer');

const PRIORITY_MAP = {
  'thấp': 'low',
  low: 'low',
  'bình thường': 'medium',
  medium: 'medium',
  'cao': 'high',
  high: 'high',
  'khẩn cấp': 'urgent',
  urgent: 'urgent'
};

const STATUS_MAP = {
  'tiếp nhận': 'received',
  'chờ duyệt': 'received',
  'chờ xử lý': 'received',
  received: 'received',
  pending: 'received',
  'đã phân công': 'assigned',
  assigned: 'assigned',
  'đang xử lý': 'in_progress',
  in_progress: 'in_progress',
  'in progress': 'in_progress',
  'hoàn thành': 'completed',
  'đã hoàn thành': 'completed',
  completed: 'completed',
  complete: 'completed',
  'từ chối': 'rejected',
  rejected: 'rejected'
};

function normalizePriority(value) {
  return PRIORITY_MAP[String(value || '').trim().toLowerCase()] || null;
}

function normalizeStatus(value) {
  return STATUS_MAP[String(value || '').trim().toLowerCase()] || null;
}

async function notifyAssignedTechnician(reportId, technicianId) {
  if (!technicianId) {
    return { emailSent: false, emailNote: '' };
  }

  try {
    const [techRows] = await db.query(
      'SELECT id, fullname, email FROM users WHERE id = ? LIMIT 1',
      [technicianId]
    );
    if (!techRows.length) {
      return { emailSent: false, emailNote: 'Không tìm thấy thông tin kỹ thuật viên.' };
    }

    const [reportRows] = await db.query(
      `SELECT r.id, r.code, r.title, r.description, r.priority, r.created_at,
              c.name AS category_name,
              CONCAT(
                COALESCE(l.building, ''),
                CASE WHEN l.room IS NOT NULL AND l.room <> '' THEN CONCAT(' - ', l.room) ELSE '' END
              ) AS location_display
       FROM reports r
       LEFT JOIN categories c ON r.category_id = c.id
       LEFT JOIN locations l ON r.location_id = l.id
       WHERE r.id = ?
       LIMIT 1`,
      [reportId]
    );

    if (!reportRows.length) {
      return { emailSent: false, emailNote: 'Không tìm thấy dữ liệu sự cố để gửi email.' };
    }

    return await sendAssignmentEmail({
      technician: techRows[0],
      report: reportRows[0]
    });
  } catch (error) {
    console.error('Lỗi chuẩn bị dữ liệu gửi email phân công:', error);
    return { emailSent: false, emailNote: 'Không thể gửi email thông báo kỹ thuật viên.' };
  }
}

exports.getStats = async (req, res) => {
  try {
    const [total] = await db.query('SELECT COUNT(*) AS count FROM reports');
    const [received] = await db.query("SELECT COUNT(*) AS count FROM reports WHERE status = 'received'");
    const [inProgress] = await db.query("SELECT COUNT(*) AS count FROM reports WHERE status IN ('assigned', 'in_progress')");
    const [completed] = await db.query("SELECT COUNT(*) AS count FROM reports WHERE status = 'completed'");

    res.json({
      success: true,
      data: {
        total: total[0].count,
        received: received[0].count,
        inProgress: inProgress[0].count,
        completed: completed[0].count
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi máy chủ khi lấy dữ liệu thống kê!' });
  }
};

exports.getReports = async (req, res) => {
  try {
    const [reports] = await db.query(`
      SELECT
        r.id,
        r.code,
        r.title,
        r.description,
        r.priority,
        r.status,
        r.deadline,
        r.created_at,
        r.updated_at,
        r.category_id,
        c.name AS category_name,
        l.campus,
        l.building,
        l.room,
        CONCAT(l.building, ' - ', l.room) AS location_display,
        u.fullname AS sender_name,
        u.role AS sender_role,
        a.technician_id,
        tech.fullname AS tech_name
      FROM reports r
      JOIN users u ON r.user_id = u.id
      JOIN categories c ON r.category_id = c.id
      JOIN locations l ON r.location_id = l.id
      LEFT JOIN assignments a ON r.id = a.report_id
      LEFT JOIN users tech ON a.technician_id = tech.id
      ORDER BY r.created_at DESC, r.id DESC
    `);

    const [images] = await db.query(
      'SELECT report_id, image_path FROM report_images ORDER BY id ASC'
    );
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Không thể tải danh sách phản ánh quản trị!' });
  }
};

exports.updateReport = async (req, res) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return res.status(400).json({ success: false, message: 'Mã phiếu phản ánh không hợp lệ!' });
    }

    const [existingRows] = await db.query(
      `SELECT r.id, r.category_id, r.priority, r.status, a.technician_id
       FROM reports r
       LEFT JOIN assignments a ON r.id = a.report_id
       WHERE r.id = ?
       LIMIT 1`,
      [reportId]
    );
    if (!existingRows.length) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu phản ánh!' });
    }
    const existing = existingRows[0];

    let nextCategoryId = existing.category_id;
    if (req.body.category_id !== undefined && req.body.category_id !== '') {
      nextCategoryId = Number(req.body.category_id);
    } else if (typeof req.body.category === 'string' && req.body.category.trim()) {
      const [catRows] = await db.query('SELECT id FROM categories WHERE name = ? LIMIT 1', [req.body.category.trim()]);
      if (catRows.length) nextCategoryId = catRows[0].id;
    }

    const nextPriority = req.body.priority !== undefined
      ? (normalizePriority(req.body.priority) || existing.priority)
      : existing.priority;

    const nextStatus = req.body.status !== undefined
      ? (normalizeStatus(req.body.status) || existing.status)
      : existing.status;

    await db.query(
      'UPDATE reports SET category_id = ?, priority = ?, status = ? WHERE id = ?',
      [nextCategoryId, nextPriority, nextStatus, reportId]
    );

    let nextTechId = existing.technician_id;
    if (req.body.technician_id !== undefined) {
      nextTechId = req.body.technician_id ? Number(req.body.technician_id) : null;
    } else if (req.body.technician !== undefined) {
      const techName = String(req.body.technician || '').trim();
      if (!techName) {
        nextTechId = null;
      } else {
        const [techRows] = await db.query(
          "SELECT id FROM users WHERE role = 'technician' AND fullname = ? LIMIT 1",
          [techName]
        );
        if (techRows.length) {
          nextTechId = techRows[0].id;
        } else {
          const baseName = techName.replace(/\s*\([^)]*\)\s*$/, '').trim();
          if (baseName) {
            const [fallbackRows] = await db.query(
              "SELECT id FROM users WHERE role = 'technician' AND (fullname = ? OR fullname LIKE CONCAT(?, ' (%')) LIMIT 1",
              [baseName, baseName]
            );
            if (fallbackRows.length) nextTechId = fallbackRows[0].id;
          }
        }
      }
    }

    const adminId = req.user.id;
    const techChanged = (nextTechId || null) !== (existing.technician_id || null);
    if (techChanged) {
      if (nextTechId) {
        const [assignRows] = await db.query('SELECT id FROM assignments WHERE report_id = ?', [reportId]);
        if (assignRows.length) {
          await db.query(
            'UPDATE assignments SET technician_id = ?, assigned_by = ? WHERE report_id = ?',
            [nextTechId, adminId, reportId]
          );
        } else {
          await db.query(
            'INSERT INTO assignments (report_id, technician_id, assigned_by, note) VALUES (?, ?, ?, ?)',
            [reportId, nextTechId, adminId, 'Phân công bởi quản trị viên']
          );
        }
      } else {
        await db.query('DELETE FROM assignments WHERE report_id = ?', [reportId]);
      }
    }

    if (nextStatus !== existing.status || techChanged) {
      const action = techChanged && nextTechId ? 'Cập nhật và phân công kỹ thuật viên' : 'Cập nhật trạng thái';
      const note = req.body.note || 'Cập nhật bởi quản trị viên.';
      await db.query(
        'INSERT INTO report_history (report_id, actor_id, action, old_status, new_status, note) VALUES (?, ?, ?, ?, ?, ?)',
        [reportId, adminId, action, existing.status, nextStatus, note]
      );
    }

    const mailResult = techChanged && nextTechId
      ? await notifyAssignedTechnician(reportId, nextTechId)
      : { emailSent: false, emailNote: '' };

    res.json({
      success: true,
      message: 'Đã lưu cập nhật phản ánh!',
      emailSent: mailResult.emailSent,
      emailNote: mailResult.emailNote
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật phản ánh!' });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return res.status(400).json({ success: false, message: 'Mã phiếu phản ánh không hợp lệ!' });
    }
    const [result] = await db.query('DELETE FROM reports WHERE id = ?', [reportId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu phản ánh!' });
    }
    res.json({ success: true, message: 'Đã xóa phản ánh thành công!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi khi xóa phản ánh!' });
  }
};

exports.bulkApproveReports = async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids)
      ? req.body.ids.map(Number).filter(id => Number.isInteger(id) && id > 0)
      : [];
    if (!ids.length) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất một phản ánh.' });
    }

    const placeholders = ids.map(() => '?').join(', ');
    const [pendingRows] = await db.query(
      `SELECT id FROM reports WHERE id IN (${placeholders}) AND status = 'received'`,
      ids
    );
    if (!pendingRows.length) {
      return res.json({ success: true, updatedCount: 0, message: 'Các phản ánh đã chọn không còn ở trạng thái Tiếp nhận.' });
    }

    const pendingIds = pendingRows.map(row => row.id);
    const pendingPlaceholders = pendingIds.map(() => '?').join(', ');
    await db.query(
      `UPDATE reports SET status = 'in_progress' WHERE id IN (${pendingPlaceholders})`,
      pendingIds
    );

    const adminId = req.user.id;
    for (const reportId of pendingIds) {
      await db.query(
        'INSERT INTO report_history (report_id, actor_id, action, old_status, new_status, note) VALUES (?, ?, ?, ?, ?, ?)',
        [reportId, adminId, 'Duyệt hàng loạt', 'received', 'in_progress', 'Duyệt hàng loạt bởi quản trị viên.']
      );
    }

    res.json({ success: true, updatedCount: pendingIds.length, message: `Đã duyệt ${pendingIds.length} phản ánh.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi khi duyệt hàng loạt phản ánh!' });
  }
};

exports.bulkDeleteReports = async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids)
      ? req.body.ids.map(Number).filter(id => Number.isInteger(id) && id > 0)
      : [];
    if (!ids.length) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất một phản ánh.' });
    }

    const placeholders = ids.map(() => '?').join(', ');
    const [result] = await db.query(`DELETE FROM reports WHERE id IN (${placeholders})`, ids);
    res.json({ success: true, deletedCount: result.affectedRows, message: `Đã xóa ${result.affectedRows} phản ánh.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi khi xóa hàng loạt phản ánh!' });
  }
};

exports.assignTechnician = async (req, res) => {
  try {
    const { report_id, technician_id, note } = req.body;
    const adminId = req.user.id;
    const nextTechId = technician_id ? Number(technician_id) : null;

    const [existing] = await db.query('SELECT id, technician_id FROM assignments WHERE report_id = ?', [report_id]);
    const prevTechId = existing.length > 0 ? existing[0].technician_id : null;
    const techChanged = (nextTechId || null) !== (prevTechId || null);

    if (existing.length > 0) {
      await db.query('UPDATE assignments SET technician_id = ?, note = ? WHERE report_id = ?', [nextTechId, note, report_id]);
    } else {
      await db.query('INSERT INTO assignments (report_id, technician_id, assigned_by, note) VALUES (?, ?, ?, ?)', [report_id, nextTechId, adminId, note]);
    }

    await db.query("UPDATE reports SET status = 'in_progress' WHERE id = ?", [report_id]);
    await db.query(
      'INSERT INTO report_history (report_id, actor_id, action, new_status, note) VALUES (?, ?, ?, ?, ?)',
      [report_id, adminId, 'Phân công kỹ thuật viên', 'in_progress', note || 'Đã phân công kỹ thuật viên xử lý']
    );

    const mailResult = techChanged && nextTechId
      ? await notifyAssignedTechnician(report_id, nextTechId)
      : { emailSent: false, emailNote: '' };

    res.json({
      success: true,
      message: 'Phân công kỹ thuật viên thành công!',
      emailSent: mailResult.emailSent,
      emailNote: mailResult.emailNote
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Lỗi khi phân công công việc!' });
  }
};

exports.getCategories = async (req, res) => {
  const [rows] = await db.query("SELECT * FROM categories WHERE status = 'active' ORDER BY name");
  res.json({ success: true, data: rows });
};

exports.getTechnicians = async (req, res) => {
  const [rows] = await db.query("SELECT id, fullname, phone FROM users WHERE role = 'technician' AND status = 'active' ORDER BY fullname");
  res.json({ success: true, data: rows });
};