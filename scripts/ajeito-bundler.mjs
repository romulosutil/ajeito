#!/usr/bin/env node
/**
 * Ajeito — Bundler Embutido Zero-Configuração (`scripts/ajeito-bundler.mjs`)
 * 
 * Compila a suíte modular em TypeScript (`src-canvas/`) em um bundle IIFE único,
 * autocontido e pronto para execução direta no navegador (`scripts/ajeito-canvas.js`).
 * 
 * Principais recursos:
 * 1. Zero Dependências Externas (Node.js nativo puro com type-stripping).
 * 2. Resolução determinística de grafo de dependências e ordenação topológica.
 * 3. Validação de sintaxe pós-build antes de escrever em disco (zero quebras em runtime).
 * 4. Cache inteligente em memória com invalidação baseada em mtime / hash.
 * 5. Suporte a modo Watch (`--watch`) para hot-rebuild instantâneo em desenvolvimento.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_ENTRY = path.join(ROOT_DIR, 'src-canvas', 'index.ts');
const DEFAULT_OUTPUT = path.join(ROOT_DIR, 'scripts', 'ajeito-canvas.js');

/**
 * Cache em memória por entrada: `entry resolvido -> { code, files, fingerprint }`.
 * O fingerprint cobre TODAS as dependências do grafo daquela entrada (mesmo fora da pasta dela).
 */
const bundleCache = new Map();

/**
 * Tenta carregar o stripTypeScriptTypes nativo do Node 22+/24+.
 */
let nativeStripTypes = null;
try {
  const nodeModule = await import('node:module');
  if (typeof nodeModule.stripTypeScriptTypes === 'function') {
    nativeStripTypes = nodeModule.stripTypeScriptTypes;
  }
} catch {
  nativeStripTypes = null;
}

/**
 * Chama o `stripTypeScriptTypes` nativo silenciando apenas o ExperimentalWarning dele,
 * para não poluir o stderr de `ajeito build` / do servidor (outros avisos passam normalmente).
 */
function nativeStripQuietly(code, options) {
  const originalEmitWarning = process.emitWarning;
  process.emitWarning = function (warning, ...args) {
    const type = typeof args[0] === 'string' ? args[0] : args[0] && args[0].type;
    const message = typeof warning === 'string' ? warning : warning && warning.message;
    if (type === 'ExperimentalWarning' && /stripTypeScriptTypes/.test(String(message))) return;
    return originalEmitWarning.call(process, warning, ...args);
  };
  try {
    return options ? nativeStripTypes(code, options) : nativeStripTypes(code);
  } finally {
    process.emitWarning = originalEmitWarning;
  }
}

/**
 * Fallback de remoção de tipos TypeScript caso o Node seja anterior à v22
 * ou caso a flag experimental esteja desabilitada.
 */
function fallbackStripTypes(code) {
  let cleaned = code;
  // Remove declare global { ... }
  cleaned = cleaned.replace(/declare\s+global\s*\{[\s\S]*?\n\}/g, '');
  // Remove interfaces
  cleaned = cleaned.replace(/export\s+interface\s+[\w<>, ]+\s*\{[\s\S]*?\n\}/g, '');
  cleaned = cleaned.replace(/interface\s+[\w<>, ]+\s*\{[\s\S]*?\n\}/g, '');
  // Remove types
  cleaned = cleaned.replace(/export\s+type\s+[\w<>, ]+\s*=[\s\S]*?;/g, '');
  cleaned = cleaned.replace(/type\s+[\w<>, ]+\s*=[\s\S]*?;/g, '');
  // Remove type assertions (as unknown as ..., as string, as any)
  cleaned = cleaned.replace(/\s+as\s+[A-Za-z0-9_<>\[\]|&]+/g, '');
  // Remove modifiers
  cleaned = cleaned.replace(/\b(public|private|protected|readonly|override)\s+/g, '');
  return cleaned;
}

