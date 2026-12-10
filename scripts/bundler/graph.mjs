/**
 * Ajeito Bundler — resolução de imports, grafo de dependências e ordenação topológica.
 */

import fs from 'node:fs';
import path from 'node:path';
import { maskProtectedRegions } from './mask.mjs';

const IMPORT_STATEMENT_RE =
  /(?<![\w$.])(?:(import)\s+(type\s+)?(?:[^'";(]*?\bfrom\s*)?|(export)\s+(type\s+)?(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*)(['"])([^'"\n]*)\5/gd;

/**
 * Localiza arquivos importados a partir de um caminho relativo
 */
function resolveImportPath(importSpecifier, fromFile) {
  const dir = path.dirname(fromFile);
  const candidates = [
    path.resolve(dir, importSpecifier),
    path.resolve(dir, `${importSpecifier}.ts`),
    path.resolve(dir, `${importSpecifier}.js`),
    path.resolve(dir, importSpecifier, 'index.ts'),
    path.resolve(dir, importSpecifier, 'index.js'),
  ];
  // Convenção TS/ESM: `import './foo.js'` aponta para `./foo.ts`.
  if (/\.m?js$/.test(importSpecifier)) {
    candidates.push(path.resolve(dir, importSpecifier.replace(/\.m?js$/, '.ts')));
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
}

/**
 * Extrai todos os caminhos relativos importados por um arquivo
 */
function extractImports(sourceCode, fromFile) {
  // Roda sobre o código mascarado: imports "citados" em comentários, strings ou templates
  // não entram no grafo. Cobre `import ... from`, `import 'side-effect'` e re-exports
  // (`export { x } from`, `export * [as ns] from`).
  const masked = maskProtectedRegions(sourceCode);
  const results = [];
  for (const m of masked.matchAll(IMPORT_STATEMENT_RE)) {
    const [specStart, specEnd] = m.indices[6];
    const specifier = sourceCode.slice(specStart, specEnd);
    const isTypeOnly = Boolean(m[2] || m[4]);
    // Ignora pacotes de terceiros (não iniciados com ./ ou ../)
    if (!specifier.startsWith('.')) continue;

    const resolved = resolveImportPath(specifier, fromFile);
    if (!resolved) {
      throw new Error(
        `[Ajeito Bundler] Import relativo não resolvido: "${specifier}" em ${fromFile} ` +
          `(esperado em ${path.resolve(path.dirname(fromFile), specifier)}[.ts|.js|/index.ts|/index.js])`
      );
    }
    results.push({ specifier, resolved, isTypeOnly });
  }
  return results;
}

/**
 * Constrói o grafo de dependências e calcula a ordenação topológica
 */
export function buildDependencyGraph(entryFile) {
  const resolvedEntry = path.resolve(entryFile);
  const graph = new Map(); // file -> Set<file>
  const visited = new Set();
  const allFiles = new Set();

  function traverse(currentFile) {
    if (visited.has(currentFile)) return;
    visited.add(currentFile);
    allFiles.add(currentFile);

    const source = fs.readFileSync(currentFile, 'utf8');
    const imports = extractImports(source, currentFile);
    const deps = new Set();

    for (const imp of imports) {
      // Ignora dependências exclusivamente de tipo para a ordem de execução em runtime
      if (!imp.isTypeOnly) {
        deps.add(imp.resolved);
      }
      traverse(imp.resolved);
    }

    graph.set(currentFile, deps);
  }

  traverse(resolvedEntry);

  // Ordenação topológica (Post-order DFS)
  const sorted = [];
  const orderVisited = new Set();
  const visiting = new Set();

  function visit(node) {
    if (orderVisited.has(node)) return;
    if (visiting.has(node)) {
      // Ciclo detectado — continua sem falhar
      return;
    }
    visiting.add(node);
    const deps = graph.get(node) || new Set();
    for (const dep of deps) {
      visit(dep);
    }
    visiting.delete(node);
    orderVisited.add(node);
    sorted.push(node);
  }

  // Visita todos os nós, garantindo que tipos (schema.ts) venham no início
  for (const file of allFiles) {
    if (file.endsWith('schema.ts')) {
      visit(file);
    }
  }
  for (const file of allFiles) {
    visit(file);
  }

  return sorted;
}
