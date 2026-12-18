import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import {
  clearAuthCookie,
  requireAuth,
  signAuthCookie,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  updateMeSchema,
} from '../schemas/index.js';

const router = Router();

function toSafeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    currency_code: row.currency_code,
  };
}

router.post('/register', validateBody(registerSchema), async (req, res) => {
  const { name, email, password } = res.locals.body;

  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  if (existing.length > 0) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password_hash, currency_code) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, 'INR']
  );

  const user = {
    id: result.insertId,
    name,
    email,
    currency_code: 'INR',
  };

  signAuthCookie(res, user);
  return res.status(201).json(user);
});

router.post('/login', validateBody(loginSchema), async (req, res) => {
  const { email, password } = res.locals.body;

  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash, currency_code FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  if (rows.length === 0) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const userRow = rows[0];
  const isValid = await bcrypt.compare(password, userRow.password_hash);
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const safeUser = toSafeUser(userRow);
  signAuthCookie(res, safeUser);
  return res.status(200).json(safeUser);
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out successfully' });
});

router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json(toSafeUser(req.user));
});

router.patch('/me', requireAuth, validateBody(updateMeSchema), async (req, res) => {
  const { name, currency_code } = res.locals.body;
  const updates = [];
  const params = [];

  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name);
  }
  if (currency_code !== undefined) {
    updates.push('currency_code = ?');
    params.push(currency_code);
  }

  params.push(req.user.id);

  await pool.execute(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    params
  );

  const [rows] = await pool.execute(
    'SELECT id, name, email, currency_code FROM users WHERE id = ? LIMIT 1',
    [req.user.id]
  );

  return res.status(200).json(toSafeUser(rows[0]));
});

export default router;