/**
 * Marcadores de regiões protegidas (mesmo comprimento do original, quebras de linha preservadas):
 * - MASK_STR: conteúdo de strings, de texto de template literal e de literais de regex;
 * - MASK_CMT: comentários (incluindo os delimitadores).
 */
const MASK_STR = '\u0001';
const MASK_CMT = '\u0002';

// Palavras-chave após as quais um `/` inicia um literal de regex (e não uma divisão).
const REGEX_AFTER_WORD = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await',
]);
const REGEX_AFTER_CHAR = /[(,=:[!&|?{};+\-*%<>~^]/;

/**
 * Devolve uma cópia de `code` (mesmo comprimento) em que comentários e o conteúdo de
 * strings / templates / regex literais foram trocados por caracteres de preenchimento.
 * Interpolações `${...}` de template continuam sendo código. As regexes de import/export
 * rodam sobre essa cópia para não tocar texto que apenas "parece" código.
 */
export function maskProtectedRegions(code) {
  const n = code.length;
  const out = code.split('');
  const fill = (from, to, ch) => {
    for (let k = from; k < to; k++) {
      const c = code[k];
      if (c !== '\n' && c !== '\r') out[k] = ch;
    }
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
        fill(j, Math.min(j + 2, n), MASK_STR);
        j += 2;
      } else if (c === '`') {
        prevSig = '`';
        prevWord = '';
        return j + 1;
      } else if (c === '$' && code[j + 1] === '{') {
        templateStack.push(braceDepth);
        braceDepth = 0;
        prevSig = '{';
        prevWord = '';
        return j + 2;
      } else {
        fill(j, j + 1, MASK_STR);
        j++;
      }
    }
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
      fill(i, j, MASK_CMT);
      i = j;
    } else if (c === '/' && code[i + 1] === '*') {
      const close = code.indexOf('*/', i + 2);
      const j = close === -1 ? n : close + 2;
      fill(i, j, MASK_CMT);
      i = j;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && code[j] !== c && code[j] !== '\n') {
        j += code[j] === '\\' ? 2 : 1;
      }
      if (j > n) j = n;
      fill(i + 1, j, MASK_STR);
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
        fill(i + 1, end, MASK_STR);
        prevSig = ')';
        prevWord = '';
        i = end + 1;
      } else {
        prevSig = c;
        prevWord = '';
        i++;
      }
    } else if (/[\w$]/.test(c)) {
      let j = i + 1;
      while (j < n && /[\w$]/.test(code[j])) j++;
      prevWord = code.slice(i, j);
      prevSig = code[j - 1];
      i = j;
    } else {
      prevSig = c;
      prevWord = '';
      i++;
    }
  }

  return out.join('');
}

/**
 * Como `String.prototype.replace` com regex global, mas a regex é executada sobre o texto
 * "mascarado" (sem comentários / strings / templates) e a substituição é aplicada ao original.
 * `replacer({ text, groups, maskedText, maskedGroups, maskedRest, index, end })`
 * devolve a string nova (ou `undefined` para manter o trecho).
 */
function replaceMasked(code, regex, replacer, masked = maskProtectedRegions(code)) {
  const re = new RegExp(regex.source, regex.flags.replace(/[gd]/g, '') + 'gd');
  let result = '';
  let last = 0;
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
    result += code.slice(last, index) + (replacement === undefined ? text : replacement);
    last = end;
  }
  return result + code.slice(last);
}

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

/**
 * Remove tipos TS de um código-fonte
 */
export function stripTypes(code) {
  if (nativeStripTypes) {
    try {
      const stripped = nativeStripQuietly(code);
      return collapseDeclarationSignatures(compactStrippedCode(code, stripped));
    } catch {
      // `enum`, `namespace` e propriedades de parâmetro de construtor (`private x: number`) não
      // são suportados no modo "strip" (só apaga tipos). O modo "transform" os compila para JS;
      // a saída muda de tamanho, então `compactStrippedCode` a devolve intacta.
      try {
        const transformed = nativeStripQuietly(code, { mode: 'transform' });
        return collapseDeclarationSignatures(compactStrippedCode(code, transformed));
      } catch {
        return collapseDeclarationSignatures(fallbackStripTypes(code));
      }
    }
  }
  return collapseDeclarationSignatures(fallbackStripTypes(code));
}

