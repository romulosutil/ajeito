// Servidor estático mínimo da suíte E2E (zero dependências).
//   /                -> e2e/fixtures/index.html (fixture offline, sem CDN)
//   /demo.html       -> demo.html real da raiz (precisa de internet p/ Tailwind CDN)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PAGE_PORT || 4798);

const ROUTES = {
  '/': path.join(ROOT, 'e2e', 'fixtures', 'index.html'),
  '/index.html': path.join(ROOT, 'e2e', 'fixtures', 'index.html'),
  '/demo.html': path.join(ROOT, 'demo.html'),
};

http
  .createServer((req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    const file = ROUTES[pathname];
    if (!file || !fs.existsSync(file)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(file));
  })
  .listen(PORT, '127.0.0.1');

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
