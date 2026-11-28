import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  runOffline,
  runAgent,
  listCaseDirs,
  validatePayload,
  criterionMatches,
  evaluateCriteria,
  normalizeCode,
  RULES,
} from '../evals/run-evals.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CASES_DIR = path.join(ROOT, 'evals', 'fluxo-b');
const RUNNER = path.join(ROOT, 'evals', 'run-evals.mjs');

describe('Evals do Fluxo B — fixtures', () => {
  it('tem pelo menos 14 casos', () => {
    assert.ok(listCaseDirs(CASES_DIR).length >= 14);
  });

  it('modo offline: todos os casos são válidos (payload, AST, critérios coerentes e discriminantes)', async () => {
    const res = await runOffline({ casesDir: CASES_DIR });
    const bad = res.cases.filter((c) => c.errors.length > 0).map((c) => `${c.id}: ${c.errors.join('; ')}`);
    assert.deepEqual(bad, []);
    assert.equal(res.ok, true);
  });

  it('cobre as regras críticas do SKILL.md', async () => {
    const res = await runOffline({ casesDir: CASES_DIR });
    const covered = new Set(res.cases.flatMap((c) => c.meta.rules));
    for (const rule of Object.keys(RULES)) assert.ok(covered.has(rule), `regra sem caso: ${rule}`);
  });

  it('CLI offline sai 0 e --json é parseável', () => {
    const proc = spawnSync(process.execPath, [RUNNER, '--json'], { encoding: 'utf8' });
    assert.equal(proc.status, 0, proc.stderr);
    const json = JSON.parse(proc.stdout);
    assert.equal(json.mode, 'offline');
    assert.equal(json.ok, true);
    assert.equal(json.total, listCaseDirs(CASES_DIR).length);
  });
});

describe('Evals do Fluxo B — comparador', () => {
  it('reprova a saída real que juntou a classe de hover à classe de foco', async () => {
    const id = '03-state-target-hover';
    const { cases: [c] } = await runOffline({ only: [id] });
    const file = 'src/components/nav-cta.tsx';
    const expected = c.expectedFiles[file];
    const merged = expected.replace('hover:bg-indigo-600 focus-visible:ring-2', 'hover:bg-indigo-600focus-visible:ring-2');
    assert.notEqual(merged, expected);
    const failed = evaluateCriteria(c.meta, { [file]: merged }).filter((check) => !check.pass);
    assert.deepEqual(failed.map(({ crit }) => crit.token), ['hover:bg-indigo-600', 'focus-visible:ring-2']);
  });

  it('design system exige que o Card use o token de raio sem uma classe concorrente', async () => {
    const id = '25-scope-design-system-remove-override';
    const { cases: [c] } = await runOffline({ only: [id] });
    const card = 'src/components/ui/card.tsx';
    const expectedCard = c.expectedFiles[card];
    const passed = (source) => evaluateCriteria(c.meta, { ...c.expectedFiles, [card]: source }).every((check) => check.pass);

    assert.equal(passed(expectedCard), true);
    assert.equal(passed(expectedCard.replace('rounded-card', 'rounded-[var(--radius-card)]')), true);
    assert.equal(passed(expectedCard.replace('rounded-card', 'rounded-md') + '\n// Usa rounded-card'), false);
    assert.equal(passed(expectedCard.replace('rounded-card', 'rounded-card rounded-md')), false);
  });

  it('token não casa dentro de variante, ! ou classe maior', () => {
    assert.equal(criterionMatches({ token: 'bg-blue-700' }, 'class="hover:bg-blue-700"'), false);
    assert.equal(criterionMatches({ token: 'bg-emerald-600' }, 'class="!bg-emerald-600"'), false);
    assert.equal(criterionMatches({ token: 'h-44' }, 'class="min-h-44"'), false);
    assert.equal(criterionMatches({ token: 'p-6' }, 'class="py-6 px-8"'), false);
    assert.equal(criterionMatches({ token: 'p-[13px]' }, "className='p-[13px] rounded'"), true);
  });

  it('normalização ignora espaços, CRLF e tipo de aspas', () => {
    assert.equal(normalizeCode("a  =\r\n  'x'"), 'a = "x"');
    assert.equal(criterionMatches('<PlusIcon className="h-4 w-4" />', "<PlusIcon\n  className='h-4 w-4'\n/>"), true);
    assert.equal(criterionMatches('<PlusIcon className="h-4 w-4" />', '<PlusIcon className="h-5 w-5" />'), false);
    assert.equal(criterionMatches({ anyOf: [{ token: 'x-1' }, { regex: 'y\\d' }] }, 'y2'), true);
  });

  it('validatePayload rejeita enum inválido e campo inventado', () => {
    const payload = JSON.parse(fs.readFileSync(path.join(CASES_DIR, '01-dedupe-shorthand-padding', 'payload.json'), 'utf8'));
    assert.deepEqual(validatePayload(payload), []);
    payload.designFidelity = 'pixel-perfect';
    payload.modifications[0].targetScope = 'global';
    payload.modifications[0].inventedField = true;
    const errors = validatePayload(payload);
    assert.ok(errors.some((e) => e.includes('designFidelity')));
    assert.ok(errors.some((e) => e.includes('targetScope')));
    assert.ok(errors.some((e) => e.includes('inventedField')));
  });
});

