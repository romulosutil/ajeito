/**
 * Ajeito CLI — `check-ast` e `safe-write`: validação AST e gravação segura.
 */

import fs from 'node:fs';
import path from 'node:path';
import { validateSyntaxAsync, validateFilesAsync, safeWriteFile, formatErrorReport } from '../ast-validator.mjs';
import { readStdin } from './args.mjs';

export async function handleCheckAst(args = []) {
  const fileIndex = args.indexOf('--file');
  const explicitFile = fileIndex !== -1 && args[fileIndex + 1] ? args[fileIndex + 1] : null;

  const contentIndex = args.indexOf('--content');
  const explicitContent = contentIndex !== -1 && args[contentIndex + 1] ? args[contentIndex + 1] : null;

  // Arquivos posicionais (ignora flags e os valores de --file/--content)
  const files = args.filter((a, idx) => {
    if (a.startsWith('-')) return false;
    if (idx > 0 && (args[idx - 1] === '--file' || args[idx - 1] === '--content')) return false;
    return true;
  });

  // 1. Validação de conteúdo explícito passado via --content (e, se houver, também dos arquivos posicionais)
  let contentInvalid = false;
  if (explicitContent !== null) {
    const targetFile = explicitFile || 'snippet.tsx';
    const res = await validateSyntaxAsync(explicitContent, targetFile);
    if (!res.valid) {
      console.error(formatErrorReport(res.errors[0], explicitContent, targetFile));
      contentInvalid = true;
    } else {
      console.log(`✅ [Ajeito AST] Conteúdo sintaticamente válido (${res.language}).`);
    }
    if (files.length === 0) process.exit(contentInvalid ? 1 : 0);
  }

  // 2. Validação de conteúdo recebido via stdin (pipe)
  if (args.length === 0 && !process.stdin.isTTY) {
    const stdinContent = await readStdin();
    if (stdinContent.trim()) {
      const targetFile = explicitFile || 'snippet.tsx';
      const res = await validateSyntaxAsync(stdinContent, targetFile);
      if (!res.valid) {
        console.error(formatErrorReport(res.errors[0], stdinContent, targetFile));
        process.exit(1);
      }
      console.log(`✅ [Ajeito AST] Conteúdo via stdin sintaticamente válido (${res.language}).`);
      process.exit(0);
    }
  }

  // 3. Validação de lista de arquivos passados na linha de comando
  if (files.length === 0) {
    console.error('⚠️ Uso: npx ajeito check-ast <arquivo1> [arquivo2...]');
    console.error('       npx ajeito check-ast --file <arquivo> --content "<código>"');
    process.exit(1);
  }

  let errorCount = contentInvalid ? 1 : 0;
  const validations = await validateFilesAsync(files);
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const res = validations[i];
    if (res.valid) {
      console.log(`✅ [Ajeito AST] ${f} (${res.language}): Sintaxe 100% válida.`);
    } else {
      errorCount++;
      const fullPath = path.resolve(process.cwd(), f);
      const code = fs.existsSync(fullPath) ? await fs.promises.readFile(fullPath, 'utf8') : '';
      console.error(formatErrorReport(res.errors[0], code, f));
    }
  }

  if (errorCount > 0) {
    console.error(`\n🛑 ${errorCount} arquivo(s) com erro de sintaxe AST.`);
    process.exit(1);
  } else {
    console.log(`\n🎉 Todos os ${files.length} arquivo(s) passaram na validação AST.`);
    process.exit(0);
  }
}

export async function handleSafeWrite(args = []) {
  const fileIndex = args.indexOf('--file');
  let targetFile = fileIndex !== -1 && args[fileIndex + 1] ? args[fileIndex + 1] : null;

  const contentIndex = args.indexOf('--content');
  let content = contentIndex !== -1 && args[contentIndex + 1] ? args[contentIndex + 1] : null;

  // Posicionais: o arquivo é o 1º argumento (se não veio por --file); o conteúdo vem logo depois e
  // pode começar com "-" (ex.: "-1;"). Antes do arquivo, argumentos com "-" são tratados como flags.
  const fileFromFlag = targetFile !== null;
  const positionalArgs = [];
  for (let idx = 0; idx < args.length; idx++) {
    const a = args[idx];
    if (a === '--file' || a === '--content') {
      idx++; // pula o valor da flag
      continue;
    }
    const haveFile = fileFromFlag || positionalArgs.length > 0;
    if (a.startsWith('-') && (!haveFile || a.startsWith('--'))) continue;
    positionalArgs.push(a);
  }

  if (!fileFromFlag && positionalArgs.length > 0) {
    targetFile = positionalArgs.shift();
  }

  if (content === null && positionalArgs.length > 0) {
    content = positionalArgs[0];
  }

  if (!targetFile) {
    console.error('⚠️ Uso: npx ajeito safe-write <caminho-do-arquivo> [conteúdo]');
    console.error('       cat novo-codigo.tsx | npx ajeito safe-write <caminho-do-arquivo>');
    process.exit(1);
  }

  if (content === null) {
    content = await readStdin();
  }

  if (typeof content !== 'string' || content.length === 0) {
    console.error(`⚠️ [Ajeito Safe-Write] Nenhum conteúdo fornecido para gravar em ${targetFile}.`);
    process.exit(1);
  }

  const result = safeWriteFile(targetFile, content);

  if (!result.success) {
    console.error(result.formattedReport);
    process.exit(1);
  }

  console.log(
    `✨ [Ajeito Safe-Write] Arquivo gravado com sucesso após validação AST: ${targetFile} (${result.bytesWritten} bytes)`
  );
  process.exit(0);
}
