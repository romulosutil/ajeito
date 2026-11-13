/**
 * Ajeito AST Validator — validador de JSX/TSX/TS/Svelte/Astro (tags, delimitadores, strings, templates).
 */

import { formatCodeFrame } from './report.mjs';
import { HTML_TAG_NAMES } from './constants.mjs';
import {
  getPrevWord as scanPrevWord,
  skipAngleBrackets as scanAngleBrackets,
  genericArrowEnd as scanGenericArrowEnd,
} from './jsx-scan.mjs';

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

  // Helpers de varredura puros vivem em ./jsx-scan.mjs; aqui apenas fixam o `code` corrente.
  const getPrevWord = (idx) => scanPrevWord(code, idx);
  const skipAngleBrackets = (start) => scanAngleBrackets(code, start);
  const genericArrowEnd = (start) => scanGenericArrowEnd(code, start);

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
