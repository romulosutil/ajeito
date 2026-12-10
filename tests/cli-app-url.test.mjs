import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync, execFile } from 'node:child_process';
import {
  parsePortFromScript,
  parseConfigPorts,
  parseAngularPorts,
  parseEnvPorts,
  detectFramework,
  collectAppCandidates,
  detectDevCommand,
  probeAppUrl,
  resolveAppStatus,
  normalizeRoute,
  parseAppArgs,
  parseAppUrlEnv,
} from '../scripts/cli/app-url.mjs';

const ROOT = path.resolve('.');
const CLI = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');
const FAST = { fallbackPorts: [], timeoutMs: 400, hosts: ['127.0.0.1'] };

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });

const tmpDirs = [];
function mkProject(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-app-'));
  tmpDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, typeof content === 'string' ? content : JSON.stringify(content));
  }
  return dir;
}
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

/** Versão assíncrona: o servidor HTTP do próprio teste precisa do event loop livre para responder. */
function runCliAsync(args, opts = {}) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [CLI, ...args],
      { cwd: opts.cwd || os.tmpdir(), env: { ...process.env, AJEITO_PORT: '47993', AJEITO_APP_URL: '' }, timeout: 20000 },
      (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stdout, stderr })
    );
  });
}

const pairs = (r) => r.candidates.map((c) => [c.port, c.source]);

function runCli(args, opts = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    cwd: opts.cwd || os.tmpdir(),
    env: { ...process.env, AJEITO_PORT: '47993', AJEITO_APP_URL: '', ...(opts.env || {}) },
    timeout: 20000,
  });
}

describe('ajeito app: parsing de scripts e configs', () => {
  it('extrai a porta dos formatos comuns de script', () => {
    assert.equal(parsePortFromScript('vite --port 4173'), 4173);
    assert.equal(parsePortFromScript('next dev -p 3001'), 3001);
    assert.equal(parsePortFromScript('PORT=4000 react-scripts start'), 4000);
    assert.equal(parsePortFromScript('vue-cli-service serve --port=8081'), 8081);
    assert.equal(parsePortFromScript('cross-env PORT=4100 node server.js'), 4100);
    assert.equal(parsePortFromScript('vite'), null);
    assert.equal(parsePortFromScript('tsc -p tsconfig.json'), null);
    assert.equal(parsePortFromScript('VITE_PORT=9999 vite'), null);
    assert.equal(parsePortFromScript(undefined), null);
  });

  it('identifica o framework pelo comando e pelas dependências', () => {
    assert.equal(detectFramework('vite', null), 'vite');
    assert.equal(detectFramework('next dev', null), 'next');
    assert.equal(detectFramework('nuxi dev', null), 'nuxt');
    assert.equal(detectFramework('ng serve', null), 'angular');
    assert.equal(detectFramework('vue-cli-service serve', null), 'vue-cli');
    assert.equal(detectFramework('node x.js', { devDependencies: { '@sveltejs/kit': '2', vite: '5' } }), 'sveltekit');
    assert.equal(detectFramework('', { dependencies: { astro: '4' } }), 'astro');
    assert.equal(detectFramework('node x.js', {}), null);
  });

  it('vite.config: lê server.port no 1º nível (ignora hmr.port e comentários)', () => {
    const cfg = `
      // server: { port: 1111 }
      export default defineConfig({
        plugins: [vue()],
        server: { hmr: { port: 24678 }, host: true, port: 4173 },
        preview: { port: Number(process.env.PREVIEW) || 4300 },
      });`;
    assert.deepEqual(parseConfigPorts(cfg, ['server']), [4173]);
    assert.deepEqual(parseConfigPorts(cfg, ['server', 'preview']), [4173, 4300]);
    assert.deepEqual(parseConfigPorts('export default { devServer: { port: 3100 } }', ['devServer']), [3100]);
    assert.deepEqual(parseConfigPorts('export default {}', ['server']), []);
  });

  it('angular.json: serve.options.port', () => {
    const json = JSON.stringify({ projects: { web: { architect: { serve: { options: { port: 4300 } } } } } });
    assert.deepEqual(parseAngularPorts(json), [4300]);
  });

  it('.env: considera SOMENTE PORT= e VITE_PORT=', () => {
    const text = 'API_KEY=segredo123\nDATABASE_URL=postgres://x:5432/db\n# PORT=1\nVITE_PORT=5174\nexport PORT="3005"\nOTHER_PORT=7777\n';
    assert.deepEqual(parseEnvPorts(text), [5174, 3005]);
  });

  it('normaliza rota e argumentos; AJEITO_APP_URL vira host/porta', () => {
    assert.equal(normalizeRoute('inbox'), '/inbox');
    assert.equal(normalizeRoute('//a//b?x=1'), '/a/b?x=1');
    assert.equal(normalizeRoute(null), '/');
    const a = parseAppArgs(['--json', '--wait', '5', '--route', '/inbox', '--port=4173', '--cwd', 'web']);
    assert.deepEqual(a, { json: true, wait: 5, route: '/inbox', port: '4173', cwd: 'web' });
    assert.deepEqual(parseAppUrlEnv('http://127.0.0.1:5199/app'), { host: '127.0.0.1', port: 5199, protocol: 'http:', pathname: '/app' });
    assert.equal(parseAppUrlEnv('::lixo::'), null);
  });
});

