/**
 * Ajeito AST Validator — formatação de code frame e relatório de erro legível por humanos/IAs.
 */

/**
 * Formata um trecho do código ao redor do erro com numeração de linha e cursor indicador ^.
 *
 * @param {string} code
 * @param {number} line
 * @param {number} column
 * @param {number} [windowSize=2]
 * @returns {string}
 */
export function formatCodeFrame(code, line, column, windowSize = 2) {
  if (!code || typeof code !== 'string') return '';
  const lines = code.split(/\r?\n/);
  const targetLine = Math.max(1, Math.min(lines.length, line));
  const startLine = Math.max(1, targetLine - windowSize);
  const endLine = Math.min(lines.length, targetLine + windowSize);
  const maxLineDigits = String(endLine).length;

  const output = [];
  for (let l = startLine; l <= endLine; l++) {
    const lineStr = String(l).padStart(maxLineDigits, ' ');
    const lineContent = lines[l - 1] ?? '';
    const isErrorLine = l === targetLine;
    const prefix = isErrorLine ? '> ' : '  ';
    output.push(`${prefix}${lineStr} | ${lineContent}`);
    if (isErrorLine) {
      const colPos = Math.max(0, column - 1);
      const indent = ' '.repeat(prefix.length + maxLineDigits + 3 + colPos);
      output.push(`${indent}^`);
    }
  }
  return output.join('\n');
}

/**
 * Formata um relatório completo e amigável para humanos e IAs quando a validação falhar.
 *
 * @param {object} error
 * @param {string} code
 * @param {string} filePath
 * @returns {string}
 */
export function formatErrorReport(error, code, filePath = 'arquivo') {
  return [
    `❌ [Ajeito AST Validator] Erro de sintaxe detectado em ${filePath}:`,
    '',
    `  Linha ${error.line}, Coluna ${error.column}:`,
    `  ${error.message}`,
    '',
    error.snippet || formatCodeFrame(code, error.line, error.column),
    '',
    `Regra: ${error.rule}`,
    '🛑 Gravação em disco BLOQUEADA para prevenir corrupção do código-fonte e quebra do HMR.',
  ].join('\n');
}
