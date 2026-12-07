/**
 * Evento `apply-status` (overlay do canvas): emissão no servidor (/apply, fila do /wait, relay de
 * agent-status), comando `status`, `verify` (done/working) e checkpoint automático do `wait`.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { parseStatusArgs, STATUS_DEFAULT_MESSAGES } from '../scripts/cli/status.mjs';
import { formatCheckpointLines } from '../scripts/cli/checkpoint.mjs';

const ROOT = path.resolve('.');
const CLI = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');
const SERVER = path.join(ROOT, 'scripts', 'ajeito-server.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mkTmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-st-'));
const rmTmp = (dir) => {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch {}
};

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });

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

async function startServer() {
  const port = await freePort();
  const cwd = mkTmp();
  const proc = spawn(process.execPath, [SERVER], { cwd, env: { ...process.env, AJEITO_PORT: String(port), AJEITO_WATCH: '' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    await sleep(100);
    if ((await req(port, 'GET', '/health')).status === 200) break;
  }
  return {
    port,
    cwd,
    health: async () => JSON.parse((await req(port, 'GET', '/health')).body),
    stop: async () => {
      const exited = new Promise((r) => proc.once('exit', r));
      proc.kill();
      await Promise.race([exited, sleep(2000)]);
      rmTmp(cwd);
    },
  };
}

/** Cliente SSE mínimo (http puro): guarda os eventos parseados. */
function openSSE(port, role = 'browser') {
  const events = [];
  let buffer = '';
  const r = http.get(`http://127.0.0.1:${port}/events?role=${role}`, (res) => {
    res.setEncoding('utf8');
    res.on('data', (c) => {
      buffer += c;
      let sep;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        let name = 'message';
        let data = null;
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) name = line.slice(6).trim();
          else if (line.startsWith('data:')) data = JSON.parse(line.slice(5).trim());
        }
        if (data !== null || name !== 'message') events.push({ event: name, data });
      }
    });
  });
  r.on('error', () => {});
  return {
    events,
    of: (name) => events.filter((e) => e.event === name),
    async waitFor(pred, timeoutMs = 4000) {
      for (let t = 0; t < timeoutMs; t += 25) {
        const found = events.find(pred);
        if (found) return found;
        await sleep(25);
      }
      throw new Error(`timeout aguardando evento SSE; recebidos: ${events.map((e) => e.event).join(',')}`);
    },
    close: () => r.destroy(),
  };
}

function runCliAsync(args, { cwd, port }) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [CLI, ...args], { cwd, env: { ...process.env, AJEITO_PORT: String(port) } });
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (c) => (stdout += c));
    p.stderr.on('data', (c) => (stderr += c));
    p.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function connectedBrowser(srv) {
  const sse = openSSE(srv.port, 'browser');
  await sse.waitFor((e) => e.event === 'handshake');
  return sse;
}

const isApplyStatus = (phase) => (e) => e.event === 'apply-status' && e.data.phase === phase;

