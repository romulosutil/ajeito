/**
 * Ajeito CLI — `verify [--files a b c] [--json] [--no-toast] [--message <texto>]`:
 * loop de verificação depois que o agente aplicou o payload.
 *
 *  - confere /health do servidor (NÃO sobe o servidor; offline não é erro);
 *  - confere se a tag do canvas ainda está injetada (e em qual arquivo);
 *  - emite um toast `applied` ao navegador via SSE (falha silenciosa se o servidor estiver off) e o
 *    `apply-status` do overlay: `done` (AST ok) ou `working` "Validação AST falhou: corrigindo…";
 *    `--no-toast` desliga os dois;
 *  - com `--files`, roda a validação AST nos arquivos editados;
 *  - imprime um checklist curto do que conferir após o HMR.
 *
 * Saída `--json` (estável, uma única linha no stdout):
 *   { ok, status: "ok"|"attention", server: {up, pid, browserClients}, tag: {injected, files[]},
 *     toast: {sent, delivered, reason?}, applyStatus: {sent, phase, delivered, reason?}, ast: null | {checked, failed[], results[]}, checklist[] }
 * Exit code: 0 (inclui servidor off); 1 se algum arquivo de `--files` falhar na validação AST.
 */

import fs from 'node:fs';
import path from 'node:path';
import { validateFileAsync, validateFilesAsync } from '../ast-validator.mjs';
import { LAST_PAYLOAD_FILE } from './config.mjs';
import { readApplyIdentity } from './status.mjs';
import { parseFlagValue } from './args.mjs';
import { checkServerHealth } from './server.mjs';
import { postEvent } from './emit.mjs';
import { collectCleanTargets, hasInjectedScript } from './clean.mjs';

/** `--files a b c` (variádico até a próxima flag) + `--files=a,b`. */
export function parseVerifyFiles(args = []) {
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--files=')) {
      files.push(...a.slice(8).split(',').filter(Boolean));
    } else if (a === '--files' || a === '-f') {
      for (let j = i + 1; j < args.length && !args[j].startsWith('-'); j++, i++) files.push(args[j]);
    }
  }
  return files;
}

function findInjectedFiles(rootDir) {
  const found = [];
  for (const file of collectCleanTargets(rootDir)) {
    try {
      const text = fs.readFileSync(file, 'utf8');
      if (hasInjectedScript(text)) found.push(path.relative(rootDir, file));
    } catch {}
  }
  return found;
}

async function checkAst(files) {
  const results = [];
  const failed = [];
  let validations;
  try {
    validations = await validateFilesAsync(files);
  } catch {
    validations = [];
    for (const file of files) {
      try {
        validations.push(await validateFileAsync(file));
      } catch (err) {
        validations.push({
          valid: false,
          language: 'unknown',
          errors: [{ message: String(err && err.message ? err.message : err) }],
        });
      }
    }
  }
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const res = validations[i];
    results.push({ file, valid: Boolean(res.valid), language: res.language || null });
    if (!res.valid) {
      failed.push({
        file,
        errors: (res.errors || []).slice(0, 3).map((e) => ({ line: e.line ?? null, column: e.column ?? null, message: e.message })),
      });
    }
  }
  return { checked: files.length, failed, results };
}

