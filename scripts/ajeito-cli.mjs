#!/usr/bin/env node
/**
 * Ajeito — CLI Orquestradora para Agent Skills (`start`, `inject`, `wait`, `clean`)
 * Chamada automaticamente pelo Claude Code / Cursor quando o usuário diz "bora ajeitar".
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
      console.log(`🚀 Ajeito Server iniciado em http://localhost:${PORT} (PID: ${health.pid})`);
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

// Roteador de subcomandos da CLI
const [, , command, arg] = process.argv;

switch (command) {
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
  default:
    console.log(`
Uso do Ajeito CLI:
  node ajeito-cli.mjs start    Inicia o servidor local na porta ${PORT}
  node ajeito-cli.mjs inject   Injeta a tag <script data-ajeito> no layout/HTML do projeto
  node ajeito-cli.mjs wait     Aguarda o clique em "Ajeitar Código" no navegador e imprime o JSON
  node ajeito-cli.mjs clean    Remove a tag <script data-ajeito> e encerra o servidor
`.trim());
    break;
}