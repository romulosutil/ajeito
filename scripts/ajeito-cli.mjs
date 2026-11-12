#!/usr/bin/env node
/**
 * Ajeito — CLI Orquestradora para Agent Skills (`start`, `inject`, `wait`, `clean`)
 * Chamada automaticamente pelo Claude Code / Cursor quando o usuário diz "bora ajeitar".
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PKG_PATH = path.join(__dirname, '..', 'package.json');
let PKG_VERSION = '1.1.0';
try {
  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
  PKG_VERSION = pkg.version || PKG_VERSION;
} catch {}

const PORT = Number(process.env.AJEITO_PORT || 4747);
const SERVER_SCRIPT = path.join(__dirname, 'ajeito-server.mjs');
const STATE_FILE = path.join(process.cwd(), '.ajeito-state.json');
const LAST_PAYLOAD_FILE = path.join(process.cwd(), '.ajeito-last-payload.json');

const SCRIPT_TAG_HTML = `<script src="http://localhost:${PORT}/ajeito-canvas.js" defer data-ajeito="true"></script>`;
const SCRIPT_TAG_JSX = `<script src="http://localhost:${PORT}/ajeito-canvas.js" defer data-ajeito="true" />`;

/**
 * Candidatos de arquivos raiz em ordem de prioridade para projetos modernos
 * (Next.js App Router, Vite/HTML, Next.js Pages Router, Remix, Astro, Nuxt/Vue)
 */
const ENTRYPOINT_CANDIDATES = [
  'src/app/layout.tsx',
  'src/app/layout.jsx',
  'app/layout.tsx',
  'app/layout.jsx',
  'index.html',
  'public/index.html',
  'src/index.html',
  'src/app.html',
  'app.vue',
  'src/App.vue',
  'src/layouts/Layout.astro',
  'src/pages/_document.tsx',
  'src/pages/_document.jsx',
  'pages/_document.tsx',
  'pages/_document.jsx',
  'src/pages/_app.tsx',
  'pages/_app.tsx',
  'app/root.tsx',
];

function checkServerHealth() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${PORT}/health`, { timeout: 1200 }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed && parsed.status === 'ok' ? parsed : null);
        } catch {
          resolve(null);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

async function startServer() {
  const existing = await checkServerHealth();
  if (existing) {
    console.log(`✅ Ajeito Server já está ativo em http://localhost:${PORT} (PID: ${existing.pid})`);
    return;
  }

  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    detached: true,
    stdio: 'ignore',
    env: { ...process.env, AJEITO_PORT: String(PORT) },
  });
  child.unref();

  // Aguarda até 3 segundos para confirmar que o servidor subiu
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const health = await checkServerHealth();
    if (health) {
      console.log(`🚀 Ajeito Server v${PKG_VERSION} iniciado em http://localhost:${PORT} (PID: ${health.pid})`);
      return;
    }
  }

  console.error(`⚠️ Não foi possível confirmar o início do Ajeito Server na porta ${PORT}.`);
  process.exit(1);
}

function findProjectEntrypoint(customTarget) {
  const rootDir = process.cwd();
  if (customTarget) {
    const resolved = path.resolve(rootDir, customTarget);
    if (fs.existsSync(resolved)) return resolved;
  }

  for (const relPath of ENTRYPOINT_CANDIDATES) {
    const fullPath = path.join(rootDir, relPath);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
  }

  // Busca inteligente em subdiretórios comuns de 1º nível (prototype, frontend, client, app, web, ui, demo)
  const commonSubdirs = ['prototype', 'frontend', 'client', 'app', 'web', 'ui', 'demo'];
  for (const sub of commonSubdirs) {
    const subDir = path.join(rootDir, sub);
    if (fs.existsSync(subDir)) {
      try {
        if (fs.statSync(subDir).isDirectory()) {
          for (const relPath of ENTRYPOINT_CANDIDATES) {
            const candidate = path.join(subDir, relPath);
            if (fs.existsSync(candidate)) {
              return candidate;
            }
          }
        }
      } catch {}
    }
  }

  return null;
}

