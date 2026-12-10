/**
 * Ajeito AST Validator — validação de JavaScript puro via V8 (`node:vm` para CommonJS e `node --check` para ESM)
 * e detecção de modo de módulo com cache.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import Module from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { formatCodeFrame } from './report.mjs';
import { validateJsxAst } from './jsx.mjs';

const NODE_CHECK_TIMEOUT_MS = 2000;
const MODULE_MODE_CACHE_LIMIT = 500;
const WRAPPER_PREFIX_LENGTH = Module.wrapper[0].length;
const MAX_ESM_CONCURRENCY = Math.max(
  1,
  Math.min((typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length) || 2, 4)
);

/** @type {Map<string, { pkgPath: string, mode: 'module'|'commonjs'|'ambiguous', mtimeMs: number, size: number }>} */
const dirModuleModeCache = new Map();

let activeEsmChecks = 0;
/** @type {Array<() => void>} */
const esmWaitQueue = [];

function acquireEsmSlot() {
  if (activeEsmChecks < MAX_ESM_CONCURRENCY) {
    activeEsmChecks++;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    esmWaitQueue.push(() => {
      activeEsmChecks++;
      resolve();
    });
  });
}

function releaseEsmSlot() {
  activeEsmChecks = Math.max(0, activeEsmChecks - 1);
  const next = esmWaitQueue.shift();
  if (next) next();
}

/**
 * Descobre o sistema de módulos de um arquivo JS pela extensão e, para `.js`,
 * pelo campo "type" do package.json mais próximo (com cache validado por mtimeMs e size).
 *
 * @param {string} filePath
 * @returns {'module'|'commonjs'|'ambiguous'}
 */
function detectJsModuleMode(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mjs') return 'module';
  if (ext === '.cjs') return 'commonjs';

  const startDir = path.dirname(path.resolve(process.cwd(), filePath));
  const cached = dirModuleModeCache.get(startDir);
  if (cached) {
    try {
      const stat = fs.statSync(cached.pkgPath);
      if (stat.mtimeMs === cached.mtimeMs && stat.size === cached.size) {
        return cached.mode;
      }
    } catch {
      // package.json removido ou inacessível: invalida e recalcula
    }
    dirModuleModeCache.delete(startDir);
  }

  let dir = startDir;
  const visitedDirs = [];
  for (;;) {
    visitedDirs.push(dir);
    const pkgPath = path.join(dir, 'package.json');
    try {
      const stat = fs.statSync(pkgPath);
      if (stat.isFile()) {
        let mode = 'ambiguous';
        try {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
          if (pkg && pkg.type === 'module') mode = 'module';
          else if (pkg && pkg.type === 'commonjs') mode = 'commonjs';
        } catch {
          mode = 'ambiguous';
        }
        if (dirModuleModeCache.size + visitedDirs.length > MODULE_MODE_CACHE_LIMIT) {
          dirModuleModeCache.clear();
        }
        const entry = { pkgPath, mode, mtimeMs: stat.mtimeMs, size: stat.size };
        for (const visited of visitedDirs) {
          dirModuleModeCache.set(visited, entry);
        }
        return mode;
      }
    } catch {
      // Continua subindo na árvore de diretórios
    }
    const parent = path.dirname(dir);
    if (parent === dir) return 'ambiguous';
    dir = parent;
  }
}

/**
 * Formata erro de sintaxe V8 no formato padronizado do Ajeito.
 *
 * @param {string} code
 * @param {number} errLine
 * @param {number} errCol
 * @param {string} errMsg
 * @returns {object}
 */
function buildV8SyntaxError(code, errLine, errCol, errMsg) {
  return {
    valid: false,
    language: 'javascript',
    errors: [
      {
        rule: 'ast/v8-syntax-error',
        message: errMsg,
        line: errLine,
        column: errCol,
        snippet: formatCodeFrame(code, errLine, errCol),
      },
    ],
  };
}

/**
 * Extrai linha, coluna e mensagem de um erro de sintaxe emitido pelo `node --check`.
 *
 * @param {string} stderr
 * @param {string} code
 * @returns {object}
 */
function parseNodeCheckError(stderr, code) {
  const match = stderr.match(/\[stdin\]:(\d+)(?::(\d+))?[\s\S]*?(SyntaxError: [^\r\n]+)/);
  const errLine = match && match[1] ? Number(match[1]) : 1;
  let errCol = match && match[2] ? Number(match[2]) : 0;
  if (!errCol) {
    const lines = stderr.split(/\r?\n/);
    const caretLine = lines[2] || '';
    const caretIdx = caretLine.indexOf('^');
    errCol = caretIdx >= 0 ? caretIdx + 1 : 1;
  }
  const errMsg = match && match[3] ? match[3] : 'Erro de sintaxe detectado pelo interpretador JavaScript.';
  return buildV8SyntaxError(code, errLine, Math.max(1, errCol), errMsg);
}

/**
 * Valida código CommonJS em memória usando `node:vm` (`new vm.Script(Module.wrap(code))`),
 * sem executar o código do usuário.
 *
 * @param {string} code
 * @returns {object}
 */
