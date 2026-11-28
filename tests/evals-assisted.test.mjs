import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepareAssisted, gradeAssisted, listCaseDirs } from '../evals/run-evals.mjs';
import { buildClaudeArgs, prepareClaudeSupport } from '../evals/claude-agent.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CASES = path.resolve(HERE, '..', 'evals', 'fluxo-b');

function tmpDir(label) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `ajeito-assisted-${label}-`));
}

test('agente real recebe skill e CLI executável de outro diretório, sem acesso ao gabarito', () => {
  const out = tmpDir('claude');
  try {
    const skill = path.join(ROOT, 'SKILL.md');
    const support = path.join(out, 'support');
    const workdir = path.join(out, 'project');
    const payload = path.join(workdir, 'ajeito-payload.json');
    fs.mkdirSync(support);
    fs.mkdirSync(workdir);
    prepareClaudeSupport(skill, ROOT, support);

    const args = buildClaudeArgs(support, payload, 'modelo-teste');
    assert.equal(args[args.indexOf('--add-dir') + 1], support);
    assert.ok(!args.some((arg) => arg.includes(ROOT)));
    assert.ok(args.includes('--strict-mcp-config'));
    assert.equal(args[args.indexOf('--setting-sources') + 1], '');
    assert.equal(args[args.indexOf('--model') + 1], 'modelo-teste');
    assert.deepEqual(fs.readdirSync(support).sort(), ['SKILL.md', 'mcp.json', 'package.json', 'reference', 'scripts']);
    assert.deepEqual(fs.readFileSync(path.join(support, 'SKILL.md')), fs.readFileSync(skill));
    assert.ok(!fs.existsSync(path.join(support, 'scripts', 'ajeito-canvas.js')));
    assert.match(execFileSync(process.execPath, [path.join(support, 'scripts', 'ajeito-cli.mjs'), '--help'], {
      cwd: workdir, encoding: 'utf8',
    }), /Ajeito/);
  } finally {
    assert.equal(path.dirname(path.resolve(out)), path.resolve(os.tmpdir()));
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('modo assistido: --prepare monta um workdir por caso e agente no-op reprova tudo', async () => {
  const out = tmpDir('noop');
  try {
    const prepared = await prepareAssisted({ outDir: out });
    assert.equal(prepared.length, listCaseDirs(CASES).length);
    for (const p of prepared) {
      assert.ok(fs.existsSync(p.payload), `payload ausente em ${p.id}`);
    }
    const res = await gradeAssisted({ outDir: out });
    assert.equal(res.total, prepared.length);
    assert.equal(res.passed, 0, 'sem edição nenhum caso pode passar');
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('modo assistido: copiar expected.* aprova o caso (oráculo)', async () => {
  const out = tmpDir('oracle');
  try {
    const id = '07-exact-pixel-padding';
    const [p] = await prepareAssisted({ outDir: out, only: [id] });
    const meta = JSON.parse(fs.readFileSync(path.join(CASES, id, 'meta.json'), 'utf8'));
    for (const f of meta.files) {
      if (f.unchanged) continue;
      fs.copyFileSync(path.join(CASES, id, f.expected), path.join(p.workdir, f.workPath));
    }
    const res = await gradeAssisted({ outDir: out, only: [id] });
    assert.equal(res.passed, 1, JSON.stringify(res.results[0].checks.filter((c) => !c.pass)));
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('modo assistido: workdir ausente é reportado, não derruba o runner', async () => {
  const out = tmpDir('missing');
  try {
    const res = await gradeAssisted({ outDir: out, only: ['07-exact-pixel-padding'] });
    assert.equal(res.passed, 0);
    assert.match(res.results[0].error, /workdir ausente/);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