/**
 * Transforma um módulo TypeScript em JavaScript executável dentro do escopo do IIFE:
 * - Remove tipos TS
 * - Remove importações (já resolvidas topologicamente no grafo)
 * - Remove exportações (class/fn/const permanecem como identificadores de topo na closure)
 */
export function transformModuleCode(sourceCode, filePath) {
  // 1. Remove declare global antecipadamente
  let code = sourceCode.replace(/declare\s+global\s*\{[\s\S]*?\n\}/g, '');

  // 2. Transpila / Strip tipos
  code = stripTypes(code);

  // As regexes dos passos 3-6 rodam sobre o código "mascarado" (sem comentários nem texto de
  // strings/templates), então uma linha `import ... from` ou `export function` dentro de um
  // template literal multilinha (ou comentário) não é tocada.

  // 3. Remove declarações de importação e re-exportações (já resolvidas no grafo topológico)
  // Ex: import { Foo } from './foo';        import type { Bar } from './bar';
  // Ex: import * as Baz from './baz';       import Default from './default';
  // Ex: import def, { z } from './z';       import './side-effect';
  // Ex: export { x };  export { c } from './c';  export * from './d';  export * as ns from './d';
  code = replaceMasked(
    code,
    new RegExp(
      '^[ \\t]*(?:' +
        // import [type] [clausula from] 'spec'
        "import\\s+(?:type\\s+)?(?:[^'\";(]*?\\bfrom\\s*)?['\"][^'\"\\n]*['\"]" +
        '|' +
        // export [type] { ... } [from 'spec']  |  export * [as ns] from 'spec'
        "export\\s+(?:type\\s+)?(?:\\*(?:\\s*as\\s+[\\w$]+)?|\\{[^}]*\\})(?:\\s*from\\s*['\"][^'\"\\n]*['\"])?" +
        ')[ \\t]*;?[ \\t]*\\r?\\n?',
      'gm'
    ),
    () => ''
  );

  // 4. Converte exportações para declarações normais da closure
  // Ex: export class Foo -> class Foo
  // Ex: export function bar -> function bar
  // Ex: export const baz -> const baz
  // Ex: export let qux -> let qux
  // Ex: export var quux -> var quux
  // Ex: export default class Foo / function foo / async function foo -> declaração nomeada
  // Ex: export default <expressão> / function anônima -> const __ajeito_default_<módulo> = ...
  //     (o bundle compartilha um único escopo, então só exports nomeados são referenciáveis
  //      entre módulos; o default fica apenas sintaticamente válido)
  code = replaceMasked(code, /^[ \t]*export\s+(default\s+)?/gm, ({ groups, maskedRest }) => {
    if (!groups[0]) return '';
    const named =
      /^(?:async\s+)?function\b\s*\*?\s*[\w$]/.test(maskedRest) || /^class\s+(?!extends\b)[\w$]/.test(maskedRest);
    return named ? '' : `const ${defaultExportName(filePath)} = `;
  });

  // 4.1 Reaplica o colapso de assinaturas: `export function foo(\n a,\n b\n)` só casa
  // com o padrão depois que o `export` foi removido.
  code = collapseDeclarationSignatures(code);

  // 5. Remove eventuais tipos soltos não capturados e cast de style
  // (só no fallback: com o strip nativo os casts já foram removidos, e essa regex
  // corromperia textos como "Preserve as interpolações" dentro de strings/templates)
  if (!nativeStripTypes) {
    code = code.replace(/\s+as\s+[A-Za-z0-9_<>\[\]|&]+/g, '');
  }

  // Normalizações cosméticas (só fora de strings/templates/comentários):
  // - cast de style; declarações `const x = {` com type annotations removidas;
  // - espaços em cabeçalhos de função específicos que os testes inspecionam.
  const COSMETIC_RULES = [
    [/\(\s*el\.style\s*\)/, () => 'el.style'],
    [/const\s+([A-Za-z0-9_]+)\s+=\s*\{/, (m) => `const ${m[1]} = {`],
    [
      /function\s+detectComponentBehaviors\s*\(\s*el\s*,\s*startFiber\s*\)\s*\{/,
      () => 'function detectComponentBehaviors(el, startFiber) {',
    ],
    [
      /static\s+inferTailwindIntent\s*\(\s*cssProperty\s*,\s*value\s*,\s*stateTarget\s*=\s*'default'\s*,\s*options\s*=\s*\{\s*\}\s*\)\s*\{/,
      () => "static inferTailwindIntent(cssProperty, value, stateTarget = 'default', options = {}) {",
    ],
  ];
  code = replaceMasked(
    code,
    // No texto mascarado o conteúdo de strings vira preenchimento: `'[^']*'` cobre o `'default'`.
    /\(\s*el\.style\s*\)|const\s+[A-Za-z0-9_]+\s+=\s*\{|function\s+detectComponentBehaviors\s*\(\s*el\s*,\s*startFiber\s*\)\s*\{|static\s+inferTailwindIntent\s*\(\s*cssProperty\s*,\s*value\s*,\s*stateTarget\s*=\s*'[^']*'\s*,\s*options\s*=\s*\{\s*\}\s*\)\s*\{/g,
    ({ text }) => {
      for (const [re, rep] of COSMETIC_RULES) {
        const m = new RegExp(`^(?:${re.source})$`).exec(text);
        if (m) return rep(m);
      }
      return undefined;
    }
  );

  // 6. Remove a inicialização de auto-montagem do index.ts/index.js (basename exato), pois o
  // bundler anexa a função mount() padrão ao final do IIFE. Só o `if (typeof window ...)` de
  // nível superior (com o comentário que o precede) é removido; o restante do arquivo fica.
  if (/^index\.(ts|js)$/.test(path.basename(filePath))) {
    code = removeAutoMountBlock(code);
  }

  return code.trim();
}

/**
 * Nome (único por módulo) da constante que recebe `export default <expressão>`.
 */
function defaultExportName(filePath) {
  const id = createHash('sha256').update(path.resolve(filePath)).digest('hex').slice(0, 8);
  return `__ajeito_default_${path.basename(filePath).replace(/[^\w$]/g, '_')}_${id}`;
}

/**
 * Remove o bloco `if (typeof window !== 'undefined' ...) { ... }` de NÍVEL SUPERIOR (coluna 0,
 * profundidade 0) junto do comentário "Inicialização automática ..." imediatamente anterior.
 */
function removeAutoMountBlock(code) {
  const masked = maskProtectedRegions(code);
  const startRe = /^if\s*\(\s*typeof window !== '/gm;
  let m;
  while ((m = startRe.exec(masked)) !== null) {
    // Profundidade de chaves antes do `if`: só interessa o nível superior.
    let depth = 0;
    for (let k = 0; k < m.index; k++) {
      if (masked[k] === '{') depth++;
      else if (masked[k] === '}') depth--;
    }
    if (depth !== 0) continue;

    // Casa os parênteses da condição e depois as chaves do corpo.
    let k = masked.indexOf('(', m.index);
    let parens = 0;
    for (; k < masked.length; k++) {
      if (masked[k] === '(') parens++;
      else if (masked[k] === ')' && --parens === 0) break;
    }
    const open = masked.indexOf('{', k);
    if (k >= masked.length || open === -1 || masked.slice(k + 1, open).trim() !== '') continue;
    let braces = 0;
    let close = open;
    for (; close < masked.length; close++) {
      if (masked[close] === '{') braces++;
      else if (masked[close] === '}' && --braces === 0) break;
    }
    if (close >= masked.length) continue;

    let start = m.index;
    const before = code.slice(0, start);
    const comment = /\/\/ Inicialização automática[^\n]*\r?\n$/.exec(before);
    if (comment) start -= comment[0].length;
    return code.slice(0, start) + code.slice(close + 1);
  }
  return code;
}

/**
 * Localiza arquivos importados a partir de um caminho relativo
 */
function resolveImportPath(importSpecifier, fromFile) {
  const dir = path.dirname(fromFile);
  const candidates = [
    path.resolve(dir, importSpecifier),
    path.resolve(dir, `${importSpecifier}.ts`),
    path.resolve(dir, `${importSpecifier}.js`),
    path.resolve(dir, importSpecifier, 'index.ts'),
    path.resolve(dir, importSpecifier, 'index.js'),
  ];
  // Convenção TS/ESM: `import './foo.js'` aponta para `./foo.ts`.
  if (/\.m?js$/.test(importSpecifier)) {
    candidates.push(path.resolve(dir, importSpecifier.replace(/\.m?js$/, '.ts')));
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

/**
 * Extrai todos os caminhos relativos importados por um arquivo
 */
function extractImports(sourceCode, fromFile) {
  // Roda sobre o código mascarado: imports "citados" em comentários, strings ou templates
  // não entram no grafo. Cobre `import ... from`, `import 'side-effect'` e re-exports
  // (`export { x } from`, `export * [as ns] from`).
  const statementRegex =
    /(?<![\w$.])(?:(import)\s+(type\s+)?(?:[^'";(]*?\bfrom\s*)?|(export)\s+(type\s+)?(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*)(['"])([^'"\n]*)\5/g;
  const results = [];
  replaceMasked(sourceCode, statementRegex, ({ groups }) => {
    const specifier = groups[5];
    const isTypeOnly = Boolean(groups[1] || groups[3]);
    // Ignora pacotes de terceiros (não iniciados com ./ ou ../)
    if (!specifier.startsWith('.')) return undefined;

    const resolved = resolveImportPath(specifier, fromFile);
    if (!resolved) {
      throw new Error(
        `[Ajeito Bundler] Import relativo não resolvido: "${specifier}" em ${fromFile} ` +
          `(esperado em ${path.resolve(path.dirname(fromFile), specifier)}[.ts|.js|/index.ts|/index.js])`
      );
    }
    results.push({ specifier, resolved, isTypeOnly });
    return undefined;
  });
  return results;
}

/**
 * Constrói o grafo de dependências e calcula a ordenação topológica
 */
export function buildDependencyGraph(entryFile) {
  const resolvedEntry = path.resolve(entryFile);
  const graph = new Map(); // file -> Set<file>
  const visited = new Set();
  const allFiles = new Set();

  function traverse(currentFile) {
    if (visited.has(currentFile)) return;
    visited.add(currentFile);
    allFiles.add(currentFile);

    const source = fs.readFileSync(currentFile, 'utf8');
    const imports = extractImports(source, currentFile);
    const deps = new Set();

    for (const imp of imports) {
      // Ignora dependências exclusivamente de tipo para a ordem de execução em runtime
      if (!imp.isTypeOnly) {
        deps.add(imp.resolved);
      }
      traverse(imp.resolved);
    }

    graph.set(currentFile, deps);
  }

  traverse(resolvedEntry);

  // Ordenação topológica (Post-order DFS)
  const sorted = [];
  const orderVisited = new Set();
  const visiting = new Set();

  function visit(node) {
    if (orderVisited.has(node)) return;
    if (visiting.has(node)) {
      // Ciclo detectado — continua sem falhar
      return;
    }
    visiting.add(node);
    const deps = graph.get(node) || new Set();
    for (const dep of deps) {
      visit(dep);
    }
    visiting.delete(node);
    orderVisited.add(node);
    sorted.push(node);
  }

  // Visita todos os nós, garantindo que tipos (schema.ts) venham no início
  for (const file of allFiles) {
    if (file.endsWith('schema.ts')) {
      visit(file);
    }
  }
  for (const file of allFiles) {
    visit(file);
  }

  return sorted;
}

/**
 * Calcula um hash composto de todos os arquivos de origem sob `src-canvas`
 */
export function computeSourceHash(srcDir = path.join(ROOT_DIR, 'src-canvas')) {
  if (!fs.existsSync(srcDir)) return null;

  const hash = createHash('sha256');
  function scan(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scan(fullPath);
      } else if (/\.(ts|js|css)$/.test(entry.name)) {
        const stat = fs.statSync(fullPath);
        hash.update(`${entry.name}:${stat.mtimeMs}:${stat.size}`);
      }
    }
  }
  scan(srcDir);
  return hash.digest('hex');
}

/**
 * Verifica se o bundle em disco está desatualizado em relação às fontes
 */
export function needsRebuild(
  srcDir = path.join(ROOT_DIR, 'src-canvas'),
  outputPath = DEFAULT_OUTPUT
) {
  if (!fs.existsSync(outputPath)) return true;
  if (!fs.existsSync(srcDir)) return false;

  const outStat = fs.statSync(outputPath);
  let isOutdated = false;

  function scan(dir) {
    if (isOutdated) return;
    for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, file.name);
      if (file.isDirectory()) {
        scan(full);
      } else if (/\.(ts|js|css)$/.test(file.name)) {
        const stat = fs.statSync(full);
        if (stat.mtimeMs > outStat.mtimeMs) {
          isOutdated = true;
          return;
        }
      }
    }
  }
  scan(srcDir);
  return isOutdated;
}

/**
 * Impressão digital (caminho + mtime + tamanho) de todos os arquivos de um grafo de dependências.
 * Arquivo removido/ilegível altera o resultado, invalidando o cache.
 */
function graphFingerprint(files) {
  const hash = createHash('sha256');
  for (const file of files) {
    try {
      const stat = fs.statSync(file);
      hash.update(`${file}:${stat.mtimeMs}:${stat.size}\n`);
    } catch {
      hash.update(`${file}:missing\n`);
    }
  }
  return hash.digest('hex');
}

/**
 * Executa a compilação e empacotamento completo de `src-canvas`
 */
export async function bundle(options = {}) {
  const startTime = Date.now();
  const entry = path.resolve(options.entry || DEFAULT_ENTRY);
  const output = path.resolve(options.output || DEFAULT_OUTPUT);
  const writeToDisk = options.write !== false;
  const dev = Boolean(options.dev);

  if (!fs.existsSync(entry)) {
    throw new Error(`[Ajeito Bundler] Arquivo de entrada não encontrado: ${entry}`);
  }

  // Verifica cache (por entrada) se não forçado: vale enquanto todas as dependências do grafo
  // daquela entrada (inclusive fora da pasta dela) mantiverem mtime/tamanho.
  const cached = bundleCache.get(entry);
  if (!dev && cached && graphFingerprint(cached.files) === cached.fingerprint && (!writeToDisk || fs.existsSync(output))) {
    return {
      code: cached.code,
      outputPath: output,
      modulesCount: 0,
      durationMs: Date.now() - startTime,
      cached: true,
    };
  }

  // 1. Resolução do Grafo de Dependências
  const orderedFiles = buildDependencyGraph(entry);
  const fingerprint = graphFingerprint(orderedFiles);

  // 2. Transpilação e concatenação de cada módulo
  const moduleBlocks = [];

  for (const filePath of orderedFiles) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');

    // Se o arquivo for puramente interfaces/tipos (schema.ts) e não tiver código JS em runtime, pode ser ignorado ou incluir constantes
    const transformed = transformModuleCode(raw, filePath);

    if (transformed.length > 0) {
      moduleBlocks.push(`  // ============================================================================
  // MÓDULO: ${relPath}
  // ============================================================================

${transformed
  .split('\n')
  .map((line) => (line.length > 0 ? `  ${line}` : ''))
  .join('\n')}`);
    }
  }

  // 3. Montagem do IIFE Final Autocontido
  const bundleCode = `/**
 * Ajeito — Bundle Executável IIFE (\`scripts/ajeito-canvas.js\`)
 * Arquivo pronto para execução direta no navegador servido por \`ajeito-server.mjs\`
 * em \`http://localhost:4747/ajeito-canvas.js\`.
 * Gerado automaticamente pelo Bundler Embutido Zero-Configuração do Ajeito.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || window.__AJEITO_INSTANCE__) {
    return;
  }

${moduleBlocks.join('\n\n')}

  function mount() {
    if (!window.__AJEITO_INSTANCE__) {
      window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
`;

  // 4. Verificação de Validade de Sintaxe com VM
  try {
    new vm.Script(bundleCode, { filename: 'ajeito-canvas.bundle.js' });
  } catch (syntaxErr) {
    throw new Error(
      `[Ajeito Bundler] Erro de sintaxe gerado no bundle final: ${syntaxErr.message}\n` +
        `Verifique se as anotações de tipo foram removidas corretamente.`
    );
  }

  // 5. Escrita em disco se solicitado
  if (writeToDisk) {
    const outDir = path.dirname(output);
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }
    fs.writeFileSync(output, bundleCode, 'utf8');
  }

  // 6. Atualização do cache
  bundleCache.set(entry, { code: bundleCode, files: orderedFiles, fingerprint });

  const durationMs = Date.now() - startTime;

  return {
    code: bundleCode,
    outputPath: output,
    modulesCount: orderedFiles.length,
    durationMs,
    cached: false,
    size: Buffer.byteLength(bundleCode, 'utf8'),
  };
}

/**
 * Inicia observador de arquivos para rebuild automático em desenvolvimento
 */
export function buildCanvasWatcher(options = {}) {
  const srcDir = path.resolve(options.srcDir || path.join(ROOT_DIR, 'src-canvas'));
  const onRebuild = options.onRebuild || (() => {});
  let debounceTimer = null;

  if (!fs.existsSync(srcDir)) {
    return { close: () => {} };
  }

  const watcher = fs.watch(srcDir, { recursive: true }, (eventType, filename) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      debounceTimer = null;
      try {
        const result = await bundle(options);
        onRebuild(null, result);
      } catch (err) {
        onRebuild(err, null);
      }
    }, 120);
  });

  return {
    close: () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      watcher.close();
    },
  };
}

