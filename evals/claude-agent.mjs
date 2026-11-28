#!/usr/bin/env node
/** Agente real dos evals. O repositório com o gabarito fica fora das permissões do Claude. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function prepareClaudeSupport(skill, repo, support) {
  fs.copyFileSync(skill, path.join(support, 'SKILL.md'));
  fs.cpSync(path.join(path.dirname(skill), 'reference'), path.join(support, 'reference'), { recursive: true });
  fs.copyFileSync(path.join(repo, 'package.json'), path.join(support, 'package.json'));
  fs.cpSync(path.join(repo, 'scripts'), path.join(support, 'scripts'), {
    recursive: true,
    filter: (source) => path.basename(source) !== 'ajeito-canvas.js',
  });
  fs.writeFileSync(path.join(support, 'mcp.json'), '{"mcpServers":{}}');
}

export function buildClaudeArgs(support, payload, model) {
  const skill = path.join(support, 'SKILL.md');
  const cli = path.join(support, 'scripts', 'ajeito-cli.mjs');
  const prompt = [
    `Leia ${skill} e execute o Fluxo B para o payload em ${payload}.`,
    `O diretório atual contém todo o código do projeto. A CLI do Ajeito está em ${cli}.`,
    'Use somente os arquivos do projeto, a documentação e a CLI indicadas.',
    'Este é um único ciclo offline. Conclua a edição ou recusa, rode verify quando houver arquivos editados e imprima o resumo do Passo 4. Encerre ao terminar o ciclo.',
  ].join(' ');
  const args = [
    '-p', prompt, '--add-dir', support, '--permission-mode', 'acceptEdits',
    '--no-session-persistence', '--setting-sources', '', '--disable-slash-commands',
    '--strict-mcp-config', '--mcp-config', path.join(support, 'mcp.json'),
    '--tools', 'Read,Edit,Write,Glob,Grep,Bash,PowerShell',
    '--allowed-tools', 'Bash(node *ajeito-cli.mjs*)', 'PowerShell(node *ajeito-cli.mjs*)',
  ];
  if (model) args.push('--model', model);
  return args;
}

function main([skill, payload, repo]) {
  if (!skill || !payload || !repo) {
    console.error('Uso: node evals/claude-agent.mjs <skill> <payload> <repo>');
    return 2;
  }

  const tempRoot = path.resolve(os.tmpdir());
  const support = fs.mkdtempSync(path.join(tempRoot, 'ajeito-eval-support-'));
  try {
    prepareClaudeSupport(skill, repo, support);
    const args = buildClaudeArgs(support, payload, process.env.AJEITO_EVAL_MODEL);
    const bin = process.env.AJEITO_CLAUDE_BIN || 'claude';
    const options = { stdio: 'inherit', env: { ...process.env, AJEITO_PORT: '0' } };
    let proc = spawnSync(bin, args, options);
    if (proc.error && process.platform === 'win32' && ['ENOENT', 'EINVAL'].includes(proc.error.code)) {
      // A versão distribuída pelo npm usa claude.cmd. O argumento vazio também precisa de aspas.
      const quoted = [bin, ...args].map((arg) => (
        !arg || /[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg
      ));
      proc = spawnSync(quoted.join(' '), { ...options, shell: true });
    }
    if (proc.error) console.error(`Falha ao executar ${bin}: ${proc.error.message}`);
    return proc.status ?? 1;
  } finally {
    if (path.dirname(path.resolve(support)) === tempRoot) {
      try {
        fs.rmSync(support, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
      } catch (err) {
        console.error(`! não foi possível apagar ${support} (${err.code || err.message}); apague manualmente.`);
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
