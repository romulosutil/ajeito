/**
 * Ajeito CLI — texto de ajuda (`--help`, `-h`, `help` e comando desconhecido).
 */

import { NPX_GITHUB, PKG_VERSION, PORT } from './config.mjs';

export function printHelp() {
  console.log(`
🎨 Ajeito v${PKG_VERSION} — Canvas Visual Interativo no Localhost ("Figma no Localhost")

Uso:
  node <pasta-da-skill>/scripts/ajeito-cli.mjs <comando> [opções]
  ${NPX_GITHUB} <comando> [opções]

Comandos principais:
  install             Instala a skill no projeto atual (.agents/skills/ajeito)
  update [--check]    Busca instalações e sincroniza a versão mais recente do GitHub (só na branch main)
  start [--watch]     Inicia o servidor local na porta ${PORT} (--watch recompila o canvas ao salvar)
  inject [arquivo]    Injeta a tag do canvas no layout/HTML do projeto (--json para saída estruturada)
  app [--wait s]      Descobre a URL do dev server do APP e confere se está de pé (aliases: url, app-url)
  codex --app-url URL Ativa a aplicação automática via Codex CLI no app local informado
  wait [--timeout s]  Aguarda o clique em "Ajeitar Código" (stdout = só o JSON do payload)
  status "<msg>"      Mostra o progresso no overlay do canvas (--done [msg] conclui, --fail <msg> falha)
  verify [--files ..] Confere servidor/tag, avisa o navegador (toast) e valida AST dos arquivos editados
  checkpoint [--force] Registra o HEAD do git (.ajeito-checkpoint.json) e avisa se a árvore está suja
  review [--diff]     O que mudou desde o último checkpoint (git diff --stat; --diff inclui o diff)
  clean [--json]      Remove a tag injetada (confirma o que removeu) e encerra o servidor
  build [--watch]     Compila src-canvas/ em scripts/ajeito-canvas.js (bundler embutido)
  emit <evento>       Publica um evento no canal SSE (navegador / CLI / agente)
  check-ast           Valida a sintaxe AST de arquivos (JSX, TSX, TS, JS, CSS, HTML, Vue)
  safe-write          Grava conteúdo no disco com validação prévia de sintaxe AST

Contrato do wait (ajeito wait [--timeout <s>]):
  --timeout, -T <s>   Segundos de espera (padrão 540; env AJEITO_WAIT_TIMEOUT; 0 = sem limite)
  stdout              Sempre UMA linha JSON. Nada mais vai para o stdout.
  exit 0              Payload recebido (JSON do navegador)
  exit 3              Timeout: {"status":"timeout","retry":true,"waitedSeconds":N,...} -> rode wait de novo
                      (payload enviado entre duas chamadas fica na fila do servidor por 15 min, entregue 1x)
  exit 1              Erro (mensagem no stderr)
  --no-checkpoint     Não grava o checkpoint automático do novo ciclo (padrão: grava, como checkpoint --force)
  stderr              Linhas AJEITO_CHECKPOINT created file=<f> head=<sha|none> dirty=<N>
                      [+ AJEITO_CHECKPOINT dirty-files ["a","b"]] | skipped reason=<r> | failed reason=<r>

Contrato do status (ajeito status "<msg>" | --done ["<msg>"] | --fail "<msg>" [--json]):
  --attempt <id>      Correlaciona status ou verify ao attemptId recebido em wait
  evento              SSE apply-status {phase: working|done|failed, message, attemptId?, sessionId?, at}
                      (working também envia o legado agent-status {message})
  exit 0              Sempre (servidor off = aviso curto no stderr; não sobe o servidor)
  --json              {ok,sent,phase,message,sessionId,delivered,reason?}

Contrato do app (ajeito app [--json] [--wait <s>] [--route </caminho>] [--port <n>] [--cwd <dir>]):
  candidatas          --port/env AJEITO_APP_URL (exclusivas) > scripts do package.json (raiz, pasta do
                      arquivo injetado, frontend/ web/ client/ apps/web...) > vite/nuxt/astro/angular.json
                      > .env (só PORT/VITE_PORT) > porta padrão do framework > 5173 3000 4173 8080 4200 4321 8000 5000
                      (nunca a ${PORT} do Ajeito); sonda GET / em localhost/127.0.0.1/[::1]
  --wait, -w <s>      Repete a sondagem a cada ~1 s até o app subir (padrão 0 = uma tentativa)
  --route, -r <rota>  Anexa a rota à URL (ex.: /inbox)
  stdout              Linhas AJEITO_APP_STATUS running|not-running, AJEITO_APP_URL, AJEITO_APP_CANVAS
                      detected|missing|unknown, AJEITO_APP_DEV_CMD <cwd> | <comando>, AJEITO_APP_CANDIDATE <porta> | <source>
  --json              {ok,status,url,host,port,source,framework,canvasDetected,devCommand{cwd,command},candidates[]}
  exit 0              App rodando
  exit 4              App não está rodando (suba com AJEITO_APP_DEV_CMD e rode app --wait 30)
  exit 1              Erro inesperado (ex.: --cwd inexistente, porta inválida)

Contrato do inject (ajeito inject [arquivo|--target <arquivo>] [--json]):
  exit 0              Injetado (ou já presente). Rode o comando clean antes de commitar.
  exit 1              Erro (alvo inexistente, falha de validação AST)
  exit 2              Sem entrada reconhecida / sem </body>|</head>: fallback estruturado no stdout
                      (linhas AJEITO_INJECT_FALLBACK / AJEITO_TAG_HTML / AJEITO_TAG_JSX / AJEITO_HINT, ou JSON
                      com --json: reason, tag, tagJsx, browserSnippet, frameworks[], instructions[])
  --json              stdout = um objeto JSON (ok, status, injectedFile, tag, reminder)

Contrato do verify (ajeito verify [--files a b c] [--json] [--no-toast] [--message <txt>]):
  exit 0              Servidor ligado ou não; arquivos de --files passaram no check-ast (emite apply-status done)
  exit 1              Algum arquivo de --files falhou na validação AST (emite apply-status working)
  --no-toast          Não envia o toast nem o apply-status
  --json              {ok,status,server,tag,toast,applyStatus,ast,checklist[]}

Opções do canal SSE (ajeito emit <evento>):
  --data, -d <json>   Dados do evento em JSON (ex.: '{"message":"Aplicando..."}')
  --target, -t <alvo> Destino: browser, cli, agent ou all (padrão: all)
  Eventos comuns: agent-status, toast, reload, highlight

Opções de validação AST (ajeito check-ast):
  <arquivos...>       Um ou mais arquivos para validar
  --file <caminho>    Especifica o nome/extensão do arquivo (útil com --content ou stdin)
  --content <código>  Valida string de código diretamente na memória

Opções de gravação segura (ajeito safe-write):
  <arquivo> [conteúdo] Grava no arquivo somente se a sintaxe AST for 100% válida

Opções de instalação (ajeito install):
  --global, -g        Usa a pasta global do agente selecionado
  --codex             Codex (.agents/skills/ajeito no projeto e no perfil)
  --claude            Claude Code (.claude/skills/ajeito)
  --antigravity       Antigravity (.agents/skills/ajeito no projeto, ~/.gemini/config/skills/ajeito no perfil)
  --gemini            Gemini CLI (.gemini/skills/ajeito)
  --cursor            Cursor (.cursor/skills/ajeito)
  --windsurf          Windsurf (.windsurf/skills/ajeito no projeto, ~/.codeium/windsurf/skills/ajeito no perfil)
  --link [caminho]    Cria atalho simbólico da pasta de desenvolvimento (ideal para dev)
  --path <caminho>    Instala em um diretório personalizado

  Sem agente explícito: .agents/skills/ajeito no projeto. Com --global, Antigravity e Claude se ~/.claude existir.
  Para instalar do GitHub, o Git precisa estar autenticado no repositório privado.

Opções de atualização (ajeito update [--check] [--json] [--local|--global|--path <caminho>] [--force]):
  --check             Verifica a versão sem alterar os arquivos da instalação
  --json              Saída estruturada
  --global, -g        Atualiza apenas as instalações globais
  --local, -l         Atualiza apenas as instalações do projeto atual
  --path <caminho>    Atualiza apenas o diretório informado
  --force, -f         NÃO faz reset --hard: só tenta fast-forward mesmo com árvore suja
  Observação: o update exige que o repositório da instalação esteja na branch main.

Opções de checkpoint/review (ajeito checkpoint [--force] [--json] | ajeito review [--diff] [--json]):
  checkpoint          Grava .ajeito-checkpoint.json (HEAD, branch, arquivos já sujos); --force regrava
  review              Mostra só o que mudou desde o checkpoint; --diff inclui o diff; o clean NÃO apaga o checkpoint
`.trim());
}
