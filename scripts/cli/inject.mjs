/**
 * Ajeito CLI — `inject`: injeta a tag do canvas no arquivo de entrada do projeto.
 */

import fs from 'node:fs';
import path from 'node:path';
import { safeWriteFile } from '../ast-validator.mjs';
import { ENTRYPOINT_CANDIDATES, COMMON_SUBDIRS, SCRIPT_TAG_HTML, SCRIPT_TAG_JSX, STATE_FILE } from './config.mjs';

/** Primeira ocorrência de `token` fora de comentários HTML (`<!-- ... -->`); -1 se não houver. */
function indexOutsideHtmlComments(content, token) {
  const comments = [];
  const re = /<!--[\s\S]*?(?:-->|$)/g;
  let m;
  while ((m = re.exec(content)) !== null) comments.push([m.index, m.index + m[0].length]);
  let from = 0;
  for (;;) {
    const idx = content.indexOf(token, from);
    if (idx === -1) return -1;
    if (!comments.some(([start, end]) => idx >= start && idx < end)) return idx;
    from = idx + 1;
  }
}

function findProjectEntrypoint(customTarget) {
  const rootDir = process.cwd();
  if (customTarget) {
    // Alvo explícito: nunca cai na autodetecção (evita modificar outro arquivo sem querer)
    const resolved = path.resolve(rootDir, customTarget);
    return fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : null;
  }

  for (const relPath of ENTRYPOINT_CANDIDATES) {
    const fullPath = path.join(rootDir, relPath);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
  }

  // Busca inteligente em subdiretórios comuns de 1º nível (prototype, frontend, client, app, web, ui, demo)
  for (const sub of COMMON_SUBDIRS) {
    const subDir = path.join(rootDir, sub);
    if (fs.existsSync(subDir)) {
      try {
        if (fs.statSync(subDir).isDirectory()) {
          for (const relPath of ENTRYPOINT_CANDIDATES) {
            const candidate = path.join(subDir, relPath);
            if (fs.existsSync(candidate)) {
              return candidate;
            }
          }
        }
      } catch {}
    }
  }

  return null;
}

export function injectScriptTag(customTarget) {
  const targetFile = findProjectEntrypoint(customTarget);
  if (!targetFile && customTarget) {
    console.error(`❌ Arquivo de destino não encontrado: ${customTarget}`);
    process.exit(1);
  }
  if (!targetFile) {
    console.error(
      '⚠️ Nenhum arquivo de entrada padrão (layout.tsx, index.html, _document.tsx) encontrado automaticamente.'
    );
    console.log(`Adicione manualmente no seu HTML/Layout:\n  ${SCRIPT_TAG_HTML}`);
    process.exit(1);
  }

  const content = fs.readFileSync(targetFile, 'utf8');

  // Idempotência: se já estiver injetado, não duplica
  if (content.includes('data-ajeito') || content.includes('/ajeito-canvas.js')) {
    console.log(`✅ Script do Ajeito já está presente em ${path.relative(process.cwd(), targetFile)}`);
    return;
  }

  const isJsx = /\.(tsx|jsx)$/.test(targetFile);
  const tagToInject = isJsx ? SCRIPT_TAG_JSX : SCRIPT_TAG_HTML;

  let updatedContent = content;
  // Preserva o final de linha dominante do arquivo (CRLF vs LF)
  const eol = content.includes('\r\n') ? '\r\n' : '\n';

  // Ignora fechamentos que aparecem dentro de comentários HTML (`<!-- </body> -->`)
  const closer = ['</body>', '</head>', '</Html>']
    .map((token) => ({ token, index: indexOutsideHtmlComments(content, token) }))
    .find((c) => c.index !== -1);

  if (closer) {
    const { index } = closer;
    const lineStart = Math.max(content.lastIndexOf('\n', index - 1) + 1, 0);
    const hasOwnLine = lineStart > 0 && /^[ \t]*$/.test(content.slice(lineStart, index));
    const insertion = hasOwnLine ? `  ${tagToInject}${eol}` : `${eol}  ${tagToInject}${eol}`;
    updatedContent = content.slice(0, index) + insertion + content.slice(index);
  } else {
    console.error(
      `⚠️ Não foi encontrada uma tag </body> ou </head> em ${path.relative(process.cwd(), targetFile)}.`
    );
    console.log(`Adicione manualmente:\n  ${tagToInject}`);
    process.exit(1);
  }

  const writeRes = safeWriteFile(targetFile, updatedContent);
  if (!writeRes.success) {
    console.error(`❌ [Ajeito] Falha de validação AST ao injetar script em ${path.relative(process.cwd(), targetFile)}:`);
    console.error(writeRes.formattedReport);
    process.exit(1);
  }

  // Registra qual arquivo foi alterado para que o `clean` saiba exatamente o que reverter
  try {
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify(
        {
          injectedFile: path.relative(process.cwd(), targetFile),
          timestamp: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf8'
    );
  } catch {
    // Ignora falha ao gravar state auxiliar
  }

  console.log(`✨ Canvas do Ajeito injetado com sucesso em: ${path.relative(process.cwd(), targetFile)}`);
}
