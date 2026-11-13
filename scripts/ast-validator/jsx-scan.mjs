/**
 * Ajeito AST Validator — helpers puros de varredura usados pelo validador JSX/TSX
 * (palavra anterior, listas de tipos entre `<...>` e arrow functions genéricas).
 */

export function getPrevWord(code, idx) {
  let j = idx - 1;
  while (j >= 0 && /\s/.test(code[j])) j--;
  const end = j;
  while (j >= 0 && /[\w$]/.test(code[j])) j--;
  return code.slice(j + 1, end + 1);
}

// Se code[start] === '<', devolve o índice logo após o '>' correspondente (listas de
// parâmetros/argumentos de tipo, com '<' aninhados e '=>' ignorado) ou -1 se não fechar.
export function skipAngleBrackets(code, start) {
  const len = code.length;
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
export function genericArrowEnd(code, start) {
  const len = code.length;
  const head = /^<\s*[A-Za-z_$][\w$]*\s*(,|extends\b|=(?!>))/.exec(code.slice(start, start + 200));
  if (!head) return -1;
  const end = skipAngleBrackets(code, start);
  if (end === -1) return -1;
  let k = end;
  while (k < len && /\s/.test(code[k])) k++;
  return code[k] === '(' ? end : -1;
}