describe('servidor: apply-status em /apply, fila do /wait e relay de agent-status', () => {
  let srv;
  before(async () => {
    srv = await startServer();
  });
  after(async () => srv.stop());

  it('sem ouvinte: /apply emite queued; o /wait seguinte que retira da fila emite delivered', async () => {
    const sse = await connectedBrowser(srv);
    try {
      const payload = { sessionId: 's-fila', modifications: [{ selector: '.a' }, { selector: '.b' }] };
      const apply = JSON.parse((await req(srv.port, 'POST', '/apply', JSON.stringify(payload))).body);
      assert.equal(apply.deliveredToListeners, 0);
      const queued = await sse.waitFor(isApplyStatus('queued'));
      assert.equal(queued.data.message, 'Nenhum agente em escuta');
      assert.equal(queued.data.sessionId, 's-fila');
      assert.equal(typeof queued.data.at, 'number');
      assert.ok(sse.of('apply-ack').length === 1, 'apply-ack continua sendo emitido');
      assert.equal(sse.of('apply-status').some((e) => e.data.phase === 'delivered'), false);

      const w = await req(srv.port, 'GET', '/wait?timeout=5');
      assert.deepEqual(JSON.parse(w.body), payload);
      const delivered = await sse.waitFor(isApplyStatus('delivered'));
      assert.equal(delivered.data.message, 'Pedido com 2 ajuste(s) entregue ao terminal. Aguardando início da aplicação.');
      assert.equal(delivered.data.sessionId, 's-fila');
    } finally {
      sse.close();
    }
  });

  it('com ouvinte em /wait: /apply emite delivered (e não queued)', async () => {
    const sse = await connectedBrowser(srv);
    try {
      const waiting = req(srv.port, 'GET', '/wait?timeout=10');
      for (let i = 0; i < 40 && (await srv.health()).waitingListeners < 1; i++) await sleep(50);
      const payload = { sessionId: 's-direto', modifications: [{ selector: '.x' }] };
      const apply = JSON.parse((await req(srv.port, 'POST', '/apply', JSON.stringify(payload))).body);
      assert.equal(apply.deliveredToListeners, 1);
      await waiting;
      const delivered = await sse.waitFor(isApplyStatus('delivered'));
      assert.deepEqual(
        { phase: delivered.data.phase, message: delivered.data.message, sessionId: delivered.data.sessionId },
        { phase: 'delivered', message: 'Pedido com 1 ajuste(s) entregue ao terminal. Aguardando início da aplicação.', sessionId: 's-direto' }
      );
      await sleep(100);
      assert.equal(sse.of('apply-status').length, 1, 'só um apply-status por /apply');
    } finally {
      sse.close();
    }
  });

  it('POST /events agent-status vira apply-status working (sessionId do último /apply); relay:false não duplica', async () => {
    const sse = await connectedBrowser(srv);
    try {
      const r = JSON.parse((await req(srv.port, 'POST', '/events', JSON.stringify({ event: 'agent-status', data: { message: 'Editando Hero.tsx' }, target: 'browser' }))).body);
      assert.equal(r.ok, true);
      assert.equal(r.delivered, 1, 'contagem de entrega do evento original não muda');
      const working = await sse.waitFor(isApplyStatus('working'));
      assert.equal(working.data.message, 'Editando Hero.tsx');
      assert.equal(working.data.sessionId, 's-direto');
      assert.equal(sse.of('agent-status').length, 1);

      await req(srv.port, 'POST', '/events', JSON.stringify({ event: 'agent-status', data: { message: 'sem relay', relay: false }, target: 'browser' }));
      await sse.waitFor((e) => e.event === 'agent-status' && e.data.message === 'sem relay');
      await sleep(100);
      assert.equal(sse.of('apply-status').length, 1, 'relay:false não gera apply-status');

      // target cli não é relayado para o navegador
      await req(srv.port, 'POST', '/events', JSON.stringify({ event: 'agent-status', data: { message: 'só cli' }, target: 'cli' }));
      await sleep(150);
      assert.equal(sse.of('apply-status').length, 1);
    } finally {
      sse.close();
    }
  });
});