function validateCommonJsInProcess(code) {
  // Remove BOM e shebang inicial mantendo o número exato de linhas
  const sanitized = code.replace(/^\uFEFF/, '').replace(/^#![^\r\n]*/, '');
  try {
    new vm.Script(Module.wrap(sanitized), { filename: '[stdin]' });
    return {
      valid: true,
      language: 'javascript',
      errors: [],
    };
  } catch (err) {
    const stackLines = String((err && err.stack) || '').split(/\r?\n/);
    const locMatch = (stackLines[0] || '').match(/^\[stdin\]:(\d+)(?::(\d+))?/);
    const totalLines = code.split(/\r?\n/).length;
    const rawLine = locMatch && locMatch[1] ? Number(locMatch[1]) : 1;
    let errCol = locMatch && locMatch[2] ? Number(locMatch[2]) : 0;
    if (!errCol) {
      const caretLine = stackLines[2] || '';
      const caretIdx = caretLine.indexOf('^');
      errCol = caretIdx >= 0 ? caretIdx + 1 : 1;
    }
    if (rawLine === 1 && errCol > WRAPPER_PREFIX_LENGTH) {
      errCol -= WRAPPER_PREFIX_LENGTH;
    } else if (rawLine === 1 && stackLines[2] && stackLines[2].includes('^')) {
      errCol = Math.max(1, errCol - WRAPPER_PREFIX_LENGTH);
    }
    const errLine = Math.max(1, Math.min(totalLines, rawLine));
    const errMsg =
      err && err.name && err.message
        ? `${err.name}: ${err.message}`
        : 'Erro de sintaxe detectado pelo interpretador JavaScript.';
    return buildV8SyntaxError(code, errLine, Math.max(1, errCol), errMsg);
  }
}

/**
 * Valida código ESM de forma síncrona via `node --input-type=module --check`.
 *
 * @param {string} code
 * @returns {object}
 */
function checkEsmWithNodeSync(code) {
  try {
    const res = spawnSync(process.execPath, ['--input-type=module', '--check'], {
      input: code,
      encoding: 'utf8',
      timeout: NODE_CHECK_TIMEOUT_MS,
      windowsHide: true,
    });
    if (res.status !== 0 && res.stderr) {
      return parseNodeCheckError(res.stderr, code);
    }
  } catch {
    // Ignora falha de spawn em ambientes restritos, mantendo o resultado do parser AST base
  }
  return {
    valid: true,
    language: 'javascript',
    errors: [],
  };
}

/**
 * Valida código ESM de forma assíncrona via `node --input-type=module --check`
 * com limite de concorrência e timeout de 2000ms.
 *
 * @param {string} code
 * @returns {Promise<object>}
 */
async function checkEsmWithNodeAsync(code) {
  await acquireEsmSlot();
  try {
    const res = await new Promise((resolve) => {
      let settled = false;
      let stderr = '';
      let timer;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(value);
      };

      let child;
      try {
        child = spawn(process.execPath, ['--input-type=module', '--check'], {
          windowsHide: true,
          stdio: ['pipe', 'ignore', 'pipe'],
        });
      } catch {
        finish({ status: null, stderr: '' });
        return;
      }

      timer = setTimeout(() => {
        try {
          child.kill();
        } catch {}
        finish({ status: null, stderr: '' });
      }, NODE_CHECK_TIMEOUT_MS);

      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (chunk) => {
        stderr += chunk;
      });

      child.on('error', () => {
        finish({ status: null, stderr: '' });
      });

      child.on('close', (status) => {
        finish({ status, stderr });
      });

      child.stdin.on('error', () => {});
      child.stdin.end(code, 'utf8');
    });

    if (res.status !== 0 && res.stderr) {
      return parseNodeCheckError(res.stderr, code);
    }
  } catch {
    // Ignora falha de spawn em ambientes restritos, mantendo o resultado do parser AST base
  } finally {
    releaseEsmSlot();
  }

  return {
    valid: true,
    language: 'javascript',
    errors: [],
  };
}

/**
 * Validador nativo de JavaScript puro via V8 engine (síncrono).
 * Usa `node:vm` em memória para CommonJS e `node --input-type=module --check` para ESM.
 *
 * @param {string} code
 * @param {string} [filePath='script.js']
 * @returns {object}
 */
export function validateJsWithNodeCheck(code, filePath = 'script.js') {
  // Primeiro executa o validador de delimitadores e strings
  const baseRes = validateJsxAst(code, filePath);
  if (!baseRes.valid) {
    return baseRes;
  }

  const mode = detectJsModuleMode(filePath);
  if (mode === 'commonjs') {
    return validateCommonJsInProcess(code);
  }
  if (mode === 'ambiguous') {
    const cjsRes = validateCommonJsInProcess(code);
    if (cjsRes.valid) {
      return cjsRes;
    }
    return checkEsmWithNodeSync(code);
  }
  return checkEsmWithNodeSync(code);
}

/**
 * Validador nativo de JavaScript puro via V8 engine (assíncrono, sem bloquear o event loop).
 * Usa `node:vm` em memória para CommonJS e `node --input-type=module --check` com concorrência limitada para ESM.
 *
 * @param {string} code
 * @param {string} [filePath='script.js']
 * @returns {Promise<object>}
 */
export async function validateJsWithNodeCheckAsync(code, filePath = 'script.js') {
  const baseRes = validateJsxAst(code, filePath);
  if (!baseRes.valid) {
    return baseRes;
  }

  const mode = detectJsModuleMode(filePath);
  if (mode === 'commonjs') {
    return validateCommonJsInProcess(code);
  }
  if (mode === 'ambiguous') {
    const cjsRes = validateCommonJsInProcess(code);
    if (cjsRes.valid) {
      return cjsRes;
    }
    return checkEsmWithNodeAsync(code);
  }
  return checkEsmWithNodeAsync(code);
}
