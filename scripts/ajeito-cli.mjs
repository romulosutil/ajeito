#!/usr/bin/env node
/**
 * Ajeito — CLI Orquestradora para Agent Skills (`start`, `inject`, `wait`, `clean`, `build`, `emit`)
 * Chamada automaticamente pelo Claude Code / Cursor quando o usuário diz "bora ajeitar".
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateSyntax, validateFile, safeWriteFile, formatErrorReport } from './ast-validator.mjs';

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

async function startServer(options = {}) {
  const watch = Boolean(options.watch);
  const existing = await checkServerHealth();
  if (existing) {
    console.log(`✅ Ajeito Server já está ativo em http://localhost:${PORT} (PID: ${existing.pid})`);
    if (watch && !existing.watchMode) {
      console.log('   ℹ️ O servidor ativo não está em modo watch. Rode `npx ajeito clean` e depois `npx ajeito start --watch`.');
    }
    return;
  }

  const childEnv = { ...process.env, AJEITO_PORT: String(PORT) };
  if (watch) childEnv.AJEITO_WATCH = '1';

  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    detached: true,
    stdio: 'ignore',
    env: childEnv,
  });
  child.unref();

  // Aguarda até 3 segundos para confirmar que o servidor subiu
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const health = await checkServerHealth();
    if (health) {
      console.log(`🚀 Ajeito Server v${PKG_VERSION} iniciado em http://localhost:${PORT} (PID: ${health.pid})`);
      if (watch) {
        console.log('👀 Modo watch ativo: alterações em src-canvas/ recompilam o canvas e recarregam o navegador.');
      }
      return;
    }
  }

  console.error(`⚠️ Não foi possível confirmar o início do Ajeito Server na porta ${PORT}.`);
  process.exit(1);
}

/** Primeira ocorrência de `token` fora de comentários HTML (`<!-- ... -->`); -1 se não houver. */
function indexOutsideHtmlComments(content, token) {
  const comments = [];
  const re = /<!--[\s\S]*?(?:-->|$)/g;
  let m;
  while ((m = re.exec(content)) !== null) comments.push([m.index, m.index + m[0].length]);
  let from = 0;
  for (;;) {
    const idx = content.indexOf(token, from);
    if (idx === -1) return -1;
    if (!comments.some(([start, end]) => idx >= start && idx < end)) return idx;
    from = idx + 1;
  }
}

