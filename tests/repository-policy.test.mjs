import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const workflowsDir = new URL('../.github/workflows/', import.meta.url);
const workflowFiles = readdirSync(workflowsDir).filter((file) => /\.ya?ml$/.test(file));
const hostedRunners = ['ubuntu-latest', 'windows-latest'];

test('arquivos locais sensíveis ficam fora do índice do Git', () => {
  const privatePaths = [
    '.env',
    'fixtures/.env.local',
    '.npmrc',
    '.netrc',
    '.pypirc',
    '.git-credentials',
    '.claude/settings.local.json',
    'scripts/keys/service.pem',
    'scripts/keys/service.key',
    'scripts/keys/service.pfx',
    'scripts/keys/service.p12',
    'tmp/id_rsa',
    'tmp/id_ed25519',
    'exports/Silmer-teste.json',
    'reports/test.log',
    'reports/test.pdf',
    'prototype/index.html',
    'test-results/test/trace.zip',
  ];
  const ignored = execFileSync('git', ['check-ignore', '--no-index', '-z', '--stdin'], {
    cwd: root,
    input: privatePaths.join('\0') + '\0',
    encoding: 'utf8',
  }).split('\0').filter(Boolean);
  assert.deepEqual(ignored, privatePaths);

  const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--ignored', '--exclude-from=.gitignore'], {
    cwd: root,
    encoding: 'utf8',
  }).split('\0').filter(Boolean);
  assert.deepEqual(tracked, [], 'Arquivos ignorados entraram no índice; remova-os do Git');
});

assert.ok(workflowFiles.includes('ci.yml'), 'Workflow da CI ausente');
for (const file of workflowFiles) {
  const content = readFileSync(new URL(file, workflowsDir), 'utf8');
  const workflow = parse(content);

  test(`${file} só é acionado por quem pode escrever no repositório`, () => {
    const triggers = typeof workflow.on === 'string' ? [workflow.on]
      : Array.isArray(workflow.on) ? workflow.on : Object.keys(workflow.on ?? {});
    assert.ok(triggers.length > 0, 'Workflow sem evento');
    for (const trigger of triggers) {
      assert.ok(['push', 'workflow_dispatch'].includes(trigger), `Evento externo ou inesperado: ${trigger}`);
    }
    for (const [id, job] of Object.entries(workflow.jobs)) {
      assert.equal(job.if, "github.actor == 'romulosutil' && github.event.deleted != true", id);
    }
  });

  test(`${file} usa runners do GitHub e token de leitura sem segredos do repositório`, () => {
    assert.deepEqual(workflow.permissions, { contents: 'read' });
    assert.doesNotMatch(content, /\$\{\{[^}]*\bsecrets\b/);

    for (const [id, job] of Object.entries(workflow.jobs)) {
      assert.ok(!('secrets' in job), `Job ${id} repassa segredos`);
      assert.deepEqual(job.permissions ?? workflow.permissions, { contents: 'read' }, id);
      const runners = job['runs-on'] === '${{ matrix.os }}' ? job.strategy?.matrix?.os : [job['runs-on']];
      assert.ok(Array.isArray(runners) && runners.length > 0, id);
      assert.ok(runners.every((runner) => hostedRunners.includes(runner)), `Runner fora da lista em ${id}`);
      assert.equal(job.strategy?.matrix?.include, undefined, `Matriz com runners adicionais em ${id}`);
    }
  });

  test(`${file} fixa Actions por SHA completo e desativa credenciais do checkout`, () => {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps ?? []) {
        if (!step.uses) continue;
        assert.match(step.uses, /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[a-f0-9]{40}$/);
        if (step.uses.toLowerCase().startsWith('actions/checkout@')) {
          assert.equal(step.with?.['persist-credentials'], false);
          for (const input of ['token', 'ssh-key', 'repository', 'ref']) {
            assert.equal(step.with?.[input], undefined, `Checkout usa entrada inesperada: ${input}`);
          }
        }
      }
    }
  });

  test(`${file} só guarda capturas de falha do Playwright por até três dias`, () => {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps ?? []) {
        if (!step.uses?.toLowerCase().startsWith('actions/upload-artifact@')) continue;
        assert.equal(step.if, 'failure()');
        assert.equal(step.with?.path, 'test-results/**/test-failed-*.png');
        assert.ok([1, 2, 3].includes(step.with?.['retention-days']));
        assert.notEqual(step.with?.['include-hidden-files'], true);
      }
    }
  });
}

test('a CI mantém as verificações de publicação e as regressões do produto', () => {
  const { jobs } = parse(readFileSync(new URL('ci.yml', workflowsDir), 'utf8'));
  const verify = jobs.verify.steps.map((step) => step.run);
  for (const command of [
    'npm ci --ignore-scripts', 'npm audit --audit-level=high', 'npm test',
    'npm run test:package', 'npm run evals', 'npm run coverage',
  ]) {
    assert.ok(verify.includes(command), `Etapa ausente na CI: ${command}`);
  }
  assert.ok(jobs.e2e.steps.some((step) => step.run === 'npm run test:e2e'));
  assert.deepEqual(jobs['runtime-compat'].strategy.matrix.node, ['18', '20']);
  assert.ok(jobs.secrets.steps.some((step) => step.run?.includes('bash .github/scripts/scan-secrets.sh')));
  assert.ok(jobs.secrets.steps.some((step) => step.run?.includes('bash .github/scripts/test-scan-secrets.sh')));
});
