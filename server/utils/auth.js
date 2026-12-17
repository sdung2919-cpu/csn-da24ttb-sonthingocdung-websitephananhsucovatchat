const jwt = require('jsonwebtoken');

const SESSION_COOKIE = 'tvu_session';
const SESSION_MAX_AGE_SECONDS = 24 * 60 * 60;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret.startsWith('replace_with_')) {
    throw new Error('JWT_SECRET must be a unique secret with at least 32 characters.');
  }
  return secret;
}

function createSessionToken(user) {
  return jwt.sign(
    {
      id: user.id,
      user_code: user.user_code,
      fullname: user.fullname,
      role: user.role,
      sessionVersion: 2
    },
    getJwtSecret(),
    { expiresIn: SESSION_MAX_AGE_SECONDS }
  );
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

function getCookieToken(req) {
  const cookieHeader = req.headers.cookie || '';
  const sessionCookie = cookieHeader.split(';').map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(`${SESSION_COOKIE}=`));
  return sessionCookie ? sessionCookie.slice(SESSION_COOKIE.length + 1) : '';
}

function getRequestToken(req) {
  const cookieToken = getCookieToken(req);
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.match(/^Bearer\s+(.+)$/i);
  return bearerToken ? bearerToken[1] : '';
}

module.exports = {
  clearSessionCookie,
  createSessionToken,
  getCookieToken,
  getJwtSecret,
  getRequestToken,
  setSessionCookie
};
