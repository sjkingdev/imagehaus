import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_DIR } from './config.js';
import { pool } from './db.js';

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Not found');
  return id;
}

export function cleanText(value, max, { required = false, label = 'Value' } = {}) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (required && !text) throw new HttpError(400, `${label} is required`);
  if (text.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return text;
}

export const removeUploads = (filenames) =>
  Promise.all(filenames.filter(Boolean).map((f) => fs.rm(path.join(UPLOAD_DIR, path.basename(f)), { force: true })));

export const imageDto = (row, tags = []) => ({
  id: row.id,
  folderId: row.folder_id,
  title: row.title,
  description: row.description,
  width: row.width,
  height: row.height,
  url: `/uploads/${row.filename}`,
  thumbUrl: `/uploads/${row.thumb_filename}`,
  tags,
  createdAt: row.created_at,
});

// ---- Tags ----

export function normalizeTags(input) {
  if (input === undefined) return undefined;
  if (!Array.isArray(input)) throw new HttpError(400, 'Tags must be a list');
  const names = [];
  for (const raw of input) {
    const name = String(raw).trim().toLowerCase().replace(/\s+/g, ' ');
    if (!name) continue;
    if (name.length > 30) throw new HttpError(400, 'Each tag must be 30 characters or fewer');
    if (!names.includes(name)) names.push(name);
  }
  if (names.length > 20) throw new HttpError(400, 'An image can have up to 20 tags');
  return names;
}

export async function tagsForImages(imageIds) {
  const map = new Map();
  if (!imageIds.length) return map;
  const [rows] = await pool.query(
    'SELECT it.image_id, t.name FROM image_tags it JOIN tags t ON t.id = it.tag_id WHERE it.image_id IN (?) ORDER BY t.name',
    [imageIds],
  );
  for (const row of rows) {
    if (!map.has(row.image_id)) map.set(row.image_id, []);
    map.get(row.image_id).push(row.name);
  }
  return map;
}

// Removes tags that no longer belong to any of the user's images.
export const pruneTags = (userId) =>
  pool.execute(
    'DELETE t FROM tags t LEFT JOIN image_tags it ON it.tag_id = t.id WHERE t.user_id = ? AND it.tag_id IS NULL',
    [userId],
  );

export async function setImageTags(userId, imageId, names) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('DELETE FROM image_tags WHERE image_id = ?', [imageId]);
    for (const name of names) {
      await conn.execute('INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)', [userId, name]);
      const [[tag]] = await conn.execute('SELECT id FROM tags WHERE user_id = ? AND name = ?', [userId, name]);
      await conn.execute('INSERT IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)', [imageId, tag.id]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  await pruneTags(userId);
}
