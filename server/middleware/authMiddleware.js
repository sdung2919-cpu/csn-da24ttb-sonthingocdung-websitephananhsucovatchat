const jwt = require('jsonwebtoken');
const { getCookieToken, getJwtSecret, getRequestToken } = require('../utils/auth');

exports.verifyToken = (req, res, next) => {
  const token = getRequestToken(req);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Yêu cầu đăng nhập để thực hiện chức năng!' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.sessionVersion !== 2) {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }
    req.user = decoded;
    next();
  } catch (error) {
    if (String(error.message || '').includes('JWT_SECRET')) {
      console.error('Cấu hình xác thực không hợp lệ:', error.message);
      return res.status(503).json({ success: false, message: 'Máy chủ chưa được cấu hình xác thực an toàn.' });
    }
    return res.status(403).json({ success: false, message: 'Phiên đăng nhập hết hạn hoặc không hợp lệ!' });
  }
};

exports.optionalAuth = (req, res, next) => {
  const token = getRequestToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.sessionVersion !== 2) {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }
    req.user = decoded;
    next();
  } catch (error) {
    if (String(error.message || '').includes('JWT_SECRET')) {
      console.error('Cấu hình xác thực không hợp lệ:', error.message);
      return res.status(503).json({ success: false, message: 'Máy chủ chưa được cấu hình xác thực an toàn.' });
    }
    return res.status(403).json({ success: false, message: 'Phiên đăng nhập hết hạn hoặc không hợp lệ!' });
  }
};

exports.verifyAdminPage = (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = getCookieToken(req);
  if (!token) return res.redirect('/login.html');

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.sessionVersion !== 2 || decoded.role !== 'admin') {
      return res.redirect('/login.html');
    }
    req.user = decoded;
    next();
  } catch (error) {
    if (String(error.message || '').includes('JWT_SECRET')) {
      console.error('Cấu hình xác thực không hợp lệ:', error.message);
      return res.status(503).send('Máy chủ chưa được cấu hình xác thực an toàn.');
    }
    return res.redirect('/login.html');
  }
};

exports.authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập khu vực này!' });
    }
    next();
  };
};