function findProjectEntrypoint(customTarget) {
  const rootDir = process.cwd();
  if (customTarget) {
    // Alvo explícito: nunca cai na autodetecção (evita modificar outro arquivo sem querer)
    const resolved = path.resolve(rootDir, customTarget);
    return fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : null;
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
  if (!targetFile && customTarget) {
    console.error(`❌ Arquivo de destino não encontrado: ${customTarget}`);
    process.exit(1);
  }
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
  // Preserva o final de linha dominante do arquivo (CRLF vs LF)
  const eol = content.includes('\r\n') ? '\r\n' : '\n';

  // Ignora fechamentos que aparecem dentro de comentários HTML (`<!-- </body> -->`)
  const closer = ['</body>', '</head>', '</Html>']
    .map((token) => ({ token, index: indexOutsideHtmlComments(content, token) }))
    .find((c) => c.index !== -1);

  if (closer) {
    const { index } = closer;
    const lineStart = Math.max(content.lastIndexOf('\n', index - 1) + 1, 0);
    const hasOwnLine = lineStart > 0 && /^[ \t]*$/.test(content.slice(lineStart, index));
    const insertion = hasOwnLine ? `  ${tagToInject}${eol}` : `${eol}  ${tagToInject}${eol}`;
    updatedContent = content.slice(0, index) + insertion + content.slice(index);
  } else {
    console.error(
      `⚠️ Não foi encontrada uma tag </body> ou </head> em ${path.relative(process.cwd(), targetFile)}.`
    );
    console.log(`Adicione manualmente:\n  ${tagToInject}`);
    process.exit(1);
  }

  const writeRes = safeWriteFile(targetFile, updatedContent);
  if (!writeRes.success) {
    console.error(`❌ [Ajeito] Falha de validação AST ao injetar script em ${path.relative(process.cwd(), targetFile)}:`);
    console.error(writeRes.formattedReport);
    process.exit(1);
  }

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
      const writeRes = safeWriteFile(file, cleaned);
      if (writeRes.success) {
        cleanedCount++;
        console.log(`🧹 Tag do Ajeito removida de: ${path.relative(rootDir, file)}`);
      } else {
        console.warn(`⚠️ [Ajeito] Erro de validação ao limpar ${path.relative(rootDir, file)}:`, writeRes.error?.message);
      }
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

/**
 * `ajeito build [--watch]`: compila `src-canvas/` em `scripts/ajeito-canvas.js` com o bundler embutido.
 */
async function handleBuild(args = []) {
  const isWatch = args.includes('--watch') || args.includes('-w');
  let bundler;
  try {
    bundler = await import('./ajeito-bundler.mjs');
  } catch (err) {
    console.error(`❌ [Ajeito Build] Não foi possível carregar o bundler: ${err.message}`);
    process.exit(1);
  }

  const formatResult = (res) => {
    const size = typeof res.size === 'number' ? res.size : Buffer.byteLength(res.code || '', 'utf8');
    const modules = res.cached ? 'cache' : res.modulesCount;
    return `Módulos: ${modules} | Tamanho: ${(size / 1024).toFixed(1)} KB | Tempo: ${res.durationMs}ms`;
  };

  console.log('📦 [Ajeito Build] Compilando src-canvas/ ...');
  try {
    const res = await bundler.bundle({ write: true });
    console.log(`✅ Bundle gerado em: ${path.relative(process.cwd(), res.outputPath) || res.outputPath}`);
    console.log(`   ${formatResult(res)}`);
  } catch (err) {
    console.error(`💥 [Ajeito Build] ${err.message}`);
    if (!isWatch) process.exit(1);
  }

  if (!isWatch) return;

  console.log('👀 Modo watch ativo. Observando alterações em src-canvas/ ... (Ctrl+C para sair)');
  const watcher = bundler.buildCanvasWatcher({
    onRebuild: (err, res) => {
      if (err) {
        console.error(`❌ Falha ao recompilar: ${err.message}`);
      } else {
        console.log(`🔄 Recompilado — ${formatResult(res)}`);
      }
    },
  });
  process.on('SIGINT', () => {
    watcher.close();
    process.exit(0);
  });
}

function parseFlagValue(args, ...names) {
  for (const name of names) {
    const idx = args.indexOf(name);
    if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
    const inline = args.find((a) => a.startsWith(`${name}=`));
    if (inline) return inline.slice(name.length + 1);
  }
  return null;
}

/**
 * `ajeito emit <evento> [--data '<json>'] [--target browser|cli|agent|all]`:
 * publica um evento no canal SSE do servidor (sobe o servidor se necessário).
 */
async function handleEmit(args = []) {
  const valueFlags = new Set(['--data', '-d', '--target', '-t']);
  const eventName = args.find((a, idx) => !a.startsWith('-') && !(idx > 0 && valueFlags.has(args[idx - 1])));

  if (!eventName) {
    console.error("⚠️ Uso: npx ajeito emit <evento> [--data '<json>'] [--target browser|cli|agent|all]");
    console.error('   Ex.: npx ajeito emit agent-status --data \'{"message":"Aplicando..."}\'');
    process.exit(1);
  }

  const rawData = parseFlagValue(args, '--data', '-d');
  const target = parseFlagValue(args, '--target', '-t') || 'all';

  if (!['all', 'browser', 'cli', 'agent'].includes(target)) {
    console.error(`⚠️ Target inválido: ${target}. Use browser, cli, agent ou all.`);
    process.exit(1);
  }

  let data = null;
  if (rawData !== null) {
    try {
      data = JSON.parse(rawData);
    } catch (err) {
      console.error(`❌ [Ajeito Emit] --data não é um JSON válido: ${err.message}`);
      process.exit(1);
    }
  }

  const health = await checkServerHealth();
  if (!health) {
    await startServer();
  }

  const body = JSON.stringify({ event: eventName, data, target, senderRole: 'cli', timestamp: Date.now() });

  const result = await new Promise((resolve) => {
    const req = http.request(
      `http://127.0.0.1:${PORT}/events`,
      {
        method: 'POST',
        timeout: 3000,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      },
      (res) => {
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, json: null, raw });
          }
        });
      }
    );
    req.on('error', (err) => resolve({ error: err.message }));
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end(body);
  });

  if (result.error || result.status !== 200 || !result.json || !result.json.ok) {
    const reason = result.error || (result.json && result.json.error) || result.raw || `HTTP ${result.status}`;
    console.error(`❌ [Ajeito Emit] Falha ao emitir "${eventName}": ${reason}`);
    process.exit(1);
  }

  console.log(`📡 Evento "${eventName}" emitido (target: ${target}) para ${result.json.delivered} cliente(s).`);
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

