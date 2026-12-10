/**
 * Ajeito Bundler — limpeza cosmética do JS gerado após o type-stripping
 * (remove "buracos" deixados pelo strip nativo e colapsa assinaturas de função).
 */

import { MASK_CMT, maskProtectedRegions, replaceMaskedWithMask } from './mask.mjs';

const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'typeof', 'await', 'new']);
const DECLARATION_SIGNATURE_RE =
  /^([ \t]*)((?:(?:static|async|get|set)\s+)*(?:function\s*\*?\s*)?)([A-Za-z_$][\w$]*)[ \t]*\(([^()]*)\)[ \t]*\{/gm;
const PARAM_WS_RE = /\s*,\s*|\s+/g;
const TRAILING_COMMA_RE = /,\s*$/;
const LEADING_HSPACE_RE = /^[ \t]+/;
const MULTI_WS_RE = /\s+/g;

function isWsCode(c) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}

function isIdentCode(c) {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36;
}

function isClosingPunctCode(c) {
  return c === 41 || c === 44 || c === 59 || c === 93 || c === 125 || c === 58 || c === 63 || c === 46;
}

/**
 * O type-stripping nativo do Node substitui anotações por espaços (preservando posições).
 * Esta função compara original x stripped e remove esses "buracos", gerando JS legível:
 *   `name: string,`            -> `name,`
 *   `): Foo {`                 -> `) {`
 *   `private a: string = 'x'`  -> `a = 'x'`
 */
export function compactStrippedCode(original, stripped) {
  if (original.length !== stripped.length) return stripped;

  const isBlanked = (idx) => !isWsCode(original.charCodeAt(idx)) && isWsCode(stripped.charCodeAt(idx));

  const chunks = [];
  let i = 0;
  const n = stripped.length;

  while (i < n) {
    if (!isBlanked(i)) {
      const start = i;
      i++;
      while (i < n && !isBlanked(i)) i++;
      chunks.push(stripped.slice(start, i));
      continue;
    }

    // Run = sequência de chars "apagados" + whitespace interno, terminando em char apagado
    let end = i;
    let j = i + 1;
    while (j < n && (isBlanked(j) || isWsCode(stripped.charCodeAt(j)))) {
      if (isBlanked(j)) end = j;
      j++;
    }
    const runEnd = end + 1;

    // Whitespace à direita do run (até o próximo char real)
    let k = runEnd;
    while (k < n && isWsCode(stripped.charCodeAt(k)) && !isBlanked(k)) k++;
    const rightWs = stripped.slice(runEnd, k);
    const nextCode = k < n ? stripped.charCodeAt(k) : -1;

    // Inspeciona espaços/tabs à esquerda já emitidos nos chunks finais sem reescanear a saída toda
    let ci = chunks.length - 1;
    let pos = -1;
    let hadLeft = false;
    let prevCode = -1;
    while (ci >= 0) {
      const s = chunks[ci];
      pos = s.length - 1;
      while (pos >= 0) {
        const cc = s.charCodeAt(pos);
        if (cc !== 32 && cc !== 9) break;
        hadLeft = true;
        pos--;
      }
      if (pos >= 0) {
        prevCode = s.charCodeAt(pos);
        break;
      }
      ci--;
    }

    const atLineStart = prevCode === -1 || prevCode === 10;
    const rightHasNewline = rightWs.includes('\n');
    const rightOut = rightHasNewline ? rightWs.replace(LEADING_HSPACE_RE, '') : '';

    if (atLineStart) {
      // Mantém indentação, descarta espaços à direita que não sejam quebra de linha
      if (rightOut) chunks.push(rightOut);
    } else if (nextCode === -1 || isClosingPunctCode(nextCode)) {
      if (hadLeft) {
        chunks.length = ci + 1;
        if (pos + 1 < chunks[ci].length) chunks[ci] = chunks[ci].slice(0, pos + 1);
      }
      if (rightOut) chunks.push(rightOut);
    } else {
      if (hadLeft) {
        chunks.length = ci + 1;
        if (pos + 1 < chunks[ci].length) chunks[ci] = chunks[ci].slice(0, pos + 1);
      }
      if (rightHasNewline) {
        if (rightOut) chunks.push(rightOut);
      } else if (hadLeft || rightWs.length > 0 || (isIdentCode(prevCode) && isIdentCode(nextCode))) {
        chunks.push(' ');
      }
    }
    i = k;
  }

  return chunks.join('');
}

/**
 * Normaliza assinaturas de funções/métodos em uma única linha mantendo a máscara sincronizada:
 *   function foo(\n  a,\n  b\n) {   ->   function foo(a, b) {
 */
export function collapseDeclarationSignaturesWithMask(code, masked = maskProtectedRegions(code)) {
  // A regex roda sobre o código mascarado: strings/templates/comentários nos parâmetros não
  // são reinterpretados (parênteses, espaços e vírgulas dentro de strings são preservados).
  return replaceMaskedWithMask(
    code,
    DECLARATION_SIGNATURE_RE,
    ({ groups, maskedGroups }) => {
      const [indent, modifiers, name, params] = groups;
      if (!modifiers.includes('function') && KEYWORDS.has(name)) return undefined;
      const maskedParams = maskedGroups[3];
      // Comentários na lista de parâmetros: colapsar em uma linha engoliria parâmetros
      // (`// ...` vai até o fim da linha). Mantém a assinatura como está.
      if (maskedParams.includes(MASK_CMT)) return undefined;

      // Normaliza espaços/vírgulas apenas fora de strings/templates/regex (olhando o mascarado),
      // aplicando a mesma transformação em `params` e `maskedParams` em sincronia.
      let cleanParams = '';
      let cleanMaskedParams = '';
      let last = 0;
      for (const ws of maskedParams.matchAll(PARAM_WS_RE)) {
        const sep = ws[0].includes(',') ? ', ' : ' ';
        cleanParams += params.slice(last, ws.index) + sep;
        cleanMaskedParams += maskedParams.slice(last, ws.index) + sep;
        last = ws.index + ws[0].length;
      }
      cleanParams += params.slice(last);
      cleanMaskedParams += maskedParams.slice(last);

      const trailingComma = TRAILING_COMMA_RE.exec(cleanParams);
      let endTrim = trailingComma ? trailingComma.index : cleanParams.length;
      let startTrim = 0;
      while (startTrim < endTrim && /\s/.test(cleanParams[startTrim])) startTrim++;
      while (endTrim > startTrim && /\s/.test(cleanParams[endTrim - 1])) endTrim--;
      cleanParams = cleanParams.slice(startTrim, endTrim);
      cleanMaskedParams = cleanMaskedParams.slice(startTrim, endTrim);

      const cleanModifiers = modifiers.replace(MULTI_WS_RE, ' ');
      return {
        code: `${indent}${cleanModifiers}${name}(${cleanParams}) {`,
        masked: `${indent}${cleanModifiers}${name}(${cleanMaskedParams}) {`,
      };
    },
    masked
  );
}

/**
 * Normaliza assinaturas de funções/métodos em uma única linha:
 *   function foo(\n  a,\n  b\n) {   ->   function foo(a, b) {
 */
export function collapseDeclarationSignatures(code, masked) {
  return collapseDeclarationSignaturesWithMask(code, masked).code;
}
