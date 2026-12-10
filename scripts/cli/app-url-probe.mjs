/**
 * Ajeito CLI — sondagem HTTP paralela com curto-circuito por prioridade (`AbortController`).
 */

import http from 'node:http';
import https from 'node:https';

const CANVAS_MARKER = 'ajeito-canvas.js';
const DEFAULT_HOSTS = ['localhost', '127.0.0.1', '::1'];
const DEFAULT_TIMEOUT_MS = 800;
const DEFAULT_BODY_LIMIT = 256 * 1024;

/** Uma requisição GET `/`: `{ ok, canvas }` (canvas = true/false/null). */
function probeOnce(host, port, { protocol = 'http:', timeoutMs = DEFAULT_TIMEOUT_MS, bodyLimit = DEFAULT_BODY_LIMIT, signal } = {}) {
  if (signal?.aborted) return Promise.resolve({ ok: false });
  return new Promise((resolve) => {
    let settled = false;
    let responded = false;
    let body = '';
    let timer = null;
    let req = null;
    const onAbort = () => finish({ ok: false });
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      try {
        req?.destroy();
      } catch {}
      resolve(value);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    const partial = () => (body.includes(CANVAS_MARKER) ? true : null);
    const arm = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(responded ? { ok: true, canvas: partial() } : { ok: false }), ms);
    };
    const mod = protocol === 'https:' ? https : http;
    try {
      req = mod.request(
        {
          hostname: host,
          port,
          path: '/',
          method: 'GET',
          agent: false,
          rejectUnauthorized: false,
          headers: { Accept: 'text/html,*/*;q=0.8', 'User-Agent': 'ajeito-cli' },
        },
        (res) => {
          responded = true;
          arm(timeoutMs * 2);
          res.setEncoding('utf8');
          res.on('data', (chunk) => {
            body += chunk;
            if (body.includes(CANVAS_MARKER)) finish({ ok: true, canvas: true });
            else if (body.length >= bodyLimit) finish({ ok: true, canvas: false });
          });
          res.on('end', () => finish({ ok: true, canvas: body.includes(CANVAS_MARKER) }));
          res.on('error', () => finish({ ok: true, canvas: partial() }));
        }
      );
    } catch {
      finish({ ok: false });
      return;
    }
    arm(timeoutMs);
    req.on('error', () => finish(responded ? { ok: true, canvas: partial() } : { ok: false }));
    req.end();
  });
}

/** Sonda uma candidata em todos os hosts (em paralelo) e escolhe o host da URL em ordem de prioridade. */
function probeCandidate(candidate, opts = {}) {
  const parentSignal = opts.signal;
  if (parentSignal?.aborted) return Promise.resolve({ running: false });
  const hosts = candidate.host && !DEFAULT_HOSTS.includes(candidate.host) ? [candidate.host] : opts.hosts || DEFAULT_HOSTS;
  const hostSet = new Set(hosts);
  const order = [
    ['localhost', 'localhost'],
    ['::1', 'localhost'],
    ['127.0.0.1', '127.0.0.1'],
    ...[...hostSet].filter((h) => !DEFAULT_HOSTS.includes(h)).map((h) => [h, h]),
  ].filter(([probed]) => hostSet.has(probed));
  if (order.length === 0) return Promise.resolve({ running: false });

  return new Promise((resolve) => {
    const controller = new AbortController();
    const results = new Array(order.length);
    const settled = new Array(order.length).fill(false);
    let nextIndex = 0;
    let done = false;

    const finish = (value) => {
      if (done) return;
      done = true;
      parentSignal?.removeEventListener('abort', onParentAbort);
      controller.abort();
      resolve(value);
    };
    const onParentAbort = () => finish({ running: false });
    parentSignal?.addEventListener('abort', onParentAbort, { once: true });

    const probeOpts = { ...opts, protocol: candidate.protocol || 'http:', signal: controller.signal };
    order.forEach(([probed], i) => {
      probeOnce(probed, candidate.port, probeOpts)
        .catch(() => ({ ok: false }))
        .then((res) => {
          if (done) return;
          results[i] = res;
          settled[i] = true;
          while (nextIndex < order.length && settled[nextIndex]) {
            const r = results[nextIndex];
            if (r?.ok) {
              finish({ running: true, host: order[nextIndex][1], canvasDetected: r.canvas });
              return;
            }
            nextIndex++;
          }
          if (nextIndex === order.length) finish({ running: false });
        });
    });
  });
}

/**
 * Origem sem evidência no projeto (padrão do framework ou porta comum): pode ser OUTRO app da máquina
 * escutando ali. Só é aceita se o HTML servido trouxer `ajeito-canvas.js`.
 */
export function isWeakSource(source) {
  return source === 'fallback' || String(source).startsWith('default:');
}

/**
 * Sonda as candidatas em paralelo; vence a 1ª (na ordem de prioridade) que respondeu HTTP.
 * Candidatas fracas (`isWeakSource`) só vencem com `canvasDetected === true`.
 * @param {Array<{port:number, source:string, host?:string, protocol?:string}>} candidates
 * @param {{ timeoutMs?: number, bodyLimit?: number, hosts?: string[], signal?: AbortSignal }} [opts]
 */
export function probeAppUrl(candidates, opts = {}) {
  const empty = { running: false, candidate: null, host: null, canvasDetected: null };
  if (!candidates.length || opts.signal?.aborted) return Promise.resolve(empty);

  return new Promise((resolve) => {
    const parentSignal = opts.signal;
    const controllers = candidates.map(() => new AbortController());
    const results = new Array(candidates.length);
    const settled = new Array(candidates.length).fill(false);
    let nextIndex = 0;
    let abortedFrom = candidates.length;
    let done = false;

    const isValidWinner = (candidate, result) =>
      Boolean(result?.running) && (!isWeakSource(candidate.source) || result.canvasDetected === true);

    const abortLower = (fromIndex) => {
      for (let j = fromIndex; j < abortedFrom; j++) controllers[j].abort();
      if (fromIndex < abortedFrom) abortedFrom = fromIndex;
    };

    const finish = (value) => {
      if (done) return;
      done = true;
      parentSignal?.removeEventListener('abort', onParentAbort);
      abortLower(0);
      resolve(value);
    };
    const onParentAbort = () => finish(empty);
    parentSignal?.addEventListener('abort', onParentAbort, { once: true });

    candidates.forEach((candidate, i) => {
      probeCandidate(candidate, { ...opts, signal: controllers[i].signal })
        .catch(() => ({ running: false }))
        .then((res) => {
          if (done) return;
          results[i] = res;
          settled[i] = true;
          if (isValidWinner(candidate, res)) abortLower(i + 1);
          while (nextIndex < candidates.length && settled[nextIndex]) {
            const r = results[nextIndex];
            if (isValidWinner(candidates[nextIndex], r)) {
              finish({
                running: true,
                candidate: candidates[nextIndex],
                host: r.host,
                canvasDetected: r.canvasDetected,
              });
              return;
            }
            nextIndex++;
          }
          if (nextIndex === candidates.length) finish(empty);
        });
    });
  });
}
