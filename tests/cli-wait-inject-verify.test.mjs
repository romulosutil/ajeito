import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { resolveWaitTimeout } from '../scripts/cli/server.mjs';
import { parseInjectArgs } from '../scripts/cli/inject.mjs';
import { parseVerifyFiles } from '../scripts/cli/verify.mjs';

const ROOT = path.resolve('.');
const CLI = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');
const SERVER = path.join(ROOT, 'scripts', 'ajeito-server.mjs');

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });

const mkTmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-wiv-'));

function req(port, method, urlPath, body) {
  return new Promise((resolve) => {
    const r = http.request(
      `http://127.0.0.1:${port}${urlPath}`,
      { method, headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {} },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve({ status: res.statusCode, body: raw }));
      }
    );
    r.on('error', (err) => resolve({ error: err.message }));
    r.end(body);
  });
}

async function startServer(env = {}) {
  const port = await freePort();
  const cwd = mkTmp();
  const proc = spawn(process.execPath, [SERVER], {
    cwd,
    env: { ...process.env, AJEITO_PORT: String(port), ...env },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 100));
    const h = await req(port, 'GET', '/health');
    if (h.status === 200) break;
  }
  return {
    port,
    cwd,
    health: async () => JSON.parse((await req(port, 'GET', '/health')).body),
    // No Windows o cwd do servidor trava a pasta: espera o processo sair e ignora falha de limpeza
    stop: async () => {
      const exited = new Promise((r) => proc.once('exit', r));
      proc.kill();
      await Promise.race([exited, new Promise((r) => setTimeout(r, 2000))]);
      try {
        fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {}
    },
  };
}

function runCliAsync(args, { cwd, port, env = {} }) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: { ...process.env, AJEITO_PORT: String(port), ...env },
    });
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (c) => (stdout += c));
    p.stderr.on('data', (c) => (stderr += c));
    p.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

const runCli = (args, { cwd, port }) =>
  spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, AJEITO_PORT: String(port) },
  });

