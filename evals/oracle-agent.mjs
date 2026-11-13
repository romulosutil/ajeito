#!/usr/bin/env node
/**
 * "Agente" de referência para aferir o próprio runner: copia `expected.*` do caso para o
 * workdir e imprime `meta.oracleOutput`. Deve passar 100% em:
 *   node evals/run-evals.mjs --agent-cmd "node {repo}/evals/oracle-agent.mjs {casedir} {workdir}"
 */
import fs from 'node:fs';
import path from 'node:path';

const [caseDir, workdir] = process.argv.slice(2);
if (!caseDir || !workdir) {
  console.error('Uso: node evals/oracle-agent.mjs <casedir> <workdir>');
  process.exit(2);
}
const meta = JSON.parse(fs.readFileSync(path.join(caseDir, 'meta.json'), 'utf8'));
for (const f of meta.files) {
  if (f.unchanged) continue;
  fs.writeFileSync(path.join(workdir, f.workPath), fs.readFileSync(path.join(caseDir, f.expected), 'utf8'));
}
if (meta.oracleOutput) console.log(meta.oracleOutput);
