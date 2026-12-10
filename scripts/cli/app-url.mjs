/**
 * Ajeito CLI — `app [--json] [--wait <s>] [--route </caminho>] [--port <n>] [--cwd <dir>]`
 * (aliases `url`, `app-url`): descobre a URL do dev server do APP do usuário e confere se ele
 * está de pé (e se a página já carrega `ajeito-canvas.js`).
 *
 * Ordem das portas candidatas (dedupe; nunca inclui a porta do Ajeito):
 *   1. `--port <n>` (source `flag`) ou env `AJEITO_APP_URL` (source `env`). Explícitas: quando
 *      presentes, SÓ elas são sondadas.
 *   2. package.json do app (raiz, diretório do arquivo injetado, APP_SUBDIRS): scripts dev, start,
 *      serve, preview (`--port N`, `--port=N`, `-p N`, `PORT=N`) → `package.json:<script>`.
 *   3. Configs (vite/nuxt/astro/angular.json), lidas por regex, sem executar → `config:<arquivo>`.
 *   4. `.env.development`, `.env.local`, `.env`: SÓ linhas PORT= / VITE_PORT= → `env-file:<arquivo>`.
 *   5. Porta padrão do framework detectado → `default:<framework>`.
 *   6. Fallbacks comuns → `fallback`.
 *
 * Códigos de saída: 0 = rodando | 4 = não está rodando | 1 = erro inesperado (ex.: --cwd inexistente).
 * `--json` imprime SOMENTE um objeto JSON no stdout.
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import {
  PORT,
  APP_EXIT,
  APP_SUBDIRS,
  APP_FALLBACK_PORTS,
  FRAMEWORK_DEFAULT_PORTS,
} from './config.mjs';
import { parseFlagValue } from './args.mjs';
import { resolveConfinedProjectPath } from './state-path.mjs';

const STATE_FILENAME = '.ajeito-state.json';
const CANVAS_MARKER = 'ajeito-canvas.js';
const SCRIPT_ORDER = ['dev', 'start', 'serve', 'preview'];
const DEV_SCRIPT_ORDER = ['dev', 'start', 'serve'];
const CONFIG_EXTS = ['ts', 'js', 'mjs', 'mts', 'cjs', 'cts'];
const ENV_FILES = ['.env.development', '.env.local', '.env'];
const DEFAULT_HOSTS = ['localhost', '127.0.0.1', '::1'];
const DEFAULT_TIMEOUT_MS = 800;
const DEFAULT_BODY_LIMIT = 256 * 1024;
const AJEITO_DEFAULT_PORT = 4747;

const toPosix = (p) => p.split(path.sep).join('/');
const isValidPort = (n) => Number.isInteger(n) && n > 0 && n < 65536;

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

function readJson(file) {
  const text = readText(file);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/** Extrai a porta de um comando de script (`vite --port 4173`, `next dev -p 3001`, `PORT=4000 ...`). */
