/** Instala o clone completo da skill ou cria um link para um checkout existente. */
import fs from 'node:fs';
import path from 'node:path';
import { NPX_GITHUB, REPO_URL, SCRIPTS_DIR } from './config.mjs';
import { checkGitInstalled, git } from './git.mjs';
import { installTargets } from './skill-paths.mjs';
import { verifyInstallation } from './skill-integrity.mjs';
import { updateInstallation } from './update.mjs';

const CLONE_TIMEOUT_MS = 180_000;

function requireUsableInstallation(dir) {
  const integrity = verifyInstallation(dir);
  if (!integrity.ok) throw new Error(integrity.errors.join('\n   '));
  for (const warning of integrity.warnings) console.warn(`   ⚠️ ${warning}`);
  return integrity.version;
}

async function installClone(repoUrl, dest) {
  // git clone faz checkout no diretório temporário. Só exponha uma instalação íntegra.
  const parent = path.dirname(dest);
  const temporaryDir = fs.mkdtempSync(path.toNamespacedPath(path.join(parent, '.aj-')));
  const staging = path.join(parent, path.basename(temporaryDir));
  let moved = false;
  try {
    const config = process.platform === 'win32' ? ['-c', 'core.longpaths=true'] : [];
    // No Windows, a primeira opção vale desde a criação do clone e a segunda fica no .git/config.
    const result = await git([...config, 'clone', ...config, '--', repoUrl, staging], { timeout: CLONE_TIMEOUT_MS });
    if (!result.ok) {
      const details = result.stderr.trim().split(/\r?\n/).filter((line) => !/^Cloning into /.test(line));
      const reason = result.timedOut ? 'tempo esgotado' : details.slice(0, 4).join(' | ') || `git terminou com código ${result.code}`;
      throw new Error(`Falha ao clonar repositório: ${reason}`);
    }

    const version = requireUsableInstallation(staging);
    if (fs.lstatSync(dest, { throwIfNoEntry: false })) throw new Error('O destino passou a existir durante a instalação.');
    fs.renameSync(staging, dest);
    moved = true;
    console.log('   ✅ Clonado e validado.');
    return version;
  } finally {
    if (!moved) fs.rmSync(staging, { recursive: true, force: true });
  }
}

async function installTarget(dest, linkSource) {
  const existing = fs.lstatSync(dest, { throwIfNoEntry: false });
  if (existing) {
    console.log(`   ℹ️ Pasta já existe em ${dest}.`);
    const version = requireUsableInstallation(dest);
    if (existing.isSymbolicLink()) {
      console.log(`   🔗 Link válido para: ${fs.realpathSync(dest)}`);
    } else if (fs.existsSync(path.join(dest, '.git'))) {
      console.log('   🔄 Sincronizando com o repositório de origem...');
      const result = await updateInstallation(dest);
      if (result.status === 'updated') {
        const updatedVersion = requireUsableInstallation(dest);
        console.log(`   ✅ Atualizada: v${version} → v${updatedVersion}`);
        return updatedVersion;
      }
      if (result.status === 'current') console.log(`   ✅ Já está na versão mais recente (v${version})${result.note ? ` — ${result.note}` : ''}`);
      else console.warn(`   ⚠️ Instalação existente válida. Sincronização pendente: ${result.error}`);
    } else {
      console.log('   ✅ Instalação existente válida. Gerencie a atualização pela fonte da cópia.');
    }
    return version;
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (linkSource) {
    const version = requireUsableInstallation(linkSource);
    fs.symlinkSync(linkSource, dest, process.platform === 'win32' ? 'junction' : 'dir');
    console.log(`   🔗 Link criado para: ${linkSource}`);
    return version;
  }

  console.log('   📥 Clonando o repositório...');
  return installClone(process.env.AJEITO_REPO_URL || REPO_URL, dest);
}

export async function handleInstall(args = []) {
  let targets;
  try {
    targets = installTargets(args);
  } catch (err) {
    console.error(`❌ [Ajeito] ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const linkIndex = args.findIndex((arg) => arg === '--link' || arg === '--symlink');
  const linkArg = args[linkIndex + 1];
  const linkSource = linkIndex === -1 ? null
    : path.resolve(linkArg && !linkArg.startsWith('-') ? linkArg : path.join(SCRIPTS_DIR, '..'));
  if (!linkSource && !checkGitInstalled()) {
    console.error('❌ [Ajeito] Git não encontrado no PATH. Instale o Git: https://git-scm.com');
    process.exitCode = 1;
    return;
  }

  console.log('\n🎨 [Ajeito] Instalador de skill\n');
  let failures = 0;
  for (const target of targets) {
    console.log(`📦 Configurando para ${target.label}...\n   Destino: ${target.path}`);
    try {
      const version = await installTarget(target.path, linkSource);
      console.log(`📍 Instalado em: ${target.path} (v${version})\n`);
    } catch (err) {
      console.error(`   ❌ ${err.message}\n   Revise o destino e o acesso ao repositório.\n`);
      failures++;
    }
  }

  if (failures > 0) {
    console.error(`❌ Falha na instalação em ${failures} destino(s).`);
    process.exitCode = 1;
    return;
  }

  console.log(`✨ Instalação concluída!\nNo seu projeto, abra uma nova conversa no agente e diga: "bora ajeitar".\nPara atualizar: ${NPX_GITHUB} update\n`);
}