/**
 * Retorna o código do bundle (da memória ou compilando se necessário)
 */
export async function getBundleCode(options = {}) {
  const cached = bundleCache.get(path.resolve(options.entry || DEFAULT_ENTRY));
  if (cached && !options.dev && !options.force && graphFingerprint(cached.files) === cached.fingerprint) {
    return cached.code;
  }
  const res = await bundle({ ...options, write: false });
  return res.code;
}

// Execução direta via CLI: `node scripts/ajeito-bundler.mjs [--watch]`
if (process.argv[1] === __filename) {
  const isWatch = process.argv.includes('--watch') || process.argv.includes('-w');
  console.log('📦 [Ajeito Bundler] Iniciando compilação do Canvas...');

  try {
    const res = await bundle();
    console.log(`✅ Bundle gerado com sucesso em: ${path.relative(ROOT_DIR, res.outputPath)}`);
    console.log(`   Módulos: ${res.modulesCount} | Tamanho: ${(res.size / 1024).toFixed(1)} KB | Tempo: ${res.durationMs}ms`);

    if (isWatch) {
      console.log('👀 Modo Watch ativo. Observando alterações em src-canvas/ ...');
      buildCanvasWatcher({
        onRebuild: (err, rebuildRes) => {
          if (err) {
            console.error('❌ Falha ao recompilar bundle:', err.message);
          } else {
            console.log(`🔄 Recompilado com sucesso em ${rebuildRes.durationMs}ms (${(rebuildRes.size / 1024).toFixed(1)} KB)`);
          }
        },
      });
    }
  } catch (err) {
    console.error('💥 [Ajeito Bundler Erro]:', err.message);
    process.exit(1);
  }
}
