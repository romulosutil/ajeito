/**
 * Ajeito CLI — `update` / `upgrade`: sincroniza instalações existentes com o GitHub, com segurança.
 *
 * Política (nenhum caminho descarta alterações locais):
 *  - `fetch origin main` + `merge --ff-only FETCH_HEAD` (equivale a `pull --ff-only`, sem buscar duas vezes);
 *  - recusa instalação com árvore suja (arquivos rastreados modificados) e divergência não fast-forward;
 *  - `--force` NÃO descarta nada (não há mais `reset --hard`): apenas deixa o git tentar o fast-forward mesmo
 *    com árvore suja (o git ainda aborta se houver conflito);
 *  - `--check` só compara versões (baixa objetos; não toca na árvore de trabalho nem no branch local);
 *  - `--json` imprime um único objeto JSON estável.
 *
 * Exit codes: 0 sem falhas (inclui "nenhuma instalação" e "atualização disponível" no --check);
 * 1 se qualquer instalação falhar (git ausente, rede, árvore suja, divergência, arquivos essenciais ausentes).
 * Divergência de versão SKILL.md vs package.json é aviso (não muda o exit code).
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { NPX_GITHUB } from './config.mjs';
import { checkGitInstalled, git, getBranch, getHead, getStatusEntries } from './git.mjs';

const BRANCH = 'main';
const FETCH_TIMEOUT_MS = 90_000;

function readJsonVersion(text) {
  try {
    return JSON.parse(text).version || null;
  } catch {
    return null;
  }
}

/** Versão do package.json de uma pasta de instalação (`null` se ilegível). */
export function readInstalledVersion(dir) {
  try {
    return readJsonVersion(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** Versão gravada no cabeçalho do SKILL.md (`**Versão da Skill:** \`x\``). */
export function readSkillMdVersion(dir) {
  try {
    const m = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').match(/\*\*Versão da Skill:\*\*\s*`([^`]+)`/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/**
 * Confere que a instalação tem os arquivos essenciais e que SKILL.md bate com package.json.
 * `missing` = falha; `warnings` = aviso.
 */
export function verifyInstallation(dir) {
  const missing = [];
  const warnings = [];
  if (!fs.existsSync(path.join(dir, 'SKILL.md'))) missing.push('SKILL.md');
  if (!fs.existsSync(path.join(dir, 'scripts', 'ajeito-canvas.js'))) missing.push('scripts/ajeito-canvas.js');
  const pkgVersion = readInstalledVersion(dir);
  const skillVersion = readSkillMdVersion(dir);
  if (pkgVersion && skillVersion && pkgVersion !== skillVersion) {
    warnings.push(`versão do SKILL.md (${skillVersion}) difere do package.json (${pkgVersion})`);
  } else if (!skillVersion && !missing.includes('SKILL.md')) {
    warnings.push('SKILL.md sem marcador "Versão da Skill"');
  }
  return { ok: missing.length === 0, missing, warnings, version: pkgVersion, skillVersion };
}

function classifyGitError(res) {
  const msg = (res.stderr || '').trim().split('\n').filter(Boolean).slice(-2).join(' | ');
  if (res.timedOut) return `tempo esgotado (rede lenta ou indisponível)`;
  return msg || `git terminou com código ${res.code}`;
}

/**
 * Atualiza (ou, com `check`, apenas inspeciona) UMA instalação clonada via git.
 * Não imprime nada. Nunca lança.
 * @returns {Promise<{status:'current'|'updated'|'available'|'failed', before:string|null, after:string|null,
 *   remoteVersion:string|null, error?:string, note?:string, integrity?:object}>}
 */
export async function updateInstallation(dir, { check = false, force = false } = {}) {
  const before = readInstalledVersion(dir);
  const res = { status: 'failed', before, after: before, remoteVersion: null };

  const branch = await getBranch(dir);
  if (branch !== BRANCH) {
    return { ...res, error: `branch atual é "${branch || 'HEAD destacado'}", esperado "${BRANCH}". Volte para ${BRANCH} (git switch ${BRANCH}) ou remova a instalação e reinstale.` };
  }

  const fetched = await git(['fetch', '--quiet', 'origin', BRANCH], { cwd: dir, timeout: FETCH_TIMEOUT_MS });
  if (!fetched.ok) return { ...res, error: `falha ao buscar o remoto: ${classifyGitError(fetched)}` };

  const remoteSha = (await git(['rev-parse', 'FETCH_HEAD'], { cwd: dir })).stdout.trim();
  const localSha = await getHead(dir);
  if (!remoteSha) return { ...res, error: 'não foi possível resolver a versão remota (FETCH_HEAD)' };

  const show = await git(['show', `${remoteSha}:package.json`], { cwd: dir });
  const remoteVersion = show.ok ? readJsonVersion(show.stdout) : null;
  res.remoteVersion = remoteVersion;

  if (remoteSha === localSha) {
    return { ...res, status: 'current', integrity: verifyInstallation(dir) };
  }

  const remoteIsAhead = (await git(['merge-base', '--is-ancestor', localSha, remoteSha], { cwd: dir })).ok;
  if (!remoteIsAhead) {
    const localIsAhead = (await git(['merge-base', '--is-ancestor', remoteSha, localSha], { cwd: dir })).ok;
    if (localIsAhead) {
      return { ...res, status: 'current', note: 'commits locais à frente do remoto (nada a puxar)', integrity: verifyInstallation(dir) };
    }
    return {
      ...res,
      error: 'divergência não fast-forward (a instalação tem commits locais que o remoto não tem). Nada foi alterado; resolva manualmente (git rebase/merge) ou reinstale.',
    };
  }

  if (check) return { ...res, status: 'available' };

  const dirty = await getStatusEntries(dir, { untracked: 'no' });
  if (!dirty.ok) return { ...res, error: `não foi possível ler o status do git: ${dirty.error}` };
  if (dirty.entries.length > 0 && !force) {
    const sample = dirty.entries.slice(0, 3).map((e) => e.path).join(', ');
    return {
      ...res,
      error: `árvore suja (${dirty.entries.length} arquivo(s) modificados: ${sample}). Faça commit ou stash na pasta da skill; --force tenta o fast-forward mesmo assim (o git aborta se houver conflito).`,
    };
  }

  const merged = await git(['merge', '--ff-only', '--quiet', remoteSha], { cwd: dir, timeout: FETCH_TIMEOUT_MS });
  if (!merged.ok) return { ...res, error: `fast-forward recusado pelo git: ${classifyGitError(merged)}` };

  const integrity = verifyInstallation(dir);
  return { ...res, status: 'updated', after: readInstalledVersion(dir), integrity };
}

export function buildCandidates({ cwd, home, globalOnly, localOnly }) {
  const candidates = [];
  if (!globalOnly) {
    candidates.push(
      { label: 'Local (.agents/skills/ajeito)', path: path.join(cwd, '.agents', 'skills', 'ajeito') },
      { label: 'Local (.agent/skills/ajeito)', path: path.join(cwd, '.agent', 'skills', 'ajeito') },
      { label: 'Local (.claude/skills/ajeito)', path: path.join(cwd, '.claude', 'skills', 'ajeito') },
      { label: 'Local (.cursor/skills/ajeito)', path: path.join(cwd, '.cursor', 'skills', 'ajeito') },
      { label: 'Local (.windsurf/skills/ajeito)', path: path.join(cwd, '.windsurf', 'skills', 'ajeito') }
    );
  }
  if (!localOnly) {
    candidates.push(
      { label: 'Global Antigravity (~/.gemini)', path: path.join(home, '.gemini', 'config', 'skills', 'ajeito') },
      { label: 'Global Claude (~/.claude)', path: path.join(home, '.claude', 'skills', 'ajeito') }
    );
  }
  return candidates;
}

const vers = (v) => (v ? `v${v}` : 'versão desconhecida');

function describe(r) {
  switch (r.status) {
    case 'updated':
      return `✨ Atualizada: ${vers(r.before)} → ${vers(r.after)}`;
    case 'current':
      return `✅ Já está na versão mais recente (${vers(r.before)})${r.note ? ` — ${r.note}` : ''}`;
    case 'available':
      return `⬆️ Atualização disponível: ${vers(r.before)} → ${vers(r.remoteVersion)}`;
    case 'link':
      return `🔗 Link simbólico para ${r.target} (reflete o código-fonte automaticamente)`;
    case 'nogit':
      return '⚠️ Pasta encontrada, mas não é um repositório git (ignorada)';
    default:
      return `❌ Falhou: ${r.error}`;
  }
}

export async function handleUpdate(args = []) {
  const json = args.includes('--json');
  const check = args.includes('--check');
  const say = (msg = '') => {
    if (!json) console.log(msg);
  };

  if (!checkGitInstalled()) {
    if (json) console.log(JSON.stringify({ ok: false, error: 'git-not-found' }));
    else console.error('❌ [Ajeito] Erro: O comando "git" não foi encontrado no seu PATH.');
    process.exitCode = 1;
    return;
  }

  const candidates = buildCandidates({
    cwd: process.cwd(),
    home: os.homedir(),
    globalOnly: args.includes('--global') || args.includes('-g'),
    localOnly: args.includes('--local') || args.includes('-l'),
  });
  const force = args.includes('--force') || args.includes('-f');

  say(`\n🔄 [Ajeito] ${check ? 'Verificando (somente leitura)' : 'Buscando'} instalações${check ? '' : ' para atualizar'}...\n`);
  if (force && !check) {
    say('   ℹ️ --force não descarta alterações locais: apenas tenta o fast-forward mesmo com árvore suja.\n');
  }

  const results = [];
  for (const item of candidates) {
    if (!fs.existsSync(item.path)) continue;
    say(`📍 Instalação [${item.label}]`);
    say(`   Caminho: ${item.path}`);

    let result;
    let isLink = false;
    try {
      isLink = fs.lstatSync(item.path).isSymbolicLink();
    } catch {}

    if (isLink) {
      let target = item.path;
      try {
        target = fs.realpathSync(item.path);
      } catch {}
      result = { status: 'link', before: null, after: null, target };
    } else if (!fs.existsSync(path.join(item.path, '.git'))) {
      result = { status: 'nogit', before: readInstalledVersion(item.path), after: null };
    } else {
      result = await updateInstallation(item.path, { check, force });
    }

    say(`   ${describe(result)}`);
    for (const m of result.integrity?.missing || []) say(`   ❌ Arquivo essencial ausente: ${m}`);
    for (const w of result.integrity?.warnings || []) say(`   ⚠️ ${w}`);
    say();

    if (result.integrity && !result.integrity.ok) {
      result = { ...result, status: 'failed', error: `arquivos essenciais ausentes: ${result.integrity.missing.join(', ')}` };
    }
    results.push({ label: item.label, path: item.path, ...result });
  }

  const count = (s) => results.filter((r) => r.status === s).length;
  const failed = count('failed');
  const summary = {
    found: results.length,
    updated: count('updated'),
    current: count('current'),
    available: count('available'),
    skipped: count('link') + count('nogit'),
    failed,
  };

  if (json) {
    console.log(
      JSON.stringify(
        {
          ok: failed === 0,
          check,
          summary,
          installations: results.map((r) => ({
            label: r.label,
            path: r.path,
            status: r.status,
            before: r.before ?? null,
            after: r.after ?? null,
            remoteVersion: r.remoteVersion ?? null,
            error: r.error ?? null,
            warnings: r.integrity?.warnings ?? [],
          })),
        },
        null,
        2
      )
    );
  } else if (results.length === 0) {
    say(`⚠️ Nenhuma instalação do Ajeito encontrada.`);
    say(`   Para instalar neste projeto: ${NPX_GITHUB} install`);
    say(`   Para instalar globalmente:   ${NPX_GITHUB} install --global\n`);
  } else {
    say(
      `📋 Resumo: ${summary.found} instalação(ões) — ${summary.updated} atualizada(s), ${summary.current} já atual(is)` +
        (check ? `, ${summary.available} com atualização disponível` : '') +
        `, ${summary.skipped} ignorada(s), ${failed} com falha.`
    );
    if (check && summary.available > 0) say(`   Para atualizar: ${NPX_GITHUB} update`);
    say(failed ? '❌ Concluído com falhas (exit code 1).' : '🎉 Verificação concluída!');
  }

  if (failed > 0) process.exitCode = 1;
}
