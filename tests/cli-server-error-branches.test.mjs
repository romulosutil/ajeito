import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import {
  buildTimeoutPayload,
  parseWaitParams,
  createWaitChannel,
} from '../scripts/server/wait-channel.mjs';

const ROOT = path.resolve('.');
const CLI_PATH = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function runCliAsync(args, { cwd = os.tmpdir(), port, stdinText = null, timeoutMs = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    if (port !== undefined) env.AJEITO_PORT = String(port);

    const child = spawn(process.execPath, [CLI_PATH, ...args], {
      cwd,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`Timeout ao executar CLI (${args.join(' ')})`));
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });

    if (stdinText !== null) {
      child.stdin.write(stdinText);
    }
    child.stdin.end();
  });
}

function makeFakeRes({ throwOnEnd = false, throwOnWrite = false } = {}) {
  const res = new EventEmitter();
  res.writableEnded = false;
  res.destroyed = false;
  res.headersSent = false;
  res.headCalls = [];
  res.writes = [];
  res.endedWith = null;
  res.flushed = false;

  res.writeHead = (status, headers) => {
    res.headersSent = true;
    res.headCalls.push({ status, headers });
  };
  res.flushHeaders = () => {
    res.flushed = true;
  };
  res.write = (chunk) => {
    if (throwOnWrite) throw new Error('write failed');
    res.writes.push(chunk);
    return true;
  };
  res.end = (body) => {
    if (throwOnEnd) throw new Error('end failed');
    res.writableEnded = true;
    res.endedWith = body;
  };
  return res;
}

function makeFakeReq({ throwKeepAlive = false } = {}) {
  return {
    socket: {
      setKeepAlive() {
        if (throwKeepAlive) throw new Error('keepalive unsupported');
      },
    },
  };
}

function startMockHttpServer(handler) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        port,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
          }),
      });
    });
  });
}

