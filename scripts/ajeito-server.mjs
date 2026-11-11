#!/usr/bin/env node
/**
 * Ajeito — Micro-Servidor HTTP Zero-Dependências (Porta 4747)
 * Responsável por:
 * 1. Servir o bundle visual `/ajeito-canvas.js` para a página em localhost.
 * 2. Receber o payload JSON via `POST /apply` quando o usuário clica em "Ajeitar Código".
 * 3. Entregar o payload em tempo real via long-polling `GET /wait` para o terminal do Agente (Claude Code / Cursor).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.AJEITO_PORT || 4747);
const HOST = '127.0.0.1';

const CANVAS_BUNDLE_PATH = path.join(__dirname, 'ajeito-canvas.js');
const LAST_PAYLOAD_FILE = path.join(process.cwd(), '.ajeito-last-payload.json');

/** @type {Set<http.ServerResponse>} */
const waitingClients = new Set();

/** @type {object | null} */
let queuedPayload = null;
let queuedPayloadTimestamp = 0;

/**
 * Aplica cabeçalhos CORS amplos para permitir que qualquer localhost (3000, 5173, 8080, etc.)
 * carregue o script e envie o POST /apply sem bloqueio de Private Network Access ou CORS.
 */
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Requested-With');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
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

const server = http.createServer((req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = parsedUrl.pathname;

  // 1. Healthcheck do daemon
  if (req.method === 'GET' && pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'ajeito-server',
        port: PORT,
        pid: process.pid,
        waitingListeners: waitingClients.size,
        hasCanvasBundle: fs.existsSync(CANVAS_BUNDLE_PATH),
      })
    );
    return;
  }

  // 2. Servir o script injetável do Canvas Visual
  if (req.method === 'GET' && pathname === '/ajeito-canvas.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    if (fs.existsSync(CANVAS_BUNDLE_PATH)) {
      const stream = fs.createReadStream(CANVAS_BUNDLE_PATH);
      stream.on('error', () => {
        res.end(getFallbackBootstrapScript());
      });
      stream.pipe(res);
    } else {
      res.end(getFallbackBootstrapScript());
    }
    return;
  }

  // 3. Receber o Payload JSON quando o usuário clica em "Ajeitar Código" no navegador
  if (req.method === 'POST' && pathname === '/apply') {
    let rawBody = '';
    req.setEncoding('utf8');

    req.on('data', (chunk) => {
      rawBody += chunk;
      // Limite de segurança de 10MB para payloads grandes
      if (rawBody.length > 10 * 1024 * 1024) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(rawBody);

        // Salva backup em disco para inspeção ou fallback da CLI
        try {
          fs.writeFileSync(LAST_PAYLOAD_FILE, JSON.stringify(payload, null, 2), 'utf8');
        } catch {
          // Ignora falha de permissão de escrita em diretórios read-only
        }

        // Se houver agentes aguardando em /wait, entrega imediatamente para todos
        if (waitingClients.size > 0) {
          const serialized = JSON.stringify(payload);
          for (const clientRes of waitingClients) {
            try {
              clientRes.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              clientRes.end(serialized);
            } catch {
              // Ignora cliente desconectado
            }
          }
          waitingClients.clear();
          queuedPayload = null;
        } else {
          // Guarda em fila em memória caso o agente chame `wait` logo após o clique
          queuedPayload = payload;
          queuedPayloadTimestamp = Date.now();
        }

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            ok: true,
            deliveredToListeners: waitingClients.size,
            savedToFile: LAST_PAYLOAD_FILE,
          })
        );
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            ok: false,
            error: 'JSON inválido enviado para /apply',
            details: err instanceof Error ? err.message : String(err),
          })
        );
      }
    });
    return;
  }

  // 4. Long-Polling para o Agente (Claude Code / Cursor) aguardar o clique no navegador
  if (req.method === 'GET' && pathname === '/wait') {
    // Se um payload foi enviado nos últimos 30 segundos enquanto o agente ainda estava iniciando o comando wait, entrega na hora
    if (queuedPayload && Date.now() - queuedPayloadTimestamp < 30_000) {
      const payloadToDeliver = queuedPayload;
      queuedPayload = null;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payloadToDeliver));
      return;
    }

    waitingClients.add(res);

    req.on('close', () => {
      waitingClients.delete(res);
    });
    return;
  }

  // 5. Endpoint para encerrar o servidor graciosamente via CLI (`clean` / `stop`)
  if (req.method === 'POST' && pathname === '/shutdown') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, message: 'Ajeito server encerrando.' }));
    setTimeout(() => {
      process.exit(0);
    }, 100);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Rota não encontrada no Ajeito Server.' }));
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
});