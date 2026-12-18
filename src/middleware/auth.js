import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const COOKIE_NAME = 'spendmind_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return 'dev-insecure-jwt-secret-change-in-env';
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
}

export function signAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: String(user.id), email: user.email },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
  res.cookie(COOKIE_NAME, token, getCookieOptions());
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

export function hasValidSessionCookie(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return false;
  try {
    const payload = jwt.verify(token, getJwtSecret());
    const userId = Number(payload?.sub);
    return Number.isInteger(userId) && userId > 0;
  } catch {
    return false;
  }
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  const userId = Number(payload?.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid session token' });
  }

  const [rows] = await pool.execute(
    'SELECT id, name, email, currency_code FROM users WHERE id = ? LIMIT 1',
    [userId]
  );

  if (rows.length === 0) {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'User account no longer exists' });
  }

  req.user = rows[0];
  return next();
}
