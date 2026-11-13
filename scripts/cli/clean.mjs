/**
 * Ajeito CLI — `clean` / `stop`: remove a tag injetada e encerra o servidor.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { safeWriteFile } from '../ast-validator.mjs';
import { ENTRYPOINT_CANDIDATES, COMMON_SUBDIRS, PORT, STATE_FILE, LAST_PAYLOAD_FILE } from './config.mjs';

export function cleanInjectedScript() {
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

  for (const sub of COMMON_SUBDIRS) {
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