describe('scripts/server/wait-channel.mjs — unidade e ramos de erro', () => {
  it('buildTimeoutPayload e parseWaitParams normalizam limites e entradas inválidas', () => {
    const payload = buildTimeoutPayload(42);
    assert.equal(payload.status, 'timeout');
    assert.equal(payload.retry, true);
    assert.equal(payload.waitedSeconds, 42);
    assert.match(payload.message, /ajeito wait/);

    assert.deepEqual(parseWaitParams(new URLSearchParams()), { timeoutSec: 0, heartbeatSec: 0 });
    assert.deepEqual(parseWaitParams(new URLSearchParams('timeout=-5&heartbeat=abc')), {
      timeoutSec: 0,
      heartbeatSec: 0,
    });
    assert.deepEqual(parseWaitParams(new URLSearchParams('timeout=0&heartbeat=-1')), {
      timeoutSec: 0,
      heartbeatSec: 0,
    });
    assert.deepEqual(parseWaitParams(new URLSearchParams('timeout=999999&heartbeat=999')), {
      timeoutSec: 86_400,
      heartbeatSec: 300,
    });
    assert.deepEqual(parseWaitParams(new URLSearchParams('timeout=12.9&heartbeat=5.4')), {
      timeoutSec: 12,
      heartbeatSec: 5,
    });
  });

  it('expira payload enfileirado após queueTtlMs e remove ouvinte ao fechar conexão', async () => {
    const channel = createWaitChannel({ queueTtlMs: 25 });
    const delivered = channel.deliver({ sessionId: 'expired-later' });
    assert.equal(delivered, 0);
    assert.equal(channel.hasQueued, true);

    await new Promise((r) => setTimeout(r, 60));
    assert.equal(channel.hasQueued, false);

    const res = makeFakeRes();
    channel.handle(makeFakeReq({ throwKeepAlive: true }), res);
    assert.equal(res.endedWith, null);
    assert.equal(channel.size, 1);

    res.emit('close');
    assert.equal(channel.size, 0);
  });

  it('entrega imediatamente payload enfileirado válido sem reter o ouvinte', () => {
    const channel = createWaitChannel({ queueTtlMs: 5000 });
    const sample = { sessionId: 'queued-now', modifications: [] };
    assert.equal(channel.deliver(sample), 0);
    assert.equal(channel.hasQueued, true);

    const res = makeFakeRes();
    channel.handle(makeFakeReq(), res);

    assert.equal(res.headCalls.length, 1);
    assert.equal(res.headCalls[0].status, 200);
    assert.deepEqual(JSON.parse(res.endedWith), sample);
    assert.equal(channel.hasQueued, false);
    assert.equal(channel.size, 0);
  });

  it('preserva payload na fila quando todos os ouvintes falham ao responder (writableEnded, destroyed ou exceção)', () => {
    const channel = createWaitChannel({ queueTtlMs: 5000 });
    const resEnded = makeFakeRes();
    const resDestroyed = makeFakeRes();
    const resThrows = makeFakeRes({ throwOnEnd: true });

    channel.handle(makeFakeReq(), resEnded);
    channel.handle(makeFakeReq(), resDestroyed);
    channel.handle(makeFakeReq(), resThrows);
    assert.equal(channel.size, 3);

    resEnded.writableEnded = true;
    resDestroyed.destroyed = true;

    const payload = { sessionId: 'retry-queue' };
    const delivered = channel.deliver(payload);
    assert.equal(delivered, 0);
    assert.equal(channel.size, 0);
    assert.equal(channel.hasQueued, true);
  });

  it('onListenersChange avisa a cada mudança no número de ouvintes (entrada, entrega, fechamento)', () => {
    const counts = [];
    const channel = createWaitChannel({ queueTtlMs: 5000, onListenersChange: (n) => counts.push(n) });

    const a = makeFakeRes();
    const b = makeFakeRes();
    channel.handle(makeFakeReq(), a);
    channel.handle(makeFakeReq(), b);
    assert.deepEqual(counts, [1, 2]);

    a.emit('close'); // cliente derrubou a conexão
    assert.deepEqual(counts, [1, 2, 1]);
    a.emit('close'); // 'close' repetido não gera aviso duplicado
    assert.deepEqual(counts, [1, 2, 1]);

    assert.equal(channel.deliver({ sessionId: 'x' }), 1);
    assert.deepEqual(counts, [1, 2, 1, 0]);
    b.emit('close'); // já liberado pela entrega
    assert.deepEqual(counts, [1, 2, 1, 0]);

    // Payload enfileirado é entregue na hora: o ouvinte nunca entra no conjunto
    channel.deliver({ sessionId: 'queued' });
    channel.handle(makeFakeReq(), makeFakeRes());
    assert.deepEqual(counts, [1, 2, 1, 0]);

    // Callback que lança não derruba o canal
    const throwing = createWaitChannel({
      onListenersChange: () => {
        throw new Error('boom');
      },
    });
    const c = makeFakeRes();
    assert.doesNotThrow(() => throwing.handle(makeFakeReq(), c));
    assert.equal(throwing.size, 1);
    assert.doesNotThrow(() => c.emit('close'));
    assert.equal(throwing.size, 0);
  });

  it('executa heartbeat, absorve erro de escrita e conclui no timeout sem duplicar writeHead', async () => {
    const channel = createWaitChannel();
    const res = makeFakeRes({ throwOnWrite: true });

    channel.handle(makeFakeReq(), res, { heartbeatSec: 0.02, timeoutSec: 0.07 });
    assert.equal(res.flushed, true);
    assert.equal(res.headCalls.length, 1);
    assert.equal(res.headersSent, true);

    await new Promise((r) => setTimeout(r, 140));
    assert.equal(res.headCalls.length, 1, 'não deve chamar writeHead novamente quando headersSent já é true');
    assert.ok(res.endedWith !== null, 'timeout deve encerrar a resposta');
    const parsed = JSON.parse(res.endedWith);
    assert.equal(parsed.status, 'timeout');
    assert.equal(parsed.retry, true);
    assert.equal(channel.size, 0);
  });
});

describe('scripts/cli/server.mjs — ramos de erro e servidor já ativo', () => {
  it('wait --timeout negativo falha imediatamente com exit 1 e mensagem no stderr', async () => {
    const port = await freePort();
    const res = await runCliAsync(['wait', '--timeout', '-5'], { port });
    assert.equal(res.code, 1);
    assert.equal(res.stdout, '');
    assert.match(res.stderr, /\[Ajeito Wait Error\]: Timeout inválido/);
  });

  it('start e start --watch detectam servidor já ativo sem iniciar outro processo', async () => {
    const mock = await startMockHttpServer((req, res) => {
      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', pid: 4242, watchMode: false }));
        return;
      }
      res.writeHead(404);
      res.end();
    });

    try {
      const plain = await runCliAsync(['start'], { port: mock.port });
      assert.equal(plain.code, 0, plain.stderr);
      assert.match(plain.stdout, /Ajeito Server já está ativo.*PID: 4242/);
      assert.doesNotMatch(plain.stdout, /não está em modo watch/);

      const watched = await runCliAsync(['start', '--watch'], { port: mock.port });
      assert.equal(watched.code, 0, watched.stderr);
      assert.match(watched.stdout, /Ajeito Server já está ativo.*PID: 4242/);
      assert.match(watched.stdout, /não está em modo watch/);
    } finally {
      await mock.close();
    }
  });

  it('wait encerra com exit 1 quando o servidor fecha /wait sem enviar payload', async () => {
    const mock = await startMockHttpServer((req, res) => {
      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', pid: 4242 }));
        return;
      }
      if (req.url?.startsWith('/wait')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('   \n  ');
        return;
      }
      res.writeHead(404);
      res.end();
    });

    try {
      const res = await runCliAsync(['wait', '--timeout', '5'], { port: mock.port });
      assert.equal(res.code, 1);
      assert.match(res.stderr, /\[Ajeito Wait Error\]: o servidor encerrou a conexão sem enviar payload\./);
    } finally {
      await mock.close();
    }
  });

  it('wait encerra com exit 1 quando a conexão de /wait é destruída no meio da resposta', async () => {
    const mock = await startMockHttpServer((req, res) => {
      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', pid: 4242 }));
        return;
      }
      if (req.url?.startsWith('/wait')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.flushHeaders?.();
        res.write('\n');
        setTimeout(() => req.socket.destroy(), 30);
        return;
      }
      res.writeHead(404);
      res.end();
    });

    try {
      const res = await runCliAsync(['wait', '--timeout', '5'], { port: mock.port });
      assert.equal(res.code, 1);
      assert.match(res.stderr, /\[Ajeito Wait Error\]/);
    } finally {
      await mock.close();
    }
  });
});

