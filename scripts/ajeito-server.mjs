#!/usr/bin/env node
/**
 * Ajeito — Micro-Servidor HTTP Zero-Dependências (Porta 4747)
 * Responsável por:
 * 1. Servir o bundle visual `/ajeito-canvas.js` para a página em localhost.
 * 2. Receber o payload JSON via `POST /apply` quando o usuário clica em "Ajeitar Código".
 * 3. Entregar o payload em tempo real via long-polling `GET /wait` para o terminal do Agente (Claude Code / Cursor).
 * 4. Canal SSE bidirecional: `GET /events?role=browser|cli|agent` (stream) + `POST /events` (broadcast).
 * 5. Bundler zero-configuração: recompila `src-canvas/` sob demanda ao servir `/ajeito-canvas.js`
 *    (e em modo watch com `AJEITO_WATCH=1`).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import { execFile } from 'node:child_process';
import { createWaitChannel, parseWaitParams } from './server/wait-channel.mjs';
import { createCodexApply, findCodex } from './server/codex-apply.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.AJEITO_PORT || 4747);
// Por padrão escuta só em loopback: /apply, /events e /shutdown não devem ficar expostos na LAN.
// Para WSL/Docker/outra máquina, defina AJEITO_HOST explicitamente (ex.: AJEITO_HOST=0.0.0.0).
const HOST = process.env.AJEITO_HOST || '127.0.0.1';
const APPLY_BODY_LIMIT = 10 * 1024 * 1024; // 10MB
const APPLY_MAX_PATH_LENGTH = 1024;
const APPLY_MAX_STRING_LENGTH = 64 * 1024; // 64KB por campo textual

const CANVAS_BUNDLE_PATH = path.join(__dirname, 'ajeito-canvas.js');
const LAST_PAYLOAD_FILE = path.join(process.cwd(), '.ajeito-last-payload.json');
const CANVAS_SRC_DIR = path.join(__dirname, '..', 'src-canvas');
const BUNDLER_SCRIPT_URL = new URL('./ajeito-bundler.mjs', import.meta.url).href;

const SSE_HEARTBEAT_MS = Number(process.env.AJEITO_SSE_HEARTBEAT_MS || 15_000);
const EVENTS_BODY_LIMIT = 1024 * 1024; // 1MB
const SSE_ROLES = new Set(['browser', 'cli', 'agent']);
const SSE_TARGETS = new Set(['all', 'browser', 'cli', 'agent']);

// GET /tailwind-theme: o config do projeto-alvo é código de usuário, lido num processo filho isolado.
const THEME_READER_PATH = path.join(__dirname, 'tailwind-theme-reader.mjs');
const THEME_READER_MARKER = '@@AJEITO_THEME@@';
const THEME_CONFIG_CANDIDATES = ['tailwind.config.js', 'tailwind.config.cjs', 'tailwind.config.mjs', 'tailwind.config.ts'];
const THEME_READ_TIMEOUT_MS = Number(process.env.AJEITO_THEME_TIMEOUT_MS || 5000);
const THEME_MAX_COLORS = 3000;
const THEME_TS_MIN_NODE = '22.6.0';
let warnedUnsupportedNodeTs = false;

/**
 * Indica se o runtime atual do Node suporta type-stripping para importar `tailwind.config.ts`
 * (`--experimental-strip-types` em >= 22.6 ou nativo em >= 23.6).
 * Aceita `AJEITO_NODE_VERSION_OVERRIDE` para permitir testes determinísticos em qualquer versão.
 */
function supportsNodeTypeStripping(versionStr = process.env.AJEITO_NODE_VERSION_OVERRIDE || process.versions.node) {
  const parts = String(versionStr || '').replace(/^v/, '').split('.');
  const major = Number(parts[0]) || 0;
  const minor = Number(parts[1]) || 0;
  return major > 22 || (major === 22 && minor >= 6);
}

