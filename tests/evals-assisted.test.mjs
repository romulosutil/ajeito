import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareAssisted, gradeAssisted, listCaseDirs } from '../evals/run-evals.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CASES = path.resolve(HERE, '..', 'evals', 'fluxo-b');

function tmpDir(label) {
  return fs.mkdtempSync(path.join(os.tmpdir(), `ajeito-assisted-${label}-`));
}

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
