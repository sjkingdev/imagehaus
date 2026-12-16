import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../db.js';
import { UPLOAD_DIR } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, cleanText, HttpError, imageDto, parseId, pruneTags, removeUploads, tagsForImages } from '../utils.js';

const router = Router();
router.use(requireAuth);

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) =>
    ALLOWED.has(file.mimetype) ? cb(null, true) : cb(new HttpError(400, 'Only JPEG, PNG, WebP and AVIF images are allowed')),
});

const folderDto = (f) => ({ id: f.id, name: f.name, description: f.description, createdAt: f.created_at });

async function getOwnedFolder(folderId, userId) {
  const [rows] = await pool.execute('SELECT * FROM folders WHERE id = ? AND user_id = ?', [folderId, userId]);
  if (!rows[0]) throw new HttpError(404, 'Folder not found');
  return rows[0];
}

router.get('/', asyncHandler(async (req, res) => {
  const [folders] = await pool.execute(
    `SELECT f.*, COUNT(i.id) AS image_count
     FROM folders f LEFT JOIN images i ON i.folder_id = f.id
     WHERE f.user_id = ? GROUP BY f.id ORDER BY f.created_at DESC, f.id DESC`,
    [req.userId],
  );
  let covers = [];
  if (folders.length) {
    [covers] = await pool.query(
      `SELECT folder_id, thumb_filename FROM (
         SELECT folder_id, thumb_filename, ROW_NUMBER() OVER (PARTITION BY folder_id ORDER BY id DESC) AS rn
         FROM images WHERE folder_id IN (?)
       ) ranked WHERE rn <= 3`,
      [folders.map((f) => f.id)],
    );
  }
  res.json({
    folders: folders.map((f) => ({
      ...folderDto(f),
      imageCount: f.image_count,
      covers: covers.filter((c) => c.folder_id === f.id).map((c) => `/uploads/${c.thumb_filename}`),
    })),
  });
}));

router.post('/', asyncHandler(async (req, res) => {
  const name = cleanText(req.body.name, 80, { required: true, label: 'Folder name' });
  const description = cleanText(req.body.description, 500, { label: 'Description' });
  const [result] = await pool.execute('INSERT INTO folders (user_id, name, description) VALUES (?, ?, ?)', [
    req.userId, name, description,
  ]);
  const folder = await getOwnedFolder(result.insertId, req.userId);
  res.status(201).json({ folder: { ...folderDto(folder), imageCount: 0, covers: [] } });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const folder = await getOwnedFolder(parseId(req.params.id), req.userId);
  const [images] = await pool.execute('SELECT * FROM images WHERE folder_id = ? ORDER BY id DESC', [folder.id]);
  const tagMap = await tagsForImages(images.map((i) => i.id));
  const dtos = images.map((i) => imageDto(i, tagMap.get(i.id) ?? []));
  const counts = new Map();
  dtos.forEach((i) => i.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
  const tags = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  res.json({ folder: folderDto(folder), images: dtos, tags });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const folder = await getOwnedFolder(parseId(req.params.id), req.userId);
  const name = cleanText(req.body.name ?? folder.name, 80, { required: true, label: 'Folder name' });
  const description = cleanText(req.body.description ?? folder.description, 500, { label: 'Description' });
  await pool.execute('UPDATE folders SET name = ?, description = ? WHERE id = ?', [name, description, folder.id]);
  res.json({ folder: { ...folderDto(folder), name, description } });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const folder = await getOwnedFolder(parseId(req.params.id), req.userId);
  const [images] = await pool.execute('SELECT filename, thumb_filename FROM images WHERE folder_id = ?', [folder.id]);
  await pool.execute('DELETE FROM folders WHERE id = ?', [folder.id]);
  await removeUploads(images.flatMap((i) => [i.filename, i.thumb_filename]));
  await pruneTags(req.userId);
  res.status(204).end();
}));

router.post('/:id/images', upload.array('images', 12), asyncHandler(async (req, res) => {
  const folder = await getOwnedFolder(parseId(req.params.id), req.userId);
  if (!req.files?.length) throw new HttpError(400, 'Choose at least one image');

  const created = [];
  const failed = [];
  for (const file of req.files) {
    const id = crypto.randomUUID();
    const full = `${id}.webp`;
    const thumb = `${id}-thumb.webp`;
    try {
      // rotate() applies EXIF orientation; re-encoding also strips EXIF (e.g. GPS) from the stored copy.
      const info = await sharp(file.buffer).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 }).toFile(path.join(UPLOAD_DIR, full));
      await sharp(file.buffer).rotate().resize({ width: 600, withoutEnlargement: true })
        .webp({ quality: 80 }).toFile(path.join(UPLOAD_DIR, thumb));

      const title = path.parse(file.originalname).name.slice(0, 120);
      const [result] = await pool.execute(
        'INSERT INTO images (folder_id, user_id, filename, thumb_filename, title, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [folder.id, req.userId, full, thumb, title, info.width, info.height],
      );
      const [rows] = await pool.execute('SELECT * FROM images WHERE id = ?', [result.insertId]);
      created.push(imageDto(rows[0]));
    } catch (err) {
      console.error('Image processing failed:', err.message);
      await fs.rm(path.join(UPLOAD_DIR, full), { force: true });
      await fs.rm(path.join(UPLOAD_DIR, thumb), { force: true });
      failed.push(file.originalname);
    }
  }
  res.status(created.length ? 201 : 422).json({ images: created, failed });
}));

export default router;