async function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', () => resolve(''));
    if (process.stdin.isTTY) {
      resolve('');
    }
  });
}

async function handleCheckAst(args = []) {
  const fileIndex = args.indexOf('--file');
  const explicitFile = fileIndex !== -1 && args[fileIndex + 1] ? args[fileIndex + 1] : null;

  const contentIndex = args.indexOf('--content');
  const explicitContent = contentIndex !== -1 && args[contentIndex + 1] ? args[contentIndex + 1] : null;

  // Arquivos posicionais (ignora flags e os valores de --file/--content)
  const files = args.filter((a, idx) => {
    if (a.startsWith('-')) return false;
    if (idx > 0 && (args[idx - 1] === '--file' || args[idx - 1] === '--content')) return false;
    return true;
  });

  // 1. Validação de conteúdo explícito passado via --content (e, se houver, também dos arquivos posicionais)
  let contentInvalid = false;
  if (explicitContent !== null) {
    const targetFile = explicitFile || 'snippet.tsx';
    const res = validateSyntax(explicitContent, targetFile);
    if (!res.valid) {
      console.error(formatErrorReport(res.errors[0], explicitContent, targetFile));
      contentInvalid = true;
    } else {
      console.log(`✅ [Ajeito AST] Conteúdo sintaticamente válido (${res.language}).`);
    }
    if (files.length === 0) process.exit(contentInvalid ? 1 : 0);
  }

  // 2. Validação de conteúdo recebido via stdin (pipe)
  if (args.length === 0 && !process.stdin.isTTY) {
    const stdinContent = await readStdin();
    if (stdinContent.trim()) {
      const targetFile = explicitFile || 'snippet.tsx';
      const res = validateSyntax(stdinContent, targetFile);
      if (!res.valid) {
        console.error(formatErrorReport(res.errors[0], stdinContent, targetFile));
        process.exit(1);
      }
      console.log(`✅ [Ajeito AST] Conteúdo via stdin sintaticamente válido (${res.language}).`);
      process.exit(0);
    }
  }

  // 3. Validação de lista de arquivos passados na linha de comando
  if (files.length === 0) {
    console.error('⚠️ Uso: npx ajeito check-ast <arquivo1> [arquivo2...]');
    console.error('       npx ajeito check-ast --file <arquivo> --content "<código>"');
    process.exit(1);
  }

  let errorCount = contentInvalid ? 1 : 0;
  for (const f of files) {
    const res = validateFile(f);
    if (res.valid) {
      console.log(`✅ [Ajeito AST] ${f} (${res.language}): Sintaxe 100% válida.`);
    } else {
      errorCount++;
      const fullPath = path.resolve(process.cwd(), f);
      const code = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
      console.error(formatErrorReport(res.errors[0], code, f));
    }
  }

  if (errorCount > 0) {
    console.error(`\n🛑 ${errorCount} arquivo(s) com erro de sintaxe AST.`);
    process.exit(1);
  } else {
    console.log(`\n🎉 Todos os ${files.length} arquivo(s) passaram na validação AST.`);
    process.exit(0);
  }
}

