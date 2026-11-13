/**
 * Ajeito CLI — `emit <evento> [--data '<json>'] [--target browser|cli|agent|all]`:
 * publica um evento no canal SSE do servidor (sobe o servidor se necessário).
 */

import http from 'node:http';
import { PORT } from './config.mjs';
import { parseFlagValue } from './args.mjs';
import { checkServerHealth, startServer } from './server.mjs';

/**
 * POST /events sem efeitos colaterais no processo (não sobe servidor, não dá exit).
 * Resolve `{ status, json }` ou `{ error }` (servidor off, timeout...).
 */
export function postEvent(eventName, data = null, target = 'all') {
  const body = JSON.stringify({ event: eventName, data, target, senderRole: 'cli', timestamp: Date.now() });
  return new Promise((resolve) => {
    const req = http.request(
      `http://127.0.0.1:${PORT}/events`,
      {
        method: 'POST',
        timeout: 3000,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, json: null, raw });
          }
        });
      }
    );
    req.on('error', (err) => resolve({ error: err.message }));
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end(body);
  });
}

export async function handleEmit(args = []) {
  const valueFlags = new Set(['--data', '-d', '--target', '-t']);
  const eventName = args.find((a, idx) => !a.startsWith('-') && !(idx > 0 && valueFlags.has(args[idx - 1])));

  if (!eventName) {
    console.error("⚠️ Uso: npx ajeito emit <evento> [--data '<json>'] [--target browser|cli|agent|all]");
    console.error('   Ex.: npx ajeito emit agent-status --data \'{"message":"Aplicando..."}\'');
    process.exit(1);
  }

  const rawData = parseFlagValue(args, '--data', '-d');
  const target = parseFlagValue(args, '--target', '-t') || 'all';

  if (!['all', 'browser', 'cli', 'agent'].includes(target)) {
    console.error(`⚠️ Target inválido: ${target}. Use browser, cli, agent ou all.`);
    process.exit(1);
  }

  let data = null;
  if (rawData !== null) {
    try {
      data = JSON.parse(rawData);
    } catch (err) {
      console.error(`❌ [Ajeito Emit] --data não é um JSON válido: ${err.message}`);
      process.exit(1);
    }
  }

  const health = await checkServerHealth();
  if (!health) {
    await startServer();
  }

  const result = await postEvent(eventName, data, target);

  if (result.error || result.status !== 200 || !result.json || !result.json.ok) {
    const reason = result.error || (result.json && result.json.error) || result.raw || `HTTP ${result.status}`;
    console.error(`❌ [Ajeito Emit] Falha ao emitir "${eventName}": ${reason}`);
    process.exit(1);
  }

  console.log(`📡 Evento "${eventName}" emitido (target: ${target}) para ${result.json.delivered} cliente(s).`);
}
