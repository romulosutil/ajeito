/**
 * Smoke test de compatibilidade de runtime (Node >= 18).
 * Escrito sem APIs exclusivas de Node 20/22+ para rodar diretamente em Node 18, 20 e 22+
 * via `node --test tests/smoke-runtime.test.mjs`.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');
const SERVER_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-server.mjs');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = addr && typeof addr === 'object' ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function runCli(args, env = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [CLI_SCRIPT, ...args],
      {
        cwd: ROOT,
        env: { ...process.env, ...env },
        timeout: 10000,
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        if (err && typeof err.code !== 'number') {
          reject(err);
          return;
        }
        resolve({
          code: err && typeof err.code === 'number' ? err.code : 0,
          stdout: String(stdout || ''),
          stderr: String(stderr || ''),
        });
      }
    );
  });
}

function requestJson(port, pathname, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body === null ? null : typeof body === 'string' ? body : JSON.stringify(body);
    const reqHeaders = { ...headers };
    if (payload !== null && !reqHeaders['Content-Type'] && !reqHeaders['content-type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    if (payload !== null) {
      reqHeaders['Content-Length'] = String(Buffer.byteLength(payload, 'utf8'));
    }

    const req = http.request(
      { host: '127.0.0.1', port, path: pathname, method, headers: reqHeaders },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: raw, json });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(10000, () => req.destroy(new Error('HTTP timeout')));
    if (payload !== null) req.write(payload);
    req.end();
  });
}

describe('Smoke runtime (Node >= 18) — CLI e Ajeito Server', () => {
  let tmpDir = null;
  let serverChild = null;
  let serverExited = false;
  let serverExitPromise = null;
  let serverStderr = '';
  let port = 0;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-smoke-'));
    port = await getFreePort();
    serverChild = spawn(process.execPath, [SERVER_SCRIPT], {
      cwd: tmpDir,
      env: {
        ...process.env,
        AJEITO_PORT: String(port),
        AJEITO_HOST: '127.0.0.1',
        AJEITO_SSE_HEARTBEAT_MS: '600000',
        AJEITO_WATCH: '',
      },
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true,
    });
    serverChild.stderr.on('data', (chunk) => {
      serverStderr += String(chunk);
    });
    serverExitPromise = new Promise((resolve) => {
      serverChild.once('exit', () => {
        serverExited = true;
        resolve();
      });
    });

    for (let i = 0; i < 80; i++) {
      if (serverExited) {
        throw new Error(`Ajeito Server encerrou antes de responder /health: ${serverStderr}`);
      }
      try {
        const res = await requestJson(port, '/health');
        if (res.status === 200) return;
      } catch {
        // Servidor ainda subindo
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`Timeout aguardando /health do Ajeito Server na porta ${port}`);
  });

  after(async () => {
    if (serverChild && !serverExited) {
      try {
        serverChild.kill('SIGKILL');
      } catch {}
      await Promise.race([serverExitPromise, new Promise((r) => setTimeout(r, 2000))]);
    }
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  });

  it('CLI responde a --help com código 0 e instruções de uso', async () => {
    const res = await runCli(['--help'], { AJEITO_PORT: String(port) });
    assert.equal(res.code, 0, `stderr: ${res.stderr}`);
    assert.match(res.stdout, /Ajeito/i);
    assert.match(res.stdout, /\bstart\b/);
    assert.match(res.stdout, /\bwait\b/);
    assert.match(res.stdout, /\binject\b/);
  });

  it('sobe o servidor numa porta livre e responde GET /health e GET /tailwind-theme', async () => {
    const health = await requestJson(port, '/health');
    assert.equal(health.status, 200);
    assert.ok(health.json);
    assert.equal(health.json.status, 'ok');
    assert.equal(health.json.service, 'ajeito-server');
    assert.equal(health.json.port, port);

    const theme = await requestJson(port, '/tailwind-theme');
    assert.equal(theme.status, 200);
    assert.ok(theme.json);
    assert.equal(theme.json.ok, true);
    assert.equal(theme.json.status, 'no-config');
    assert.deepEqual(theme.json.colors, {});
  });

  it('aceita POST /apply válido de origem loopback (200)', async () => {
    const res = await requestJson(port, '/apply', {
      method: 'POST',
      headers: { Origin: 'http://localhost:3000' },
      body: {
        sessionId: 'smoke-runtime-1',
        url: 'http://localhost:3000/',
        modifications: [
          {
            selectorPath: 'main > button',
            tagName: 'button',
            originalClasses: 'px-4 py-2',
          },
        ],
      },
    });
    assert.equal(res.status, 200);
    assert.ok(res.json);
    assert.equal(res.json.ok, true);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:3000');
  });

  it('rejeita Origin não loopback com 403 em POST /apply e GET /tailwind-theme', async () => {
    const applyRes = await requestJson(port, '/apply', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
      body: { sessionId: 'evil', modifications: [] },
    });
    assert.equal(applyRes.status, 403);
    assert.ok(applyRes.json);
    assert.equal(applyRes.json.ok, false);
    assert.notEqual(applyRes.headers['access-control-allow-origin'], 'https://evil.example');

    const themeRes = await requestJson(port, '/tailwind-theme', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(themeRes.status, 403);
    assert.ok(themeRes.json);
    assert.equal(themeRes.json.ok, false);
    assert.notEqual(themeRes.headers['access-control-allow-origin'], 'https://evil.example');
  });
});
