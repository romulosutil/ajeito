/**
 * Fonte do Floating HUD como texto, para testes que fazem asserts estruturais no código-fonte.
 * `src-canvas/ui/floating-hud.ts` é a entrada (API pública + estado da classe); a lógica vive em
 * `src-canvas/ui/floating-hud/*.ts` (menus, controles, edição inline, view-model, templates e
 * listeners `bind-*`), como funções com `this: FloatingHUD` chamadas pelos métodos da classe.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDependencyGraph } from '../../scripts/ajeito-bundler.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRY = path.join(ROOT, 'src-canvas', 'ui', 'floating-hud.ts');
const DIR = path.join(ROOT, 'src-canvas', 'ui', 'floating-hud') + path.sep;

/**
 * Módulos do HUD (caminhos relativos à raiz) na ordem topológica do bundle: os de `floating-hud/`
 * primeiro e a entrada `floating-hud.ts` por último. Dependências externas (session-store, icons,
 * edit-target...) ficam de fora: os testes as concatenam à parte ou as injetam como stubs.
 */
export function floatingHudFiles() {
  return buildDependencyGraph(ENTRY)
    .filter((file) => file === ENTRY || file.startsWith(DIR))
    .map((file) => path.relative(ROOT, file).split(path.sep).join('/'));
}

/** Código-fonte TS de todos os módulos do HUD concatenados (substitui o antigo arquivo único). */
export function readFloatingHudSource() {
  return floatingHudFiles()
    .map((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'))
    .join('\n');
}

/** Código-fonte dos módulos de listeners (`bind-*.ts`) concatenados: onde ficam os handlers de controle. */
export function readFloatingHudBindSource() {
  return floatingHudFiles()
    .filter((rel) => /\/floating-hud\/bind-[^/]+\.ts$/.test(rel))
    .map((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'))
    .join('\n');
}
