/**
 * Ajeito AST Validator — validação de JavaScript puro via V8 (`node --check`) e detecção de modo de módulo.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { formatCodeFrame } from './report.mjs';
import { validateJsxAst } from './jsx.mjs';

/**
 * Descobre o sistema de módulos de um arquivo JS pela extensão e, para `.js`,
 * pelo campo "type" do package.json mais próximo.
 *
 * @param {string} filePath
 * @returns {'module'|'commonjs'|'ambiguous'}
 */
function detectJsModuleMode(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mjs') return 'module';
  if (ext === '.cjs') return 'commonjs';

  let dir = path.dirname(path.resolve(process.cwd(), filePath));
  for (;;) {
    const pkgPath = path.join(dir, 'package.json');
    try {
      if (fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg && pkg.type === 'module') return 'module';
        if (pkg && pkg.type === 'commonjs') return 'commonjs';
        return 'ambiguous';
      }
    } catch {
      return 'ambiguous';
    }
    const parent = path.dirname(dir);
    if (parent === dir) return 'ambiguous';
    dir = parent;
  }
}

/**
 * Validador nativo de JavaScript puro via V8 engine (`node --check`).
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

  // Em seguida, valida via node --check com stdin, no modo de módulo correto para a extensão
  // (.mjs = ESM, .cjs = CommonJS, .js = conforme "type" do package.json mais próximo).
  try {
    const checkAs = (inputType) =>
      spawnSync(process.execPath, [`--input-type=${inputType}`, '--check'], {
        input: code,
        encoding: 'utf8',
        timeout: 2000,
      });

    const mode = detectJsModuleMode(filePath);
    let res;
    if (mode === 'ambiguous') {
      // .js sem "type" explícito: o Node/bundlers aceitam ESM ou CommonJS; é válido se qualquer um passar.
      res = checkAs('module');
      if (res.status !== 0 && res.stderr && checkAs('commonjs').status === 0) {
        res = { status: 0 };
      }
    } else {
      res = checkAs(mode);
    }

    if (res.status !== 0 && res.stderr) {
      const stderr = res.stderr;
      // Extrai linha e mensagem do erro do Node
      const match = stderr.match(/\[stdin\]:(\d+)(?::(\d+))?[\s\S]*?(SyntaxError: [^\r\n]+)/);
      const errLine = match && match[1] ? Number(match[1]) : 1;
      const errCol = match && match[2] ? Number(match[2]) : 1;
      const errMsg = match && match[3] ? match[3] : 'Erro de sintaxe detectado pelo interpretador JavaScript.';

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
  } catch {
    // Ignora falha de spawn em ambientes restritos, mantendo o resultado do parser AST base
  }

  return {
    valid: true,
    language: 'javascript',
    errors: [],
  };
}
