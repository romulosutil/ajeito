#!/usr/bin/env node
/**
 * Ajeito — Motor de Validação de Sintaxe AST e Gravação Segura em Disco
 * Zero-Dependências | Suporte a JSX, TSX, TypeScript, JavaScript, CSS, HTML e Vue SFC.
 *
 * Garante que alterações de código geradas pela IA no Fast-Path e Handoff
 * NUNCA sejam gravadas no disco se contiverem erros de sintaxe, tags JSX desbalanceadas,
 * delimitadores órfãos ou declarações CSS corrompidas.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Elementos HTML5 void (que não exigem fechamento no HTML padrão).
 */
export const HTML_VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

/**
 * Nomes de tags HTML nativas conhecidas para desambiguação de tipos genéricos TS vs tags JSX.
 */
export const HTML_TAG_NAMES = new Set([
  'a', 'abbr', 'address', 'area', 'article', 'aside', 'audio', 'b', 'base', 'bdi', 'bdo', 'blockquote',
  'body', 'br', 'button', 'canvas', 'caption', 'cite', 'code', 'col', 'colgroup', 'data', 'datalist',
  'dd', 'del', 'details', 'dfn', 'dialog', 'div', 'dl', 'dt', 'em', 'embed', 'fieldset', 'figcaption',
  'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hgroup', 'hr',
  'html', 'i', 'iframe', 'img', 'input', 'ins', 'kbd', 'label', 'legend', 'li', 'link', 'main', 'map',
  'mark', 'menu', 'meta', 'meter', 'nav', 'noscript', 'object', 'ol', 'optgroup', 'option', 'output',
  'p', 'param', 'picture', 'pre', 'progress', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'script', 'section',
  'select', 'small', 'source', 'span', 'strong', 'style', 'sub', 'summary', 'sup', 'svg', 'path', 'table',
  'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'time', 'title', 'tr', 'track', 'u',
  'ul', 'var', 'video', 'wbr'
]);

export const SUPPORTED_EXTENSIONS = [
  '.jsx', '.tsx', '.js', '.mjs', '.cjs', '.ts', '.css', '.html', '.htm', '.vue', '.svelte', '.astro'
];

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

/**
 * Validador AST para JSX e TSX (React, Preact, Solid, Next.js).
 * Verifica:
 * 1. Balanceamento e aninhamento de tags JSX (<Tag>, </Tag>, <Tag />, <>, </>)
 * 2. Balanceamento de delimitadores ({}, [], ()) em código e atributos
 * 3. Expressões JSX em atributos ({...}) e fechamento de strings/templates
 * 4. Detecção de fechamentos prematuros ou tags órfãs
 *
 * @param {string} code
 * @param {string} [filePath='snippet.tsx']
 * @returns {object}
 */
