import fs from 'node:fs';
import express from 'express';
import YAML from 'yaml';
import swaggerUi from 'swagger-ui-express';
import db from './db.js';
import { HttpError } from './utils/http-error.js';
import linksRouter from './routes/links.js';
import redirectRouter from './routes/redirect.js';

const spec = YAML.parse(
  fs.readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8'),
);

const app = express();

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(req.method, req.originalUrl, res.statusCode, `${Date.now() - start}ms`);
  });
  next();
});

app.use(express.json());

app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
app.get('/openapi.json', (req, res) => res.json(spec));

app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1');
    res.json({ status: 'ok', database: 'up' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

app.use('/api/v1/links', linksRouter);
app.use('/', redirectRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

export default app;