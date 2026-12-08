#!/usr/bin/env node
/**
 * Ajeito — CLI Orquestradora para Agent Skills (`start`, `inject`, `app`, `wait`, `status`, `verify`, `checkpoint`, `review`, `clean`, `build`, `emit`)
 * Chamada automaticamente pelo Claude Code / Cursor quando o usuário diz "bora ajeitar".
 *
 * Entrada fina: apenas roteia o subcomando. A implementação vive em `scripts/cli/`.
 */

import { PKG_VERSION } from './cli/config.mjs';
import { startServer, waitForBrowserApply } from './cli/server.mjs';
import { injectScriptTag, parseInjectArgs } from './cli/inject.mjs';
import { cleanInjectedScript } from './cli/clean.mjs';
import { handleVerify } from './cli/verify.mjs';
import { handleCheckpoint } from './cli/checkpoint.mjs';
import { handleBuild } from './cli/build.mjs';
import { handleEmit } from './cli/emit.mjs';
import { handleStatus } from './cli/status.mjs';
import { handleInstall } from './cli/install.mjs';
import { handleUpdate } from './cli/update.mjs';
import { handleCheckAst, handleSafeWrite } from './cli/ast.mjs';
import { handleApp } from './cli/app-url.mjs';
import { handleCodex } from './cli/codex.mjs';
import { printHelp } from './cli/help.mjs';

// Roteador de subcomandos da CLI
const [, , command, ...rawArgs] = process.argv;

switch (command) {
  case 'check-ast':
  case 'validate-ast':
  case 'validate':
    await handleCheckAst(rawArgs);
    break;
  case 'safe-write':
  case 'write-safe':
    await handleSafeWrite(rawArgs);
    break;
  case 'install':
  case 'setup':
    await handleInstall(rawArgs);
    break;
  case 'update':
  case 'upgrade':
    await handleUpdate(rawArgs);
    break;
  case 'start':
    await startServer({ watch: rawArgs.includes('--watch') || rawArgs.includes('-w') });
    break;
  case 'build':
    await handleBuild(rawArgs);
    break;
  case 'emit':
    await handleEmit(rawArgs);
    break;
  case 'inject': {
    const injectArgs = parseInjectArgs(rawArgs);
    injectScriptTag(injectArgs.target, { json: injectArgs.json });
    break;
  }
  case 'app':
  case 'url':
  case 'app-url':
    await handleApp(rawArgs);
    break;
  case 'wait':
    await waitForBrowserApply(rawArgs);
    break;
  case 'codex':
    await handleCodex(rawArgs);
    break;
  case 'status':
    await handleStatus(rawArgs);
    break;
  case 'verify':
    await handleVerify(rawArgs);
    break;
  case 'checkpoint':
  case 'review':
    await handleCheckpoint([command, ...rawArgs]);
    break;
  case 'clean':
  case 'stop':
    cleanInjectedScript({ json: rawArgs.includes('--json') });
    break;
  case 'version':
  case '-v':
  case '--version':
    console.log(`v${PKG_VERSION}`);
    break;
  case '--help':
  case '-h':
  case 'help':
  default:
    if (command !== undefined && !['--help', '-h', 'help'].includes(command)) {
      // Typo em subcomando: mostra a ajuda mas sinaliza erro (help explícito continua com exit 0)
      console.error(`❌ Comando desconhecido: ${command}`);
      process.exitCode = 1;
    }
    printHelp();
    break;
}