describe('CLI status', () => {
  it('parseStatusArgs: working/done/fail, mensagem posicional e padrões', () => {
    assert.deepEqual(parseStatusArgs(['Editando', 'Hero']), { phase: 'working', message: 'Editando Hero', json: false });
    assert.deepEqual(parseStatusArgs(['--done']), { phase: 'done', message: STATUS_DEFAULT_MESSAGES.done, json: false });
    assert.deepEqual(parseStatusArgs(['--fail', 'Seletor não encontrado', '--json']), { phase: 'failed', message: 'Seletor não encontrado', json: true });
    assert.equal(parseStatusArgs([]).message, STATUS_DEFAULT_MESSAGES.working);
    assert.equal(parseStatusArgs(['--attempt', 'pedido-1234567890', 'Editando', 'Hero']).message, 'Editando Hero');
  });

  it('correlaciona o status com o lote recebido em wait, mesmo depois de outro POST', async () => {
    const srv = await startServer();
    const firstId = 'first-attempt-identifier';
    const secondId = 'second-attempt-identifier';
    const send = (attemptId) => req(srv.port, 'POST', '/apply', JSON.stringify({
      attemptId, sessionId: 'shared-session-id', modifications: [{ selector: '.card' }],
    }));
    const result = async (attemptId) => JSON.parse((await req(srv.port, 'GET', `/apply-status?attemptId=${attemptId}`)).body).status;
    try {
      assert.equal((await send(firstId)).status, 200);
      assert.equal((await send(secondId)).status, 409);
      const first = JSON.parse((await req(srv.port, 'GET', '/wait?timeout=1')).body);
      assert.equal(first.attemptId, firstId);
      assert.equal((await send(secondId)).status, 200);
      assert.equal((await result(secondId)).phase, 'queued');

      const firstDone = await runCliAsync(['status', '--attempt', first.attemptId, '--done', '--json'], srv);
      assert.equal(firstDone.code, 0);
      assert.equal(JSON.parse(firstDone.stdout).attemptId, firstId);
      assert.equal((await result(firstId)).phase, 'done');
      assert.equal((await result(secondId)).phase, 'queued');
      await runCliAsync(['status', '--attempt', firstId, '--fail', 'Relato atrasado'], srv);
      assert.equal((await result(firstId)).phase, 'done');

      const second = JSON.parse((await req(srv.port, 'GET', '/wait?timeout=1')).body);
      assert.equal(second.attemptId, secondId);
      const verified = await runCliAsync(['verify', '--attempt', second.attemptId, '--json'], srv);
      assert.equal(verified.code, 0, verified.stderr);
      assert.equal((await result(secondId)).phase, 'done');
    } finally {
      await srv.stop();
    }
  });

  it('servidor off: exit 0, stdout vazio e aviso curto no stderr (também com --json)', async () => {
    const port = await freePort();
    const dir = mkTmp();
    try {
      const r = await runCliAsync(['status', 'Editando'], { cwd: dir, port });
      assert.equal(r.code, 0);
      assert.equal(r.stdout, '');
      assert.equal(r.stderr.trim().split('\n').length, 1);
      assert.match(r.stderr, /server-off/);
      const j = await runCliAsync(['status', '--fail', 'x', '--json'], { cwd: dir, port });
      assert.equal(j.code, 0);
      const out = JSON.parse(j.stdout);
      assert.deepEqual({ ok: out.ok, sent: out.sent, phase: out.phase, reason: out.reason }, { ok: false, sent: false, phase: 'failed', reason: 'server-off' });
      assert.equal(fs.existsSync(path.join(dir, '.ajeito-state.json')), false, 'status não sobe o servidor');
    } finally {
      rmTmp(dir);
    }
  });

  it('working/done/fail chegam ao navegador como apply-status (working também envia agent-status sem relay)', async () => {
    const srv = await startServer();
    const sse = await connectedBrowser(srv);
    try {
      fs.writeFileSync(path.join(srv.cwd, '.ajeito-last-payload.json'), JSON.stringify({ sessionId: 's-cli', modifications: [] }));
      const w = await runCliAsync(['status', 'Editando Hero.tsx'], { cwd: srv.cwd, port: srv.port });
      assert.equal(w.code, 0, w.stderr);
      assert.equal(w.stdout.trim().split('\n').length, 1);
      assert.match(w.stdout, /working.*Editando Hero\.tsx.*1 navegador/);
      const working = await sse.waitFor(isApplyStatus('working'));
      assert.equal(working.data.message, 'Editando Hero.tsx');
      assert.equal(working.data.sessionId, 's-cli');
      await sse.waitFor((e) => e.event === 'agent-status' && e.data.message === 'Editando Hero.tsx');

      const d = await runCliAsync(['status', '--done', '--json'], { cwd: srv.cwd, port: srv.port });
      assert.equal(d.code, 0);
      const out = JSON.parse(d.stdout);
      assert.deepEqual({ ok: out.ok, sent: out.sent, phase: out.phase, delivered: out.delivered }, { ok: true, sent: true, phase: 'done', delivered: 1 });
      const done = await sse.waitFor(isApplyStatus('done'));
      assert.equal(done.data.message, STATUS_DEFAULT_MESSAGES.done);

      const f = await runCliAsync(['status', '--fail', 'Seletor não encontrado'], { cwd: srv.cwd, port: srv.port });
      assert.equal(f.code, 0);
      const failed = await sse.waitFor(isApplyStatus('failed'));
      assert.equal(failed.data.message, 'Seletor não encontrado');

      await sleep(100);
      assert.equal(sse.of('apply-status').length, 3, 'sem apply-status duplicado pelo relay de agent-status');
      assert.equal(sse.of('agent-status').length, 1, 'agent-status legado só no working');
    } finally {
      sse.close();
      await srv.stop();
    }
  });
});

