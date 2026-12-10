import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  createBundleCache,
  acceptsGzip,
  matchesEtag,
  appendVary,
} from '../scripts/server/bundle-cache.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function rawRequest(port, pathname, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: pathname, method: 'GET', headers },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('HTTP timeout')));
    req.end();
  });
}

function cloneProject({ includeSrc = true, includeBundle = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-bundle-cache-'));
  fs.cpSync(path.join(REPO_ROOT, 'scripts'), path.join(root, 'scripts'), { recursive: true });
  if (!includeBundle) {
    fs.rmSync(path.join(root, 'scripts', 'ajeito-canvas.js'), { force: true });
  }
  if (includeSrc) {
    fs.cpSync(path.join(REPO_ROOT, 'src-canvas'), path.join(root, 'src-canvas'), { recursive: true });
  }
  return root;
}

async function startServer(root, extraEnv = {}) {
  const port = await getFreePort();
  const proc = spawn(process.execPath, [path.join(root, 'scripts', 'ajeito-server.mjs')], {
    cwd: root,
    env: { ...process.env, AJEITO_PORT: String(port), AJEITO_FOREGROUND: '1', AJEITO_WATCH: '', ...extraEnv },
    stdio: 'ignore',
  });
  const exited = new Promise((resolve) => proc.once('exit', resolve));

  let healthy = false;
  for (let i = 0; i < 60 && !healthy; i++) {
    await sleep(100);
    try {
      const res = await rawRequest(port, '/health');
      healthy = res.status === 200;
    } catch {}
  }
  assert.ok(healthy, 'servidor não respondeu em /health');

  return {
    port,
    async stop() {
      if (proc.exitCode === null) {
        proc.kill();
        await Promise.race([exited, sleep(2000)]);
      }
    },
  };
}

describe('scripts/server/bundle-cache.mjs — helpers HTTP e cache em memória', () => {
  it('acceptsGzip reconhece gzip e respeita q=0', () => {
    assert.equal(acceptsGzip(undefined), false);
    assert.equal(acceptsGzip(''), false);
    assert.equal(acceptsGzip('br, deflate'), false);
    assert.equal(acceptsGzip('gzip'), true);
    assert.equal(acceptsGzip('br, gzip, deflate'), true);
    assert.equal(acceptsGzip(['deflate', 'GZIP;q=0.8']), true);
    assert.equal(acceptsGzip('gzip;q=0'), false);
    assert.equal(acceptsGzip('br, gzip;q=0.000'), false);
  });

  it('matchesEtag suporta ETag forte, fraco (W/), lista e coringa (*)', () => {
    const tag = '"abc123"';
    assert.equal(matchesEtag(undefined, tag), false);
    assert.equal(matchesEtag('', tag), false);
    assert.equal(matchesEtag('"other"', tag), false);
    assert.equal(matchesEtag('"abc123"', tag), true);
    assert.equal(matchesEtag('W/"abc123"', tag), true);
    assert.equal(matchesEtag('"foo", W/"abc123", "bar"', tag), true);
    assert.equal(matchesEtag(['"foo"', '"abc123"'], tag), true);
    assert.equal(matchesEtag('*', tag), true);
  });

  it('appendVary mescla Accept-Encoding sem sobrescrever Origin e sem duplicar', () => {
    const makeRes = (initial) => {
      let current = initial;
      return {
        getHeader: () => current,
        setHeader: (_name, val) => {
          current = val;
        },
        value: () => current,
      };
    };

    const r1 = makeRes(undefined);
    appendVary(r1, 'Accept-Encoding');
    assert.equal(r1.value(), 'Accept-Encoding');

    const r2 = makeRes('Origin');
    appendVary(r2, 'Accept-Encoding');
    assert.equal(r2.value(), 'Origin, Accept-Encoding');

    const r3 = makeRes(['Origin', 'accept-encoding']);
    appendVary(r3, 'Accept-Encoding');
    assert.equal(r3.value(), 'Origin, accept-encoding');
  });

  it('coalesce leituras concorrentes e invalida quando mtime/size mudam ou invalidate() é chamado', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cache-unit-'));
    const filePath = path.join(tmpDir, 'bundle.js');
    fs.writeFileSync(filePath, 'console.log("v1");'.repeat(100), 'utf8');

    let readCount = 0;
    let compressCount = 0;
    const cache = createBundleCache(filePath, {
      readFile: async (p) => {
        readCount++;
        await sleep(25);
        return fsPromises.readFile(p);
      },
      compress: async (buf) => {
        compressCount++;
        return zlib.gzipSync(buf, { level: 6 });
      },
    });

    try {
      // Rajada concorrente a frio: 1 leitura e 1 compressão
      const burst = await Promise.all(Array.from({ length: 8 }, () => cache.get()));
      assert.equal(readCount, 1);
      assert.equal(compressCount, 1);
      for (const item of burst) {
        assert.ok(item);
        assert.equal(item.etag, burst[0].etag);
        assert.equal(zlib.gunzipSync(item.gzip).toString('utf8'), item.raw.toString('utf8'));
      }

      // Hit em memória sem nova leitura
      const warm = await cache.get();
      assert.equal(warm, burst[0]);
      assert.equal(readCount, 1);

      // Troca de conteúdo em disco invalida automaticamente por mtime/size
      fs.writeFileSync(filePath, 'console.log("v2-updated");'.repeat(120), 'utf8');
      const updated = await cache.get();
      assert.equal(readCount, 2);
      assert.equal(compressCount, 2);
      assert.notEqual(updated.etag, burst[0].etag);

      // Invalidação explícita força releitura
      cache.invalidate();
      const reloaded = await cache.get();
      assert.equal(readCount, 3);
      assert.equal(reloaded.etag, updated.etag);

      // Arquivo vazio ou removido retorna null
      fs.writeFileSync(filePath, '', 'utf8');
      assert.equal(await cache.get(), null);
      fs.rmSync(filePath, { force: true });
      assert.equal(await cache.get(), null);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Servidor — cache em memória, ETag, 304, gzip e Vary em GET /ajeito-canvas.js', () => {
  let root;
  let server;

  before(async () => {
    root = cloneProject({ includeSrc: true, includeBundle: true });
    server = await startServer(root);
  });

  after(async () => {
    await server?.stop();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('retorna Cache-Control: no-cache, ETag, Content-Length e Vary preservando Origin', async () => {
    const noOrigin = await rawRequest(server.port, '/ajeito-canvas.js');
    assert.equal(noOrigin.status, 200);
    assert.equal(noOrigin.headers['cache-control'], 'no-cache');
    assert.match(noOrigin.headers['content-type'] || '', /javascript/);
    assert.match(noOrigin.headers.etag || '', /^"[0-9a-f]{64}"$/);
    assert.equal(noOrigin.headers['content-encoding'], undefined);
    assert.equal(noOrigin.headers['content-length'], String(noOrigin.body.length));
    assert.equal(noOrigin.headers.vary, 'Accept-Encoding');

    const withOrigin = await rawRequest(server.port, '/ajeito-canvas.js', {
      Origin: 'http://localhost:3000',
    });
    assert.equal(withOrigin.status, 200);
    assert.equal(withOrigin.headers['access-control-allow-origin'], 'http://localhost:3000');
    assert.equal(withOrigin.headers.vary, 'Origin, Accept-Encoding');
    assert.equal(withOrigin.headers.etag, noOrigin.headers.etag);

    // Outras rotas mantêm Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate
    const health = await rawRequest(server.port, '/health');
    assert.equal(
      health.headers['cache-control'],
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
  });

  it('retorna 304 Not Modified com corpo vazio quando If-None-Match bate com o ETag', async () => {
    const first = await rawRequest(server.port, '/ajeito-canvas.js');
    const etag = first.headers.etag;
    assert.ok(etag);

    const revalidated = await rawRequest(server.port, '/ajeito-canvas.js', {
      Origin: 'http://localhost:3000',
      'If-None-Match': etag,
    });
    assert.equal(revalidated.status, 304);
    assert.equal(revalidated.body.length, 0);
    assert.equal(revalidated.headers.etag, etag);
    assert.equal(revalidated.headers['cache-control'], 'no-cache');
    assert.equal(revalidated.headers.vary, 'Origin, Accept-Encoding');

    // ETag fraco também satisfaz If-None-Match
    const weakRevalidated = await rawRequest(server.port, '/ajeito-canvas.js', {
      'If-None-Match': `W/${etag}`,
    });
    assert.equal(weakRevalidated.status, 304);
    assert.equal(weakRevalidated.body.length, 0);
  });

  it('negocia Content-Encoding: gzip quando Accept-Encoding inclui gzip e serve raw caso contrário', async () => {
    const rawRes = await rawRequest(server.port, '/ajeito-canvas.js');
    const gzipRes = await rawRequest(server.port, '/ajeito-canvas.js', {
      'Accept-Encoding': 'gzip, deflate',
    });

    assert.equal(gzipRes.status, 200);
    assert.equal(gzipRes.headers['content-encoding'], 'gzip');
    assert.equal(gzipRes.headers['content-length'], String(gzipRes.body.length));
    assert.equal(gzipRes.headers.etag, rawRes.headers.etag);
    assert.ok(gzipRes.body.length < 250 * 1024, `esperava gzip < 250KB, veio ${gzipRes.body.length} bytes`);
    assert.ok(gzipRes.body.length < rawRes.body.length * 0.4);

    const inflated = zlib.gunzipSync(gzipRes.body);
    assert.equal(inflated.equals(rawRes.body), true);

    // gzip;q=0 deve receber resposta sem compressão
    const rejectedGzip = await rawRequest(server.port, '/ajeito-canvas.js', {
      'Accept-Encoding': 'gzip;q=0',
    });
    assert.equal(rejectedGzip.status, 200);
    assert.equal(rejectedGzip.headers['content-encoding'], undefined);
    assert.equal(rejectedGzip.body.equals(rawRes.body), true);
  });

  it('invalida o cache quando scripts/ajeito-canvas.js é substituído em disco ou recompilado', async () => {
    const bundlePath = path.join(root, 'scripts', 'ajeito-canvas.js');
    const initial = await rawRequest(server.port, '/ajeito-canvas.js');
    const initialEtag = initial.headers.etag;

    // Substitui em disco com mtime futuro (para não disparar rebuild)
    const replacedCode = `${initial.body.toString('utf8')}\n// replaced-on-disk-sentinel\n`;
    fs.writeFileSync(bundlePath, replacedCode, 'utf8');
    const future = new Date(Date.now() + 60_000);
    fs.utimesSync(bundlePath, future, future);

    const afterReplace = await rawRequest(server.port, '/ajeito-canvas.js', {
      'If-None-Match': initialEtag,
    });
    assert.equal(afterReplace.status, 200);
    assert.notEqual(afterReplace.headers.etag, initialEtag);
    assert.match(afterReplace.body.toString('utf8'), /replaced-on-disk-sentinel/);

    // Agora envelhece o bundle para disparar rebuild sob demanda
    const past = new Date(Date.now() - 60_000);
    fs.utimesSync(bundlePath, past, past);

    const afterRebuild = await rawRequest(server.port, '/ajeito-canvas.js', {
      'If-None-Match': afterReplace.headers.etag,
    });
    assert.equal(afterRebuild.status, 200);
    assert.notEqual(afterRebuild.headers.etag, afterReplace.headers.etag);
    assert.ok(!afterRebuild.body.toString('utf8').includes('replaced-on-disk-sentinel'));
  });
});

describe('Servidor — fallback sem bundle em disco mantém Cache-Control: no-store', () => {
  let root;
  let server;

  before(async () => {
    root = cloneProject({ includeSrc: false, includeBundle: false });
    server = await startServer(root);
  });

  after(async () => {
    await server?.stop();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('serve getFallbackBootstrapScript() com Cache-Control: no-store quando não há bundle', async () => {
    const res = await rawRequest(server.port, '/ajeito-canvas.js', {
      'Accept-Encoding': 'gzip',
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['content-encoding'], undefined);
    assert.equal(res.headers.etag, undefined);
    assert.match(res.body.toString('utf8'), /__AJEITO_BOOTSTRAPPED__/);
  });
});