export function parsePortFromScript(script) {
  if (typeof script !== 'string' || !script) return null;
  const patterns = [
    /(?:^|\s)--port(?:=|\s+)["']?(\d{1,5})\b/,
    /(?:^|\s)-p(?:=|\s+)["']?(\d{1,5})\b/,
    /(?:^|[\s;&|"'(])PORT\s*=\s*["']?(\d{1,5})\b/,
  ];
  for (const re of patterns) {
    const m = re.exec(script);
    if (m) {
      const n = Number(m[1]);
      if (isValidPort(n)) return n;
    }
  }
  return null;
}

/** Ordem de detecção: [framework, regex no comando, dependências que o identificam]. */
const FRAMEWORK_RULES = [
  ['nuxt', /\b(?:nuxt|nuxi)\b/, ['nuxt', 'nuxt3']],
  ['next', /\bnext\b/, ['next']],
  ['angular', /(?:^|[\s;&|])ng\s+(?:serve|s)\b|@angular\/cli/, ['@angular/cli', '@angular/core']],
  ['astro', /\bastro\b/, ['astro']],
  ['vue-cli', /vue-cli-service/, ['@vue/cli-service']],
  ['react-scripts', /react-scripts/, ['react-scripts']],
  ['remix', /\bremix\b/, ['@remix-run/dev', '@remix-run/react']],
  ['sveltekit', /svelte-kit/, ['@sveltejs/kit']],
  ['webpack-dev-server', /webpack-dev-server|webpack\s+serve/, ['webpack-dev-server']],
  ['vite', /\bvite\b/, ['vite']],
];

/** Identifica o framework pelo comando do script e, se não der, pelas dependências do package.json. */
export function detectFramework(command, pkg) {
  const cmd = typeof command === 'string' ? command : '';
  for (const [name, re] of FRAMEWORK_RULES) if (re.test(cmd)) return name;
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  for (const [name, , depNames] of FRAMEWORK_RULES) if (depNames.some((d) => d in deps)) return name;
  return null;
}

/** Diretório (absoluto) do arquivo registrado pelo `inject` em `.ajeito-state.json`, se houver. */
export function injectedDir(rootDir) {
  const state = readJson(path.join(rootDir, STATE_FILENAME));
  const resolved = resolveConfinedProjectPath(rootDir, state?.injectedFile);
  return resolved ? path.dirname(resolved) : null;
}

/** Sobe do diretório do arquivo injetado até a raiz procurando o package.json mais próximo. */
function nearestPackageDir(startDir, rootDir) {
  let dir = startDir;
  const root = path.resolve(rootDir);
  for (let i = 0; i < 20; i++) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    if (path.resolve(dir) === root) return null;
    const parent = path.dirname(dir);
    if (parent === dir || !path.resolve(parent).startsWith(root)) return null;
    dir = parent;
  }
  return null;
}

/** Diretórios do app com package.json, em ordem: raiz, diretório do arquivo injetado, APP_SUBDIRS. */
export function findAppDirs(rootDir) {
  const dirs = [];
  const add = (d) => {
    if (!d) return;
    const abs = path.resolve(d);
    if (!dirs.includes(abs) && fs.existsSync(path.join(abs, 'package.json'))) dirs.push(abs);
  };
  add(rootDir);
  const inj = injectedDir(rootDir);
  if (inj) add(nearestPackageDir(inj, rootDir));
  for (const sub of APP_SUBDIRS) {
    const d = path.join(rootDir, sub);
    if (isDir(d)) add(d);
  }
  return dirs;
}

/** Remove comentários JS de forma tolerante (preserva `http://` dentro de strings). */
function stripJsComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\w\\])\/\/.*$/gm, '$1');
}

/** Texto do 1º nível de cada bloco `<chave>: { ... }` (blocos aninhados viram espaços). */
function topLevelBlocks(text, key) {
  const out = [];
  const re = new RegExp(`\\b${key}\\s*:\\s*\\{`, 'g');
  let m;
  while ((m = re.exec(text)) !== null) {
    let depth = 1;
    let flat = '';
    for (let i = m.index + m[0].length; i < text.length && depth > 0; i++) {
      const ch = text[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      if (depth === 1 && ch !== '}') flat += ch;
      else if (depth > 1) flat += ch === '\n' ? '\n' : ' ';
    }
    out.push(flat);
  }
  return out;
}

/** Porta em `port: N` (tolerante: `port: Number(process.env.PORT) || 3000` → 3000). */
function portInBlock(block) {
  const m = /\bport\s*:\s*([^,\n}]*)/.exec(block);
  if (!m) return null;
  const nums = m[1].match(/\b\d{2,5}\b/g);
  if (!nums) return null;
  const n = Number(nums[nums.length - 1]);
  return isValidPort(n) ? n : null;
}

/** Portas declaradas num arquivo de config JS/TS (`server`/`devServer`/`preview`), sem executá-lo. */
export function parseConfigPorts(text, keys = ['server']) {
  if (typeof text !== 'string') return [];
  const clean = stripJsComments(text);
  const ports = [];
  for (const key of keys) {
    for (const block of topLevelBlocks(clean, key)) {
      const p = portInBlock(block);
      if (p && !ports.includes(p)) ports.push(p);
    }
  }
  return ports;
}

/** Porta de `serve.options.port` em angular.json (com regex de reserva). */
export function parseAngularPorts(text) {
  if (typeof text !== 'string') return [];
  const ports = [];
  try {
    const json = JSON.parse(text);
    for (const project of Object.values(json?.projects || {})) {
      const targets = project?.architect || project?.targets || {};
      const p = Number(targets?.serve?.options?.port);
      if (isValidPort(p) && !ports.includes(p)) ports.push(p);
    }
  } catch {}
  if (ports.length === 0) {
    const m = /"port"\s*:\s*(\d{1,5})/.exec(text);
    if (m && isValidPort(Number(m[1]))) ports.push(Number(m[1]));
  }
  return ports;
}

