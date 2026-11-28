/**
 * Orçamentos de tamanho (size-budget) para código-fonte do canvas e bundle gerado.
 *
 * Como subir o orçamento do bundle conscientemente:
 * 1. Confirme que o crescimento vem de ganho funcional real e já removeu código morto/duplicado.
 * 2. Recompile (`node scripts/ajeito-cli.mjs build`) e meça o tamanho final de `scripts/ajeito-canvas.js`.
 * 3. Recalcule o teto (~tamanho atual + 12%, arredondado), atualize `MAX_BUNDLE_KB` / `MAX_BUNDLE_BYTES`
 *    abaixo comentando a data e o racional, e registre a mudança no `CHANGELOG.md`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_CANVAS_DIR = path.join(ROOT, 'src-canvas');
const BUNDLE_PATH = path.join(ROOT, 'scripts', 'ajeito-canvas.js');

// Regra do AGENTS.md: nenhum arquivo .ts de src-canvas/ deve passar de ~900 linhas;
// acima disso, divida o módulo por responsabilidade (padrão core/session-store/, ui/floating-hud/, ui/shadow-host/).
const MAX_SRC_CANVAS_LINES = 900;

// Orçamento atualizado em 2026-11-27:
// - Tamanho medido com a sincronização das alças: 870_847 bytes (850,4 KB).
// - O teto anterior tinha 34 bytes livres. A nova folga de cerca de 12% leva o teto a 955 KB.
const MAX_BUNDLE_KB = 955;
const MAX_BUNDLE_BYTES = MAX_BUNDLE_KB * 1024; // 977_920 bytes

function collectTsFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

function countLines(content) {
  if (content === '') return 0;
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

describe('Orçamentos de tamanho (size-budget)', () => {
  it('nenhum arquivo .ts de src-canvas/ passa de 900 linhas', () => {
    const tsFiles = collectTsFiles(SRC_CANVAS_DIR);
    assert.ok(tsFiles.length > 0, 'nenhum arquivo .ts encontrado em src-canvas/');

    const offenders = [];
    for (const filePath of tsFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = countLines(content);
      if (lines > MAX_SRC_CANVAS_LINES) {
        const rel = path.relative(ROOT, filePath).split(path.sep).join('/');
        const excess = lines - MAX_SRC_CANVAS_LINES;
        offenders.push(`${rel}: ${lines} linhas (limite: ${MAX_SRC_CANVAS_LINES}, +${excess} linhas acima do orçamento)`);
      }
    }

    assert.equal(
      offenders.length,
      0,
      `Arquivo(s) em src-canvas/ excederam o limite de ${MAX_SRC_CANVAS_LINES} linhas:\n- ${offenders.join('\n- ')}`
    );
  });

  it('bundle scripts/ajeito-canvas.js respeita o orçamento de tamanho', () => {
    assert.ok(fs.existsSync(BUNDLE_PATH), 'bundle scripts/ajeito-canvas.js não encontrado');
    const { size } = fs.statSync(BUNDLE_PATH);
    assert.ok(size > 0, 'bundle scripts/ajeito-canvas.js está vazio');

    const sizeKb = (size / 1024).toFixed(2);
    const excessBytes = size - MAX_BUNDLE_BYTES;
    const excessKb = (excessBytes / 1024).toFixed(2);

    assert.ok(
      size <= MAX_BUNDLE_BYTES,
      `scripts/ajeito-canvas.js estourou o orçamento do bundle: ${sizeKb} KB (${size} bytes) > ${MAX_BUNDLE_KB} KB (${MAX_BUNDLE_BYTES} bytes), +${excessKb} KB (+${excessBytes} bytes) acima do orçamento`
    );
  });
});
