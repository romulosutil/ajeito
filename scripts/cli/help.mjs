/**
 * Ajeito CLI — texto de ajuda (`--help`, `-h`, `help` e comando desconhecido).
 */

import { PKG_VERSION, PORT } from './config.mjs';

export function printHelp() {
  console.log(`
🎨 Ajeito v${PKG_VERSION} — Canvas Visual Interativo no Localhost ("Figma no Localhost")

Uso:
  npx ajeito <comando> [opções]

Comandos principais:
  install             Instala a skill no projeto atual (.agents/skills/ajeito)
  update              Busca instalações e sincroniza a versão mais recente do GitHub
  start [--watch]     Inicia o servidor local na porta ${PORT} (--watch recompila o canvas ao salvar)
  inject              Injeta a tag do canvas no layout/HTML do projeto
  wait                Aguarda o clique em "Ajeitar Código" no navegador
  clean               Remove a tag injetada e encerra o servidor
  build [--watch]     Compila src-canvas/ em scripts/ajeito-canvas.js (bundler embutido)
  emit <evento>       Publica um evento no canal SSE (navegador / CLI / agente)
  check-ast           Valida a sintaxe AST de arquivos (JSX, TSX, TS, JS, CSS, HTML, Vue)
  safe-write          Grava conteúdo no disco com validação prévia de sintaxe AST

Opções do canal SSE (npx ajeito emit <evento>):
  --data, -d <json>   Dados do evento em JSON (ex.: '{"message":"Aplicando..."}')
  --target, -t <alvo> Destino: browser, cli, agent ou all (padrão: all)
  Eventos comuns: agent-status, toast, reload, highlight

Opções de validação AST (npx ajeito check-ast):
  <arquivos...>       Um ou mais arquivos para validar
  --file <caminho>    Especifica o nome/extensão do arquivo (útil com --content ou stdin)
  --content <código>  Valida string de código diretamente na memória

Opções de gravação segura (npx ajeito safe-write):
  <arquivo> [conteúdo] Grava no arquivo somente se a sintaxe AST for 100% válida

Opções de instalação (npx ajeito install):
  --global, -g        Instala globalmente (~/.gemini/config/skills/ajeito)
  --claude            Instala na pasta do Claude Code (.claude/skills/ajeito)
  --cursor            Instala na pasta do Cursor (.cursor/skills/ajeito)
  --windsurf          Instala na pasta do Windsurf (.windsurf/skills/ajeito)
  --link [caminho]    Cria atalho simbólico da pasta de desenvolvimento (ideal para dev)
  --path <caminho>    Instala em um diretório personalizado

Opções de atualização (ajeito update):
  --global, -g        Atualiza apenas as instalações globais
  --local, -l         Atualiza apenas as instalações do projeto atual
  --force, -f         Descarta alterações locais conflitantes e força a versão mais recente
`.trim());
}