describe('ajeito app: candidatas e devCommand', () => {
  it('ordem de prioridade, dedupe e exclusão da porta do Ajeito', () => {
    const root = mkProject({
      'package.json': {
        scripts: { dev: 'vite --port 4747', start: 'vite --port 5000', preview: 'vite preview --port 4173' },
        devDependencies: { vite: '5' },
      },
      'vite.config.ts': 'export default { server: { port: 5000 }, preview: { port: 4174 } }',
      '.env': 'SECRET=x\nPORT=3005\n',
    });
    const r = collectAppCandidates(root, { fallbackPorts: [5173, 3000, 4747], ajeitoPort: 4747 });
    assert.deepEqual(pairs(r), [
      [5000, 'package.json:start'],
      [4173, 'package.json:preview'],
      [4174, 'config:vite.config.ts'],
      [3005, 'env-file:.env'],
      [5173, 'default:vite'],
      [3000, 'fallback'],
    ]);
    assert.equal(r.framework, 'vite');
    assert.ok(!r.candidates.some((c) => c.port === 4747));
  });

  it('--port é exclusivo (não mistura com a detecção)', () => {
    const root = mkProject({ 'package.json': { scripts: { dev: 'vite --port 4173' } } });
    assert.deepEqual(pairs(collectAppCandidates(root, { port: '5001', fallbackPorts: [3000] })), [[5001, 'flag']]);
    assert.deepEqual(pairs(collectAppCandidates(root, { appUrl: 'http://localhost:5002', fallbackPorts: [] })), [[5002, 'env']]);
  });

  it('frontend/ em subpasta (caso Vue/Vite): acha porta, framework e devCommand', () => {
    const root = mkProject({
      'package.json': { name: 'mono', scripts: { lint: 'eslint .' } },
      'frontend/package.json': { scripts: { dev: 'vite' }, dependencies: { vue: '3' }, devDependencies: { vite: '5' } },
      'frontend/vite.config.mts': 'export default defineConfig({ server: { port: 4173 } })',
      'frontend/pnpm-lock.yaml': '',
    });
    const r = collectAppCandidates(root, { fallbackPorts: [] });
    assert.deepEqual(pairs(r), [[4173, 'config:frontend/vite.config.mts'], [5173, 'default:vite']]);
    assert.deepEqual(detectDevCommand(path.join(root, 'frontend'), root), { cwd: 'frontend', command: 'pnpm dev' });
  });

  it('usa o diretório do arquivo injetado (.ajeito-state.json) para achar o package.json', () => {
    const root = mkProject({
      'package.json': { scripts: {} },
      'packages/site/package.json': { scripts: { dev: 'next dev -p 3010' } },
      'packages/site/app/layout.tsx': '',
      '.ajeito-state.json': { injectedFile: 'packages/site/app/layout.tsx' },
    });
    const r = collectAppCandidates(root, { fallbackPorts: [] });
    assert.deepEqual(pairs(r), [[3010, 'package.json:dev'], [3000, 'default:next']]);
  });

  it('devCommand por lockfile e preferência dev > start > serve', () => {
    const mk = (lock, scripts) => mkProject({ 'package.json': { scripts }, ...(lock ? { [lock]: '' } : {}) });
    assert.equal(detectDevCommand(mk('yarn.lock', { dev: 'vite', start: 'x' })).command, 'yarn dev');
    assert.equal(detectDevCommand(mk('bun.lockb', { start: 'x' })).command, 'bun run start');
    assert.equal(detectDevCommand(mk('bun.lock', { serve: 'x' })).command, 'bun run serve');
    assert.equal(detectDevCommand(mk(null, { serve: 'x', start: 'y' })).command, 'npm run start');
    assert.equal(detectDevCommand(mk(null, { dev: 'vite' })).cwd, '.');
    assert.equal(detectDevCommand(mk(null, { build: 'vite build' })), null);
    // lockfile só na raiz (monorepo) vale para o app em subpasta
    const root = mkProject({ 'pnpm-lock.yaml': '', 'web/package.json': { scripts: { dev: 'vite' } } });
    assert.deepEqual(detectDevCommand(path.join(root, 'web'), root), { cwd: 'web', command: 'pnpm dev' });
  });
});

