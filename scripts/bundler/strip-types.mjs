/**
 * Ajeito Bundler — remoção de tipos TypeScript (strip nativo do Node 22+ com fallback).
 */

import { collapseDeclarationSignatures, compactStrippedCode } from './compact.mjs';

/**
 * Tenta carregar o stripTypeScriptTypes nativo do Node 22+/24+.
 */
export let nativeStripTypes = null;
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
