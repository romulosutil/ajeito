/**
 * Ajeito CLI — utilitário de git compartilhado por `install`, `update`, `checkpoint` e `review`.
 *
 * Sempre `execFile` (sem shell, sem interpolação de caminho), com timeout e sem prompt interativo
 * de credenciais. Nenhuma função aqui lança exceção: erros voltam em `{ ok: false, ... }`.
 */

import { execFile, execFileSync } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = 30_000;

export function checkGitInstalled() {
  try {
    execFileSync('git', ['--version'], { stdio: 'ignore', windowsHide: true, timeout: 10_000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Executa `git <args>` em `cwd`. Resolve sempre (nunca rejeita).
 * `okCodes` lista exit codes extras tratados como sucesso (ex.: `git diff --no-index` devolve 1).
 * @returns {Promise<{ok:boolean, code:number|null, stdout:string, stderr:string, timedOut:boolean}>}
 */
export function git(args, { cwd = process.cwd(), timeout = DEFAULT_TIMEOUT_MS, okCodes = [] } = {}) {
  return new Promise((resolve) => {
    const child = execFile(
      'git',
      args,
      {
        cwd,
        encoding: 'utf8',
        timeout,
        windowsHide: true,
        maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' },
      },
      (error, stdout, stderr) => {
        const code = error ? (typeof error.code === 'number' ? error.code : null) : 0;
        const timedOut = Boolean(error && error.killed);
        resolve({
          ok: !error || okCodes.includes(code),
          code,
          stdout: String(stdout ?? ''),
          stderr: String(stderr ?? '') || (error && !error.killed && code === null ? error.message : ''),
          timedOut,
        });
      }
    );
    child.stdin?.end();
  });
}

/** Saída (trim) de um comando git, ou `null` se falhou. */
export async function gitOut(args, opts) {
  const res = await git(args, opts);
  return res.ok ? res.stdout.trim() : null;
}

/** Raiz do repositório que contém `cwd`, ou `null` se não for um repo git. */
export async function getRepoRoot(cwd = process.cwd()) {
  return gitOut(['rev-parse', '--show-toplevel'], { cwd });
}

/** SHA de HEAD (`null` em repo sem commits). */
export async function getHead(cwd) {
  return gitOut(['rev-parse', '--verify', '-q', 'HEAD'], { cwd });
}

/** Nome do branch atual (`null` em HEAD destacado). */
export async function getBranch(cwd) {
  return gitOut(['symbolic-ref', '--short', '-q', 'HEAD'], { cwd });
}

/**
 * Lê `git status --porcelain=v1 -z` e devolve `[{ path, status }]`.
 * Caminhos relativos à raiz do repo; renomeações usam o caminho novo. `untracked: 'all'` lista arquivos
 * individualmente (não pastas inteiras); `untracked: 'no'` ignora não rastreados.
 * @returns {Promise<{ok:boolean, entries:{path:string,status:string}[], error?:string}>}
 */
export async function getStatusEntries(cwd, { untracked = 'all' } = {}) {
  const res = await git(['status', '--porcelain=v1', '-z', `--untracked-files=${untracked}`], { cwd });
  if (!res.ok) return { ok: false, entries: [], error: res.stderr.trim() || 'git status falhou' };
  const tokens = res.stdout.split('\0');
  const entries = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    const status = tok.slice(0, 2);
    const file = tok.slice(3);
    entries.push({ path: file, status });
    if (status[0] === 'R' || status[0] === 'C' || status[1] === 'R' || status[1] === 'C') i++; // pula o caminho de origem
  }
  return { ok: true, entries };
}
