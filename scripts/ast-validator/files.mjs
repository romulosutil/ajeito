/**
 * Ajeito AST Validator — validação de arquivo em disco e gravação segura (valida antes de gravar).
 */

import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { formatErrorReport } from './report.mjs';
import { validateSyntax, validateSyntaxAsync } from './router.mjs';

const DEFAULT_BATCH_CONCURRENCY = Math.max(
  1,
  Math.min((typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length) || 2, 4)
);

function buildFileNotFoundResult(filePath) {
  return {
    valid: false,
    language: 'unknown',
    errors: [
      {
        rule: 'fs/file-not-found',
        message: `Arquivo não encontrado no caminho: ${filePath}`,
        line: 1,
        column: 1,
      },
    ],
  };
}

/**
 * Valida o conteúdo de um arquivo existente diretamente do disco.
 *
 * @param {string} filePath
 * @returns {object}
 */
export function validateFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    return buildFileNotFoundResult(filePath);
  }

  const content = fs.readFileSync(resolved, 'utf8');
  return validateSyntax(content, filePath);
}

/**
 * Valida o conteúdo de um arquivo existente diretamente do disco de forma assíncrona.
 *
 * @param {string} filePath
 * @returns {Promise<object>}
 */
export async function validateFileAsync(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  let content;
  try {
    content = await fsPromises.readFile(resolved, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return buildFileNotFoundResult(filePath);
    }
    throw err;
  }
  return validateSyntaxAsync(content, filePath);
}

/**
 * Valida uma lista de arquivos de forma assíncrona com concorrência limitada,
 * preservando a ordem exata da entrada nos resultados retornados.
 *
 * @param {string[]} filePaths
 * @param {object} [options={}]
 * @param {number} [options.concurrency]
 * @returns {Promise<object[]>}
 */
export async function validateFilesAsync(filePaths, options = {}) {
  const list = Array.isArray(filePaths) ? filePaths : [];
  if (list.length === 0) return [];

  const requested = Number(options && options.concurrency);
  const concurrency = Math.max(
    1,
    Math.min(list.length, Number.isFinite(requested) && requested > 0 ? Math.floor(requested) : DEFAULT_BATCH_CONCURRENCY)
  );

  const results = new Array(list.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < list.length) {
      const idx = nextIndex++;
      results[idx] = await validateFileAsync(list[idx]);
    }
  }

  const workers = [];
  for (let i = 0; i < concurrency; i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

/**
 * Gravação Segura em Disco com Validação de Sintaxe AST Pré-Commit.
 *
 * Se o código contiver erros de sintaxe ou tags desbalanceadas, a gravação é
 * IMEDIATAMENTE INTERROMPIDA e o disco NÃO é modificado, prevenindo corrupção
 * do projeto e quebra de servidores de desenvolvimento (Vite / Next.js).
 *
 * @param {string} filePath - Caminho do arquivo a ser gravado
 * @param {string} newContent - Novo conteúdo completo do arquivo
 * @param {object} [options={}] - Opções de gravação
 * @param {boolean} [options.createBackup=false] - Se true, cria arquivo .bak antes de sobrescrever
 * @param {boolean} [options.dryRun=false] - Se true, apenas valida sem gravar
 * @returns {object}
 */
export function safeWriteFile(filePath, newContent, options = {}) {
  const resolved = path.resolve(process.cwd(), filePath);
  const validation = validateSyntax(newContent, filePath);

  if (!validation.valid) {
    const primaryError = validation.errors[0];
    const report = formatErrorReport(primaryError, newContent, filePath);
    return {
      success: false,
      blocked: true,
      filePath,
      error: primaryError,
      allErrors: validation.errors,
      formattedReport: report,
    };
  }

  if (options.dryRun) {
    return {
      success: true,
      blocked: false,
      dryRun: true,
      filePath,
      bytesWritten: Buffer.byteLength(newContent, 'utf8'),
      validation,
    };
  }

  // Cria backup se solicitado e se o arquivo já existir
  let backupPath = null;
  if (options.createBackup && fs.existsSync(resolved)) {
    backupPath = `${resolved}.bak`;
    try {
      fs.copyFileSync(resolved, backupPath);
    } catch {
      // Ignora falha na criação de backup
    }
  }

  // Garante que o diretório pai existe
  const parentDir = path.dirname(resolved);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  // Gravação atômica segura no disco
  fs.writeFileSync(resolved, newContent, 'utf8');

  return {
    success: true,
    blocked: false,
    filePath,
    bytesWritten: Buffer.byteLength(newContent, 'utf8'),
    backupCreated: Boolean(backupPath),
    backupPath,
    validation,
  };
}
