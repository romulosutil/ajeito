/**
 * Ajeito CLI — `build [--watch]`: compila `src-canvas/` em `scripts/ajeito-canvas.js` com o bundler embutido.
 */

import path from 'node:path';

export async function handleBuild(args = []) {
  const isWatch = args.includes('--watch') || args.includes('-w');
  let bundler;
  try {
    bundler = await import('../ajeito-bundler.mjs');
  } catch (err) {
    console.error(`❌ [Ajeito Build] Não foi possível carregar o bundler: ${err.message}`);
    process.exit(1);
  }

  const formatResult = (res) => {
    const size = typeof res.size === 'number' ? res.size : Buffer.byteLength(res.code || '', 'utf8');
    const modules = res.cached ? 'cache' : res.modulesCount;
    return `Módulos: ${modules} | Tamanho: ${(size / 1024).toFixed(1)} KB | Tempo: ${res.durationMs}ms`;
  };

  console.log('📦 [Ajeito Build] Compilando src-canvas/ ...');
  try {
    const res = await bundler.bundle({ write: true });
    console.log(`✅ Bundle gerado em: ${path.relative(process.cwd(), res.outputPath) || res.outputPath}`);
    console.log(`   ${formatResult(res)}`);
  } catch (err) {
    console.error(`💥 [Ajeito Build] ${err.message}`);
    if (!isWatch) process.exit(1);
  }

  if (!isWatch) return;

  console.log('👀 Modo watch ativo. Observando alterações em src-canvas/ ... (Ctrl+C para sair)');
  const watcher = bundler.buildCanvasWatcher({
    onRebuild: (err, res) => {
      if (err) {
        console.error(`❌ Falha ao recompilar: ${err.message}`);
      } else {
        console.log(`🔄 Recompilado — ${formatResult(res)}`);
      }
    },
  });
  process.on('SIGINT', () => {
    watcher.close();
    process.exit(0);
  });
}
