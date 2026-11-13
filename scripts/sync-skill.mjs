#!/usr/bin/env node
/**
 * Ajeito — Sincronização de versão e da cópia da skill.
 *
 * Fonte da verdade: `package.json` (versão) e `SKILL.md` + `reference/` na raiz.
 * Este script:
 *   1. grava a versão do package.json no cabeçalho do SKILL.md e no badge do README;
 *   2. copia SKILL.md e reference/*.md para `.claude/skills/ajeito/`.
 *
 * Uso:
 *   node scripts/sync-skill.mjs          # aplica
 *   node scripts/sync-skill.mjs --check  # só verifica (exit 1 se houver divergência)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const rel = (p) => path.join(root, p);
const read = (p) => fs.readFileSync(rel(p), 'utf8');

const { version } = JSON.parse(read('package.json'));
const problems = [];

function stamp(file, replacers) {
  const original = read(file);
  let next = original;
  for (const [re, to, label] of replacers) {
    if (!re.test(next)) problems.push(`${file}: padrão de versão não encontrado (${label})`);
    next = next.replace(re, to);
  }
  if (next !== original) {
    if (check) problems.push(`${file}: versão diferente de package.json (${version})`);
    else fs.writeFileSync(rel(file), next);
  }
}

stamp('SKILL.md', [
  [/(\*\*Versão da Skill:\*\* `)[^`]+(`)/, `$1${version}$2`, 'cabeçalho'],
]);
stamp('README.md', [
  [/(badge\/version-)[0-9A-Za-z.\-]+(-blue)/, `$1${version}$2`, 'badge'],
  [/(alt="Version )[0-9A-Za-z.\-]+(")/, `$1${version}$2`, 'alt do badge'],
]);

const copies = ['SKILL.md', ...fs.readdirSync(rel('reference')).filter((f) => f.endsWith('.md')).map((f) => `reference/${f}`)];
for (const file of copies) {
  const dest = `.claude/skills/ajeito/${file}`;
  const src = read(file);
  const cur = fs.existsSync(rel(dest)) ? read(dest) : null;
  if (cur === src) continue;
  if (check) problems.push(`${dest}: cópia diferente de ${file}`);
  else {
    fs.mkdirSync(path.dirname(rel(dest)), { recursive: true });
    fs.writeFileSync(rel(dest), src);
  }
}

if (check && problems.length) {
  console.error('❌ [Ajeito Sync] Divergências:\n  - ' + problems.join('\n  - '));
  process.exit(1);
}
if (problems.length) {
  console.error('❌ [Ajeito Sync] ' + problems.join('; '));
  process.exit(1);
}
console.log(check ? `✅ [Ajeito Sync] Tudo consistente em v${version}` : `✅ [Ajeito Sync] Sincronizado em v${version}`);
