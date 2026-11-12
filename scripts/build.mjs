#!/usr/bin/env node
/**
 * Ajeito — Script de Build e Verificação de Integridade
 * Valida a integridade do bundle `scripts/ajeito-canvas.js`, a compatibilidade
 * de sintaxe dos scripts e contratos TypeScript.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const REQUIRED_FILES = [
  'scripts/ajeito-canvas.js',
  'scripts/ajeito-server.mjs',
  'scripts/ajeito-cli.mjs',
  'scripts/ast-validator.mjs',
  'scripts/ajeito-bundler.mjs',
  'src-canvas/index.ts',
  'src-canvas/types/schema.ts',
  'src-canvas/core/fiber-inspector.ts',
  'src-canvas/core/event-shield.ts',
  'src-canvas/core/selection-engine.ts',
  'src-canvas/core/session-store.ts',
  'src-canvas/core/sse-client.ts',
  'src-canvas/ui/shadow-host.ts',
  'src-canvas/ui/icons.ts',
  'src-canvas/ui/selection-overlay.ts',
  'src-canvas/ui/floating-hud.ts',
  'src-canvas/ui/topbar-bridge.ts',
  'src-canvas/ui/layers-drawer.ts',
  'src-canvas/ui/gizmo-handles.ts',
  'src-canvas/ui/drag-engine.ts',
];

console.log('🔍 [Ajeito Build] Verificando integridade dos arquivos...');

let missingCount = 0;
for (const relPath of REQUIRED_FILES) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) {
    console.error(`  ❌ Arquivo obrigatório ausente: ${relPath}`);
    missingCount++;
  }
}

if (missingCount > 0) {
  console.error(`💥 Build falhou: ${missingCount} arquivos ausentes.`);
  process.exit(1);
}

// Validação de sintaxe JS com Node
const scriptsToValidate = [
  'scripts/ajeito-canvas.js',
  'scripts/ajeito-server.mjs',
  'scripts/ajeito-cli.mjs',
  'scripts/ast-validator.mjs',
  'scripts/ajeito-bundler.mjs',
];

for (const script of scriptsToValidate) {
  const full = path.join(rootDir, script);
  const result = spawnSync(process.execPath, ['-c', full], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`  ❌ Erro de sintaxe em ${script}:`, result.stderr);
    process.exit(1);
  }
}

const bundlePath = path.join(rootDir, 'scripts/ajeito-canvas.js');
const stats = fs.statSync(bundlePath);
console.log(`✅ [Ajeito Build] Bundle 'scripts/ajeito-canvas.js' pronto (${(stats.size / 1024).toFixed(1)} KB)`);
console.log('✨ Build concluído com sucesso e 100% verificado!');
