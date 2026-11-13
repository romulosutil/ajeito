/**
 * Ajeito CLI — `install` / `setup`: instala a skill (clone do repositório ou link simbólico).
 * A instalação clona o repositório inteiro (ou linka a pasta de desenvolvimento), então novos
 * módulos em `scripts/` (incl. `scripts/cli/`) acompanham a skill sem lista de arquivos.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { REPO_URL, SCRIPTS_DIR } from './config.mjs';
import { checkGitInstalled } from './git.mjs';

export async function handleInstall(args = []) {
  if (!checkGitInstalled()) {
    console.error('❌ [Ajeito] Erro: O comando "git" não foi encontrado no seu PATH.');
    console.error('   Por favor, instale o Git antes de prosseguir: https://git-scm.com');
    process.exit(1);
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
  } else {
    // Local no projeto atual
    if (isClaude) {
      targets.push({
        name: 'Claude Code (Local no Projeto)',
        path: path.join(process.cwd(), '.claude', 'skills', 'ajeito'),
      });
    } else if (isCursor) {
      targets.push({
        name: 'Cursor (Local no Projeto)',
        path: path.join(process.cwd(), '.cursor', 'skills', 'ajeito'),
      });
    } else if (isWindsurf) {
      targets.push({
        name: 'Windsurf (Local no Projeto)',
        path: path.join(process.cwd(), '.windsurf', 'skills', 'ajeito'),
      });
    } else {
      // Padrão Antigravity / Universal (.agents/skills/ajeito)
      targets.push({
        name: 'Google Antigravity (Local no Projeto)',
        path: path.join(process.cwd(), '.agents', 'skills', 'ajeito'),
      });
    }
  }

  for (const target of targets) {
    console.log(`📦 Configurando para ${target.name}...`);
    console.log(`   Destino: ${target.path}`);

    // Se a pasta já existir:
    if (fs.existsSync(target.path)) {
      console.log(`   ℹ️ Pasta já existe em ${target.path}.`);
      const gitDir = path.join(target.path, '.git');
      if (fs.existsSync(gitDir)) {
        console.log(`   🔄 Sincronizando com a versão mais recente do GitHub...`);
        try {
          const out = execSync('git pull origin main', { cwd: target.path, encoding: 'utf8' });
          console.log(`   ${out.trim()}`);
          console.log(`   ✅ Sincronizado com sucesso!\n`);
        } catch (err) {
          console.warn(`   ⚠️ Não foi possível atualizar agora: ${err.message}\n`);
        }
      } else {
        console.log(`   ⚠️ A pasta existe mas não é um repositório git.\n`);
      }
      continue;
    }

    const parentDir = path.dirname(target.path);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    if (isLink) {
      const sourceDir = explicitLinkTarget
        ? path.resolve(process.cwd(), explicitLinkTarget)
        : path.resolve(SCRIPTS_DIR, '..');

      try {
        const linkType = process.platform === 'win32' ? 'junction' : 'dir';
        fs.symlinkSync(sourceDir, target.path, linkType);
        console.log(`   🔗 Link simbólico criado apontando para: ${sourceDir}\n`);
      } catch (err) {
        console.warn(`   ⚠️ Não foi possível criar link simbólico (${err.message}).`);
        console.log(`   📥 Clonando diretamente do repositório (${REPO_URL})...`);
        try {
          execSync(`git clone ${REPO_URL} "${target.path}"`, { stdio: 'inherit' });
          console.log(`   ✅ Clonado com sucesso!\n`);
        } catch (cloneErr) {
          console.error(`   ❌ Falha ao clonar repositório: ${cloneErr.message}\n`);
        }
      }
    } else {
      console.log(`   📥 Clonando do repositório (${REPO_URL})...`);
      try {
        execSync(`git clone ${REPO_URL} "${target.path}"`, { stdio: 'inherit' });
        console.log(`   ✅ Clonado com sucesso!\n`);
      } catch (err) {
        console.error(`   ❌ Falha ao clonar repositório: ${err.message}\n`);
      }
    }
  }

  console.log(`✨ Instalação concluída!
No seu projeto, basta abrir o assistente e dizer: "bora ajeitar" (ou "/ajeito").
Para atualizar no futuro: npx ajeito update
`);
}
