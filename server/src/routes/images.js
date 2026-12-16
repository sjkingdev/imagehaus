import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  asyncHandler, cleanText, HttpError, imageDto, normalizeTags, parseId, pruneTags, removeUploads, setImageTags, tagsForImages,
} from '../utils.js';

const router = Router();
router.use(requireAuth);

async function getOwnedImage(imageId, userId) {
  const [rows] = await pool.execute('SELECT * FROM images WHERE id = ? AND user_id = ?', [imageId, userId]);
  if (!rows[0]) throw new HttpError(404, 'Image not found');
  return rows[0];
}

router.get('/:id', asyncHandler(async (req, res) => {
  const image = await getOwnedImage(parseId(req.params.id), req.userId);
  const [[folder]] = await pool.execute('SELECT id, name FROM folders WHERE id = ?', [image.folder_id]);
  // Gallery order is newest first, so "previous" is the newer neighbour and "next" the older one.
  const [[newer]] = await pool.execute('SELECT id FROM images WHERE folder_id = ? AND id > ? ORDER BY id ASC LIMIT 1', [image.folder_id, image.id]);
  const [[older]] = await pool.execute('SELECT id FROM images WHERE folder_id = ? AND id < ? ORDER BY id DESC LIMIT 1', [image.folder_id, image.id]);
  const tags = (await tagsForImages([image.id])).get(image.id) ?? [];
  res.json({ image: imageDto(image, tags), folder, prevId: newer?.id ?? null, nextId: older?.id ?? null });
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  const image = await getOwnedImage(parseId(req.params.id), req.userId);
  const title = cleanText(req.body.title ?? image.title, 120, { label: 'Title' });
  const description = cleanText(req.body.description ?? image.description, 1000, { label: 'Description' });
  const newTags = normalizeTags(req.body.tags);
  await pool.execute('UPDATE images SET title = ?, description = ? WHERE id = ?', [title, description, image.id]);
  if (newTags) await setImageTags(req.userId, image.id, newTags);
  const tags = newTags ?? (await tagsForImages([image.id])).get(image.id) ?? [];
  res.json({ image: imageDto({ ...image, title, description }, tags) });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const image = await getOwnedImage(parseId(req.params.id), req.userId);
  await pool.execute('DELETE FROM images WHERE id = ?', [image.id]);
  await removeUploads([image.filename, image.thumb_filename]);
  await pruneTags(req.userId);
  res.json({ folderId: image.folder_id });
}));

export default router;
