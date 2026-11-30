import express from 'express';
import db from '../db.js';
import { HttpError, methodNotAllowed } from '../utils/http-error.js';
import { validateCreateBody, validateUpdateBody, isReserved } from '../utils/validate.js';
import { generateCode } from '../utils/code.js';
import { toLink } from '../utils/link-dto.js';

const router = express.Router();

const UNIQUE_VIOLATION = '23505'; 
const MAX_ATTEMPTS = 5;

const INSERT_LINK = 'INSERT INTO links (code, url) VALUES ($1, $2) RETURNING *';

async function insertWithAlias(url, alias) {
  try {
    return await db.one(INSERT_LINK, [alias, url]);
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw new HttpError(409, 'Alias is already taken');
    }
    throw err;
  }
}

async function insertWithGeneratedCode(url) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = generateCode();
    if (isReserved(code)) continue;
    try {
      return await db.one(INSERT_LINK, [code, url]);
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION) throw err;
    }
  }
  throw new Error(`Could not generate a unique code in ${MAX_ATTEMPTS} attempts`);
}

async function findLink(code) {
  const link = await db.oneOrNone('SELECT * FROM links WHERE code = $1', [code]);
  if (!link) throw new HttpError(404, 'Link not found');
  return link;
}

router.route('/')
  .get(async (req, res) => {
    const rows = await db.any('SELECT * FROM links ORDER BY created_at DESC, id DESC');
    res.json(rows.map((row) => toLink(row, req)));
  })
  .post(async (req, res) => {
    const { url, alias } = validateCreateBody(req);
    const link = alias
      ? await insertWithAlias(url, alias)
      : await insertWithGeneratedCode(url);
    res
      .status(201)
      .location(`/api/v1/links/${link.code}`)
      .json(toLink(link, req));
  })
  .all(methodNotAllowed('GET, POST'));

router.route('/:code')
  .get(async (req, res) => {
    const link = await findLink(req.params.code);
    res.json(toLink(link, req));
  })
  .patch(async (req, res) => {
    const { url } = validateUpdateBody(req);
    const link = await db.oneOrNone(
      'UPDATE links SET url = $1, updated_at = now() WHERE code = $2 RETURNING *',
      [url, req.params.code],
    );
    if (!link) throw new HttpError(404, 'Link not found');
    res.json(toLink(link, req));
  })
  .delete(async (req, res) => {
    const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
    if (result.rowCount === 0) throw new HttpError(404, 'Link not found');
    res.status(204).end();
  })
  .all(methodNotAllowed('GET, PATCH, DELETE'));

export default router;