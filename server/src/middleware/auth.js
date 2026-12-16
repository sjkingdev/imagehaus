import jwt from 'jsonwebtoken';
import { JWT_SECRET, IS_PROD } from '../config.js';

const COOKIE = 'arcadia_token';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function setSession(res, userId) {
  const token = jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: IS_PROD, maxAge: WEEK });
}

export function clearSession(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: IS_PROD });
}

export function requireAuth(req, res, next) {
  try {
    const payload = jwt.verify(req.cookies?.[COOKIE] || '', JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}