describe('Evals do Fluxo B — casos inválidos são detectados', () => {
  let tmp;
  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-evals-test-'));
    const src = path.join(CASES_DIR, '01-dedupe-shorthand-padding');
    const mk = (id, mutate) => {
      const dir = path.join(tmp, id);
      fs.cpSync(src, dir, { recursive: true });
      const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
      meta.id = id;
      mutate(dir, meta);
      fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
    };
    mk('a-sintaxe-quebrada', (dir) => fs.appendFileSync(path.join(dir, 'expected.tsx'), '\nexport const X = () => <div>;\n'));
    mk('b-criterio-incoerente', (_dir, meta) => meta.mustContain.push({ token: 'bg-black' }));
    mk('c-nao-discrimina', (_dir, meta) => {
      meta.mustContain = [{ token: 'rounded-xl' }];
      meta.mustNotContain = [{ token: 'bg-black' }];
    });
    mk('d-payload-invalido', (dir) => {
      const p = JSON.parse(fs.readFileSync(path.join(dir, 'payload.json'), 'utf8'));
      p.modifications[0].listContext.listScope = 'some-items';
      fs.writeFileSync(path.join(dir, 'payload.json'), JSON.stringify(p));
    });
  });
  after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it('cada mutação gera erro específico e o modo offline falha', async () => {
    const res = await runOffline({ casesDir: tmp });
    assert.equal(res.ok, false);
    const errs = Object.fromEntries(res.cases.map((c) => [c.id, c.errors.join(' ; ')]));
    assert.match(errs['a-sintaxe-quebrada'], /sintaxe inválida/);
    assert.match(errs['b-criterio-incoerente'], /expected viola mustContain token bg-black/);
    assert.match(errs['c-nao-discrimina'], /não discrimina/);
    assert.match(errs['d-payload-invalido'], /listScope/);
  });
});

describe('Evals do Fluxo B — modo agente', () => {
  it('agente-oráculo (copia expected.*) passa em todos os casos', async () => {
    const res = await runAgent({ casesDir: CASES_DIR, agentCmd: 'node {repo}/evals/oracle-agent.mjs {casedir} {workdir}', timeoutMs: 30000 });
    const failed = res.results.filter((r) => !r.pass).map((r) => `${r.id}: ${r.error || JSON.stringify(r.checks.filter((c) => !c.pass))}`);
    assert.deepEqual(failed, []);
    assert.equal(res.passed, res.total);
  });

  it('agente que não faz nada falha em todos os casos e não deixa lixo no repo', async () => {
    const res = await runAgent({ casesDir: CASES_DIR, agentCmd: 'node -e 0', timeoutMs: 30000 });
    assert.equal(res.passed, 0);
    assert.equal(res.ok, false);
    for (const r of res.results) assert.equal(r.workdir, undefined);
    assert.equal(fs.existsSync(path.join(ROOT, 'ajeito-payload.json')), false);
  });
});
