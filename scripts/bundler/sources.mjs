/**
 * Ajeito Bundler — verificações de frescor: hash das fontes, necessidade de rebuild e
 * impressão digital do grafo (base do cache em memória).
 */

import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { DEFAULT_OUTPUT, ROOT_DIR } from './paths.mjs';

/**
 * Calcula um hash composto de todos os arquivos de origem sob `src-canvas`
 */
export function computeSourceHash(srcDir = path.join(ROOT_DIR, 'src-canvas')) {
  if (!fs.existsSync(srcDir)) return null;

  const hash = createHash('sha256');
  function scan(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scan(fullPath);
      } else if (/\.(ts|js|css)$/.test(entry.name)) {
        const stat = fs.statSync(fullPath);
        hash.update(`${entry.name}:${stat.mtimeMs}:${stat.size}`);
      }
    }
  }
  scan(srcDir);
  return hash.digest('hex');
}

/**
 * Verifica se o bundle em disco está desatualizado em relação às fontes
 */
export function needsRebuild(
  srcDir = path.join(ROOT_DIR, 'src-canvas'),
  outputPath = DEFAULT_OUTPUT
) {
  if (!fs.existsSync(outputPath)) return true;
  if (!fs.existsSync(srcDir)) return false;

  const outStat = fs.statSync(outputPath);
  let isOutdated = false;

  function scan(dir) {
    if (isOutdated) return;
    for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, file.name);
      if (file.isDirectory()) {
        scan(full);
      } else if (/\.(ts|js|css)$/.test(file.name)) {
        const stat = fs.statSync(full);
        if (stat.mtimeMs > outStat.mtimeMs) {
          isOutdated = true;
          return;
        }
      }
    }
  }
  scan(srcDir);
  return isOutdated;
}

/**
 * Versão assíncrona de `needsRebuild` (não bloqueia o event loop do servidor HTTP).
 */
export async function needsRebuildAsync(
  srcDir = path.join(ROOT_DIR, 'src-canvas'),
  outputPath = DEFAULT_OUTPUT
) {
  let outStat;
  try {
    outStat = await fsPromises.stat(outputPath);
  } catch {
    return true;
  }

  let isOutdated = false;

  async function scan(dir, isRoot) {
    if (isOutdated) return;
    let entries;
    try {
      entries = await fsPromises.readdir(dir, { withFileTypes: true });
    } catch {
      if (isRoot) return;
      return;
    }

    const subdirs = [];
    const files = [];
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        subdirs.push(full);
      } else if (/\.(ts|js|css)$/.test(entry.name)) {
        files.push(full);
      }
    }

    if (files.length > 0 && !isOutdated) {
      await Promise.all(
        files.map(async (full) => {
          if (isOutdated) return;
          try {
            const stat = await fsPromises.stat(full);
            if (stat.mtimeMs > outStat.mtimeMs) {
              isOutdated = true;
            }
          } catch {
            // Arquivo removido durante a varredura
          }
        })
      );
    }

    if (subdirs.length > 0 && !isOutdated) {
      await Promise.all(subdirs.map((sub) => scan(sub, false)));
    }
  }

  await scan(srcDir, true);
  return isOutdated;
}

/**
 * Impressão digital (caminho + mtime + tamanho) de todos os arquivos de um grafo de dependências.
 * Arquivo removido/ilegível altera o resultado, invalidando o cache.
 */
export function graphFingerprint(files) {
  const hash = createHash('sha256');
  for (const file of files) {
    try {
      const stat = fs.statSync(file);
      hash.update(`${file}:${stat.mtimeMs}:${stat.size}\n`);
    } catch {
      hash.update(`${file}:missing\n`);
    }
  }
  return hash.digest('hex');
}
