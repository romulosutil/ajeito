/**
 * Ajeito Bundler — máscara de regiões protegidas (comentários, strings, templates, regex)
 * e utilitário `replaceMasked` usado por todas as transformações textuais.
 */

/**
 * Marcadores de regiões protegidas (mesmo comprimento do original, quebras de linha preservadas):
 * - MASK_STR: conteúdo de strings, de texto de template literal e de literais de regex;
 * - MASK_CMT: comentários (incluindo os delimitadores).
 */
export const MASK_STR = '\u0001';
export const MASK_CMT = '\u0002';

// Palavras-chave após as quais um `/` inicia um literal de regex (e não uma divisão).
const REGEX_AFTER_WORD = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await',
]);
const REGEX_AFTER_CHAR = /[(,=:[!&|?{};+\-*%<>~^]/;
const NEEDS_MASK_RE = /['"`/]/;

function isIdentCode(c) {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36;
}

/**
 * Devolve uma cópia de `code` (mesmo comprimento) em que comentários e o conteúdo de
 * strings / templates / regex literais foram trocados por caracteres de preenchimento.
 * Interpolações `${...}` de template continuam sendo código. As regexes de import/export
 * rodam sobre essa cópia para não tocar texto que apenas "parece" código.
 */
export function maskProtectedRegions(code) {
  const n = code.length;
  const parts = [];
  let copyFrom = 0;

  const maskRange = (from, to, ch) => {
    if (from >= to) return;
    if (from > copyFrom) parts.push(code.slice(copyFrom, from));
    let segStart = from;
    for (let k = from; k < to; k++) {
      const cc = code.charCodeAt(k);
      if (cc === 10 || cc === 13) {
        if (k > segStart) parts.push(ch.repeat(k - segStart));
        parts.push(cc === 10 ? '\n' : '\r');
        segStart = k + 1;
      }
    }
    if (to > segStart) parts.push(ch.repeat(to - segStart));
    copyFrom = to;
  };

  let braceDepth = 0;
  const templateStack = []; // braceDepth salvo ao abrir cada `${`
  let prevSig = ''; // último caractere significativo
  let prevWord = ''; // última palavra, se o token anterior for identificador

  // Varre texto de template a partir de `start` (logo após "`" ou "}" de interpolação).
  // Retorna o índice onde o código normal continua.
  const scanTemplate = (start) => {
    let j = start;
    while (j < n) {
      const c = code[j];
      if (c === '\\') {
        j += 2;
      } else if (c === '`') {
        maskRange(start, j, MASK_STR);
        prevSig = '`';
        prevWord = '';
        return j + 1;
      } else if (c === '$' && code[j + 1] === '{') {
        maskRange(start, j, MASK_STR);
        templateStack.push(braceDepth);
        braceDepth = 0;
        prevSig = '{';
        prevWord = '';
        return j + 2;
      } else {
        j++;
      }
    }
    maskRange(start, n, MASK_STR);
    return n;
  };

  let i = 0;
  while (i < n) {
    const c = code[i];

    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++;
    } else if (c === '/' && code[i + 1] === '/') {
      let j = i;
      while (j < n && code[j] !== '\n' && code[j] !== '\r') j++;
      maskRange(i, j, MASK_CMT);
      i = j;
    } else if (c === '/' && code[i + 1] === '*') {
      const close = code.indexOf('*/', i + 2);
      const j = close === -1 ? n : close + 2;
      maskRange(i, j, MASK_CMT);
      i = j;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && code[j] !== c && code[j] !== '\n') {
        j += code[j] === '\\' ? 2 : 1;
      }
      if (j > n) j = n;
      maskRange(i + 1, j, MASK_STR);
      prevSig = c;
      prevWord = '';
      i = code[j] === c ? j + 1 : j;
    } else if (c === '`') {
      i = scanTemplate(i + 1);
    } else if (c === '{') {
      braceDepth++;
      prevSig = c;
      prevWord = '';
      i++;
    } else if (c === '}') {
      if (braceDepth === 0 && templateStack.length > 0) {
        braceDepth = templateStack.pop();
        i = scanTemplate(i + 1);
      } else {
        if (braceDepth > 0) braceDepth--;
        prevSig = c;
        prevWord = '';
        i++;
      }
    } else if (c === '/') {
      const regexAllowed =
        prevSig === '' || REGEX_AFTER_CHAR.test(prevSig) || (prevWord !== '' && REGEX_AFTER_WORD.has(prevWord));
      let end = -1;
      if (regexAllowed) {
        let j = i + 1;
        let inClass = false;
        while (j < n && code[j] !== '\n' && code[j] !== '\r') {
          const ch = code[j];
          if (ch === '\\') {
            j += 2;
            continue;
          }
          if (inClass) {
            if (ch === ']') inClass = false;
          } else if (ch === '[') {
            inClass = true;
          } else if (ch === '/') {
            end = j;
            break;
          }
          j++;
        }
      }
      if (end !== -1) {
        maskRange(i + 1, end, MASK_STR);
        prevSig = ')';
        prevWord = '';
        i = end + 1;
      } else {
        prevSig = c;
        prevWord = '';
        i++;
      }
    } else if (isIdentCode(code.charCodeAt(i))) {
      let j = i + 1;
      while (j < n && isIdentCode(code.charCodeAt(j))) j++;
      prevWord = code.slice(i, j);
      prevSig = code[j - 1];
      i = j;
    } else {
      prevSig = c;
      prevWord = '';
      i++;
    }
  }

  if (copyFrom === 0) return code;
  if (copyFrom < n) parts.push(code.slice(copyFrom));
  return parts.join('');
}

/**
 * Como `replaceMasked`, mas devolve `{ code, masked }` mantendo a máscara sincronizada
 * com as substituições para evitar reescanear o arquivo inteiro a cada passo.
 * O `replacer` pode devolver `undefined` (mantém o trecho), uma `string`, ou
 * `{ code, masked }` quando já possui a versão mascarada da substituição.
 */
export function replaceMaskedWithMask(code, regex, replacer, masked = maskProtectedRegions(code)) {
  const re = new RegExp(regex.source, regex.flags.replace(/[gd]/g, '') + 'gd');
  const codeParts = [];
  const maskedParts = [];
  let last = 0;
  let changed = false;
  let m;
  while ((m = re.exec(masked)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const index = m.index;
    const end = index + m[0].length;
    const text = code.slice(index, end);
    const groups = m.indices.slice(1).map((ix) => (ix ? code.slice(ix[0], ix[1]) : undefined));
    const replacement = replacer({
      text,
      groups,
      maskedText: m[0],
      maskedGroups: m.slice(1),
      maskedRest: masked.slice(end, end + 200),
      index,
      end,
    });
    if (replacement === undefined) continue;
    changed = true;
    if (index > last) {
      codeParts.push(code.slice(last, index));
      maskedParts.push(masked.slice(last, index));
    }
    if (typeof replacement === 'string') {
      if (replacement.length > 0) {
        codeParts.push(replacement);
        maskedParts.push(NEEDS_MASK_RE.test(replacement) ? maskProtectedRegions(replacement) : replacement);
      }
    } else {
      if (replacement.code.length > 0) codeParts.push(replacement.code);
      if (replacement.masked.length > 0) maskedParts.push(replacement.masked);
    }
    last = end;
  }
  if (!changed) return { code, masked };
  if (last < code.length) {
    codeParts.push(code.slice(last));
    maskedParts.push(masked.slice(last));
  }
  return { code: codeParts.join(''), masked: maskedParts.join('') };
}

/**
 * Como `String.prototype.replace` com regex global, mas a regex é executada sobre o texto
 * "mascarado" (sem comentários / strings / templates) e a substituição é aplicada ao original.
 * `replacer({ text, groups, maskedText, maskedGroups, maskedRest, index, end })`
 * devolve a string nova (ou `undefined` para manter o trecho).
 */
export function replaceMasked(code, regex, replacer, masked = maskProtectedRegions(code)) {
  const re = new RegExp(regex.source, regex.flags.replace(/[gd]/g, '') + 'gd');
  const parts = [];
  let last = 0;
  let changed = false;
  let m;
  while ((m = re.exec(masked)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const index = m.index;
    const end = index + m[0].length;
    const text = code.slice(index, end);
    const groups = m.indices.slice(1).map((ix) => (ix ? code.slice(ix[0], ix[1]) : undefined));
    const replacement = replacer({
      text,
      groups,
      maskedText: m[0],
      maskedGroups: m.slice(1),
      maskedRest: masked.slice(end, end + 200),
      index,
      end,
    });
    if (replacement === undefined) continue;
    changed = true;
    if (index > last) parts.push(code.slice(last, index));
    if (replacement.length > 0) parts.push(replacement);
    last = end;
  }
  if (!changed) return code;
  if (last < code.length) parts.push(code.slice(last));
  return parts.join('');
}
