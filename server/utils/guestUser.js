const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

exports.getOrCreateGuestUserId = async () => {
  const [existingUsers] = await db.query(
    'SELECT id FROM users WHERE user_code = ? LIMIT 1',
    ['GUEST']
  );
  if (existingUsers.length) return existingUsers[0].id;

  const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  await db.query(
    `INSERT IGNORE INTO users (user_code, fullname, password, role, status)
     VALUES (?, ?, ?, 'student', 'active')`,
    ['GUEST', 'Khách', passwordHash]
  );

  const [guestUsers] = await db.query(
    'SELECT id FROM users WHERE user_code = ? LIMIT 1',
    ['GUEST']
  );
  if (!guestUsers.length) throw new Error('Không thể tạo tài khoản khách trong cơ sở dữ liệu.');
  return guestUsers[0].id;
};