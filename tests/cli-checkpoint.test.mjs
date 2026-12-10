import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const MODULE_URL = pathToFileURL(path.resolve('scripts/cli/checkpoint.mjs')).href;
const GIT_ID = ['-c', 'user.name=Teste', '-c', 'user.email=teste@example.com', '-c', 'commit.gpgsign=false'];

const tmpRoots = [];
const mkTmp = (prefix) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  tmpRoots.push(dir);
  return dir;
};
const git = (cwd, ...args) => {
  const r = spawnSync('git', [...GIT_ID, ...args], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} falhou: ${r.stderr}`);
  return r.stdout;
};
const write = (dir, rel, content) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), content);
};

/** Repo com a.txt e b.txt commitados. */
function makeRepo() {
  const dir = mkTmp('ajeito-ckpt-');
  git(dir, 'init', '-q', '-b', 'main');
  write(dir, 'a.txt', 'a1\n');
  write(dir, 'b.txt', 'b1\n');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'init');
  return dir;
}

/** Executa handleCheckpoint num processo filho com cwd = projeto do usuário. */
function run(cwd, args) {
  const code = `import(${JSON.stringify(MODULE_URL)}).then((m) => m.handleCheckpoint(${JSON.stringify(args)}))`;
  // O processo do review chama vários comandos Git, cada um com seu próprio prazo.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd, encoding: 'utf8', timeout: 90_000 });
  assert.ifError(r.error);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json: () => JSON.parse(r.stdout) };
}

after(() => {
  for (const d of tmpRoots) fs.rmSync(d, { recursive: true, force: true });
});

describe('checkpoint', () => {
  it('fora de um repo git: avisa e sai 0 sem gravar nada', () => {
    const dir = mkTmp('ajeito-ckpt-norepo-');
    const r = run(dir, ['checkpoint', '--json']);
    assert.equal(r.status, 0);
    assert.equal(r.json().gitRepo, false);
    assert.equal(fs.existsSync(path.join(dir, '.ajeito-checkpoint.json')), false);
    const txt = run(dir, ['checkpoint']);
    assert.equal(txt.status, 0);
    assert.match(txt.stdout + txt.stderr, /não é um repositório git/);
  });

  it('árvore limpa: grava HEAD/branch e informa que tudo que mudar é do Ajeito', () => {
    const dir = makeRepo();
    const head = git(dir, 'rev-parse', 'HEAD').trim();
    const r = run(dir, ['checkpoint']);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /Árvore limpa/);
    const data = JSON.parse(fs.readFileSync(path.join(dir, '.ajeito-checkpoint.json'), 'utf8'));
    assert.equal(data.head, head);
    assert.equal(data.branch, 'main');
    assert.equal(data.dirty, false);
    assert.deepEqual(data.dirtyFiles, []);
  });

  it('árvore suja: avisa, lista os arquivos; sem --force não regrava; com --force regrava', () => {
    const dir = makeRepo();
    write(dir, 'a.txt', 'a-sujo\n');
    write(dir, 'novo.txt', 'x\n');
    const first = run(dir, ['checkpoint', '--json']).json();
    assert.equal(first.created, true);
    assert.equal(first.dirty, true);
    assert.deepEqual(first.dirtyFiles.map((f) => f.path).sort(), ['a.txt', 'novo.txt']);

    const txt = run(dir, ['checkpoint', '--force']);
    assert.match(txt.stdout, /SUJA/);
    assert.match(txt.stdout, /NÃO serão atribuídos ao Ajeito/);

    write(dir, 'b.txt', 'b-sujo\n');
    const again = run(dir, ['checkpoint', '--json']).json();
    assert.equal(again.created, false);
    assert.equal(again.reason, 'exists');
    const kept = JSON.parse(fs.readFileSync(path.join(dir, '.ajeito-checkpoint.json'), 'utf8'));
    assert.equal(kept.dirtyFiles.length, 2, 'não regrava sem --force');

    const forced = run(dir, ['checkpoint', '--force', '--json']).json();
    assert.equal(forced.created, true);
    assert.equal(forced.dirtyFiles.length, 3);
  });

  it('o próprio .ajeito-checkpoint.json e outros .ajeito-* não contam como sujeira', () => {
    const dir = makeRepo();
    write(dir, '.ajeito-state.json', '{}');
    const r = run(dir, ['checkpoint', '--json']).json();
    assert.equal(r.dirty, false);
    run(dir, ['checkpoint', '--force']);
    const review = run(dir, ['review', '--json']).json();
    assert.deepEqual(review.changed, []);
  });
});

describe('review', () => {
  it('sem checkpoint: erro com exit 1 e instrução', () => {
    const dir = makeRepo();
    const r = run(dir, ['review']);
    assert.equal(r.status, 1);
    assert.match(r.stdout + r.stderr, /checkpoint/);
    assert.equal(run(dir, ['review', '--json']).json().error, 'no-checkpoint');
  });

  it('mostra só o que mudou desde o checkpoint; sinaliza "misto"; não altera a árvore', () => {
    const dir = makeRepo();
    write(dir, 'a.txt', 'a-do-usuario\n'); // já sujo, vai mudar de novo => misto
    write(dir, 'u.txt', 'u-do-usuario\n'); // já sujo (não rastreado), não muda => fora
    run(dir, ['checkpoint']);

    write(dir, 'a.txt', 'a-do-usuario\na-do-ajeito\n');
    write(dir, 'b.txt', 'b1\nb-do-ajeito\n');
    write(dir, 'src/novo.txt', 'conteudo-novo\n');

    const statusBefore = git(dir, 'status', '--porcelain', '--untracked-files=all');
    const r = run(dir, ['review', '--json', '--diff']);
    assert.equal(r.status, 0);
    const out = r.json();
    const kinds = Object.fromEntries(out.changed.map((c) => [c.path, c.kind]));
    assert.deepEqual(kinds, { 'a.txt': 'misto', 'b.txt': 'novo', 'src/novo.txt': 'novo' });
    assert.equal(out.unchangedPreexisting, 1);
    assert.ok(!('u.txt' in kinds));
    assert.match(out.stat, /b\.txt/);
    assert.match(out.diff, /\+b-do-ajeito/);
    assert.match(out.diff, /\+conteudo-novo/, 'diff inclui arquivo novo não rastreado');
    assert.doesNotMatch(out.diff, /u-do-usuario/);

    const text = run(dir, ['review']);
    assert.match(text.stdout, /misto/);
    assert.match(text.stdout, /1 arquivo\(s\) já sujos no checkpoint não mudaram/);

    assert.equal(git(dir, 'status', '--porcelain', '--untracked-files=all'), statusBefore, 'review não altera a árvore');
    assert.equal(git(dir, 'stash', 'list').trim(), '', 'nenhum stash criado');
  });

  it('detecta arquivo sujo que foi descartado e commits feitos depois do checkpoint', () => {
    const dir = makeRepo();
    write(dir, 'a.txt', 'a-sujo\n');
    run(dir, ['checkpoint']);
    git(dir, 'checkout', '--', 'a.txt'); // o "agente" descartou a alteração do usuário
    write(dir, 'b.txt', 'b2\n');
    git(dir, 'add', 'b.txt');
    git(dir, 'commit', '-q', '-m', 'depois');

    const out = run(dir, ['review', '--json']).json();
    assert.equal(out.headMoved, true);
    assert.deepEqual(out.preexistingNowClean, ['a.txt']);
    assert.deepEqual(out.changed.map((c) => [c.path, c.kind]), [['b.txt', 'commitado']]);
  });

  it('rejeita checkpoint com head malicioso (--output=...) ou não-hex sem criar arquivo canário', () => {
    const dir = makeRepo();
    const canaryDir = mkTmp('ajeito-ckpt-canary-');
    const canary = path.join(canaryDir, 'pwned.txt');

    for (const badHead of [`--output=${canary}`, 'not-a-sha', '1234', 'g'.repeat(40), '', 12345]) {
      write(
        dir,
        '.ajeito-checkpoint.json',
        JSON.stringify({
          schema: 1,
          createdAt: '2026-01-01T00:00:00.000Z',
          head: badHead,
          branch: 'main',
          dirty: false,
          dirtyFiles: [],
        })
      );
      const r = run(dir, ['review', '--json']);
      assert.equal(r.status, 1, `head=${JSON.stringify(badHead)} deve falhar com exit 1`);
      const body = r.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'bad-checkpoint');
      assert.equal(fs.existsSync(canary), false, 'arquivo canário não pode ser criado');
    }
  });

  it('aceita checkpoint com head null, omitido, SHA-1 (40 hex) ou SHA-256 (64 hex)', () => {
    const dir = makeRepo();
    const headSha1 = git(dir, 'rev-parse', 'HEAD').trim();
    const sha256 = 'a'.repeat(64);

    for (const validHead of [null, undefined, headSha1, sha256]) {
      const payload = {
        schema: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        branch: 'main',
        dirty: false,
        dirtyFiles: [],
      };
      if (validHead !== undefined) payload.head = validHead;
      write(dir, '.ajeito-checkpoint.json', JSON.stringify(payload));
      const r = run(dir, ['review', '--json']);
      assert.equal(r.status, 0, `head=${JSON.stringify(validHead)} deve ser aceito`);
      assert.equal(r.json().ok, true);
    }
  });
});

describe('segurança do módulo', () => {
  it('checkpoint.mjs e git.mjs não chamam comandos destrutivos do git', () => {
    for (const f of ['checkpoint.mjs', 'git.mjs']) {
      const src = fs.readFileSync(path.resolve('scripts/cli', f), 'utf8');
      for (const bad of ['stash', 'reset', 'checkout', 'commit', 'clean', 'restore', 'rebase']) {
        assert.doesNotMatch(src, new RegExp(`['"]${bad}['"]`), `${f} não deve invocar git ${bad}`);
      }
    }
  });

  it('.ajeito-* está no .gitignore do repo (cobre .ajeito-checkpoint.json)', () => {
    const lines = fs.readFileSync('.gitignore', 'utf8').split(/\r?\n/);
    assert.ok(lines.includes('.ajeito-*'));
  });
});
