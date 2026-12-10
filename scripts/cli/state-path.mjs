/**
 * Ajeito CLI — resolução confinada à raiz do projeto para caminhos lidos de `.ajeito-state.json`.
 */

import fs from 'node:fs';
import path from 'node:path';

function isStrictlyInside(root, target) {
  const rel = path.relative(root, target);
  return Boolean(rel) && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/**
 * Resolve `filePath` relativo a `rootDir`, garantindo que o caminho não seja absoluto, não contenha
 * bytes de controle ou segmentos `..` e não escape de `rootDir` nem por symlinks.
 * Retorna o caminho absoluto resolvido dentro de `rootDir`, ou `null` se inválido/fora da raiz.
 *
 * @param {string} rootDir
 * @param {unknown} filePath
 * @returns {string | null}
 */
export function resolveConfinedProjectPath(rootDir, filePath) {
  if (typeof rootDir !== 'string' || !rootDir) return null;
  if (typeof filePath !== 'string' || !filePath) return null;
  if (/[\x00-\x1f]/.test(filePath)) return null;
  if (path.posix.isAbsolute(filePath) || path.win32.isAbsolute(filePath) || /^[a-zA-Z]:/.test(filePath)) {
    return null;
  }

  const normalized = filePath.replaceAll('\\', '/');
  if (normalized.split('/').includes('..')) return null;

  const absRoot = path.resolve(rootDir);
  const resolved = path.resolve(absRoot, normalized);
  if (!isStrictlyInside(absRoot, resolved)) return null;

  let realRoot;
  try {
    realRoot = fs.realpathSync(absRoot);
  } catch {
    return null;
  }

  // Confere o alvo e, se ainda não existir, o primeiro ancestral existente contra escapes por symlink.
  for (let current = resolved; current !== absRoot; ) {
    try {
      const actual = fs.realpathSync(current);
      if (current === resolved) {
        if (!isStrictlyInside(realRoot, actual)) return null;
      } else if (actual !== realRoot && !isStrictlyInside(realRoot, actual)) {
        return null;
      }
      break;
    } catch (err) {
      if (err?.code !== 'ENOENT' && err?.code !== 'ENOTDIR') return null;
      try {
        if (fs.lstatSync(current).isSymbolicLink()) return null;
      } catch (lstatErr) {
        if (lstatErr?.code !== 'ENOENT' && lstatErr?.code !== 'ENOTDIR') return null;
      }
      const parent = path.dirname(current);
      if (parent === current) return null;
      current = parent;
    }
  }

  return resolved;
}
