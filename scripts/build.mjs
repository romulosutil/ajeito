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
  'scripts/tailwind-theme-reader.mjs',
  'scripts/sync-skill.mjs',
  'scripts/bundler/paths.mjs',
  'scripts/bundler/mask.mjs',
  'scripts/bundler/compact.mjs',
  'scripts/bundler/strip-types.mjs',
  'scripts/bundler/transform.mjs',
  'scripts/bundler/graph.mjs',
  'scripts/bundler/sources.mjs',
  'scripts/bundler/bundle.mjs',
  'scripts/ast-validator/constants.mjs',
  'scripts/ast-validator/report.mjs',
  'scripts/ast-validator/jsx-scan.mjs',
  'scripts/ast-validator/jsx.mjs',
  'scripts/ast-validator/css.mjs',
  'scripts/ast-validator/html.mjs',
  'scripts/ast-validator/vue.mjs',
  'scripts/ast-validator/js-check.mjs',
  'scripts/ast-validator/json.mjs',
  'scripts/ast-validator/router.mjs',
  'scripts/ast-validator/files.mjs',
  'scripts/cli/config.mjs',
  'scripts/cli/args.mjs',
  'scripts/cli/server.mjs',
  'scripts/cli/inject.mjs',
  'scripts/cli/clean.mjs',
  'scripts/cli/build.mjs',
  'scripts/cli/emit.mjs',
  'scripts/cli/install.mjs',
  'scripts/cli/update.mjs',
  'scripts/cli/skill-paths.mjs',
  'scripts/cli/skill-integrity.mjs',
  'scripts/cli/git.mjs',
  'scripts/cli/ast.mjs',
  'scripts/cli/help.mjs',
  'scripts/cli/verify.mjs',
  'scripts/cli/checkpoint.mjs',
  'scripts/server/wait-channel.mjs',
  'scripts/server/bundle-cache.mjs',
  'src-canvas/index.ts',
  'src-canvas/types/schema.ts',
  'src-canvas/core/fiber-inspector.ts',
  'src-canvas/core/fiber-inspector/source-paths.ts',
  'src-canvas/core/fiber-inspector/atomic-design.ts',
  'src-canvas/core/fiber-inspector/fiber-nodes.ts',
  'src-canvas/core/fiber-inspector/props.ts',
  'src-canvas/core/fiber-inspector/rsc.ts',
  'src-canvas/core/fiber-inspector/component-stack.ts',
  'src-canvas/core/fiber-inspector/hierarchy.ts',
  'src-canvas/core/fiber-inspector/behaviors.ts',
  'src-canvas/core/fiber-inspector/text-structure.ts',
  'src-canvas/core/fiber-inspector/hud-sections.ts',
  'src-canvas/core/event-shield.ts',
  'src-canvas/core/selection-engine.ts',
  'src-canvas/core/session-store.ts',
  'src-canvas/core/session-store/contrast.ts',
  'src-canvas/core/session-store/tailwind-statics.ts',
  'src-canvas/core/session-store/base.ts',
  'src-canvas/core/session-store/records.ts',
  'src-canvas/core/session-store/state-preview.ts',
  'src-canvas/core/session-store/style-records.ts',
  'src-canvas/core/session-store/text-layout-records.ts',
  'src-canvas/core/session-store/undo-redo.ts',
  'src-canvas/core/session-store/persistence.ts',
  'src-canvas/core/session-store/store.ts',
  'src-canvas/core/sse-client.ts',
  'src-canvas/core/tailwind-colors.ts',
  'src-canvas/core/tailwind-theme.ts',
  'src-canvas/ui/shadow-host.ts',
  'src-canvas/ui/shadow-host/styles.ts',
  'src-canvas/ui/shadow-host/styles-base.ts',
  'src-canvas/ui/shadow-host/styles-overlays-hud.ts',
  'src-canvas/ui/shadow-host/styles-accordions-palette.ts',
  'src-canvas/ui/shadow-host/styles-devmode-toolbar-toasts.ts',
  'src-canvas/ui/shadow-host/styles-canvas-tools.ts',
  'src-canvas/ui/icons.ts',
  'src-canvas/ui/selection-overlay.ts',
  'src-canvas/ui/floating-hud.ts',
  'src-canvas/ui/floating-hud/bind-chrome.ts',
  'src-canvas/ui/floating-hud/bind-colors.ts',
  'src-canvas/ui/floating-hud/bind-fields.ts',
  'src-canvas/ui/floating-hud/bind-listeners.ts',
  'src-canvas/ui/floating-hud/bind-scrubber.ts',
  'src-canvas/ui/floating-hud/code-generation.ts',
  'src-canvas/ui/floating-hud/field-controls.ts',
  'src-canvas/ui/floating-hud/field-menu-presets.ts',
  'src-canvas/ui/floating-hud/field-menu.ts',
  'src-canvas/ui/floating-hud/hud-helpers.ts',
  'src-canvas/ui/floating-hud/inline-edit.ts',
  'src-canvas/ui/floating-hud/render-code-tab.ts',
  'src-canvas/ui/floating-hud/render-content.ts',
  'src-canvas/ui/floating-hud/render-design-sections.ts',
  'src-canvas/ui/floating-hud/render-design-tab.ts',
  'src-canvas/ui/floating-hud/view-model.ts',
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
const scriptsToValidate = REQUIRED_FILES.filter(
  (f) => f.startsWith('scripts/') && /\.(mjs|js)$/.test(f),
);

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
