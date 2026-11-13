/**
 * Helpers para executar módulos TypeScript de `src-canvas/` de verdade nos testes (sem regex no
 * bundle): remove os tipos com o mesmo `stripTypes` do bundler e carrega o resultado.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypes, transformModuleCode } from '../../scripts/ajeito-bundler.mjs';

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
    bundleStyleCode('src-canvas/core/session-store.ts'),
    'return { SessionStore };',
  ].join('\n');
  return new Function(...names, code)(...names.map((n) => deps[n])).SessionStore;
}

/**
 * Carrega o `FloatingHUD` REAL (e `SessionStore` real) como no bundle IIFE: os módulos puros
 * (`tailwind-colors`, `edit-target`) + `session-store` + `icons` + `floating-hud` concatenados,
 * com stubs só para o que depende do navegador/React (fiber-inspector, selection-engine, event-shield).
 */
let hudCodeCache = null;

export function loadFloatingHudClasses({ window, document, HTMLElement, extra = {} } = {}) {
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
    bundleStyleCode('src-canvas/core/session-store.ts'),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/floating-hud.ts'),
    'return { SessionStore, FloatingHUD };',
  ].join('\n');
  const out = new Function(...names, code)(...names.map((n) => deps[n]));
  return out;
}