const TAILWIND_PALETTE = {
  slate: { '50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8', '500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617' },
  gray: { '50': '#f9fafb', '100': '#f3f4f6', '200': '#e5e7eb', '300': '#d1d5db', '400': '#9ca3af', '500': '#6b7280', '600': '#4b5563', '700': '#374151', '800': '#1f2937', '900': '#111827', '950': '#030712' },
  zinc: { '50': '#fafafa', '100': '#f4f4f5', '200': '#e4e4e7', '300': '#d4d4d8', '400': '#a1a1aa', '500': '#71717a', '600': '#52525b', '700': '#3f3f46', '800': '#27272a', '900': '#18181b', '950': '#09090b' },
  neutral: { '50': '#fafafa', '100': '#f5f5f5', '200': '#e5e5e5', '300': '#d4d4d4', '400': '#a3a3a3', '500': '#737373', '600': '#525252', '700': '#404040', '800': '#262626', '900': '#171717', '950': '#0a0a0a' },
  stone: { '50': '#fafaf9', '100': '#f5f5f4', '200': '#e7e5e4', '300': '#d6d3d1', '400': '#a8a29e', '500': '#78716c', '600': '#57534e', '700': '#44403c', '800': '#292524', '900': '#1c1917', '950': '#0c0a09' },
  red: { '50': '#fef2f2', '100': '#fee2e2', '200': '#fecaca', '300': '#fca5a5', '400': '#f87171', '500': '#ef4444', '600': '#dc2626', '700': '#b91c1c', '800': '#991b1b', '900': '#7f1d1d', '950': '#450a0a' },
  orange: { '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c', '500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12', '950': '#431407' },
  amber: { '50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d', '400': '#fbbf24', '500': '#f59e0b', '600': '#d97706', '700': '#b45309', '800': '#92400e', '900': '#78350f', '950': '#451a03' },
  yellow: { '50': '#fefce8', '100': '#fef9c3', '200': '#fef08a', '300': '#fde047', '400': '#facc15', '500': '#eab308', '600': '#ca8a04', '700': '#a16207', '800': '#854d0e', '900': '#713f12', '950': '#422006' },
  lime: { '50': '#f7fee7', '100': '#ecfccb', '200': '#d9f99d', '300': '#bef264', '400': '#a3e635', '500': '#84cc16', '600': '#65a30d', '700': '#4d7c0f', '800': '#3f6212', '900': '#365314', '950': '#1a2e05' },
  green: { '50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac', '400': '#4ade80', '500': '#22c55e', '600': '#16a34a', '700': '#15803d', '800': '#166534', '900': '#14532d', '950': '#052e16' },
  emerald: { '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399', '500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b', '950': '#022c22' },
  teal: { '50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4', '400': '#2dd4bf', '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '800': '#115e59', '900': '#134e4a', '950': '#042f2e' },
  cyan: { '50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9', '400': '#22d3ee', '500': '#06b6d4', '600': '#0891b2', '700': '#0e7490', '800': '#155e75', '900': '#164e63', '950': '#083344' },
  sky: { '50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8', '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e', '950': '#082f49' },
  blue: { '50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd', '400': '#60a5fa', '500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8', '800': '#1e40af', '900': '#1e3a8a', '950': '#172554' },
  indigo: { '50': '#eef2ff', '100': '#e0e7ff', '200': '#c7d2fe', '300': '#a5b4fc', '400': '#818cf8', '500': '#6366f1', '600': '#4f46e5', '700': '#4338ca', '800': '#3730a3', '900': '#312e81', '950': '#1e1b4b' },
  violet: { '50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa', '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95', '950': '#2e1065' },
  purple: { '50': '#faf5ff', '100': '#f3e8ff', '200': '#e9d5ff', '300': '#d8b4fe', '400': '#c084fc', '500': '#a855f7', '600': '#9333ea', '700': '#7e22ce', '800': '#6b21a8', '900': '#581c87', '950': '#3b0764' },
  fuchsia: { '50': '#fdf4ff', '100': '#fae8ff', '200': '#f5d0fe', '300': '#f0abfc', '400': '#e879f9', '500': '#d946ef', '600': '#c026d3', '700': '#a21caf', '800': '#86198f', '900': '#701a75', '950': '#4a044e' },
  pink: { '50': '#fdf2f8', '100': '#fce7f3', '200': '#fbcfe8', '300': '#f9a8d4', '400': '#f472b6', '500': '#ec4899', '600': '#db2777', '700': '#be185d', '800': '#9d174d', '900': '#831843', '950': '#500724' },
  rose: { '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185', '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337', '950': '#4c0519' },
};

/**
 * Canal de long-polling `/wait` (ouvintes + fila do último payload; TTL em AJEITO_QUEUE_TTL, segundos).
 * A cada mudança no número de agentes aguardando, avisa os navegadores (`agent-listening`), para o
 * canvas distinguir "servidor conectado" de "agente de fato escutando".
 */
const waitChannel = createWaitChannel({
  queueTtlMs: (Number(process.env.AJEITO_QUEUE_TTL) > 0 ? Number(process.env.AJEITO_QUEUE_TTL) : 900) * 1000,
  onListenersChange: notifyAgentAvailability,
  // Payload que estava na fila (sem agente na hora do clique) acabou de ser retirado por um `wait`
  onQueuedDelivered: (payload) =>
    emitApplyStatus('delivered', describeDelivery(payload), payload?.sessionId ?? null, payload?.attemptId),
});

/** sessionId do último `/apply` aceito: usado quando o agente reporta progresso sem informar a sessão. */
let lastApplySessionId = null;
const applyAttempts = new Map();
const applyPhaseOrder = ['queued', 'delivered', 'working', 'done', 'failed'];
const legacyQueueId = 'legacy';
let automaticQueuedId = null;
let shuttingDown = false;
const codexApply = createCodexApply({
  cwd: process.cwd(),
  onStatus: (payload, phase, message) => emitApplyStatus(phase, message, payload.sessionId, payload.attemptId),
  onIdle: dispatchQueuedApply,
});

function dispatchQueuedApply() {
  if (shuttingDown || codexApply.busy) return;
  const payload = waitChannel.queuedPayload;
  if (payload?.attemptId && payload.attemptId === automaticQueuedId) {
    automaticQueuedId = null;
    codexApply.start(waitChannel.takeQueued());
  } else if (payload && waitChannel.size && waitChannel.deliver(payload)) {
    emitApplyStatus('delivered', describeDelivery(payload), payload.sessionId, payload.attemptId);
  }
}

/**
 * Progresso do "Ajeitar Código" para o navegador (overlay do canvas).
 * Contrato: `apply-status` { phase: queued|delivered|working|done|failed, message?, sessionId?, at }.
 */
function emitApplyStatus(phase, message, sessionId, attemptId, expiresAt) {
  const data = { phase, sessionId: sessionId === undefined ? lastApplySessionId : sessionId, at: Date.now() };
  if (typeof message === 'string' && message.trim()) data.message = message.trim();
  if (attemptId) {
    const previous = applyAttempts.get(attemptId);
    if (!previous || !applyPhaseOrder.includes(phase)) return 0;
    if (sessionId && previous.sessionId !== sessionId) return 0;
    if (['done', 'failed'].includes(previous.phase) || applyPhaseOrder.indexOf(phase) < applyPhaseOrder.indexOf(previous.phase)) return 0;
    data.attemptId = attemptId;
    data.sessionId = previous.sessionId;
    if (previous.automatic) data.automatic = true;
    if (expiresAt) data.expiresAt = expiresAt;
    applyAttempts.set(attemptId, data);
  }
  return broadcastSSE('apply-status', data, { target: 'browser' });
}

function describeDelivery(payload) {
  const n = payload && Array.isArray(payload.modifications) ? payload.modifications.length : 0;
  return `Pedido com ${n} ajuste(s) entregue ao terminal. Aguardando início da aplicação.`;
}

/**
 * Clientes conectados ao canal SSE (`GET /events`).
 * @type {Map<string, { res: http.ServerResponse, role: string, connectedAt: number }>}
 */
const sseClients = new Map();

function agentAvailability(origin) {
  return { listeners: waitChannel.size, ...(codexApply.origin && origin === codexApply.origin ? { automatic: true } : {}) };
}

function notifyAgentAvailability() {
  for (const [id, client] of sseClients) {
    if (client.role !== 'browser') continue;
    try {
      client.res.write(formatSSE('agent-listening', agentAvailability(client.origin)));
    } catch {
      sseClients.delete(id);
    }
  }
}

/**
 * Serializa um evento no formato SSE (`event:` + `data:` JSON + linha em branco).
 * JSON.stringify nunca emite quebras de linha cruas, então um único `data:` basta.
 */
function formatSSE(eventName, data) {
  const safeName = String(eventName).replace(/[\r\n]/g, '');
  let json;
  try {
    json = JSON.stringify(data === undefined ? null : data);
  } catch {
    json = 'null';
  }
  return `event: ${safeName}\ndata: ${json}\n\n`;
}

/**
 * Faz broadcast de um evento para os clientes SSE.
 * @param {string} eventName
 * @param {any} data
 * @param {{ target?: string, excludeClientId?: string | null }} [options]
 * @returns {number} quantidade de clientes que receberam o evento
 */
function broadcastSSE(eventName, data, options = {}) {
  const target = options.target && SSE_TARGETS.has(options.target) ? options.target : 'all';
  const frame = formatSSE(eventName, data);
  let delivered = 0;
  for (const [clientId, client] of sseClients) {
    if (options.excludeClientId && clientId === options.excludeClientId) continue;
    if (target !== 'all' && client.role !== target) continue;
    try {
      client.res.write(frame);
      delivered++;
    } catch {
      sseClients.delete(clientId);
    }
  }
  return delivered;
}

function getSSEStats() {
  const byRole = { browser: 0, cli: 0, agent: 0 };
  for (const client of sseClients.values()) {
    byRole[client.role] = (byRole[client.role] || 0) + 1;
  }
  return { total: sseClients.size, byRole };
}

/** Encerra todos os streams SSE abertos (usado no shutdown). */
function closeAllSSEClients() {
  for (const [clientId, client] of sseClients) {
    try {
      client.res.end();
    } catch {}
    sseClients.delete(clientId);
  }
}

// Heartbeat global: mantém a conexão viva sem segurar o event loop
const heartbeatTimer = setInterval(() => {
  if (sseClients.size > 0) {
    broadcastSSE('ping', { serverTime: Date.now() });
  }
}, SSE_HEARTBEAT_MS);
heartbeatTimer.unref();

/**
 * Lê o corpo da requisição respeitando um limite de bytes.
 * Resolve `{ body }` ou `{ tooLarge: true }`.
 */
function readRequestBody(req, limitBytes) {
  return new Promise((resolve) => {
    let raw = '';
    let size = 0;
    let settled = false;
    let overflow = false;
    let drainTimer = null;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (drainTimer) clearTimeout(drainTimer);
      resolve(value);
    };
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      if (settled) return;
      size += Buffer.byteLength(chunk, 'utf8');
      if (overflow || size > limitBytes) {
        // Excedeu o limite: descarta o resto do corpo SEM acumular e só responde 413 depois de
        // drenar a requisição. Responder (e fechar) com bytes ainda em trânsito faz o TCP do
        // Windows resetar a conexão (ECONNRESET) e o cliente nunca vê o 413.
        if (!overflow) {
          overflow = true;
          raw = '';
          drainTimer = setTimeout(() => finish({ tooLarge: true }), 10_000);
          drainTimer.unref?.();
        }
        return;
      }
      raw += chunk;
    });
    req.on('end', () => finish(overflow ? { tooLarge: true } : { body: raw }));
    req.on('error', () => finish(overflow ? { tooLarge: true } : { body: null }));
  });
}

