/**
 * Fonte do SessionStore como texto, para testes que fazem asserts estruturais no código-fonte.
 * `src-canvas/core/session-store.ts` é só um barrel de reexports; a implementação é uma cadeia de
 * herança em `src-canvas/core/session-store/*.ts` (contrast -> tailwind-statics -> base -> records ->
 * state-preview -> style-records -> text-layout-records -> undo-redo -> persistence -> store).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDependencyGraph } from '../../scripts/ajeito-bundler.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRY = path.join(ROOT, 'src-canvas', 'core', 'session-store.ts');
const DIR = path.join(ROOT, 'src-canvas', 'core', 'session-store') + path.sep;

/**
 * Módulos do SessionStore (caminhos relativos à raiz) na ordem topológica do bundle. Módulos
 * externos (fiber-inspector, selection-engine, tailwind-colors) ficam de fora: os testes os
 * injetam como stubs ou os concatenam à parte.
 */
export function sessionStoreFiles() {
  return buildDependencyGraph(ENTRY)
    .filter((file) => file.startsWith(DIR))
    .map((file) => path.relative(ROOT, file).split(path.sep).join('/'));
}

/** Código-fonte TS de todos os módulos do SessionStore concatenados (substitui o antigo arquivo único). */
export function readSessionStoreSource() {
  return sessionStoreFiles()
    .map((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'))
    .join('\n');
}