export async function handleVerify(rawArgs = []) {
  const json = rawArgs.includes('--json');
  const rootDir = process.cwd();
  const files = parseVerifyFiles(rawArgs);
  const customMessage = parseFlagValue(rawArgs, '--message', '-m');

  const health = await checkServerHealth();
  const server = {
    up: Boolean(health),
    pid: health ? health.pid : null,
    browserClients: health && health.sseByRole ? Number(health.sseByRole.browser || 0) : 0,
  };

  const injectedFiles = findInjectedFiles(rootDir);
  const tag = { injected: injectedFiles.length > 0, files: injectedFiles };

  const ast = files.length > 0 ? await checkAst(files) : null;
  const astOk = !ast || ast.failed.length === 0;

  // Toast `applied` + `apply-status` (overlay do canvas) no navegador: nunca falham o comando
  let toast = { sent: false, delivered: 0 };
  let applyStatus = { sent: false, phase: astOk ? 'done' : 'working', delivered: 0 };
  const message = customMessage || (files.length ? `Ajeito: ${files.length} arquivo(s) aplicado(s). Verificando...` : 'Ajeito: alterações aplicadas. Verificando...');
  if (rawArgs.includes('--no-toast')) {
    toast.reason = 'disabled';
    applyStatus.reason = 'disabled';
  } else if (!server.up) {
    toast.reason = 'server-off';
    applyStatus.reason = 'server-off';
  } else {
    const identity = readApplyIdentity(rawArgs);
    const res = await postEvent('toast', {
      message, type: astOk ? 'success' : 'warning', durationMs: 3500, kind: 'applied',
      ...(identity.attemptId ? { attemptId: identity.attemptId } : {}),
    }, 'browser');
    if (res && !res.error && res.json && res.json.ok) {
      toast = { sent: true, delivered: Number(res.json.delivered) || 0 };
      if (toast.delivered === 0) toast.reason = 'no-browser-connected';
    } else {
      toast.reason = (res && res.error) || 'emit-failed';
    }
    const statusMessage = astOk ? message : 'Validação AST falhou: corrigindo…';
    const sres = await postEvent('apply-status', { phase: applyStatus.phase, message: statusMessage, ...identity, at: Date.now() }, 'browser');
    if (sres && !sres.error && sres.json && sres.json.ok) {
      applyStatus = { sent: true, phase: applyStatus.phase, delivered: Number(sres.json.delivered) || 0 };
    } else {
      applyStatus.reason = (sres && sres.error) || 'emit-failed';
    }
  }

  const lastPayload = path.relative(rootDir, LAST_PAYLOAD_FILE) || '.ajeito-last-payload.json';
  const checklist = [];
  if (!server.up) checklist.push('Servidor Ajeito offline: rode `npx ajeito start` se precisar do canvas/toasts.');
  checklist.push('Aguarde o HMR e recarregue a página (confirme que o canvas volta e o console não tem erros).');
  checklist.push(`Compare o resultado no navegador com os ajustes solicitados no payload aplicado (${lastPayload}), incluindo estilos, estrutura e props de componente.`);
  if (ast) {
    checklist.push(
      ast.failed.length === 0
        ? `check-ast OK em ${ast.checked} arquivo(s).`
        : `Corrija a sintaxe e rode \`npx ajeito check-ast ${ast.failed.map((f) => f.file).join(' ')}\`.`
    );
  } else {
    checklist.push('Rode `npx ajeito check-ast <arquivos editados>` (ou passe --files a b c ao verify).');
  }
  if (tag.injected) checklist.push(`Antes de commitar: \`npx ajeito clean\` (tag ainda presente em ${injectedFiles.join(', ')}).`);

  const result = {
    ok: astOk,
    status: astOk && server.up ? 'ok' : 'attention',
    server,
    tag,
    toast,
    applyStatus,
    ast,
    checklist,
  };

  if (json) {
    console.log(JSON.stringify(result));
  } else {
    console.log(`🔎 Ajeito verify — servidor: ${server.up ? `ativo (PID ${server.pid}, ${server.browserClients} navegador(es))` : 'offline'}`);
    console.log(`   Tag no projeto: ${tag.injected ? injectedFiles.join(', ') : 'não encontrada'}`);
    console.log(`   Toast "applied": ${toast.sent ? `enviado a ${toast.delivered} cliente(s)` : `não enviado (${toast.reason})`}`);
    console.log(`   apply-status "${applyStatus.phase}": ${applyStatus.sent ? `enviado a ${applyStatus.delivered} cliente(s)` : `não enviado (${applyStatus.reason})`}`);
    if (ast) {
      for (const r of ast.results) console.log(`   AST ${r.valid ? '✅' : '❌'} ${r.file}${r.language ? ` (${r.language})` : ''}`);
      for (const f of ast.failed) for (const e of f.errors) console.log(`      ${f.file}:${e.line ?? '?'}:${e.column ?? '?'} ${e.message}`);
    }
    console.log('Checklist:');
    checklist.forEach((item, i) => console.log(`  ${i + 1}. ${item}`));
  }

  if (!astOk) process.exitCode = 1;
}
