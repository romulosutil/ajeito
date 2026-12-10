/**
 * Helpers para executar módulos TypeScript de `src-canvas/` de verdade nos testes (sem regex no
 * bundle): remove os tipos com o mesmo `stripTypes` do bundler e carrega o resultado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypes, transformModuleCode } from '../../scripts/ajeito-bundler.mjs';
import { sessionStoreFiles } from './session-store-source.mjs';
import { floatingHudFiles } from './floating-hud-source.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function readSource(rel) {
  const full = path.join(ROOT, rel);
  return { full, code: fs.readFileSync(full, 'utf8') };
}

/**
 * Módulo puro (sem imports): transpila com `stripTypes` e importa via data-URL (ESM real).
 */
export async function loadPureModule(rel) {
  const { code } = readSource(rel);
  assertNoImports(rel, code);
  const js = stripTypes(code);
  return import(`data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`);
}

function assertNoImports(rel, code) {
  const imports = code.match(/^\s*import\s[^\n]*from\s+['"][^'"]+['"]/gm) || [];
  if (imports.length > 0) {
    throw new Error(`${rel} deveria ser um módulo puro, mas importa: ${imports.join(' | ')}`);
  }
}

/** Código do SessionStore (todos os módulos) no formato do bundle, pronto para concatenar. */
export function sessionStoreBundleCode() {
  return ['src-canvas/core/component-variants.ts', ...sessionStoreFiles()].map((rel) => bundleStyleCode(rel)).join('\n');
}

/** Código do módulo no mesmo formato do bundle (sem import/export), pronto para concatenar. */
export function bundleStyleCode(rel) {
  const { full, code } = readSource(rel);
  return transformModuleCode(code, full);
}

/**
 * Carrega `SessionStore` (e `tailwind-colors`) como no bundle IIFE, injetando stubs para os
 * módulos importados que dependem do DOM real (fiber-inspector, selection-engine).
 */
export function loadSessionStoreClass({ window, document, extra = {} } = {}) {
  const deps = {
    window,
    document,
    HTMLElement: class HTMLElement {},
    buildDeterministicSelector: () => '#fake',
    detectComponentBehaviors: () => ({
      activeStateTarget: 'default',
      detectedStates: [],
      behavioralClasses: [],
    }),
    extractComponentStack: () => [],
    findReactFiberOnElement: () => null,
    SelectionEngine: { detectListContext: () => null },
    ...extra,
  };
  const names = Object.keys(deps);
  const colorsRel = 'src-canvas/core/tailwind-colors.ts';
  const code = [
    // Módulo puro importado por session-store.ts (no bundle ele vem antes, na ordem topológica).
    fs.existsSync(path.join(ROOT, colorsRel)) ? bundleStyleCode(colorsRel) : '',
    sessionStoreBundleCode(),
    'return { SessionStore };',
  ].join('\n');
  return new Function(...names, code)(...names.map((n) => deps[n])).SessionStore;
}

/**
 * Carrega o `FloatingHUD` REAL (e `SessionStore` real) como no bundle IIFE: os módulos puros
 * (`tailwind-colors`, `edit-target`) + `session-store` + `icons` + `floating-hud` concatenados,
 * com stubs só para o que depende do navegador/React (fiber-inspector, selection-engine, event-shield).
 */
let canEditText = null;

export function loadFloatingHudClasses({ window, document, HTMLElement, extra = {} } = {}) {
  canEditText ??= new Function(`${bundleStyleCode('src-canvas/core/selection-engine.ts')}\nreturn SelectionEngine.canEditText;`)();
  const deps = {
    window,
    document,
    HTMLElement: HTMLElement || class HTMLElement {},
    buildDeterministicSelector: (el) => `#${(el && el.id) || 'fake'}`,
    detectComponentBehaviors: () => ({
      activeStateTarget: 'default',
      detectedStates: [],
      behavioralClasses: [],
    }),
    extractComponentStack: () => [],
    findReactFiberOnElement: () => null,
    SelectionEngine: {
      canEditText,
      detectListContext: () => ({
        isLikelyListItem: false,
        siblingCount: 1,
        itemIndex: 0,
        listScope: 'single-item',
      }),
      getElementHierarchy: (el) => [el],
      getReactComponentHierarchy: () => [],
    },
    EventShield: class EventShield {},
    detectInterpolations: () => [],
    detectPreservedChildren: () => [],
    extractRichTextTags: () => [],
    inferOptimalOpenSections: () => new Set(['colors', 'typography', 'borders', 'spacing', 'motion']),
    ...extra,
  };
  const names = Object.keys(deps);
  const pure = (rel) => (fs.existsSync(path.join(ROOT, rel)) ? bundleStyleCode(rel) : '');
  const code = [
    pure('src-canvas/core/tailwind-colors.ts'),
    pure('src-canvas/core/edit-target.ts'),
    bundleStyleCode('src-canvas/core/variable-collections.ts'),
    bundleStyleCode('src-canvas/core/variable-modes.ts'),
    bundleStyleCode('src-canvas/core/drag-input.ts'),
    sessionStoreBundleCode(),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/grid-editor.ts'),
    bundleStyleCode('src-canvas/ui/smart-selection.ts'),
    bundleStyleCode('src-canvas/ui/screen-preview.ts'),
    bundleStyleCode('src-canvas/ui/overlay-a11y.ts'),
    // Módulos do HUD (src-canvas/ui/floating-hud/*) em ordem topológica + a entrada floating-hud.ts.
    ...floatingHudFiles().map((rel) => bundleStyleCode(rel)),
    'return { SessionStore, FloatingHUD, setCustomTailwindColors, clearCustomTailwindColors };',
  ].join('\n');
  const out = new Function(...names, code)(...names.map((n) => deps[n]));
  return out;
}
