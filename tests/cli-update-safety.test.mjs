import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const CLI_PATH = path.resolve('scripts/ajeito-cli.mjs');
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
  return r.stdout.trim();
};
const write = (dir, rel, content) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), content);
};
const commitAll = (dir, msg) => {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', msg);
};

/** Escreve a "skill" fake na versão `v` (package.json, SKILL.md com marcador, bundle). */
function writeSkill(dir, v, { skillVersion = v, bundle = true } = {}) {
  write(dir, 'package.json', JSON.stringify({ name: 'ajeito', version: v }) + '\n');
  write(dir, 'SKILL.md', `# Skill\n\n**Versão da Skill:** \`${skillVersion}\`\n`);
  if (bundle) write(dir, 'scripts/ajeito-canvas.js', `// bundle ${v}\n`);
  else fs.rmSync(path.join(dir, 'scripts', 'ajeito-canvas.js'), { force: true });
}

/** Remoto bare + clone de origem (para publicar versões) em tmp. */
function makeUpstream() {
  const base = mkTmp('ajeito-up-');
  const bare = path.join(base, 'remote.git');
  const source = path.join(base, 'source');
  git(base, 'init', '-q', '--bare', '-b', 'main', bare);
  fs.mkdirSync(source);
  git(source, 'init', '-q', '-b', 'main');
  git(source, 'remote', 'add', 'origin', bare);
  write(source, 'notes.txt', 'n1\n');
  writeSkill(source, '1.0.0');
  commitAll(source, 'v1.0.0');
  git(source, 'push', '-q', 'origin', 'main');
  const publish = (v, opts) => {
    writeSkill(source, v, opts);
    commitAll(source, `v${v}`);
    git(source, 'push', '-q', 'origin', 'main');
  };
  return { bare, source, publish };
}

/** Projeto + HOME isolados, com a skill clonada em `.agents/skills/ajeito`. */
function makeProject(upstream, dirs = ['.agents']) {
  const project = mkTmp('ajeito-proj-');
  const home = mkTmp('ajeito-home-');
  const installs = dirs.map((d) => {
    const dest = path.join(project, d, 'skills', 'ajeito');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    git(project, 'clone', '-q', upstream.bare, dest);
    return dest;
  });
  return { project, home, installs };
}

function cli(args, { cwd, home, env = {} }) {
  const r = spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 60000,
    env: { ...process.env, HOME: home, USERPROFILE: home, AJEITO_PORT: '47993', ...env },
  });
  return { status: r.status, out: r.stdout + r.stderr, stdout: r.stdout };
}

after(() => {
  for (const d of tmpRoots) fs.rmSync(d, { recursive: true, force: true });
});

describe('update --check', () => {
  it('informa versão local vs remota sem alterar nada', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    up.publish('1.1.0');
    const headBefore = git(installs[0], 'rev-parse', 'HEAD');

    const r = cli(['update', '--local', '--check', '--json'], { cwd: project, home });
    assert.equal(r.status, 0);
    const out = JSON.parse(r.stdout);
    assert.equal(out.check, true);
    assert.equal(out.summary.available, 1);
    assert.equal(out.installations[0].status, 'available');
    assert.equal(out.installations[0].before, '1.0.0');
    assert.equal(out.installations[0].remoteVersion, '1.1.0');

    assert.equal(git(installs[0], 'rev-parse', 'HEAD'), headBefore);
    assert.equal(JSON.parse(fs.readFileSync(path.join(installs[0], 'package.json'), 'utf8')).version, '1.0.0');
    assert.equal(git(installs[0], 'status', '--porcelain'), '');
  });

  it('já atualizado: current, exit 0', () => {
    const up = makeUpstream();
    const { project, home } = makeProject(up);
    const r = cli(['update', '--local', '--check'], { cwd: project, home });
    assert.equal(r.status, 0);
    assert.match(r.out, /Já está na versão mais recente \(v1\.0\.0\)/);
  });
});

