import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { PORT, SCRIPT_TAG_HTML, SERVER_SCRIPT } from './cli/config.mjs';
import { checkServerHealth } from './cli/server.mjs';

const demo = fs.readFileSync(new URL('../demo.html', import.meta.url), 'utf8')
  .replace('<!-- Injeção do Ajeito Canvas -->', () => SCRIPT_TAG_HTML);
const demoPort = Number(process.env.AJEITO_DEMO_PORT || 3000);

const demoServer = http.createServer((req, res) => {
  const pathname = req.url?.split('?', 1)[0];
  if (pathname === '/' || pathname === '/demo.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(demo);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

const serverProcess = spawn(process.execPath, [SERVER_SCRIPT], {
  stdio: 'inherit',
  env: { ...process.env, AJEITO_HOST: '127.0.0.1', AJEITO_FOREGROUND: '1', AJEITO_WATCH: '0' },
});

let stopping = false;
function stop(error) {
  if (stopping) return;
  stopping = true;
  if (error) {
    console.error(`[Demo Ajeito] ${error}`);
    process.exitCode = 1;
  }
  demoServer.close();
  serverProcess.kill();
}

demoServer.on('error', (error) => stop(error.message));
serverProcess.on('error', (error) => stop(error.message));
serverProcess.on('exit', (code) => {
  if (!demoServer.listening) stop(`Servidor Ajeito indisponível. Confira se a porta ${PORT} está livre.`);
  else stop(code === 0 ? undefined : `Servidor Ajeito encerrou com código ${code}.`);
});
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

for (let attempt = 0; attempt < 20 && !stopping; attempt++) {
  const health = await checkServerHealth();
  if (health?.pid === serverProcess.pid) break;
  if (attempt === 19) stop(`Servidor Ajeito indisponível na porta ${PORT}.`);
  else await delay(100);
}

if (!stopping) demoServer.listen(demoPort, '127.0.0.1', () => {
  console.log(`🚀 Demo Ajeito em http://127.0.0.1:${demoServer.address().port}`);
});
