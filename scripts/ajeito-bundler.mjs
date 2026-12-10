#!/usr/bin/env node
/**
 * Ajeito — Bundler Embutido Zero-Configuração (`scripts/ajeito-bundler.mjs`)
 * 
 * Compila a suíte modular em TypeScript (`src-canvas/`) em um bundle IIFE único,
 * autocontido e pronto para execução direta no navegador (`scripts/ajeito-canvas.js`).
 * 
 * Principais recursos:
 * 1. Zero Dependências Externas (Node.js nativo puro com type-stripping).
 * 2. Resolução determinística de grafo de dependências e ordenação topológica.
 * 3. Validação de sintaxe pós-build antes de escrever em disco (zero quebras em runtime).
 * 4. Cache inteligente em memória com invalidação baseada em mtime / hash.
 * 5. Suporte a modo Watch (`--watch`) para hot-rebuild instantâneo em desenvolvimento.
 *
 * Implementação dividida em módulos coesos em `scripts/bundler/`:
 * - `paths.mjs`: caminhos padrão; `mask.mjs`: máscara de comentários/strings + `replaceMasked`;
 * - `compact.mjs` / `strip-types.mjs`: remoção de tipos TS e limpeza cosmética;
 * - `transform.mjs`: TS -> JS do escopo do IIFE (imports/exports/auto-mount);
 * - `graph.mjs`: resolução de imports e ordenação topológica;
 * - `sources.mjs`: hash das fontes, `needsRebuild`, fingerprint do grafo;
 * - `bundle.mjs`: cache, montagem do IIFE, validação via `vm`, watch.
 * Este arquivo é só a entrada fina: reexporta a API pública e expõe o CLI direto.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT_DIR } from './bundler/paths.mjs';
import { bundle, buildCanvasWatcher } from './bundler/bundle.mjs';

export { maskProtectedRegions } from './bundler/mask.mjs';
export { compactStrippedCode, collapseDeclarationSignatures } from './bundler/compact.mjs';
export { compactJs, minifyCss } from './bundler/minify.mjs';
export { stripTypes } from './bundler/strip-types.mjs';
export { transformModuleCode } from './bundler/transform.mjs';
export { buildDependencyGraph } from './bundler/graph.mjs';
export { computeSourceHash, needsRebuild } from './bundler/sources.mjs';
export { bundle, buildCanvasWatcher, getBundleCode } from './bundler/bundle.mjs';

const __filename = fileURLToPath(import.meta.url);

// Execução direta via CLI: `node scripts/ajeito-bundler.mjs [--watch]`
if (process.argv[1] === __filename) {
  const isWatch = process.argv.includes('--watch') || process.argv.includes('-w');
  console.log('📦 [Ajeito Bundler] Iniciando compilação do Canvas...');

  try {
    const res = await bundle();
    console.log(`✅ Bundle gerado com sucesso em: ${path.relative(ROOT_DIR, res.outputPath)}`);
    console.log(`   Módulos: ${res.modulesCount} | Tamanho: ${(res.size / 1024).toFixed(1)} KB | Tempo: ${res.durationMs}ms`);

    if (isWatch) {
      console.log('👀 Modo Watch ativo. Observando alterações em src-canvas/ ...');
      buildCanvasWatcher({
        onRebuild: (err, rebuildRes) => {
          if (err) {
            console.error('❌ Falha ao recompilar bundle:', err.message);
          } else {
            console.log(`🔄 Recompilado com sucesso em ${rebuildRes.durationMs}ms (${(rebuildRes.size / 1024).toFixed(1)} KB)`);
          }
        },
      });
    }
  } catch (err) {
    console.error('💥 [Ajeito Bundler Erro]:', err.message);
    process.exit(1);
  }
}
