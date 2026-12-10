import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Rebuild sob demanda de `/ajeito-canvas.js` e modo watch (`AJEITO_WATCH=1`).
 *
 * Roda num CLONE temporário de `scripts/` + `src-canvas/` (o servidor e o bundler resolvem
 * caminhos a partir do próprio `__dirname`), portanto o `scripts/ajeito-canvas.js` versionado
 * do repositório nunca é reescrito durante a suíte.
 */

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

function cloneProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-rebuild-'));
  fs.cpSync(path.join(REPO_ROOT, 'scripts'), path.join(root, 'scripts'), { recursive: true });
  fs.cpSync(path.join(REPO_ROOT, 'src-canvas'), path.join(root, 'src-canvas'), { recursive: true });
  return root;
}

async function startServer(root, extraEnv = {}) {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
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
      healthy = (await fetch(`${baseUrl}/health`)).status === 200;
    } catch {}
  }
  assert.ok(healthy, 'servidor do clone não respondeu em /health');

  return {
    baseUrl,
    async stop() {
      if (proc.exitCode === null) {
        proc.kill();
        await Promise.race([exited, sleep(2000)]);
      }
    },
  };
}

/** Cliente SSE mínimo: acumula eventos nomeados e permite aguardar por um deles. */
async function openSSE(baseUrl, role) {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}/events?role=${role}`, { signal: controller.signal });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const events = [];
  let buffer = '';

  (async () => {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let sep;
        while ((sep = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          let name = 'message';
          const dataLines = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) name = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (dataLines.length === 0) continue;
          let data = dataLines.join('\n');
          try {
            data = JSON.parse(data);
          } catch {}
          events.push({ event: name, data });
        }
      }
    } catch {
      // abortado
    }
  })();

  return {
    events,
    async waitFor(predicate, timeoutMs = 15000, from = 0) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const idx = events.findIndex((e, i) => i >= from && predicate(e));
        if (idx !== -1) return { event: events[idx], index: idx };
        await sleep(50);
      }
      throw new Error(`Timeout aguardando evento SSE. Recebidos: ${JSON.stringify(events.map((e) => e.event))}`);
    },
    close() {
      controller.abort();
    },
  };
}

describe('Servidor — rebuild sob demanda do bundle (zero-config)', () => {
  let root;
  let server;

  before(async () => {
    root = cloneProject();
    server = await startServer(root);
  });

  after(async () => {
    await server?.stop();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('recompila e regrava o bundle quando está mais velho que as fontes', async () => {
    const bundlePath = path.join(root, 'scripts', 'ajeito-canvas.js');
    fs.writeFileSync(bundlePath, '/* BUNDLE_OBSOLETO */');
    const past = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    fs.utimesSync(bundlePath, past, past);

    const res = await fetch(`${server.baseUrl}/ajeito-canvas.js`);
    const body = await res.text();

    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /javascript/);
    assert.ok(!body.includes('BUNDLE_OBSOLETO'), 'serviu o bundle obsoleto');
    assert.match(body, /AjeitoCanvasApp/);

    const onDisk = fs.readFileSync(bundlePath, 'utf8');
    assert.ok(!onDisk.includes('BUNDLE_OBSOLETO'), 'bundle em disco não foi regravado');
    assert.match(onDisk, /AjeitoCanvasApp/);
  });

  it('invalida ETag e buffers em cache ao editar um arquivo em src-canvas/', async () => {
    const firstRes = await fetch(`${server.baseUrl}/ajeito-canvas.js`);
    assert.equal(firstRes.status, 200);
    const firstEtag = firstRes.headers.get('etag');
    assert.ok(firstEtag, 'deveria retornar ETag');

    const cachedRes = await fetch(`${server.baseUrl}/ajeito-canvas.js`, {
      headers: { 'If-None-Match': firstEtag },
    });
    assert.equal(cachedRes.status, 304);

    const target = path.join(root, 'src-canvas', 'ui', 'icons.ts');
    const original = fs.readFileSync(target, 'utf8');
    try {
      fs.writeFileSync(target, `${original}\nexport const __ETAG_INVALIDATE_MARKER = 'etag-fresh-v2';\n`);
      const future = new Date(Date.now() + 5000);
      fs.utimesSync(target, future, future);

      const updatedRes = await fetch(`${server.baseUrl}/ajeito-canvas.js`, {
        headers: { 'If-None-Match': firstEtag },
      });
      assert.equal(updatedRes.status, 200);
      const updatedEtag = updatedRes.headers.get('etag');
      assert.ok(updatedEtag && updatedEtag !== firstEtag, 'ETag deveria mudar após recompilação');
      const updatedBody = await updatedRes.text();
      assert.match(updatedBody, /etag-fresh-v2/);
    } finally {
      fs.writeFileSync(target, original);
    }
  });

  it('gera o bundle do zero quando o arquivo compilado não existe', async () => {
    const bundlePath = path.join(root, 'scripts', 'ajeito-canvas.js');
    fs.rmSync(bundlePath, { force: true });

    const res = await fetch(`${server.baseUrl}/ajeito-canvas.js`);
    const body = await res.text();

    assert.equal(res.status, 200);
    assert.match(body, /AjeitoCanvasApp/);
    assert.ok(fs.existsSync(bundlePath), 'bundle não foi criado em disco');
  });

  it('nunca devolve 500: com fonte quebrada serve o último bundle válido', async () => {
    const bundlePath = path.join(root, 'scripts', 'ajeito-canvas.js');
    const target = path.join(root, 'src-canvas', 'ui', 'icons.ts');
    const original = fs.readFileSync(target, 'utf8');
    const goodBundle = fs.readFileSync(bundlePath, 'utf8');

    fs.writeFileSync(target, `${original}\nfunction ((( quebrado {{\n`);
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(target, future, future);

    try {
      const res = await fetch(`${server.baseUrl}/ajeito-canvas.js`);
      const body = await res.text();
      assert.equal(res.status, 200);
      assert.equal(body, goodBundle, 'deveria servir o último bundle válido');

      const health = await (await fetch(`${server.baseUrl}/health`)).json();
      assert.ok(health.lastBundleError, '/health deveria expor lastBundleError');
    } finally {
      fs.writeFileSync(target, original);
    }
  });
});

describe('Servidor — modo watch (AJEITO_WATCH=1) publica reload via SSE', () => {
  let root;
  let server;
  let browser;

  before(async () => {
    root = cloneProject();
    server = await startServer(root, { AJEITO_WATCH: '1' });
    browser = await openSSE(server.baseUrl, 'browser');
    await browser.waitFor((e) => e.event === 'handshake', 5000);
  });

  after(async () => {
    browser?.close();
    await server?.stop();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('expõe watchMode=true em /health', async () => {
    const health = await (await fetch(`${server.baseUrl}/health`)).json();
    assert.equal(health.watchMode, true);
  });

  it('recompila ao alterar uma fonte e envia reload + toast de sucesso', async () => {
    const target = path.join(root, 'src-canvas', 'core', 'event-shield.ts');
    const from = browser.events.length;
    fs.appendFileSync(target, "\nexport const __WATCH_SENTINEL_OK = 'watch-sentinel-ok';\n");

    await browser.waitFor((e) => e.event === 'reload', 20000, from);
    const { event: toast } = await browser.waitFor((e) => e.event === 'toast' && e.data?.type === 'success', 5000, from);
    assert.ok(toast.data.message);

    const bundle = fs.readFileSync(path.join(root, 'scripts', 'ajeito-canvas.js'), 'utf8');
    assert.match(bundle, /watch-sentinel-ok/);
  });

  it('avisa com toast de erro quando a fonte não compila e se recupera depois', async () => {
    const target = path.join(root, 'src-canvas', 'ui', 'icons.ts');
    const original = fs.readFileSync(target, 'utf8');

    let from = browser.events.length;
    fs.writeFileSync(target, `${original}\nfunction ((( quebrado {{\n`);
    await browser.waitFor((e) => e.event === 'toast' && e.data?.type === 'error', 20000, from);

    from = browser.events.length;
    fs.writeFileSync(target, original);
    await browser.waitFor((e) => e.event === 'reload', 20000, from);
  });
});
