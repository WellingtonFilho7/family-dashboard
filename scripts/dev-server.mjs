// Servidor local: estáticos de public/ + as funções de api/, como na Vercel.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import state from '../api/state.js';
import bridge from '../api/bridge.js';

const root = join(process.cwd(), 'public');
const API = { '/api/state': state, '/api/bridge': bridge };
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (API[url.pathname]) return API[url.pathname](req, res);
  const rel = url.pathname === '/' ? 'index.html' : normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '');
  const file = join(root, rel);
  try {
    if (!file.startsWith(root + sep)) throw new Error('fora de public');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('não encontrado');
  }
});
const port = Number(process.env.PORT ?? 4173);
server.listen(port, () => console.log(`http://localhost:${port}`));
