/**
 * Ajeito Bundler — limpeza cosmética do JS gerado após o type-stripping
 * (remove "buracos" deixados pelo strip nativo e colapsa assinaturas de função).
 */

import { MASK_CMT, replaceMasked } from './mask.mjs';

const IDENT_CHAR = /[\w$]/;
const CLOSING_PUNCT = /[),;\]}:?.]/;

/**
 * O type-stripping nativo do Node substitui anotações por espaços (preservando posições).
 * Esta função compara original x stripped e remove esses "buracos", gerando JS legível:
 *   `name: string,`            -> `name,`
 *   `): Foo {`                 -> `) {`
 *   `private a: string = 'x'`  -> `a = 'x'`
 */
export function compactStrippedCode(original, stripped) {
  if (original.length !== stripped.length) return stripped;

  const isWs = (ch) => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
  const blanked = (i) => !isWs(original[i]) && isWs(stripped[i]);

  let out = '';
  let i = 0;
  const n = stripped.length;

  while (i < n) {
    if (!blanked(i)) {
      out += stripped[i];
      i++;
      continue;
    }

    // Run = sequência de chars "apagados" + whitespace interno, terminando em char apagado
    let end = i;
    let j = i;
    while (j < n && (blanked(j) || isWs(stripped[j]))) {
      if (blanked(j)) end = j;
      j++;
    }
    const runEnd = end + 1;

    // Whitespace à direita do run (até o próximo char real)
    let k = runEnd;
    while (k < n && isWs(stripped[k]) && !blanked(k)) k++;
    const rightWs = stripped.slice(runEnd, k);
    const nextCh = stripped[k] || '';

    // Whitespace à esquerda já emitido em `out`
    const leftMatch = out.match(/[ \t]*$/);
    const leftWs = leftMatch ? leftMatch[0] : '';
    const prevCh = out.slice(0, out.length - leftWs.length).slice(-1);
    const atLineStart = prevCh === '' || prevCh === '\n';

    if (atLineStart) {
      // Mantém indentação, descarta espaços à direita que não sejam quebra de linha
      out += rightWs.includes('\n') ? rightWs.replace(/^[ \t]+/, '') : '';
    } else if (CLOSING_PUNCT.test(nextCh) || nextCh === '') {
      out = out.slice(0, out.length - leftWs.length);
      out += rightWs.includes('\n') ? rightWs.replace(/^[ \t]+/, '') : '';
    } else {
      const hadLeft = leftWs.length > 0;
      out = out.slice(0, out.length - leftWs.length);
      if (rightWs.includes('\n')) {
        out += rightWs.replace(/^[ \t]+/, '');
      } else if (hadLeft || rightWs.length > 0 || (IDENT_CHAR.test(prevCh) && IDENT_CHAR.test(nextCh))) {
        out += ' ';
      }
    }
    i = k;
  }

  return out;
}

/**
 * Normaliza assinaturas de funções/métodos em uma única linha:
 *   function foo(\n  a,\n  b\n) {   ->   function foo(a, b) {
 */
export function collapseDeclarationSignatures(code) {
  const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'typeof', 'await', 'new']);
  // A regex roda sobre o código mascarado: strings/templates/comentários nos parâmetros não
  // são reinterpretados (parênteses, espaços e vírgulas dentro de strings são preservados).
  return replaceMasked(
    code,
    /^([ \t]*)((?:(?:static|async|get|set)\s+)*(?:function\s*\*?\s*)?)([A-Za-z_$][\w$]*)[ \t]*\(([^()]*)\)[ \t]*\{/gm,
    ({ groups, maskedGroups }) => {
      const [indent, modifiers, name, params] = groups;
      if (!modifiers.includes('function') && KEYWORDS.has(name)) return undefined;
      const maskedParams = maskedGroups[3];
      // Comentários na lista de parâmetros: colapsar em uma linha engoliria parâmetros
      // (`// ...` vai até o fim da linha). Mantém a assinatura como está.
      if (maskedParams.includes(MASK_CMT)) return undefined;

      // Normaliza espaços/vírgulas apenas fora de strings/templates/regex (olhando o mascarado).
      let cleanParams = '';
      let last = 0;
      for (const ws of maskedParams.matchAll(/\s*,\s*|\s+/g)) {
        cleanParams += params.slice(last, ws.index) + (ws[0].includes(',') ? ', ' : ' ');
        last = ws.index + ws[0].length;
      }
      cleanParams = (cleanParams + params.slice(last)).replace(/,\s*$/, '').trim();
      return `${indent}${modifiers.replace(/\s+/g, ' ')}${name}(${cleanParams}) {`;
    }
  );
}
