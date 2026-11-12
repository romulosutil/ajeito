import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEMO_HTML_PATH = path.join(__dirname, '..', 'demo.html');
const SERVER_SCRIPT = path.join(__dirname, 'ajeito-server.mjs');

// Inicia o ajeito-server em segundo plano
const serverProcess = spawn(process.execPath, [SERVER_SCRIPT], {
  stdio: 'inherit',
  env: { ...process.env, AJEITO_PORT: '4747', AJEITO_FOREGROUND: '1' }
});

const demoServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/' || req.url === '/demo.html' || req.url.startsWith('/?')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(DEMO_HTML_PATH, 'utf8'));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

demoServer.listen(3000, '127.0.0.1', () => {
  console.log('🚀 Demo Server rodando em http://localhost:3000');
  console.log('✨ Ajeito Canvas integrado e servido na porta 4747');
});

process.on('SIGINT', () => {
  serverProcess.kill();
  process.exit();
});
