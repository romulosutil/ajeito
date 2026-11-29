import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve('.');
const CLI_PATH = path.join(ROOT, 'scripts', 'ajeito-cli.mjs');
const CLI_DIR = path.join(ROOT, 'scripts', 'cli');
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n').length;
const cliFiles = () => fs.readdirSync(CLI_DIR).filter((f) => f.endsWith('.mjs')).sort();

function runCli(args, opts = {}) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    cwd: opts.cwd || os.tmpdir(),
    env: { ...process.env, AJEITO_PORT: '47992' },
    timeout: 30000,
  });
}

describe('CLI modular (scripts/cli/)', () => {
  it('a entrada ajeito-cli.mjs é fina e nenhum módulo passa de ~600 linhas', () => {
    assert.ok(lines(CLI_PATH) < 200, 'ajeito-cli.mjs deve ter < 200 linhas');
    for (const f of cliFiles()) {
      assert.ok(lines(path.join(CLI_DIR, f)) <= 600, `scripts/cli/${f} passou de 600 linhas`);
    }
  });

  it('todo import relativo da entrada e dos módulos resolve para um arquivo existente', () => {
    const files = [CLI_PATH, ...cliFiles().map((f) => path.join(CLI_DIR, f))];
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const target = path.resolve(path.dirname(file), m[1]);
        assert.ok(fs.existsSync(target), `${path.relative(ROOT, file)} importa ${m[1]} que não existe`);
      }
    }
  });

  it('o instalador clona/linka o repositório inteiro: não mantém lista de arquivos a copiar', () => {
    const src = fs.readFileSync(path.join(CLI_DIR, 'install.mjs'), 'utf8');
    assert.doesNotMatch(src, /copyFileSync|cpSync|readdirSync|REQUIRED_FILES/);
    assert.match(src, /git clone/);
    assert.match(src, /symlinkSync/);
  });

  it('o link simbólico do install aponta para a raiz do repo (que contém scripts/cli/)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-mod-'));
    try {
      const proj = path.join(tmp, 'proj');
      fs.mkdirSync(proj);
      const target = path.join(tmp, 'skill');
      const r = runCli(['install', '--link', '--path', target], { cwd: proj });
      assert.equal(r.status, 0, r.stderr);
      assert.ok(fs.existsSync(path.join(target, 'scripts', 'cli', 'config.mjs')), 'link não expõe scripts/cli/');
      assert.ok(fs.existsSync(path.join(target, 'scripts', 'ajeito-cli.mjs')));
      // O CLI vindo da cópia instalada (via link) também funciona
      const v = spawnSync(process.execPath, [path.join(target, 'scripts', 'ajeito-cli.mjs'), 'version'], {
        encoding: 'utf8',
      });
      assert.match(v.stdout, /^v\d+\.\d+\.\d+/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('versão e comando desconhecido mantêm o contrato (saída e exit code)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const v = runCli(['--version']);
    assert.equal(v.status, 0);
    assert.equal(v.stdout.trim(), `v${pkg.version}`);

    const bad = runCli(['bogus']);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Comando desconhecido: bogus/);
    assert.match(bad.stdout, /node <pasta-da-skill>\/scripts\/ajeito-cli\.mjs <comando>/);

    const help = runCli(['--help']);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /porta 47992/);
  });

  it('inject e clean funcionam de ponta a ponta através dos módulos', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-cli-mod-'));
    try {
      const html = path.join(tmp, 'index.html');
      fs.writeFileSync(html, '<html>\n<body>\n<p>x</p>\n</body>\n</html>\n');
      const inj = runCli(['inject'], { cwd: tmp });
      assert.equal(inj.status, 0, inj.stderr);
      assert.match(fs.readFileSync(html, 'utf8'), /data-ajeito/);
      assert.ok(fs.existsSync(path.join(tmp, '.ajeito-state.json')));

      const clean = runCli(['clean'], { cwd: tmp });
      assert.equal(clean.status, 0, clean.stderr);
      assert.doesNotMatch(fs.readFileSync(html, 'utf8'), /data-ajeito/);
      assert.ok(!fs.existsSync(path.join(tmp, '.ajeito-state.json')));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
