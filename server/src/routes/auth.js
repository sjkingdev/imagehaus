import { Router } from 'express';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { asyncHandler, cleanText, HttpError } from '../utils.js';
import { setSession, clearSession, requireAuth } from '../middleware/auth.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userDto = (u) => ({ id: u.id, email: u.email, displayName: u.display_name });

router.post('/signup', limiter, asyncHandler(async (req, res) => {
  const displayName = cleanText(req.body.displayName, 50, { required: true, label: 'Display name' });
  const email = cleanText(req.body.email, 255, { required: true, label: 'Email' }).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email address');
  if (password.length < 8 || password.length > 72) throw new HttpError(400, 'Password must be 8 to 72 characters');

  const hash = await bcrypt.hash(password, 12);
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?)',
      [email, displayName, hash],
    );
    setSession(res, result.insertId);
    res.status(201).json({ user: { id: result.insertId, email, displayName } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with that email already exists');
    throw err;
  }
}));

router.post('/login', limiter, asyncHandler(async (req, res) => {
  const email = cleanText(req.body.email, 255).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect');
  }
  setSession(res, user.id);
  res.json({ user: userDto(user) });
}));

router.post('/logout', (req, res) => {
  clearSession(res);
  res.status(204).end();
});

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute('SELECT id, email, display_name FROM users WHERE id = ?', [req.userId]);
  if (!rows[0]) {
    clearSession(res);
    throw new HttpError(401, 'Please log in');
  }
  res.json({ user: userDto(rows[0]) });
}));

export default router;
