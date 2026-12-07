import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bundleStyleCode } from './helpers/ts-modules.mjs';

const source = bundleStyleCode('src-canvas/ui/apply-attempts.ts');
const id = 'test-attempt-identifier';
const payload = () => ({
  sessionId: 'ajeito-session',
  modifications: [{ id: 'first', styleDiff: { color: { before: '#000', after: '#fff' } } }],
  userNotes: 'nota original',
});

function environment(fetch, canPersist = true) {
  let now = Date.now();
  const entries = new Map();
  const timers = new Set();
  const sessionStorage = {
    getItem: (key) => entries.get(key),
    setItem: (key, value) => {
      if (!canPersist) throw new Error('storage cheio');
      entries.set(key, value);
    },
  };
  const timeouts = (fn, delay) => {
    const timer = { fn, delay };
    timers.add(timer);
    return timer;
  };
  const deps = {
    fetch, sessionStorage, setTimeout: timeouts, clearTimeout: (timer) => timers.delete(timer),
    Date: { now: () => now },
    crypto: { randomUUID: () => id },
  };
  const Tracker = new Function(...Object.keys(deps), source + '\nreturn ApplyAttempts;')(...Object.values(deps));
  const detached = [];
  const store = { getStorageKey: () => 'draft', detachApplyDraft: (sent) => detached.push(sent) };
  const create = () => new Tracker(store, 'http://localhost:4747', () => {});
  return {
    create, detached, entries, timers,
    advance: (ms) => { now += ms; },
    blockStorage: () => { canPersist = false; },
  };
}

describe('Tentativas de envio do canvas', () => {
  it('persiste o lote antes do POST e aceita somente o terminal correspondente, mesmo antes do HTTP', async () => {
    let reply;
    let body;
    const pending = new Promise((resolve) => { reply = resolve; });
    const env = environment((url, options) => {
      assert.equal(new URL(url).pathname, '/apply');
      assert.match(env.entries.get('draft:envios'), /nota original/);
      body = JSON.parse(options.body);
      return pending;
    });
    const tracker = env.create();
    const draft = payload();
    const sent = tracker.submit(draft);
    draft.modifications[0].styleDiff.color.after = '#333';
    assert.equal(body.modifications[0].styleDiff.color.after, '#fff');
    assert.equal(env.detached.length, 1);
    assert.equal(tracker.handleStatus({ phase: 'done', sessionId: draft.sessionId }), false);
    assert.equal(tracker.handleStatus({ phase: 'done', attemptId: 'outra-tentativa' }), false);
    assert.equal(tracker.handleStatus({ phase: 'done', attemptId: id }), true);
    reply({ ok: true, json: async () => ({ status: { phase: 'delivered', attemptId: id } }) });
    assert.equal(await sent, true);
    assert.equal(tracker.attempts[0].payload, null);
    assert.equal(tracker.attempts[0].phase, 'done');
    assert.ok(tracker.attempts[0].acceptedAt);
  });

  it('mantém o lote após timeout, recarga e liberação da tela', async () => {
    const env = environment(async () => { throw new Error('timeout'); });
    const tracker = env.create();
    assert.equal(await tracker.submit(payload()), true);
    tracker.release(id);
    const reloaded = env.create();
    reloaded.restore();
    assert.equal(reloaded.attempts[0].phase, 'uncertain');
    assert.equal(reloaded.attempts[0].released, true);
    assert.equal(reloaded.attempts[0].payload.userNotes, 'nota original');
    reloaded.handleStatus({ phase: 'failed', attemptId: id, message: 'falhou' });
    assert.equal(reloaded.attempts[0].payload.attemptId, id);
  });

  it('usa o vencimento informado pelo servidor para o acompanhamento da fila', async () => {
    const expiresAt = Date.now() + 700;
    const env = environment(async () => ({
      ok: true, json: async () => ({ status: { phase: 'queued', attemptId: id, expiresAt } }),
    }));
    const tracker = env.create();
    await tracker.submit(payload());
    assert.equal(tracker.attempts[0].phase, 'queued');
    assert.equal(tracker.attempts[0].expiresAt, expiresAt);
    const [timer] = env.timers;
    assert.ok(timer.delay > 0 && timer.delay <= 700);
  });

  it('mantém uma entrega sem início recuperável e aceita confirmação tardia do mesmo lote', async () => {
    const delivery = { phase: 'delivered', attemptId: id, at: Date.now() };
    const env = environment(async () => ({
      ok: true, json: async () => ({ status: delivery }),
    }));
    const tracker = env.create();
    await tracker.submit(payload());
    const [timer] = env.timers;
    assert.ok(timer.delay <= 30_000);
    env.advance(30_000);
    timer.fn();
    assert.equal(tracker.attempts[0].phase, 'uncertain');
    assert.match(tracker.attempts[0].message, /não confirmou o início/);

    const reloaded = env.create();
    reloaded.restore();
    await reloaded.refresh();
    assert.equal(reloaded.attempts[0].phase, 'uncertain');
    assert.equal(reloaded.attempts[0].payload.userNotes, 'nota original');

    assert.equal(reloaded.handleStatus({ phase: 'working', attemptId: id }), true);
    assert.equal(reloaded.attempts[0].phase, 'working');
    assert.equal([...env.timers].at(-1).delay, 600_000);
    assert.equal(reloaded.handleStatus({ phase: 'done', attemptId: id }), true);
    assert.equal(reloaded.attempts[0].payload, null);
  });

  it('mantém o rascunho ativo quando o armazenamento impede o backup', async () => {
    const env = environment(() => assert.fail('POST indevido'), false);
    assert.equal(await env.create().submit(payload()), false);
    assert.deepEqual(env.detached, []);
  });

  it('preserva o envio concluído quando o backup do próximo rascunho falha', async () => {
    let posts = 0;
    const env = environment(async () => {
      posts++;
      return { ok: true, json: async () => ({ status: { phase: 'delivered', attemptId: id } }) };
    });
    const tracker = env.create();
    assert.equal(await tracker.submit(payload()), true);
    assert.equal(tracker.handleStatus({ phase: 'done', attemptId: id }), true);
    assert.equal(tracker.attempts[0].phase, 'done');
    const previous = structuredClone(tracker.attempts);
    const previousBackup = env.entries.get('draft:envios');

    env.blockStorage();
    assert.equal(await tracker.submit({ ...payload(), userNotes: 'rascunho novo' }), false);
    assert.deepEqual(tracker.attempts, previous);
    assert.equal(env.entries.get('draft:envios'), previousBackup);
    assert.equal(posts, 1);
    assert.equal(env.detached.length, 1);
  });
});
