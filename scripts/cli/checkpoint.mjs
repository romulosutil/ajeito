/**
 * Ajeito CLI — `checkpoint` e `review` (git safety do Fluxo B).
 *
 * `checkpoint` grava um retrato do repo do usuário (HEAD, branch, arquivos já sujos + impressão digital
 * do conteúdo) em `.ajeito-checkpoint.json` na raiz do projeto (CWD). `review` compara o estado atual com
 * esse retrato e mostra SOMENTE o que mudou desde então.
 *
 * Somente leitura em relação à árvore de trabalho: nunca roda stash/reset/checkout/commit/add.
 * O único arquivo escrito é `.ajeito-checkpoint.json`.
 *
 * Flags: --json (saída estável), --force (regrava o checkpoint), --diff (review: inclui o diff).
 * Exit codes: 0 sucesso (inclui "não é repo git" e "checkpoint já existe"); 1 erro
 * (git ausente, falha de git, `review` sem checkpoint ou checkpoint ilegível).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PKG_VERSION } from './config.mjs';
import { checkGitInstalled, git, getRepoRoot, getHead, getBranch, getStatusEntries } from './git.mjs';

export const CHECKPOINT_FILE = '.ajeito-checkpoint.json';
const SCHEMA = 1;
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const COMMIT_SHA_RE = /^[0-9a-f]{40,64}$/i;
const MAX_HASH_BYTES = 32 * 1024 * 1024;
const PATH_CHUNK = 200;

const isAjeitoState = (p) => path.posix.basename(p.replace(/\\/g, '/')).startsWith('.ajeito-');

/** Impressão digital do conteúdo de um arquivo sujo (`null` = não existe/removido). */
function fingerprint(repoRoot, rel) {
  const abs = path.join(repoRoot, rel);
  try {
    const st = fs.lstatSync(abs);
    if (st.isSymbolicLink()) return `link:${fs.readlinkSync(abs)}`;
    if (st.isDirectory()) return 'dir';
    if (st.size > MAX_HASH_BYTES) return `big:${st.size}:${Math.round(st.mtimeMs)}`;
    return `sha1:${crypto.createHash('sha1').update(fs.readFileSync(abs)).digest('hex')}`;
  } catch {
    return null;
  }
}

async function snapshotDirty(repoRoot) {
  const st = await getStatusEntries(repoRoot, { untracked: 'all' });
  if (!st.ok) return { ok: false, error: st.error, files: [] };
  const files = st.entries
    .filter((e) => !isAjeitoState(e.path))
    .map((e) => ({ path: e.path, status: e.status, fingerprint: fingerprint(repoRoot, e.path) }));
  return { ok: true, files };
}

function parseArgs(rawArgs) {
  const [command, ...rest] = rawArgs;
  return {
    command: command === 'review' ? 'review' : 'checkpoint',
    json: rest.includes('--json'),
    force: rest.includes('--force') || rest.includes('-f'),
    diff: rest.includes('--diff'),
  };
}

function makeOut(json) {
  const result = {};
  return {
    result,
    log: (msg = '') => {
      if (!json) console.log(msg);
    },
    warn: (msg) => {
      if (!json) console.warn(msg);
    },
    finish(exitCode, extra = {}) {
      Object.assign(result, extra);
      if (json) console.log(JSON.stringify(result, null, 2));
      process.exitCode = exitCode;
    },
  };
}

export async function handleCheckpoint(rawArgs = []) {
  const opts = parseArgs(rawArgs);
  const out = makeOut(opts.json);
  out.result.command = opts.command;

  if (!checkGitInstalled()) {
    out.warn('❌ [Ajeito] O comando "git" não foi encontrado no PATH.');
    return out.finish(1, { ok: false, error: 'git-not-found' });
  }

  const cwd = process.cwd();
  const repoRoot = await getRepoRoot(cwd);
  if (!repoRoot) {
    out.warn(`⚠️ [Ajeito] ${cwd} não é um repositório git: sem ${opts.command}.`);
    out.warn('   Sem git não há como separar o que o Ajeito alterou. Considere `git init` e um commit antes de ajeitar.');
    return out.finish(0, { ok: true, gitRepo: false });
  }

  return opts.command === 'review'
    ? runReview({ cwd, repoRoot, opts, out })
    : runCheckpoint({ cwd, repoRoot, opts, out });
}