function injectScriptTag(customTarget) {
  const targetFile = findProjectEntrypoint(customTarget);
  if (!targetFile) {
    console.error(
      '⚠️ Nenhum arquivo de entrada padrão (layout.tsx, index.html, _document.tsx) encontrado automaticamente.'
    );
    console.log(`Adicione manualmente no seu HTML/Layout:\n  ${SCRIPT_TAG_HTML}`);
    process.exit(1);
  }

  const content = fs.readFileSync(targetFile, 'utf8');

  // Idempotência: se já estiver injetado, não duplica
  if (content.includes('data-ajeito') || content.includes('/ajeito-canvas.js')) {
    console.log(`✅ Script do Ajeito já está presente em ${path.relative(process.cwd(), targetFile)}`);
    return;
  }

  const isJsx = /\.(tsx|jsx)$/.test(targetFile);
  const tagToInject = isJsx ? SCRIPT_TAG_JSX : SCRIPT_TAG_HTML;

  let updatedContent = content;

  if (content.includes('</body>')) {
    const hasOwnLine = /(?:\r?\n)[ \t]*<\/body>/.test(content);
    const replacement = hasOwnLine ? `  ${tagToInject}\n</body>` : `\n  ${tagToInject}\n</body>`;
    updatedContent = content.replace('</body>', replacement);
  } else if (content.includes('</head>')) {
    const hasOwnLine = /(?:\r?\n)[ \t]*<\/head>/.test(content);
    const replacement = hasOwnLine ? `  ${tagToInject}\n</head>` : `\n  ${tagToInject}\n</head>`;
    updatedContent = content.replace('</head>', replacement);
  } else if (content.includes('</Html>')) {
    const hasOwnLine = /(?:\r?\n)[ \t]*<\/Html>/.test(content);
    const replacement = hasOwnLine ? `  ${tagToInject}\n</Html>` : `\n  ${tagToInject}\n</Html>`;
    updatedContent = content.replace('</Html>', replacement);
  } else {
    console.error(
      `⚠️ Não foi encontrada uma tag </body> ou </head> em ${path.relative(process.cwd(), targetFile)}.`
    );
    console.log(`Adicione manualmente:\n  ${tagToInject}`);
    process.exit(1);
  }

  fs.writeFileSync(targetFile, updatedContent, 'utf8');

  // Registra qual arquivo foi alterado para que o `clean` saiba exatamente o que reverter
  try {
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify(
        {
          injectedFile: path.relative(process.cwd(), targetFile),
          timestamp: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf8'
    );
  } catch {
    // Ignora falha ao gravar state auxiliar
  }

  console.log(`✨ Canvas do Ajeito injetado com sucesso em: ${path.relative(process.cwd(), targetFile)}`);
}

function cleanInjectedScript() {
  const rootDir = process.cwd();
  const filesToCheck = new Set();

  if (fs.existsSync(STATE_FILE)) {
    try {
      const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (state.injectedFile) {
        filesToCheck.add(path.resolve(rootDir, state.injectedFile));
      }
    } catch {
      // Ignora erro de parse
    }
  }

  for (const candidate of ENTRYPOINT_CANDIDATES) {
    const full = path.join(rootDir, candidate);
    if (fs.existsSync(full)) filesToCheck.add(full);
  }

  const commonSubdirs = ['prototype', 'frontend', 'client', 'app', 'web', 'ui', 'demo'];
  for (const sub of commonSubdirs) {
    const subDir = path.join(rootDir, sub);
    if (fs.existsSync(subDir)) {
      try {
        if (fs.statSync(subDir).isDirectory()) {
          for (const relPath of ENTRYPOINT_CANDIDATES) {
            const candidate = path.join(subDir, relPath);
            if (fs.existsSync(candidate)) filesToCheck.add(candidate);
          }
        }
      } catch {}
    }
  }

  let cleanedCount = 0;
  // Remove linhas que contenham data-ajeito ou ajeito-canvas.js
  const tagLineRegex = /^[ \t]*<script[^>]*?(?:data-ajeito|ajeito-canvas\.js)[^>]*?(?:><\/script>|\/>)\r?\n?/gim;
  const tagInlineRegex = /[ \t]*<script[^>]*?(?:data-ajeito|ajeito-canvas\.js)[^>]*?(?:><\/script>|\/>)\r?\n?/gim;

  for (const file of filesToCheck) {
    if (!fs.existsSync(file)) continue;
    const original = fs.readFileSync(file, 'utf8');
    if (original.includes('data-ajeito') || original.includes('ajeito-canvas.js')) {
      let cleaned = original.replace(tagLineRegex, '');
      if (cleaned.includes('data-ajeito') || cleaned.includes('ajeito-canvas.js')) {
        cleaned = cleaned.replace(tagInlineRegex, '');
      }
      fs.writeFileSync(file, cleaned, 'utf8');
      cleanedCount++;
      console.log(`🧹 Tag do Ajeito removida de: ${path.relative(rootDir, file)}`);
    }
  }

  if (fs.existsSync(STATE_FILE)) {
    try {
      fs.unlinkSync(STATE_FILE);
    } catch {}
  }

  if (fs.existsSync(LAST_PAYLOAD_FILE)) {
    try {
      fs.unlinkSync(LAST_PAYLOAD_FILE);
    } catch {}
  }

  // Solicita desligamento do servidor em background
  const req = http.request(
    `http://127.0.0.1:${PORT}/shutdown`,
    { method: 'POST', timeout: 1000 },
    () => {}
  );
  req.on('error', () => {});
  req.end();

  if (cleanedCount === 0) {
    console.log('🧹 Nenhum arquivo precisou de limpeza (working tree já estava limpo).');
  }
}

async function waitForBrowserApply() {
  const health = await checkServerHealth();
  if (!health) {
    await startServer();
  }

  const req = http.get(`http://127.0.0.1:${PORT}/wait`, (res) => {
    let rawData = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => (rawData += chunk));
    res.on('end', () => {
      // Imprime exclusivamente o JSON puro no stdout para o Agente consumir
      process.stdout.write(rawData.trim() + '\n');
      process.exit(0);
    });
  });

  req.on('error', (err) => {
    console.error(`[Ajeito Wait Error]: ${err.message}`);
    process.exit(1);
  });
}

