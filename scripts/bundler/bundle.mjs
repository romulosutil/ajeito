/**
 * Ajeito Bundler — orquestração do build: cache, montagem do IIFE, validação via `vm`,
 * escrita em disco, modo watch e `getBundleCode`.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DEFAULT_ENTRY, DEFAULT_OUTPUT, ROOT_DIR } from './paths.mjs';
import { buildDependencyGraph } from './graph.mjs';
import { transformModuleCode } from './transform.mjs';
import { graphFingerprint } from './sources.mjs';

/**
 * Cache em memória por entrada: `entry resolvido -> { code, files, fingerprint }`.
 * O fingerprint cobre TODAS as dependências do grafo daquela entrada (mesmo fora da pasta dela).
 */
const bundleCache = new Map();

/**
 * Executa a compilação e empacotamento completo de `src-canvas`
 */
export async function bundle(options = {}) {
  const startTime = Date.now();
  const entry = path.resolve(options.entry || DEFAULT_ENTRY);
  const output = path.resolve(options.output || DEFAULT_OUTPUT);
  const writeToDisk = options.write !== false;
  const dev = Boolean(options.dev);

  if (!fs.existsSync(entry)) {
    throw new Error(`[Ajeito Bundler] Arquivo de entrada não encontrado: ${entry}`);
  }

  // Verifica cache (por entrada) se não forçado: vale enquanto todas as dependências do grafo
  // daquela entrada (inclusive fora da pasta dela) mantiverem mtime/tamanho.
  const cached = bundleCache.get(entry);
  if (!dev && cached && graphFingerprint(cached.files) === cached.fingerprint && (!writeToDisk || fs.existsSync(output))) {
    return {
      code: cached.code,
      outputPath: output,
      modulesCount: 0,
      durationMs: Date.now() - startTime,
      cached: true,
    };
  }

  // 1. Resolução do Grafo de Dependências
  const orderedFiles = buildDependencyGraph(entry);
  const fingerprint = graphFingerprint(orderedFiles);

  // 2. Transpilação e concatenação de cada módulo
  const moduleBlocks = [];

  for (const filePath of orderedFiles) {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');

    // Se o arquivo for puramente interfaces/tipos (schema.ts) e não tiver código JS em runtime, pode ser ignorado ou incluir constantes
    const transformed = transformModuleCode(raw, filePath);

    if (transformed.length > 0) {
      moduleBlocks.push(`  // ============================================================================
  // MÓDULO: ${relPath}
  // ============================================================================

${transformed
  .split('\n')
  .map((line) => (line.length > 0 ? `  ${line}` : ''))
  .join('\n')}`);
    }
  }

  // 3. Montagem do IIFE Final Autocontido
  const bundleCode = `/**
 * Ajeito — Bundle Executável IIFE (\`scripts/ajeito-canvas.js\`)
 * Arquivo pronto para execução direta no navegador servido por \`ajeito-server.mjs\`
 * em \`http://localhost:4747/ajeito-canvas.js\`.
 * Gerado automaticamente pelo Bundler Embutido Zero-Configuração do Ajeito.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || window.__AJEITO_INSTANCE__) {
    return;
  }

${moduleBlocks.join('\n\n')}

  function mount() {
    if (!window.__AJEITO_INSTANCE__) {
      window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
`;

  // 4. Verificação de Validade de Sintaxe com VM
  try {
    new vm.Script(bundleCode, { filename: 'ajeito-canvas.bundle.js' });
  } catch (syntaxErr) {
    throw new Error(
      `[Ajeito Bundler] Erro de sintaxe gerado no bundle final: ${syntaxErr.message}\n` +
        `Verifique se as anotações de tipo foram removidas corretamente.`
    );
  }

  // 5. Escrita em disco se solicitado
  if (writeToDisk) {
    const outDir = path.dirname(output);
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }
    fs.writeFileSync(output, bundleCode, 'utf8');
  }

  // 6. Atualização do cache
  bundleCache.set(entry, { code: bundleCode, files: orderedFiles, fingerprint });

  const durationMs = Date.now() - startTime;

  return {
    code: bundleCode,
    outputPath: output,
    modulesCount: orderedFiles.length,
    durationMs,
    cached: false,
    size: Buffer.byteLength(bundleCode, 'utf8'),
  };
}

/**
 * Inicia observador de arquivos para rebuild automático em desenvolvimento
 */
export function buildCanvasWatcher(options = {}) {
  const srcDir = path.resolve(options.srcDir || path.join(ROOT_DIR, 'src-canvas'));
  const onRebuild = options.onRebuild || (() => {});
  let debounceTimer = null;

  if (!fs.existsSync(srcDir)) {
    return { close: () => {} };
  }

  const watcher = fs.watch(srcDir, { recursive: true }, (eventType, filename) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      debounceTimer = null;
      try {
        const result = await bundle(options);
        onRebuild(null, result);
      } catch (err) {
        onRebuild(err, null);
      }
    }, 120);
  });

  return {
    close: () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      watcher.close();
    },
  };
}

/**
 * Retorna o código do bundle (da memória ou compilando se necessário)
 */
export async function getBundleCode(options = {}) {
  const cached = bundleCache.get(path.resolve(options.entry || DEFAULT_ENTRY));
  if (cached && !options.dev && !options.force && graphFingerprint(cached.files) === cached.fingerprint) {
    return cached.code;
  }
  const res = await bundle({ ...options, write: false });
  return res.code;
}