// ---------------------------------------------------------------------------
// Bundler zero-configuração
// ---------------------------------------------------------------------------

/** @type {Promise<any> | null} */
let bundlerModulePromise = null;
/** @type {Promise<boolean> | null} */
let rebuildInFlight = null;
/** @type {string | null} */
let lastBundleError = null;

function loadBundler() {
  if (!bundlerModulePromise) {
    bundlerModulePromise = import(BUNDLER_SCRIPT_URL).catch((err) => {
      bundlerModulePromise = null;
      throw err;
    });
  }
  return bundlerModulePromise;
}

/** @type {{ mtimeMs: number, size: number, raw: Buffer, etag: string, br: Buffer | null, gzip: Buffer | null } | null} */
let canvasBundleCache = null;

function invalidateCanvasBundleCache() {
  canvasBundleCache = null;
}

function getCachedCanvasBundle() {
  let stat;
  try {
    stat = fs.statSync(CANVAS_BUNDLE_PATH);
  } catch {
    canvasBundleCache = null;
    return null;
  }
  if (!stat.isFile() || stat.size === 0) {
    canvasBundleCache = null;
    return null;
  }
  if (canvasBundleCache && canvasBundleCache.mtimeMs === stat.mtimeMs && canvasBundleCache.size === stat.size) {
    return canvasBundleCache;
  }
  let raw;
  try {
    raw = fs.readFileSync(CANVAS_BUNDLE_PATH);
  } catch {
    canvasBundleCache = null;
    return null;
  }
  if (raw.length === 0) {
    canvasBundleCache = null;
    return null;
  }
  const etag = `"${createHash('sha256').update(raw).digest('hex').slice(0, 32)}"`;
  canvasBundleCache = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    raw,
    etag,
    br: null,
    gzip: null,
  };
  return canvasBundleCache;
}

