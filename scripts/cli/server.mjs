/**
 * Ajeito CLI — ciclo de vida do servidor local (`start`, `wait`) e health-check.
 */

import http from 'node:http';
import { spawn } from 'node:child_process';
import { PORT, PKG_VERSION, SERVER_SCRIPT } from './config.mjs';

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
  const existing = await checkServerHealth();
  if (existing) {
    console.log(`✅ Ajeito Server já está ativo em http://localhost:${PORT} (PID: ${existing.pid})`);
    if (watch && !existing.watchMode) {
      console.log('   ℹ️ O servidor ativo não está em modo watch. Rode `npx ajeito clean` e depois `npx ajeito start --watch`.');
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
      console.log(`🚀 Ajeito Server v${PKG_VERSION} iniciado em http://localhost:${PORT} (PID: ${health.pid})`);
      if (watch) {
        console.log('👀 Modo watch ativo: alterações em src-canvas/ recompilam o canvas e recarregam o navegador.');
      }
      return;
    }
  }

  console.error(`⚠️ Não foi possível confirmar o início do Ajeito Server na porta ${PORT}.`);
  process.exit(1);
}

export async function waitForBrowserApply() {
  const health = await checkServerHealth();
  if (!health) {
    await startServer();
  }

  const req = http.get(`http://127.0.0.1:${PORT}/wait`, (res) => {
    let rawData = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => (rawData += chunk));
    res.on('end', () => {
      // Imprime exclusivamente o JSON puro no stdout para o Agente consumir
      process.stdout.write(rawData.trim() + '\n');
      process.exit(0);
    });
  });

  req.on('error', (err) => {
    console.error(`[Ajeito Wait Error]: ${err.message}`);
    process.exit(1);
  });
}