describe('verify: apply-status done/working', () => {
  it('AST ok -> done com a mensagem do toast; AST falha -> working "Validação AST falhou"; --no-toast desliga ambos', async () => {
    const srv = await startServer();
    const sse = await connectedBrowser(srv);
    try {
      fs.writeFileSync(path.join(srv.cwd, 'ok.ts'), 'export const a = 1;\n');
      fs.writeFileSync(path.join(srv.cwd, 'ruim.tsx'), 'export const A = () => <div>;\n');

      const good = await runCliAsync(['verify', '--json', '--files', 'ok.ts'], { cwd: srv.cwd, port: srv.port });
      assert.equal(good.code, 0, good.stderr);
      const gout = JSON.parse(good.stdout);
      assert.deepEqual(gout.applyStatus, { sent: true, phase: 'done', delivered: 1 });
      const toast = await sse.waitFor((e) => e.event === 'toast');
      const done = await sse.waitFor(isApplyStatus('done'));
      assert.equal(done.data.message, toast.data.message);

      const bad = await runCliAsync(['verify', '--json', '--files', 'ruim.tsx'], { cwd: srv.cwd, port: srv.port });
      assert.equal(bad.code, 1);
      assert.equal(JSON.parse(bad.stdout).applyStatus.phase, 'working');
      const working = await sse.waitFor(isApplyStatus('working'));
      assert.equal(working.data.message, 'Validação AST falhou: corrigindo…');

      const before = sse.of('apply-status').length;
      const quiet = await runCliAsync(['verify', '--json', '--no-toast'], { cwd: srv.cwd, port: srv.port });
      assert.equal(quiet.code, 0);
      assert.deepEqual(JSON.parse(quiet.stdout).applyStatus, { sent: false, phase: 'done', delivered: 0, reason: 'disabled' });
      await sleep(150);
      assert.equal(sse.of('apply-status').length, before);
    } finally {
      sse.close();
      await srv.stop();
    }
  });
});

