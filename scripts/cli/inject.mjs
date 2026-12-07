/**
 * Ajeito CLI — `inject [arquivo] [--target <arquivo>] [--json]`: injeta a tag do canvas no
 * arquivo de entrada do projeto.
 *
 * Códigos de saída: 0 = injetado (ou já presente) | 1 = erro (alvo inexistente, validação AST)
 * | 2 = sem entrada reconhecida / sem </body>|</head>: use o fallback estruturado da saída.
 * `--json` imprime SOMENTE um objeto JSON no stdout (campos: ok, status, injectedFile, tag, reminder
 * ou, em falha, reason, tag, tagJsx, browserSnippet, frameworks[], instructions[]).
 */

import fs from 'node:fs';
import path from 'node:path';
import { safeWriteFile } from '../ast-validator.mjs';
import {
  ENTRYPOINT_CANDIDATES,
  EXTRA_ENTRYPOINT_CANDIDATES,
  COMMON_SUBDIRS,
  SCRIPT_TAG_HTML,
  SCRIPT_TAG_JSX,
  STATE_FILE,
  PORT,
  INJECT_EXIT,
  INJECT_REMINDER,
  FRAMEWORK_HINTS,
} from './config.mjs';
import { parseFlagValue } from './args.mjs';
import { hasInjectedScript } from './clean.mjs';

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

/** Extrai `{ target, json }` dos argumentos: alvo = `--target <f>` ou 1º posicional. */
export function parseInjectArgs(args = []) {
  const json = args.includes('--json');
  const valueFlags = new Set(['--target', '-t']);
  let target = parseFlagValue(args, '--target', '-t');
  if (target === null) {
    target = args.find((a, i) => !a.startsWith('-') && !(i > 0 && valueFlags.has(args[i - 1]))) ?? null;
  }
  return { target, json };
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

  // Último recurso: candidatos extras (só entram quando nada acima foi encontrado)
  for (const relPath of EXTRA_ENTRYPOINT_CANDIDATES) {
    const fullPath = path.join(rootDir, relPath);
    if (fs.existsSync(fullPath)) return fullPath;
  }

  return null;
}

const FAILURE_MESSAGES = {
  'no-entrypoint':
    'Nenhum arquivo de entrada reconhecido (layout.tsx, index.html, _document.tsx, app.html, root.tsx...).',
  'no-closing-tag': 'O arquivo de entrada não tem </body> nem </head> fora de comentários.',
};

/** Fallback estruturado: o agente cola a tag no arquivo certo ou injeta pelo DevTools. */
export function buildInjectFallback(reason, file = null) {
  const tag = SCRIPT_TAG_HTML;
  const browserSnippet = `document.head.appendChild(Object.assign(document.createElement('script'),{src:'http://localhost:${PORT}/ajeito-canvas.js'}))`;
  return {
    ok: false,
    status: 'manual-required',
    reason,
    message: FAILURE_MESSAGES[reason] || reason,
    file,
    exitCode: INJECT_EXIT.NO_ENTRYPOINT,
    tag,
    tagJsx: SCRIPT_TAG_JSX,
    browserSnippet,
    frameworks: FRAMEWORK_HINTS.map((h) => ({
      framework: h.framework,
      file: h.file,
      where: h.where,
      tag: h.jsx ? SCRIPT_TAG_JSX : SCRIPT_TAG_HTML,
    })),
    instructions: [
      'Passe o arquivo certo: npx ajeito inject <arquivo> (idempotente).',
      'Ou cole a tag (HTML) / tagJsx (JSX) no layout raiz do app, antes de </body>.',
      'Sem editar arquivos: rode browserSnippet no console do navegador (vale só até recarregar a página).',
      'Antes de commitar: npx ajeito clean.',
    ],
  };
}

function failFallback(json, reason, file) {
  const fb = buildInjectFallback(reason, file);
  if (json) {
    console.log(JSON.stringify(fb));
  } else {
    console.error(`⚠️ ${fb.message}${file ? ` (${file})` : ''}`);
    // Linhas com prefixo estável (AJEITO_*), fáceis de casar por agentes
    console.log(`AJEITO_INJECT_FALLBACK reason=${reason} exit=${INJECT_EXIT.NO_ENTRYPOINT}`);
    console.log(`AJEITO_TAG_HTML ${fb.tag}`);
    console.log(`AJEITO_TAG_JSX ${fb.tagJsx}`);
    console.log(`AJEITO_BROWSER_SNIPPET ${fb.browserSnippet}`);
    for (const h of fb.frameworks) console.log(`AJEITO_HINT ${h.framework} | ${h.file} | ${h.where}`);
    console.log('AJEITO_HINT geral | npx ajeito inject <arquivo> | passa o arquivo de entrada explicitamente');
  }
  process.exit(INJECT_EXIT.NO_ENTRYPOINT);
}

