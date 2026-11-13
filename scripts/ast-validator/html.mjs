/**
 * Ajeito AST Validator — validador de documentos HTML (tags void, fechamento implícito, texto bruto).
 */

import { formatCodeFrame } from './report.mjs';
import { HTML_VOID_TAGS } from './constants.mjs';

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