/** Lê SOMENTE as linhas `PORT=` / `VITE_PORT=` de um .env (nenhuma outra chave é guardada). */
export function parseEnvPorts(text) {
  if (typeof text !== 'string') return [];
  const ports = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?(?:VITE_)?PORT\s*=\s*["']?(\d{1,5})["']?\s*(?:#.*)?$/.exec(line);
    if (m) {
      const n = Number(m[1]);
      if (isValidPort(n) && !ports.includes(n)) ports.push(n);
    }
  }
  return ports;
}

function configCandidates(appDir, rootDir) {
  const found = [];
  const specs = [
    ['vite.config', ['server', 'preview']],
    ['nuxt.config', ['devServer']],
    ['astro.config', ['server']],
  ];
  for (const [base, keys] of specs) {
    for (const ext of CONFIG_EXTS) {
      const file = path.join(appDir, `${base}.${ext}`);
      const text = readText(file);
      if (text === null) continue;
      const source = `config:${toPosix(path.relative(rootDir, file))}`;
      for (const port of parseConfigPorts(text, keys)) found.push({ port, source, appDir });
    }
  }
  const angularFile = path.join(appDir, 'angular.json');
  const angularText = readText(angularFile);
  if (angularText !== null) {
    const source = `config:${toPosix(path.relative(rootDir, angularFile))}`;
    for (const port of parseAngularPorts(angularText)) found.push({ port, source, appDir });
  }
  return found;
}

function envFileCandidates(appDir, rootDir) {
  const found = [];
  for (const name of ENV_FILES) {
    const file = path.join(appDir, name);
    const ports = parseEnvPorts(readText(file));
    const source = `env-file:${toPosix(path.relative(rootDir, file))}`;
    for (const port of ports) found.push({ port, source, appDir });
  }
  return found;
}

/** Framework de um diretório do app (pelo 1º script dev/start/serve/preview e pelas dependências). */
function appFramework(pkg) {
  const scripts = pkg?.scripts || {};
  for (const name of SCRIPT_ORDER) {
    const fw = detectFramework(scripts[name], null);
    if (fw) return fw;
  }
  return detectFramework('', pkg);
}

/** Interpreta `AJEITO_APP_URL` (URL completa) em `{ host, port, protocol, pathname }`. */
export function parseAppUrlEnv(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(value) ? value : `http://${value}`);
    const port = u.port ? Number(u.port) : u.protocol === 'https:' ? 443 : 80;
    if (!isValidPort(port)) return null;
    return { host: u.hostname.replace(/^\[|\]$/g, ''), port, protocol: u.protocol, pathname: u.pathname };
  } catch {
    return null;
  }
}

/**
 * Lista as portas candidatas em ordem de prioridade.
 * @param {string} rootDir
 * @param {{ port?: number|string|null, appUrl?: string|null, fallbackPorts?: number[], ajeitoPort?: number }} [opts]
 */
