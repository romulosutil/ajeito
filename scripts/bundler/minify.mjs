/**
 * Ajeito Bundler — compactação zero-dependências de JS e minificação de CSS do Shadow Host.
 * Remove comentários, linhas em branco e indentação fora de strings, templates e regex,
 * mantendo nomes de identificadores intactos e comportamento em runtime idêntico.
 */

import { MASK_CMT, MASK_STR, maskProtectedRegions } from './mask.mjs';

const TOKEN_MERGE_CHAR = /[\w$+\-/]/;

/**
 * Remove comentários JS (`// ...` e `/* ... *\/`), linhas em branco e espaços à esquerda/direita
 * fora de regiões protegidas (strings, templates literais e regex literais).
 * Preserva integralmente o texto multilinha dentro de template literals.
 */
export function compactJs(code) {
  if (!code) return '';

  // Passo 1: remove comentários preservando ASI (quebras de linha em blocos multilinha)
  // e separação de tokens adjacentes em blocos inline (`return/*c*/x` -> `return x`).
  const maskedForComments = maskProtectedRegions(code);
  const n = code.length;
  let noComments = '';
  let i = 0;

  while (i < n) {
    if (maskedForComments[i] === MASK_CMT) {
      if (code[i] === '/' && code[i + 1] === '/') {
        let j = i + 2;
        while (j < n && code[j] !== '\n' && code[j] !== '\r') j++;
        i = j;
        continue;
      }
      if (code[i] === '/' && code[i + 1] === '*') {
        const close = code.indexOf('*/', i + 2);
        const j = close === -1 ? n : close + 2;
        const commentText = code.slice(i, j);
        if (commentText.includes('\n')) {
          noComments += '\n';
        } else {
          const prevChar = noComments[noComments.length - 1] || '';
          const nextChar = code[j] || '';
          if (TOKEN_MERGE_CHAR.test(prevChar) && TOKEN_MERGE_CHAR.test(nextChar)) {
            noComments += ' ';
          }
        }
        i = j;
        continue;
      }
    }
    noComments += code[i];
    i++;
  }

  // Passo 2: remove indentação, espaços finais e linhas em branco fora de texto de template literal.
  const masked = maskProtectedRegions(noComments);
  const m = noComments.length;
  let out = '';
  let inTemplateText = false;
  let braceDepth = 0;
  const templateStack = [];
  let atLineStart = true;

  i = 0;
  while (i < m) {
    const c = noComments[i];

    if (inTemplateText) {
      if (c === '\\' && i + 1 < m) {
        out += c + noComments[i + 1];
        i += 2;
        continue;
      }
      if (c === '`') {
        out += c;
        inTemplateText = false;
        atLineStart = false;
        i++;
        continue;
      }
      if (c === '$' && noComments[i + 1] === '{') {
        out += '${';
        templateStack.push(braceDepth);
        braceDepth = 0;
        inTemplateText = false;
        atLineStart = false;
        i += 2;
        continue;
      }
      out += c;
      i++;
      continue;
    }

    if (c === '\r') {
      i++;
      continue;
    }

    if (c === '\n') {
      // Continuação de string com `\` no fim da linha: preserva a quebra e os espaços seguintes.
      if (i > 0 && masked[i - 1] === MASK_STR && out.endsWith('\\')) {
        out += '\n';
        i++;
        continue;
      }
      if (!atLineStart) {
        let trimEnd = out.length;
        while (trimEnd > 0 && (out[trimEnd - 1] === ' ' || out[trimEnd - 1] === '\t')) {
          trimEnd--;
        }
        if (trimEnd !== out.length) out = out.slice(0, trimEnd);
        out += '\n';
        atLineStart = true;
      }
      i++;
      continue;
    }

    if (atLineStart && (c === ' ' || c === '\t')) {
      i++;
      continue;
    }

    atLineStart = false;

    if (masked[i] !== MASK_STR) {
      if (c === '`') {
        inTemplateText = true;
      } else if (c === '{') {
        braceDepth++;
      } else if (c === '}') {
        if (braceDepth === 0 && templateStack.length > 0) {
          braceDepth = templateStack.pop();
          inTemplateText = true;
        } else if (braceDepth > 0) {
          braceDepth--;
        }
      }
    }

    out += c;
    i++;
  }

  return out.replace(/[ \t\n]+$/, '');
}