async function runCheckpoint({ cwd, repoRoot, opts, out }) {
  const file = path.join(cwd, CHECKPOINT_FILE);

  if (fs.existsSync(file) && !opts.force) {
    let when = 'data desconhecida';
    try {
      when = JSON.parse(fs.readFileSync(file, 'utf8')).createdAt || when;
    } catch {}
    out.log(`ℹ️ [Ajeito] Já existe um checkpoint (${when}) em ${CHECKPOINT_FILE}. Mantido.`);
    out.log('   Use `checkpoint --force` para regravar (os arquivos sujos atuais passam a ser o novo ponto de partida).');
    return out.finish(0, { ok: true, gitRepo: true, created: false, reason: 'exists', file: CHECKPOINT_FILE, createdAt: when });
  }

  const written = await writeCheckpointFile(file, repoRoot);
  if (!written.ok) {
    out.warn(
      written.error === 'git-status-failed'
        ? `❌ [Ajeito] Não foi possível ler o status do git: ${written.detail}`
        : `❌ [Ajeito] Não foi possível gravar ${CHECKPOINT_FILE}: ${written.detail}`
    );
    return out.finish(1, { ok: false, error: written.error, detail: written.detail });
  }
  const { data, head, branch, files } = written;
  const snap = { files };

  out.log(`📌 [Ajeito] Checkpoint gravado em ${CHECKPOINT_FILE}`);
  out.log(`   HEAD: ${head ? head.slice(0, 10) : '(sem commits)'}   branch: ${branch || '(HEAD destacado)'}`);
  if (data.dirty) {
    out.log(`   ⚠️ A árvore já estava SUJA (${snap.files.length} arquivo(s)). Eles NÃO serão atribuídos ao Ajeito:`);
    for (const f of snap.files.slice(0, 15)) out.log(`      ${f.status} ${f.path}`);
    if (snap.files.length > 15) out.log(`      … e mais ${snap.files.length - 15}`);
    out.log('   Dica: faça commit (ou stash) antes de ajeitar para ter um diff 100% limpo.');
  } else {
    out.log('   Árvore limpa: tudo que mudar a partir de agora é do Ajeito.');
  }
  out.log('   Depois de ajeitar: `npx ajeito review` (ou `review --diff`).');

  return out.finish(0, {
    ok: true,
    gitRepo: true,
    created: true,
    file: CHECKPOINT_FILE,
    head,
    branch,
    dirty: data.dirty,
    dirtyFiles: snap.files.map((f) => ({ path: f.path, status: f.status })),
  });
}

/** Grava o retrato do repo em `file` (sem logs). Resolve `{ ok, data, head, branch, files }` ou `{ ok:false, error, detail }`. */
async function writeCheckpointFile(file, repoRoot) {
  const snap = await snapshotDirty(repoRoot);
  if (!snap.ok) return { ok: false, error: 'git-status-failed', detail: snap.error };

  const head = await getHead(repoRoot);
  const branch = await getBranch(repoRoot);
  const data = {
    schema: SCHEMA,
    ajeito: PKG_VERSION,
    createdAt: new Date().toISOString(),
    repoRoot,
    head,
    branch,
    dirty: snap.files.length > 0,
    dirtyFiles: snap.files,
  };
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  } catch (err) {
    return { ok: false, error: 'write-failed', detail: err.message };
  }
  return { ok: true, data, head, branch, files: snap.files };
}

/**
 * Checkpoint automático de um novo ciclo (usado pelo `wait` ao receber um payload): equivale a
 * `checkpoint --force`, mas nunca lança nem escreve em stdout. Resolve um resumo:
 * `{ ok:true, created:true, head, branch, dirtyFiles[] }` | `{ ok:true, created:false, reason }` | `{ ok:false, error, detail? }`.
 */
