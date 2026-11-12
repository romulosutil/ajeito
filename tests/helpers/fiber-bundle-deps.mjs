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
    grab(bundle, /function normalizeSourceFilePath\([\s\S]*?\n  \}/, 'normalizeSourceFilePath'),
    grab(bundle, /function parseReact19DebugStack\([\s\S]*?\n  \}/, 'parseReact19DebugStack'),
    grab(bundle, /function getFiberComponentName\([\s\S]*?\n  \}/, 'getFiberComponentName'),
    grab(bundle, /function isServerComponentInfo\([\s\S]*?\n  \}/, 'isServerComponentInfo'),
    grab(bundle, /function sanitizeComponentProps\([\s\S]*?\n  \}/, 'sanitizeComponentProps'),
    grab(bundle, /function extractComponentProps\([\s\S]*?\n  \}/, 'extractComponentProps'),
    grab(bundle, /function detectRSC\([\s\S]*?\n  \}/, 'detectRSC'),
  ].join('\n');
}
