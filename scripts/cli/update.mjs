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
import { buildCandidates, customSkillPath } from './skill-paths.mjs';
import { readInstalledVersion, readPackageVersion, verifyInstallation } from './skill-integrity.mjs';

const BRANCH = 'main';
const FETCH_TIMEOUT_MS = 90_000;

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
  const remoteVersion = show.ok ? readPackageVersion(show.stdout) : null;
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

  if (check) return { ...res, status: 'available', integrity: verifyInstallation(dir) };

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
  return { ...res, status: 'updated', after: integrity.version, integrity };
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
      return `🔗 Link simbólico para ${r.target} (atualize a pasta de origem)`;
    case 'nogit':
      return '⚠️ Pasta encontrada, mas não é um repositório git (ignorada)';
    default:
      return `❌ Falhou: ${r.error}`;
  }
}

async function inspectCandidate(dir, { custom, check, force }) {
  try {
    const info = fs.lstatSync(dir, { throwIfNoEntry: false });
    if (!info) return custom ? { status: 'failed', error: 'O destino informado não existe.' } : null;
    if (info.isSymbolicLink()) {
      const integrity = verifyInstallation(dir);
      return { status: 'link', before: integrity.version, target: fs.readlinkSync(dir), integrity };
    }
    if (!fs.existsSync(path.join(dir, '.git'))) {
      const integrity = custom ? verifyInstallation(dir) : undefined;
      return { status: 'nogit', before: readInstalledVersion(dir), integrity };
    }
    return await updateInstallation(dir, { check, force });
  } catch (err) {
    return { status: 'failed', error: err.message };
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

  let custom;
  try {
    custom = customSkillPath(args);
  } catch (err) {
    if (json) console.log(JSON.stringify({ ok: false, error: err.message }));
    else console.error(`❌ [Ajeito] ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const candidates = custom ? [{ label: 'Diretório personalizado', path: custom }] : buildCandidates({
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
    let result = await inspectCandidate(item.path, { custom, check, force });
    if (!result) continue;
    say(`📍 Instalação [${item.label}]`);
    say(`   Caminho: ${item.path}`);

    if (result.integrity && !result.integrity.ok) {
      result = { ...result, status: 'failed', error: result.integrity.errors.join('\n   ❌ ') };
    }

    say(`   ${describe(result)}`);
    for (const w of result.integrity?.warnings || []) say(`   ⚠️ ${w}`);
    say();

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
    say(`   Para instalar um agente no perfil, por exemplo: ${NPX_GITHUB} install --global --codex\n`);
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
