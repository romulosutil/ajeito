/**
 * Fonte do Fiber Inspector como texto, para testes que fazem asserts estruturais no código-fonte.
 * `src-canvas/core/fiber-inspector.ts` é só um barrel de reexports; a implementação vive em
 * `src-canvas/core/fiber-inspector/*.ts` (source-paths, atomic-design, fiber-nodes, props, rsc,
 * component-stack, hierarchy, behaviors, text-structure, hud-sections), como funções de módulo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDependencyGraph } from '../../scripts/ajeito-bundler.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRY = path.join(ROOT, 'src-canvas', 'core', 'fiber-inspector.ts');
const DIR = path.join(ROOT, 'src-canvas', 'core', 'fiber-inspector') + path.sep;

/**
 * Módulos do Fiber Inspector (caminhos relativos à raiz) na ordem topológica do bundle: os de
 * `fiber-inspector/` primeiro e a entrada `fiber-inspector.ts` por último. Dependências externas
 * (`types/schema`) ficam de fora.
 */
export function fiberInspectorFiles() {
  return buildDependencyGraph(ENTRY)
    .filter((file) => file === ENTRY || file.startsWith(DIR))
    .map((file) => path.relative(ROOT, file).split(path.sep).join('/'));
}

/** Código-fonte TS de todos os módulos do Fiber Inspector concatenados (substitui o antigo arquivo único). */
export function readFiberInspectorSource() {
  return fiberInspectorFiles()
    .map((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'))
    .join('\n');
}
