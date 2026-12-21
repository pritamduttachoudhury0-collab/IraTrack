// Local preview of the production build: serves dist/ + emulates /api/connect.
// Usage: npm run preview  (after npm run build)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handler = require('../api/connect.js');

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg'
};

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');

  if (u.pathname.startsWith('/api/connect')) {
    req.query = Object.fromEntries(u.searchParams);
    return handler(req, res);
  }

  let rel = normalize(decodeURIComponent(u.pathname)).replace(/^[/\\]+/, '');
  if (!rel || rel === '.') rel = 'index.html';
  const abs = join(DIST, rel);
  if (!abs.startsWith(DIST)) { res.statusCode = 403; return res.end('forbidden'); }

  try {
    const data = await readFile(abs);
    res.setHeader('Content-Type', MIME[extname(abs).toLowerCase()] || 'application/octet-stream');
    res.end(data);
  } catch {
    try {
      const data = await readFile(join(DIST, 'index.html'));
      res.setHeader('Content-Type', MIME['.html']);
      res.end(data);
    } catch {
      res.statusCode = 404;
      res.end('run `npm run build` first');
    }
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`3DBridge preview → http://0.0.0.0:${PORT}  (BRIDGE_TOKEN=${process.env.BRIDGE_TOKEN ? 'set' : 'unset'})`);
});