const REPO_URL = 'https://github.com/romulosutil/ajeito.git';

function checkGitInstalled() {
  try {
    execSync('git --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function handleInstall(args = []) {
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
        : path.resolve(__dirname, '..');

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

async function handleUpdate(args = []) {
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

// Roteador de subcomandos da CLI
const [, , command, ...rawArgs] = process.argv;
const arg = rawArgs[0];

switch (command) {
  case 'install':
  case 'setup':
    await handleInstall(rawArgs);
    break;
  case 'update':
  case 'upgrade':
    await handleUpdate(rawArgs);
    break;
  case 'start':
    await startServer();
    break;
  case 'inject':
    injectScriptTag(arg);
    break;
  case 'wait':
    await waitForBrowserApply();
    break;
  case 'clean':
  case 'stop':
    cleanInjectedScript();
    break;
  case 'version':
  case '-v':
  case '--version':
    console.log(`v${PKG_VERSION}`);
    break;
  case '--help':
  case '-h':
  case 'help':
  default:
    console.log(`
🎨 Ajeito v${PKG_VERSION} — Canvas Visual Interativo no Localhost ("Figma no Localhost")

Uso:
  npx ajeito <comando> [opções]

Comandos principais:
  install             Instala a skill no projeto atual (.agents/skills/ajeito)
  update              Busca instalações e sincroniza a versão mais recente do GitHub
  start               Inicia o servidor local na porta ${PORT}
  inject              Injeta a tag do canvas no layout/HTML do projeto
  wait                Aguarda o clique em "Ajeitar Código" no navegador
  clean               Remove a tag injetada e encerra o servidor

Opções de instalação (npx ajeito install):
  --global, -g        Instala globalmente (~/.gemini/config/skills/ajeito)
  --claude            Instala na pasta do Claude Code (.claude/skills/ajeito)
  --cursor            Instala na pasta do Cursor (.cursor/skills/ajeito)
  --windsurf          Instala na pasta do Windsurf (.windsurf/skills/ajeito)
  --link [caminho]    Cria atalho simbólico da pasta de desenvolvimento (ideal para dev)
  --path <caminho>    Instala em um diretório personalizado

Opções de atualização (ajeito update):
  --global, -g        Atualiza apenas as instalações globais
  --local, -l         Atualiza apenas as instalações do projeto atual
  --force, -f         Descarta alterações locais conflitantes e força a versão mais recente
`.trim());
    break;
}