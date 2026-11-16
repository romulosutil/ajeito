import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_SCRIPT = path.resolve(__dirname, '..', 'scripts', 'ajeito-server.mjs');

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Cliente SSE mínimo baseado em `fetch` streaming: acumula eventos parseados
 * e permite aguardar por um evento específico.
 */
async function openSSE(baseUrl, role) {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}/events?role=${role}`, { signal: controller.signal });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const events = [];
  const waiters = [];
  let buffer = '';
  let ended = false;
  let endResolve;
  const endedPromise = new Promise((r) => (endResolve = r));

  const flushWaiters = () => {
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      const idx = events.findIndex((e, j) => j >= w.from && e.event === w.name);
      if (idx !== -1) {
        waiters.splice(i, 1);
        clearTimeout(w.timer);
        w.resolve(events[idx]);
      }
    }
  };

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
          if (dataLines.length === 0) continue; // ex.: bloco `retry:`
          let data = dataLines.join('\n');
          try {
            data = JSON.parse(data);
          } catch {}
          events.push({ event: name, data });
          flushWaiters();
        }
      }
    } catch {
      // abortado
    } finally {
      ended = true;
      endResolve();
    }
  })();

  return {
    res,
    events,
    get ended() {
      return ended;
    },
    endedPromise,
    waitFor(name, timeoutMs = 3000, from = 0) {
      const existing = events.findIndex((e, j) => j >= from && e.event === name);
      if (existing !== -1) return Promise.resolve(events[existing]);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const i = waiters.findIndex((w) => w.resolve === resolve);
          if (i !== -1) waiters.splice(i, 1);
          reject(new Error(`Timeout aguardando evento SSE "${name}" (${role})`));
        }, timeoutMs);
        waiters.push({ name, from, resolve, timer });
      });
    },
    close() {
      controller.abort();
    },
  };
}

async function postJson(baseUrl, route, body, raw = false) {
  const res = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: raw ? body : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  return { status: res.status, json };
}

describe('Ajeito Server — Canal SSE bidirecional e bundler zero-config', () => {
  let serverProcess = null;
  let tmpDir = null;
  let baseUrl = '';
  let exitPromise = null;
  const openClients = [];

  before(async () => {
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-sse-'));

    serverProcess = spawn(process.execPath, [SERVER_SCRIPT], {
      cwd: tmpDir,
      env: { ...process.env, AJEITO_PORT: String(port), AJEITO_FOREGROUND: '1', AJEITO_WATCH: '' },
      stdio: 'ignore',
    });
    exitPromise = new Promise((resolve) => serverProcess.once('exit', (code) => resolve(code)));

    let healthy = false;
    for (let i = 0; i < 50 && !healthy; i++) {
      await sleep(100);
      try {
        const res = await fetch(`${baseUrl}/health`);
        healthy = res.status === 200;
      } catch {}
    }
    assert.ok(healthy, 'servidor não respondeu em /health');
  });

  after(async () => {
    for (const c of openClients) c.close();
    if (serverProcess && serverProcess.exitCode === null) {
      serverProcess.kill();
      await Promise.race([exitPromise, sleep(2000)]);
    }
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  });

  async function client(role) {
    const c = await openSSE(baseUrl, role);
    openClients.push(c);
    return c;
  }

  it('GET /events responde text/event-stream e envia handshake com clientId', async () => {
    const browser = await client('browser');
    assert.equal(browser.res.status, 200);
    assert.match(browser.res.headers.get('content-type'), /^text\/event-stream/);
    assert.match(browser.res.headers.get('cache-control'), /no-cache/);
    // CORS agora só reflete origens de loopback (sem Origin não há ACAO); nunca "*"
    assert.notEqual(browser.res.headers.get('access-control-allow-origin'), '*');

    const hs = await browser.waitFor('handshake');
    assert.equal(typeof hs.data.clientId, 'string');
    assert.ok(hs.data.clientId.length > 0);
    assert.equal(hs.data.role, 'browser');
    assert.equal(typeof hs.data.serverTime, 'number');
    browser.close();
  });

  it('POST /events faz broadcast entre clientes e exclui o próprio remetente', async () => {
    const browser = await client('browser');
    const agent = await client('agent');
    const browserHs = await browser.waitFor('handshake');
    await agent.waitFor('handshake');

    const { status, json } = await postJson(baseUrl, '/events', {
      event: 'agent-status',
      data: { message: 'Aplicando...' },
      senderRole: 'agent',
    });
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    assert.equal(json.delivered, 2);

    const evBrowser = await browser.waitFor('agent-status');
    const evAgent = await agent.waitFor('agent-status');
    assert.deepEqual(evBrowser.data, { message: 'Aplicando...' });
    assert.deepEqual(evAgent.data, { message: 'Aplicando...' });

    // Remetente identificado por clientId não recebe o próprio evento
    const fromIndex = browser.events.length;
    const res2 = await postJson(baseUrl, '/events', {
      event: 'selection-change',
      data: { selector: '#hero' },
      clientId: browserHs.data.clientId,
      senderRole: 'browser',
    });
    assert.equal(res2.json.delivered, 1);
    const evAgent2 = await agent.waitFor('selection-change');
    assert.deepEqual(evAgent2.data, { selector: '#hero' });
    await sleep(150);
    assert.equal(
      browser.events.slice(fromIndex).some((e) => e.event === 'selection-change'),
      false,
      'remetente não deveria receber o próprio evento'
    );

    browser.close();
    agent.close();
  });

  it('respeita o filtro de target (browser/cli/agent)', async () => {
    const browser = await client('browser');
    const cli = await client('cli');
    await browser.waitFor('handshake');
    await cli.waitFor('handshake');

    const { json } = await postJson(baseUrl, '/events', {
      event: 'toast',
      data: { message: 'só navegador', type: 'info', durationMs: 1000 },
      target: 'browser',
    });
    assert.equal(json.ok, true);
    assert.equal(json.delivered, 1);

    const toast = await browser.waitFor('toast');
    assert.equal(toast.data.message, 'só navegador');
    await sleep(150);
    assert.equal(cli.events.some((e) => e.event === 'toast'), false, 'cli não deveria receber toast com target browser');

    const cliOnly = await postJson(baseUrl, '/events', { event: 'highlight', data: { selector: '.x' }, target: 'cli' });
    assert.equal(cliOnly.json.delivered, 1);
    await cli.waitFor('highlight');
    await sleep(100);
    assert.equal(browser.events.some((e) => e.event === 'highlight'), false);

    browser.close();
    cli.close();
  });

  it('POST /events retorna 400 para JSON inválido, sem "event" ou target inválido', async () => {
    const invalid = await postJson(baseUrl, '/events', '{ isso não é json', true);
    assert.equal(invalid.status, 400);
    assert.equal(invalid.json.ok, false);

    const noEvent = await postJson(baseUrl, '/events', { data: { a: 1 } });
    assert.equal(noEvent.status, 400);
    assert.equal(noEvent.json.ok, false);

    const badTarget = await postJson(baseUrl, '/events', { event: 'toast', target: 'marte' });
    assert.equal(badTarget.status, 400);
  });

  it('GET /health expõe sseClients e sseByRole e remove clientes desconectados', async () => {
    // Aguarda as desconexões dos testes anteriores serem processadas
    await sleep(200);
    const base = await (await fetch(`${baseUrl}/health`)).json();

    const browser = await client('browser');
    const agent = await client('agent');
    await browser.waitFor('handshake');
    await agent.waitFor('handshake');

    const health = await (await fetch(`${baseUrl}/health`)).json();
    assert.equal(health.sseClients, base.sseClients + 2);
    assert.equal(health.sseByRole.browser, base.sseByRole.browser + 1);
    assert.equal(health.sseByRole.agent, base.sseByRole.agent + 1);
    assert.equal(typeof health.sseByRole.cli, 'number');

    browser.close();
    agent.close();
    let after = null;
    for (let i = 0; i < 20; i++) {
      await sleep(50);
      after = await (await fetch(`${baseUrl}/health`)).json();
      if (after.sseClients === base.sseClients) break;
    }
    assert.equal(after.sseClients, base.sseClients);
  });

  it('POST /apply mantém a resposta atual e emite apply-ack (navegador) e apply (cli/agent)', async () => {
    const browser = await client('browser');
    const cli = await client('cli');
    await browser.waitFor('handshake');
    await cli.waitFor('handshake');

    const payload = { sessionId: 'sess-123', modifications: [{ id: 1 }, { id: 2 }, { id: 3 }] };
    const { status, json } = await postJson(baseUrl, '/apply', payload);
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    assert.ok('deliveredToListeners' in json);
    assert.ok('savedToFile' in json);
    assert.ok(fs.existsSync(path.join(tmpDir, '.ajeito-last-payload.json')), 'backup deve ir para o cwd temporário');

    const ack = await browser.waitFor('apply-ack');
    assert.equal(ack.data.sessionId, 'sess-123');
    assert.equal(ack.data.modificationsCount, 3);
    assert.equal(ack.data.ok, true);

    const apply = await cli.waitFor('apply');
    assert.equal(apply.data.sessionId, 'sess-123');
    assert.equal(apply.data.modificationsCount, 3);

    await sleep(100);
    assert.equal(browser.events.some((e) => e.event === 'apply'), false);
    assert.equal(cli.events.some((e) => e.event === 'apply-ack'), false);

    // O payload continua na fila do long-polling /wait
    const waitRes = await fetch(`${baseUrl}/wait`);
    assert.deepEqual(await waitRes.json(), payload);

    browser.close();
    cli.close();
  });

  it('agent-listening: navegador recebe a contagem de agentes em /wait no handshake e a cada mudança', async () => {
    const browser = await client('browser');
    const cli = await client('cli');
    await browser.waitFor('handshake');
    await cli.waitFor('handshake');

    // Valor atual enviado logo após o handshake (ninguém em /wait)
    const initial = await browser.waitFor('agent-listening');
    assert.deepEqual(initial.data, { listeners: 0 });

    // Agente entra em /wait -> 1
    let from = browser.events.length;
    const waitCtl = new AbortController();
    const waitPromise = fetch(`${baseUrl}/wait`, { signal: waitCtl.signal }).then((r) => r.json());
    const up = await browser.waitFor('agent-listening', 3000, from);
    assert.deepEqual(up.data, { listeners: 1 });

    // /apply entrega ao agente (deliveredToListeners 1) e a contagem volta a 0
    from = browser.events.length;
    const payload = { sessionId: 'sess-listen', modifications: [{ id: 1 }] };
    const { status, json } = await postJson(baseUrl, '/apply', payload);
    assert.equal(status, 200);
    assert.equal(json.deliveredToListeners, 1);
    assert.deepEqual(await waitPromise, payload);
    const down = await browser.waitFor('agent-listening', 3000, from);
    assert.deepEqual(down.data, { listeners: 0 });

    // Agente que derruba a conexão também sai da contagem
    const ctl2 = new AbortController();
    from = browser.events.length;
    const dropped = fetch(`${baseUrl}/wait`, { signal: ctl2.signal }).catch(() => null);
    assert.deepEqual((await browser.waitFor('agent-listening', 3000, from)).data, { listeners: 1 });
    from = browser.events.length;
    ctl2.abort();
    await dropped;
    assert.deepEqual((await browser.waitFor('agent-listening', 3000, from)).data, { listeners: 0 });

    // Sem ouvinte: /apply só enfileira (deliveredToListeners 0)
    const queued = await postJson(baseUrl, '/apply', { sessionId: 'sess-queued', modifications: [{ id: 1 }] });
    assert.equal(queued.json.deliveredToListeners, 0);
    const drain = await fetch(`${baseUrl}/wait`);
    assert.equal((await drain.json()).sessionId, 'sess-queued');

    await sleep(100);
    assert.equal(cli.events.some((e) => e.event === 'agent-listening'), false, 'agent-listening é só para o navegador');
    waitCtl.abort();

    browser.close();
    cli.close();
  });

  it('GET /ajeito-canvas.js serve o bundle atualizado como application/javascript', async () => {
    const res = await fetch(`${baseUrl}/ajeito-canvas.js`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/javascript/);
    const body = await res.text();
    assert.ok(body.includes('AjeitoCanvasApp'), 'bundle deve conter AjeitoCanvasApp');

    const health = await (await fetch(`${baseUrl}/health`)).json();
    assert.equal(health.hasCanvasBundle, true);
    assert.equal(health.lastBundleError, null);
  });

  it('POST /apply rejeita com 400 fileName inválido (tipo/byte nulo/tamanho) ou strings acima de 64KB mantendo retrocompatibilidade', async () => {
    const cases = [
      {
        label: 'fileName numérico',
        payload: { sessionId: 'bad-type', modifications: [{ componentStack: [{ fileName: 12345 }] }] },
        pattern: /fileName deve ser string/,
      },
      {
        label: 'fileName com byte nulo',
        payload: { sessionId: 'bad-null', modifications: [{ componentStack: [{ fileName: 'src/app.tsx\0.env' }] }] },
        pattern: /byte nulo/,
      },
      {
        label: 'fileName acima de 1024 chars',
        payload: { sessionId: 'bad-path-len', modifications: [{ componentStack: [{ fileName: 'a'.repeat(1025) }] }] },
        pattern: /1024/,
      },
      {
        label: 'userNotes acima de 64KB',
        payload: { sessionId: 'bad-str-len', userNotes: 'x'.repeat(65 * 1024) },
        pattern: /65536/,
      },
    ];
    for (const c of cases) {
      const { status, json } = await postJson(baseUrl, '/apply', c.payload);
      assert.equal(status, 400, `${c.label}: esperado 400`);
      assert.equal(json.ok, false, `${c.label}: ok deve ser false`);
      assert.match(json.error, c.pattern, `${c.label}: mensagem inesperada`);
    }
  });

  it('POST /shutdown fecha os streams SSE e encerra o processo', async () => {
    const browser = await client('browser');
    await browser.waitFor('handshake');

    const { status, json } = await postJson(baseUrl, '/shutdown', {});
    assert.equal(status, 200);
    assert.equal(json.ok, true);

    const streamEnded = await Promise.race([browser.endedPromise.then(() => true), sleep(3000).then(() => false)]);
    assert.equal(streamEnded, true, 'stream SSE não foi encerrado no shutdown');
    assert.equal(browser.ended, true);

    const code = await Promise.race([exitPromise, sleep(3000).then(() => 'timeout')]);
    assert.equal(code, 0);
  });
});
