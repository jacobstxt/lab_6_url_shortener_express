import { HttpError } from './http-error.js';

const MAX_URL_LENGTH = 2048;
const ALIAS_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

export const RESERVED_CODES = new Set(['api', 'docs', 'health']);

export function isReserved(code) {
  return RESERVED_CODES.has(code.toLowerCase());
}


function requireJsonObject(req) {
  if (!req.is('application/json')) {
    throw new HttpError(400, 'Request body must be JSON (Content-Type: application/json)');
  }
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  return body;
}

function rejectUnknownFields(body, allowed) {
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    throw new HttpError(400, `Unknown fields: ${unknown.join(', ')}`);
  }
}

function validateUrl(value, req) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new HttpError(400, 'url is required and must be a string');
  }
  if (value.length > MAX_URL_LENGTH) {
    throw new HttpError(400, `url must be at most ${MAX_URL_LENGTH} characters`);
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new HttpError(400, 'url must be a valid http or https address');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HttpError(400, 'url must be a valid http or https address');
  }
  if (parsed.host === req.get('host')?.toLowerCase()) {
    throw new HttpError(400, 'url must not point to this service');
  }
  return value;
}

function validateAlias(value) {
  if (typeof value !== 'string' || !ALIAS_PATTERN.test(value)) {
    throw new HttpError(400, 'alias must be 3-32 characters: letters, digits, "_" or "-"');
  }
  if (isReserved(value)) {
    throw new HttpError(409, 'Alias is reserved');
  }
  return value;
}

export function validateCreateBody(req) {
  const body = requireJsonObject(req);
  rejectUnknownFields(body, ['url', 'alias']);
  const url = validateUrl(body.url, req);
  const alias = body.alias === undefined ? undefined : validateAlias(body.alias);
  return { url, alias };
}

export function validateUpdateBody(req) {
  const body = requireJsonObject(req);
  rejectUnknownFields(body, ['url']);
  return { url: validateUrl(body.url, req) };
}