function ifNoneMatchMatches(headerValue, etag) {
  if (typeof headerValue !== 'string' || !headerValue.trim()) return false;
  const normalizedTarget = etag.replace(/^W\//, '');
  for (const rawPart of headerValue.split(',')) {
    const tag = rawPart.trim();
    if (tag === '*') return true;
    if (tag.replace(/^W\//, '') === normalizedTarget) return true;
  }
  return false;
}

function negotiateCanvasEncoding(acceptEncodingHeader) {
  if (typeof acceptEncodingHeader !== 'string' || !acceptEncodingHeader.trim()) {
    return null;
  }
  let brQ = 0;
  let gzipQ = 0;
  for (const rawPart of acceptEncodingHeader.split(',')) {
    const [encPart, ...params] = rawPart.trim().toLowerCase().split(';');
    const enc = encPart.trim();
    if (enc !== 'br' && enc !== 'gzip') continue;
    let q = 1;
    for (const param of params) {
      const [k, v] = param.trim().split('=');
      if (k === 'q' && v !== undefined) {
        const parsed = Number.parseFloat(v);
        q = Number.isFinite(parsed) ? parsed : 0;
      }
    }
    if (enc === 'br' && q > brQ) brQ = q;
    if (enc === 'gzip' && q > gzipQ) gzipQ = q;
  }
  if (brQ > 0 && brQ >= gzipQ) return 'br';
  if (gzipQ > 0) return 'gzip';
  return null;
}

/**
 * Grava o bundle de forma atômica (arquivo temporário + rename) para que leitores
 * concorrentes nunca vejam um arquivo pela metade.
 */
function writeBundleAtomically(code) {
  const tmpPath = `${CANVAS_BUNDLE_PATH}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmpPath, code, 'utf8');
    fs.renameSync(tmpPath, CANVAS_BUNDLE_PATH);
  } catch {
    // Windows pode recusar rename sobre arquivo aberto: grava direto
    try {
      fs.unlinkSync(tmpPath);
    } catch {}
    fs.writeFileSync(CANVAS_BUNDLE_PATH, code, 'utf8');
  }
  invalidateCanvasBundleCache();
}

/**
 * Garante que `scripts/ajeito-canvas.js` esteja atualizado em relação a `src-canvas/`.
 * Nunca lança: em qualquer falha (sem fontes, bundler ausente, erro de compilação) apenas
 * retorna false e o servidor segue servindo o arquivo existente / fallback.
 */
function ensureFreshBundle() {
  if (!fs.existsSync(CANVAS_SRC_DIR)) return Promise.resolve(false);
  if (rebuildInFlight) return rebuildInFlight;

  rebuildInFlight = (async () => {
    try {
      const bundler = await loadBundler();
      const bundleMissing = !fs.existsSync(CANVAS_BUNDLE_PATH);
      if (!bundleMissing && !bundler.needsRebuild(CANVAS_SRC_DIR, CANVAS_BUNDLE_PATH)) {
        return false;
      }
      const result = await bundler.bundle({ write: false, output: CANVAS_BUNDLE_PATH });
      writeBundleAtomically(result.code);
      lastBundleError = null;
      return true;
    } catch (err) {
      lastBundleError = err instanceof Error ? err.message : String(err);
      return false;
    } finally {
      rebuildInFlight = null;
    }
  })();

  return rebuildInFlight;
}

/** @type {{ close: () => void } | null} */
let canvasWatcher = null;

/** Modo watch (`AJEITO_WATCH=1`): recompila a cada alteração e avisa o navegador via SSE. */
async function startCanvasWatcher() {
  if (!fs.existsSync(CANVAS_SRC_DIR)) return;
  try {
    const bundler = await loadBundler();
    canvasWatcher = bundler.buildCanvasWatcher({
      srcDir: CANVAS_SRC_DIR,
      output: CANVAS_BUNDLE_PATH,
      onRebuild: (err, result) => {
        if (err) {
          lastBundleError = err instanceof Error ? err.message : String(err);
          broadcastSSE(
            'toast',
            { message: `Falha ao recompilar o canvas: ${lastBundleError}`, type: 'error', durationMs: 6000 },
            { target: 'browser' }
          );
          return;
        }
        lastBundleError = null;
        invalidateCanvasBundleCache();
        const ms = result && typeof result.durationMs === 'number' ? result.durationMs : 0;
        broadcastSSE('reload', { reason: 'canvas-rebuild', durationMs: ms }, { target: 'browser' });
        broadcastSSE(
          'toast',
          { message: `Canvas recompilado em ${ms}ms`, type: 'success', durationMs: 2500 },
          { target: 'browser' }
        );
      },
    });
    if (process.env.AJEITO_FOREGROUND === '1') {
      console.log('[Ajeito Server] Modo watch ativo: observando src-canvas/ ...');
    }
  } catch (err) {
    lastBundleError = err instanceof Error ? err.message : String(err);
  }
}

/** Encerramento gracioso: fecha watcher, streams SSE e o servidor HTTP. */
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  const stopped = codexApply.stop();
  try {
    if (canvasWatcher) canvasWatcher.close();
  } catch {}
  canvasWatcher = null;
  closeAllSSEClients();
  clearInterval(heartbeatTimer);
  try {
    server.close();
  } catch {}
  const exit = () => process.exit(exitCode);
  if (stopped) {
    const expiry = setTimeout(exit, 3000);
    void stopped.finally(() => {
      clearTimeout(expiry);
      exit();
    });
  } else setTimeout(exit, 50);
}

/**
 * Origem de loopback (http(s)://localhost, 127.x.x.x ou [::1], qualquer porta). O canvas é injetado
 * em apps localhost de qualquer porta, então todas as origens de loopback são confiáveis.
 */
function isLoopbackOrigin(origin) {
  if (typeof origin !== 'string') return false;
  try {
    const u = new URL(origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname;
    return h === 'localhost' || h === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(h);
  } catch {
    return false;
  }
}

function urlOrigin(value) {
  try { return new URL(value).origin; } catch { return null; }
}

function isJsonRequest(req) {
  return /^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '');
}

function isLocalCliRequest(req) {
  const address = req.socket.remoteAddress?.replace(/^::ffff:/, '');
  return req.headers.origin === undefined && req.headers['sec-fetch-site'] === undefined && isJsonRequest(req) &&
    (address === '::1' || /^127(?:\.\d{1,3}){3}$/.test(address || ''));
}

async function configureCodex(req, res) {
  if (!isLocalCliRequest(req)) {
    sendJsonSafe(res, 403, { ok: false, error: 'Configure o Codex pelo terminal local na raiz do app.' });
    return;
  }
  try {
    const { body, tooLarge } = await readRequestBody(req, 16 * 1024);
    if (tooLarge) {
      sendJsonSafe(res, 413, { ok: false, error: 'Configuração do Codex maior que 16 KB.' });
      return;
    }
    const { cwd, appUrl } = JSON.parse(body);
    const origin = urlOrigin(appUrl);
    if (!isLoopbackOrigin(origin) || path.relative(fs.realpathSync(process.cwd()), fs.realpathSync(cwd))) {
      sendJsonSafe(res, 409, { ok: false, error: 'O app precisa ser local e o servidor Ajeito deve rodar na mesma raiz.' });
      return;
    }
    if (codexApply.origin === origin) {
      sendJsonSafe(res, 200, { ok: true, origin });
      return;
    }
    const command = await findCodex(cwd);
    if (!command) {
      sendJsonSafe(res, 503, { ok: false, error: 'Instale o Codex CLI e autentique com codex login.' });
      return;
    }
    if (codexApply.busy || waitChannel.hasQueued) {
      sendJsonSafe(res, 409, { ok: false, error: 'Há um envio em andamento. Conclua o lote antes de ativar o Codex automático.' });
      return;
    }
    codexApply.configure({ ...command, origin });
    notifyAgentAvailability();
    sendJsonSafe(res, 200, { ok: true, origin });
  } catch {
    sendJsonSafe(res, 400, { ok: false, error: 'Informe a URL local do app e execute o comando a partir da raiz dele.' });
  }
}

/**
 * Requisições sem `Origin` (curl, agentes) passam; com `Origin` só as de loopback. Sem `Origin`,
 * `Sec-Fetch-Site: cross-site` também é recusado (cobre <img>/<script> de sites externos).
 */
function isRequestAllowed(req) {
  const origin = req.headers.origin;
  if (origin !== undefined) return isLoopbackOrigin(origin);
  return req.headers['sec-fetch-site'] !== 'cross-site';
}

/**
 * CORS: reflete apenas origens de loopback (nunca `*`), para que o canvas em qualquer porta de
 * localhost carregue o script e envie o POST /apply, mas sites externos não leiam nem escrevam.
 */
function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin !== undefined && isLoopbackOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Requested-With');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
}

/** Responde JSON sem nunca lançar (rede de proteção do handler). */
function sendJsonSafe(res, status, obj, extraHeaders = {}) {
  try {
    if (res.headersSent) {
      res.end();
      return;
    }
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
    res.end(JSON.stringify(obj));
  } catch {
    try {
      res.destroy();
    } catch {}
  }
}

function checkOptionalString(value, label, maxLen = APPLY_MAX_STRING_LENGTH) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return `${label} deve ser string.`;
  if (value.length > maxLen) return `${label} excede o limite de ${maxLen} caracteres.`;
  return null;
}

/**
 * Validação leve e retrocompatível dos campos presentes em `POST /apply`
 * (tipo dos caminhos e limite de tamanho de strings). Não exige o schema completo.
 */
function validateApplyPayload(payload) {
  for (const field of ['sessionId', 'url', 'userNotes', 'timestamp']) {
    const err = checkOptionalString(payload[field], `Campo "${field}"`);
    if (err) return err;
  }
  if (payload.modifications === undefined) return null;
  if (!Array.isArray(payload.modifications)) return 'Campo "modifications" deve ser um array.';

  for (let i = 0; i < payload.modifications.length; i++) {
    const mod = payload.modifications[i];
    if (!mod || typeof mod !== 'object' || Array.isArray(mod)) {
      return `modifications[${i}] deve ser um objeto.`;
    }
    for (const field of ['selectorPath', 'originalClasses', 'tagName']) {
      const err = checkOptionalString(mod[field], `modifications[${i}].${field}`);
      if (err) return err;
    }
    if (mod.textDiff !== undefined && mod.textDiff !== null) {
      if (typeof mod.textDiff !== 'object' || Array.isArray(mod.textDiff)) {
        return `modifications[${i}].textDiff deve ser um objeto.`;
      }
      for (const tf of ['original', 'current', 'originalHtml', 'currentHtml', 'suggestedReplacement']) {
        const err = checkOptionalString(mod.textDiff[tf], `modifications[${i}].textDiff.${tf}`);
        if (err) return err;
      }
    }
    if (mod.componentPropsDiff !== undefined) {
      const field = `modifications[${i}].componentPropsDiff`;
      if (!Array.isArray(mod.componentPropsDiff) || mod.componentPropsDiff.length > 32) {
        return `${field} deve ser um array com até 32 opções.`;
      }
      const names = new Set();
      for (const [index, change] of mod.componentPropsDiff.entries()) {
        const label = `${field}[${index}]`;
        if (!change || typeof change !== 'object' || typeof change.prop !== 'string' ||
            !/^[a-zA-Z][\w-]{0,63}$/.test(change.prop) || names.has(change.prop)) return `${label} tem uma prop inválida.`;
        names.add(change.prop);
        const { type, before, after, attribute, slot } = change;
        if (type === 'choice' || type === 'text') {
          for (const value of [before, after]) {
            if (type === 'choice' && value === null) continue;
            if (typeof value !== 'string' || value.length > APPLY_MAX_STRING_LENGTH) return `${label} tem um valor inválido.`;
          }
        } else if ((type !== 'boolean' && type !== 'visibility') || typeof before !== 'boolean' || typeof after !== 'boolean') {
          return `${label} tem um tipo ou valor inválido.`;
        }
        const isSlot = type === 'text' || type === 'visibility';
        if (isSlot ? typeof slot !== 'string' || !/^[a-zA-Z][\w-]{0,63}$/.test(slot) || attribute !== undefined
          : typeof attribute !== 'string' || !(/^data-(?!ajeito-)[a-z][a-z0-9-]{0,63}$/.test(attribute) || type === 'boolean' && attribute === 'disabled') || slot !== undefined) {
          return `${label} tem um slot ou atributo inválido.`;
        }
      }
    }
    if (mod.componentStack !== undefined) {
      if (!Array.isArray(mod.componentStack)) {
        return `modifications[${i}].componentStack deve ser um array.`;
      }
      for (let j = 0; j < mod.componentStack.length; j++) {
        const frame = mod.componentStack[j];
        if (!frame || typeof frame !== 'object' || Array.isArray(frame)) {
          return `modifications[${i}].componentStack[${j}] deve ser um objeto.`;
        }
        const fn = frame.fileName;
        if (fn !== undefined && fn !== null) {
          const err = checkOptionalString(fn, `modifications[${i}].componentStack[${j}].fileName`, APPLY_MAX_PATH_LENGTH);
          if (err) return err;
          if (fn.includes('\0')) return `modifications[${i}].componentStack[${j}].fileName contém byte nulo.`;
        }
      }
    }
  }
  return null;
}

/** Remove comentários `//` e `/* *\/` de código JS/TS preservando o conteúdo de strings. */
function stripJsComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      out += ' ';
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/**
 * Extrai cores literais de um tailwind.config. Cores soltas mantêm o formato achatado
 * (`brand: '#123'` -> `brand`); cores aninhadas preservam a família (`primary: { 500: '#111' }` ->
 * `primary-500`; `DEFAULT` -> `primary`), evitando colisão entre famílias com o mesmo tom.
 */
function extractTailwindColors(content) {
  const WRAPPERS = new Set(['content', 'plugins', 'extend', 'theme']);
  const tokenRe =
    /\{|\}|(?:(['"])([^'"\n]+)\1|([A-Za-z0-9_$-]+))\s*:\s*(?:(\{)|(['"])(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))\5)/g;
  const stack = []; // chave de cada `{` aberto (null para objetos sem chave)
  const colors = {};
  const text = stripJsComments(content);
  let m;
  while ((m = tokenRe.exec(text)) !== null) {
    if (m[0] === '}') {
      stack.pop();
      continue;
    }
    if (m[0] === '{') {
      stack.push(null);
      continue;
    }
    const key = m[2] !== undefined ? m[2] : m[3];
    if (m[4]) {
      stack.push(key);
      continue;
    }
    if (WRAPPERS.has(key)) continue;
    const colorsIdx = stack.lastIndexOf('colors');
    const family = colorsIdx === -1 ? [] : stack.slice(colorsIdx + 1).filter((k) => k !== null);
    const name = key === 'DEFAULT' && family.length > 0 ? family.join('-') : [...family, key].join('-');
    colors[name] = m[6];
  }
  return colors;
}

/**
 * Roda o leitor de tema num processo filho (timeout, saída limitada) e devolve as cores achatadas.
 * Nunca rejeita: qualquer falha (erro no config, TS não importável, timeout, saída inválida) vira
 * `{ status, colors: {} }`. Os `status` são rótulos fixos: nunca carregam caminhos nem mensagens.
 * Para .ts tenta o Node sem flag (>= 23.6) e depois com `--experimental-strip-types` (22.6 a 23.5).
 */
function runThemeReader(configFile, cwd) {
  const isTs = configFile.endsWith('.ts');
  if (isTs && !supportsNodeTypeStripping()) {
    if (!warnedUnsupportedNodeTs) {
      warnedUnsupportedNodeTs = true;
      const currentNode = String(process.env.AJEITO_NODE_VERSION_OVERRIDE || process.versions.node).replace(/^v/, '');
      console.warn(
        `[Ajeito Server] Aviso: ler tailwind.config.ts exige Node >= ${THEME_TS_MIN_NODE} (atual: v${currentNode}). Use Node >= ${THEME_TS_MIN_NODE} ou tailwind.config.{js,cjs,mjs}.`
      );
    }
    return Promise.resolve({
      status: 'unsupported-node',
      minNodeVersion: THEME_TS_MIN_NODE,
      colors: {},
    });
  }
  const flagSets = isTs ? [[], ['--experimental-strip-types']] : [[]];
  const attempt = (flags) =>
    new Promise((resolve) => {
      let child;
      try {
        child = execFile(
          process.execPath,
          ['--no-warnings', ...flags, THEME_READER_PATH, configFile],
          { cwd, timeout: THEME_READ_TIMEOUT_MS, killSignal: 'SIGKILL', maxBuffer: 2 * 1024 * 1024, windowsHide: true },
          (err, stdout) => {
            if (err) {
              resolve({ status: err.killed || err.signal ? 'timeout' : 'error', colors: {} });
              return;
            }
            const idx = String(stdout).lastIndexOf(THEME_READER_MARKER);
            if (idx === -1) {
              resolve({ status: 'error', colors: {} });
              return;
            }
            try {
              const parsed = JSON.parse(String(stdout).slice(idx + THEME_READER_MARKER.length).split(String.fromCharCode(10))[0]);
              const colors = {};
              let count = 0;
              for (const [name, value] of Object.entries((parsed && parsed.colors) || {})) {
                if (typeof value !== 'string' || name === '__proto__' || ++count > THEME_MAX_COLORS) continue;
                colors[name] = value;
              }
              resolve({ status: 'ok', colors });
            } catch {
              resolve({ status: 'error', colors: {} });
            }
          }
        );
        child.stdin && child.stdin.end();
      } catch {
        resolve({ status: 'error', colors: {} });
      }
    });
  return (async () => {
    let last = { status: 'error', colors: {} };
    for (const flags of flagSets) {
      last = await attempt(flags);
      if (last.status === 'ok' || last.status === 'timeout') break;
    }
    if (isTs && last.status !== 'ok' && last.status !== 'timeout') last = { status: 'unsupported', colors: {} };
    return last;
  })();
}

const themeCache = new Map(); // arquivo -> { sig, result }
const themeInflight = new Map(); // arquivo -> Promise

/**
 * Cores do tailwind.config do projeto-alvo (diretório de trabalho do servidor, o mesmo de
 * `/tailwind-config`). Resposta sem caminhos absolutos: só o nome base do arquivo. Cacheia por
 * mtime/tamanho e junta chamadas simultâneas.
 */
async function readTailwindTheme() {
  const cwd = process.cwd();
  let configName = null;
  for (const candidate of THEME_CONFIG_CANDIDATES) {
    try {
      if (fs.statSync(path.join(cwd, candidate)).isFile()) {
        configName = candidate;
        break;
      }
    } catch {}
  }
  if (!configName) return { ok: true, source: null, status: 'no-config', colors: {} };

  const full = path.join(cwd, configName);
  let sig = '';
  try {
    const st = fs.statSync(full);
    sig = `${st.mtimeMs}:${st.size}`;
  } catch {
    return { ok: true, source: configName, status: 'error', colors: {} };
  }
  const cached = themeCache.get(full);
  if (cached && cached.sig === sig) return cached.result;
  let pending = themeInflight.get(full);
  if (!pending) {
    pending = runThemeReader(full, cwd)
      .then((read) => {
        const result = {
          ok: true,
          source: configName,
          status: read.status,
          ...(read.minNodeVersion ? { minNodeVersion: read.minNodeVersion } : {}),
          colors: read.colors,
        };
        // Falhas transitórias (timeout) não ficam em cache
        if (read.status !== 'timeout') themeCache.set(full, { sig, result });
        return result;
      })
      .catch(() => ({ ok: true, source: configName, status: 'error', colors: {} }))
      .finally(() => themeInflight.delete(full));
    themeInflight.set(full, pending);
  }
  return pending;
}

/**
 * Fallback visual caso `ajeito-canvas.js` ainda não tenha sido compilado (Demandas 2-4),
 * garantindo que o servidor nunca retorne erro 500 durante os testes da Demanda 1.
 */
function getFallbackBootstrapScript() {
  return `
(function() {
  if (window.__AJEITO_BOOTSTRAPPED__) return;
  window.__AJEITO_BOOTSTRAPPED__ = true;
  console.log("%c✨ Ajeito Server conectado em http://localhost:${PORT}", "background:#0f172a;color:#38bdf8;padding:4px 8px;border-radius:4px;font-weight:bold;");
})();
`.trim();
}

function handleRequest(req, res) {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    if (req.headers.origin !== undefined && !isLoopbackOrigin(req.headers.origin)) {
      sendJsonSafe(res, 403, { ok: false, error: 'Origem não permitida.' });
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  // Alvo malformado (ex.: `//`, `//host/path`, `*`): `new URL` lançaria e derrubaria o daemon
  const rawUrl = req.url || '/';
  if (rawUrl[0] !== '/' || rawUrl[1] === '/') {
    sendJsonSafe(res, 400, { ok: false, error: 'Alvo de requisição inválido.' });
    return;
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl, 'http://localhost');
  } catch {
    sendJsonSafe(res, 400, { ok: false, error: 'URL inválida.' });
    return;
  }
  const pathname = parsedUrl.pathname;

  // Origem externa (CSRF): só healthcheck e o bundle público são liberados
  const isPublicRoute = req.method === 'GET' && (pathname === '/health' || pathname === '/ajeito-canvas.js');
  if (!isPublicRoute && !isRequestAllowed(req)) {
    sendJsonSafe(res, 403, { ok: false, error: 'Origem não permitida: o Ajeito Server só aceita localhost.' });
    return;
  }

  // 1. Healthcheck do daemon
  if (req.method === 'GET' && pathname === '/health') {
    const sseStats = getSSEStats();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'ajeito-server',
        port: PORT,
        pid: process.pid,
        waitingListeners: waitChannel.size,
        codexAutomatic: Boolean(codexApply.origin),
        queuedPayload: waitChannel.hasQueued,
        hasCanvasBundle: fs.existsSync(CANVAS_BUNDLE_PATH),
        sseClients: sseStats.total,
        sseByRole: sseStats.byRole,
        watchMode: Boolean(canvasWatcher),
        lastBundleError,
      })
    );
    return;
  }

  if (req.method === 'POST' && pathname === '/codex') {
    void configureCodex(req, res);
    return;
  }

  // 1.1 Paleta oficial do Tailwind CSS e leitura do tailwind.config
  if (req.method === 'GET' && (pathname === '/tailwind-config' || pathname === '/tokens')) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });

    const configCandidates = [
      'tailwind.config.js',
      'tailwind.config.cjs',
      'tailwind.config.mjs',
      'tailwind.config.ts',
    ];
    let detectedConfig = null;
    const customColors = {};

    for (const candidate of configCandidates) {
      const fullPath = path.join(process.cwd(), candidate);
      if (fs.existsSync(fullPath)) {
        detectedConfig = candidate;
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          Object.assign(customColors, extractTailwindColors(content));
        } catch {}
        break;
      }
    }

    res.end(
      JSON.stringify({
        ok: true,
        source: detectedConfig || 'official-default',
        configFile: detectedConfig,
        customColors,
        totalOfficialFamilies: Object.keys(TAILWIND_PALETTE).length,
        colors: {
          ...TAILWIND_PALETTE,
          ...(Object.keys(customColors).length > 0 ? { custom: customColors } : {}),
        },
      })
    );
    return;
  }

  // 1.2 Cores do tailwind.config (Tailwind v3) para o canvas resolver tokens como `bg-brand-500`.
  // Mesma proteção das demais rotas (só origem loopback). Sem config / TS não importável / erro / timeout:
  // `{ colors: {} }`; nunca derruba o servidor e nunca devolve caminhos absolutos.
  if (req.method === 'GET' && pathname === '/tailwind-theme') {
    readTailwindTheme()
      .catch(() => ({ ok: true, source: null, status: 'error', colors: {} }))
      .then((result) => sendJsonSafe(res, 200, result));
    return;
  }

  // 2. Servir o script injetável do Canvas Visual (recompila antes se as fontes mudaram)
  if (req.method === 'GET' && pathname === '/ajeito-canvas.js') {
    ensureFreshBundle()
      .catch(() => false)
      .then(() => {
        const cached = getCachedCanvasBundle();
        if (!cached) {
          res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
          res.end(getFallbackBootstrapScript());
          return;
        }

        const existingVary = String(res.getHeader('Vary') || '');
        const varyHeader = existingVary
          ? existingVary
              .split(',')
              .map((v) => v.trim())
              .includes('Accept-Encoding')
            ? existingVary
            : `${existingVary}, Accept-Encoding`
          : 'Accept-Encoding';

        if (ifNoneMatchMatches(req.headers['if-none-match'], cached.etag)) {
          res.writeHead(304, {
            'Cache-Control': 'no-cache',
            ETag: cached.etag,
            Vary: varyHeader,
          });
          res.end();
          return;
        }

        const encoding = negotiateCanvasEncoding(req.headers['accept-encoding']);
        let payload = cached.raw;
        const headers = {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
          ETag: cached.etag,
          Vary: varyHeader,
        };

        if (encoding === 'br') {
          if (!cached.br) {
            cached.br = brotliCompressSync(cached.raw, {
              params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 6 },
            });
          }
          payload = cached.br;
          headers['Content-Encoding'] = 'br';
        } else if (encoding === 'gzip') {
          if (!cached.gzip) cached.gzip = gzipSync(cached.raw);
          payload = cached.gzip;
          headers['Content-Encoding'] = 'gzip';
        }

        headers['Content-Length'] = String(payload.length);
        res.writeHead(200, headers);
        res.end(payload);
      })
      .catch((err) => sendJsonSafe(res, 500, { ok: false, error: String(err && err.message ? err.message : err) }));
    return;
  }

  // 2.1 Canal SSE: stream de eventos para navegador / CLI / agente
  if (req.method === 'GET' && pathname === '/apply-status') {
    const id = parsedUrl.searchParams.get('attemptId');
    const status = applyAttempts.get(id) ?? null;
    const queued = waitChannel.queuedPayload;
    sendJsonSafe(res, 200, {
      status,
      queue: queued ? { attemptId: queued.attemptId || legacyQueueId, expiresAt: waitChannel.expiresAt } : null,
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/events') {
    const requestedRole = parsedUrl.searchParams.get('role') || 'browser';
    const role = SSE_ROLES.has(requestedRole) ? requestedRole : 'browser';
    const clientId = randomUUID();

    // setCorsHeaders definiu `no-store`; SSE precisa de `no-cache` sem transformação
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    if (typeof res.flushHeaders === 'function') res.flushHeaders();
    if (req.socket) {
      req.socket.setKeepAlive(true);
      req.socket.setNoDelay(true);
      req.socket.setTimeout(0);
    }

    sseClients.set(clientId, { res, role, origin: req.headers.origin, connectedAt: Date.now() });
    // `retry:` orienta o EventSource a reconectar em 2s caso a conexão caia
    res.write('retry: 2000\n\n');
    res.write(formatSSE('handshake', { clientId, role, serverTime: Date.now() }));
    if (role === 'browser') {
      res.write(formatSSE('agent-listening', agentAvailability(req.headers.origin)));
    }

    const cleanup = () => {
      sseClients.delete(clientId);
    };
    req.on('close', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
    return;
  }

  // 2.2 Canal SSE: envio upstream + broadcast para os demais clientes
  if (req.method === 'POST' && pathname === '/events') {
    readRequestBody(req, EVENTS_BODY_LIMIT).then(({ body, tooLarge }) => {
      const sendJson = (status, obj) => {
        if (res.headersSent) return;
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(obj));
      };

      if (tooLarge) {
        sendJson(413, { ok: false, error: 'Payload maior que 1MB enviado para /events' });
        req.resume();
        return;
      }

      let message;
      try {
        message = JSON.parse(body || '');
      } catch (err) {
        sendJson(400, {
          ok: false,
          error: 'JSON inválido enviado para /events',
          details: err instanceof Error ? err.message : String(err),
        });
        return;
      }

      if (!message || typeof message !== 'object' || typeof message.event !== 'string' || !message.event.trim()) {
        sendJson(400, { ok: false, error: 'Campo "event" (string) é obrigatório em /events' });
        return;
      }

      const target = typeof message.target === 'string' ? message.target : 'all';
      if (!SSE_TARGETS.has(target)) {
        sendJson(400, { ok: false, error: `Target inválido: ${target}. Use all|browser|cli|agent` });
        return;
      }

      const eventName = message.event.trim();
      const d = message.data;
      if (eventName === 'apply-status' && applyAttempts.get(d?.attemptId)?.automatic) {
        sendJson(403, { ok: false, error: 'O servidor acompanha o status deste envio automático.' });
        return;
      }
      const delivered = eventName === 'apply-status' && d?.attemptId && (target === 'all' || target === 'browser')
        ? emitApplyStatus(d.phase, d.message, d.sessionId, d.attemptId)
        : broadcastSSE(eventName, d === undefined ? null : d, {
        target,
        excludeClientId: typeof message.clientId === 'string' ? message.clientId : null,
      });

      // Compatibilidade: agentes que só usam `emit agent-status` também alimentam o overlay do canvas.
      // `relay: false` (enviado pelo comando `status`, que já emite `apply-status`) evita duplicar.
      if (eventName === 'agent-status' && (target === 'browser' || target === 'all')) {
        const d = message.data;
        const relay = !(d && typeof d === 'object' && d.relay === false);
        if (relay) {
          const text = d && typeof d === 'object' && typeof d.message === 'string' ? d.message : typeof d === 'string' ? d : undefined;
          const sid = d && typeof d === 'object' && typeof d.sessionId === 'string' ? d.sessionId : undefined;
          emitApplyStatus('working', text, sid);
        }
      }

      sendJson(200, { ok: true, delivered, event: eventName, target });
    }).catch((err) => sendJsonSafe(res, 500, { ok: false, error: String(err && err.message ? err.message : err) }));
    return;
  }

  // 3. Receber o Payload JSON quando o usuário clica em "Ajeitar Código" no navegador
  if (req.method === 'POST' && pathname === '/apply') {
    readRequestBody(req, APPLY_BODY_LIMIT)
      .then(({ body, tooLarge }) => {
        if (tooLarge) {
          // O excedente continua sendo drenado (readRequestBody o ignora); a conexão fecha ao final
          sendJsonSafe(res, 413, { ok: false, error: 'Payload maior que 10MB enviado para /apply' }, { Connection: 'close' });
          return;
        }
        if (body === null) return; // conexão interrompida pelo cliente

        let payload;
        try {
          payload = JSON.parse(body);
        } catch (err) {
          sendJsonSafe(res, 400, {
            ok: false,
            error: 'JSON inválido enviado para /apply',
            details: err instanceof Error ? err.message : String(err),
          });
          return;
        }

        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
          sendJsonSafe(res, 400, { ok: false, error: 'Payload de /apply deve ser um objeto JSON.' });
          return;
        }

        const validationError = validateApplyPayload(payload);
        if (validationError) {
          sendJsonSafe(res, 400, { ok: false, error: validationError });
          return;
        }
        const attemptId = payload.attemptId;
        if (attemptId !== undefined && (typeof attemptId !== 'string' || !/^[\w-]{16,100}$/.test(attemptId))) {
          sendJsonSafe(res, 400, { ok: false, error: 'Identificador de tentativa inválido.' });
          return;
        }
        const origin = req.headers.origin;
        if (origin && codexApply.origin && origin !== codexApply.origin) {
          sendJsonSafe(res, 403, { ok: false, error: 'O Codex automático está vinculado a outro app.' });
          return;
        }
        const automatic = Boolean(attemptId && payload.modifications?.length && origin && origin === codexApply.origin);
        if (automatic && (!isJsonRequest(req) || urlOrigin(payload.url) !== origin)) {
          sendJsonSafe(res, 400, { ok: false, error: 'A URL do lote deve corresponder ao app vinculado ao Codex.' });
          return;
        }
        const previous = attemptId && applyAttempts.get(attemptId);
        if (previous) {
          sendJsonSafe(res, 200, { ok: true, status: previous });
          return;
        }
        const queued = waitChannel.queuedPayload;
        const queuedId = queued ? queued.attemptId || legacyQueueId : null;
        if (attemptId && queuedId && parsedUrl.searchParams.get('replace') !== queuedId) {
          sendJsonSafe(res, 409, { ok: false, queue: { attemptId: queuedId, expiresAt: waitChannel.expiresAt } });
          return;
        }
        if (queued?.attemptId) {
          emitApplyStatus('failed', 'Pedido substituído na fila por outro envio.', queued.sessionId, queued.attemptId);
        }
        if (attemptId) {
          if (applyAttempts.size >= 1024) applyAttempts.delete(applyAttempts.keys().next().value);
          applyAttempts.set(attemptId, { sessionId: payload.sessionId || null, automatic });
        }

        // Salva backup em disco para inspeção ou fallback da CLI
        try {
          fs.writeFileSync(LAST_PAYLOAD_FILE, JSON.stringify(payload, null, 2), 'utf8');
        } catch {
          // Ignora falha de permissão de escrita em diretórios read-only
        }

        // Se houver agentes aguardando em /wait, entrega imediatamente para todos
        // Sem ouvintes vivos, o canal enfileira (o agente pode estar entre duas chamadas de `wait`)
        automaticQueuedId = automatic ? attemptId : null;
        const deferred = automatic || codexApply.busy;
        if (deferred) waitChannel.enqueue(payload);
        const deliveredToListeners = deferred ? 0 : waitChannel.deliver(payload);

        // Notifica o canal SSE: resumo para CLI/agente e confirmação para o navegador
        const summary = {
          ...(attemptId ? { attemptId } : {}),
          sessionId: payload.sessionId ? payload.sessionId : null,
          modificationsCount: Array.isArray(payload.modifications) ? payload.modifications.length : 0,
          receivedAt: Date.now(),
        };
        broadcastSSE('apply', summary, { target: 'cli' });
        broadcastSSE('apply', summary, { target: 'agent' });
        broadcastSSE('apply-ack', { ...summary, ok: true }, { target: 'browser' });
        lastApplySessionId = summary.sessionId;
        if (deliveredToListeners > 0) emitApplyStatus('delivered', describeDelivery(payload), summary.sessionId, attemptId);
        else emitApplyStatus('queued', automatic ? 'Aguardando o Codex local.' : 'Nenhum agente em escuta',
          summary.sessionId, attemptId, waitChannel.expiresAt);
        if (automatic) dispatchQueuedApply();

        sendJsonSafe(res, 200, { ok: true, deliveredToListeners, savedToFile: LAST_PAYLOAD_FILE, status: attemptId ? applyAttempts.get(attemptId) : undefined });
      })
      .catch((err) => sendJsonSafe(res, 500, { ok: false, error: String(err && err.message ? err.message : err) }));
    return;
  }

  // 4. Long-Polling para o Agente (Claude Code / Cursor) aguardar o clique no navegador
  if (req.method === 'GET' && pathname === '/wait') {
    // Payload enfileirado (TTL padrão 15 min) é entregue na hora; senão aguarda. `?timeout=<s>` e
    // `?heartbeat=<s>` são opcionais (ver server/wait-channel.mjs).
    waitChannel.handle(req, res, { ...parseWaitParams(parsedUrl.searchParams), consumeQueued: !codexApply.busy });
    return;
  }

  // 5. Endpoint para encerrar o servidor graciosamente via CLI (`clean` / `stop`)
  if (req.method === 'POST' && pathname === '/shutdown') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, message: 'Ajeito server encerrando.' }));
    setTimeout(() => {
      shutdown(0);
    }, 100);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Rota não encontrada no Ajeito Server.' }));
}

const server = http.createServer((req, res) => {
  try {
    handleRequest(req, res);
  } catch (err) {
    // Exceção síncrona em qualquer rota nunca pode derrubar o daemon
    sendJsonSafe(res, 500, {
      ok: false,
      error: 'Erro interno no Ajeito Server.',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    // Porta já em uso por outra instância do Ajeito Server — saída limpa
    process.exit(0);
  }
  console.error('[Ajeito Server Error]:', err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  if (process.env.AJEITO_FOREGROUND === '1') {
    console.log(`[Ajeito Server] Rodando em http://localhost:${PORT} (PID: ${process.pid})`);
  }
  if (process.env.AJEITO_WATCH === '1') {
    startCanvasWatcher();
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
