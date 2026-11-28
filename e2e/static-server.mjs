// Servidor estático mínimo da suíte E2E (zero dependências).
//   /                -> e2e/fixtures/index.html (fixture offline, sem CDN)
//   /demo.html       -> cópia do demo.html real, injetada pela CLI do Ajeito
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PAGE_PORT || 4798);

const ROUTES = {
  '/': path.join(ROOT, 'e2e', 'fixtures', 'index.html'),
  '/index.html': path.join(ROOT, 'e2e', 'fixtures', 'index.html'),
};

function prepareDemo() {
  const tempRoot = path.resolve(os.tmpdir());
  const workdir = fs.mkdtempSync(path.join(tempRoot, 'ajeito-e2e-demo-'));
  const demo = path.join(workdir, 'demo.html');
  try {
    fs.copyFileSync(path.join(ROOT, 'demo.html'), demo);
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'ajeito-cli.mjs'), 'inject', 'demo.html', '--json'], {
      cwd: workdir,
    });
    return fs.readFileSync(demo);
  } finally {
    if (path.dirname(path.resolve(workdir)) === tempRoot) {
      fs.rmSync(workdir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

const demo = prepareDemo();

http
  .createServer((req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (pathname === '/demo.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(demo);
      return;
    }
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
