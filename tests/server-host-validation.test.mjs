/**
 * Servidor — validação do cabeçalho HTTP `Host` contra loopback allowlist (proteção contra DNS rebinding).
 */
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_SCRIPT = path.join(ROOT, 'scripts', 'ajeito-server.mjs');

const tmpDirs = [];
const children = new Set();

after(() => {
  for (const child of children) {
    try {
      child.kill('SIGKILL');
    } catch {}
  }
  for (const dir of tmpDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {}
  }
});

function freePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, host, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function request(port, { method = 'GET', path: reqPath = '/health', headers = {}, body, host = '127.0.0.1' } = {}) {
  return new Promise((resolve) => {
    const req = http.request({ host, port, path: reqPath, method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', (e) => resolve({ error: e.code || e.message }));
    req.setTimeout(10000, () => req.destroy(new Error('timeout')));
    if (body !== undefined) req.write(body);
    req.end();
  });
}

function rawRequest(port, payload, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const sock = net.connect(port, host, () => sock.write(payload));
    let data = '';
    sock.setTimeout(5000, () => sock.destroy(new Error('timeout')));
    sock.on('data', (chunk) => (data += chunk.toString('utf8')));
    sock.on('end', () => resolve(data));
    sock.on('error', reject);
  });
}

function parseRawStatus(raw) {
  const match = raw.match(/^HTTP\/1\.[01]\s+(\d{3})/);
  return match ? Number(match[1]) : null;
}

async function startServer(envOverrides = {}, connectHost = '127.0.0.1') {
  const port = await freePort(connectHost);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-host-test-'));
  tmpDirs.push(cwd);

  const extraEnv = Object.fromEntries(Object.entries(envOverrides).filter(([, v]) => v !== undefined));
  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    cwd,
    env: {
      ...process.env,
      AJEITO_PORT: String(port),
      AJEITO_HOST: '127.0.0.1',
      AJEITO_SSE_HEARTBEAT_MS: '600000',
      AJEITO_WATCH: '',
      ...extraEnv,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  children.add(child);

  let exited = false;
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  child.on('exit', () => {
    exited = true;
  });

  let healthy = false;
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 100));
    if (exited) throw new Error(`servidor encerrou ao iniciar: ${stderr}`);
    const res = await request(port, { host: connectHost, path: '/health' });
    if (res.status === 200) {
      healthy = true;
      break;
    }
  }
  assert.ok(healthy, `servidor não ficou saudável: ${stderr}`);

  return {
    port,
    cwd,
    isAlive: () => !exited,
    stderr: () => stderr,
    stop: () => {
      try {
        child.kill('SIGKILL');
      } catch {}
    },
  };
}

