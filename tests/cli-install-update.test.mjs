import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';

const CLI_PATH = path.resolve('scripts/ajeito-cli.mjs');

describe('Ajeito CLI — install e update', () => {
  it('exibe o banner de ajuda com os novos comandos de install e update', () => {
    const output = execSync(`node "${CLI_PATH}" --help`, { encoding: 'utf8' });
    assert.ok(output.includes('npx ajeito <comando>'));
    assert.ok(output.includes('install'));
    assert.ok(output.includes('update'));
    assert.ok(output.includes('--global'));
  });

  it('detecta instalações git locais existentes no comando update', () => {
    const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-proj-'));
    const localSkill = path.join(tmpProject, '.agents', 'skills', 'ajeito');
    fs.mkdirSync(localSkill, { recursive: true });

    try {
      // Inicializa um repo git simulando a skill instalada
      execSync('git init', { cwd: localSkill, stdio: 'ignore' });

      const output = execSync(`node "${CLI_PATH}" update --local`, {
        cwd: tmpProject,
        encoding: 'utf8',
      });

      assert.ok(output.includes('Local (.agents/skills/ajeito)'));
      assert.ok(output.includes('git pull origin main') || output.includes('Puxando atualizações'));
    } finally {
      fs.rmSync(tmpProject, { recursive: true, force: true });
    }
  });

  it('informa amigavelmente quando nenhuma instalação for encontrada no update', () => {
    const tmpEmpty = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-empty-'));

    try {
      const output = execSync(`node "${CLI_PATH}" update --local`, {
        cwd: tmpEmpty,
        encoding: 'utf8',
      });

      assert.ok(output.includes('Nenhuma instalação do Ajeito encontrada'));
      assert.ok(output.includes('npx ajeito install'));
    } finally {
      fs.rmSync(tmpEmpty, { recursive: true, force: true });
    }
  });

  it('executa sincronização quando a pasta já existe no comando install', () => {
    const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-test-exist-'));
    const targetDir = path.join(tmpProject, 'custom-skill');
    fs.mkdirSync(targetDir, { recursive: true });

    try {
      execSync('git init', { cwd: targetDir, stdio: 'ignore' });

      const output = execSync(`node "${CLI_PATH}" install --path "${targetDir}"`, {
        encoding: 'utf8',
      });

      assert.ok(output.includes('Pasta já existe'));
      assert.ok(output.includes('Sincronizando'));
    } finally {
      fs.rmSync(tmpProject, { recursive: true, force: true });
    }
  });
});
