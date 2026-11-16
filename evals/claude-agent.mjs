#!/usr/bin/env node
/**
 * Agente real para os evals: chama `claude -p` com argumentos em array (sem aspas aninhadas), então o
 * mesmo comando funciona em PowerShell 5.1/7, cmd e bash:
 *   node evals/run-evals.mjs --agent-cmd "node {repo}/evals/claude-agent.mjs {skill} {payload} {repo}"
 * Variáveis opcionais: AJEITO_CLAUDE_BIN (binário, padrão `claude`) e AJEITO_EVAL_MODEL (`--model`).
 */
import { spawnSync } from 'node:child_process';

const [skill, payload, repo] = process.argv.slice(2);
if (!skill || !payload || !repo) {
  console.error('Uso: node evals/claude-agent.mjs <skill> <payload> <repo>');
  process.exit(2);
}

const prompt =
  `Leia ${skill} e execute o Fluxo B para o payload em ${payload}. ` +
  'O projeto está no diretório atual. Ao final, imprima o resumo do Passo 4.';
const args = ['-p', prompt, '--add-dir', repo, '--permission-mode', 'acceptEdits'];
if (process.env.AJEITO_EVAL_MODEL) args.push('--model', process.env.AJEITO_EVAL_MODEL);
const bin = process.env.AJEITO_CLAUDE_BIN || 'claude';

let proc = spawnSync(bin, args, { stdio: 'inherit' });
// Windows com o CLI instalado via npm (`claude.cmd`): só roda por shell. O prompt não tem aspas duplas.
if (proc.error && process.platform === 'win32' && ['ENOENT', 'EINVAL'].includes(proc.error.code)) {
  const quoted = args.map((a) => (/[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)).join(' ');
  proc = spawnSync(`${bin} ${quoted}`, { stdio: 'inherit', shell: true });
}
if (proc.error) {
  console.error(`Falha ao executar ${bin}: ${proc.error.message}`);
  process.exit(1);
}
process.exit(proc.status ?? 1);
