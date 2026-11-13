/**
 * Ajeito AST Validator — validação de JSON estrito (JSONC conhecido é aceito sem checagem).
 */

import path from 'node:path';
import { formatCodeFrame } from './report.mjs';

/**
 * Valida JSON estrito com JSON.parse. Arquivos que por convenção são JSONC
 * (tsconfig/jsconfig, .eslintrc.json, .vscode/*) aceitam comentários e vírgulas
 * finais, então não são validados aqui.
 *
 * @param {string} code
 * @param {string} filePath
 * @returns {object}
 */
export function validateJsonSyntax(code, filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  const base = path.posix.basename(normalized).toLowerCase();
  if (
    /^(tsconfig|jsconfig)([.-].*)?\.json$/.test(base) ||
    base === '.eslintrc.json' ||
    normalized.split('/').includes('.vscode')
  ) {
    return { valid: true, language: 'jsonc', errors: [] };
  }

  const text = code.charCodeAt(0) === 0xfeff ? code.slice(1) : code;
  try {
    JSON.parse(text);
    return { valid: true, language: 'json', errors: [] };
  } catch (err) {
    const message = String(err && err.message ? err.message : err);
    let errLine = 1;
    let errCol = 1;
    const lc = message.match(/line (\d+) column (\d+)/);
    const pos = message.match(/position (\d+)/);
    if (lc) {
      errLine = Number(lc[1]);
      errCol = Number(lc[2]);
    } else if (pos) {
      const before = text.slice(0, Number(pos[1]));
      errLine = before.split('\n').length;
      errCol = Number(pos[1]) - before.lastIndexOf('\n');
    }
    return {
      valid: false,
      language: 'json',
      errors: [
        {
          rule: 'ast/json-syntax-error',
          message: `JSON inválido: ${message}`,
          line: errLine,
          column: errCol,
          snippet: formatCodeFrame(text, errLine, errCol),
        },
      ],
    };
  }
}
