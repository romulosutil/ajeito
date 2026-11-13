/**
 * Checagem de tipos de `src-canvas/` (tsc --noEmit, tsconfig.json). Só os tipos importam aqui:
 * o bundler remove as anotações, então um erro de tipo não quebraria o build nem os outros testes.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

describe('TypeScript — src-canvas/', () => {
  it('tsc --noEmit passa sem erros (npm run typecheck)', { timeout: 180_000 }, (t) => {
    if (!fs.existsSync(TSC)) {
      t.skip('typescript não instalado (rode `npm install`)');
      return;
    }
    const result = spawnSync(process.execPath, [TSC, '--noEmit', '-p', 'tsconfig.json'], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 170_000,
    });
    assert.equal(result.status, 0, `tsc encontrou erros de tipo:\n${result.stdout}${result.stderr}`);
  });
});
