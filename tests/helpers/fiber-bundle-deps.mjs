import { extractFunction } from './bundle-extract.mjs';

/**
 * Dependências de `detectComponentBehaviors` extraídas do bundle para os testes que
 * rodam a função isolada (sem o IIFE completo): props higienizadas, detecção RSC e
 * os helpers de nome/arquivo do Fiber.
 */
function grab(bundle, re, label) {
  const m = bundle.match(re);
  if (!m) throw new Error(`Não foi possível encontrar ${label} em scripts/ajeito-canvas.js`);
  return m[0];
}

export function fiberBundleDeps(bundle) {
  return [
    grab(bundle, /const KNOWN_EVENT_HANDLERS = \[[\s\S]*?\];/, 'KNOWN_EVENT_HANDLERS'),
    extractFunction(bundle, 'normalizeSourceFilePath'),
    extractFunction(bundle, 'parseReact19DebugStack'),
    extractFunction(bundle, 'getFiberComponentName'),
    extractFunction(bundle, 'isServerComponentInfo'),
    extractFunction(bundle, 'sanitizeComponentProps'),
    extractFunction(bundle, 'extractComponentProps'),
    extractFunction(bundle, 'detectRSC'),
  ].join('\n');
}