export async function autoCheckpoint(cwd = process.cwd()) {
  try {
    if (!checkGitInstalled()) return { ok: true, created: false, reason: 'git-not-found' };
    const repoRoot = await getRepoRoot(cwd);
    if (!repoRoot) return { ok: true, created: false, reason: 'not-a-git-repo' };
    const written = await writeCheckpointFile(path.join(cwd, CHECKPOINT_FILE), repoRoot);
    if (!written.ok) return { ok: false, error: written.error, detail: written.detail };
    return { ok: true, created: true, file: CHECKPOINT_FILE, head: written.head, branch: written.branch, dirtyFiles: written.files.map((f) => f.path) };
  } catch (err) {
    return { ok: false, error: 'unexpected', detail: String(err && err.message ? err.message : err) };
  }
}

/** Linhas `AJEITO_CHECKPOINT ...` (stderr do `wait`) a partir do resumo de `autoCheckpoint`. */
export function formatCheckpointLines(r, maxFiles = 20) {
  if (!r) return [];
  if (!r.ok) return [`AJEITO_CHECKPOINT failed reason=${r.error}${r.detail ? ` detail=${JSON.stringify(String(r.detail).split(/\r?\n/)[0])}` : ''}`];
  if (!r.created) return [`AJEITO_CHECKPOINT skipped reason=${r.reason}`];
  const dirty = r.dirtyFiles.length;
  const lines = [`AJEITO_CHECKPOINT created file=${r.file} head=${r.head ? r.head.slice(0, 10) : 'none'} dirty=${dirty}`];
  if (dirty > 0) lines.push(`AJEITO_CHECKPOINT dirty-files ${JSON.stringify(r.dirtyFiles.slice(0, maxFiles))}${dirty > maxFiles ? ` +${dirty - maxFiles}` : ''}`);
  return lines;
}

function readCheckpoint(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const validHead =
      data &&
      (data.head === null ||
        data.head === undefined ||
        (typeof data.head === 'string' && COMMIT_SHA_RE.test(data.head)));
    if (!data || data.schema !== SCHEMA || !Array.isArray(data.dirtyFiles) || !validHead) {
      return { error: 'formato inesperado' };
    }
    return { data };
  } catch (err) {
    return { error: err.code === 'ENOENT' ? 'ausente' : err.message };
  }
}