describe('ajeito app: sondagem HTTP', () => {
  const probeOptions = { timeoutMs: 2_000, hosts: ['127.0.0.1'] };
  let withCanvas;
  let withoutCanvas;
  let portWith;
  let portWithout;
  before(async () => {
    withCanvas = http.createServer((_q, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<html><body><script src="http://localhost:4747/ajeito-canvas.js" defer></script></body></html>');
    });
    withoutCanvas = http.createServer((_q, res) => {
      res.statusCode = 404;
      res.end('<html><body>sem tag</body></html>');
    });
    await new Promise((r) => withCanvas.listen(0, '127.0.0.1', r));
    await new Promise((r) => withoutCanvas.listen(0, '127.0.0.1', r));
    portWith = withCanvas.address().port;
    portWithout = withoutCanvas.address().port;
  });
  after(() => {
    withCanvas.close();
    withoutCanvas.close();
  });

  it('a 1ª candidata (na prioridade) que responde vence; detecta ajeito-canvas.js', async () => {
    const dead = await freePort();
    const r = await probeAppUrl(
      [
        { port: dead, source: 'flag' },
        { port: portWithout, source: 'package.json:dev' },
        { port: portWith, source: 'fallback' },
      ],
      probeOptions
    );
    assert.equal(r.running, true);
    assert.equal(r.candidate.port, portWithout);
    assert.equal(r.host, '127.0.0.1');
    assert.equal(r.canvasDetected, false);

    const r2 = await probeAppUrl([{ port: portWith, source: 'fallback' }], probeOptions);
    assert.equal(r2.canvasDetected, true);
  });

  it('porta fraca (fallback/default) de OUTRO app sem a tag não vence', async () => {
    const dead = await freePort();
    const opts = probeOptions;
    // Porta configurada parada + app alheio numa porta comum: não pode anunciar o app alheio
    const r = await probeAppUrl(
      [
        { port: dead, source: 'config:vite.config.ts' },
        { port: portWithout, source: 'fallback' },
        { port: portWithout, source: 'default:vite' },
      ],
      opts
    );
    assert.equal(r.running, false);
    // Com a tag do canvas, a porta fraca é aceita
    const r2 = await probeAppUrl([{ port: dead, source: 'flag' }, { port: portWith, source: 'default:vite' }], opts);
    assert.equal(r2.running, true);
    assert.equal(r2.candidate.port, portWith);
  });

  it('curto-circuita fallback TCP travado e fallback com body HTTP travado sem esperar timeout', async () => {
    const sockets = new Set();
    const stalledTcp = net.createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });
    const stalledBody = http.createServer((_req, res) => {
      sockets.add(res.socket);
      res.socket.on('close', () => sockets.delete(res.socket));
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.write('<html><body>carregando...');
    });
    await new Promise((r) => stalledTcp.listen(0, '127.0.0.1', r));
    await new Promise((r) => stalledBody.listen(0, '127.0.0.1', r));
    const tcpPort = stalledTcp.address().port;
    const bodyPort = stalledBody.address().port;
    try {
      const t0 = performance.now();
      const rTcp = await probeAppUrl(
        [
          { port: portWith, source: 'package.json:dev' },
          { port: tcpPort, source: 'fallback' },
        ],
        { timeoutMs: 800, hosts: ['127.0.0.1'] }
      );
      const tcpElapsed = performance.now() - t0;
      assert.equal(rTcp.running, true);
      assert.equal(rTcp.candidate.port, portWith);
      assert.equal(rTcp.canvasDetected, true);
      assert.ok(tcpElapsed < 300, `esperava curto-circuito rápido com fallback TCP travado, levou ${tcpElapsed.toFixed(1)}ms`);

      const t1 = performance.now();
      const rBody = await probeAppUrl(
        [
          { port: portWith, source: 'package.json:dev' },
          { port: bodyPort, source: 'fallback' },
        ],
        { timeoutMs: 800, hosts: ['127.0.0.1'] }
      );
      const bodyElapsed = performance.now() - t1;
      assert.equal(rBody.running, true);
      assert.equal(rBody.candidate.port, portWith);
      assert.equal(rBody.canvasDetected, true);
      assert.ok(bodyElapsed < 300, `esperava curto-circuito rápido com body HTTP travado, levou ${bodyElapsed.toFixed(1)}ms`);
    } finally {
      for (const s of sockets) s.destroy();
      stalledTcp.close();
      stalledBody.closeAllConnections?.();
      stalledBody.close();
    }
  });

  it('preserva prioridade (candidata mais lenta de maior prioridade vence) e fonte fraca sem canvas não aborta inferiores', async () => {
    const sockets = new Set();
    const slowPrimary = http.createServer((_req, res) => {
      const timer = setTimeout(() => {
        if (!res.writableEnded) {
          res.setHeader('Content-Type', 'text/html');
          res.end('<html><body><script src="http://localhost:4747/ajeito-canvas.js"></script></body></html>');
        }
      }, 120);
      res.on('close', () => clearTimeout(timer));
    });
    const stalledTcp = net.createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });
    await new Promise((r) => slowPrimary.listen(0, '127.0.0.1', r));
    await new Promise((r) => stalledTcp.listen(0, '127.0.0.1', r));
    const slowPort = slowPrimary.address().port;
    const tcpPort = stalledTcp.address().port;
    try {
      // Candidata 0 (mais lenta) deve vencer candidata 1 (rápida); candidata 2 (travada) é abortada sem esperar 800ms
      const t0 = performance.now();
      const r1 = await probeAppUrl(
        [
          { port: slowPort, source: 'package.json:dev' },
          { port: portWithout, source: 'config:vite.config.ts' },
          { port: tcpPort, source: 'fallback' },
        ],
        { timeoutMs: 800, hosts: ['127.0.0.1'] }
      );
      const elapsed = performance.now() - t0;
      assert.equal(r1.running, true);
      assert.equal(r1.candidate.port, slowPort);
      assert.equal(r1.canvasDetected, true);
      assert.ok(elapsed < 500, `esperava abortar fallback travado sem esperar timeout, levou ${elapsed.toFixed(1)}ms`);

      // Fonte fraca rápida sem ajeito-canvas.js NÃO pode abortar a candidata inferior mais lenta
      const r2 = await probeAppUrl(
        [
          { port: portWithout, source: 'default:vite' },
          { port: portWithout, source: 'fallback' },
          { port: slowPort, source: 'fallback' },
        ],
        { timeoutMs: 800, hosts: ['127.0.0.1'] }
      );
      assert.equal(r2.running, true);
      assert.equal(r2.candidate.port, slowPort);
      assert.equal(r2.canvasDetected, true);

      // Quando todas falham ou travam, retorna not-running limpo
      const r3 = await probeAppUrl(
        [{ port: tcpPort, source: 'fallback' }],
        { timeoutMs: 120, hosts: ['127.0.0.1'] }
      );
      assert.deepEqual(r3, { running: false, candidate: null, host: null, canvasDetected: null });
    } finally {
      for (const s of sockets) s.destroy();
      slowPrimary.closeAllConnections?.();
      slowPrimary.close();
      stalledTcp.close();
    }
  });

  it('resolveAppStatus monta URL com --route e o resultado do contrato', async () => {
    const root = mkProject({ 'package.json': { scripts: { dev: `vite --port ${portWith}` } } });
    const res = await resolveAppStatus(root, { ...FAST, route: 'inbox' });
    assert.equal(res.status, 'running');
    assert.equal(res.url, `http://127.0.0.1:${portWith}/inbox`);
    assert.equal(res.source, 'package.json:dev');
    assert.equal(res.framework, 'vite');
    assert.equal(res.canvasDetected, true);
    assert.deepEqual(res.devCommand, { cwd: '.', command: 'npm run dev' });
  });

  it('CLI --json com app rodando: exit 0 e JSON único no stdout', async () => {
    const root = mkProject({ 'package.json': { scripts: { dev: 'vite' } } });
    const r = await runCliAsync(['app', '--json', '--port', String(portWith), '--route', '/inbox'], { cwd: root });
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.status, 'running');
    assert.match(out.url, new RegExp(`^http://(localhost|127\\.0\\.0\\.1):${portWith}/inbox$`));
    assert.equal(out.source, 'flag');
    assert.equal(out.canvasDetected, true);
  });

  it('CLI com porta livre: not-running → exit 4 (JSON válido e linhas de texto)', async () => {
    const dead = await freePort();
    const root = mkProject({ 'web/package.json': { scripts: { dev: 'vite' } }, 'web/yarn.lock': '' });
    const j = runCli(['app', '--json', '--port', String(dead)], { cwd: root });
    assert.equal(j.status, 4, j.stderr);
    const out = JSON.parse(j.stdout);
    assert.deepEqual(
      { ok: out.ok, status: out.status, url: out.url, port: out.port, canvasDetected: out.canvasDetected },
      { ok: false, status: 'not-running', url: null, port: null, canvasDetected: null }
    );
    assert.deepEqual(out.devCommand, { cwd: 'web', command: 'yarn dev' });
    assert.deepEqual(out.candidates, [{ port: dead, source: 'flag' }]);

    const t = runCli(['url', '--port', String(dead)], { cwd: root });
    assert.equal(t.status, 4);
    assert.match(t.stdout, /^AJEITO_APP_STATUS not-running$/m);
    assert.match(t.stdout, /^AJEITO_APP_DEV_CMD web \| yarn dev$/m);
    assert.match(t.stdout, new RegExp(`^AJEITO_APP_CANDIDATE ${dead} \\| flag$`, 'm'));
    assert.doesNotMatch(t.stdout, /AJEITO_APP_URL/);
  });

  it('CLI com --cwd inexistente: exit 1', () => {
    const r = runCli(['app-url', '--json', '--cwd', 'nao-existe-xyz']);
    assert.equal(r.status, 1);
    assert.equal(JSON.parse(r.stdout).status, 'error');
  });
});