describe('scripts/cli/ast.mjs e args.mjs — stdin, arquivos posicionais e ramos de erro', () => {
  it('check-ast sem argumentos e sem stdin exibe instruções de uso e retorna exit 1', async () => {
    const res = await runCliAsync(['check-ast'], { stdinText: '' });
    assert.equal(res.code, 1);
    assert.match(res.stderr, /Uso: npx ajeito check-ast/);
  });

  it('check-ast aceita código válido e rejeita código inválido via stdin', async () => {
    const ok = await runCliAsync(['check-ast'], {
      stdinText: 'export function Ok() { return <div className="p-2">Ok</div>; }\n',
    });
    assert.equal(ok.code, 0, ok.stderr);
    assert.match(ok.stdout, /Conteúdo via stdin sintaticamente válido/);

    const bad = await runCliAsync(['check-ast'], {
      stdinText: 'export function Bad() { return <div><span>Erro</div>; }\n',
    });
    assert.equal(bad.code, 1);
    assert.match(bad.stderr, /Gravação em disco BLOQUEADA|ast\//);
  });

  it('check-ast valida múltiplos arquivos posicionais e combina --content inválido com arquivo', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-ast-err-'));
    try {
      fs.writeFileSync(path.join(tmp, 'Good.tsx'), 'export const Good = () => <main>ok</main>;\n');
      fs.writeFileSync(path.join(tmp, 'Broken.tsx'), 'export const Broken = () => <div><span>err</div>;\n');

      const ok = await runCliAsync(['check-ast', 'Good.tsx'], { cwd: tmp });
      assert.equal(ok.code, 0, ok.stderr);
      assert.match(ok.stdout, /Todos os 1 arquivo\(s\) passaram na validação AST/);

      const mixed = await runCliAsync(['check-ast', 'Good.tsx', 'Broken.tsx'], { cwd: tmp });
      assert.equal(mixed.code, 1);
      assert.match(mixed.stdout, /Good\.tsx.*Sintaxe 100% válida/);
      assert.match(mixed.stderr, /1 arquivo\(s\) com erro de sintaxe AST/);

      const contentPlusFile = await runCliAsync(
        ['check-ast', '--file', 'Inline.tsx', '--content', '<div><span>bad</div>', 'Good.tsx'],
        { cwd: tmp }
      );
      assert.equal(contentPlusFile.code, 1);
      assert.match(contentPlusFile.stderr, /1 arquivo\(s\) com erro de sintaxe AST/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('safe-write rejeita falta de arquivo, rejeita stdin vazio e aceita --file/--content ou stdin', async () => {
    const missingTarget = await runCliAsync(['safe-write']);
    assert.equal(missingTarget.code, 1);
    assert.match(missingTarget.stderr, /Uso: npx ajeito safe-write/);

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-sw-err-'));
    try {
      const emptyStdin = await runCliAsync(['safe-write', 'Empty.tsx'], { cwd: tmp, stdinText: '' });
      assert.equal(emptyStdin.code, 1);
      assert.match(emptyStdin.stderr, /Nenhum conteúdo fornecido para gravar em Empty\.tsx/);

      const viaFlags = await runCliAsync(
        ['safe-write', '--file', 'Flags.tsx', '--content', 'export const F = () => <p>flags</p>;'],
        { cwd: tmp }
      );
      assert.equal(viaFlags.code, 0, viaFlags.stderr);
      assert.equal(fs.readFileSync(path.join(tmp, 'Flags.tsx'), 'utf8'), 'export const F = () => <p>flags</p>;');

      const viaStdin = await runCliAsync(['safe-write', 'Stdin.tsx'], {
        cwd: tmp,
        stdinText: 'export const S = () => <p>stdin</p>;\n',
      });
      assert.equal(viaStdin.code, 0, viaStdin.stderr);
      assert.equal(fs.readFileSync(path.join(tmp, 'Stdin.tsx'), 'utf8'), 'export const S = () => <p>stdin</p>;\n');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
