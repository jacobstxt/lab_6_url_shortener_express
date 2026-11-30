import express from 'express';
import db from '../db.js';
import { HttpError } from '../utils/http-error.js';

const router = express.Router();

router.get('/:code', async (req, res) => {
  const { code } = req.params;
  const link = req.method === 'HEAD'
    ? await db.oneOrNone('SELECT url FROM links WHERE code = $1', [code])
    : await db.oneOrNone(
      'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url',
      [code],
    );
  if (!link) throw new HttpError(404, 'Link not found');

  res.set('Cache-Control', 'no-store').redirect(302, link.url);
});

export default router;