async function handleSafeWrite(args = []) {
  const fileIndex = args.indexOf('--file');
  let targetFile = fileIndex !== -1 && args[fileIndex + 1] ? args[fileIndex + 1] : null;

  const contentIndex = args.indexOf('--content');
  let content = contentIndex !== -1 && args[contentIndex + 1] ? args[contentIndex + 1] : null;

  // Posicionais: o arquivo é o 1º argumento (se não veio por --file); o conteúdo vem logo depois e
  // pode começar com "-" (ex.: "-1;"). Antes do arquivo, argumentos com "-" são tratados como flags.
  const fileFromFlag = targetFile !== null;
  const positionalArgs = [];
  for (let idx = 0; idx < args.length; idx++) {
    const a = args[idx];
    if (a === '--file' || a === '--content') {
      idx++; // pula o valor da flag
      continue;
    }
    const haveFile = fileFromFlag || positionalArgs.length > 0;
    if (a.startsWith('-') && (!haveFile || a.startsWith('--'))) continue;
    positionalArgs.push(a);
  }

  if (!fileFromFlag && positionalArgs.length > 0) {
    targetFile = positionalArgs.shift();
  }

  if (content === null && positionalArgs.length > 0) {
    content = positionalArgs[0];
  }

  if (!targetFile) {
    console.error('⚠️ Uso: npx ajeito safe-write <caminho-do-arquivo> [conteúdo]');
    console.error('       cat novo-codigo.tsx | npx ajeito safe-write <caminho-do-arquivo>');
    process.exit(1);
  }

  if (content === null) {
    content = await readStdin();
  }

  if (typeof content !== 'string' || content.length === 0) {
    console.error(`⚠️ [Ajeito Safe-Write] Nenhum conteúdo fornecido para gravar em ${targetFile}.`);
    process.exit(1);
  }

  const result = safeWriteFile(targetFile, content);

  if (!result.success) {
    console.error(result.formattedReport);
    process.exit(1);
  }

  console.log(
    `✨ [Ajeito Safe-Write] Arquivo gravado com sucesso após validação AST: ${targetFile} (${result.bytesWritten} bytes)`
  );
  process.exit(0);
}

// Roteador de subcomandos da CLI
const [, , command, ...rawArgs] = process.argv;
const arg = rawArgs[0];

switch (command) {
  case 'check-ast':
  case 'validate-ast':
  case 'validate':
    await handleCheckAst(rawArgs);
    break;
  case 'safe-write':
  case 'write-safe':
    await handleSafeWrite(rawArgs);
    break;
  case 'install':
  case 'setup':
    await handleInstall(rawArgs);
    break;
  case 'update':
  case 'upgrade':
    await handleUpdate(rawArgs);
    break;
  case 'start':
    await startServer({ watch: rawArgs.includes('--watch') || rawArgs.includes('-w') });
    break;
  case 'build':
    await handleBuild(rawArgs);
    break;
  case 'emit':
    await handleEmit(rawArgs);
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
    if (command !== undefined && !['--help', '-h', 'help'].includes(command)) {
      // Typo em subcomando: mostra a ajuda mas sinaliza erro (help explícito continua com exit 0)
      console.error(`❌ Comando desconhecido: ${command}`);
      process.exitCode = 1;
    }
    console.log(`
🎨 Ajeito v${PKG_VERSION} — Canvas Visual Interativo no Localhost ("Figma no Localhost")

Uso:
  npx ajeito <comando> [opções]

Comandos principais:
  install             Instala a skill no projeto atual (.agents/skills/ajeito)
  update              Busca instalações e sincroniza a versão mais recente do GitHub
  start [--watch]     Inicia o servidor local na porta ${PORT} (--watch recompila o canvas ao salvar)
  inject              Injeta a tag do canvas no layout/HTML do projeto
  wait                Aguarda o clique em "Ajeitar Código" no navegador
  clean               Remove a tag injetada e encerra o servidor
  build [--watch]     Compila src-canvas/ em scripts/ajeito-canvas.js (bundler embutido)
  emit <evento>       Publica um evento no canal SSE (navegador / CLI / agente)
  check-ast           Valida a sintaxe AST de arquivos (JSX, TSX, TS, JS, CSS, HTML, Vue)
  safe-write          Grava conteúdo no disco com validação prévia de sintaxe AST

Opções do canal SSE (npx ajeito emit <evento>):
  --data, -d <json>   Dados do evento em JSON (ex.: '{"message":"Aplicando..."}')
  --target, -t <alvo> Destino: browser, cli, agent ou all (padrão: all)
  Eventos comuns: agent-status, toast, reload, highlight

Opções de validação AST (npx ajeito check-ast):
  <arquivos...>       Um ou mais arquivos para validar
  --file <caminho>    Especifica o nome/extensão do arquivo (útil com --content ou stdin)
  --content <código>  Valida string de código diretamente na memória

Opções de gravação segura (npx ajeito safe-write):
  <arquivo> [conteúdo] Grava no arquivo somente se a sintaxe AST for 100% válida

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