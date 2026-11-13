/**
 * Fonte do ShadowHost como texto, para testes que fazem asserts estruturais/CSS no código-fonte.
 * `src-canvas/ui/shadow-host.ts` é a entrada fina; o CSS vive em `src-canvas/ui/shadow-host/*.ts`.
 * Devolve a entrada seguida dos módulos na ordem de composição de `shadow-host/styles.ts`
 * (equivalente ao antigo arquivo único).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRY = path.join(ROOT, 'src-canvas', 'ui', 'shadow-host.ts');
const DIR = path.join(ROOT, 'src-canvas', 'ui', 'shadow-host');

export function readShadowHostSource() {
  const composer = fs.readFileSync(path.join(DIR, 'styles.ts'), 'utf8');
  const ordered = [...composer.matchAll(/from\s+'\.\/([\w-]+)'/g)].map((m) => `${m[1]}.ts`);
  const rest = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.ts') && f !== 'styles.ts' && !ordered.includes(f))
    .sort();
  const files = [...ordered, 'styles.ts', ...rest];
  return [fs.readFileSync(ENTRY, 'utf8'), ...files.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8'))].join('\n');
}
