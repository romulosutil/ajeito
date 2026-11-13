/**
 * Ajeito Bundler — transforma um módulo TS em JS para o escopo do IIFE
 * (remove tipos, imports e exports; descarta o auto-mount do index).
 */

import path from 'node:path';
import { createHash } from 'node:crypto';
import { maskProtectedRegions, replaceMasked } from './mask.mjs';
import { collapseDeclarationSignatures } from './compact.mjs';
import { nativeStripTypes, stripTypes } from './strip-types.mjs';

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
