/**
 * Ajeito CLI — `install` / `setup`: instala a skill (clone do repositório ou link simbólico).
 * A instalação clona o repositório inteiro (ou linka a pasta de desenvolvimento), então novos
 * módulos em `scripts/` (incl. `scripts/cli/`) acompanham a skill sem lista de arquivos.
 *
 * Idempotente: se o destino já existe, nada é recriado nem sobrescrito. Instalação git existente é
 * sincronizada pela mesma rotina segura do `update` (fast-forward only, sem descartar alterações).
 * O repositório de origem pode ser trocado com `AJEITO_REPO_URL` (forks e testes).
 *
 * Exit codes: 0 sucesso; 1 se git ausente ou se algum destino não pôde ser instalado (clone/link falhou,
 * arquivos essenciais ausentes após o clone).
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { NPX_GITHUB, REPO_URL, SCRIPTS_DIR } from './config.mjs';
import { checkGitInstalled, git } from './git.mjs';
import { updateInstallation, verifyInstallation, readInstalledVersion } from './update.mjs';

const CLONE_TIMEOUT_MS = 180_000;

/** Equivale a `git clone -- <url> <dest>`, via execFile (sem shell, sem interpolação do caminho). */
async function cloneInto(repoUrl, dest) {
  const res = await git(['clone', '--', repoUrl, dest], { timeout: CLONE_TIMEOUT_MS });
  if (res.ok) return { ok: true };
  const detail = (res.stderr || '').trim().split('\n').filter(Boolean).slice(-2).join(' | ');
  return { ok: false, error: res.timedOut ? 'tempo esgotado' : detail || `git terminou com código ${res.code}` };
}

function reportIntegrity(dir) {
  const v = verifyInstallation(dir);
  for (const m of v.missing) console.error(`   ❌ Arquivo essencial ausente: ${m}`);
  for (const w of v.warnings) console.warn(`   ⚠️ ${w}`);
  return v;
}