describe('wait: checkpoint automático do novo ciclo', () => {
  const hasGit = spawnSync('git', ['--version']).status === 0;

  it('formatCheckpointLines: created/dirty-files/skipped/failed', () => {
    assert.deepEqual(formatCheckpointLines({ ok: true, created: false, reason: 'not-a-git-repo' }), ['AJEITO_CHECKPOINT skipped reason=not-a-git-repo']);
    assert.deepEqual(formatCheckpointLines({ ok: true, created: true, file: '.ajeito-checkpoint.json', head: null, dirtyFiles: [] }), [
      'AJEITO_CHECKPOINT created file=.ajeito-checkpoint.json head=none dirty=0',
    ]);
    const many = Array.from({ length: 22 }, (_, i) => `f${i}.ts`);
    const lines = formatCheckpointLines({ ok: true, created: true, file: '.ajeito-checkpoint.json', head: 'abcdef1234567', dirtyFiles: many });
    assert.equal(lines[0], 'AJEITO_CHECKPOINT created file=.ajeito-checkpoint.json head=abcdef1234 dirty=22');
    assert.match(lines[1], /^AJEITO_CHECKPOINT dirty-files \["f0\.ts",.*"f19\.ts"\] \+2$/);
    assert.equal(formatCheckpointLines({ ok: false, error: 'write-failed', detail: 'EACCES\nx' })[0], 'AJEITO_CHECKPOINT failed reason=write-failed detail="EACCES"');
  });

  it('payload recebido em repo git: grava (força) o checkpoint; stdout continua UMA linha com o payload', { skip: !hasGit && 'git ausente' }, async () => {
    const srv = await startServer();
    const repo = mkTmp();
    try {
      assert.equal(spawnSync('git', ['init', '-q'], { cwd: repo }).status, 0);
      fs.writeFileSync(path.join(repo, 'sujo.css'), '.a{}\n');
      const cpFile = path.join(repo, '.ajeito-checkpoint.json');
      fs.writeFileSync(cpFile, JSON.stringify({ schema: 1, createdAt: '2000-01-01T00:00:00.000Z', dirtyFiles: [] }));

      const payload = { sessionId: 'w-cp', modifications: [{ selector: '.a' }] };
      const waiter = runCliAsync(['wait', '--timeout', '20'], { cwd: repo, port: srv.port });
      for (let i = 0; i < 60 && (await srv.health()).waitingListeners < 1; i++) await sleep(100);
      await req(srv.port, 'POST', '/apply', JSON.stringify(payload));
      const r = await waiter;
      assert.equal(r.code, 0, r.stderr);
      assert.equal(r.stdout.trim().split('\n').length, 1);
      assert.deepEqual(JSON.parse(r.stdout), payload);

      const errLines = r.stderr.trim().split(/\r?\n/);
      assert.equal(errLines.length, 2, r.stderr);
      assert.match(errLines[0], /^AJEITO_CHECKPOINT created file=\.ajeito-checkpoint\.json head=none dirty=1$/);
      assert.equal(errLines[1], 'AJEITO_CHECKPOINT dirty-files ["sujo.css"]');
      const cp = JSON.parse(fs.readFileSync(cpFile, 'utf8'));
      assert.notEqual(cp.createdAt, '2000-01-01T00:00:00.000Z', 'checkpoint regravado (como --force)');
      assert.deepEqual(cp.dirtyFiles.map((f) => f.path), ['sujo.css']);
    } finally {
      await srv.stop();
      rmTmp(repo);
    }
  });

  it('--no-checkpoint: não grava nada e o stderr fica vazio; fora de repo git o wait segue (linha skipped)', async () => {
    const srv = await startServer();
    const dir = mkTmp();
    try {
      const send = async (args) => {
        const waiter = runCliAsync(['wait', '--timeout', '20', ...args], { cwd: dir, port: srv.port });
        for (let i = 0; i < 60 && (await srv.health()).waitingListeners < 1; i++) await sleep(100);
        await req(srv.port, 'POST', '/apply', JSON.stringify({ sessionId: 'w-nocp', modifications: [] }));
        return waiter;
      };
      const off = await send(['--no-checkpoint']);
      assert.equal(off.code, 0, off.stderr);
      assert.equal(off.stderr, '');
      assert.equal(off.stdout.trim().split('\n').length, 1);
      assert.equal(fs.existsSync(path.join(dir, '.ajeito-checkpoint.json')), false);

      const on = await send([]);
      assert.equal(on.code, 0, on.stderr);
      assert.equal(on.stdout.trim().split('\n').length, 1);
      assert.equal(JSON.parse(on.stdout).sessionId, 'w-nocp');
      // os.tmpdir() normalmente não é repo git; se for, aceita a linha created
      assert.match(on.stderr.trim(), /^AJEITO_CHECKPOINT (skipped reason=not-a-git-repo|created )/);
    } finally {
      await srv.stop();
      rmTmp(dir);
    }
  });
});
