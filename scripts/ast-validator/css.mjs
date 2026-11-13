/**
 * Ajeito AST Validator — validador de CSS puro e Design Tokens.
 */

import { formatCodeFrame } from './report.mjs';

/**
 * Validador de Sintaxe para folhas de estilos CSS puro e Design Tokens.
 *
 * @param {string} code
 * @param {string} [filePath='styles.css']
 * @returns {object}
 */
export function validateCssAst(code, filePath = 'styles.css') {
  const errors = [];
  const braceStack = [];
  const parenStack = [];

  let i = 0;
  let line = 1;
  let col = 1;
  const len = code.length;

  function advance() {
    if (code[i] === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    i++;
  }

  while (i < len) {
    const ch = code[i];

    // 1. Comentários /* ... */
    if (ch === '/' && code[i + 1] === '*') {
      const startLine = line;
      const startCol = col;
      advance(); advance();
      let closed = false;
      while (i < len) {
        if (code[i] === '*' && code[i + 1] === '/') {
          advance(); advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        errors.push({
          rule: 'ast/css-comment-unclosed',
          message: 'Comentário CSS /* ... */ não foi fechado antes do fim do arquivo.',
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 2. Strings com aspas
    if (ch === '"' || ch === "'") {
      const q = ch;
      const startLine = line;
      const startCol = col;
      advance();
      let closed = false;
      while (i < len) {
        if (code[i] === '\\') {
          advance(); advance(); continue;
        }
        if (code[i] === q) {
          advance();
          closed = true;
          break;
        }
        if (code[i] === '\n') break;
        advance();
      }
      if (!closed) {
        errors.push({
          rule: 'ast/css-string-unclosed',
          message: `String CSS iniciada com ${q} não foi fechada na mesma linha.`,
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 3. Parênteses em funções: var(), calc(), min(), rgb()
    if (ch === '(') {
      parenStack.push({ line, column: col });
      advance();
      continue;
    }

    if (ch === ')') {
      if (parenStack.length === 0) {
        errors.push({
          rule: 'ast/css-paren-unexpected',
          message: 'Parêntese de fechamento \')\' inesperado em declaração CSS.',
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else {
        parenStack.pop();
      }
      advance();
      continue;
    }

    // 4. Chaves de bloco: { e }
    if (ch === '{') {
      braceStack.push({ line, column: col });
      advance();
      continue;
    }

    if (ch === '}') {
      if (braceStack.length === 0) {
        errors.push({
          rule: 'ast/css-brace-unexpected',
          message: 'Chave de fechamento \'}\' inesperada sem regra CSS de abertura correspondente.',
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else {
        braceStack.pop();
      }
      advance();
      continue;
    }

    // 5. Verificação de propriedade vazia ou dois-pontos duplicados (ex: `color: ;` ou `margin::`)
    if (ch === ':') {
      if (code[i + 1] === ':') {
        // Pseudo-elemento válido (ex: ::before, ::after)
        advance(); advance();
        continue;
      }
      // Se estiver dentro de um bloco {}, verifica se o valor após os dois-pontos não está imediatamente vazio antes do ponto-e-vírgula
      if (braceStack.length > 0) {
        let peek = i + 1;
        while (peek < len && /[\s\t]/.test(code[peek])) peek++;
        if (code[peek] === ';' || code[peek] === '}') {
          errors.push({
            rule: 'ast/css-empty-value',
            message: 'Declaração CSS com valor vazio antes de ponto-e-vírgula ou fechamento de chave.',
            line,
            column: col,
            snippet: formatCodeFrame(code, line, col),
          });
        }
      }
    }

    advance();
  }

  if (braceStack.length > 0) {
    const unclosed = braceStack[braceStack.length - 1];
    errors.push({
      rule: 'ast/css-brace-unclosed',
      message: `Regra CSS aberta na linha ${unclosed.line}:${unclosed.column} com '{' não foi fechada.`,
      line: unclosed.line,
      column: unclosed.column,
      snippet: formatCodeFrame(code, unclosed.line, unclosed.column),
    });
  }

  if (parenStack.length > 0) {
    const unclosed = parenStack[parenStack.length - 1];
    errors.push({
      rule: 'ast/css-paren-unclosed',
      message: `Função CSS com parêntese '(' aberto na linha ${unclosed.line}:${unclosed.column} não foi fechada.`,
      line: unclosed.line,
      column: unclosed.column,
      snippet: formatCodeFrame(code, unclosed.line, unclosed.column),
    });
  }

  return {
    valid: errors.length === 0,
    language: 'css',
    errors,
  };
}