function failError(json, status, message, extra = {}) {
  if (json) console.log(JSON.stringify({ ok: false, status, error: message, ...extra }));
  else console.error(`❌ ${message}`);
  process.exit(INJECT_EXIT.ERROR);
}

/** @param {string | null | undefined} customTarget @param {{ json?: boolean }} [options] */
export function injectScriptTag(customTarget, options = {}) {
  const json = Boolean(options.json);
  const rel = (f) => path.relative(process.cwd(), f);
  const targetFile = findProjectEntrypoint(customTarget);
  if (!targetFile && customTarget) {
    failError(json, 'target-not-found', `Arquivo de destino não encontrado: ${customTarget}`);
  }
  if (!targetFile) failFallback(json, 'no-entrypoint', null);

  const content = fs.readFileSync(targetFile, 'utf8');

  // Idempotência: se já estiver injetado, não duplica
  if (hasInjectedScript(content)) {
    if (!fs.existsSync(STATE_FILE)) writeState(targetFile);
    if (json) {
      console.log(JSON.stringify({ ok: true, status: 'already-present', injectedFile: rel(targetFile), tag: SCRIPT_TAG_HTML, reminder: INJECT_REMINDER, ...gitignoreFields() }));
    } else {
      console.log(`✅ Script do Ajeito já está presente em ${rel(targetFile)}`);
      console.log(`⚠️ Lembrete: ${INJECT_REMINDER}`);
      printGitignoreWarning();
    }
    return;
  }

  const isJsx = /\.(tsx|jsx)$/.test(targetFile);
  const tagToInject = isJsx ? SCRIPT_TAG_JSX : SCRIPT_TAG_HTML;

  // Preserva o final de linha dominante do arquivo (CRLF vs LF)
  const eol = content.includes('\r\n') ? '\r\n' : '\n';

  // Ignora fechamentos que aparecem dentro de comentários HTML (`<!-- </body> -->`)
  const closer = ['</body>', '</head>', '</Html>']
    .map((token) => ({ token, index: indexOutsideHtmlComments(content, token) }))
    .find((c) => c.index !== -1);

  if (!closer) failFallback(json, 'no-closing-tag', rel(targetFile));

  const { index } = closer;
  const lineStart = Math.max(content.lastIndexOf('\n', index - 1) + 1, 0);
  const hasOwnLine = lineStart > 0 && /^[ \t]*$/.test(content.slice(lineStart, index));
  const insertion = hasOwnLine ? `  ${tagToInject}${eol}` : `${eol}  ${tagToInject}${eol}`;
  const updatedContent = content.slice(0, index) + insertion + content.slice(index);

  const writeRes = safeWriteFile(targetFile, updatedContent);
  if (!writeRes.success) {
    if (!json) {
      console.error(`❌ [Ajeito] Falha de validação AST ao injetar script em ${rel(targetFile)}:`);
      console.error(writeRes.formattedReport);
    }
    failError(json, 'validation-failed', `Falha de validação AST ao injetar em ${rel(targetFile)}`, {
      injectedFile: rel(targetFile),
    });
  }

  // Registra qual arquivo foi alterado para que o `clean` saiba exatamente o que reverter
  writeState(targetFile);

  if (json) {
    console.log(JSON.stringify({ ok: true, status: 'injected', injectedFile: rel(targetFile), tag: tagToInject, reminder: INJECT_REMINDER, ...gitignoreFields() }));
  } else {
    console.log(`✨ Canvas do Ajeito injetado com sucesso em: ${rel(targetFile)}`);
    console.log(`⚠️ Lembrete: ${INJECT_REMINDER}`);
    printGitignoreWarning();
  }
}

/** Aviso (nunca edita o .gitignore do usuário): os arquivos de estado .ajeito-* não devem ir para o git. */
export const GITIGNORE_WARNING = 'Adicione `.ajeito-*` ao .gitignore do projeto (estado local: .ajeito-state.json, .ajeito-last-payload.json, .ajeito-checkpoint.json).';

export function gitignoreMissingAjeito(rootDir = process.cwd()) {
  try {
    const text = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
    return !/^\s*\/?\*?\.ajeito/m.test(text);
  } catch {
    return true;
  }
}

function gitignoreFields() {
  return gitignoreMissingAjeito() ? { gitignoreWarning: GITIGNORE_WARNING } : {};
}

function printGitignoreWarning() {
  if (gitignoreMissingAjeito()) console.log(`⚠️ ${GITIGNORE_WARNING}`);
}

function writeState(targetFile) {
  try {
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify(
        { injectedFile: path.relative(process.cwd(), targetFile), timestamp: new Date().toISOString() },
        null,
        2
      ),
      'utf8'
    );
  } catch {
    // Ignora falha ao gravar state auxiliar
  }
}