export async function handleInstall(args = []) {
  if (!checkGitInstalled()) {
    console.error('❌ [Ajeito] Erro: O comando "git" não foi encontrado no seu PATH.');
    console.error('   Por favor, instale o Git antes de prosseguir: https://git-scm.com');
    process.exitCode = 1;
    return;
  }

  const isGlobal = args.includes('--global') || args.includes('-g');
  const isClaude = args.includes('--claude');
  const isCursor = args.includes('--cursor');
  const isWindsurf = args.includes('--windsurf');
  const linkIndex = args.findIndex((a) => a === '--link' || a === '--symlink');
  const isLink = linkIndex !== -1;
  const explicitLinkTarget =
    isLink && args[linkIndex + 1] && !args[linkIndex + 1].startsWith('-') ? args[linkIndex + 1] : null;

  const pathIndex = args.indexOf('--path');
  const customPath = pathIndex !== -1 && args[pathIndex + 1] ? args[pathIndex + 1] : null;

  const repoUrl = process.env.AJEITO_REPO_URL || REPO_URL;
  const home = os.homedir();

  console.log(`\n🎨 [Ajeito] Instalador Automático de Skill\n`);

  const targets = [];

  if (customPath) {
    targets.push({
      name: 'Diretório Personalizado',
      path: path.resolve(process.cwd(), customPath),
    });
  } else if (isGlobal) {
    targets.push({
      name: 'Google Antigravity (Global)',
      path: path.join(home, '.gemini', 'config', 'skills', 'ajeito'),
    });
    if (isClaude || fs.existsSync(path.join(home, '.claude'))) {
      targets.push({
        name: 'Claude Code (Global)',
        path: path.join(home, '.claude', 'skills', 'ajeito'),
      });
    }
  } else if (isClaude) {
    targets.push({ name: 'Claude Code (Local no Projeto)', path: path.join(process.cwd(), '.claude', 'skills', 'ajeito') });
  } else if (isCursor) {
    targets.push({ name: 'Cursor (Local no Projeto)', path: path.join(process.cwd(), '.cursor', 'skills', 'ajeito') });
  } else if (isWindsurf) {
    targets.push({ name: 'Windsurf (Local no Projeto)', path: path.join(process.cwd(), '.windsurf', 'skills', 'ajeito') });
  } else {
    // Padrão Antigravity / Universal (.agents/skills/ajeito)
    targets.push({ name: 'Google Antigravity (Local no Projeto)', path: path.join(process.cwd(), '.agents', 'skills', 'ajeito') });
  }

  const done = [];
  let failures = 0;

  for (const target of targets) {
    console.log(`📦 Configurando para ${target.name}...`);
    console.log(`   Destino: ${target.path}`);

    // Destino já existe: idempotente, nunca sobrescreve.
    let existing = null;
    try {
      existing = fs.lstatSync(target.path);
    } catch {}
    if (existing) {
      console.log(`   ℹ️ Pasta já existe em ${target.path}.`);
      if (existing.isSymbolicLink()) {
        let real = target.path;
        try {
          real = fs.realpathSync(target.path);
        } catch {}
        console.log(`   🔗 É um link simbólico para: ${real} (nada a fazer).\n`);
        done.push({ ...target, version: readInstalledVersion(real) });
      } else if (fs.existsSync(path.join(target.path, '.git'))) {
        console.log(`   🔄 Sincronizando com a versão mais recente do GitHub...`);
        const r = await updateInstallation(target.path);
        if (r.status === 'updated') console.log(`   ✅ Atualizada: v${r.before ?? '?'} → v${r.after ?? '?'}`);
        else if (r.status === 'current') console.log(`   ✅ Já está na versão mais recente (v${r.before ?? '?'})${r.note ? ` — ${r.note}` : ''}`);
        else console.warn(`   ⚠️ Não foi possível atualizar agora: ${r.error}`);
        const v = reportIntegrity(target.path); // pasta pré-existente: só avisa, não falha
        console.log();
        done.push({ ...target, version: v.version });
      } else {
        console.log(`   ⚠️ A pasta existe mas não é um repositório git (não foi alterada).\n`);
      }
      continue;
    }

    fs.mkdirSync(path.dirname(target.path), { recursive: true });

    let installed = false;
    if (isLink) {
      const sourceDir = explicitLinkTarget
        ? path.resolve(process.cwd(), explicitLinkTarget)
        : path.resolve(SCRIPTS_DIR, '..');
      try {
        const linkType = process.platform === 'win32' ? 'junction' : 'dir';
        fs.symlinkSync(sourceDir, target.path, linkType);
        console.log(`   🔗 Link simbólico criado apontando para: ${sourceDir}\n`);
        done.push({ ...target, version: readInstalledVersion(sourceDir) });
        continue;
      } catch (err) {
        console.warn(`   ⚠️ Não foi possível criar link simbólico (${err.message}).`);
      }
    }

    console.log(`   📥 Clonando do repositório (${repoUrl})...`);
    const clone = await cloneInto(repoUrl, target.path);
    if (clone.ok) {
      installed = true;
      console.log(`   ✅ Clonado com sucesso!`);
      const v = reportIntegrity(target.path);
      if (!v.ok) failures++;
      console.log();
      done.push({ ...target, version: v.version });
    }
    if (!installed) {
      failures++;
      console.error(`   ❌ Falha ao clonar repositório: ${clone.error}\n`);
    }
  }

  if (done.length > 0) {
    console.log('📍 Instalado em:');
    for (const d of done) console.log(`   ${d.path}${d.version ? ` (v${d.version})` : ''}`);
    console.log();
  }
  if (failures > 0) {
    console.error(`❌ Instalação concluída com ${failures} falha(s).`);
    process.exitCode = 1;
    return;
  }

  console.log(`✨ Instalação concluída!
No seu projeto, basta abrir o assistente e dizer: "bora ajeitar" (ou "/ajeito").
Para atualizar no futuro: ${NPX_GITHUB} update
`);
}
