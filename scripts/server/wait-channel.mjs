/**
 * Ajeito Server — canal de long-polling `GET /wait`.
 *
 * - Entrega o payload de `POST /apply` aos agentes que aguardam (um ou vários).
 * - Se ninguém aguarda, enfileira o último payload por `queueTtlMs` (o agente pode estar entre duas
 *   chamadas de `wait`, p.ex. depois de um timeout). Cada payload é entregue uma única vez.
 * - Opcional por requisição: `?timeout=<s>` (responde o sentinela de timeout) e `?heartbeat=<s>`
 *   (escreve `\n` periodicamente; o JSON final continua válido porque espaço em branco inicial é ignorado).
 * - Cliente que fecha a conexão sai do conjunto de ouvintes (sem timers vazados).
 * - Opcional: `onListenersChange(count)` é chamado sempre que o número de ouvintes muda
 *   (o servidor usa para avisar o navegador se há agente escutando).
 * - Opcional: `onQueuedDelivered(payload)` é chamado quando um `GET /wait` retira da FILA um payload
 *   que tinha chegado sem ouvintes (o servidor usa para emitir `apply-status` `delivered`).
 */

/** Sentinela estável devolvido quando o `/wait` expira sem payload. */
export function buildTimeoutPayload(waitedSeconds) {
  return {
    status: 'timeout',
    retry: true,
    waitedSeconds,
    message: 'Nenhum "Ajeitar Código" recebido antes do timeout. Rode `ajeito wait` novamente.',
  };
}

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

function clampSeconds(raw, max) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(Math.floor(n), max);
}

/** Lê `timeout`/`heartbeat` (segundos) da query string; 0 = desativado. */
export function parseWaitParams(searchParams) {
  return {
    timeoutSec: clampSeconds(searchParams.get('timeout'), 86_400),
    heartbeatSec: clampSeconds(searchParams.get('heartbeat'), 300),
  };
}

export function createWaitChannel({ queueTtlMs = 900_000, onListenersChange = null, onQueuedDelivered = null } = {}) {
  /** @type {Set<{ res: import('node:http').ServerResponse, timer: any, hb: any }>} */
  const waiters = new Set();
  let queued = null;
  let queuedAt = 0;
  let lastNotified = 0;

  function notifyListeners() {
    if (typeof onListenersChange !== 'function' || waiters.size === lastNotified) return;
    lastNotified = waiters.size;
    try {
      onListenersChange(lastNotified);
    } catch {}
  }

  function release(w) {
    clearTimeout(w.timer);
    clearInterval(w.hb);
    if (waiters.delete(w)) notifyListeners();
  }

  function respond(w, body) {
    release(w);
    const { res } = w;
    if (res.writableEnded || res.destroyed) return false;
    try {
      if (!res.headersSent) res.writeHead(200, JSON_HEADERS);
      res.end(body);
      return true;
    } catch {
      return false;
    }
  }

  function takeQueued() {
    if (queued && Date.now() - queuedAt < queueTtlMs) {
      const payload = queued;
      queued = null;
      return payload;
    }
    queued = null;
    return null;
  }

  function enqueue(payload) {
    queued = payload;
    queuedAt = Date.now();
  }

  return {
    get size() {
      return waiters.size;
    },
    get hasQueued() {
      return Boolean(queued) && Date.now() - queuedAt < queueTtlMs;
    },
    get queuedPayload() {
      return this.hasQueued ? queued : null;
    },
    get expiresAt() {
      return queuedAt + queueTtlMs;
    },
    enqueue,
    takeQueued,

    /** Entrega a todos os ouvintes vivos; se nenhum recebeu, enfileira. Retorna quantos receberam. */
    deliver(payload) {
      const serialized = JSON.stringify(payload);
      let delivered = 0;
      for (const w of [...waiters]) {
        if (respond(w, serialized)) delivered++;
      }
      if (delivered === 0) {
        enqueue(payload);
      } else {
        queued = null;
      }
      return delivered;
    },

    /** Trata uma requisição `GET /wait`. */
    handle(req, res, { timeoutSec = 0, heartbeatSec = 0, consumeQueued = true } = {}) {
      const pending = consumeQueued ? takeQueued() : null;
      if (pending) {
        res.writeHead(200, JSON_HEADERS);
        res.end(JSON.stringify(pending));
        if (typeof onQueuedDelivered === 'function') {
          try {
            onQueuedDelivered(pending);
          } catch {}
        }
        return;
      }

      const w = { res, timer: null, hb: null };
      waiters.add(w);
      notifyListeners();
      try {
        req.socket.setKeepAlive(true, 15_000);
      } catch {}

      if (heartbeatSec > 0) {
        // Cabeçalhos saem já; cada `\n` é whitespace JSON-seguro antes do corpo final.
        res.writeHead(200, JSON_HEADERS);
        if (typeof res.flushHeaders === 'function') res.flushHeaders();
        w.hb = setInterval(() => {
          try {
            res.write('\n');
          } catch {}
        }, heartbeatSec * 1000);
        if (w.hb.unref) w.hb.unref();
      }
      if (timeoutSec > 0) {
        w.timer = setTimeout(() => respond(w, JSON.stringify(buildTimeoutPayload(timeoutSec))), timeoutSec * 1000);
        if (w.timer.unref) w.timer.unref();
      }

      // `res` 'close' cobre tanto a resposta concluída quanto o cliente que derrubou a conexão
      // (o 'close' de `req` só indica corpo consumido nas versões atuais do Node).
      res.on('close', () => release(w));
    },
  };
}
