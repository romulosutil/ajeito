import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const { version } = JSON.parse(read('package.json'));

test('SKILL.md declara a mesma versão do package.json', () => {
  const m = read('SKILL.md').match(/\*\*Versão da Skill:\*\* `([^`]+)`/);
  assert.ok(m, 'cabeçalho de versão não encontrado no SKILL.md');
  assert.equal(m[1], version);
});

test('badge do README usa a versão do package.json', () => {
  const readme = read('README.md');
  assert.match(readme, new RegExp(`badge/version-${version.replace(/\./g, '\\.')}-`));
});

test('topo do CHANGELOG tem a versão do package.json', () => {
  const first = read('CHANGELOG.md').match(/^## \[(\d+\.\d+\.\d+)\]/m);
  assert.ok(first, 'nenhuma seção de versão no CHANGELOG');
  assert.equal(first[1], version);
});

test('cópia em .claude/skills/ajeito/ é idêntica à raiz (SKILL.md e reference/)', () => {
  const r = spawnSync(process.execPath, [path.join(root, 'scripts/sync-skill.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