describe('Servidor — validação do cabeçalho HTTP Host (anti-DNS rebinding)', () => {
  it('bloqueia DNS rebinding em /tailwind-config e /wait com 403 sem consumir payload enfileirado', async () => {
    const srv = await startServer();
    try {
      const marker = 'dns-rebind-marker-secret';
      const applyRes = await request(srv.port, {
        method: 'POST',
        path: '/apply',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: marker, modifications: [] }),
      });
      assert.equal(applyRes.status, 200);

      const rebindHost = `rebind.invalid:${srv.port}`;
      const twRes = await request(srv.port, {
        method: 'GET',
        path: '/tailwind-config',
        headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' },
      });
      assert.equal(twRes.status, 403);
      assert.equal(JSON.parse(twRes.body).ok, false);

      const waitRes = await request(srv.port, {
        method: 'GET',
        path: '/wait?timeout=1',
        headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' },
      });
      assert.equal(waitRes.status, 403);
      assert.equal(JSON.parse(waitRes.body).ok, false);
      assert.equal(waitRes.body.includes(marker), false);

      // O payload enfileirado deve permanecer intacto para o cliente local legítimo
      const legitWait = await request(srv.port, {
        method: 'GET',
        path: '/wait?timeout=1',
        headers: { Host: `127.0.0.1:${srv.port}` },
      });
      assert.equal(legitWait.status, 200);
      assert.equal(JSON.parse(legitWait.body).sessionId, marker);
    } finally {
      srv.stop();
    }
  });

  it('recusa Host não-loopback em todas as rotas (incluindo OPTIONS, /health, /events e /shutdown)', async () => {
    const srv = await startServer();
    try {
      const rebindHost = `rebind.invalid:${srv.port}`;
      const checks = [
        { method: 'OPTIONS', path: '/apply', headers: { Host: rebindHost, Origin: 'http://localhost:3000' } },
        { method: 'GET', path: '/health', headers: { Host: rebindHost } },
        { method: 'GET', path: '/ajeito-canvas.js', headers: { Host: rebindHost } },
        { method: 'GET', path: '/tailwind-config', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        { method: 'GET', path: '/tokens', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        { method: 'GET', path: '/tailwind-theme', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        { method: 'GET', path: '/apply-status', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        { method: 'GET', path: '/events?role=browser', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        { method: 'GET', path: '/wait?timeout=1', headers: { Host: rebindHost, 'Sec-Fetch-Site': 'same-origin' } },
        {
          method: 'POST',
          path: '/apply',
          headers: { Host: rebindHost, 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: 'evil', modifications: [] }),
        },
        {
          method: 'POST',
          path: '/events',
          headers: { Host: rebindHost, 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'toast', data: { message: 'x' } }),
        },
        { method: 'POST', path: '/shutdown', headers: { Host: rebindHost } },
      ];

      for (const reqOpts of checks) {
        const res = await request(srv.port, reqOpts);
        assert.equal(res.status, 403, `${reqOpts.method} ${reqOpts.path} deveria retornar 403, retornou ${res.status}`);
        assert.equal(JSON.parse(res.body).ok, false);
        assert.equal(res.headers['access-control-allow-origin'], undefined);
      }

      assert.equal(srv.isAlive(), true);
      const health = await request(srv.port, { path: '/health' });
      assert.equal(health.status, 200);
    } finally {
      srv.stop();
    }
  });

  it('aceita cabeçalhos Host de loopback válidos (localhost, 127.x.x.x e [::1], com ou sem porta)', async () => {
    const srv = await startServer();
    try {
      const validHosts = [
        `localhost:${srv.port}`,
        `LOCALHOST:${srv.port}`,
        `127.0.0.1:${srv.port}`,
        `127.0.1.1:${srv.port}`,
        `[::1]:${srv.port}`,
        'localhost',
        '127.0.0.1',
        '[::1]',
      ];

      for (const hostHeader of validHosts) {
        const tw = await request(srv.port, {
          method: 'GET',
          path: '/tailwind-config',
          headers: { Host: hostHeader },
        });
        assert.equal(tw.status, 200, `Host "${hostHeader}" deveria ser aceito em /tailwind-config (status ${tw.status})`);
        assert.equal(JSON.parse(tw.body).ok, true);

        const health = await request(srv.port, {
          method: 'GET',
          path: '/health',
          headers: { Host: hostHeader },
        });
        assert.equal(health.status, 200, `Host "${hostHeader}" deveria ser aceito em /health (status ${health.status})`);
      }
    } finally {
      srv.stop();
    }
  });

  it('recusa Host ausente, porta incorreta ou malformado com 403 sem derrubar o servidor', async () => {
    const srv = await startServer();
    try {
      // HTTP/1.0 sem cabeçalho Host -> req.headers.host === undefined
      const noHostRaw = await rawRequest(srv.port, 'GET /tailwind-config HTTP/1.0\r\nConnection: close\r\n\r\n');
      assert.equal(parseRawStatus(noHostRaw), 403, `HTTP/1.0 sem Host deveria retornar 403: ${noHostRaw}`);

      // Host vazio
      const emptyHostRaw = await rawRequest(srv.port, 'GET /tailwind-config HTTP/1.1\r\nHost:\r\nConnection: close\r\n\r\n');
      assert.equal(parseRawStatus(emptyHostRaw), 403, `Host vazio deveria retornar 403: ${emptyHostRaw}`);

      const wrongPort = srv.port === 4747 ? 4748 : 4747;
      const invalidHosts = [
        `127.0.0.1:80`,
        `localhost:80`,
        `localhost:${wrongPort}`,
        `127.0.0.1:${wrongPort}`,
        `[::1]:${wrongPort}`,
        'localhost:',
        'localhost:abc',
        `localhost:0${srv.port}`,
        `user@localhost:${srv.port}`,
        `user:pass@localhost:${srv.port}`,
        `localhost:${srv.port}/path`,
        `localhost:${srv.port}?x=1`,
        `localhost:${srv.port}#frag`,
        `localhost ${srv.port}`,
        '[::1',
        `[::1]extra`,
        `127.999.0.1:${srv.port}`,
        `0.0.0.0:${srv.port}`,
        `localhost.:${srv.port}`,
        `evil.localhost.example:${srv.port}`,
      ];

      for (const badHost of invalidHosts) {
        const res = await request(srv.port, {
          method: 'GET',
          path: '/tailwind-config',
          headers: { Host: badHost },
        });
        assert.equal(res.status, 403, `Host inválido "${badHost}" deveria retornar 403 (obtido ${res.status || res.error})`);
        assert.equal(JSON.parse(res.body).ok, false);
      }

      assert.equal(srv.isAlive(), true);
      assert.equal((await request(srv.port, { path: '/health' })).status, 200);
    } finally {
      srv.stop();
    }
  });

  it('permite hosts explícitos via AJEITO_ALLOWED_HOSTS e mantém 0.0.0.0 estrito quando AJEITO_HOST=0.0.0.0', async () => {
    const srv = await startServer({
      AJEITO_HOST: '0.0.0.0',
      AJEITO_ALLOWED_HOSTS: 'dev.internal, 192.168.50.10, [fd00::1]',
    });
    try {
      for (const allowed of [`dev.internal:${srv.port}`, `192.168.50.10:${srv.port}`, `[fd00::1]:${srv.port}`, `localhost:${srv.port}`]) {
        const res = await request(srv.port, {
          method: 'GET',
          path: '/tailwind-config',
          headers: { Host: allowed },
        });
        assert.equal(res.status, 200, `Host permitido "${allowed}" deveria retornar 200 (obtido ${res.status})`);
      }

      for (const blocked of [`rebind.invalid:${srv.port}`, `0.0.0.0:${srv.port}`, `dev.internal:${srv.port + 1}`]) {
        const res = await request(srv.port, {
          method: 'GET',
          path: '/tailwind-config',
          headers: { Host: blocked },
        });
        assert.equal(res.status, 403, `Host "${blocked}" deveria retornar 403 (obtido ${res.status})`);
      }
    } finally {
      srv.stop();
    }
  });

  it('permite o próprio endereço quando AJEITO_HOST é vinculado explicitamente a um IP não-loopback', async (t) => {
    const lan = Object.values(os.networkInterfaces())
      .flat()
      .find((i) => i && i.family === 'IPv4' && !i.internal);
    if (!lan) return t.skip('sem interface de rede externa');

    const srv = await startServer({ AJEITO_HOST: lan.address }, lan.address);
    try {
      const okRes = await request(srv.port, {
        host: lan.address,
        method: 'GET',
        path: '/tailwind-config',
        headers: { Host: `${lan.address}:${srv.port}` },
      });
      assert.equal(okRes.status, 200);

      const badRes = await request(srv.port, {
        host: lan.address,
        method: 'GET',
        path: '/tailwind-config',
        headers: { Host: `rebind.invalid:${srv.port}`, 'Sec-Fetch-Site': 'same-origin' },
      });
      assert.equal(badRes.status, 403);
    } finally {
      srv.stop();
    }
  });
});
