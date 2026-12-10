/**
 * Helper compartilhado de extração balanceada de blocos/funções/métodos do bundle
 * (`scripts/ajeito-canvas.js`), independente de indentação, comentários ou banners.
 * Usa `maskProtectedRegions` para ignorar chaves/parênteses dentro de strings, templates,
 * comentários e literais de regex.
 */

import { maskProtectedRegions } from '../../scripts/bundler/mask.mjs';

let cachedCode = null;
let cachedMasked = null;

function getMasked(code) {
  if (code !== cachedCode) {
    cachedCode = code;
    cachedMasked = maskProtectedRegions(code);
  }
  return cachedMasked;
}

function findMatchingDelim(masked, openIdx, openChar, closeChar) {
  let depth = 0;
  for (let i = openIdx; i < masked.length; i++) {
    const c = masked[i];
    if (c === openChar) depth++;
    else if (c === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Extrai um bloco `{ ... }` balanceado a partir de um cabeçalho (regex).
 * Se o cabeçalho contiver ou preceder uma lista de parâmetros `(...)`, atravessa os
 * parênteses balanceados antes de procurar a chave `{` do corpo (evitando confundir
 * parâmetros default como `options = {}` com o início do corpo).
 */
export function extractBlock(code, headerRegex, fromIndex = 0) {
  const masked = getMasked(code);
  const flags = headerRegex.flags.replace(/[gy]/g, '');
  const re = new RegExp(headerRegex.source, flags.includes('m') ? flags : flags + 'm');
  const slice = masked.slice(fromIndex);
  const m = re.exec(slice);
  if (!m) {
    throw new Error(`Cabeçalho não encontrado no bundle: ${headerRegex}`);
  }

  const start = fromIndex + m.index;
  const matchEnd = start + m[0].length;
  let searchPos = matchEnd;

  // Se o cabeçalho terminou em `(`, ou se há `(` dentro do cabeçalho sem fechar,
  // avança até o `)` correspondente antes de procurar o `{` do corpo.
  const openParen = masked.indexOf('(', start);
  const openBraceInMatch = masked.indexOf('{', start);
  if (openParen !== -1 && openParen < matchEnd && (openBraceInMatch === -1 || openParen < openBraceInMatch)) {
    const closeParen = findMatchingDelim(masked, openParen, '(', ')');
    if (closeParen === -1) {
      throw new Error(`Parêntese não fechado para cabeçalho: ${headerRegex}`);
    }
    searchPos = closeParen + 1;
  } else if (m[0].endsWith('{')) {
    searchPos = matchEnd - 1;
  }

  const openBrace = masked.indexOf('{', searchPos);
  if (openBrace === -1) {
    throw new Error(`Abertura '{' não encontrada para cabeçalho: ${headerRegex}`);
  }

  const closeBrace = findMatchingDelim(masked, openBrace, '{', '}');
  if (closeBrace === -1) {
    throw new Error(`Fechamento '}' não encontrado para cabeçalho: ${headerRegex}`);
  }

  return code.slice(start, closeBrace + 1).trim();
}

/** Extrai uma declaração `function <name>(...) { ... }` balanceada do bundle. */
export function extractFunction(code, name, fromIndex = 0) {
  return extractBlock(code, new RegExp(`^[ \\t]*(?:async\\s+)?function\\s+${name}\\s*\\(`), fromIndex);
}

/** Extrai um método de classe `(?:static )?(?:async )?<name>(...) { ... }` balanceado do bundle. */
export function extractMethod(code, name, fromIndex = 0) {
  return extractBlock(code, new RegExp(`^[ \\t]*(?:static\\s+)?(?:async\\s+)?${name}\\s*\\(`), fromIndex);
}

/** Extrai uma declaração `const <name> = { ... };` balanceada do bundle. */
export function extractConstObject(code, name, fromIndex = 0) {
  const block = extractBlock(code, new RegExp(`^[ \\t]*const\\s+${name}\\s*=\\s*\\{`), fromIndex);
  return block.endsWith(';') ? block : `${block};`;
}
