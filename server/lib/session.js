const crypto = require('crypto');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Set SESSION_SECRET in production so sessions survive restarts. Without it a random
// secret is generated at startup: everything keeps working, admins just log in again.
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SECRET_IS_EPHEMERAL = !process.env.SESSION_SECRET;

const b64 = (value) => Buffer.from(value).toString('base64url');
const hmac = (data) => crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');

/** Compares two strings without leaking their length or content through timing. */
function safeEqual(a, b) {
  const da = crypto.createHash('sha256').update(String(a)).digest();
  const db = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(da, db);
}

function createSessionToken(username) {
  const payload = b64(JSON.stringify({ u: username, exp: Date.now() + SESSION_TTL_MS }));
  return `${payload}.${hmac(payload)}`;
}

function verifySessionToken(token) {
  if (typeof token !== 'string') return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !safeEqual(signature, hmac(payload))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof exp === 'number' && exp > Date.now();
  } catch {
    return false;
  }
}

/** Salted per-day hash used to count unique visitors without storing IPs. */
function visitorHash(ip, userAgent, day) {
  return crypto.createHmac('sha256', SESSION_SECRET).update(`${day}|${ip}|${userAgent}`).digest('hex').slice(0, 32);
}

module.exports = {
  SESSION_TTL_MS,
  SECRET_IS_EPHEMERAL,
  safeEqual,
  createSessionToken,
  verifySessionToken,
  visitorHash,
};