describe('update (seguro)', () => {
  it('fast-forward: imprime versão antes → depois, resumo e exit 0', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    up.publish('1.2.0');
    const r = cli(['update', '--local'], { cwd: project, home });
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /v1\.0\.0 → v1\.2\.0/);
    assert.match(r.out, /1 atualizada\(s\)/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(installs[0], 'package.json'), 'utf8')).version, '1.2.0');
  });

  it('recusa árvore suja, preserva a alteração local e sai com 1', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    write(installs[0], 'notes.txt', 'minha-edicao\n');
    up.publish('1.1.0');

    const r = cli(['update', '--local', '--json'], { cwd: project, home });
    assert.equal(r.status, 1);
    const out = JSON.parse(r.stdout);
    assert.equal(out.installations[0].status, 'failed');
    assert.match(out.installations[0].error, /árvore suja/);
    assert.equal(fs.readFileSync(path.join(installs[0], 'notes.txt'), 'utf8'), 'minha-edicao\n');
    assert.equal(JSON.parse(fs.readFileSync(path.join(installs[0], 'package.json'), 'utf8')).version, '1.0.0');
  });

  it('--force NÃO descarta alterações: com mudança não conflitante faz ff e preserva; com conflito aborta', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    write(installs[0], 'notes.txt', 'minha-edicao\n'); // o remoto não mexe neste arquivo
    up.publish('1.1.0');
    const ok = cli(['update', '--local', '--force'], { cwd: project, home });
    assert.equal(ok.status, 0, ok.out);
    assert.equal(fs.readFileSync(path.join(installs[0], 'notes.txt'), 'utf8'), 'minha-edicao\n');
    assert.equal(JSON.parse(fs.readFileSync(path.join(installs[0], 'package.json'), 'utf8')).version, '1.1.0');

    // agora o remoto muda o arquivo que o usuário também editou: o git deve recusar
    write(up.source, 'notes.txt', 'remoto-mudou\n');
    commitAll(up.source, 'mexe em notes');
    git(up.source, 'push', '-q', 'origin', 'main');
    const conflict = cli(['update', '--local', '--force'], { cwd: project, home });
    assert.equal(conflict.status, 1);
    assert.equal(fs.readFileSync(path.join(installs[0], 'notes.txt'), 'utf8'), 'minha-edicao\n');
  });

  it('recusa divergência não fast-forward e não altera a instalação', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    write(installs[0], 'local.txt', 'commit local\n');
    commitAll(installs[0], 'commit local');
    const headBefore = git(installs[0], 'rev-parse', 'HEAD');
    up.publish('1.1.0');

    const r = cli(['update', '--local', '--json'], { cwd: project, home });
    assert.equal(r.status, 1);
    assert.match(JSON.parse(r.stdout).installations[0].error, /divergência não fast-forward/);
    assert.equal(git(installs[0], 'rev-parse', 'HEAD'), headBefore);
  });

  it('recusa instalação fora do branch main', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up);
    git(installs[0], 'switch', '-q', '-c', 'minha-feature');
    const r = cli(['update', '--local'], { cwd: project, home });
    assert.equal(r.status, 1);
    assert.match(r.out, /branch atual é "minha-feature"/);
  });

  it('após atualizar, falha se o bundle sumiu e só avisa se a versão do SKILL.md diverge', () => {
    const up = makeUpstream();
    const a = makeProject(up);
    up.publish('1.3.0', { bundle: false });
    const noBundle = cli(['update', '--local'], { cwd: a.project, home: a.home });
    assert.equal(noBundle.status, 1);
    assert.match(noBundle.out, /Arquivo essencial ausente: scripts\/ajeito-canvas\.js/);

    const up2 = makeUpstream();
    const b = makeProject(up2);
    up2.publish('1.4.0', { skillVersion: '1.3.9' });
    const mismatch = cli(['update', '--local'], { cwd: b.project, home: b.home });
    assert.equal(mismatch.status, 0, mismatch.out);
    assert.match(mismatch.out, /versão do SKILL\.md \(1\.3\.9\) difere do package\.json \(1\.4\.0\)/);
  });

  it('resumo com sucesso e falha misturados: exit 1 e contagens corretas', () => {
    const up = makeUpstream();
    const { project, home, installs } = makeProject(up, ['.agents', '.claude']);
    write(installs[1], 'notes.txt', 'sujo\n');
    up.publish('1.1.0');
    const r = cli(['update', '--local', '--json'], { cwd: project, home });
    assert.equal(r.status, 1);
    const out = JSON.parse(r.stdout);
    assert.equal(out.ok, false);
    assert.equal(out.summary.updated, 1);
    assert.equal(out.summary.failed, 1);
  });

  it('usa o HOME isolado para instalações globais (nunca toca ~/.claude real)', () => {
    const up = makeUpstream();
    const project = mkTmp('ajeito-proj-');
    const home = mkTmp('ajeito-home-');
    const globalDir = path.join(home, '.claude', 'skills', 'ajeito');
    fs.mkdirSync(path.dirname(globalDir), { recursive: true });
    git(project, 'clone', '-q', up.bare, globalDir);
    up.publish('1.1.0');
    const r = cli(['update', '--global', '--json'], { cwd: project, home });
    assert.equal(r.status, 0, r.out);
    const out = JSON.parse(r.stdout);
    assert.equal(out.installations.length, 1);
    assert.equal(out.installations[0].after, '1.1.0');
  });

  it('nenhum caminho do update/install descarta alterações (sem reset/clean/stash/checkout)', () => {
    for (const f of ['update.mjs', 'install.mjs']) {
      const src = fs.readFileSync(path.resolve('scripts/cli', f), 'utf8');
      assert.doesNotMatch(src, /'reset'|'clean'|'stash'|'checkout'|'restore'|'--hard'/, `${f} não deve ter comando destrutivo`);
    }
  });
});

describe('install idempotente', () => {
  it('clona informando o destino; rodar de novo não recria nem sobrescreve', () => {
    const up = makeUpstream();
    const project = mkTmp('ajeito-proj-');
    const home = mkTmp('ajeito-home-');
    const env = { AJEITO_REPO_URL: up.bare };
    const dest = path.join(project, '.agents', 'skills', 'ajeito');

    const first = cli(['install'], { cwd: project, home, env });
    assert.equal(first.status, 0, first.out);
    assert.ok(first.out.includes(`Destino: ${dest}`));
    assert.match(first.out, /Instalado em:/);
    assert.ok(fs.existsSync(path.join(dest, 'SKILL.md')));
    const head = git(dest, 'rev-parse', 'HEAD');
    write(dest, 'minha-marca.txt', 'não apague\n');

    const second = cli(['install'], { cwd: project, home, env });
    assert.equal(second.status, 0, second.out);
    assert.match(second.out, /Pasta já existe/);
    assert.match(second.out, /Já está na versão mais recente/);
    assert.equal(git(dest, 'rev-parse', 'HEAD'), head);
    assert.equal(fs.readFileSync(path.join(dest, 'minha-marca.txt'), 'utf8'), 'não apague\n');
  });

  it('falha de clone sai com exit 1', () => {
    const project = mkTmp('ajeito-proj-');
    const home = mkTmp('ajeito-home-');
    const r = cli(['install'], { cwd: project, home, env: { AJEITO_REPO_URL: path.join(project, 'nao-existe.git') } });
    assert.equal(r.status, 1);
    assert.match(r.out, /Falha ao clonar/);
  });
});