describe('wait: timeout, heartbeat e fila', () => {
  let srv;
  before(async () => {
    srv = await startServer();
  });
  after(async () => srv.stop());

  it('resolveWaitTimeout: padrão 540, flag, env e valores inválidos', () => {
    assert.deepEqual(resolveWaitTimeout([], {}), { seconds: 540 });
    assert.deepEqual(resolveWaitTimeout(['--timeout', '12'], {}), { seconds: 12 });
    assert.deepEqual(resolveWaitTimeout(['--timeout=7'], {}), { seconds: 7 });
    assert.deepEqual(resolveWaitTimeout([], { AJEITO_WAIT_TIMEOUT: '30' }), { seconds: 30 });
    assert.deepEqual(resolveWaitTimeout(['--timeout', '5'], { AJEITO_WAIT_TIMEOUT: '30' }), { seconds: 5 });
    assert.deepEqual(resolveWaitTimeout(['--timeout', '0'], {}), { seconds: 0 });
    assert.ok(resolveWaitTimeout(['--timeout', 'abc'], {}).error);
    assert.ok(resolveWaitTimeout(['--timeout', '-3'], {}).error);
  });

  it('wait --timeout expira com exit 3 e UMA linha JSON {"status":"timeout","retry":true}', async () => {
    const r = await runCliAsync(['wait', '--timeout', '1'], { cwd: srv.cwd, port: srv.port });
    assert.equal(r.code, 3, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines.length, 1, `stdout deve ter só uma linha: ${JSON.stringify(r.stdout)}`);
    const parsed = JSON.parse(lines[0]);
    assert.equal(parsed.status, 'timeout');
    assert.equal(parsed.retry, true);
    assert.equal(parsed.waitedSeconds, 1);
    // o ouvinte foi solto do servidor
    assert.equal((await srv.health()).waitingListeners, 0);
  });

  it('wait com payload: exit 0 e stdout é SOMENTE o JSON puro do payload', async () => {
    const payload = { sessionId: 'w-ok', modifications: [{ selector: '.a', note: 'çãõ 😀' }] };
    const waiter = runCliAsync(['wait', '--timeout', '20'], { cwd: srv.cwd, port: srv.port });
    for (let i = 0; i < 40 && (await srv.health()).waitingListeners < 1; i++) await new Promise((r) => setTimeout(r, 100));
    const apply = await req(srv.port, 'POST', '/apply', JSON.stringify(payload));
    assert.equal(apply.status, 200);
    const r = await waiter;
    assert.equal(r.code, 0, r.stderr);
    assert.equal(r.stdout.trim().split('\n').length, 1);
    assert.deepEqual(JSON.parse(r.stdout), payload);
    // stderr só pode trazer as linhas do checkpoint automático (cwd temporário: normalmente "skipped")
    for (const line of r.stderr.split(/\r?\n/).filter(Boolean)) assert.match(line, /^AJEITO_CHECKPOINT /);
  });

  it('payload enviado entre duas chamadas de wait (após um timeout) não se perde', async () => {
    const first = await runCliAsync(['wait', '--timeout', '1'], { cwd: srv.cwd, port: srv.port });
    assert.equal(first.code, 3);
    const payload = { sessionId: 'entre-chamadas', modifications: [] };
    const apply = JSON.parse((await req(srv.port, 'POST', '/apply', JSON.stringify(payload))).body);
    assert.equal(apply.deliveredToListeners, 0);
    assert.equal((await srv.health()).queuedPayload, true);
    const second = await runCliAsync(['wait', '--timeout', '5'], { cwd: srv.cwd, port: srv.port });
    assert.equal(second.code, 0, second.stderr);
    assert.deepEqual(JSON.parse(second.stdout), payload);
    assert.equal((await srv.health()).queuedPayload, false, 'entregue uma única vez');
  });

  it('GET /wait?heartbeat&timeout escreve "\\n" de keepalive e termina com JSON válido', async () => {
    const res = await req(srv.port, 'GET', '/wait?heartbeat=1&timeout=2');
    assert.equal(res.status, 200);
    assert.match(res.body, /^\n+\{/, 'heartbeat deve preceder o JSON como whitespace');
    const parsed = JSON.parse(res.body);
    assert.equal(parsed.status, 'timeout');
    assert.equal(parsed.retry, true);
  });

  it('cliente que fecha a conexão sai de waitingClients', async () => {
    await new Promise((resolve) => {
      const r = http.get(`http://127.0.0.1:${srv.port}/wait?heartbeat=1`);
      r.on('error', () => {});
      setTimeout(async () => {
        assert.equal((await srv.health()).waitingListeners, 1);
        r.destroy();
        resolve();
      }, 300);
    });
    for (let i = 0; i < 20 && (await srv.health()).waitingListeners > 0; i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal((await srv.health()).waitingListeners, 0);
  });

  it('wait com servidor encerrado no meio sai com exit 1 (não trava)', async () => {
    const own = await startServer();
    const waiter = runCliAsync(['wait', '--timeout', '30'], { cwd: own.cwd, port: own.port });
    for (let i = 0; i < 40 && (await own.health()).waitingListeners < 1; i++) await new Promise((r) => setTimeout(r, 100));
    await req(own.port, 'POST', '/shutdown');
    const r = await waiter;
    assert.equal(r.code, 1);
    await own.stop();
  });
});

describe('inject: candidatos, fallback estruturado e lembrete', () => {
  let port;
  before(async () => {
    port = await freePort();
  });
  const write = (dir, rel, text) => {
    const f = path.join(dir, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
    return f;
  };

  it('parseInjectArgs: posicional, --target e --json', () => {
    assert.deepEqual(parseInjectArgs([]), { target: null, json: false });
    assert.deepEqual(parseInjectArgs(['x.html', '--json']), { target: 'x.html', json: true });
    assert.deepEqual(parseInjectArgs(['--json', '--target', 'y.html']), { target: 'y.html', json: true });
  });

  it('injeta, verifica e limpa sem confundir declarações de variantes com a tag do canvas', () => {
    const dir = mkTmp();
    try {
      const original = [
        '<html><body>',
        '<script src="/app.js" data-ajeito-config="variants"></script>',
        `<button data-ajeito-props='{"size":{"type":"choice","attribute":"data-size","options":{"md":"Médio"}}}'>Ação</button>`,
        '</body></html>',
      ].join('\n');
      const entry = write(dir, 'index.html', original);
      const cli = (...args) => {
        const result = runCli([...args, '--json'], { cwd: dir, port });
        assert.equal(result.status, 0, result.stderr + result.stdout);
        return JSON.parse(result.stdout);
      };

      assert.equal(cli('verify', '--no-toast').tag.injected, false);
      assert.equal(cli('inject').status, 'injected');
      assert.equal(cli('inject').status, 'already-present');
      assert.equal(cli('verify', '--no-toast').tag.injected, true);
      assert.deepEqual(cli('clean').remaining, []);
      assert.equal(fs.readFileSync(entry, 'utf8'), original);
      assert.equal(cli('verify', '--no-toast').tag.injected, false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('candidato extra (app/root.jsx do Remix) é detectado quando nada mais existe', () => {
    const dir = mkTmp();
    try {
      const f = write(dir, 'app/root.jsx', 'export default function Root() {\n  return (\n    <html>\n      <body>\n        <p>x</p>\n      </body>\n    </html>\n  );\n}\n');
      const r = runCli(['inject', '--json'], { cwd: dir, port });
      assert.equal(r.status, 0, r.stderr + r.stdout);
      const out = JSON.parse(r.stdout);
      assert.equal(out.ok, true);
      assert.equal(out.status, 'injected');
      assert.equal(out.injectedFile.replace(/\\/g, '/'), 'app/root.jsx');
      assert.match(out.reminder, /ajeito clean/);
      assert.match(fs.readFileSync(f, 'utf8'), /data-ajeito="true" \/>/);

      const clean = runCli(['clean', '--json'], { cwd: dir, port });
      const c = JSON.parse(clean.stdout);
      assert.equal(c.ok, true);
      assert.deepEqual(c.cleaned.map((p) => p.replace(/\\/g, '/')), ['app/root.jsx']);
      assert.deepEqual(c.remaining, []);
      assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /data-ajeito/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('candidatos extras NÃO mudam a escolha quando um candidato original existe', () => {
    const dir = mkTmp();
    try {
      write(dir, 'index.html', '<html><body></body></html>');
      const extra = write(dir, 'app/root.jsx', '<html><body></body></html>');
      const r = runCli(['inject', '--json'], { cwd: dir, port });
      assert.equal(JSON.parse(r.stdout).injectedFile, 'index.html');
      assert.doesNotMatch(fs.readFileSync(extra, 'utf8'), /data-ajeito/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('sem entrada: exit 2 + linhas AJEITO_* estáveis no stdout', () => {
    const dir = mkTmp();
    try {
      const r = runCli(['inject'], { cwd: dir, port });
      assert.equal(r.status, 2);
      assert.match(r.stdout, /^AJEITO_INJECT_FALLBACK reason=no-entrypoint exit=2$/m);
      assert.match(r.stdout, /^AJEITO_TAG_HTML <script src="http:\/\/localhost:\d+\/ajeito-canvas\.js"/m);
      assert.match(r.stdout, /^AJEITO_TAG_JSX /m);
      assert.match(r.stdout, /^AJEITO_BROWSER_SNIPPET /m);
      assert.match(r.stdout, /^AJEITO_HINT Remix/m);
      assert.match(r.stdout, /^AJEITO_HINT SvelteKit/m);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('sem entrada com --json: objeto estruturado com frameworks e instruções', () => {
    const dir = mkTmp();
    try {
      const r = runCli(['inject', '--json'], { cwd: dir, port });
      assert.equal(r.status, 2);
      const out = JSON.parse(r.stdout);
      assert.equal(out.ok, false);
      assert.equal(out.reason, 'no-entrypoint');
      assert.equal(out.exitCode, 2);
      assert.ok(out.tag.includes('data-ajeito'));
      assert.ok(out.frameworks.length >= 6);
      assert.ok(out.frameworks.every((f) => f.framework && f.file && f.where && f.tag));
      assert.ok(Array.isArray(out.instructions) && out.instructions.length > 0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('arquivo sem </body>/</head> (ex.: app.vue): exit 2 reason=no-closing-tag e arquivo intacto', () => {
    const dir = mkTmp();
    try {
      const original = '<template><div>oi</div></template>\n';
      const f = write(dir, 'app.vue', original);
      const r = runCli(['inject', '--json'], { cwd: dir, port });
      assert.equal(r.status, 2);
      const out = JSON.parse(r.stdout);
      assert.equal(out.reason, 'no-closing-tag');
      assert.equal(out.file, 'app.vue');
      assert.equal(fs.readFileSync(f, 'utf8'), original);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('alvo explícito inexistente continua exit 1 (também com --json)', () => {
    const dir = mkTmp();
    try {
      const r = runCli(['inject', 'nao-existe.html', '--json'], { cwd: dir, port });
      assert.equal(r.status, 1);
      assert.equal(JSON.parse(r.stdout).status, 'target-not-found');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('texto: inject lembra de rodar clean e clean confirma o que removeu', () => {
    const dir = mkTmp();
    try {
      write(dir, 'index.html', '<html>\n<body>\n<p>x</p>\n</body>\n</html>\n');
      const inj = runCli(['inject'], { cwd: dir, port });
      assert.equal(inj.status, 0, inj.stderr);
      assert.match(inj.stdout, /Lembrete.*ajeito clean/s);
      const clean = runCli(['clean'], { cwd: dir, port });
      assert.equal(clean.status, 0);
      assert.match(clean.stdout, /Tag do Ajeito removida de: index\.html/);
      assert.match(clean.stdout, /Confirmado: 1 arquivo\(s\) limpo\(s\) \(index\.html\)/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('verify', () => {
  it('parseVerifyFiles: variádico até a próxima flag e forma com "="', () => {
    assert.deepEqual(parseVerifyFiles(['--files', 'a.ts', 'b.tsx', '--json']), ['a.ts', 'b.tsx']);
    assert.deepEqual(parseVerifyFiles(['--json', '--files=a.ts,b.ts']), ['a.ts', 'b.ts']);
    assert.deepEqual(parseVerifyFiles(['--json']), []);
  });

  it('--json funciona sem servidor ativo (exit 0, JSON estável, toast server-off)', async () => {
    const port = await freePort();
    const dir = mkTmp();
    try {
      const r = runCli(['verify', '--json'], { cwd: dir, port });
      assert.equal(r.status, 0, r.stderr);
      assert.equal(r.stdout.trim().split('\n').length, 1);
      const out = JSON.parse(r.stdout);
      assert.equal(out.server.up, false);
      assert.deepEqual(out.tag, { injected: false, files: [] });
      assert.deepEqual(out.toast, { sent: false, delivered: 0, reason: 'server-off' });
      assert.equal(out.ast, null);
      assert.ok(out.checklist.length >= 3);
      assert.ok(['ok', 'attention'].includes(out.status));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--files: check-ast reporta arquivos válidos e inválidos (exit 1 se algum falhar)', async () => {
    const port = await freePort();
    const dir = mkTmp();
    try {
      fs.writeFileSync(path.join(dir, 'ok.ts'), 'export const a = 1;\n');
      fs.writeFileSync(path.join(dir, 'ruim.tsx'), 'export const A = () => <div>;\n');
      const good = runCli(['verify', '--json', '--files', 'ok.ts'], { cwd: dir, port });
      assert.equal(good.status, 0, good.stderr);
      assert.equal(JSON.parse(good.stdout).ast.failed.length, 0);

      const bad = runCli(['verify', '--json', '--files', 'ok.ts', 'ruim.tsx'], { cwd: dir, port });
      assert.equal(bad.status, 1);
      const out = JSON.parse(bad.stdout);
      assert.equal(out.ok, false);
      assert.equal(out.ast.checked, 2);
      assert.equal(out.ast.failed.length, 1);
      assert.equal(out.ast.failed[0].file, 'ruim.tsx');
      assert.ok(out.ast.failed[0].errors[0].message);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('com servidor ativo: acusa a tag injetada e entrega o toast "applied" ao navegador via SSE', async () => {
    const srv = await startServer();
    try {
      fs.writeFileSync(path.join(srv.cwd, 'index.html'), '<html><body></body></html>');
      assert.equal(runCli(['inject'], { cwd: srv.cwd, port: srv.port }).status, 0);

      // Cliente SSE "browser" escutando
      let sse = '';
      const sseReq = http.get(`http://127.0.0.1:${srv.port}/events?role=browser`, (res) => {
        res.setEncoding('utf8');
        res.on('data', (c) => (sse += c));
      });
      sseReq.on('error', () => {});
      for (let i = 0; i < 30 && (await srv.health()).sseClients < 1; i++) await new Promise((r) => setTimeout(r, 100));

      const r = await runCliAsync(['verify', '--json'], { cwd: srv.cwd, port: srv.port });
      assert.equal(r.code, 0, r.stderr);
      const out = JSON.parse(r.stdout);
      assert.equal(out.server.up, true);
      assert.deepEqual(out.tag.files, ['index.html']);
      assert.equal(out.toast.sent, true);
      assert.equal(out.toast.delivered, 1);
      assert.ok(out.checklist.some((c) => /ajeito clean/.test(c)));

      for (let i = 0; i < 20 && !sse.includes('event: toast'); i++) await new Promise((r) => setTimeout(r, 50));
      assert.match(sse, /event: toast/);
      assert.match(sse, /"kind":"applied"/);
      sseReq.destroy();
    } finally {
      await srv.stop();
    }
  });
});

describe('roteador', () => {
  it('help lista verify, checkpoint, review e wait --timeout', () => {
    const r = spawnSync(process.execPath, [CLI, 'help'], { encoding: 'utf8', env: { ...process.env, AJEITO_PORT: '47994' } });
    assert.equal(r.status, 0);
    for (const s of ['verify', 'checkpoint [--force]', 'review', 'wait [--timeout s]', 'exit 3']) {
      assert.ok(r.stdout.includes(s), `help sem "${s}"`);
    }
  });
});

describe('inject/clean: .gitignore e checkpoint', () => {
  it('inject avisa sobre .ajeito-* no .gitignore (sem editá-lo) e some com a entrada presente', async () => {
    const port = await freePort();
    const dir = mkTmp();
    try {
      fs.writeFileSync(path.join(dir, 'index.html'), '<html><body></body></html>');
      const first = runCli(['inject', '--json'], { cwd: dir, port });
      assert.match(JSON.parse(first.stdout).gitignoreWarning, /\.ajeito-\*.*\.gitignore/);
      assert.equal(fs.existsSync(path.join(dir, '.gitignore')), false, 'não deve criar/editar .gitignore');

      fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n.ajeito-*\n');
      const second = runCli(['inject', '--json'], { cwd: dir, port });
      assert.equal(JSON.parse(second.stdout).gitignoreWarning, undefined);
      assert.equal(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), 'node_modules\n.ajeito-*\n');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('clean não apaga .ajeito-checkpoint.json (o review vem depois)', async () => {
    const port = await freePort();
    const dir = mkTmp();
    try {
      fs.writeFileSync(path.join(dir, 'index.html'), '<html><body></body></html>');
      fs.writeFileSync(path.join(dir, '.ajeito-checkpoint.json'), '{"schema":1}');
      assert.equal(runCli(['inject'], { cwd: dir, port }).status, 0);
      assert.equal(runCli(['clean'], { cwd: dir, port }).status, 0);
      assert.equal(fs.existsSync(path.join(dir, '.ajeito-state.json')), false);
      assert.equal(fs.readFileSync(path.join(dir, '.ajeito-checkpoint.json'), 'utf8'), '{"schema":1}');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
