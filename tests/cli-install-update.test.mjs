import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync, spawnSync } from 'node:child_process';

const CLI_PATH = path.resolve('scripts/ajeito-cli.mjs');

/** Roda a CLI com HOME isolado (nunca toca ~/.claude nem ~/.gemini reais). */
function runCli(args, cwd) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-home-'));
  try {
    const r = spawnSync(process.execPath, [CLI_PATH, ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 60000,
      env: { ...process.env, HOME: home, USERPROFILE: home },
    });
    return { status: r.status, out: r.stdout + r.stderr };
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}

describe('Ajeito CLI — install e update', () => {
  it('exibe o banner de ajuda com os novos comandos de install e update', () => {
    const output = execSync(`node "${CLI_PATH}" --help`, { encoding: 'utf8' });
    assert.ok(output.includes('npx ajeito <comando>'));
    assert.ok(output.includes('install'));
    assert.ok(output.includes('update'));
    assert.ok(output.includes('--global'));
  });

  it('detecta instalações git locais existentes no comando update (e falha sem remoto, exit 1)', () => {
    const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-proj-'));
    const localSkill = path.join(tmpProject, '.agents', 'skills', 'ajeito');
    fs.mkdirSync(localSkill, { recursive: true });

    try {
      // Repo git sem remoto "origin": simula uma instalação quebrada
      execSync('git init -q -b main', { cwd: localSkill, stdio: 'ignore' });

      const r = runCli(['update', '--local'], tmpProject);

      assert.ok(r.out.includes('Local (.agents/skills/ajeito)'));
      assert.ok(r.out.includes('Falhou'), 'informa a falha da instalação');
      assert.ok(r.out.includes('1 com falha'), 'resumo final conta a falha');
      assert.equal(r.status, 1, 'exit code ≠ 0 quando alguma instalação falha');
    } finally {
      fs.rmSync(tmpProject, { recursive: true, force: true });
    }
  });

  it('informa amigavelmente quando nenhuma instalação for encontrada no update', () => {
    const tmpEmpty = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-empty-'));

    try {
      const r = runCli(['update', '--local'], tmpEmpty);

      assert.equal(r.status, 0);
      assert.ok(r.out.includes('Nenhuma instalação do Ajeito encontrada'));
      assert.ok(r.out.includes('npx --yes github:romulosutil/ajeito install'));
    } finally {
      fs.rmSync(tmpEmpty, { recursive: true, force: true });
    }
  });

  it('executa sincronização quando a pasta já existe no comando install (sem falhar o install)', () => {
    const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-exist-'));
    const targetDir = path.join(tmpProject, 'custom-skill');
    fs.mkdirSync(targetDir, { recursive: true });

    try {
      execSync('git init -q -b main', { cwd: targetDir, stdio: 'ignore' });

      const r = runCli(['install', '--path', targetDir], tmpProject);

      assert.equal(r.status, 0, r.out);
      assert.ok(r.out.includes('Pasta já existe'));
      assert.ok(r.out.includes('Sincronizando'));
      assert.ok(r.out.includes(`Destino: ${targetDir}`));
    } finally {
      fs.rmSync(tmpProject, { recursive: true, force: true });
    }
  });
});
