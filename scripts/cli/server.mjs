/**
 * Ajeito CLI — ciclo de vida do servidor local (`start`, `wait`) e health-check.
 */

import http from 'node:http';
import { spawn } from 'node:child_process';
import { PORT, PKG_VERSION, SERVER_SCRIPT } from './config.mjs';
import { parseFlagValue } from './args.mjs';

export function checkServerHealth() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${PORT}/health`, { timeout: 1200 }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed && parsed.status === 'ok' ? parsed : null);
        } catch {
          resolve(null);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

export async function startServer(options = {}) {
  const watch = Boolean(options.watch);
  // quiet: sem mensagens de sucesso (comandos que precisam de stdout limpo, como `wait` e `verify --json`)
  const say = options.quiet ? () => {} : console.log;
  const existing = await checkServerHealth();
  if (existing) {
    say(`✅ Ajeito Server já está ativo em http://localhost:${PORT} (PID: ${existing.pid})`);
    if (watch && !existing.watchMode) {
      say('   ℹ️ O servidor ativo não está em modo watch. Rode `npx ajeito clean` e depois `npx ajeito start --watch`.');
    }
    return;
  }

  const childEnv = { ...process.env, AJEITO_PORT: String(PORT) };
  if (watch) childEnv.AJEITO_WATCH = '1';

  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    detached: true,
    stdio: 'ignore',
    env: childEnv,
  });
  child.unref();

  // Aguarda até 3 segundos para confirmar que o servidor subiu
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const health = await checkServerHealth();
    if (health) {
      say(`🚀 Ajeito Server v${PKG_VERSION} iniciado em http://localhost:${PORT} (PID: ${health.pid})`);
      if (watch) {
        say('👀 Modo watch ativo: alterações em src-canvas/ recompilam o canvas e recarregam o navegador.');
      }
      return;
    }
  }

  console.error(`⚠️ Não foi possível confirmar o início do Ajeito Server na porta ${PORT}.`);
  process.exit(1);
}

/** Códigos de saída do `ajeito wait` (contrato documentado em SKILL/help). */
export const WAIT_EXIT = { OK: 0, ERROR: 1, TIMEOUT: 3 };
export const DEFAULT_WAIT_TIMEOUT_SEC = 540;
const WAIT_HEARTBEAT_SEC = 30;

/**
 * Resolve o timeout (segundos) de `wait`: `--timeout <s>` > env AJEITO_WAIT_TIMEOUT > 540. `0` = sem timeout.
 * Retorna `{ error }` se o valor for inválido.
 */
export function resolveWaitTimeout(args = [], env = process.env) {
  const raw = parseFlagValue(args, '--timeout', '-T') ?? env.AJEITO_WAIT_TIMEOUT ?? null;
  if (raw === null || raw === '') return { seconds: DEFAULT_WAIT_TIMEOUT_SEC };
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return { error: `Timeout inválido: "${raw}". Use segundos (>= 0; 0 = sem timeout).` };
  return { seconds: Math.floor(n) };
}

/**
 * `ajeito wait [--timeout <s>]`: stdout recebe SOMENTE uma linha JSON.
 *  - exit 0: payload do navegador;
 *  - exit 3: `{"status":"timeout","retry":true,...}` (rode `wait` de novo; payload enfileirado não se perde);
 *  - exit 1: erro (mensagem no stderr).
 */
export async function waitForBrowserApply(args = []) {
  const timeout = resolveWaitTimeout(args);
  if (timeout.error) {
    console.error(`[Ajeito Wait Error]: ${timeout.error}`);
    process.exit(WAIT_EXIT.ERROR);
  }
  const seconds = timeout.seconds;

  const health = await checkServerHealth();
  if (!health) {
    // quiet: nada além do JSON final pode ir para o stdout
    await startServer({ quiet: true });
  }

  const qs = new URLSearchParams({ heartbeat: String(WAIT_HEARTBEAT_SEC) });
  if (seconds > 0) qs.set('timeout', String(seconds));

  const finish = (code, text) => {
    process.stdout.write(text.trim() + '\n', () => process.exit(code));
  };
  const timeoutLine = () =>
    JSON.stringify({
      status: 'timeout',
      retry: true,
      waitedSeconds: seconds,
      message: 'Nenhum "Ajeitar Código" recebido antes do timeout. Rode `ajeito wait` novamente.',
    });

  const req = http.get(`http://127.0.0.1:${PORT}/wait?${qs}`, (res) => {
    let rawData = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => (rawData += chunk)); // heartbeats são só "\n"; trim() os descarta
    res.on('end', () => {
      const text = rawData.trim();
      if (!text) {
        console.error('[Ajeito Wait Error]: o servidor encerrou a conexão sem enviar payload.');
        process.exit(WAIT_EXIT.ERROR);
      }
      let isTimeout = false;
      try {
        const parsed = JSON.parse(text);
        isTimeout = parsed && parsed.status === 'timeout' && parsed.retry === true;
      } catch {}
      // Imprime exclusivamente o JSON puro no stdout para o Agente consumir
      finish(isTimeout ? WAIT_EXIT.TIMEOUT : WAIT_EXIT.OK, text);
    });
    res.on('aborted', () => {
      console.error('[Ajeito Wait Error]: conexão com o servidor interrompida (clean/stop?).');
      process.exit(WAIT_EXIT.ERROR);
    });
  });

  req.on('error', (err) => {
    console.error(`[Ajeito Wait Error]: ${err.message}`);
    process.exit(WAIT_EXIT.ERROR);
  });

  // Rede de segurança local (o servidor também expira); cobre servidor travado/sem resposta
  if (seconds > 0) {
    setTimeout(() => {
      req.destroy();
      finish(WAIT_EXIT.TIMEOUT, timeoutLine());
    }, (seconds + 5) * 1000).unref?.();
  }
}
