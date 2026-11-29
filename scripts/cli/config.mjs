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
export const NPX_GITHUB = `npx --yes --package=git+${REPO_URL} -- ajeito`;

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

/**
 * Candidatos extras, tentados SOMENTE depois que ENTRYPOINT_CANDIDATES falhou na raiz e nos
 * subdiretórios (não altera a escolha de nenhum projeto que já era detectado).
 */
export const EXTRA_ENTRYPOINT_CANDIDATES = [
  'app/root.jsx',
  'src/root.tsx',
  'src/root.jsx',
  'src/routes/__root.tsx',
  'src/app/layout.js',
  'app/layout.js',
  'src/pages/_app.jsx',
  'pages/_app.jsx',
  'app/app.vue',
  'src/layouts/BaseLayout.astro',
  'src/layouts/Base.astro',
  'src/layouts/MainLayout.astro',
];

/** Subdiretórios comuns de 1º nível onde procurar entradas (monorepos / projetos particionados). */
export const COMMON_SUBDIRS = ['prototype', 'frontend', 'client', 'app', 'web', 'ui', 'demo'];

/** Códigos de saída do `ajeito inject` (documentados em `ajeito help`). */
export const INJECT_EXIT = { OK: 0, ERROR: 1, NO_ENTRYPOINT: 2 };

/** Lembrete exibido após injetar: a tag vive no arquivo real do projeto. */
export const INJECT_REMINDER =
  'A tag <script data-ajeito> foi gravada no arquivo real do projeto: remova antes de commitar com `npx ajeito clean`.';

/** Instruções por framework para o fallback manual do `inject` (curtas, para o agente seguir). */
export const FRAMEWORK_HINTS = [
  { framework: 'Next.js (App Router)', file: 'app/layout.tsx | src/app/layout.tsx', where: 'dentro de <body>, antes de </body>', jsx: true },
  { framework: 'Next.js (Pages Router)', file: 'pages/_document.tsx', where: 'dentro de <body>, depois de <Main />', jsx: true },
  { framework: 'Remix / React Router', file: 'app/root.tsx', where: 'no componente Layout, antes de <Scripts />', jsx: true },
  { framework: 'SvelteKit', file: 'src/app.html', where: 'antes de </body>', jsx: false },
  { framework: 'Nuxt', file: 'nuxt.config.ts', where: 'app.head.script: [{ src: "<url>", defer: true, "data-ajeito": "true" }]', jsx: false },
  { framework: 'Angular', file: 'src/index.html', where: 'antes de </body>', jsx: false },
  { framework: 'Vite / CRA / HTML estático', file: 'index.html | public/index.html', where: 'antes de </body>', jsx: false },
  { framework: 'Astro', file: 'src/layouts/*.astro', where: 'antes de </body>', jsx: false },
];

/** Códigos de saída do `ajeito app` (2 e 3 já têm significado em inject/wait). */
export const APP_EXIT = { RUNNING: 0, ERROR: 1, NOT_RUNNING: 4 };

/** Subdiretórios onde procurar o package.json do app (além da raiz e do diretório do arquivo injetado). */
export const APP_SUBDIRS = [...COMMON_SUBDIRS, 'apps/web', 'apps/frontend', 'apps/client', 'apps/app', 'packages/web', 'packages/app'];

/** Porta padrão do dev server por framework (fonte `default:<framework>` do `ajeito app`). */
export const FRAMEWORK_DEFAULT_PORTS = {
  vite: 5173,
  sveltekit: 5173,
  next: 3000,
  nuxt: 3000,
  remix: 3000,
  'react-scripts': 3000,
  angular: 4200,
  astro: 4321,
  'vue-cli': 8080,
  'webpack-dev-server': 8080,
};

/** Portas tentadas por último quando nada foi detectado (fonte `fallback`). */
export const APP_FALLBACK_PORTS = [5173, 3000, 4173, 8080, 4200, 4321, 8000, 5000];