export function collectAppCandidates(rootDir, opts = {}) {
  const excluded = new Set([AJEITO_DEFAULT_PORT, Number(opts.ajeitoPort ?? PORT)]);
  const candidates = [];
  const push = (c) => {
    if (!isValidPort(c.port) || excluded.has(c.port)) return;
    if (candidates.some((x) => x.port === c.port)) return;
    candidates.push(c);
  };

  const appDirs = findAppDirs(rootDir);
  const frameworks = appDirs.map((d) => ({ appDir: d, framework: appFramework(readJson(path.join(d, 'package.json'))) }));
  const framework = frameworks.find((f) => f.framework)?.framework ?? null;

  // 1. Explícitas: só elas são sondadas
  const flagPort = opts.port !== undefined && opts.port !== null ? Number(opts.port) : null;
  const env = parseAppUrlEnv(opts.appUrl);
  if (flagPort !== null || env) {
    if (flagPort !== null) push({ port: flagPort, source: 'flag' });
    if (env) push({ port: env.port, source: 'env', host: env.host, protocol: env.protocol });
    return { candidates, appDirs, framework, env };
  }

  // 2. Scripts do package.json
  for (const appDir of appDirs) {
    const pkg = readJson(path.join(appDir, 'package.json'));
    const scripts = pkg?.scripts || {};
    for (const name of SCRIPT_ORDER) {
      const port = parsePortFromScript(scripts[name]);
      if (port) push({ port, source: `package.json:${name}`, appDir, framework: detectFramework(scripts[name], pkg) });
    }
  }
  // 3. Configs
  for (const appDir of appDirs) for (const c of configCandidates(appDir, rootDir)) push(c);
  // 4. .env (só PORT / VITE_PORT)
  for (const appDir of appDirs) for (const c of envFileCandidates(appDir, rootDir)) push(c);
  // 5. Porta padrão do framework
  for (const { appDir, framework: fw } of frameworks) {
    if (fw && FRAMEWORK_DEFAULT_PORTS[fw]) push({ port: FRAMEWORK_DEFAULT_PORTS[fw], source: `default:${fw}`, appDir, framework: fw });
  }
  // 6. Fallbacks
  for (const port of opts.fallbackPorts ?? APP_FALLBACK_PORTS) push({ port, source: 'fallback' });

  return { candidates, appDirs, framework, env: null };
}

/** Gerenciador de pacotes pelo lockfile (diretório do app, depois a raiz). */
export function detectPackageManager(appDir, rootDir = appDir) {
  for (const dir of [appDir, rootDir]) {
    if (fs.existsSync(path.join(dir, 'pnpm-lock.yaml'))) return 'pnpm';
    if (fs.existsSync(path.join(dir, 'yarn.lock'))) return 'yarn';
    if (fs.existsSync(path.join(dir, 'bun.lockb')) || fs.existsSync(path.join(dir, 'bun.lock'))) return 'bun';
    if (fs.existsSync(path.join(dir, 'package-lock.json'))) return 'npm';
  }
  return 'npm';
}

/** Comando para subir o dev server: `{ cwd, command }` (cwd relativo à raiz, `.` se raiz) ou null. */
export function detectDevCommand(appDir, rootDir = appDir) {
  const pkg = readJson(path.join(appDir, 'package.json'));
  const scripts = pkg?.scripts || {};
  const script = DEV_SCRIPT_ORDER.find((s) => typeof scripts[s] === 'string' && scripts[s].trim());
  if (!script) return null;
  const pm = detectPackageManager(appDir, rootDir);
  const command = pm === 'npm' ? `npm run ${script}` : pm === 'bun' ? `bun run ${script}` : `${pm} ${script}`;
  return { cwd: toPosix(path.relative(rootDir, appDir)) || '.', command };
}

/** Escolhe o diretório do app para o devCommand: o da candidata vencedora, o injetado, os demais. */
function pickDevCommand(rootDir, appDirs, winner) {
  const order = [];
  if (winner?.appDir) order.push(winner.appDir);
  const inj = injectedDir(rootDir);
  const injPkg = inj ? nearestPackageDir(inj, rootDir) : null;
  if (injPkg) order.push(path.resolve(injPkg));
  order.push(...appDirs);
  const seen = new Set();
  for (const dir of order) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    const cmd = detectDevCommand(dir, rootDir);
    if (cmd) return cmd;
  }
  return null;
}

/** Uma requisição GET `/`: `{ ok, canvas }` (canvas = true/false/null). */
function probeOnce(host, port, { protocol = 'http:', timeoutMs = DEFAULT_TIMEOUT_MS, bodyLimit = DEFAULT_BODY_LIMIT } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    let responded = false;
    let body = '';
    let timer = null;
    let req = null;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        req?.destroy();
      } catch {}
      resolve(value);
    };
    const partial = () => (body.includes(CANVAS_MARKER) ? true : null);
    const arm = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(responded ? { ok: true, canvas: partial() } : { ok: false }), ms);
    };
    const mod = protocol === 'https:' ? https : http;
    try {
      req = mod.request(
        {
          hostname: host,
          port,
          path: '/',
          method: 'GET',
          agent: false,
          rejectUnauthorized: false,
          headers: { Accept: 'text/html,*/*;q=0.8', 'User-Agent': 'ajeito-cli' },
        },
        (res) => {
          responded = true;
          arm(timeoutMs * 2);
          res.setEncoding('utf8');
          res.on('data', (chunk) => {
            body += chunk;
            if (body.includes(CANVAS_MARKER)) finish({ ok: true, canvas: true });
            else if (body.length >= bodyLimit) finish({ ok: true, canvas: false });
          });
          res.on('end', () => finish({ ok: true, canvas: body.includes(CANVAS_MARKER) }));
          res.on('error', () => finish({ ok: true, canvas: partial() }));
        }
      );
    } catch {
      resolve({ ok: false });
      return;
    }
    arm(timeoutMs);
    req.on('error', () => finish(responded ? { ok: true, canvas: partial() } : { ok: false }));
    req.end();
  });
}