async function runReview({ cwd, repoRoot, opts, out }) {
  const file = path.join(cwd, CHECKPOINT_FILE);
  const { data: cp, error } = readCheckpoint(file);
  if (!cp) {
    const msg =
      error === 'ausente'
        ? `Nenhum checkpoint encontrado (${CHECKPOINT_FILE}). Rode \`npx ajeito checkpoint\` ANTES de editar.`
        : `Checkpoint ilegível (${error}). Rode \`npx ajeito checkpoint --force\`.`;
    out.warn(`❌ [Ajeito] ${msg}`);
    return out.finish(1, { ok: false, error: error === 'ausente' ? 'no-checkpoint' : 'bad-checkpoint', detail: msg });
  }

  const snap = await snapshotDirty(repoRoot);
  if (!snap.ok) {
    out.warn(`❌ [Ajeito] Não foi possível ler o status do git: ${snap.error}`);
    return out.finish(1, { ok: false, error: 'git-status-failed', detail: snap.error });
  }

  const head = await getHead(repoRoot);
  const headMoved = (cp.head || null) !== (head || null);
  const prev = new Map(cp.dirtyFiles.map((f) => [f.path, f]));
  const now = new Map(snap.files.map((f) => [f.path, f]));

  const changed = [];
  let unchangedPreexisting = 0;
  for (const f of snap.files) {
    const before = prev.get(f.path);
    if (!before) changed.push({ path: f.path, status: f.status, kind: 'novo' });
    else if (before.fingerprint !== f.fingerprint || before.status !== f.status)
      changed.push({ path: f.path, status: f.status, kind: 'misto' });
    else unchangedPreexisting++;
  }
  const preexistingNowClean = cp.dirtyFiles.filter((f) => !now.has(f.path)).map((f) => f.path);

  if (headMoved && cp.head) {
    const committed = await git(['diff', '--name-only', '-z', '--end-of-options', cp.head, head || EMPTY_TREE], { cwd: repoRoot });
    if (committed.ok) {
      const known = new Set(changed.map((c) => c.path));
      for (const p of committed.stdout.split('\0').filter(Boolean)) {
        if (!known.has(p) && !isAjeitoState(p)) changed.push({ path: p, status: '', kind: 'commitado' });
      }
    }
  }
  changed.sort((a, b) => a.path.localeCompare(b.path));

  // Base do diff: HEAD do checkpoint (se ainda existir), senão HEAD atual, senão árvore vazia.
  let base = head || EMPTY_TREE;
  if (cp.head && (await git(['cat-file', '-e', '--end-of-options', `${cp.head}^{commit}`], { cwd: repoRoot })).ok) base = cp.head;

  const untrackedPaths = changed.filter((c) => c.status === '??').map((c) => c.path);
  const trackedPaths = changed.filter((c) => c.status !== '??').map((c) => c.path);
  let stat = '';
  let diff = '';
  for (let i = 0; i < trackedPaths.length; i += PATH_CHUNK) {
    const chunk = trackedPaths.slice(i, i + PATH_CHUNK);
    const s = await git(['diff', '--stat', '--no-color', '--end-of-options', base, '--', ...chunk], { cwd: repoRoot });
    if (s.ok) stat += s.stdout;
    if (opts.diff) {
      const d = await git(['diff', '--no-color', '--end-of-options', base, '--', ...chunk], { cwd: repoRoot });
      if (d.ok) diff += d.stdout;
    }
  }
  if (opts.diff) {
    for (const p of untrackedPaths) {
      const d = await git(['diff', '--no-color', '--no-index', '--', '/dev/null', p], { cwd: repoRoot, okCodes: [1] });
      if (d.ok) diff += d.stdout;
    }
  }

  out.log(`🔎 [Ajeito] Review desde o checkpoint de ${cp.createdAt} (branch ${cp.branch || 'destacado'}, HEAD ${cp.head ? cp.head.slice(0, 10) : 'sem commits'})`);
  if (headMoved) {
    out.log(`   ⚠️ HEAD mudou desde o checkpoint (agora ${head ? head.slice(0, 10) : 'sem commits'}): commits feitos depois entram como "commitado".`);
  }
  if (changed.length === 0) {
    out.log('   Nenhum arquivo alterado desde o checkpoint.');
  } else {
    out.log(`   ${changed.length} arquivo(s) alterado(s) desde o checkpoint:`);
    for (const c of changed) {
      const tag = c.kind === 'misto' ? '  [misto: já estava sujo antes e mudou de novo]' : c.kind === 'commitado' ? '  [commitado]' : '';
      out.log(`      ${(c.status || '  ').padEnd(2)} ${c.path}${tag}`);
    }
    if (changed.some((c) => c.kind === 'misto')) {
      out.log('   ⚠️ Em arquivos "misto" o diff abaixo também contém alterações que já existiam antes do Ajeito.');
    }
    if (stat.trim()) out.log(`\n${stat.trimEnd()}`);
    if (untrackedPaths.length) {
      out.log(`\n   Novos (não rastreados): ${untrackedPaths.length} (use \`git add -N\` ou --diff para ver o conteúdo)`);
    }
  }
  if (unchangedPreexisting) {
    out.log(`   ℹ️ ${unchangedPreexisting} arquivo(s) já sujos no checkpoint não mudaram e ficam fora do review.`);
  }
  if (preexistingNowClean.length) {
    out.log(`   ⚠️ ${preexistingNowClean.length} arquivo(s) sujos no checkpoint agora estão limpos (descartados ou commitados): ${preexistingNowClean.slice(0, 10).join(', ')}`);
  }
  if (opts.diff && diff.trim()) out.log(`\n${diff.trimEnd()}`);

  return out.finish(0, {
    ok: true,
    gitRepo: true,
    checkpoint: { createdAt: cp.createdAt, head: cp.head, branch: cp.branch, dirty: Boolean(cp.dirty) },
    headNow: head,
    headMoved,
    changed,
    unchangedPreexisting,
    preexistingNowClean,
    stat,
    ...(opts.diff ? { diff } : {}),
  });
}