/**
 * Minifica CSS removendo comentários `/* ... *\/`, indentação e espaços redundantes,
 * preservando strings com aspas, espaçamento de operadores em `calc()`, propriedades
 * customizadas e o `\n` inicial esperado por `part.slice(1)` em `shadow-host/styles.ts`.
 */
export function minifyCss(css) {
  if (!css) return '';

  const hadLeadingNewline = css.startsWith('\n') || css.startsWith('\r\n');
  const n = css.length;

  // Passo 1: remove comentários e colapsa sequências de whitespace fora de strings com aspas.
  const parts = [];
  let pendingSpace = false;
  let i = 0;

  while (i < n) {
    const c = css[i];

    // String com aspas simples ou duplas: preserva literalmente
    if (c === '"' || c === "'") {
      if (pendingSpace && parts.length > 0) parts.push(' ');
      pendingSpace = false;
      let j = i + 1;
      while (j < n && css[j] !== c) {
        j += css[j] === '\\' ? 2 : 1;
      }
      if (j < n) j++;
      parts.push({ quoted: css.slice(i, j) });
      i = j;
      continue;
    }

    // Comentário CSS /* ... */
    if (c === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      i = close === -1 ? n : close + 2;
      pendingSpace = true;
      continue;
    }

    // Qualquer whitespace fora de string vira no máximo um espaço
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f') {
      pendingSpace = true;
      i++;
      continue;
    }

    if (pendingSpace && parts.length > 0) parts.push(' ');
    pendingSpace = false;

    let j = i + 1;
    while (j < n) {
      const ch = css[j];
      if (
        ch === '"' ||
        ch === "'" ||
        ch === ' ' ||
        ch === '\t' ||
        ch === '\n' ||
        ch === '\r' ||
        ch === '\f' ||
        (ch === '/' && css[j + 1] === '*')
      ) {
        break;
      }
      j++;
    }
    parts.push(css.slice(i, j));
    i = j;
  }

  // Passo 2: remove espaços redundantes apenas nos segmentos fora de strings com aspas.
  // Nunca remove espaço antes de `:` (preserva `a :hover`) nem ao redor de `+`, `-`, `*`, `/`
  // (preserva operadores em `calc(100vw - 16px)` e `calc(-1 * var(...))`).
  let out = '';
  for (let k = 0; k < parts.length; k++) {
    const token = parts[k];
    if (typeof token !== 'string') {
      out += token.quoted;
      continue;
    }
    if (token === ' ') {
      const prev = out[out.length - 1] || '';
      const nextToken = parts[k + 1];
      const next = typeof nextToken === 'string' ? nextToken[0] || '' : nextToken ? nextToken.quoted[0] : '';
      if (
        prev === '{' ||
        prev === '}' ||
        prev === ';' ||
        prev === ',' ||
        prev === ':' ||
        prev === '>' ||
        prev === '~' ||
        prev === '(' ||
        next === '{' ||
        next === '}' ||
        next === ';' ||
        next === ',' ||
        next === '>' ||
        next === '~' ||
        next === ')'
      ) {
        continue;
      }
      out += ' ';
      continue;
    }
    out += token;
  }

  const trimmed = out.trim();
  return hadLeadingNewline ? `\n${trimmed}` : trimmed;
}

const SHADOW_HOST_STYLE_FILE_RE = /(?:^|\/)shadow-host\/styles-[^/]+\.ts$/;

/**
 * Minifica os template literals CSS exportados pelos arquivos `src-canvas/ui/shadow-host/styles-*.ts`
 * durante o bundling. Módulos comuns retornam inalterados.
 */
export function minifyShadowHostStyles(code, filePath) {
  const normalized = String(filePath || '').replace(/\\/g, '/');
  if (!SHADOW_HOST_STYLE_FILE_RE.test(normalized)) {
    return code;
  }

  const masked = maskProtectedRegions(code);
  const n = code.length;
  let out = '';
  let i = 0;

  while (i < n) {
    if (code[i] === '`' && masked[i] !== MASK_CMT && masked[i] !== MASK_STR) {
      let j = i + 1;
      let hasInterpolation = false;
      while (j < n) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === '$' && code[j + 1] === '{') {
          hasInterpolation = true;
          break;
        }
        if (code[j] === '`') {
          break;
        }
        j++;
      }
      if (!hasInterpolation && j < n && code[j] === '`') {
        const inner = code.slice(i + 1, j);
        out += '`' + minifyCss(inner) + '`';
        i = j + 1;
        continue;
      }
    }
    out += code[i];
    i++;
  }

  return out;
}
