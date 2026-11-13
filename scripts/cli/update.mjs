/**
 * Ajeito CLI — `update` / `upgrade`: sincroniza instalações existentes com o GitHub.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { checkGitInstalled } from './git.mjs';

export async function handleUpdate(args = []) {
  if (!checkGitInstalled()) {
    console.error('❌ [Ajeito] Erro: O comando "git" não foi encontrado no seu PATH.');
    process.exit(1);
  }

  const isGlobalOnly = args.includes('--global') || args.includes('-g');
  const isLocalOnly = args.includes('--local') || args.includes('-l');
  const isForce = args.includes('--force') || args.includes('-f');
  const home = os.homedir();

  console.log(`\n🔄 [Ajeito] Buscando instalações para atualizar...\n`);

  const candidates = [];

  if (!isGlobalOnly) {
    candidates.push(
      { label: 'Local (.agents/skills/ajeito)', path: path.join(process.cwd(), '.agents', 'skills', 'ajeito') },
      { label: 'Local (.agent/skills/ajeito)', path: path.join(process.cwd(), '.agent', 'skills', 'ajeito') },
      { label: 'Local (.claude/skills/ajeito)', path: path.join(process.cwd(), '.claude', 'skills', 'ajeito') },
      { label: 'Local (.cursor/skills/ajeito)', path: path.join(process.cwd(), '.cursor', 'skills', 'ajeito') },
      { label: 'Local (.windsurf/skills/ajeito)', path: path.join(process.cwd(), '.windsurf', 'skills', 'ajeito') }
    );
  }

  if (!isLocalOnly) {
    candidates.push(
      { label: 'Global Antigravity (~/.gemini)', path: path.join(home, '.gemini', 'config', 'skills', 'ajeito') },
      { label: 'Global Claude (~/.claude)', path: path.join(home, '.claude', 'skills', 'ajeito') }
    );
  }

  let foundCount = 0;
  let updatedCount = 0;

  for (const item of candidates) {
    if (!fs.existsSync(item.path)) continue;

    foundCount++;
    console.log(`📍 Encontrada instalação [${item.label}]:`);
    console.log(`   Caminho: ${item.path}`);

    try {
      const stat = fs.lstatSync(item.path);
      if (stat.isSymbolicLink()) {
        const real = fs.realpathSync(item.path);
        console.log(`   🔗 É um link simbólico para: ${real}`);
        console.log(`   💡 Suas alterações no código-fonte já são refletidas automaticamente.\n`);
        continue;
      }
    } catch {}

    const gitDir = path.join(item.path, '.git');
    if (fs.existsSync(gitDir)) {
      try {
        if (isForce) {
          console.log(`   ⚡ Forçando atualização limpa (git fetch + reset --hard origin/main)...`);
          execSync('git fetch origin main', { cwd: item.path, stdio: 'ignore' });
          const out = execSync('git reset --hard origin/main', { cwd: item.path, encoding: 'utf8' });
          console.log(`   ${out.trim()}`);
          console.log(`   ✨ Atualizado com sucesso para a versão mais recente do GitHub!\n`);
          updatedCount++;
        } else {
          console.log(`   Puxando atualizações do GitHub (git pull origin main)...`);
          const out = execSync('git pull origin main', { cwd: item.path, encoding: 'utf8' });
          const trimmed = out.trim();
          console.log(`   ${trimmed}`);
          if (
            trimmed.toLowerCase().includes('already up to date') ||
            trimmed.toLowerCase().includes('já está atualizado')
          ) {
            console.log(`   ✅ Já está na versão mais recente!\n`);
          } else {
            console.log(`   ✨ Atualizado com sucesso!\n`);
            updatedCount++;
          }
        }
      } catch (err) {
        console.error(`   ❌ Falha ao atualizar: ${err.message}`);
        console.log(`   💡 Dica: Se houver alterações locais conflitantes na pasta da skill, execute:`);
        console.log(`      npx ajeito update --force\n`);
      }
    } else {
      console.log(`   ⚠️ Pasta encontrada, mas não é um repositório git.\n`);
    }
  }

  if (foundCount === 0) {
    console.log(`⚠️ Nenhuma instalação do Ajeito encontrada.`);
    console.log(`   Para instalar neste projeto: npx ajeito install`);
    console.log(`   Para instalar globalmente:   npx ajeito install --global\n`);
  } else {
    console.log(`🎉 Verificação concluída!`);
  }
}
