/**
 * Ajeito CLI — `status ["<mensagem>"] [--done | --fail] [--json]`: progresso do "Ajeitar Código"
 * para o overlay do canvas (evento SSE `apply-status`, target browser).
 *
 *  - `status "<msg>"`         -> phase `working` (+ o legado `agent-status {message}` para canvases antigos);
 *  - `status --done ["<msg>"]` -> phase `done` (ex.: nada precisou ser editado);
 *  - `status --fail "<msg>"`   -> phase `failed`.
 *
 * Nunca derruba o agente: NÃO sobe o servidor; servidor off = exit 0 com aviso curto no stderr.
 * Saída normal: 1 linha no stdout. `--json`: 1 linha JSON
 *   { ok, sent, phase, message, sessionId, delivered, reason? }.
 */

import fs from 'node:fs';
import { LAST_PAYLOAD_FILE } from './config.mjs';
import { postEvent } from './emit.mjs';
import { parseFlagValue } from './args.mjs';

export const STATUS_DEFAULT_MESSAGES = {
  working: 'Aplicando ajustes…',
  done: 'Ajustes concluídos',
  failed: 'Não foi possível aplicar os ajustes',
};

export function parseStatusArgs(args = []) {
  const done = args.includes('--done');
  const fail = args.includes('--fail') || args.includes('--failed');
  const phase = fail ? 'failed' : done ? 'done' : 'working';
  const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--attempt');
  const message = positional.join(' ').trim() || STATUS_DEFAULT_MESSAGES[phase];
  return { phase, message, json: args.includes('--json') };
}

/** sessionId do último payload recebido (`.ajeito-last-payload.json` no CWD), se houver. */
export function readApplyIdentity(args) {
  const attemptId = parseFlagValue(args, '--attempt') || process.env.AJEITO_ATTEMPT_ID;
  if (attemptId) return { attemptId };
  try {
    const payload = JSON.parse(fs.readFileSync(LAST_PAYLOAD_FILE, 'utf8'));
    return { sessionId: typeof payload?.sessionId === 'string' ? payload.sessionId : null };
  } catch {
    return { sessionId: null };
  }
}

export async function handleStatus(rawArgs = []) {
  const { phase, message, json } = parseStatusArgs(rawArgs);
  const identity = readApplyIdentity(rawArgs);
  const result = { ok: false, sent: false, phase, message, ...identity, delivered: 0 };

  const res = await postEvent('apply-status', { phase, message, ...identity, at: Date.now() }, 'browser');
  if (res && !res.error && res.json && res.json.ok) {
    result.ok = true;
    result.sent = true;
    result.delivered = Number(res.json.delivered) || 0;
    if (result.delivered === 0) result.reason = 'no-browser-connected';
    // Legado: canvases que só conhecem `agent-status`. `relay:false` evita o servidor duplicar o apply-status.
    if (phase === 'working') await postEvent('agent-status', { message, relay: false }, 'browser');
  } else {
    result.reason = res && res.error ? 'server-off' : 'emit-failed';
  }

  if (json) {
    console.log(JSON.stringify(result));
  } else if (result.sent) {
    console.log(`📡 Ajeito status ${phase}: "${message}" (${result.delivered} navegador(es))`);
  } else {
    console.error(`⚠️ Ajeito status não enviado (${result.reason}); seguindo.`);
  }
  // Nunca falha o agente
  process.exitCode = 0;
}