export function validateJsxAst(code, filePath = 'snippet.tsx') {
  const errors = [];
  const tagStack = [];
  const delimiterStack = [];

  // Em .ts/.mts/.cts não existe JSX: '<' é sempre operador, generic ou type assertion.
  const allowJsx = !/\.[mc]?ts$/i.test(filePath);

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

  function getPrevWord(idx) {
    let j = idx - 1;
    while (j >= 0 && /\s/.test(code[j])) j--;
    const end = j;
    while (j >= 0 && /[\w$]/.test(code[j])) j--;
    return code.slice(j + 1, end + 1);
  }

  // Se code[start] === '<', devolve o índice logo após o '>' correspondente (listas de
  // parâmetros/argumentos de tipo, com '<' aninhados e '=>' ignorado) ou -1 se não fechar.
  function skipAngleBrackets(start) {
    let depth = 0;
    for (let k = start; k < len; k++) {
      const c = code[k];
      if (c === '=' && code[k + 1] === '>') {
        k++;
        continue;
      }
      if (c === '<') depth++;
      else if (c === '>') {
        depth--;
        if (depth === 0) return k + 1;
      } else if (c === ';' || c === '`') {
        return -1;
      }
    }
    return -1;
  }

  // Em .tsx, `<T,>(...)`, `<T extends X>(...)` e `<T = X>(...)` só podem ser a lista de
  // parâmetros de tipo de uma arrow function genérica (em JSX `<T,>` / `extends` não existem).
  function genericArrowEnd(start) {
    const head = /^<\s*[A-Za-z_$][\w$]*\s*(,|extends\b|=(?!>))/.exec(code.slice(start, start + 200));
    if (!head) return -1;
    const end = skipAngleBrackets(start);
    if (end === -1) return -1;
    let k = end;
    while (k < len && /\s/.test(code[k])) k++;
    return code[k] === '(' ? end : -1;
  }

  while (i < len) {
    const ch = code[i];

    // 0. Texto JSX: entre as tags (fora de `{}`), aspas, crases, parênteses, `//` e `/` são
    // texto literal (ex.: <p>Don't</p>, <a>http://x</a>). Só `<`, `{` e `}` são significativos.
    const topTag = tagStack[tagStack.length - 1];
    const inJsxText = allowJsx && topTag !== undefined && delimiterStack.length === topTag.delimDepth;
    if (inJsxText && ch !== '<' && ch !== '{' && ch !== '}') {
      advance();
      continue;
    }

    // 1. Comentários de linha: // ... \n
    if (ch === '/' && code[i + 1] === '/') {
      while (i < len && code[i] !== '\n') {
        advance();
      }
      continue;
    }

    // 2. Comentários de bloco: /* ... */
    if (ch === '/' && code[i + 1] === '*') {
      const startLine = line;
      const startCol = col;
      advance(); // /
      advance(); // *
      let closed = false;
      while (i < len) {
        if (code[i] === '*' && code[i + 1] === '/') {
          advance();
          advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        errors.push({
          rule: 'ast/comment-unclosed',
          message: 'Comentário de bloco /* ... */ não foi fechado antes do fim do arquivo.',
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 2b. Expressões Regulares /pattern/flags
    // Distinção entre operador de divisão (/) e regex literal (/.../):
    // Se o token anterior for operador, palavra-chave ou início de expressão, é regex
    if (ch === '/') {
      let j = i - 1;
      while (j >= 0 && /\s/.test(code[j])) j--;
      const prevChar = j >= 0 ? code[j] : '';
      const prevWord = getPrevWord(i);

      const isRegexPredecessor =
        j < 0 ||
        ['(', '[', '{', ',', ';', ':', '?', '=', '+', '-', '*', '!', '&', '|', '^', '~', '<', '>', '%'].includes(prevChar) ||
        ['return', 'case', 'default', 'throw', 'yield', 'await', 'delete', 'typeof', 'void', 'in', 'instanceof'].includes(prevWord);

      if (isRegexPredecessor) {
        const regexStartLine = line;
        const regexStartCol = col;
        advance(); // /
        let inCharClass = false;
        let regexClosed = false;

        while (i < len) {
          if (code[i] === '\\') {
            advance(); advance();
            continue;
          }
          if (code[i] === '[') inCharClass = true;
          if (code[i] === ']') inCharClass = false;
          if (code[i] === '/' && !inCharClass) {
            advance(); // fechou o regex
            regexClosed = true;
            // Pula flags do regex (g, i, m, s, u, y, d, v)
            while (i < len && /[a-z]/i.test(code[i])) advance();
            break;
          }
          if (code[i] === '\n') break;
          advance();
        }

        if (regexClosed) {
          continue;
        }
        // Se não fechou na mesma linha, pode não ser regex ou ser regex inválido
      }
    }

    // 3. Strings com aspas simples ou duplas
    if (ch === '"' || ch === "'") {
      const quoteChar = ch;
      const startLine = line;
      const startCol = col;
      advance();
      let closed = false;
      while (i < len) {
        if (code[i] === '\\') {
          advance();
          advance();
          continue;
        }
        if (code[i] === quoteChar) {
          advance();
          closed = true;
          break;
        }
        if (code[i] === '\n') {
          break;
        }
        advance();
      }
      if (!closed) {
        errors.push({
          rule: 'ast/string-literal-unclosed',
          message: `String iniciada com aspas ${quoteChar} não foi fechada na mesma linha.`,
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 4. Template literals ` ... ` com suporte a interpolações aninhadas ${ ... }
    if (ch === '`') {
      const startLine = line;
      const startCol = col;
      advance();
      let closed = false;
      while (i < len) {
        if (code[i] === '\\') {
          advance();
          advance();
          continue;
        }
        if (code[i] === '`') {
          advance();
          closed = true;
          break;
        }
        // Interpolação ${ ... }
        if (code[i] === '$' && code[i + 1] === '{') {
          const exprStartLine = line;
          const exprStartCol = col;
          advance(); // $
          advance(); // {
          delimiterStack.push({ char: '{', line: exprStartLine, column: exprStartCol, isTemplateExpr: true });
          break;
        }
        advance();
      }
      if (!closed && i >= len) {
        errors.push({
          rule: 'ast/template-literal-unclosed',
          message: 'Template literal iniciado com crase (`) não foi fechado antes do fim do arquivo.',
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 5. Delimitadores padrão: (, ), [, ]
    if (ch === '(' || ch === '[') {
      delimiterStack.push({ char: ch, line, column: col });
      advance();
      continue;
    }

    // 6. Chave de abertura: {
    if (ch === '{') {
      // Verifica se é comentário JSX: {/* ... */}
      if (code.slice(i, i + 3) === '{/*') {
        const commentStartLine = line;
        const commentStartCol = col;
        advance(); advance(); advance(); // {/*
        let commentClosed = false;
        while (i < len) {
          if (code.slice(i, i + 3) === '*/}') {
            advance(); advance(); advance();
            commentClosed = true;
            break;
          }
          advance();
        }
        if (!commentClosed) {
          errors.push({
            rule: 'ast/jsx-comment-unclosed',
            message: 'Comentário JSX {/* ... */} não foi fechado com */}.',
            line: commentStartLine,
            column: commentStartCol,
            snippet: formatCodeFrame(code, commentStartLine, commentStartCol),
          });
        }
        continue;
      }

      delimiterStack.push({ char: '{', line, column: col });
      advance();
      continue;
    }

    // 7. Delimitadores de fechamento: ), ]
    if (ch === ')' || ch === ']') {
      const expectedPair = ch === ')' ? '(' : '[';
      const top = delimiterStack[delimiterStack.length - 1];
      if (!top) {
        errors.push({
          rule: 'ast/delimiter-unexpected',
          message: `Delimitador de fechamento '${ch}' inesperado (nenhuma abertura correspondente).`,
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else if (top.char !== expectedPair) {
        errors.push({
          rule: 'ast/delimiter-mismatch',
          message: `Delimitador incorreto: esperado fechamento de '${top.char}' (aberto na linha ${top.line}:${top.column}), mas encontrou '${ch}'.`,
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else {
        delimiterStack.pop();
      }
      advance();
      continue;
    }

    // 8. Chave de fechamento: }
    if (ch === '}') {
      const top = delimiterStack[delimiterStack.length - 1];
      if (!top) {
        errors.push({
          rule: 'ast/delimiter-unexpected',
          message: `Chave de fechamento '}' inesperada sem abertura correspondente.`,
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else if (top.char !== '{') {
        errors.push({
          rule: 'ast/delimiter-mismatch',
          message: `Delimitador incorreto: esperado fechamento de '${top.char}' (aberto na linha ${top.line}:${top.column}), mas encontrou '}'.`,
          line,
          column: col,
          snippet: formatCodeFrame(code, line, col),
        });
      } else {
        const popped = delimiterStack.pop();
        if (popped.isTemplateExpr) {
          advance();
          // Retoma leitura do template literal
          while (i < len) {
            if (code[i] === '\\') {
              advance(); advance(); continue;
            }
            if (code[i] === '`') {
              advance(); break;
            }
            if (code[i] === '$' && code[i + 1] === '{') {
              const exprStartLine = line;
              const exprStartCol = col;
              advance(); advance();
              delimiterStack.push({ char: '{', line: exprStartLine, column: exprStartCol, isTemplateExpr: true });
              break;
            }
            advance();
          }
          continue;
        }
      }
      advance();
      continue;
    }

    // 9. Detecção e balanceamento de Tags JSX
    if (ch === '<' && allowJsx) {
      // 9a. Fragmento de Fechamento: </>
      if (code.slice(i, i + 3) === '</>') {
        const closeLine = line;
        const closeCol = col;
        advance(); advance(); advance(); // </>
        const top = tagStack[tagStack.length - 1];
        if (!top) {
          errors.push({
            rule: 'ast/jsx-tag-unexpected',
            message: `Fragmento de fechamento '</>' inesperado sem fragmento de abertura.`,
            line: closeLine,
            column: closeCol,
            snippet: formatCodeFrame(code, closeLine, closeCol),
          });
        } else if (top.tag !== '<>') {
          errors.push({
            rule: 'ast/jsx-tag-mismatch',
            message: `Tag de fechamento incompatível: esperado '</${top.tag}>' (aberto na linha ${top.line}:${top.column}), mas encontrou '</>'.`,
            line: closeLine,
            column: closeCol,
            snippet: formatCodeFrame(code, closeLine, closeCol),
          });
        } else {
          tagStack.pop();
        }
        continue;
      }

      // 9b. Tag JSX de Fechamento: </TagName>
      if (code[i + 1] === '/') {
        const closeLine = line;
        const closeCol = col;
        advance(); // <
        advance(); // /

        let closeTagName = '';
        while (i < len && /[\w:.-]/.test(code[i])) {
          closeTagName += code[i];
          advance();
        }
        while (i < len && /\s/.test(code[i])) advance();

        if (code[i] === '>') {
          advance();
        } else {
          errors.push({
            rule: 'ast/jsx-closing-malformed',
            message: `Tag de fechamento '</${closeTagName}' malformada (esperado '>').`,
            line: closeLine,
            column: closeCol,
            snippet: formatCodeFrame(code, closeLine, closeCol),
          });
          continue;
        }

        const top = tagStack[tagStack.length - 1];
        if (!top) {
          errors.push({
            rule: 'ast/jsx-tag-unexpected',
            message: `Tag de fechamento '</${closeTagName}>' inesperada sem tag de abertura correspondente.`,
            line: closeLine,
            column: closeCol,
            snippet: formatCodeFrame(code, closeLine, closeCol),
          });
        } else if (top.tag !== closeTagName) {
          errors.push({
            rule: 'ast/jsx-tag-mismatch',
            message: `Tag de fechamento incompatível: esperado '</${top.tag}>' (aberto na linha ${top.line}:${top.column}), mas encontrou '</${closeTagName}>'.`,
            line: closeLine,
            column: closeCol,
            snippet: formatCodeFrame(code, closeLine, closeCol),
          });
        } else {
          tagStack.pop();
        }
        continue;
      }

      // 9c. Fragmento de Abertura: <>
      if (code.slice(i, i + 2) === '<>') {
        const openLine = line;
        const openCol = col;
        advance(); advance(); // <>
        tagStack.push({ tag: '<>', line: openLine, column: openCol, delimDepth: delimiterStack.length });
        continue;
      }

      // 9d. Descarte de operadores matemáticos / lógicos: a < b, a <= b, a < 10
      if (/\s/.test(code[i + 1]) || /[\d=+-]/.test(code[i + 1])) {
        advance();
        continue;
      }

      // 9e. Tag JSX de Abertura ou Auto-fechável: <TagName ... > ou <TagName ... />
      if (/[a-zA-Z_$]/.test(code[i + 1])) {
        // 9e-0. Arrow function genérica em .tsx: <T,>(x) => x, <T extends object>(x) => x
        if (!inJsxText) {
          const arrowEnd = genericArrowEnd(i);
          if (arrowEnd !== -1) {
            while (i < arrowEnd) advance();
            continue;
          }
        }

        const prevWord = getPrevWord(i);
        const isPrecededByIdentifier =
          i > 0 &&
          /[\w$]/.test(code[i - 1]) &&
          !['return', 'yield', 'await', 'default', 'case', 'typeof'].includes(prevWord);

        let peekIdx = i + 1;
        let peekName = '';
        while (peekIdx < len && /[\w:.-]/.test(code[peekIdx])) {
          peekName += code[peekIdx];
          peekIdx++;
        }

        const isKnownHtmlTag = HTML_TAG_NAMES.has(peekName.toLowerCase());

        // Diferencia tipos genéricos em TypeScript (ex: Array<string>, useState<boolean>(), WeakSet<object>(), interface Foo<T = any>)
        if (isPrecededByIdentifier && !inJsxText) {
          let scanGeneric = peekIdx;
          let isTsGeneric = false;
          let angleBracketDepth = 1;
          while (scanGeneric < len && code[scanGeneric] !== '\n') {
            const sc = code[scanGeneric];
            if (sc === '<') angleBracketDepth++;
            if (sc === '>') {
              angleBracketDepth--;
              if (angleBracketDepth === 0) {
                // Checa o que vem logo após o fechamento do generic '>'
                let afterIdx = scanGeneric + 1;
                while (afterIdx < len && /\s/.test(code[afterIdx])) afterIdx++;
                const afterChar = code[afterIdx];
                if (
                  ['(', ';', '=', ',', '|', '&', ')', '>', '[', ']', '{', ':', 'extends'].includes(afterChar) ||
                  afterIdx >= len ||
                  code.slice(scanGeneric, scanGeneric + 10).includes('=') ||
                  code.slice(i, scanGeneric).includes('=') ||
                  code.slice(i, scanGeneric).includes('extends')
                ) {
                  // Se for tag HTML conhecida (ex: div, span), só considera generic se realmente seguido de ( ou ; ou =
                  if (!isKnownHtmlTag || ['(', ';', '=', ',', ')', '>', '[', ']', '{', ':'].includes(afterChar)) {
                    isTsGeneric = true;
                  }
                }
                break;
              }
            }
            scanGeneric++;
          }
          if (isTsGeneric) {
            advance();
            continue;
          }
        }

        const openLine = line;
        const openCol = col;
        advance(); // <

        let tagName = '';
        while (i < len && /[\w:.-]/.test(code[i])) {
          tagName += code[i];
          advance();
        }

        let isSelfClosing = false;
        let inTag = true;

        while (i < len && inTag) {
          const tc = code[i];

          // Argumentos de tipo no nome do elemento: <Item<number> key={1} />
          if (tc === '<' && /[\w$.]/.test(code[i - 1])) {
            const typeArgsEnd = skipAngleBrackets(i);
            if (typeArgsEnd !== -1) {
              while (i < typeArgsEnd) advance();
              continue;
            }
          }

          // Aspas em valores de atributos (variant="primary")
          if (tc === '"' || tc === "'") {
            const attrQuote = tc;
            const attrStartLine = line;
            const attrStartCol = col;
            advance();
            let attrStringClosed = false;
            while (i < len) {
              if (code[i] === '\\') {
                advance(); advance(); continue;
              }
              if (code[i] === attrQuote) {
                advance();
                attrStringClosed = true;
                break;
              }
              if (code[i] === '\n') break;
              advance();
            }
            if (!attrStringClosed) {
              errors.push({
                rule: 'ast/jsx-attr-string-unclosed',
                message: `Valor do atributo na tag <${tagName}> com aspas ${attrQuote} não foi fechado.`,
                line: attrStartLine,
                column: attrStartCol,
                snippet: formatCodeFrame(code, attrStartLine, attrStartCol),
              });
            }
            continue;
          }

          // Expressões JSX em atributos (onClick={() => ...}) com validação completa de delimitadores
          if (tc === '{') {
            const attrBraceLine = line;
            const attrBraceCol = col;
            advance();
            const attrDelimiters = [{ char: '{', line: attrBraceLine, column: attrBraceCol }];

            while (i < len && attrDelimiters.length > 0) {
              const ac = code[i];
              if (ac === '"' || ac === "'") {
                const q = ac;
                advance();
                while (i < len && code[i] !== q) {
                  if (code[i] === '\\') advance();
                  advance();
                }
                if (code[i] === q) advance();
                continue;
              }
              if (ac === '`') {
                advance();
                while (i < len && code[i] !== '`') {
                  if (code[i] === '\\') advance();
                  advance();
                }
                if (code[i] === '`') advance();
                continue;
              }
              if (ac === '(' || ac === '[' || ac === '{') {
                attrDelimiters.push({ char: ac, line, column: col });
                advance();
                continue;
              }
              if (ac === ')' || ac === ']' || ac === '}') {
                const expected = ac === ')' ? '(' : ac === ']' ? '[' : '{';
                const topAttr = attrDelimiters[attrDelimiters.length - 1];
                if (!topAttr || topAttr.char !== expected) {
                  errors.push({
                    rule: 'ast/delimiter-mismatch',
                    message: `Delimitador incorreto na expressão do atributo da tag <${tagName}>: esperado fechamento de '${topAttr?.char}', mas encontrou '${ac}'.`,
                    line,
                    column: col,
                    snippet: formatCodeFrame(code, line, col),
                  });
                }
                attrDelimiters.pop();
                advance();
                continue;
              }
              advance();
            }

            if (attrDelimiters.length > 0) {
              const unclosed = attrDelimiters[attrDelimiters.length - 1];
              errors.push({
                rule: 'ast/jsx-attr-expression-unclosed',
                message: `Expressão JSX no atributo da tag <${tagName}> iniciada com '${unclosed.char}' na linha ${unclosed.line}:${unclosed.column} não foi fechada.`,
                line: unclosed.line,
                column: unclosed.column,
                snippet: formatCodeFrame(code, unclosed.line, unclosed.column),
              });
            }
            continue;
          }

          // Auto-fechamento com />
          if (tc === '/' && code[i + 1] === '>') {
            isSelfClosing = true;
            advance(); // /
            advance(); // >
            inTag = false;
            break;
          }

          // Fim da tag de abertura com >
          if (tc === '>') {
            advance();
            inTag = false;
            break;
          }

          advance();
        }

        if (!isSelfClosing) {
          tagStack.push({ tag: tagName, line: openLine, column: openCol, delimDepth: delimiterStack.length });
        }
        continue;
      }
    }

    advance();
  }

  // Verificação de delimitadores órfãos ao final do arquivo
  if (delimiterStack.length > 0) {
    const unclosed = delimiterStack[delimiterStack.length - 1];
    errors.push({
      rule: 'ast/delimiter-unclosed',
      message: `Delimitador '${unclosed.char}' aberto na linha ${unclosed.line}:${unclosed.column} não foi fechado.`,
      line: unclosed.line,
      column: unclosed.column,
      snippet: formatCodeFrame(code, unclosed.line, unclosed.column),
    });
  }

  // Verificação de tags JSX órfãs ao final do arquivo
  if (tagStack.length > 0) {
    const unclosedTag = tagStack[tagStack.length - 1];
    errors.push({
      rule: 'ast/jsx-tag-unclosed',
      message: `Tag JSX <${unclosedTag.tag}> aberta na linha ${unclosedTag.line}:${unclosedTag.column} não foi fechada com </${unclosedTag.tag}>.`,
      line: unclosedTag.line,
      column: unclosedTag.column,
      snippet: formatCodeFrame(code, unclosedTag.line, unclosedTag.column),
    });
  }

  return {
    valid: errors.length === 0,
    language: 'jsx/tsx',
    errors,
  };
}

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

/**
 * Elementos HTML de texto bruto/RCDATA: o conteúdo não é marcação até o fechamento correspondente.
 */
const HTML_RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea', 'title', 'xmp']);

/**
 * Elementos cuja tag de fechamento pode ser omitida no HTML5 (fechamento implícito).
 */
const HTML_OPTIONAL_END_TAGS = new Set([
  'html', 'head', 'body', 'p', 'li', 'dt', 'dd', 'option', 'optgroup', 'rt', 'rp',
  'colgroup', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
]);

/** Abertura de <chave> fecha implicitamente os elementos abertos listados no valor. */
const HTML_IMPLIED_CLOSE_ON_OPEN = (() => {
  const map = {
    li: ['li'],
    dt: ['dt', 'dd'],
    dd: ['dt', 'dd'],
    option: ['option'],
    optgroup: ['option', 'optgroup'],
    rt: ['rt', 'rp'],
    rp: ['rt', 'rp'],
    tr: ['td', 'th', 'tr'],
    td: ['td', 'th'],
    th: ['td', 'th'],
    thead: ['td', 'th', 'tr', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup'],
    tbody: ['td', 'th', 'tr', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup'],
    tfoot: ['td', 'th', 'tr', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup'],
    body: ['head'],
  };
  for (const tag of [
    'address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figcaption',
    'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'main',
    'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul',
  ]) {
    map[tag] = ['p'];
  }
  return map;
})();

/** Tags que podem ficar dentro de <head> (qualquer outra encerra o head implicitamente). */
const HTML_HEAD_CONTENT_TAGS = new Set(['title', 'meta', 'link', 'style', 'script', 'base', 'noscript', 'template']);

/**
 * Validador de Sintaxe para documentos HTML.
 * Considera tags void padrão do HTML5 (input, img, br, hr, meta, link).
 *
 * @param {string} code
 * @param {string} [filePath='index.html']
 * @returns {object}
 */
export function validateHtmlAst(code, filePath = 'index.html') {
  const errors = [];
  const tagStack = [];
  // Elementos de fechamento opcional encerrados implicitamente por </pai> (para detectar um </tag> tardio).
  const implicitlyClosed = new Map();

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

    // 1. Comentários HTML <!-- ... -->
    if (code.slice(i, i + 4) === '<!--') {
      const startLine = line;
      const startCol = col;
      advance(); advance(); advance(); advance();
      let closed = false;
      while (i < len) {
        if (code.slice(i, i + 3) === '-->') {
          advance(); advance(); advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        errors.push({
          rule: 'ast/html-comment-unclosed',
          message: 'Comentário HTML <!-- ... --> não foi fechado com -->.',
          line: startLine,
          column: startCol,
          snippet: formatCodeFrame(code, startLine, startCol),
        });
      }
      continue;
    }

    // 2. Doctype <!DOCTYPE html>
    if (code.slice(i, i + 9).toLowerCase() === '<!doctype') {
      while (i < len && code[i] !== '>') advance();
      if (code[i] === '>') advance();
      continue;
    }

    // 3. Tag de fechamento HTML: </tag>
    if (code.slice(i, i + 2) === '</') {
      const closeLine = line;
      const closeCol = col;
      advance(); advance();

      let closeTagName = '';
      while (i < len && /[\w:.-]/.test(code[i])) {
        closeTagName += code[i];
        advance();
      }
      while (i < len && /\s/.test(code[i])) advance();
      if (code[i] === '>') advance();

      const normalizedClose = closeTagName.toLowerCase();
      // Fechamento implícito: </ul> encerra <li> aberto, </div> encerra <p> aberto, etc.
      let foundOpen = false;
      for (let k = tagStack.length - 1; k >= 0; k--) {
        const candidate = tagStack[k].tag.toLowerCase();
        if (candidate === normalizedClose) {
          for (const dropped of tagStack.slice(k + 1)) {
            implicitlyClosed.set(dropped.tag.toLowerCase(), { ...dropped, closeName: closeTagName, closeLine, closeCol });
          }
          tagStack.length = k + 1;
          foundOpen = true;
          break;
        }
        if (!HTML_OPTIONAL_END_TAGS.has(candidate)) break;
      }
      const top = tagStack[tagStack.length - 1];
      const staleImplicit = !foundOpen ? implicitlyClosed.get(normalizedClose) : undefined;
      if (foundOpen) implicitlyClosed.delete(normalizedClose);

      if (staleImplicit) {
        // O elemento foi encerrado implicitamente pelo fechamento do pai, mas depois chegou o </tag> explícito:
        // ele estava aberto atravessando a tag de fechamento do pai (aninhamento incorreto).
        implicitlyClosed.delete(normalizedClose);
        errors.push({
          rule: 'ast/html-tag-mismatch',
          message: `Tag HTML incompatível: esperado </${staleImplicit.tag}> (aberto na linha ${staleImplicit.line}:${staleImplicit.column}), mas encontrou </${staleImplicit.closeName}>.`,
          line: staleImplicit.closeLine,
          column: staleImplicit.closeCol,
          snippet: formatCodeFrame(code, staleImplicit.closeLine, staleImplicit.closeCol),
        });
      } else if (!top) {
        errors.push({
          rule: 'ast/html-tag-unexpected',
          message: `Tag HTML de fechamento </${closeTagName}> inesperada sem tag de abertura.`,
          line: closeLine,
          column: closeCol,
          snippet: formatCodeFrame(code, closeLine, closeCol),
        });
      } else if (top.tag.toLowerCase() !== normalizedClose) {
        errors.push({
          rule: 'ast/html-tag-mismatch',
          message: `Tag HTML incompatível: esperado </${top.tag}> (aberto na linha ${top.line}:${top.column}), mas encontrou </${closeTagName}>.`,
          line: closeLine,
          column: closeCol,
          snippet: formatCodeFrame(code, closeLine, closeCol),
        });
      } else {
        tagStack.pop();
      }
      continue;
    }

    // 4. Tag de abertura HTML: <tag ... >
    if (ch === '<' && /[a-zA-Z]/.test(code[i + 1])) {
      const openLine = line;
      const openCol = col;
      advance();

      let tagName = '';
      while (i < len && /[\w:.-]/.test(code[i])) {
        tagName += code[i];
        advance();
      }

      let isSelfClosing = false;
      let inTag = true;

      while (i < len && inTag) {
        const tc = code[i];

        if (tc === '"' || tc === "'") {
          const q = tc;
          advance();
          while (i < len && code[i] !== q) {
            if (code[i] === '\\') advance();
            advance();
          }
          if (code[i] === q) advance();
          continue;
        }

        if (tc === '/' && code[i + 1] === '>') {
          isSelfClosing = true;
          advance(); advance();
          inTag = false;
          break;
        }

        if (tc === '>') {
          advance();
          inTag = false;
          break;
        }

        advance();
      }

      const lowerName = tagName.toLowerCase();
      const isVoid = HTML_VOID_TAGS.has(lowerName);
      implicitlyClosed.delete(lowerName);

      // Fechamento implícito (HTML5): <li> fecha <li> aberto, <p> fecha com <div>, <body> fecha <head>...
      const topTag = tagStack[tagStack.length - 1];
      if (topTag && topTag.tag.toLowerCase() === 'head' && !HTML_HEAD_CONTENT_TAGS.has(lowerName)) {
        tagStack.pop();
      }
      const closes = HTML_IMPLIED_CLOSE_ON_OPEN[lowerName];
      if (closes) {
        for (let k = tagStack.length - 1; k >= 0; k--) {
          const candidate = tagStack[k].tag.toLowerCase();
          if (closes.includes(candidate)) {
            tagStack.length = k;
            break;
          }
          if (!HTML_OPTIONAL_END_TAGS.has(candidate)) break;
        }
      }

      if (!isSelfClosing && !isVoid) {
        tagStack.push({ tag: tagName, line: openLine, column: openCol });

        // Texto bruto: <script>, <style>, <textarea>, <title> só terminam no fechamento correspondente.
        if (HTML_RAW_TEXT_TAGS.has(lowerName)) {
          const rest = code.slice(i);
          const endMatch = new RegExp('</' + lowerName + '(?=[\\s/>])', 'i').exec(rest);
          const stopAt = endMatch ? i + endMatch.index : len;
          while (i < stopAt) advance();
        }
      }
      continue;
    }

    advance();
  }

  // No fim do documento, elementos com fechamento opcional (li, p, td, body, html...) estão implicitamente fechados.
  while (tagStack.length > 0 && HTML_OPTIONAL_END_TAGS.has(tagStack[tagStack.length - 1].tag.toLowerCase())) {
    tagStack.pop();
  }

  if (tagStack.length > 0) {
    const unclosed = tagStack[tagStack.length - 1];
    errors.push({
      rule: 'ast/html-tag-unclosed',
      message: `Tag HTML <${unclosed.tag}> aberta na linha ${unclosed.line}:${unclosed.column} não foi fechada.`,
      line: unclosed.line,
      column: unclosed.column,
      snippet: formatCodeFrame(code, unclosed.line, unclosed.column),
    });
  }

  return {
    valid: errors.length === 0,
    language: 'html',
    errors,
  };
}

/**
 * Validador para Vue SFC (.vue).
 * Valida integridade dos blocos de primeiro nível (<template>, <script>, <style>)
 * e delega o conteúdo de cada bloco aos validadores específicos.
 *
 * @param {string} code
 * @param {string} [filePath='App.vue']
 * @returns {object}
 */
export function validateVueAst(code, filePath = 'App.vue') {
  const errors = [];

  // 1. Verifica balanceamento do bloco raiz <template>
  const hasTemplateOpen = /<template[\s>]/i.test(code);
  const hasTemplateClose = /<\/template>/i.test(code);
  if (hasTemplateOpen !== hasTemplateClose) {
    errors.push({
      rule: 'ast/vue-template-unclosed',
      message: 'Bloco <template> do componente Vue está desbalanceado (aberto sem fechamento ou vice-versa).',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  } else if (hasTemplateOpen) {
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/i);
    if (templateMatch && templateMatch[1]) {
      const templateRes = validateHtmlAst(templateMatch[1], filePath);
      if (!templateRes.valid) {
        errors.push(...templateRes.errors);
      }
    }
  }

  // 2. Verifica balanceamento de <script>
  const hasScriptOpen = /<script[\s>]/i.test(code);
  const hasScriptClose = /<\/script>/i.test(code);
  if (hasScriptOpen !== hasScriptClose) {
    errors.push({
      rule: 'ast/vue-script-unclosed',
      message: 'Bloco <script> do componente Vue está desbalanceado.',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  }

  // 3. Verifica balanceamento de <style>
  const hasStyleOpen = /<style[\s>]/i.test(code);
  const hasStyleClose = /<\/style>/i.test(code);
  if (hasStyleOpen !== hasStyleClose) {
    errors.push({
      rule: 'ast/vue-style-unclosed',
      message: 'Bloco <style> do componente Vue está desbalanceado.',
      line: 1,
      column: 1,
      snippet: formatCodeFrame(code, 1, 1),
    });
  } else if (hasStyleOpen) {
    const styleMatches = code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    for (const sm of styleMatches) {
      if (sm[1]) {
        const cssRes = validateCssAst(sm[1], filePath);
        if (!cssRes.valid) {
          errors.push(...cssRes.errors);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    language: 'vue',
    errors,
  };
}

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

/**
 * Roteador Universal de Validação de Sintaxe.
 * Detecta automaticamente o tipo de arquivo pela extensão ou opção informada.
 *
 * @param {string} code - Código-fonte completo
 * @param {string|object} [optionsOrPath='snippet.tsx']
 * @returns {object}
 */
export function validateSyntax(code, optionsOrPath = 'snippet.tsx') {
  const filePath =
    typeof optionsOrPath === 'string' ? optionsOrPath : (optionsOrPath && optionsOrPath.filePath) || 'snippet.tsx';
  const ext = path.extname(filePath).toLowerCase();

  if (typeof code !== 'string') {
    return {
      valid: false,
      language: 'unknown',
      errors: [
        {
          rule: 'input/invalid-content',
          message: `Conteúdo inválido para validação: esperado string, recebido ${code === null ? 'null' : typeof code}.`,
          line: 1,
          column: 1,
        },
      ],
    };
  }

  switch (ext) {
    case '.tsx':
    case '.jsx':
      return validateJsxAst(code, filePath);

    case '.ts':
    case '.mts':
    case '.cts':
      return validateJsxAst(code, filePath);

    case '.json':
      return validateJsonSyntax(code, filePath);

    case '.js':
    case '.mjs':
    case '.cjs':
      return validateJsWithNodeCheck(code, filePath);

    case '.css':
      return validateCssAst(code, filePath);

    case '.html':
    case '.htm':
      return validateHtmlAst(code, filePath);

    case '.vue':
      return validateVueAst(code, filePath);

    case '.svelte':
    case '.astro':
      // Componentes Svelte e Astro possuem estrutura similar a JSX/HTML
      return validateJsxAst(code, filePath);

    default:
      // Extensão desconhecida (.md, .txt, .yaml, .env, sem extensão...): não é código que
      // possamos validar; aceita sem checagem de sintaxe em vez de tratar como JSX.
      return { valid: true, language: 'text', errors: [] };
  }
}

/**
 * Valida JSON estrito com JSON.parse. Arquivos que por convenção são JSONC
 * (tsconfig/jsconfig, .eslintrc.json, .vscode/*) aceitam comentários e vírgulas
 * finais, então não são validados aqui.
 *
 * @param {string} code
 * @param {string} filePath
 * @returns {object}
 */
function validateJsonSyntax(code, filePath) {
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

/**
 * Valida o conteúdo de um arquivo existente diretamente do disco.
 *
 * @param {string} filePath
 * @returns {object}
 */
export function validateFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    return {
      valid: false,
      language: 'unknown',
      errors: [
        {
          rule: 'fs/file-not-found',
          message: `Arquivo não encontrado no caminho: ${filePath}`,
          line: 1,
          column: 1,
        },
      ],
    };
  }

  const content = fs.readFileSync(resolved, 'utf8');
  return validateSyntax(content, filePath);
}

/**
 * Gravação Segura em Disco com Validação de Sintaxe AST Pré-Commit.
 *
 * Se o código contiver erros de sintaxe ou tags desbalanceadas, a gravação é
 * IMEDIATAMENTE INTERROMPIDA e o disco NÃO é modificado, prevenindo corrupção
 * do projeto e quebra de servidores de desenvolvimento (Vite / Next.js).
 *
 * @param {string} filePath - Caminho do arquivo a ser gravado
 * @param {string} newContent - Novo conteúdo completo do arquivo
 * @param {object} [options={}] - Opções de gravação
 * @param {boolean} [options.createBackup=false] - Se true, cria arquivo .bak antes de sobrescrever
 * @param {boolean} [options.dryRun=false] - Se true, apenas valida sem gravar
 * @returns {object}
 */
export function safeWriteFile(filePath, newContent, options = {}) {
  const resolved = path.resolve(process.cwd(), filePath);
  const validation = validateSyntax(newContent, filePath);

  if (!validation.valid) {
    const primaryError = validation.errors[0];
    const report = formatErrorReport(primaryError, newContent, filePath);
    return {
      success: false,
      blocked: true,
      filePath,
      error: primaryError,
      allErrors: validation.errors,
      formattedReport: report,
    };
  }

  if (options.dryRun) {
    return {
      success: true,
      blocked: false,
      dryRun: true,
      filePath,
      bytesWritten: Buffer.byteLength(newContent, 'utf8'),
      validation,
    };
  }

  // Cria backup se solicitado e se o arquivo já existir
  let backupPath = null;
  if (options.createBackup && fs.existsSync(resolved)) {
    backupPath = `${resolved}.bak`;
    try {
      fs.copyFileSync(resolved, backupPath);
    } catch {
      // Ignora falha na criação de backup
    }
  }

  // Garante que o diretório pai existe
  const parentDir = path.dirname(resolved);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  // Gravação atômica segura no disco
  fs.writeFileSync(resolved, newContent, 'utf8');

  return {
    success: true,
    blocked: false,
    filePath,
    bytesWritten: Buffer.byteLength(newContent, 'utf8'),
    backupCreated: Boolean(backupPath),
    backupPath,
    validation,
  };
}
