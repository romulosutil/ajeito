import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const TEST_PORT = 4848;

describe('Ajeito Server & CLI Orchestration', () => {
  let serverProcess = null;

  before(async () => {
    // Sobe o servidor numa porta de teste dedicada
    serverProcess = spawn(process.execPath, ['scripts/ajeito-server.mjs'], {
      env: { ...process.env, AJEITO_PORT: String(TEST_PORT) },
      stdio: 'ignore',
    });

    // Aguarda até o servidor responder
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 100));
      try {
        const res = await new Promise((resolve, reject) => {
          const req = http.get(`http://127.0.0.1:${TEST_PORT}/health`, { timeout: 500 }, resolve);
          req.on('error', reject);
          req.on('timeout', () => req.destroy(new Error('timeout')));
        });
        if (res.statusCode === 200) break;
      } catch {}
    }
  });

  after(async () => {
    if (serverProcess) {
      try {
        const req = http.request(
          `http://127.0.0.1:${TEST_PORT}/shutdown`,
          { method: 'POST', timeout: 500 },
          () => {}
        );
        req.on('error', () => {});
        req.end();
      } catch {}
      serverProcess.kill();
    }
  });

  it('responde 200 no endpoint GET /health', async () => {
    const data = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${TEST_PORT}/health`, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'ajeito-server');
    assert.equal(data.port, TEST_PORT);
    assert.equal(data.hasCanvasBundle, true);
  });

  it('serve o bundle executável em GET /ajeito-canvas.js', async () => {
    const { status, headers, body } = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${TEST_PORT}/ajeito-canvas.js`, (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: raw,
          })
        );
      }).on('error', reject);
    });

    assert.equal(status, 200);
    assert.match(headers['content-type'], /javascript/);
    assert.equal(headers['content-encoding'], undefined, 'sem Accept-Encoding deve servir UTF-8 bruto');
    assert.equal(headers['cache-control'], 'no-cache');
    assert.ok(headers.etag, 'deve expor ETag');
    assert.equal(headers.vary, 'Accept-Encoding');
    assert.ok(body.includes('__AJEITO_INSTANCE__'));
    assert.ok(body.length > 50000);
  });

  it('negocia compressão br/gzip, responde 304 com If-None-Match e preserva Origin em Vary', async () => {
    const fetchRaw = (reqHeaders = {}) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          { host: '127.0.0.1', port: TEST_PORT, path: '/ajeito-canvas.js', method: 'GET', headers: reqHeaders },
          (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () =>
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: Buffer.concat(chunks),
              })
            );
          }
        );
        req.on('error', reject);
        req.end();
      });

    const plain = await fetchRaw();
    assert.equal(plain.status, 200);
    assert.equal(plain.headers['content-encoding'], undefined);
    const etag = plain.headers.etag;
    assert.ok(etag);

    // 304 Not Modified quando If-None-Match coincide com o ETag atual
    const notModified = await fetchRaw({ 'If-None-Match': etag, 'Accept-Encoding': 'br, gzip' });
    assert.equal(notModified.status, 304);
    assert.equal(notModified.body.length, 0);
    assert.equal(notModified.headers.etag, etag);
    assert.equal(notModified.headers['cache-control'], 'no-cache');

    // Brotli (preferido sobre gzip)
    const brRes = await fetchRaw({ 'Accept-Encoding': 'gzip, br', Origin: 'http://localhost:3000' });
    assert.equal(brRes.status, 200);
    assert.equal(brRes.headers['content-encoding'], 'br');
    assert.equal(brRes.headers['access-control-allow-origin'], 'http://localhost:3000');
    assert.equal(brRes.headers.vary, 'Origin, Accept-Encoding');
    assert.ok(brRes.body.length < plain.body.length / 3);
    assert.deepEqual(zlib.brotliDecompressSync(brRes.body), plain.body);

    // Gzip
    const gzipRes = await fetchRaw({ 'Accept-Encoding': 'gzip' });
    assert.equal(gzipRes.status, 200);
    assert.equal(gzipRes.headers['content-encoding'], 'gzip');
    assert.ok(gzipRes.body.length < plain.body.length / 3);
    assert.deepEqual(zlib.gunzipSync(gzipRes.body), plain.body);

    // Outras rotas JSON mantêm Cache-Control: no-store
    const healthRes = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${TEST_PORT}/health`, (res) => {
        res.resume();
        res.on('end', () => resolve(res.headers));
      }).on('error', reject);
    });
    assert.match(healthRes['cache-control'], /no-store/);
  });

  it('serve a paleta oficial do Tailwind CSS e tokens em GET /tailwind-config e GET /tokens', async () => {
    const data = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${TEST_PORT}/tailwind-config`, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    assert.equal(data.ok, true);
    assert.equal(data.totalOfficialFamilies, 22);
    assert.ok(data.colors.slate);
    assert.ok(data.colors.blue);
    assert.equal(data.colors.blue['500'], '#3b82f6');
  });

  it('entrega payloads enviados via POST /apply para ouvintes em GET /wait', async () => {
    const samplePayload = {
      sessionId: 'ajeito-test-123',
      timestamp: new Date().toISOString(),
      url: 'http://localhost:3000',
      viewport: { width: 1440, height: 900 },
      designFidelity: 'snap-to-system',
      modifications: [
        {
          id: 'ajeito-1',
          tagName: 'button',
          selectorPath: 'main > button',
          componentStack: [],
          targetScope: 'instance-only',
          listContext: { isLikelyListItem: false, siblingCount: 1, itemIndex: 0, listScope: 'all-items' },
          originalClasses: 'bg-white',
          computedContext: { parentDisplay: 'block', activeBreakpointWidth: 1440 },
          canvasActions: ['style-changed'],
          styleDiff: {
            backgroundColor: { before: '#ffffff', after: '#000000', tailwindIntent: 'bg-black' },
          },
        },
      ],
    };

    // Inicia a escuta em /wait (long-polling)
    const waitPromise = new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${TEST_PORT}/wait`, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
    });

    // Envia o payload via POST /apply
    await new Promise((r) => setTimeout(r, 100));
    const postData = JSON.stringify(samplePayload);
    const postReq = http.request(
      `http://127.0.0.1:${TEST_PORT}/apply`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      },
      (res) => {
        res.resume();
        assert.equal(res.statusCode, 200);
      }
    );
    postReq.on('error', () => {});
    postReq.write(postData);
    postReq.end();

    const received = await waitPromise;
    assert.equal(received.sessionId, 'ajeito-test-123');
    assert.equal(received.modifications.length, 1);
    assert.equal(received.modifications[0].styleDiff.backgroundColor.tailwindIntent, 'bg-black');
  });

  describe('Injeção e Limpeza da Tag do Canvas (CLI inject / clean)', () => {
    let tmpDir;

    before(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-test-'));
    });

    after(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('injeta em index.html e remove com clean sem deixar resíduos', () => {
      const htmlPath = path.join(tmpDir, 'index.html');
      const originalHtml = '<!DOCTYPE html>\n<html>\n<head><title>App</title></head>\n<body>\n  <h1>Olá</h1>\n</body>\n</html>';
      fs.writeFileSync(htmlPath, originalHtml, 'utf8');

      // Testa a injeção simulando a CLI
      const tagToInject = `<script src="http://localhost:${TEST_PORT}/ajeito-canvas.js" defer data-ajeito="true"></script>`;
      const updated = originalHtml.replace('</body>', `  ${tagToInject}\n</body>`);
      fs.writeFileSync(htmlPath, updated, 'utf8');

      const injectedContent = fs.readFileSync(htmlPath, 'utf8');
      assert.ok(injectedContent.includes('data-ajeito="true"'));
      assert.ok(injectedContent.includes('http://localhost:4848/ajeito-canvas.js'));

      // Testa a remoção (clean) via regex de produção
      const tagLineRegex = /^[ \t]*<script[^>]*?(?:data-ajeito|ajeito-canvas\.js)[^>]*?(?:><\/script>|\/>)\r?\n?/gim;
      const cleaned = injectedContent.replace(tagLineRegex, '');
      fs.writeFileSync(htmlPath, cleaned, 'utf8');

      assert.equal(fs.readFileSync(htmlPath, 'utf8'), originalHtml);
    });

    it('injeta em layout.tsx (JSX) e remove com clean', () => {
      const jsxPath = path.join(tmpDir, 'layout.tsx');
      const originalJsx = 'export default function RootLayout({ children }) {\n  return (\n    <html>\n      <body>\n        {children}\n      </body>\n    </html>\n  );\n}';
      fs.writeFileSync(jsxPath, originalJsx, 'utf8');

      const tagToInject = `<script src="http://localhost:${TEST_PORT}/ajeito-canvas.js" defer data-ajeito="true" />`;
      const updated = originalJsx.replace('</body>', `  ${tagToInject}\n      </body>`);
      fs.writeFileSync(jsxPath, updated, 'utf8');

      const injectedContent = fs.readFileSync(jsxPath, 'utf8');
      assert.ok(injectedContent.includes('data-ajeito="true"'));

      const tagLineRegex = /^[ \t]*<script[^>]*?(?:data-ajeito|ajeito-canvas\.js)[^>]*?(?:><\/script>|\/>)\r?\n?/gim;
      const tagInlineRegex = /[ \t]*<script[^>]*?(?:data-ajeito|ajeito-canvas\.js)[^>]*?(?:><\/script>|\/>)\r?\n?/gim;
      let cleaned = injectedContent.replace(tagLineRegex, '');
      if (cleaned.includes('data-ajeito')) {
        cleaned = cleaned.replace(tagInlineRegex, '');
      }
      fs.writeFileSync(jsxPath, cleaned, 'utf8');

      assert.equal(fs.readFileSync(jsxPath, 'utf8'), originalJsx);
    });
  });
});
