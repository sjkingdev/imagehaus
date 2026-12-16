import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils.js';

const router = Router();
router.use(requireAuth);

// All of the user's tags with usage counts, used for autocomplete.
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.name, COUNT(it.image_id) AS count
     FROM tags t LEFT JOIN image_tags it ON it.tag_id = t.id
     WHERE t.user_id = ? GROUP BY t.id ORDER BY t.name`,
    [req.userId],
  );
  res.json({ tags: rows.map((r) => ({ name: r.name, count: r.count })) });
}));

export default router;
