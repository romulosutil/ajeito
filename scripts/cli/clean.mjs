/**
 * Ajeito CLI — `clean [--json]` / `stop`: remove a tag injetada, confirma o que foi removido e
 * encerra o servidor. Com `--json`, stdout recebe SOMENTE `{ok, cleaned[], failed[], remaining[],
 * serverShutdownRequested}`.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { safeWriteFile } from '../ast-validator.mjs';
import {
  ENTRYPOINT_CANDIDATES,
  EXTRA_ENTRYPOINT_CANDIDATES,
  COMMON_SUBDIRS,
  PORT,
} from './config.mjs';
import { resolveConfinedProjectPath } from './state-path.mjs';

const STATE_FILENAME = '.ajeito-state.json';
const LAST_PAYLOAD_FILENAME = '.ajeito-last-payload.json';

const SCRIPT_START = String.raw`<script(?=[\s/>])((?:[^"'<>]|"[^"]*"|'[^']*')*?)`;

function isAjeitoScriptAttributes(attributes) {
  const tokens = /(?:^|\s)([a-z][\w:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/gi;
  for (const [, name, double, single, unquoted] of attributes.matchAll(tokens)) {
    const attribute = name.toLowerCase();
    if (attribute === 'data-ajeito') return true;
    if (attribute === 'src' && /(?:^|\/)ajeito-canvas\.js(?:[?#]|$)/i.test(double ?? single ?? unquoted ?? '')) return true;
  }
  return false;
}

export function hasInjectedScript(text) {
  // A URL também pode vir de configuração de framework, como app.head.script no Nuxt.
  if (text.includes('ajeito-canvas.js')) return true;
  for (const [, attributes] of text.matchAll(new RegExp(`${SCRIPT_START}>`, 'gi'))) {
    if (isAjeitoScriptAttributes(attributes)) return true;
  }
  return false;
}

/** Arquivos que podem conter a tag: registrado no state + candidatos (raiz, subdiretórios, extras). */
export function collectCleanTargets(rootDir) {
  const filesToCheck = new Set();

  const stateFile = path.join(rootDir, STATE_FILENAME);
  if (fs.existsSync(stateFile)) {
    try {
      const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      const confined = resolveConfinedProjectPath(rootDir, state?.injectedFile);
      if (confined) {
        filesToCheck.add(confined);
      }
    } catch {
      // Ignora erro de parse
    }
  }

  const allCandidates = [...ENTRYPOINT_CANDIDATES, ...EXTRA_ENTRYPOINT_CANDIDATES];
  for (const candidate of allCandidates) {
    const full = path.join(rootDir, candidate);
    if (fs.existsSync(full)) filesToCheck.add(full);
  }

  for (const sub of COMMON_SUBDIRS) {
    const subDir = path.join(rootDir, sub);
    if (fs.existsSync(subDir)) {
      try {
        if (fs.statSync(subDir).isDirectory()) {
          for (const relPath of allCandidates) {
            const candidate = path.join(subDir, relPath);
            if (fs.existsSync(candidate)) filesToCheck.add(candidate);
          }
        }
      } catch {}
    }
  }
  return filesToCheck;
}

/** @param {{ json?: boolean }} [options] */
export function cleanInjectedScript(options = {}) {
  const json = Boolean(options.json);
  const rootDir = process.cwd();
  const rel = (f) => path.relative(rootDir, f);
  const log = (...a) => {
    if (!json) console.log(...a);
  };
  const filesToCheck = collectCleanTargets(rootDir);

  /** @type {string[]} */
  const cleaned = [];
  /** @type {{ file: string, error: string }[]} */
  const failed = [];
  const emptyScript = `${SCRIPT_START}(?:\\/>|>\\s*<\\/script\\s*>)`;
  const tagLineRegex = new RegExp(`^[ \\t]*${emptyScript}[ \\t]*(?:\\r?\\n|$)`, 'gim');
  const tagInlineRegex = new RegExp(emptyScript, 'gi');
  const removeScript = (tag, attributes) => isAjeitoScriptAttributes(attributes) ? '' : tag;

  for (const file of filesToCheck) {
    if (!fs.existsSync(file)) continue;
    const original = fs.readFileSync(file, 'utf8');
    const result = original.replace(tagLineRegex, removeScript).replace(tagInlineRegex, removeScript);
    if (result !== original) {
      const writeRes = safeWriteFile(file, result);
      if (writeRes.success) {
        cleaned.push(rel(file));
        log(`🧹 Tag do Ajeito removida de: ${rel(file)}`);
      } else {
        const error = writeRes.error?.message || 'falha de validação AST';
        failed.push({ file: rel(file), error });
        if (!json) console.warn(`⚠️ [Ajeito] Erro de validação ao limpar ${rel(file)}:`, error);
      }
    }
  }

  // Confirmação: relê os arquivos e confirma que nenhuma referência sobrou
  const remaining = [];
  for (const file of filesToCheck) {
    try {
      if (fs.existsSync(file) && hasInjectedScript(fs.readFileSync(file, 'utf8'))) remaining.push(rel(file));
    } catch {}
  }

  const stateFile = path.join(rootDir, STATE_FILENAME);
  if (fs.existsSync(stateFile)) {
    try {
      fs.unlinkSync(stateFile);
    } catch {}
  }

  const lastPayloadFile = path.join(rootDir, LAST_PAYLOAD_FILENAME);
  if (fs.existsSync(lastPayloadFile)) {
    try {
      fs.unlinkSync(lastPayloadFile);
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

  if (json) {
    console.log(
      JSON.stringify({ ok: failed.length === 0 && remaining.length === 0, cleaned, failed, remaining, serverShutdownRequested: true })
    );
  } else if (cleaned.length === 0 && remaining.length === 0) {
    console.log('🧹 Nenhum arquivo precisou de limpeza (working tree já estava limpo).');
  } else if (remaining.length === 0) {
    console.log(`✅ Confirmado: ${cleaned.length} arquivo(s) limpo(s) (${cleaned.join(', ')}); nenhuma referência ao Ajeito restou. Seguro para commitar.`);
  } else {
    console.warn(`⚠️ Ainda há referência ao Ajeito em: ${remaining.join(', ')}. Remova a linha <script data-ajeito> manualmente antes de commitar.`);
  }

  return { cleaned, failed, remaining };
}
