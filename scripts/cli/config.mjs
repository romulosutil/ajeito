/**
 * Ajeito CLI — configuração compartilhada (porta, caminhos, tags e candidatos de entrada).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
/** Diretório `scripts/` (o CLI vive em `scripts/cli/`). */
export const SCRIPTS_DIR = path.resolve(path.dirname(__filename), '..');

const PKG_PATH = path.join(SCRIPTS_DIR, '..', 'package.json');
export let PKG_VERSION = '1.1.0';
try {
  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
  PKG_VERSION = pkg.version || PKG_VERSION;
} catch {}

export const PORT = Number(process.env.AJEITO_PORT || 4747);
export const SERVER_SCRIPT = path.join(SCRIPTS_DIR, 'ajeito-server.mjs');
export const STATE_FILE = path.join(process.cwd(), '.ajeito-state.json');
export const LAST_PAYLOAD_FILE = path.join(process.cwd(), '.ajeito-last-payload.json');

export const SCRIPT_TAG_HTML = `<script src="http://localhost:${PORT}/ajeito-canvas.js" defer data-ajeito="true"></script>`;
export const SCRIPT_TAG_JSX = `<script src="http://localhost:${PORT}/ajeito-canvas.js" defer data-ajeito="true" />`;

export const REPO_URL = 'https://github.com/romulosutil/ajeito.git';

/**
 * Candidatos de arquivos raiz em ordem de prioridade para projetos modernos
 * (Next.js App Router, Vite/HTML, Next.js Pages Router, Remix, Astro, Nuxt/Vue)
 */
export const ENTRYPOINT_CANDIDATES = [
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

/** Subdiretórios comuns de 1º nível onde procurar entradas (monorepos / projetos particionados). */
export const COMMON_SUBDIRS = ['prototype', 'frontend', 'client', 'app', 'web', 'ui', 'demo'];
