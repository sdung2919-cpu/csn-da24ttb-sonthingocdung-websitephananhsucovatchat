const db = require('../config/db');
const bcrypt = require('bcryptjs');
const {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie
} = require('../utils/auth');

// 1. CHỨC NĂNG ĐĂNG KÝ TÀI KHOẢN
exports.register = async (req, res) => {
  try {
    const { fullname, user_code, email, phone, password, role } = req.body;

    // Kiểm tra dữ liệu bắt buộc
    if (!fullname || !user_code || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Vui lòng nhập đầy đủ họ tên, mã số (MSSV/Mã CB) và mật khẩu!' 
      });
    }

    // Kiểm tra trùng mã số (MSSV / Mã Cán bộ)
    const [existingCode] = await db.query('SELECT id FROM users WHERE user_code = ?', [user_code]);
    if (existingCode.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Mã số "${user_code}" đã tồn tại trên hệ thống! Vui lòng kiểm tra lại.` 
      });
    }

    // Kiểm tra trùng email (nếu có nhập)
    if (email) {
      const [existingEmail] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existingEmail.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: `Email "${email}" đã được đăng ký tài khoản khác!` 
        });
      }
    }

    // Băm mật khẩu an toàn bằng bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Lưu vào bảng users trong MySQL
    const assignedRole = ['student', 'lecturer'].includes(role) ? role : 'student';
    const [insertResult] = await db.query(
      'INSERT INTO users (user_code, fullname, email, phone, password, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_code, fullname, email || null, phone || null, hashedPassword, assignedRole, 'active']
    );

    const newUserId = insertResult.insertId;

    const user = { id: newUserId, user_code, fullname, role: assignedRole };
    setSessionCookie(res, createSessionToken(user));

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      user
    });

  } catch (err) {
    console.error('Lỗi khi đăng ký:', err);
    return res.status(500).json({ 
      success: false, 
      message: String(err.message || '').includes('JWT_SECRET')
        ? 'Máy chủ chưa được cấu hình xác thực an toàn.'
        : 'Không thể tạo tài khoản lúc này.'
    });
  }
};

// 2. CHỨC NĂNG ĐĂNG NHẬP
exports.login = async (req, res) => {
  try {
    const { user_code, password, role } = req.body;

    if (typeof user_code !== 'string' || !user_code.trim() ||
        typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập mã tài khoản và mật khẩu.' });
    }

    const [users] = await db.query(
      'SELECT id, user_code, fullname, password, role, status FROM users WHERE user_code = ? LIMIT 1',
      [user_code]
    );
    const user = users[0];
    if (!user || user.status !== 'active' || (role && user.role !== role)) {
      return res.status(401).json({ success: false, message: 'Tài khoản hoặc mật khẩu không chính xác.' });
    }
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: 'Tài khoản hoặc mật khẩu không chính xác.' });
    }

    const sessionUser = {
      id: user.id,
      user_code: user.user_code,
      fullname: user.fullname,
      role: user.role
    };
    setSessionCookie(res, createSessionToken(sessionUser));

    return res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      user: sessionUser
    });
  } catch (err) {
    console.error('Lỗi khi đăng nhập:', err);
    return res.status(500).json({ 
      success: false, 
      message: String(err.message || '').includes('JWT_SECRET')
        ? 'Máy chủ chưa được cấu hình xác thực an toàn.'
        : 'Không thể đăng nhập lúc này.'
    });
  }
};

exports.logout = (req, res) => {
  clearSessionCookie(res);
  res.json({ success: true, message: 'Đã đăng xuất.' });
};