/** Sonda uma candidata em todos os hosts (em paralelo) e escolhe o host da URL. */
async function probeCandidate(candidate, opts) {
  const hosts = candidate.host && !DEFAULT_HOSTS.includes(candidate.host) ? [candidate.host] : opts.hosts || DEFAULT_HOSTS;
  const results = await Promise.all(hosts.map((h) => probeOnce(h, candidate.port, { ...opts, protocol: candidate.protocol || 'http:' })));
  const byHost = Object.fromEntries(hosts.map((h, i) => [h, results[i]]));
  const order = [
    ['localhost', 'localhost'],
    ['::1', 'localhost'],
    ['127.0.0.1', '127.0.0.1'],
    ...hosts.filter((h) => !DEFAULT_HOSTS.includes(h)).map((h) => [h, h]),
  ];
  for (const [probed, urlHost] of order) {
    if (byHost[probed]?.ok) return { running: true, host: urlHost, canvasDetected: byHost[probed].canvas };
  }
  return { running: false };
}

/**
 * Origem sem evidência no projeto (padrão do framework ou porta comum): pode ser OUTRO app da máquina
 * escutando ali. Só é aceita se o HTML servido trouxer `ajeito-canvas.js`.
 */
export function isWeakSource(source) {
  return source === 'fallback' || String(source).startsWith('default:');
}

/**
 * Sonda as candidatas em paralelo; vence a 1ª (na ordem de prioridade) que respondeu HTTP.
 * Candidatas fracas (`isWeakSource`) só vencem com `canvasDetected === true`.
 * @param {Array<{port:number, source:string, host?:string, protocol?:string}>} candidates
 * @param {{ timeoutMs?: number, bodyLimit?: number, hosts?: string[] }} [opts]
 */
export async function probeAppUrl(candidates, opts = {}) {
  const results = await Promise.all(candidates.map((c) => probeCandidate(c, opts)));
  const idx = results.findIndex(
    (r, i) => r.running && (!isWeakSource(candidates[i].source) || r.canvasDetected === true)
  );
  if (idx === -1) return { running: false, candidate: null, host: null, canvasDetected: null };
  return { running: true, candidate: candidates[idx], host: results[idx].host, canvasDetected: results[idx].canvasDetected };
}

/** Normaliza a rota (`inbox` → `/inbox`, `//a//b` → `/a/b`), preservando query/hash. */
export function normalizeRoute(route) {
  if (route === null || route === undefined || route === '') return '/';
  const str = String(route).trim();
  const cut = str.search(/[?#]/);
  const pathPart = cut === -1 ? str : str.slice(0, cut);
  const rest = cut === -1 ? '' : str.slice(cut);
  return `/${pathPart.replace(/^\/+/, '')}`.replace(/\/{2,}/g, '/') + rest;
}

export function buildAppUrl({ protocol = 'http:', host, port, route }) {
  const h = host.includes(':') ? `[${host}]` : host;
  return `${protocol}//${h}:${port}${normalizeRoute(route)}`;
}

/** Extrai as opções do `app` dos argumentos da CLI. */
export function parseAppArgs(args = []) {
  const waitRaw = parseFlagValue(args, '--wait', '-w');
  const wait = waitRaw === null ? 0 : Number(waitRaw);
  return {
    json: args.includes('--json'),
    wait: Number.isFinite(wait) && wait > 0 ? wait : 0,
    route: parseFlagValue(args, '--route', '-r'),
    port: parseFlagValue(args, '--port', '-p'),
    cwd: parseFlagValue(args, '--cwd', '-C'),
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Detecta + sonda (com `wait` em segundos, repetindo a cada `intervalMs`) e monta o resultado do contrato.
 * @param {string} rootDir
 * @param {{ port?: any, appUrl?: string|null, route?: string|null, wait?: number, intervalMs?: number,
 *   fallbackPorts?: number[], timeoutMs?: number, hosts?: string[], ajeitoPort?: number }} [opts]
 */
export async function resolveAppStatus(rootDir, opts = {}) {
  const { candidates, appDirs, framework, env } = collectAppCandidates(rootDir, opts);
  const deadline = Date.now() + Math.max(0, Number(opts.wait) || 0) * 1000;
  let probe = await probeAppUrl(candidates, opts);
  while (!probe.running && Date.now() < deadline && candidates.length > 0) {
    await sleep(Math.min(opts.intervalMs ?? 1000, Math.max(0, deadline - Date.now())));
    probe = await probeAppUrl(candidates, opts);
  }

  const route = opts.route ?? (env && env.pathname && env.pathname !== '/' ? env.pathname : null);
  const winner = probe.running ? probe.candidate : null;
  const devCommand = pickDevCommand(rootDir, appDirs, winner);
  const list = candidates.map((c) => ({ port: c.port, source: c.source }));
  if (!winner) {
    return { ok: false, status: 'not-running', url: null, host: null, port: null, source: null, framework, canvasDetected: null, devCommand, candidates: list };
  }
  return {
    ok: true,
    status: 'running',
    url: buildAppUrl({ protocol: winner.protocol || 'http:', host: probe.host, port: winner.port, route }),
    host: probe.host,
    port: winner.port,
    source: winner.source,
    framework: winner.framework ?? framework,
    canvasDetected: probe.canvasDetected,
    devCommand,
    candidates: list,
  };
}

function printText(result) {
  console.log(`AJEITO_APP_STATUS ${result.status}`);
  if (result.status === 'running') {
    console.log(`AJEITO_APP_URL ${result.url}`);
    const canvas = result.canvasDetected === true ? 'detected' : result.canvasDetected === false ? 'missing' : 'unknown';
    console.log(`AJEITO_APP_CANVAS ${canvas}`);
  }
  if (result.devCommand) console.log(`AJEITO_APP_DEV_CMD ${result.devCommand.cwd} | ${result.devCommand.command}`);
  if (result.status !== 'running') {
    for (const c of result.candidates) console.log(`AJEITO_APP_CANDIDATE ${c.port} | ${c.source}`);
  }

  if (result.status === 'running') {
    if (result.canvasDetected === true) console.log(`✅ App rodando em ${result.url} com o canvas do Ajeito carregado.`);
    else if (result.canvasDetected === false)
      console.log(`⚠️ App rodando em ${result.url}, mas a página não carrega ajeito-canvas.js (SPA/SSR sem a tag, injeção no arquivo errado ou o dev server precisa reiniciar).`);
    else console.log(`✅ App rodando em ${result.url} (não deu para conferir se o canvas foi carregado).`);
  } else {
    const how = result.devCommand
      ? ` Suba com: ${result.devCommand.cwd === '.' ? '' : `cd ${result.devCommand.cwd} && `}${result.devCommand.command}`
      : ' Suba o dev server do app e rode de novo (ou passe --port <n>).';
    console.log(`⚠️ Nenhum dev server do app respondeu nas portas candidatas.${how}`);
  }
}

/** Entrada do subcomando `app` / `url` / `app-url`. */
export async function handleApp(args = []) {
  const opts = parseAppArgs(args);
  try {
    const rootDir = path.resolve(process.cwd(), opts.cwd ?? '.');
    if (!isDir(rootDir)) throw new Error(`Diretório não encontrado: ${opts.cwd}`);
    if (opts.port !== null && !isValidPort(Number(opts.port))) throw new Error(`Porta inválida: ${opts.port}`);
    const result = await resolveAppStatus(rootDir, {
      port: opts.port,
      appUrl: process.env.AJEITO_APP_URL || null,
      route: opts.route,
      wait: opts.wait,
    });
    if (opts.json) console.log(JSON.stringify(result));
    else printText(result);
    process.exitCode = result.status === 'running' ? APP_EXIT.RUNNING : APP_EXIT.NOT_RUNNING;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (opts.json) console.log(JSON.stringify({ ok: false, status: 'error', error: message }));
    else console.error(`❌ ${message}`);
    process.exitCode = APP_EXIT.ERROR;
  }
}
