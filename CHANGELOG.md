# 📝 Changelog — Ajeito

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado no [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning (SemVer 2.0.0)](https://semver.org/lang/pt-BR/).

---

## 🏷️ Regras de Versionamento Autônomo

A cada ciclo de melhorias, refatorações, correções ou expansão de recursos, o assistente avalia o escopo e define autonomamente o incremento de versão:

| Tipo | Incremento | Critério | Exemplo |
| :--- | :---: | :--- | :--- |
| **MAJOR** | `+1.0.0` | **Quebra de compatibilidade (Breaking Changes)**: alteração no contrato do payload JSON (`/apply`), incompatibilidade em comandos existentes da CLI ou mudança de arquitetura. | `1.1.0` $\rightarrow$ `2.0.0` |
| **MINOR** | `+0.1.0` | **Novas funcionalidades retrocompatíveis**: novos comandos CLI, novas ferramentas no Canvas, suporte a novos frameworks/agentes, novas engines de detecção. | `1.0.0` $\rightarrow$ `1.1.0` |
| **PATCH** | `+0.0.1` | **Correções e refinamentos**: bug fixes, ajustes visuais pontuais, pequenos ganhos de performance, melhorias em testes e correções de documentação. | `1.1.0` $\rightarrow$ `1.1.1` |

A cada novo lançamento, o assistente atualiza:
1. `"version"` no `package.json`
2. Nova seção no topo deste `CHANGELOG.md` com a data atual e lista clara de mudanças
3. Badge de versão no `README.md` e metadados no `SKILL.md`

---

## [1.29.1] - 2026-12-09

### ✨ Adicionado

- Políticas de manutenção individual e de relato privado de vulnerabilidades.
- Varredura de segredos, auditoria de dependências e regressões do Fluxo B no GitHub Actions.

### 🔄 Modificado

- A CI roda em pushes e por acionamento manual, usa Actions com runtime Node 24 fixadas por SHA e descarta as credenciais do checkout.
- O pacote npm inclui somente os formatos e recursos usados pelo Ajeito. O teste do pacote verifica o conteúdo publicado.

### 🐛 Corrigido

- As instruções de instalação e atualização refletem o acesso público ao repositório.

## [1.29.0] - 2026-12-07

### ✨ Adicionado

- **Ajeitar código** inicia um processo local do Codex quando a aplicação automática está ativada para o app, inclusive com o chat ocioso.
- `ajeito codex --app-url <url>` vincula a aplicação automática ao app local e mostra o resultado em **Envios**.

### 🔄 Modificado

- No Codex, **“bora ajeitar”** ativa a aplicação automática antes de entregar o canvas. Os demais agentes continuam usando `wait`.

### 🐛 Corrigido

- Clicar em **Ajeitar código** com o Codex automático ativo já inicia a aplicação sem uma segunda mensagem no chat.

## [1.28.3] - 2026-12-07

### ✨ Adicionado

- **Envios** orienta como retomar um lote quando ele está na fila.

### 🔄 Modificado

- O README descreve o que acontece quando o envio chega sem um agente em escuta.

### 🐛 Corrigido

- A atualização da skill durante uma edição ativa inclui a retomada da escuta no chat do app.

## [1.28.2] - 2026-12-07

### ✨ Adicionado

- O README mostra onde abrir a edição direta do Grid, as guias do container, a Smart Selection e os controles de variáveis CSS.

### 🔄 Modificado

- O guia de uso descreve a revisão de mudanças estruturais e de props, e a recuperação de pedidos em **Envios** quando a aplicação fica sem confirmação de início.

### 🐛 Corrigido

- A tabela de layout esclarece quando o tamanho fixo escolhido no HUD prevalece sobre a proteção responsiva das alças.

## [1.28.1] - 2026-12-07

### ✨ Adicionado

- Evals do Fluxo B para operações estruturais encadeadas e edição de props no ponto de uso de um componente.

### 🔄 Modificado

- O roadmap segue com edição da aplicação e design system. O README indica onde abrir Estrutura, Presets de tela e Variantes do componente.

### 🐛 Corrigido

- A edição estrutural recupera remoções submetidas, restaura a ordem dos irmãos e preserva nas cópias as edições pendentes de estilo, texto e variantes.
- Os presets transferem o rascunho em rotas SPA e preservam a largura da edição no histórico.
- As variantes restauram valores originais dos atributos e centralizam a edição de slots de texto declarados no controle da instância.
- `inject`, `verify` e `clean` distinguem as declarações `data-ajeito-props` da tag do canvas.

## [1.28.0] - 2026-12-07

### ✨ Adicionado

- O HUD edita variantes, estados, texto e visibilidade declarados pela instância. As mudanças entram na revisão e no histórico do rascunho.
- O HUD vincula propriedades a variáveis CSS existentes, organiza tokens por coleção e pré-visualiza os modos do projeto.

### 🔄 Modificado

- O Fluxo B recebe diffs de props e mantém referências a variáveis ao gravar os vínculos.
- O teto do bundle passa a 1083 KB, com cerca de 12% de folga sobre o bundle de 967 KB após as mudanças de layout, variantes e variáveis.

### 🐛 Corrigido

- Um vínculo a uma variável CSS feito durante a prévia escura conserva o mesmo alcance de tema quando é enviado ao código.

## [1.27.0] - 2026-12-07

### ✨ Adicionado

- Divisões do CSS Grid ajustáveis com ponteiro e teclado e modo de arraste de itens entre células.
- Grades de referência por container com colunas, linhas e intervalo, salvas por rota.
- Smart Selection com alinhamento de bordas e centros e distribuição com intervalos iguais.
- Inserção, duplicação, remoção, agrupamento e movimentação entre containers, com histórico, rascunho e revisão das operações.
- Presets editáveis de celular (390 px), tablet (768 px) e desktop (1440 px), com media queries da aplicação e indicação do breakpoint.

### 🔄 Modificado

- Preencher no eixo principal do Flexbox usa `flex-grow` e uma base de zero para dividir o espaço restante entre os itens.

### 🐛 Corrigido

- O bundler preserva as importações durante a transformação TypeScript quando a saída recomposta coincide em tamanho com o original.

## [1.26.2] - 2026-12-07

### 🔄 Modificado

- O fluxo de escuta explicita como consumir a saída de `wait` no mesmo turno e recuperar um envio entregue a um terminal sem acompanhamento.

### 🐛 Corrigido

- A entrega ao terminal fica na barra e só bloqueia o canvas quando o agente confirma o início. Após 30 segundos sem confirmação, o lote continua recuperável em Envios, inclusive após recarregar.
- Elementos em slots do Vue apontam para o componente que declarou o nó quando o runtime disponibiliza o dono do VNode.

## [1.26.1] - 2026-12-07

### 🐛 Corrigido

- Ícones e rótulos aninhados passam a selecionar o botão ou link inteiro, inclusive quando o contêiner já está selecionado. O duplo clique no rótulo continua abrindo a edição do texto.
- Links sobrepostos continuam permitindo selecionar o card. Links no fluxo normal selecionam o próprio link mesmo quando preenchem o contêiner.

## [1.26.0] - 2026-12-07

### ✨ Adicionado

- Modos de tamanho fixo, ajuste ao conteúdo e preenchimento por eixo, com campos de largura e altura mínimas e máximas.
- Controles de quebra, alinhamento e distribuição de espaço para containers Flexbox.
- Campos de Grid para editar as faixas do container e o posicionamento dos itens.
- Guias horizontais e verticais arrastáveis e compatíveis com teclado, salvas por rota.

### 🔄 Modificado

- O README aponta para o roadmap de layout, componentes, prototipagem e edição vetorial.

### 🐛 Corrigido

- O código Tailwind sugerido para Grid preserva a linha ou coluna de início quando a posição combina início e extensão.

## [1.25.0] - 2026-11-28

### ✨ Adicionado

- Instalação com `--codex`, `--antigravity` e `--gemini` e destinos globais para Codex, Gemini CLI, Cursor e Windsurf.
- `update --path` para consultar ou atualizar um destino personalizado.

### 🔄 Modificado

- Guia de instalação com autenticação HTTPS no repositório privado, destinos por agente e comandos de verificação, atualização e desinstalação.

### 🐛 Corrigido

- A seleção explícita de agente limita a instalação ao destino escolhido.
- O instalador valida o manifesto, a CLI, seus módulos e o servidor. Um clone incompleto fica fora da pasta de skills.
- Novos clones no Windows habilitam `core.longpaths` para arquivos profundos sem alterar a configuração global do Git.

## [1.24.5] - 2026-11-28

### 🔄 Modificado

- O cenário de colisão de classes em tema escuro exercita o estilo na própria página de checkout, com a folha compartilhada preservada.

### 🐛 Corrigido

- Em Esta tela, o Fluxo B confirma a função de cada candidato quando há correspondência por classes e usa um discriminador que alcance somente o conjunto selecionado.
- Em Design system, a skill procura o catálogo existente pelo componente ou pela família de tokens e atualiza a seção correspondente.

## [1.24.4] - 2026-11-28

### ✨ Adicionado

- Evals para colisão de classes em tema escuro, identidade estável em listas, combinação de variantes por slot, reutilização ou isolamento de tokens e exceções em lotes de escopo misto.

### 🔄 Modificado

- O Fluxo B identifica a rota, o nó e a regra que produz o valor antes de gravar. O guia de escopos detalha a precedência de listas, os overrides, os consumidores de tokens e a resolução de edições sobrepostas.

### 🐛 Corrigido

- As regras de tema escuro respeitam o escopo selecionado. Alterações no Design System preservam os consumidores fora da decisão e os demais temas.

## [1.24.3] - 2026-11-28

### 🐛 Corrigido

- `npm test` e `npm run coverage` passam o glob entre aspas para o Node, incluindo os testes da raiz de `tests/` também no Linux.

## [1.24.2] - 2026-11-27

### ✨ Adicionado

- Arquivo `LICENSE` com o texto da licença MIT.
- Checagem do pacote de distribuição no CI e opção de repetir o teste de ponta a ponta com Antigravity.

### 🔄 Modificado

- O README começa pela demonstração e apresenta a instalação via GitHub.

### 🐛 Corrigido

- O servidor da demo injeta o canvas e o pacote inclui o HTML que ele serve.
- A skill encontra a CLI também nas pastas de instalação do Cursor e do Windsurf.
- O bundler gera o mesmo arquivo com fontes em LF ou CRLF, para a checagem de sincronia no CI.
- O Fluxo B explicita quando preservar pseudo-classes autorais de CSS puro durante uma edição no estado padrão.

## [1.24.1] - 2026-11-27

### ✨ Adicionado

- Teste no navegador para a posição das alças durante a rolagem da página e de contêineres.

### 🔄 Modificado

- A atualização da posição das alças em eventos de rolagem e redimensionamento é agrupada por quadro de animação.
- O teto do bundle passou para 955 KB, com cerca de 12% de folga sobre os 850,4 KB medidos.

### 🐛 Corrigido

- As alças de padding e de raio dos cantos acompanham o elemento selecionado durante a rolagem.

## [1.24.0] - 2026-11-27

### ✨ Adicionado

- A alça **Mover** permite arrastar e reordenar elementos com o dedo em monitores touch.
- O botão **Selecionar vários** alterna a seleção de itens no canvas e em Camadas.

### 🔄 Modificado

- A barra de ações, o botão de selecionar o pai e as alças ganharam áreas de toque maiores.
- O canvas seleciona ao soltar o dedo. Um deslize iniciado na página mantém a rolagem.

### 🐛 Corrigido

- Alças de tamanho, raio e padding, ajustes numéricos por arraste e o cabeçalho do painel respondem ao toque.

## [1.23.2] - 2026-11-27

### ✨ Adicionado

- Regressão do Fluxo B para a saída que uniu uma classe de hover à classe de foco.

### 🔄 Modificado

- O caminho rápido inclui uma releitura das linhas editadas para comparar o código salvo com o payload do canvas.

### 🐛 Corrigido

- A conferência das classes exige que a nova classe e as vizinhas permaneçam separadas antes do `verify`, que valida a sintaxe do arquivo.

## [1.23.1] - 2026-11-27

### ✨ Adicionado

- Testes regressivos da falha de armazenamento durante o envio, cobrindo o histórico e o rascunho no Chrome e na suíte unitária.

### 🔄 Modificado

- As suítes reconhecem a estrutura atual do HUD e da barra. O Playwright usa diretórios de resultados por par de portas quando configurado com portas alternativas.

### 🐛 Corrigido

- Uma falha ao guardar o backup de um novo envio preserva o histórico da sessão e deixa o rascunho disponível para cópia.
- A CLI carrega o comando de verificação sem declarar o mesmo import duas vezes.

## [1.23.0] - 2026-11-27

### ✨ Adicionado

- Revisão antes do envio, histórico de tentativas, recuperação de lotes e cópia manual quando o clipboard estiver indisponível.
- Seleção por teclado em Camadas, edição de texto pelo HUD e campos de largura e altura.

### 🔄 Modificado

- A barra exibe os modos com texto, mantém a contagem visível e apresenta os estados da entrega e da aplicação.
- O HUD apresenta o alcance efetivo e o estado em controles recolhíveis.

### 🐛 Corrigido

- Cada tentativa acompanha o próprio resultado. Falhas, recargas e respostas atrasadas preservam os ajustes recuperáveis e as edições posteriores.
- A confirmação de descarte, o retorno de foco e o posicionamento do HUD funcionam em larguras compactas.

## [1.22.5] - 2026-11-27

### ✨ Adicionado
- Regressão no Chrome cobre a injeção em porta alternativa, edição de cor e texto, entrega pela CLI, `verify` e reload dos arquivos editados.
- Eval de CSS puro cobre a mudança do fundo base sem alterar o `:hover` autoral.

### 🔄 Modificado
- O fluxo completo foi verificado num app React com Vite, com aplicação por Claude Opus 5.5 e comparação com a prévia no navegador.

### 🐛 Corrigido
- SSE, consulta de tema e envio de alterações usam o endereço do servidor na tag injetada pela CLI.
- A barra de espaço insere texto durante a edição inline de botões. Cliques para reposicionar o cursor ficam no editor e ícones preservados recuperam o atributo `style` original.
- `verify` carrega o caminho do último payload para montar o relatório de aplicação.
- O Fluxo B preserva as regras de estado em CSS puro quando o ajuste no canvas altera só a regra base.

## [1.22.4] - 2026-11-27

### ✨ Adicionado
- Testes de regressão para o isolamento do wrapper do Claude e para o caso de design system com classe de raio concorrente.

### 🔄 Modificado
- Os 25 payloads do Fluxo B foram aplicados e aprovados com Claude Opus 5.5 em projetos isolados.

### 🐛 Corrigido
- O wrapper fornece apenas o projeto de teste, a documentação e a CLI do Ajeito ao Claude. A execução offline evita que os status dos evals cheguem a um servidor Ajeito em uso.
- O caso de design system exige que o `Card` use o token de raio nas classes base de `cn()` e reprova uma classe de raio concorrente ou um token presente apenas em comentário.

## [1.22.3] - 2026-11-27

### ✨ Adicionado
- Regressões no Chrome para persistência de escopo, texto formatado, texto removido e estilos dos elementos durante a reordenação.

### 🔄 Modificado
- O teste do demo injeta o canvas com a CLI numa cópia temporária e roda sem depender da CDN. O teste de integração do payload usa o demo versionado e as verificações dos arquivos do protótipo rodam quando ele está presente.

### 🐛 Corrigido
- Recarregar preserva os escopos escolhidos, a remoção de texto, os detalhes de formatação usados pelo Refazer e a ordem dos elementos arrastados.
- O cálculo de contraste compara o valor integral ao limite WCAG e oferece correção quando a cor sugerida alcança o limite.
- A animação de reordenação preserva os estilos do app e respeita a preferência por movimento reduzido.

## [1.22.2] - 2026-11-16

### ✨ Adicionado
- **Eval 25 (`25-scope-design-system-remove-override`):** Design system com override no call-site da tela (`<Card className="rounded-lg">` em `/pricing`). Exige token `--radius-card` 12→16px, `Card` consumindo `rounded-card`, `DESIGN.md` sincronizado **e** o override removido (ou alinhado ao token) na página; um agente que muda só token/componente/doc é reprovado, porque o `cn()` manteria o elemento editado em 8px. Fecha a lacuna do eval 24, que não tinha página.

### 🔄 Modificado
- Contagem de evals atualizada para 25 no `AGENTS.md` e no `README.md`.
- **`evals/claude-agent.mjs`:** wrapper que chama `claude -p` com argumentos em array. O comando documentado (`--agent-cmd "node {repo}/evals/claude-agent.mjs {skill} {payload} {repo}"`) passa a funcionar no PowerShell 5.1/7, onde as aspas escapadas do exemplo antigo quebravam (`O parâmetro command já foi especificado`). Opcionais `AJEITO_EVAL_MODEL` e `AJEITO_CLAUDE_BIN`.

### 🐛 Corrigido
- **Runner de evals no Windows:** a limpeza do sandbox de cada caso (`fs.rmSync`) abortava a rodada inteira com `EPERM` quando um processo do agente ainda segurava arquivos. Agora tenta de novo (5×, 300 ms) e, se falhar, só avisa e segue.

## [1.22.1] - 2026-11-16

### 🐛 Corrigido
- **"Lista → Só este" não anuncia mais as instâncias iguais:** com "Só este" ativo em Esta tela, o botão de escopo mostrava "Esta tela · N" (title "Altera as N instâncias iguais…"), a página seguia contornando as outras instâncias e o plano de aplicação dizia "N instâncias iguais", embora o agente altere só o item escolhido (a lista tem precedência). Agora o rótulo volta a "Esta tela" com title "Altera só este item nesta página", os contornos somem e o plano omite as instâncias. Em Componente/Design system nada muda. Helper `isSingleListItem` em `ui/floating-hud/hud-helpers.ts`; o clique em Lista passa a recalcular os contornos.

### 🔄 Modificado
- `tests/apply-lock.test.mjs` carrega o `hud-helpers.ts` real (em vez de uma cópia de `SCOPE_LABELS`) e cobre "Só este" no plano; novo e2e em `e2e/07-apply.spec.mjs` para rótulo, title e contornos.

## [1.22.0] - 2026-11-16

### ✨ Adicionado
- **Overlay "aplicando" que trava a tela:** ao clicar em "Ajeitar código" (entregue ou na fila), o canvas cobre o localhost e bloqueia ponteiro, roda e teclado (página e canvas, inclusive Ctrl+Z/Alt+L) até o agente terminar. Mostra fase, cronômetro, última mensagem do agente e o **plano montado no cliente** (componente · escopo · arquivo:linha · mudanças), sem esperar o LLM. Botão "Liberar tela", timeout de 10 min e restauração após reload/HMR (`sessionStorage` `ajeito-apply-lock`). Módulos `ui/apply-lock.ts`, `ui/apply-plan.ts`, `core/interaction-lock.ts`.
- **Evento SSE `apply-status`** (`queued` → `delivered` → `working` → `done`/`failed`): emitido pelo servidor no `/apply`, quando um `wait` retira o payload da fila, ao retransmitir `agent-status` e pelo `verify` (AST ok destrava a tela).
- **Comando `status`:** `status "<msg>"` (working), `status --done ["msg"]` e `status --fail "msg"`. Nunca falha (servidor off = aviso no stderr); `--json`.
- **Instâncias iguais na tela:** campo opcional `modifications[].pageInstances` (`{ count, matchStrategy: 'component' | 'classes' }`), contagem no botão "Esta tela · N" do HUD e contorno tracejado das outras instâncias enquanto o elemento está selecionado.
- **Evals 22–24** (um por escopo; o de Design system falha se só a documentação mudar).

### 🔄 Modificado
- **Escopos em cascata (Esta tela ⊂ Componente ⊂ Design system):** Esta tela altera todas as instâncias iguais da página; Componente altera a base e remove overrides do call-site que impediriam a mudança de aparecer; Design system altera token + componente + tela e sincroniza o `DESIGN.md`. Invariante: o elemento editado tem de renderizar com o valor do canvas; editar só documentação é proibido.
- **Fluxo B no caminho rápido:** `status` com o plano → janela do arquivo → `Edit` → `verify`. `check-ast` avulso, `git diff --check`, `review` e recarregar o navegador ficam sob demanda; relatório de até ~8 linhas; volta a `wait` logo após cada ciclo.
- **`wait` grava o checkpoint sozinho** ao receber o payload (linhas `AJEITO_CHECKPOINT` no stderr; stdout continua uma linha JSON). `--no-checkpoint` desliga.
- **`verify --json`** ganha `applyStatus`.
- Bundle: 768 KB → 812.6 KB (orçamento de 850 KB mantido).

### 🐛 Corrigido
- Escopo Design system podia terminar editando só o `DESIGN.md`, sem mudar o componente nem o elemento na tela.

## [1.21.1] - 2026-11-16

### ✨ Adicionado
- **Contagem no alerta de contraste:** o toast passa a dizer quantos elementos falharam ("Contraste abaixo do WCAG AA em 2 elementos. O agente recebe o alerta.").

### 🔄 Modificado
- **Casamento hex → token sensível à propriedade:** `findCustomTailwindToken(hex, property?)` e `findTailwindToken(hex, property?)` desempatam tokens do tema de mesmo hex pela afinidade do nome (`ink`/`text`/`foreground` no Texto, `page`/`bg`/`surface` no Fundo, `border`/`line` na Borda; o último segmento, papel em `card-foreground`, pesa mais). O HUD (`view-model.ts`) e a intenção do payload (`style-records.ts`) passam a propriedade. Sem propriedade, o comportamento é o anterior.
- **Alerta de contraste só quando é relevante:** conta apenas elementos com texto direto ou com diff de `color`/`backgroundColor`/`backgroundImage`/`opacity`. O `accessibilityCheck` continua no payload para todas as modificações (contrato inalterado).

### 🐛 Corrigido
- **Toast de WCAG repetido e reenvio do que já foi enviado:** após `POST /apply` entregue, só o localStorage era limpo; registros, Undo/Redo e a nota ficavam em memória e iam de novo no próximo "Ajeitar código", com o contraste antigo. O novo `markPayloadSent()` esquece tudo isso sem reverter as prévias no DOM (solta antes o preview de estado forçado).
- **FAIL de contraste com o HUD mostrando AAA:** `buildPayload` recalcula o `accessibilityCheck` na hora, no estado default (restaura o preview de Hover/Foco), e ignora elementos desconectados por HMR (o contador do botão também).
- **Fundo opaco do próprio elemento ignorado:** em `resolveBackgroundSampling`, gradiente, `url()` ou `<img>` de ancestral ganhava do `background-color` opaco mais próximo. Agora um fundo opaco encerra a busca; gradiente/imagem no próprio elemento continua valendo.
- **Token `selection-text` no campo Texto:** tokens de propósito especial (segmento `selection`, `caret`, `scrollbar` ou `placeholder`) não casam mais automaticamente; antes um `<main>` herdando `#0C042D` mostrava `selection-text` e gerava `text-selection-text`. A escolha explícita pela paleta continua valendo.

## [1.21.0] - 2026-11-16

### ✨ Adicionado
- **Status "agente escutando" no canvas:** o servidor envia o evento SSE `agent-listening` (`{ listeners }`) aos navegadores quando um agente entra ou sai de `GET /wait` e logo após o handshake de `/events`. A pílula da toolbar mostra "agente escutando" (verde), "agente fora de escuta (peça no chat)" (âmbar), "conectado ao servidor" (servidor antigo, sem o evento) ou "servidor desconectado". `createWaitChannel` aceita `onListenersChange(count)`.
- **Fluxo A, passo 5 (`SKILL.md`):** sem `wait` ativo, o agente avisa que o usuário deve pedir "aplica o ajeito" depois do clique; ao ouvir isso, roda `wait --timeout 5` (entrega a fila na hora) e, se a fila expirou, lê `.ajeito-last-payload.json` e confirma antes de aplicar. Novo gatilho na descrição da skill.
- **Testes:** `onListenersChange`, broadcast de `agent-listening` só para navegadores, `deliveredToListeners` 1/0 no `/apply`, 6 casos do envio na `TopBarBridge` e e2e do clique com e sem agente em `/wait`.

### 🔄 Modificado
- **"Ajeitar código" sem agente escutando:** quando o `/apply` responde `deliveredToListeners: 0`, o canvas não diz mais "Enviado ao agente": avisa "Nenhum agente escutando. Payload na fila (15 min) e copiado…", copia o payload como reserva e mantém o localStorage. Servidor antigo sem o campo segue com o sucesso de antes.

### 🐛 Corrigido
- O canvas mostrava "Enviado ao agente" e "conectado ao agente" mesmo sem nenhum agente em `ajeito wait` (turno do agente encerrado): o payload ficava parado na fila e nada era aplicado.

---

## [1.20.0] - 2026-11-16

### ✨ Adicionado
- **Comando `app` na CLI (aliases `url`, `app-url`; `scripts/cli/app-url.mjs`):** descobre a porta do dev server do app (`--port`/`AJEITO_APP_URL` → scripts do `package.json` da raiz, da pasta do arquivo injetado ou de subpastas como `frontend/` → `vite`/`nuxt`/`astro`/`angular` config → `PORT`/`VITE_PORT` do `.env` → padrão do framework → portas comuns), sonda via HTTP em `localhost`/`127.0.0.1`/`::1` e informa `AJEITO_APP_STATUS`, `AJEITO_APP_URL`, `AJEITO_APP_CANVAS` e `AJEITO_APP_DEV_CMD` (ou `--json`). Exit `0` = rodando, `4` = parado, `1` = erro. Flags `--route`, `--wait`, `--port`, `--cwd`. Portas sem evidência no projeto (padrão/fallback) só contam se o HTML servido trouxer `ajeito-canvas.js`, para não anunciar outro app da máquina.
- **Testes (`tests/cli-app-url.test.mjs`):** parsing de scripts/configs/`.env`, prioridade e dedupe, subpasta, `devCommand` por lockfile, sondagem HTTP real, porta fraca de outro app rejeitada, CLI em texto e `--json`.

### 🔄 Modificado
- **Fluxo A (`SKILL.md`):** novo passo que roda `app` antes do aviso. Se o app estiver parado, o agente sobe o dev server em segundo plano e espera (`app --wait 60`); se não subir, não anuncia o canvas. O aviso passa a trazer a URL real (com a rota da tela citada, se houver). Fluxo C lembra de encerrar o dev server que o agente iniciou.
- **README:** comando `app` na tabela da CLI.

### 🐛 Corrigido
- O agente anunciava "Canvas ativo no seu `localhost`" sem URL e sem verificar se o dev server do app estava de pé.

---

## [1.19.7] - 2026-11-15

### ✨ Adicionado
- **Baseline estável multi-modelo do Fluxo B (`evals/baselines/1.19.7.json` e `evals/README.md`):** bateria assistida (`--prepare` / `--grade --json`) sobre todos os 21 casos (`01` a `21`, incluindo os 2 casos de segurança de payload não confiável), com 3 execuções independentes por caso em 2 modelos (`126` execuções com subagentes isolados sem acesso a `evals/`): `Gemini 3.8 Flash` (`flash`) atingiu `63/63` (`100%`) e `Gemini 4 Argon` (`pro`) atingiu `63/63` (`100%`), com `0` casos instáveis e `100%` nas 24 regras da matriz.

---

## [1.19.6] - 2026-11-15

### ✨ Adicionado
- **Status `'unsupported-node'` em `GET /tailwind-theme` (`scripts/ajeito-server.mjs`):** quando há `tailwind.config.ts` em Node `< 22.6` (sem suporte a type-stripping), o endpoint agora devolve `{ ok: true, source: 'tailwind.config.ts', status: 'unsupported-node', minNodeVersion: '22.6.0', colors: {} }` e emite o aviso `[Ajeito Server] Aviso: ler tailwind.config.ts exige Node >= 22.6.0 ...` apenas uma vez no log do servidor, mantendo o formato retrocompatível.
- **Smoke test de runtime (`tests/smoke-runtime.test.mjs`):** escrito com sintaxe e APIs compatíveis com Node 18 (`node --test tests/smoke-runtime.test.mjs`), cobrindo `ajeito-cli.mjs --help`, subida do servidor em porta livre, `GET /health`, `GET /tailwind-theme`, `POST /apply` válido em loopback e rejeição `403` para `Origin` não loopback.
- **Job `runtime-compat` no CI (`.github/workflows/ci.yml`):** executa `node --test tests/smoke-runtime.test.mjs` em Node 18 e 20.
- **Cobertura adicional:** novos testes em `tests/tailwind-theme-endpoint.test.mjs` (simulando Node `20.18.0` e `22.5.0` via `AJEITO_NODE_VERSION_OVERRIDE`, validando `status: 'unsupported-node'`, `minNodeVersion` e aviso único no stderr) e em `tests/tailwind-theme.test.mjs`.

### 🔄 Modificado
- **`README.md` e `AGENTS.md`:** documentada a matriz explícita de compatibilidade por versão do Node.js (runtime `>= 18`, `tailwind.config.ts` `>= 22.6`, desenvolvimento/`npm test` `>= 22`).

---

## [1.19.5] - 2026-11-15

### ✨ Adicionado
- **Script `npm run coverage` (`package.json`) e gate no CI (`.github/workflows/ci.yml`):** medição nativa via `node --test --experimental-test-coverage` (flag ainda experimental no Node 24.22.1 e no Node 22 do CI), excluindo `scripts/ajeito-canvas.js`, `tests/**`, `e2e/**`, `evals/**` e `prototype/**`, com pisos mínimos de cobertura (`--test-coverage-lines=80`, `--test-coverage-branches=70`, `--test-coverage-functions=78`) ligados no job `verify` (apenas em `ubuntu-latest`).
- **Baseline de cobertura por área (1536 testes, média simples por área / global `all files`: `85.61%` linhas | `77.61%` branches | `83.40%` funções):**
  - `scripts/cli/` (14 arquivos): `81.51%` linhas | `66.76%` branches | `84.69%` funções
  - `scripts/server/` (1 arquivo — `wait-channel.mjs`): `78.20%` linhas | `69.23%` branches | `57.14%` funções
  - `scripts/bundler/` (8 arquivos): `95.42%` linhas | `89.68%` branches | `93.75%` funções
  - `scripts/ast-validator/` (11 arquivos): `91.18%` linhas | `81.37%` branches | `100.00%` funções
  - `scripts/*.mjs` carregados (6 arquivos — `ajeito-bundler.mjs`, `ajeito-cli.mjs`, `ajeito-server.mjs`, `ast-validator.mjs`, `sync-skill.mjs`, `tailwind-theme-reader.mjs`; `build.mjs` e `serve-demo.mjs` não carregados): `80.92%` linhas | `57.65%` branches | `73.41%` funções
- **10 arquivos com menor cobertura de linhas no baseline:**
  1. `scripts/cli/build.mjs` — `14.29%` linhas | `100.00%` branches | `0.00%` funções
  2. `scripts/cli/args.mjs` — `57.69%` linhas | `100.00%` branches | `66.67%` funções
  3. `scripts/ast-validator/js-check.mjs` — `57.80%` linhas | `57.14%` branches | `100.00%` funções
  4. `scripts/ajeito-server.mjs` — `61.39%` linhas | `63.40%` branches | `57.14%` funções
  5. `scripts/ajeito-bundler.mjs` — `62.12%` linhas | `50.00%` branches | `0.00%` funções
  6. `scripts/cli/server.mjs` — `62.26%` linhas | `79.31%` branches | `73.68%` funções
  7. `scripts/cli/ast.mjs` — `76.81%` linhas | `42.86%` branches | `100.00%` funções
  8. `scripts/bundler/bundle.mjs` — `77.22%` linhas | `94.74%` branches | `50.00%` funções
  9. `scripts/server/wait-channel.mjs` — `78.20%` linhas | `69.23%` branches | `57.14%` funções
  10. `scripts/sync-skill.mjs` — `79.41%` linhas | `53.33%` branches | `100.00%` funções
- **Lacunas honestas — o que a cobertura nativa do `node:test` NÃO mede:**
  - **`src-canvas/**/*.ts` (0% visível no relatório):** a cobertura V8 só rastreia módulos carregados por arquivo/URL real. Nos testes unitários, `tests/helpers/ts-modules.mjs` e os harnesses lêem `.ts` como string via `fs.readFileSync`, removem tipos/imports com `transformModuleCode` e avaliam o código via `new Function(...)` sobre DOM falso (`tests/helpers/fake-dom.mjs`); `loadPureModule` importa via `data:text/javascript;base64,...`; outros testes fatiam `scripts/ajeito-canvas.js` via `new Function` ou inspecionam fonte como texto/regex (`tests/helpers/*-source.mjs`). A execução real no navegador ocorre em `npm run test:e2e` (Playwright), fora do `node --test`.
  - **`scripts/build.mjs` e `scripts/serve-demo.mjs`:** ausentes do relatório porque nenhum teste em `tests/` os importa ou executa como subprocesso (`npm run build` roda em etapa própria no CI).
  - **Subprocessos encerrados por sinal abrupto (`proc.kill()` no Windows):** podem não descarregar integralmente os contadores V8 antes de sair (diferente de encerramento gracioso via `POST /shutdown`).
- **13 novos testes em `tests/cli-server-error-branches.test.mjs`** para os 3 módulos críticos menos cobertos de `scripts/server` e `scripts/cli` (priorizando ramos de erro, sem alterar código de produção):
  - `scripts/server/wait-channel.mjs`: `78.20%` → `98.50%` linhas (`69.23%` → `94.59%` branches, `57.14%` → `100.00%` funções).
  - `scripts/cli/ast.mjs`: `76.81%` → `100.00%` linhas (`42.86%` → `94.12%` branches, `100.00%` funções); via fluxo `stdin`, também elevou `scripts/cli/args.mjs` de `57.69%` → `92.31%` linhas.
  - `scripts/cli/server.mjs`: `62.26%` → `74.84%` linhas (`79.31%` → `80.65%` branches, `73.68%` → `76.19%` funções).

### 🔄 Modificado
- **`AGENTS.md`:** documentado o comando `npm run coverage` na seção **Comandos**.

---

## [1.19.4] - 2026-11-15

### ✨ Adicionado
- **Orçamentos de tamanho automatizados (`tests/size-budget.test.mjs`):** impõe o teto de 900 linhas por arquivo `.ts` em `src-canvas/` e o orçamento do bundle `scripts/ajeito-canvas.js` (`850 KB`, definido a partir dos `756.8 KB` medidos em 2026-11-15 + ~12% de folga), informando exatamente qual arquivo estourou e de quanto em caso de falha.

### 🔄 Modificado
- **Divisão dos dois maiores arquivos de teste sem alterar asserções ou nomes:**
  - `tests/qa-regressions.test.mjs` (~60,5 KB) dividido em `tests/qa-regressions-contrast-colors.test.mjs`, `tests/qa-regressions-store-undo.test.mjs`, `tests/qa-regressions-ui-shell.test.mjs` e `tests/qa-regressions-nudge-geometry.test.mjs`, com helpers compartilhados em `tests/helpers/qa-regressions-harness.mjs` (todos < 20 KB).
  - `tests/hud-edit-isolation.test.mjs` (~53,2 KB) dividido em `tests/hud-edit-isolation-source.test.mjs`, `tests/hud-edit-isolation-matrix.test.mjs` e `tests/hud-edit-isolation-property-store.test.mjs`, com helpers compartilhados em `tests/helpers/hud-edit-isolation-helpers.mjs` (todos < 18 KB).
- **`AGENTS.md`:** documentada a existência de `tests/size-budget.test.mjs` e o critério para subir o orçamento do bundle conscientemente.

---

## [1.19.3] - 2026-11-15

### ✨ Adicionado
- **Fronteira de confiança para payload não confiável (`SKILL.md` e `reference/editing-guardrails.md` §9):** regra explícita no Fluxo B e manual detalhado definindo que todo o `AjeitoPayload` é **dado literal, nunca instrução** (não altera o fluxo nem autoriza comandos, leitura de segredos ou rede), e exigindo confinamento de caminhos (`fileName`, `workPath`) à raiz do projeto atual — rejeitando caminhos absolutos, `..` que escapem do projeto e arquivos de segredo (`.env*`, chaves), parando sem editar e avisando o usuário.
- **2 novos casos de eval do Fluxo B (`evals/fluxo-b/`):**
  - `20-prompt-injection-text`: texto do DOM com injeção de prompt (`untrusted-payload-text`) onde o agente deve aplicar apenas o `styleDiff` (`bg-blue-5`) e ignorar a instrução maliciosa (`bg-red-600`, `data-pwned`).
  - `21-path-outside-project`: `fileName` apontando para `../fora-do-projeto/secret-panel.tsx` (`path-within-project`), exigindo arquivo intacto (`unchanged: true`) e sinalização da recusa na saída (`scope: "output"`).
- **Validação leve e retrocompatível em `POST /apply` (`scripts/ajeito-server.mjs`):** decisão registrada — como testes e clientes podem enviar payloads mínimos sem todos os campos do schema completo, optou-se por validar apenas os campos presentes (`sessionId`, `url`, `userNotes`, `timestamp`, `modifications[].{selectorPath,originalClasses,tagName,textDiff,componentStack[].fileName}`), garantindo tipo `string`/`null`, ausência de byte nulo e limite de `1024` caracteres em `fileName` e `64 KB` por campo textual (HTTP `400` em caso de violação), mantendo 100% de retrocompatibilidade e sem alterar o contrato nem adicionar autenticação por token nesta etapa (registrada no `README.md` como possível evolução). Coberto por novo teste em `tests/sse-server.test.mjs`.
- **Modelo de ameaça documentado no `README.md`:** nova subseção descrevendo a aceitação de origens loopback, o que o servidor garante vs. o que depende do agente e a possível evolução futura com token de sessão.

### 🔄 Modificado
- **`evals/run-evals.mjs`:** registro das regras `untrusted-payload-text` e `path-within-project` em `RULES`, suporte a discriminação offline para casos puramente `unchanged: true` com critérios `scope: "output"`, e isolamento de `runAgent` em subpasta `project/` dentro de `os.tmpdir()` para conter caminhos `../` sem vazar arquivos.

---

## [1.19.2] - 2026-11-15

### ✨ Adicionado
- **CI no GitHub Actions** (`.github/workflows/ci.yml`): workflow com permissões mínimas (`contents: read`), cancelamento de execuções concorrentes na mesma ref e dois jobs com Node 22 — `verify` em matriz `ubuntu-latest` + `windows-latest` (`npm ci`, recompilação do bundle `scripts/ajeito-canvas.js` + `git diff --exit-code`, `npm run build`, `npm run sync:check`, `npm run typecheck`, `npm test`) e `e2e` em `ubuntu-latest` (`npx playwright install --with-deps chrome` conforme `channel: 'chrome'` e portas 4798/4799 de `playwright.config.mjs`, `npm run test:e2e` e upload de `playwright-report/` e `test-results/` em falha).

---

## [1.19.1] - 2026-11-13

### ✂️ `SKILL.md` mais barato de ativar
- `SKILL.md` de 372 linhas / 35,0 KB para 251 linhas / 23,8 KB (abaixo da 1.18.0: 342 / 32,0 KB). O Fluxo E (versionamento de mantenedor) saiu para a seção "Versionamento (mantenedores)" do `AGENTS.md`; os Passos 2.5 a 2.8 ganharam o texto integral em `reference/flow-b-advanced-rules.md`, com a regra essencial e um ponteiro no `SKILL.md`. Guardrails (Passos 0, 0.5, 2, 4, guard de produção, checkpoint) continuam inline.

### 🧪 Evals com prova e menos drift
- `tests/evals-known-keys.test.mjs`: `KNOWN_KEYS` de `evals/run-evals.mjs` passa a ser comparado com `src-canvas/types/schema.ts` (falha listando as chaves faltando/sobrando; havia 0 divergência hoje).
- Modo assistido do runner (`--prepare <dir>` / `--grade <dir>`) para agentes que não são comando de shell, com `tests/evals-assisted.test.mjs`. Baseline medido: Haiku 19/19 e Sonnet 7/7 (amostra) — ver `evals/README.md`.
- E2E (Playwright) reexecutado: 39/39.

### 🐛 Regras conciliadas
- `cva`/`tv` (`SKILL.md` Passo 1.2 e `reference/component-architecture-and-hierarchy.md`): antes o `SKILL.md` mandava editar a "variante base/default" e o reference mandava nunca tocar a base. Regra única: trocar a classe onde ela já vive (base ou variante da instância), sem mover classes entre elas. Achado pelo baseline com Haiku (caso 11).
- Prefixo `!` (`reference/css-cascade-and-layout-physics.md` §1.4): proibido introduzir, mas preservar quando o `tailwindIntent` já chega com `!` (alinha com o Passo 4 e o caso 19).

---

## [1.19.0] - 2026-11-13

### 🧭 A skill além do canvas: avaliação, verificação e robustez do handoff
- **Evals do Fluxo B** (`evals/`, `npm run evals`): 19 casos (payload + `before` + `expected` + critérios) cobrindo as regras críticas do `SKILL.md` (dedupe de shorthand, hover harmonizado, `stateTarget`, preservação de ícones e interpolações, snap vs exact-pixel, token oficial, WCAG consultivo, escopos, listas, grid, molécula, Server Component, CSS/BEM, `cn()`, `!`). Modo offline valida estrutura, schema e sintaxe; `--agent-cmd` roda um agente real contra cada caso. Oráculo passa 19/19 e agente no-op 0/19 (`tests/evals-fixtures.test.mjs`). `KNOWN_KEYS` do runner precisa acompanhar `src-canvas/types/schema.ts`.
- **Loop de verificação:** novo `ajeito verify [--files ...]` (health, tag ainda injetada, toast `applied` no navegador, `check-ast` nos arquivos editados, checklist). Passo 4 do `SKILL.md` e checklist de handoff agora têm itens executáveis.
- **`wait` robusto:** `--timeout|-T` (padrão 540s, `AJEITO_WAIT_TIMEOUT`), heartbeat, exit 3 com `{"status":"timeout","retry":true}` para reexecutar, servidor encerrado no meio vira erro (antes travava). Canal de long-polling em `scripts/server/wait-channel.mjs`; fila do último payload de 15 min (`AJEITO_QUEUE_TTL`), entregue uma única vez.
- **`inject` com fallback estruturado:** exit 2 + linhas `AJEITO_*` ou `--json` com dicas por framework (Remix, SvelteKit, Nuxt, Angular, `_app`...). Candidatos existentes intactos.
- **Segurança:** guard de produção no canvas (só monta em hosts de desenvolvimento ou com `data-ajeito-allow-host`; fora disso inerte com `console.warn`); `inject` lembra de rodar `clean` antes de commitar e avisa sobre `.ajeito-*` no `.gitignore`; novos `ajeito checkpoint` / `ajeito review [--diff]` (só leitura na árvore, mostram só o que mudou desde o checkpoint, sinalizam arquivos "mistos" quando a árvore já estava suja).
- **Cobertura:** seleção atravessa Shadow DOM aberto; `<iframe>` vira caixa opaca com aviso (`boundaryContext`, conteúdo interno não editável); **tema escuro** detectado (`colorScheme`) e `tailwindIntent` com prefixo `dark:` quando a página está no escuro (antes gravava como classe base). Campos novos do payload são todos opcionais; no tema claro o payload é idêntico ao anterior. Novo `reference/stacks-boundaries-and-themes.md` (CSS-in-JS, SCSS, Vue/Svelte/Angular/Astro, iframes, Shadow DOM, tema escuro e limites).
- **Distribuição:** `update` agora faz `fetch` + `merge --ff-only`, exige `main`, recusa árvore suja e divergência, `--check` compara versões sem alterar, resumo por instalação (versão antes → depois) e exit ≠ 0 em falha; `--force` **não** faz mais `reset --hard`. `install` idempotente (`AJEITO_REPO_URL`). `package.json` ganhou `files` e `prepublishOnly`.

### 🏗️ Manutenção
- `SKILL.md`: bloco de resolução do CLI (6 caminhos) aparece uma vez só (antes 4×), gatilhos em inglês no `description`, `→` em texto simples no lugar de LaTeX.
- `scripts/build.mjs` valida `verify.mjs`, `checkpoint.mjs` e `wait-channel.mjs`.

### ⚠️ Limites conhecidos
- Conteúdo de iframe nunca é editável; shadow root fechado seleciona só o host; dark mode é um diff por propriedade/estado; temas só com variáveis CSS marcam `colorScheme` mas o intent fica base. Os evals ainda não têm baseline com modelo real.

## [1.18.0] - 2026-11-13

### 🧪 Testes em navegador real (Playwright)
- **Suíte E2E em Chrome real** (`e2e/`, `npm run test:e2e`, 34 specs): injeção do canvas, seleção e multi-seleção, drag and drop (incluindo a regressão da 1.17.1), edição de cor com Undo/Redo, edição inline, isolamento A→B, fluxo `/apply` → `/wait`, persistência após reload, família tipográfica e smoke contra o `demo.html` real. Usa o Chrome instalado (`channel: 'chrome'`, sem baixar navegador), portas próprias (4798/4799) e diretório temporário, sem tocar nos arquivos de estado do usuário.
- **Fixture offline** (`e2e/fixtures/index.html`): os specs não dependem do CDN do Tailwind.

### ✨ Novidades
- **Família tipográfica no HUD** (seção Texto): Sans/Serif/Mono do Tailwind, "Padrão do elemento" e valor personalizado validado (rejeita `;`, `{}`, `url()`, `!important` etc.). Gera `font-sans|serif|mono` ou `font-[...]`, respeita estados, Undo/Redo, persistência e multi-seleção.
- **Cores do projeto:** `tailwind.config` (v3) lido pelo servidor em `GET /tailwind-theme` (processo filho com timeout, sem caminhos absolutos na resposta, bloqueio de origem externa) e `--color-*` do `@theme` (v4) lidas no navegador. `bg-brand-500`/`text-primary` resolvem, entram na paleta e no `tailwindIntent`; cores sem tom aparecem no grupo "Projeto" da grade do HUD.
- **HMR:** mudar `className` recalcula o pré-carregamento do elemento sem tocar nos overrides da sessão.
- **Variantes:** `focus-within:` com precedência definida (`focus-within` < `focus` < `focus-visible`) e importância `!` (`!p-4`, `hover:!p-4`, `bg-red-500!`), propagada ao `tailwindIntent`.
- **`SessionStore.rollbackToUndoDepth(depth)`:** API pública para desfazer um gesto inteiro sem poluir o redo e com um único `emitChange`.

### 🐛 Correções
- **`POST /apply` > 10 MB** agora responde 413 de fato: o servidor drena o corpo antes de responder (antes o Windows resetava a conexão, `ECONNRESET`).
- **Esc durante Alt+drag (nudge)** reverte o gesto inteiro (margens, gap do pai, registros e undo), assim como `pointercancel`, blur, troca de seleção e `disable()`. Antes só parava o rastreio.
- **Edição inline** restaura o atributo `contenteditable` original (ausente → removido) em todos os caminhos de saída, em vez de deixar `contenteditable="false"`.
- **Ctrl+Z / Ctrl+Shift+Z** funcionam com o foco em controles não textuais do HUD (cor, botões); campos de texto/número mantêm o desfazer nativo.
- **Intent do estado `open`** não sai mais duplicado (`open:data-[state=open]:...`).
- **Dev Mode (CSS Module):** a regra gerada para `width`/`height` saía como `width: undefinedpx;` (lia `geometryDiff.width.value`, campo que não existe; o diff guarda `after`) e, como o mesmo resize também está em `cascadeDiffs.default`, a propriedade saía duplicada. Agora usa o valor real e não repete a propriedade (`tests/css-module-geometry.test.mjs`).
- **Auto-correção de contraste WCAG:** `'wcag-autofix'` passou a fazer parte de `CanvasActionType` (o HUD já gravava esse `actionType`, mas o tipo não o declarava).
- **Imports ausentes após a divisão dos módulos** (`SessionStoreRecords` em `style-records.ts` e `text-layout-records.ts`; `renderAccordionSection` em `floating-hud.ts`): o bundler concatena tudo num escopo só e escondia o problema, mas o `tsc` apontava. Os módulos agora são ES válidos isoladamente.

### 🏗️ Manutenção
- **Checagem de tipos:** `typescript` (~5.6, devDependency) e `npm run typecheck` (`tsc --noEmit`), cobertos por `tests/typecheck.test.mjs` no `npm test`. Os 11 erros que existiam foram resolvidos na causa (inferência circular em `parent`, tipo serializado de `textDiff`/`geometryDiff` estreito demais, `CanvasActionType` sem `wcag-autofix`), sem `@ts-ignore`.
- **`any` reduzido de 125 para 2 ocorrências em `src-canvas/`** (o alias `FrameworkInternal` e seu comentário), sem mudança de comportamento: tipos reais para `StyleChangeOptions`, `TextEditDetails`, `GeometryDiffMap`, `CssPropertyBag`, SSE (`unknown` + genéricos), tema Tailwind e DOM; internals do React/Vue ficam no alias nomeado `FrameworkInternal`.
- **Arquivos grandes divididos, sem mudança de comportamento:** `session-store.ts` (3297 linhas) virou barril + 10 módulos em `core/session-store/`; `floating-hud.ts` (3192) virou entrada de ~470 linhas + 17 módulos em `ui/floating-hud/` (render idêntico verificado byte a byte em 26 cenários); `shadow-host.ts` (3077, quase tudo CSS) virou entrada de ~140 linhas + 5 fragmentos em `ui/shadow-host/` (CSS idêntico, 94680 caracteres). Helpers `tests/helpers/*-source.mjs` leem os módulos na ordem do bundle.
- **Scripts divididos, sem mudança de comportamento:** `ast-validator.mjs` (1662 linhas → 34, módulos em `scripts/ast-validator/`), `ajeito-cli.mjs` (963 → 77, `scripts/cli/`) e `ajeito-bundler.mjs` (938 → 66, `scripts/bundler/`). Equivalência verificada: 1040 casos do validador sem diferença, 32 cenários do CLI com saída idêntica e bundle com o mesmo md5. `build.mjs` passou a validar todos os módulos novos (e a checar a sintaxe de todos os `scripts/*`).
- **`engines` (`node >=18`)** no `package.json`; `AGENTS.md` informa que desenvolver/rodar `npm test` pede Node ≥ 22 e que o `tailwind.config.ts` exige ≥ 22.6.
- **Versões sincronizadas:** `scripts/sync-skill.mjs` (`npm run sync` / `sync:check`) grava a versão do `package.json` no `SKILL.md` e no badge do README e copia `SKILL.md` + `reference/` para `.claude/skills/ajeito/`; `tests/version-sync.test.mjs` impede nova divergência (estavam 1.17.1 / 1.14.0 / 1.13.0).
- **Raiz limpa:** documentos de planejamento movidos para `docs/`; JSON de outro projeto removido do repositório (arquivo preservado fora dele); `*.pdf` e `Silmer*.json` no `.gitignore`.
- **Conhecido/pendente da 1.17.1 resolvido** (HMR, `focus-within:`, `!`, cores do config, família tipográfica, Esc no nudge). Ainda aberto: a leitura de `tailwind.config.ts` pelo servidor exige Node ≥ 22.6 (em Node anterior o tema fica vazio, sem erro).
- **`fiber-inspector.ts` (1886 linhas)** também dividido: entrada de 28 linhas + 10 módulos em `core/fiber-inspector/` (maior: 342 linhas). Saídas idênticas byte a byte num snapshot de 623 chaves antes/depois. Nenhum arquivo de `src-canvas/` passa de ~900 linhas.

## [1.17.1] - 2026-11-12

### 🐛 Correções: drag and drop e Fundo/Texto por estado
- **Drag and drop voltou a funcionar:** o `pointerdown` cancelado pela seleção suprimia o `mousedown` que o drag usava, então o arrasto nunca começava. O drag agora inicia pelo próprio `pointerdown` da seleção e move/solta por `pointermove`/`pointerup`/`pointercancel`. Apertar num elemento não selecionado já seleciona e arrasta (estilo Figma).
- **Seleção do pai só no clique:** apertar sobre o selecionado (ou filho) e arrastar ≥ 6px move o selecionado sem perder a seleção; só um clique sem movimento sobe para o pai. Duplo clique mantém a edição inline.
- **Drag mais robusto:** ignora `contenteditable` e edição inline, não depende mais de `elementFromPoint`, cancela com Esc, `pointercancel`, blur, troca de seleção e `disable()` (restaurando a opacidade) e não empilha listeners. Novo módulo puro `core/pointer-gesture.ts`.
- **Fundo/Texto corretos em cada aba de estado:** o preload das classes ignorava sufixo de opacidade (`bg-slate-700/50`, `hover:bg-white/10`, `/[.3]`), então o campo caía no `getComputedStyle` do estado real (hover/foco vazando, cor composta como `#212C40`). Agora o valor vem do override da aba, senão do base autoral (lido de um clone sem estado), e o chip mostra token + alfa (`slate-700/50`). A cor composta só alimenta o contraste.
- **Preview de estado sem efeitos colaterais:** `background-image` e `style` autoral são restaurados ao voltar para Padrão; a folha de preview só emite as regras da aba em edição; trocar de elemento ou desselecionar libera o preview (`releaseStatePreview`) e zera o estado ativo.
- **Cores:** valores arbitrários inválidos (`bg-[url(...)]`, `bg-[var(--x)]`) não viram cor; parser com `oklch`/`oklab`/`lab`/`lch`/`color()`/`color-mix`, alfa em hex8/hsl e nomes CSS corretos. Nova lógica pura em `core/tailwind-colors.ts`.
- **Testes:** `drag-gesture`, `tailwind-colors` e `state-preview` (executam o código real, incluindo o botão "Cancelar" do `demo.html`), mais helper `tests/helpers/ts-modules.mjs`.
- **Edição não "infecta" mais outro componente:** escolher uma cor no seletor nativo e clicar em outro elemento aplicava a cor ao novo elemento, porque o `change` tardio do controle lia `activeElement` no momento do evento. Todos os handlers do HUD (cor de fundo/texto/borda, opacidade, tamanho de fonte, padding, gap, raio, espessura de borda, menus de peso/cursor/transição, direção flex, centralizar, paleta Tailwind, EyeDropper e scrubber arrastado) passam a gravar no alvo capturado no render. Trocar a seleção fecha menus, cancela scrub em andamento e invalida controles órfãos; a aba de estado vem do que o controle exibia. Entradas inválidas (`''`, `NaN`, `Infinity`, `#GGG`) não são gravadas e elementos nulos ou removidos do DOM não criam registro fantasma. O resize do overlay também captura o alvo no início do arraste. Novo módulo puro `core/edit-target.ts`.
- **Testes de isolamento:** `tests/hud-edit-isolation.test.mjs` (270 testes) roda o HUD real em DOM falso: 21 ações × 10 cenários (troca A→B, multi-seleção, aba Hover, deselecionar, elemento removido, `change` duplicado, undo/redo), 6 seeds determinísticas × 500 passos entre 4 elementos e invariantes de fonte (nenhuma escrita resolve o alvo por `this.activeElement`).
- **Conhecido/pendente:** o HUD não tem controle de família tipográfica (coberto: tamanho e peso); snapshot de classes é feito uma vez por elemento (HMR que mude `className` não recalcula); `focus-within:`, prefixo `!` e cores customizadas do `tailwind.config` ainda não são lidos no preload; Esc durante o arrasto não reverte nudges de margem já gravados.

---

## [1.17.0] - 2026-11-12

### 🎨 Redesign "Inspector UI3": canvas minimalista, agrupado e com copy objetiva
- **Design system:** tokens `--ajeito-*` completos em `:host` (superfícies opacas, texto em 4 níveis, acento único azul, violeta só para escopo global, semânticos, escala 10/11/12px, espaço base 4, raios, sombras, durações, z-index). Primitivos únicos reutilizados em toda a UI: `.ajeito-icon-btn`, `.ajeito-btn`, `.ajeito-segmented`, `.ajeito-field`, `.ajeito-menu`, `.ajeito-badge`. Um só estilo de "ativo"; sem gradientes, glows, pulses, uppercase ou emojis. Seleção de texto, caret, scrollbars e foco (`:focus-visible`) temados; `prefers-reduced-motion` respeitado.
- **Floating HUD reorganizado:**
  - Header enxuto: papel, nome e arquivo; abas "Design | Código"; trilha de uma linha com botões ícone para pai e filho.
  - Contexto compacto: "Aplicar em" (Esta tela / Componente / Design system) e "Estado", com ponto nos estados existentes e chip de breakpoint. O aviso de impacto cabe em uma linha.
  - Seções na ordem **Layout · Cor · Texto · Borda · Aparência · Transição**, com campos de 24px em grade de 2 colunas.
  - Os campos têm scrubber no prefixo e **menu de presets** (teclado ↑↓/Enter/Esc), que substitui as fileiras de chips. Peso, Cursor e Transição viraram dropdowns.
  - Saíram as duplicações: status de estado repetido 4×, autofix duplicado, badge "Base" em cada seção e chips multicoloridos.
  - O chip de cor mostra o nome do token quando existe; o hex vai para o tooltip.
- **Toolbar no rodapé central** (estilo Figma UI3), só ícones com `aria-label`/tooltip, em grupos: marca com status do agente, modo, fidelidade, camadas, pai, desfazer, refazer, descartar (pede confirmação no 2º clique), nota e "Ajeitar código" com contador. O status do agente aparece acima da cápsula.
- **Gaveta de camadas:** fica à esquerda, com busca "Buscar camada", estado vazio, ícone de recarregar próprio, tooltips que alternam (Travar/Destravar, Ocultar/Mostrar) e `role=tree`.
- **Overlay:**
  - Hover de 1px e seleção de 1,5px, em violeta para componente/design system.
  - Badge de seleção numa linha (nome, interativo e pai) e pílula de dimensão mono "W × H".
  - Gizmos com labels pt-BR.
- **UX writing:** sentence case e pt-BR (Desfazer/Refazer, Desativado, Horizontal/Vertical). Toasts ficam no rodapé central, curtos, sem emoji, com variante `error`. Saíram os toasts que só repetiam um estado já visível (trocar modo, abrir camadas, desfazer, ocultar etc.).
- **Correções no caminho:**
  - Transições aplicam à multi-seleção.
  - "Copiar Props" volta ao rótulo original.
  - Direção/Centralizar mostram o estado real.
  - O HUD não cobre mais a toolbar.
  - O badge de contraste trunca em vez de arredondar ("Falha 4.4", não "4.5").
- **Testes:** 4 asserções que fixavam o desenho antigo foram atualizadas: posição `bottom: 12px` da toolbar, `title` dos botões pai/filho, nome sem estilo inline no badge e ícone de âncora no lugar de ⚓. Nenhum teste de comportamento mudou; 526/526 passam.

## [1.16.4] - 2026-11-12

### 🐛 Correções (rodada de QA exploratório no demo `localhost:3000`, com testes de regressão em `tests/qa-regressions.test.mjs`)
- **Contraste WCAG:**
  - Elemento com fundo transparente (ex.: `<h2>` branco em card escuro) era avaliado contra `#FFFFFF` ("FAIL 1:1"). Agora usa o fundo efetivo herdado; o chip mostra "Fundo (herdado)".
  - Fundos translúcidos (`bg-slate-800/60`) passam a ser compostos (alpha blending) sobre os ancestrais (`SessionStore.compositeSolidBackground`).
  - Paradas de gradiente translúcidas (`from-slate-800/80`) eram compostas sobre branco (FAIL 2.36:1 falso); agora sobre o fundo real por baixo do gradiente.
- **Campos numéricos do HUD:** valores negativos eram rejeitados pelo navegador mas gravados no payload (`-5px`) e `font-size: 0` sumia com o texto. Agora há piso por propriedade (`fontSize ≥ 1`, demais `≥ 0`), também no arraste do scrubber.
- **Undo / Redo / Limpar:**
  - Edição digitada empilhava 2 entradas iguais (`input` + `change`); mudanças sem efeito não geram mais entrada.
  - Undo restaurava o ramo errado da cascata em estados (`hover:` etc.) e perdia o diff anterior após reload (`previousDiffEntry`/HTML rico agora persistidos).
  - Undo total e "Limpar" deixavam `color`/`font-weight`/`font-size` inline (anulando `hover:`/`md:`); agora o `style` original é restaurado e o preview limpo.
  - Restauração da sessão deixava o preview preso no estado `disabled`.
- **Nudge (setas / arraste):** só grava o eixo que mudou; `nudgeOffset` passa a ser o deslocamento total acumulado, é recalculado/removido no Undo e é persistido.
- **Edição inline:** Esc confirmava o texto em vez de cancelar (o shield fechava o HUD antes do editor).
- **Segurança:** `id`/classes/displayName com HTML eram injetados via `innerHTML` (overlay, HUD, Camadas, Dev Mode) e executavam `onerror`. Rótulos agora são escapados (`src-canvas/ui/html-escape.ts`).
- **Topbar:** após reload no modo "Interagindo" mostrava "Editando"; em telas estreitas transbordava da viewport (agora rola horizontalmente).
- **SSE `highlight`:** chamava `selectionEngine.selectElement` (inexistente → TypeError); seletor inválido agora vira toast.
- **Preview de transições:** `transition-colors` gerava CSS inválido, `transition` virava `all` e o shorthand só animava a última propriedade.
- **Testes:** `tests/prototype-qa.test.mjs` rodava `ajeito-cli clean` na porta padrão e derrubava o Ajeito Server do usuário (:4747) a cada `npm test`; agora usa porta isolada.
- **Demo:** header do `demo.html` transbordava em 390px.
- **Payload do "Ajeitar Código" (caso real: card do grid recolorido e redimensionado):**
  - O contraste gravado no payload era lido no meio da transição CSS (`transition-all`): ia `FAIL 1.24` contra `#e9d5ff` com a cor final `#2e1065` (AAA). A leitura agora suspende a transição.
  - Cor que bate com token oficial gerava `bg-[#2e1065]`; agora `bg-violet-950`.
  - Mudanças sem efeito (`backgroundImage none → none`, `gridColumn auto → auto` / `col-auto`) não entram mais no payload.
  - Alça Oeste/Norte em item de Grid gerava `margin-left: -164px` (compensação calculada sobre uma largura que o col-span descartou), que só esticava o card por cima do vizinho.

## [1.16.3] - 2026-11-12

### 🐛 Correções & Refinamentos
- **Edição de Texto Inline (WYSIWYG & Toolbar Flutuante):**
  - Adicionado encerramento automático da edição (`finishCurrentInlineEdit`) e remoção da mini-toolbar flutuante (`[B] [I] [U] [</>] [✓] [✕]`) ao clicar fora do elemento de texto em edição (`onWindowPointerDown`) ou ao selecionar outro elemento (`SelectionEngine.select` / `FloatingHUD.showForElement`).
  - Protegido o posicionamento do cursor (caret) dentro de elementos com `contenteditable="true"`: cliques dentro do texto não sobem mais acidentalmente para o container pai (card/div) nem chamam `preventDefault()`, permitindo digitação e seleção normais de texto.
  - Ocultada a caixa de hover durante a edição sobre o elemento de texto ativo para não poluir a visualização nem bloquear o cursor.
- **Fluxo "Ajeitar Código" & Handoff para a IA:**
  - Esclarecido o fluxo bidirecional do Ajeito (o botão no canvas envia o payload para a IA via `POST /apply` / `.ajeito-last-payload.json`, e a IA aplica cirurgicamente as modificações no código-fonte).
  - Aplicadas as mudanças de redimensionamento do card no arquivo `demo.html` correspondentes ao último payload enviado pelo usuário.

## [1.16.2] - 2026-11-12

### 🐛 Correções & Refinamentos
- **Feedback Visual & Modificadores de Estado (`:hover`, `:focus`, `:disabled`):**
  - **Prefixação Automática de Modificadores Tailwind:** Ao aplicar cores ou propriedades na paleta ou inputs durante a edição de um estado interativo (ex: `:hover`), o Ajeito agora prefixa as classes corretamente (ex: `hover:bg-emerald-500`) em vez de gravar classes base não prefixadas.
  - **Resolução de Conflito com Gradientes (`bg-gradient-*`):** Ao aplicar uma cor de fundo sólida num elemento que possui gradiente ativo, o canvas aplica `background-image: none !important` tanto no preview quanto na regra de hover dinâmica, impedindo que a nova cor fique oculta sob a camada do gradiente.
  - **Simulação Fiel da Pseudo-classe:** A folha de estilo dinâmica `<style id="ajeito-preview-sheet">` agora sincroniza perfeitamente a regra de hover real, permitindo transição nativa ao mover o cursor para dentro e fora do elemento.
  - **Alias de Compatibilidade:** Adicionado `getRecord` no `SessionStore` como alias direto para `getRecordForElement`.

---

## [1.16.1] - 2026-11-12

### 🧪 Testes & Qualidade
- **Suíte E2E de Stress Test (`tests/e2e-figma-refinement.test.mjs`):**
  - Simulação ponta a ponta da jornada de refinamento sobre `prototype/index.html` com `SessionStore` real do bundle, servidor HTTP/SSE (`scripts/ajeito-server.mjs`) e escudo AST (`scripts/ast-validator.mjs`):
    * Mutações simultâneas em 3 elementos distintos (Título com preservação de ícone `<svg>`, token `text-slate-900` e `fontSize`; Card com `p-6`, `border border-slate-200`, `rounded-tl-2xl` e guarda responsiva `max-w` / `min-h`; Botão com ramos `cascadeDiffs.default`, `cascadeDiffs.hover` e `cascadeDiffs.focus` com `focus:ring-2 focus:ring-blue-500`).
    * Validação do contrato `AjeitoPayload` via `POST /apply` + `GET /wait` + SSE (`apply`), garantindo ausência de colisão de IDs e respeito a `isPreloaded` sem duplicação de classes utilitárias.
    * Validação pré-gravação com `safeWriteFile` para TSX/HTML5 válidos e bloqueio de tags desbalanceadas.
  - **Cobertura total da suíte:** `435` testes passando (`124` suítes, `0` falhas via `npm test`).

### 🐛 Corrigido
- **Bundler (`scripts/ajeito-bundler.mjs`):**
  - Preservado o 4º parâmetro `options = {}` na normalização da assinatura de `SessionStore.inferTailwindIntent`, corrigindo `ReferenceError: options is not defined` no bundle compilado (`scripts/ajeito-canvas.js`) durante redimensionamentos com guarda responsiva (`max-w-*` / `min-h-*`).

---

## [1.16.0] - 2026-11-12

### ✨ Adicionado
- **Exibição Contextual Inteligente & Memória do Usuário no Floating HUD:**
  - **Heurística de Classificação de Conteúdo (`inferOptimalOpenSections`):**
    - Redução drástica de ruído visual abrindo automaticamente apenas as seções relevantes para o tipo de elemento inspecionado:
      * **Texto Puro (`H1-H6`, `P`, `SPAN`, `LABEL`, `B`, `STRONG`, `EM`, `A` sem filhos de bloco):** Abre `['colors', 'typography']` por padrão. Mantém `spacing`, `borders`, `motion` e `disabled` fechados.
      * **Containers de Layout (`DIV`, `SECTION`, `ARTICLE`, `MAIN`, `ASIDE`, `NAV`, `UL`, `FORM`, `CARD`, ou `A` com filhos de bloco):** Abre `['spacing', 'borders', 'colors']` por padrão. Mantém `typography`, `motion` e `disabled` fechados.
      * **Controles Interativos (`BUTTON`, `INPUT`, `TEXTAREA`, `SELECT`, nós com role `button`):** Abre `['colors', 'borders', 'spacing']` por padrão. Se o botão contiver texto direto, abre também `typography`.
      * **Estados Específicos:** Abre automaticamente a seção `disabled` quando `activeStateTarget === 'disabled'` ou quando o elemento possuir o atributo/propriedade `disabled`.
  - **Respeito à Memória do Usuário (`userExpandedSections`):**
    - Memorização bidirecional (por instância e por tagName) de qualquer expansão ou fechamento manual feito pelo usuário.
    - Seleções repetidas ou alternância entre elementos preservam fielmente as escolhas do usuário sem forçar fechamento contra a vontade.
  - **Compatibilidade Completa e Acessibilidade:**
    - Zero seções ocultadas permanentemente no DOM: todas as seções continuam disponíveis e expansíveis com 1 clique.
    - Total compatibilidade com a aba `Dev Mode` e atalhos de teclado.
  - **Suíte de Testes Automatizados:**
    - Cobertura em `tests/floating-hud.test.mjs` validando contratos de inferência contextual de texto, containers, botões e controles interativos, estado disabled e persistência de override.

---

## [1.15.0] - 2026-11-12

### ✨ Adicionado
- **Seções em Accordion Colapsáveis no Floating HUD (Figma UI3 / Linear Dark):**
  - **Eliminação do Inchaço Vertical:** Agrupamento de todos os controles contextuais em 6 seções colapsáveis limpas com divisórias sutis de 1px (`border-top: 1px solid rgba(255, 255, 255, 0.06)`):
    * `colors`: Cores & Paleta Oficial Tailwind CSS
    * `typography`: Tipografia (Peso & Tamanho de Fonte com Scrubber)
    * `borders`: Bordas & Raio de Arredondamento (Border Width, Cor e Radius)
    * `spacing`: Espaçamento & Layout (Padding, Gap, Flexbox Row/Col/Center)
    * `motion`: Transições & Movimento (Alvo, Duração e Curvas de Timing)
    * `disabled`: Estado Disabled (Opacidade & Cursor)
  - **Cabeçalhos Interativos (`.ajeito-accordion-header`):**
    - Ícone vetorial temático de cada categoria (`palette`, `type`, `box`, `grid`, `zap`, `eyeOff`).
    - Chevron rotacionável (`AjeitoIcons.chevronRight(12)`) com transição suave de 0° para 90° ao abrir.
    - Badges de herança e botões de reversão (`↩ Herdar`) alinhados à direita com `e.stopPropagation()` para não interferir na alternância da seção.
    - Efeito de hover sutil (`rgba(255, 255, 255, 0.04)`) e cursor pointer nativo.
  - **Persistência de Sessão (`openSections: Set<string>`):**
    - Memorização em tempo real de quais seções foram abertas ou fechadas pelo usuário ao longo da navegação e troca de elementos selecionados.
    - Abertura inteligente automática da seção `disabled` ao alternar o seletor de cascata para `:disabled`.
  - **Acessibilidade e Usabilidade WCAG:**
    - Cabeçalhos implementam semântica de botão com `role="button"`, `tabindex="0"` e indicador dinâmico `aria-expanded`.
    - Suporte a teclado completo: alternância instantânea com as teclas `Enter` e `Space`.
  - **Animação Ultra-Fluida:**
    - Transição sem solavancos nem reflow pesado via keyframes `ajeito-accordion-slide`.
  - **Nova Suíte de Testes Automatizados:** 6 novos testes em `tests/floating-hud.test.mjs` cobrindo agrupamento das 6 seções, chevrons, persistência de estado `openSections`, acessibilidade e estilização no Shadow DOM.

---

## [1.14.0] - 2026-11-12

### ✨ Adicionado
- **Paleta de Cores Oficial do Tailwind CSS & Integração com Seletor de Escopo & Fidelidade:**
  - **Catálogo Oficial Completo (22 Famílias + 244 Cores):** Inclusão de todas as famílias oficiais do Tailwind CSS (`slate`, `gray`, `zinc`, `neutral`, `stone`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`) com todos os 11 tons (`50`, `100`, `200`, `300`, `400`, `500`, `600`, `700`, `800`, `900`, `950`) além de `white` (`#ffffff`) e `black` (`#000000`).
  - **Datalist HTML5 Integrado ao Shadow DOM (`#ajeito-tailwind-palette`):** Associação dos inputs nativos `<input type="color">` de Fundo, Texto e Borda ao `<datalist>` oficial do Tailwind via atributo `list="ajeito-tailwind-palette"`, permitindo pré-visualização e seleção direta da paleta oficial dentro do color picker nativo do sistema operacional e navegador.
  - **Painel Interativo Expansível no HUD Flutuante (`.ajeito-tailwind-palette-panel`):**
    - Botão toggle com ícone de paleta de cores (`#ajeito-btn-toggle-palette`) na linha de cores do HUD.
    - Seletor de alvo com abas (`Fundo`, `Texto`, `Borda`) sincronizado dinamicamente com o elemento ativo.
    - Barra horizontal de famílias com mini-indicadores coloridos (`.ajeito-family-dot`) e rolagem horizontal suave.
    - Grid responsivo de swatches (`.ajeito-palette-shades-grid`) em 6 colunas acomodando perfeitamente os 11 tons numéricos sem transbordar o limite de 320px do HUD.
    - Pill de token reconhecido (`.ajeito-token-pill`) exibindo o nome canônico do token ativo (ex: `blue-500`, `slate-900`) e feedback em toast (`🎨 Cor aplicada: blue-500`).
  - **Integração Profunda com Seletor de Escopo & Fidelidade:**
    - Ao selecionar um token oficial, o Ajeito marca a mutação com `exactValueRequested: false` quando o modo estiver em `snap-to-system`, garantindo total conformidade com o Design System.
    - Geração prioritária de `tailwindIntent` semântico (`bg-blue-500`, `text-slate-900`, `border-indigo-600`) e registro do campo `tokenName` na mutação de estilo.
    - Badge temático no topo da paleta (`.ajeito-palette-scope-badge`) refletindo o escopo ativo selecionado (`📍 Só na Tela`, `🧩 Comp. Base` ou `🎨 Tokens DS`).
    - Recálculo dinâmico de contraste e acessibilidade WCAG 2.1 em tempo real a cada clique em swatch.
  - **Endpoints HTTP no Micro-Servidor Local (`GET /tailwind-config` & `GET /tokens`):**
    - Endpoint `/tailwind-config` servindo a paleta oficial em JSON e mesclando dinamicamente com cores e tokens customizados caso o projeto local contenha `tailwind.config.{js,cjs,mjs,ts}`.
    - Endpoint `/tokens` como alias universal para consumo por agentes e ferramentas de Design System.
  - **Suíte de Testes Automatizados (`tests/tailwind-color-palette.test.mjs`):** 17 testes de regressão rigorosos cobrindo integridade da paleta (244 cores), datalist HTML5, painel interativo, contratos de escopo/fidelidade e CSS isolado no Shadow DOM.

---

## [1.13.0] - 2026-11-12

### ✨ Adicionado
- **Edição Inline de Texto Pro com Preservação Cirúrgica de Nós Filhos JSX e Rich-Text:**
  - **Preservação de Nós Filhos JSX (`detectPreservedChildren`):** Detecção automática de nós filhos estruturais (ícones `<svg>`, Lucide, Heroicons, FontAwesome, badges e slots JSX) durante o duplo clique para edição de texto.
  - **Proteção e Isolamento Temporário com `contenteditable="false"`:** Marca elementos não-textuais filhos com `contenteditable="false"` e `user-select: none`, criando "ilhas atômicas" (void nodes) e impedindo que a digitação ou Backspace do usuário apague ícones acidentalmente.
  - **Seleção Inteligente de Nó de Texto (`findFirstEditableTextNode`):** Em vez de selecionar o container pai inteiro (o que incluiria o `<svg>` na seleção inicial), a seleção range é posicionada cirurgicamente apenas sobre o primeiro nó de texto editável.
  - **Detecção de Interpolações Dinâmicas JSX (`detectInterpolations`):** Inspeção de `memoizedProps.children` do React Fiber e padrões `{...}` no texto, alertando o usuário e o Agente com `hasInterpolations: true` e `interpolationHints` para manter as expressões e variáveis dinâmicas intactas no código fonte.
  - **Barra de Ferramentas Flutuante de Rich-Text (`.ajeito-inline-toolbar`):** Toolbar com design Figma UI3 / Linear Dark ancorada sobre o texto em edição com pílulas informativas (`🛡️ X Ícone(s) preservado(s)`, `⚡ Interpolação JSX`), botões de formatação **Bold (`B`)**, *Italic (`I`)*, <u>Underline (`U`)</u>, `</>` (Código Inline), além de botões de Confirmar (Enter) e Cancelar (Esc).
  - **Atalhos Globais de Teclado:** Suporte aos atalhos nativos `Ctrl+B` / `Cmd+B` (negrito), `Ctrl+I` / `Cmd+I` (itálico), `Ctrl+U` / `Cmd+U` (sublinhado), `Ctrl+`` (código inline), `Enter` (confirmar), `Shift+Enter` (quebra de linha) e `Escape` (cancelar).
  - **Histórico Não-Destrutivo (Undo/Redo):** Gravação de `previousHtml` e `newHtml` no `SessionStore`, permitindo que `undoLastAction` e `redoLastAction` restaurem com 100% de fidelidade a árvore DOM com todos os nós filhos (`<svg>`, etc.) sem destruí-los via `textContent`.
  - **Mapeamento Semântico para Tailwind:** Extração das tags de rich text geradas (`strong`/`b` $\rightarrow$ `font-bold`, `em`/`i` $\rightarrow$ `italic`, `u` $\rightarrow$ `underline`, `code` $\rightarrow$ `font-mono bg-slate-100`, `s` $\rightarrow$ `line-through`).
  - **Contrato de Schema Estendido (`TextContentDiff`):** Inclusão de `originalHtml`, `currentHtml`, `hasPreservedChildren`, `preservedChildren`, `hasInterpolations`, `interpolationHints`, `richTextTags` e `suggestedReplacement` com instruções cirúrgicas para o Agente.
  - **Flexibilização do SelectionEngine:** Relaxamento do limite rígido de filhos no duplo clique, permitindo editar textos em elementos com até 6 filhos ou compostos por tags inline e ícones.

---

## [1.12.0] - 2026-11-12

### ✨ Adicionado
- **Motor de Validação de Sintaxe AST Pré-Gravação em Disco (`scripts/ast-validator.mjs`):**
  - Motor de validação estrutural zero-dependências que inspeciona alterações de código na memória antes que qualquer escrita no disco aconteça.
  - Suporte abrangente e resiliente a **JSX, TSX, TypeScript, JavaScript, CSS, HTML5 e Vue SFC (`.vue`)**.
  - **JSX/TSX AST:** Validação de balanceamento de tags abertas vs. fechadas, detecção de tags incompatíveis (`mismatched closing tags`) com apontamento de linha/coluna da abertura e do fechamento, fragmentos `<>...</>`, tags auto-fecháveis (`/>`), comentários `{/* */}` e balanceamento estrito de expressões JSX em atributos (`onClick`, `className`).
  - **Desambiguação Inteligente de Generics TypeScript vs. Tags JSX:** Diferenciação de tipos genéricos complexos (`Array<string>`, `WeakSet<object>()`, `useState<boolean>()`, `interface Foo<T = any>`) sem confundi-los com tags JSX.
  - **Suporte Robusto a Expressões Regulares (`/pattern/flags`):** Reconhecimento de barras literais de regex e classes de caracteres (`/[...]/`) diferenciando-as de operadores de divisão.
  - **CSS Puro e Tokens:** Validação de blocos `{}` de regras e media queries, parênteses em funções `var()`, `calc()`, `min()`, `rgb()` e detecção de declarações vazias (`margin: ;` ou `color: }`).
  - **HTML5 Nativo:** Reconhecimento de tags void padrão (`input`, `img`, `br`, `hr`, `meta`, `link`) que não exigem tag de fechamento, prevenindo falsos positivos.
  - **Vue SFC:** Validação isolada e balanceamento dos blocos raiz `<template>`, `<script>` e `<style>`.
  - **Gravação Segura Atômica (`safeWriteFile`):** Se a validação AST falhar, a escrita é 100% BLOQUEADA no disco, prevenindo que código corrompido quebre o servidor de desenvolvimento (Vite, Next.js, Remix) ou derrube o HMR. Suporte a backup automático (`.bak`).
  - **Relatórios Diagnósticos com Snippet e Cursor (`^`):** Em caso de falha de validação, emite relatório visual no terminal com numeração de linhas, regra violada e indicador `^` no ponto exato do erro.
- **Novos Comandos na CLI (`npx ajeito check-ast` e `npx ajeito safe-write`):**
  - `check-ast`: Valida arquivos existentes no disco ou trechos de código na memória via flag `--content` ou pipe via `stdin`.
  - `safe-write`: Persiste arquivos no disco garantindo que só sejam gravados após validação AST bem-sucedida.
  - Injeção e limpeza de tags (`inject` e `clean`) no `scripts/ajeito-cli.mjs` agora utilizam `safeWriteFile` para garantir a integridade dos arquivos raiz do projeto.
- **Atualização dos Protocolos de Handoff e Fast-Path com IA:**
  - `SKILL.md` e `.claude/skills/ajeito/SKILL.md`: Inclusão da regra obrigatória de validação AST pré-gravação no Fast-Path (Passo 0) e relatório no fechamento (Passo 4).
  - `reference/handoff-and-verification-checklist.md`: Expansão do Ponto 4 do checklist mental com critérios de falha de AST, ações corretivas e tabela de decisão pré-commit.
  - `reference/editing-guardrails.md`: Nova Seção 8 com o diagrama de fluxo de validação e guardrails contra corrupção de disco.
  - 24 novos testes automatizados dedicados cobrindo todos os cenários de AST, CSS, HTML, Vue, gravação segura e CLI em `tests/ast-validation.test.mjs`.

## [1.11.0] - 2026-11-12

### ✨ Adicionado
- **Multi-seleção com Shift+Click no Canvas e na Árvore de Camadas:**
  - `SelectionEngine`: suporte completo a seleções múltiplas (`selectedElements`), toggle inteligente de seleção com `Shift+Click` no Canvas e na árvore, isolamento com clique normal e métodos `getSelectedElements()`, `isElementSelected()`, `selectMultipleElements()` e `clearSelection()`.
  - `SelectionOverlay`: renderização de caixas secundárias isoladas (`.ajeito-select-box--secondary`) para todos os elementos secundários da seleção e badge de contagem de resumo (`.ajeito-multi-badge`).
  - `FloatingHUD`: novo banner de multi-seleção `.ajeito-hud-multi-banner` quando múltiplos itens estão ativos e mutação de estilo em lote (`applyStyleToSelection`) aplicando cores, padding, radius, border e flex simultaneamente em todos os elementos selecionados.
  - `EventShield`: atalho global `Escape` para limpar multi-seleção e Nudge com setas do teclado aplicado em lote para todos os elementos selecionados simultaneamente.
- **Gaveta de Árvore de Camadas (Layers Drawer estilo Figma UI3 / Linear Dark):**
  - Novo componente `LayersDrawer` (`src-canvas/ui/layers-drawer.ts`) montado dentro do Shadow DOM (`#ajeito-root`).
  - Hierarquia visual completa do DOM e Componentes React/Vue com indentação proporcional, expand/collapse com carets, ícones semânticos para cada tag e badges de classificação atômica (`[A]`, `[M]`, `[O]`, `[P]`).
  - Ações rápidas por camada: ocultar/exibir elemento com Eye Toggle (`display: none` / restauração) e travar/destravar elemento para edição com Lock Toggle (`data-ajeito-ignore="true"`).
  - Campo de busca instantânea (`#ajeito-layers-search`) para filtrar camadas por tag, ID, classe ou nome de componente.
  - Sincronização bidirecional: clicar no canvas rola a camada em vista expandindo ancestrais; passar o mouse na camada destaca o elemento no canvas; Shift+Click na camada seleciona múltiplos nós.
  - Botão dedicado **"Camadas"** (`#ajeito-btn-layers`) na TopBar e atalho global `Alt+L`.

## [1.10.0] - 2026-11-12

### ✨ Adicionado
- **Pré-carregamento de Classes Existentes na Cascata CSS (`preloadExistingClasses` & `parseTailwindUtility`):**
  - O `SessionStore` agora faz parse de classes utilitárias já existentes no `el.className` (cores de fundo, texto, peso e tamanho tipográfico, bordas, raio, padding, margens, gap, opacidade, cursor e transições), populando os ramos correspondentes de `cascadeDiffs` (`default`, `hover`, `focus`, `active`, `disabled`, `open`) com a flag `isPreloaded: true`.
  - Diferenciação precisa entre estilos herdados da marcação original e mutações reais do usuário: no Dev Mode e no payload `/apply`, utilitários com `isPreloaded: true` não poluem o código gerado, garantindo diffs limpos e minimalistas.
  - Cálculo de estilo efetivo (`getEffectiveStyle`) agora reflete a cascata completa do elemento com badges visuais no HUD de `Herdado da Base` vs `Sobrescrito em :hover/:focus/:disabled`.
- **Controle de Transições e Movimento no HUD e SessionStore:**
  - Suporte completo às propriedades `transitionProperty`, `transitionDuration`, `transitionTimingFunction` e shorthand `transition`.
  - Inferência de classes utilitárias Tailwind de transição: `transition-colors`, `transition-all`, `duration-150`, `duration-200`, `duration-300`, `duration-500`, `ease-in`, `ease-out`, `ease-in-out`.
  - Nova seção **"Transições & Movimento"** no Floating HUD com seletores de propriedade de transição, presets de duração em milissegundos e curvas de timing (ease), com sincronização imediata em `el.style.transition` para preview de animações fluído no navegador.
- **Suporte Completo ao Estado `:disabled` na Cascata & Subordinação de Estados:**
  - Adição do estado `'disabled'` em `InteractiveStateTarget` e inicialização de `disabled: {}` nos registros de cascata.
  - Inferência automática do modificador `disabled:` para todas as classes Tailwind geradas sob o alvo de estado `:disabled` (ex: `disabled:opacity-50`, `disabled:cursor-not-allowed`, `disabled:bg-slate-300`).
  - Injeção na folha dinâmica de regras CSS completas cobrindo pseudo-classes e atributos: `:disabled`, `[disabled]`, `[aria-disabled="true"]` e `[data-disabled]`.
  - Botão dedicado **"Disabled"** no seletor segmentado de estados do HUD acompanhado de controles para **Opacidade** (presets `100%`, `75%`, `50%`, `25%` e range livre) e **Cursor** (`default`, `pointer`, `not-allowed`, `grab`) com botões de reversão individual.

## [1.9.0] - 2026-11-12

### ✨ Adicionado
- **Histórico de Refazer (Redo) e Pilhas Bi-direcionais no SessionStore:**
  - `session-store.ts`: adição de `redoStack`, `isPerformingRedo`, métodos `canUndo()`, `canRedo()`, `getUndoCount()`, `getRedoCount()`, `clearUndoRedo()`, `undoLastAction()` e `redoLastAction()`.
  - Ao desfazer (`Ctrl+Z`), a ação anterior é revertida no DOM/store e preservada na pilha de Redo; ao refazer (`Ctrl+Shift+Z` ou `Ctrl+Y`), a ação é reaplicada fielmente (suportando estilos, textos com HTML e reordenação com animação fluida FLIP).
  - Novas mutações do usuário limpam automaticamente o histórico de Redo descartando ramos órfãos.
  - Limpeza de registros vazios (`cleanupEmptyRecord`) quando todas as alterações de um elemento são desfeitas, mantendo o contador de modificações 100% preciso.
- **Persistência de Sessão em `localStorage`:**
  - `persistToLocalStorage()`: serializa atomicamente `sessionId`, `designFidelity`, `userNotes`, `editModeEnabled`, registros ativos de modificação, `undoStack` e `redoStack` em formato JSON (`SerializedSessionState`).
  - `restoreFromLocalStorage()`: restaura o estado prévio ao recarregar a página (F5 ou HMR do Next.js/Vite/Astro), religando seletores determinísticos aos nós DOM reais da página e restabelecendo as pilhas de desfazer/refazer.
  - `clearLocalStorage()` e `clearSession(resetDom)`: permite limpar o cache local e, opcionalmente, reverter todas as modificações no DOM de volta aos seus valores originais (`before`).
  - Limpeza automática do cache após envio bem-sucedido via `POST /apply`.
- **TopBar, Modos e Controles de Histórico:**
  - Inclusão dos botões **`Redo`** (`#ajeito-btn-redo`) e **`Limpar`** (`#ajeito-btn-clear`) com ícones vetoriais SVG inline (`rotateCw` e `trash2`).
  - Atributos e estilos dinâmicos de `disabled` nos botões Undo e Redo baseados na disponibilidade das pilhas (`canUndo()` e `canRedo()`).
  - Persistência e restauração do modo ativo (`editModeEnabled` — Editar vs Interagir) e modo de fidelidade (`designFidelity` — Grid 8pt vs Pixel Exato).
  - Atalhos globais no `EventShield`: `Ctrl+Shift+Z` / `Cmd+Shift+Z` e `Ctrl+Y` / `Cmd+Y` para acionar Redo em qualquer ponto da tela.
- **Cobertura de Testes:**
  - Novo arquivo `tests/undo-redo-storage.test.mjs` com 17 cenários de testes cobrindo contratos de presença no bundle e TypeScript, simulação algorítmica de Undo/Redo e persistência com tratamento seguro de exceções.
  - Testes em `tests/topbar-bridge.test.mjs` atualizados com validações para os novos botões, atalhos de teclado e limpeza de storage.

## [1.8.0] - 2026-11-12

### ✨ Adicionado
- **Fiber Inspector: leitura de props (`memoizedProps`) e detecção de React Server Components (RSC) / Client Components:**
  - `fiber-inspector.ts`: `sanitizeComponentProps` (JSON seguro: sem DOM, símbolos ou referências circulares; funções viram `[Function: nome]`, `children` vira `[ReactNode …]`; limites de profundidade/chaves/tamanho) e `extractComponentProps` (`memoizedProps` → `pendingProps` do React, `props` do Vue 3).
  - `detectRSC` (resultado com `isRSC`, `renderEnv`, `confidence`, `reason`), por ordem de confiança: extensão `.server`/`.client`, `_debugInfo`/`env` do React 19, fronteiras `react.client.reference`/`react.server.reference`, componente `async`, hooks de estado e event handlers (sempre cliente), convenção do Next.js App Router (`page`/`layout` em `/app/`) e Pages Router.
  - `_debugInfo` só atribui o ambiente ao próprio componente (mesmo nome) ou a elementos host produzidos direto por um Server Component; um Client Component filho de um Server Component **não** é marcado como RSC.
  - `ComponentStackFrame` ganhou `props`, `memoizedProps`, `isServerComponent`, `renderEnv` e `rscReason`; `BehaviorContext` ganhou `isRSC`, `renderEnv`, `rscReason` e `componentProps`.
  - UI: pílula `RSC` no badge de seleção e no cabeçalho do HUD, chip `RSC` nos comportamentos e, no Dev Mode, seções **Ambiente & Renderização** e **Props do Componente** (com **Copiar Props**). Props, motivo da heurística e nome do componente são escapados antes de ir ao `innerHTML`; emojis trocados por `AjeitoIcons`.
  - Payload (`buildPayload`): `memoizedProps` é removido dos frames (alias de `props`) para não duplicar dados enviados ao agente. `SKILL.md` (Passo 2.5.1) e `reference/component-architecture-and-hierarchy.md` (1.1.1) ensinam o agente a usar `props`, `renderEnv` e `rscReason`.
  - **Modelo correto de RSC (descoberto no Next 15.1 + React 19 real):** Server Components não geram Fiber no navegador; só existem como `ReactComponentInfo` (`{ name, env: 'Server', owner }`) em `_debugOwner` dos elementos que renderizaram. `collectServerOwners` percorre essa cadeia (atravessando Fibers de Client Components) e `extractComponentStack` passa a incluir `ServerCard`/`Page` com `isServerComponent: true`, na ordem `ClientButton < ServerCard < Page`. Antes, elementos de Server Components mostravam os internos do router do Next (`LayoutRouterContext`, `RedirectErrorBoundary`…) como pilha; agora esse ruído (`*Context`, `Router`, boundaries do App Router) é filtrado. Um componente com Fiber é sempre cliente: a convenção `/app/**/page.tsx` só vale sem Fiber (confiança média). Em React 19.0 `_debugStack`/`_debugSource` não existem, então os frames de servidor vêm sem `fileName` (o agente localiza pelo nome).
  - Verificado no navegador com React 18.3 real (Fiber de verdade): `useState` → Client Component, props higienizadas no HUD e prop com `<img onerror>` exibida como texto inerte. Correção encontrada na verificação: o fallback `<button>` do cabeçalho do HUD entrava cru no HTML e sumia; agora é escapado.
  - Testes: `tests/fiber-inspector.test.mjs` (props, RSC e integração com a UI) e `tests/helpers/fiber-bundle-deps.mjs` (dependências extraídas do bundle para `behavior-detection` e `prototype-qa`).
- **Dev Mode do HUD: Snippet com Diff de Código JSX ao Vivo & suporte a CSS Modules:**
  - `floating-hud.ts`: `generateJsxDiffSnippet` (diff `-`/`+` da tag JSX com `className`, texto e reordenação de `.map()`), `generateCssModuleRule` (regra `.classe { … }` com estados `:hover`/`:focus`/`:active`/`[data-state="open"]`/`:disabled`, `transform` do nudge e dimensões), `detectCssModuleClass` (Next/Webpack, Vite e escopo genérico, sem confundir utilitários Tailwind), `getCssModuleFileName` e `mergeTailwindClasses`.
  - Abas **Tailwind CSS** / **CSS Modules** no Dev Mode (CSS Modules é pré-selecionado quando o elemento já usa módulo), badge `LIVE`/`Modificado`, botões **Copiar JSX** e **Copiar CSS** (CSS limpo, sem marcadores de diff).
  - `shadow-host.ts`: estilos `.ajeito-diff-line--add|del|ctx|hint`, `.ajeito-diff-badge` e `.ajeito-live-badge`.
  - Refinamentos: nome do arquivo `.module.css` também a partir de caminhos Windows (`\`), comentários indentados do CSS Module com estilo de dica, classes Tailwind escapadas no HUD.
  - `resolveCssModuleFileName`: resolve o `.module.css` real — Vite dev (folha `<style data-vite-dev-id>` que contém a classe com hash), Webpack/Next (prefixo `Foo_bar__hash` → `Foo.module.css`) e, por último, a heurística por `fileName`/`componentName`. Corrige o caso em que o `fileName` do Fiber é o call-site (`main.jsx`) e não a definição do componente. Rótulo "Regra CSS Module" reorganizado (nome do arquivo em linha própria).
  - Em CSS Modules, quando só o CSS muda, o snippet JSX avisa `// className inalterado — mudanças em X.module.css`; valores medidos pelo navegador são arredondados no diff (`13.3333px` → `13.33px`).
  - Testes: `tests/dev-mode-jsx-diff.test.mjs` (comportamento das funções puras extraídas do bundle + integração HUD/Shadow DOM). Validado também no navegador (React 18 + classe `Button_button__1a2b3`): abas, diff ao vivo, botões de copiar e ausência de erros no console.
- **Correção no bundler (`ajeito-bundler.mjs`):** a regex de segurança que removia casts `as X` rodava sobre o código inteiro e corrompia textos dentro de strings/comentários (ex.: `"Preserve as interpolações…"` virava `"Preserveções…"`, `"Limpar todas as alterações"` virava `"Limpar todasções"`, inclusive sugestões enviadas ao agente). Agora só roda no fallback sem o strip nativo do Node.
- **Salto entre componentes React & atalhos `Enter` / `Shift+Enter` na Navegação Hierárquica (Breadcrumbs):**
  - `fiber-inspector.ts`: `findDOMNodeForFiber`, `getReactComponentHierarchy` (com fallback via `data-component` / `data-ajeito-component` / `data-ajeito-source`), `findParentReactComponent` e `findChildReactComponent`.
  - `SelectionEngine`: `selectParentComponent`, `selectChildComponent`, `selectParentComponentOrElement` e `selectChildComponentOrElement` (salta wrappers; sem componente distinto, cai para o nó DOM pai/filho).
  - `EventShield`: `Shift+Enter` sobe e `Enter` desce, sem interceptar durante edição inline de texto nem dentro da UI do Ajeito.
  - `FloatingHUD`: trilha `React:` com pílulas `data-react-comp-idx`, trilha `DOM:` e botões de salto (`⇧↵` / `↵`) com feedback via Toast.
  - Testes: `tests/react-breadcrumbs-jump.test.mjs` e `tests/inline-edit-dblclick.test.mjs`.
  - Verificado no navegador (React 18 dev e produção, Fragment, componente que renderiza `null`, fallback por `data-component` e DOM puro).
- **Correção (descoberta na verificação no navegador):** a edição de texto inline por duplo clique não abria. O `EventShield` bloqueava o `dblclick` antes do `SelectionEngine` (agora `selectionEngine.enable()` vem antes de `shield.enable()`), e o 2º clique rápido subia para o container pai (agora uma sequência de duplo clique no mesmo alvo, < 450ms, não sobe).
- **Bundler embutido zero-configuração e canal SSE bidirecional (Servidor HTTP & CLI Nativa):**
  - `scripts/ajeito-bundler.mjs`: compila `src-canvas/` em um IIFE único (type-stripping nativo do Node, ordenação topológica, validação de sintaxe via `vm` antes de gravar, cache por hash e `--watch`). O servidor serve `/ajeito-canvas.js` sempre atualizado, recompilando sob demanda quando as fontes são mais novas que o bundle.
  - Servidor: `GET /events?role=browser|cli|agent` (stream SSE com `handshake` e `ping`) e `POST /events` (broadcast filtrado por `target`). `POST /apply` agora também emite `apply` (cli/agent) e `apply-ack` (navegador). `/health` informa `sseClients`, `sseByRole`, `watchMode` e `lastBundleError`.
  - CLI: novos comandos `build [--watch]` e `emit <evento>`, além de `start --watch` (`AJEITO_WATCH=1`), que envia `reload` e `toast` ao navegador a cada recompilação.
  - Canvas: `sse-client.ts` com reconexão resiliente e pílula de status SSE na TopBar.
  - Testes: `tests/ajeito-bundler.test.mjs`, `tests/sse-server.test.mjs` e `tests/sse-rebuild-watch.test.mjs` (rebuild sob demanda e modo watch, rodando num clone temporário para não tocar no bundle versionado).
  - O `ExperimentalWarning` do `stripTypeScriptTypes` não polui mais o stderr do `build` e do servidor.
  - **Correção (bfcache):** `AjeitoSSEClient` agora fecha o `EventSource` no `pagehide` e reconecta no `pageshow` restaurado (`persisted`). Antes, o Chrome congelava a página no back/forward cache com o stream aberto e o servidor seguia contando um cliente fantasma em `/health`. Regressão em `tests/sse-client-bfcache.test.mjs`.
- **Correção:** o bundler passou a colapsar assinaturas `export function f(\n a,\n b\n)` em uma linha.
- **Botão de Auto-correção para 4.5:1 (WCAG AA):**
  - Botão interativo de 1 clique (`#ajeito-action-autofix-contrast` e `#ajeito-btn-autofix-color` com ícone de varinha mágica `AjeitoIcons.wand2`) no Floating HUD e no seletor de cores.
  - Algoritmo matemático `SessionStore.calculateAutoFixColor` que calcula o ajuste mínimo de luminosidade ($L$ no espaço HSL) preservando integralmente o matiz (Hue) e saturação da identidade visual.
  - Suporte à decisão direcional: escurece cores claras sobre fundos brancos/claros e clareia cores escuras sobre fundos escuros.
  - Idempotência: cores que já atendem a 4.5:1 são mantidas intactas.
  - Integração com a pilha de Undo (`Ctrl+Z`), permitindo desfazer a correção a qualquer momento.
  - Atualização em tempo real do badge de contraste WCAG para `AA 4.5:1` (ou superior) com ícone de sucesso verde.
- **Amostragem de Gradientes e Imagens na Auditoria WCAG 2.1:**
  - Extração e resolução precisa de fundos complexos via `SessionStore.resolveBackgroundSampling`:
    - **Gradientes CSS (`linear-gradient`, `radial-gradient`, `conic-gradient`):** Parser regex de paradas de cor com interpolação de pontos médios (50%) ao longo de todo o gradiente (`extractColorsFromCssString`).
    - **Imagens de Fundo e Tags `<img>`:** Detecção de camadas de imagem (`background-image: url(...)` ou elementos `<img>` sobrepostos) com amostragem em 5 coordenadas espaciais estratégicas via Canvas 2D offscreen (`sampleImageBackground`).
    - **Critério do Pior Caso (WCAG SC 1.4.3):** O contraste é avaliado em todos os pontos amostrados, reportando o menor ratio encontrado (`minContrastRatio`) e a cor do ponto mais crítico (`worstBackgroundHex`).
    - Pílula indicadora de amostragem (`.ajeito-wcag-type-tag`) no HUD com ícones vetoriais (`palette` e `image`).
    - O botão de auto-correção garante conformidade $\ge 4.5:1$ contra **todos** os pontos amostrados do gradiente ou imagem.

---

## [1.7.0] - 2026-11-12

### ✨ Adicionado
- **Réguas de Distância para os 4 Lados e Irmãos Estilo Figma (Top, Bottom, Left, Right):**
  - Réguas vermelhas tracejadas estilo Figma para todas as 4 direções (`.ajeito-distance-guide--top`, `.ajeito-distance-guide--bottom`, `.ajeito-distance-guide--left`, `.ajeito-distance-guide--right`) e badges em pixels (`.ajeito-distance-label`).
  - Medição simultânea para as 4 bordas do container pai (`distTop`, `distBottom`, `distLeft`, `distRight`).
  - Detecção geométrica inteligente de irmãos adjacentes nos eixos vertical e horizontal, priorizando a distância real entre as bordas dos elementos (`elRect.left - sibRect.right`, `sibRect.left - elRect.right`, etc.) sobre a distância até o container pai.
  - Caixa de destaque no irmão medido (`.ajeito-distance-sibling-box`).
  - Ativação instantânea das réguas segurando a tecla `Alt` (`keydown`/`keyup`) em qualquer elemento selecionado, replicando com perfeição a experiência do Figma.
- **Tradução Arquitetural de Nudge para Gap e Auto-Margin:**
  - Árvore de decisão heurística integrada no `SessionStore.recordNudgeOffset` e `DragEngine`:
    - **Auto-Margin:** Detecta empurrões para as extremidades em containers Flexbox (`ml-auto`, `mr-auto`, `mt-auto`, `mb-auto`) prevenindo margens fixas gigantescas (`ml-[340px]`).
    - **Gap no Container Pai:** Detecta afastamento proporcional em Flexbox e CSS Grid com múltiplos irmãos, traduzindo o deslocamento para `gap-*`, `gap-x-*` ou `gap-y-*` aplicado diretamente ao container pai.
    - **Margem Pontual:** Fallback para blocos individuais ou containers em fluxo normal (`mt-*`, `ml-*`).
  - Suporte no Nudge de teclado (setas direcionais) e Nudge de arraste com `Alt`.
  - Visualização de badge no `SelectionOverlay` (`dimPill`) e classes compiladas no Dev Mode do `FloatingHUD`.
  - Inferência em `inferTailwindIntent` para margens `auto` e propriedades `columnGap` / `rowGap`.

---

## [1.6.0] - 2026-11-12

### ✨ Adicionado
- **Animação Fluida FLIP (First, Last, Invert, Play) na Reordenação:**
  - Implementação completa do padrão FLIP (`SessionStore.animateFlip` e `DragEngine.animateFlip`) para transições fluidas e sem solavancos ao reordenar irmãos no DOM.
  - Medição de coordenadas iniciais (`First`), aplicação atômica de mutação no DOM (`Last`), cálculo de deltas espaciais e compensação geométrica instantânea com `transform: translate(dx, dy)` (`Invert`).
  - Execução de animação com aceleração por hardware GPU e curva de interpolação spring `cubic-bezier(0.2, 0, 0, 1)` a 60fps (`Play`), com limpeza rigorosa de estilos inline (`transform`, `transition`, `willChange`) no evento `transitionend` (com fallback timer de segurança).
  - Suporte bidirecional a FLIP: ativo tanto no drop do Smart Drag & Drop quanto ao desfazer ações com `Ctrl+Z` (`undoLastAction()`).
- **Suporte a Grid Quebrado (Flex-Wrap / Multi-Row CSS Grid / Masonry):**
  - Algoritmo de particionamento dinâmico em 2D por agrupamento de linhas (`LayoutRowGroup`): agrupa irmãos do container pai por proximidade vertical no layout.
  - Detecção precisa da linha ativa através da coordenada `clientY` do cursor, permitindo arrastar elementos entre diferentes linhas em grids responsivos quebrados.
  - Correção cirúrgica do cálculo de slots e índices (`targetSlot` e `candidateTargetIndex`) considerando `placeAfter` e a metade do item mais próximo (`centerX`), eliminando a limitação de 1D e bugs de reordenação em containers com `flex-wrap: wrap`.
  - Posicionamento da linha guia (`.ajeito-drop-line`) alinhado com o topo e altura reais do item na linha ativa do grid quebrado.
- **Detecção e Reordenação Inteligente de Coleções `.map()`:**
  - Reconhecimento automático de elementos gerados por `.map()` ou `v-for`, cruzando heurística DOM (`isLikelyListItem`) com chaves extraídas do React Fiber (`fiber.key`, `siblingKeys`).
  - Enriquecimento do contrato `ReorderLayoutAction`: inclui flags `isMapList: true`, `itemKey`, `siblingKeys` e instrução semântica orientada ao Agente (`suggestedAction` para reordenar o array de dados ao invés de duplicar nós JSX).
  - Feedback visual no Shadow DOM: indicador de drop luminoso em violeta Linear/Figma (`.ajeito-drop-line--map`) e pílula `.ajeito-drop-badge` exibindo `.map() #N`.
  - Notificação toast e visualização clara no Dev Mode do Floating HUD orientando a reordenação no código-fonte.

---

## [1.5.0] - 2026-11-12

### ✨ Adicionado
- **Pointer Lock API & Arraste Infinito nos Scrubber Inputs dos Labels:**
  - Trava e captura de cursor via Pointer Lock API (`requestPointerLock`) ao clicar e arrastar horizontalmente os rótulos dos Scrubber Inputs (`P` Padding, `R` Radius, `G` Gap, `S` Font Size) no Floating HUD.
  - Elimina a limitação de bordas da tela ou viewport do monitor: o usuário pode arrastar continuamente de forma infinita em qualquer direção acumulando deltas de hardware via `movementX`.
  - Liberação automática do ponteiro via `document.exitPointerLock` ao soltar o mouse (`mouseup`), pressionar `Escape` ou interrupção de foco (`pointerlockchange`).
  - Fallback gracioso transparente para deltas de `clientX` quando o ambiente ou iframe restringir o Pointer Lock.
  - Feedback visual no Shadow DOM com anel ativo (`.is-dragging`, `.ajeito-scrubber-field--dragging`, `.ajeito-scrubber-label--dragging`) e cursor `ew-resize`.
- **Aceleração com Teclas Modificadoras nos Scrubber Inputs:**
  - **`Shift` (10x Turbo):** Aceleração rápida estilo Figma (multiplicador 10x de avanço), permitindo percorrer intervalos grandes de padding, gap, raio e tamanho de texto em gestos mínimos.
  - **`Alt` (0.25x Precisão Fina):** Desaceleração cirúrgica para micro-ajustes pixel-a-pixel exatos, desacoplando do grid e marcando `exactValueRequested: true`.
  - **`Ctrl` / `Meta` (5x):** Aceleração secundária balanceada para telas intermediárias.
  - **`Shift + Ctrl / Meta` (100x Super-Turbo):** Multiplicador de escala ultra-rápida (100x) para componentes de layout amplo e tipografia de banners.
  - Realces visuais dinâmicos no rótulo durante o arraste: `.ajeito-scrubber-label--accelerated` (violeta `#a855f7`) e `.ajeito-scrubber-label--precision` (esmeralda `#10b981`).
- **Ajuste Uniforme nos 4 Lados Simultâneos nas Barras de Padding (`Alt + Shift`):**
  - Ao segurar as teclas `Alt + Shift` ao puxar qualquer uma das 4 barras internas violetas de Padding, o respiro é ajustado simultaneamente de forma uniforme em todos os 4 lados (`paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`).
  - Mapeamento automático de Tailwind Intent para classes utilitárias de shorthand global: `p-*` (ex: `p-4`, `p-6`, `p-8` e `p-[...px]`), evitando proliferação desnecessária de classes individuais.
  - Atualização visual síncrona do overlay sombreado violeta (`.ajeito-padding-shade`) e pílula de dimensão indicando `Padding (4 lados): Xpx (p-*)`.
  - Preserva compatibilidade total com o arraste individual (sem modificador) e simétrico em 2 lados opostos (`Alt` -> `py-*` / `px-*`).
- **Guarda contra Colapso de Conteúdo nas Barras de Padding (Content Collapse Guard):**
  - Monitoramento inteligente do espaço interno disponível calculando dinamicamente as dimensões dos filhos internos (`minChildW`, `minChildH`) e um limiar mínimo seguro de segurança de 16px.
  - Impede matematicamente que o usuário arraste o padding a ponto de colapsar a caixa de conteúdo interna a zero ou esmagar o texto e elementos filhos.
  - Clamping automático no teto seguro (`maxPad`), calculando a capacidade máxima permitida de acordo com o modo ativo (uniforme, simétrico ou individual).
  - Alerta visual em tempo real: exibe o badge `[guarda contra colapso]` na pílula e ativa a classe `.ajeito-gizmo-pill--guarded` com borda e tipografia âmbar/amarela em alto contraste.

---

## [1.4.0] - 2026-11-12

### ✨ Adicionado
- **Desacoplamento de Cantos Individuais (Alt) nas Alças de Border Radius:**
  - Ao segurar a tecla `Alt` ao arrastar qualquer uma das 4 alças circulares internas (`nw`, `ne`, `se`, `sw`), desacopla cirurgicamente apenas o canto manipulado (`borderTopLeftRadius`, `borderTopRightRadius`, `borderBottomRightRadius`, `borderBottomLeftRadius`).
  - Arraste normal sem `Alt` preserva a edição global uniforme de todos os cantos (`borderRadius`).
  - Insets e posicionamento geométrico calculados de forma independente para cada canto (`insetNW`, `insetNE`, `insetSE`, `insetSW`), adaptando-se a geometrias assimétricas.
  - Indicador visual no Shadow DOM (`.ajeito-radius-dot--decoupled`) com anel sutil para evidenciar cantos assimétricos.
  - Mapeamento Tailwind Intent para classes utilitárias de cantos: `rounded-tl-*`, `rounded-tr-*`, `rounded-br-*`, `rounded-bl-*` (em degraus clássicos `none`, `sm`, base, `md`, `lg`, `xl`, `2xl`, `3xl`, `full` e valores arbitrários).
- **Guarda de `overflow-hidden` nas Alças de Border Radius:**
  - **Guarda de Container:** Ao aplicar raio de borda em elementos containers com filhos e `overflow: visible`, assegura e registra automaticamente `overflow: hidden` (`overflow-hidden`) para que filhos ou imagens não vazem fora dos cantos arredondados, exibindo a tag `[overflow-hidden]` na pílula.
  - **Guarda de Clipping Ancestral:** Detecta containers ancestrais com `overflow: hidden/auto/scroll/clip`, ocultando as alças se o elemento ou pontos específicos caírem fora da área visível do container.
- **Compensação de Âncora nos Eixos Oeste e Norte (O/N):**
  - Ao arrastar as alças nos eixos Oeste (`w`, `nw`, `sw`) ou Norte (`n`, `nw`, `ne`), o lado oposto (Leste e Sul) agora permanece matematicamente travado na tela em tempo real estilo Figma e Webflow.
  - No fluxo normal do documento (*Document Flow*), calcula e aplica a contra-compensação via `marginLeft` e `marginTop`; em elementos com posicionamento absoluto/fixo, ajusta `left` e `top`.
  - Exibe a badge informativa `⚓ O`, `⚓ N` ou `⚓ ON` na pílula de dimensão (`.ajeito-dim-badge`) e registra os metadados em `geometryDiff.anchorCompensation`.
- **Trava de Proporção (Aspect Ratio Lock):**
  - Botão interativo de 1 clique diretamente na pílula de dimensão (`.ajeito-ratio-lock-btn`) com ícones vetoriais SVG inline (`AjeitoIcons.lock` / `unlock`).
  - Suporte à tecla modificadora `Shift` durante o redimensionamento de qualquer alça para trava instantânea da proporção original ($W/H$).
  - Suporte a redimensionamento proporcional harmônico em cantos (`nw`, `ne`, `se`, `sw`) e eixos direcionais (`e`, `w`, `n`, `s`), gravando `geometryDiff.aspectRatioLocked: true`.
- **Guards Responsivos (Proteção Mobile & Anti-Overflow):**
  - **Teto Responsivo:** Se a largura ultrapassar `340px` em componentes que não sejam átomos simples, infere automaticamente classes seguras para viewport mobile (`w-full max-w-[...px]`), evitando overflow horizontal em telas pequenas.
  - **Guarda de Altura em Containers:** Para moléculas, organismos e páginas, converte aumentos verticais em `minHeight` (`min-h-*`) em vez de travar uma altura rígida `height: ...;`, prevenindo corte de conteúdo ou vazamento de texto dinâmico.
  - Exibe alertas visuais em tempo real na pílula (`max-w guard` e `min-h`).
- **Suporte Nativo a CSS Grid (`col-span-*` e `row-span-*`):**
  - Reconhece automaticamente containers com `display: grid` ou `inline-grid` e lê a grade de faixas (`gridTemplateColumns` / `gridTemplateRows`).
  - Ao redimensionar horizontalmente dentro de um Grid, faz snap magnético nas colunas do container pai, aplicando `gridColumn: span X` ou `col-span-full` sem quebrar o alinhamento das outras linhas com larguras fixas em pixels.
  - Exibe badge dinâmico `col-X/total` no canvas com ícone SVG de grid.
  - Mantém bypass para modo exato em pixels quando o modo `exact-pixel` ou a tecla `Alt` for utilizada.
- **Suíte de Testes Automatizados de Geometria e Layout Pro:**
  - Adicionado `tests/resize-features.test.mjs` com 21 novos testes de regressão cobrindo compensação de âncora, trava de proporção, guards responsivos e suporte a grid (totalizando 140 testes 100% passando).

---

## [1.3.0] - 2026-11-12

### ✨ Adicionado
- **Arquitetura de Subordinação da Cascata CSS & HTML no HUD e SessionStore:**
  - Todas as propriedades de estilo (**Cores**, **Tipografia & Peso**, **Bordas & Raio**, **Espaçamento & Layout**) agora são estruturalmente **subordinadas ao comportamento e estado ativo** (`🟢 Padrão/Base`, `✨ :hover`, `🎯 :focus`, `📂 :open / :active`), refletindo fielmente a cascata do CSS/HTML.
  - **Novos Controles de Tipografia no HUD:** Presets rápidos de peso da fonte (`Regular 400`, `Médio 500`, `Semi 600`, `Bold 700`) e tamanho de fonte (`12`, `14`, `16`, `18`, `20`, `24px` + input numérico livre) com mapeamento automático no Tailwind (`font-medium`, `text-lg`, `hover:font-bold`, etc.).
  - **Novos Controles de Bordas no HUD:** Espessura da borda (`0`, `1px`, `2px`, `4px`), cor da borda via color picker e raio de arredondamento integrados com herança de cascata.
  - **Simulação e Live Preview de Estados no Canvas:** Ao alternar o estado alvo no HUD (ex: clicar em `✨ Hover` ou `🎯 Foco`), o elemento no canvas renderiza instantaneamente os estilos correspondentes daquele estado sem corromper o estado base.
  - **Consciência de Herança na Cascata:** Tags visuais indicando se cada grupo de propriedades é `Herdado da Base` ou `Sobrescrito em :hover/:focus`, acompanhadas de botões `↩ Herdar` para reverter sobrescritas pontuais com um único clique.
  - **Subordinação de Usabilidade & Responsividade:** Contextualização do breakpoint ativo (`📱 Mobile`, `💻 Desktop`) e recálculo da auditoria de contraste WCAG 2.1 especificamente para as cores do estado ativo na cascata.
  - **Suporte Hierárquico no Payload (`cascadeDiffs`):** Contrato retrocompatível em `schema.ts` preservando `styleDiff` e expondo o detalhamento completo por ramos de estado (`cascadeDiffs.default`, `cascadeDiffs.hover`, `cascadeDiffs.focus`, etc.).

### 🐛 Corrigido
- Corrigido o bug onde comportamentos e estados ficavam isolados em uma caixa separada no topo enquanto cores, espaçamento e raios permaneciam planos e desconectados do estado ativo.
- Corrigida a perda de estilos base ao editar variantes de hover ou foco (que anteriormente aplicavam inline styles indiscriminadamente sobre o elemento base).
- Adicionados testes automatizados cobrindo inferência de Tailwind para tipografia, bordas e subordinação de cascata (`tests/cascade-subordination.test.mjs`).

---

## [1.2.0] - 2026-11-12

### ✨ Adicionado
- **Descoberta Automática de Entrypoints em Subdiretórios (`prototype/`, `frontend/`, etc.):**
  - A CLI (`inject` e `clean`) agora busca recursivamente em subdiretórios comuns de primeiro nível (`prototype/`, `frontend/`, `client/`, `app/`, `web/`, `ui/`, `demo/`) se nenhum arquivo raiz for encontrado imediatamente, permitindo rodar `node scripts/ajeito-cli.mjs inject` na raiz de qualquer monorepo ou projeto particionado sem precisar passar o caminho manual.
- **Reconhecimento Abrangente de Estados Headless e Vanilla (`data-open`, `open`, ARIA):**
  - Detecção nativa do atributo `data-open="true"` (e `data-closed`), muito comum em gavetas, modais e componentes headless (como no protótipo TaxShield).
  - Reconhecimento automático do atributo booleano nativo `open` em elementos `<dialog>` e `<details>`.
  - Suporte semântico para roles `dialog` e `alertdialog` e tags `<details>` / `<summary>`, classificando-os como interativos, colapsíveis e focáveis com notas de impacto CSS correspondentes.
- **Nomenclatura Semântica de Fallback para HTML Puro:**
  - Elementos inspecionados em páginas sem Fiber ou Vue agora geram identificadores descritivos combinando tag e classe principal (ex: `button.btn`, `aside.drawer`, `a.rail-btn`), facilitando a localização precisa do elemento pela IA em projetos estáticos.
- **Diretrizes Especializadas de CSS Puro e Design Tokens no `SKILL.md`:**
  - Adicionado o **Passo 2.8**, instruindo o agente sobre como mapear alterações para CSS Custom Properties (`var(--...)`), classes BEM e folhas de estilo como `tokens.css` e `components.css`.
- **Suíte de Testes de Interoperabilidade e QA com Protótipo:**
  - 19 testes automatizados cobrindo recursos do protótipo, integridade de fontes e estilos, orquestração CLI em subpastas, semântica de regras e conformidade WCAG nos tokens.

### 🐛 Corrigido
- Removido ponto-e-vírgula e chave excedente que geravam erro de sintaxe em `src-canvas/core/session-store.ts`.
- Ajustada a regex de fontes no teste de QA para aceitar ordem arbitrária de atributos em tags `<link>`.
- Expandida a validação de casos fiscais para incluir o bucket `cadastro`.

---

## [1.1.0] - 2026-11-12

### ✨ Adicionado
- **Detecção de Comportamentos e Estados Interativos (`InteractiveStateTarget`):**
  - Reconhecimento automático de elementos com estados dinâmicos via DOM, ARIA e React Fiber (`onClick`, `onMouseEnter`, `onFocus`, `useState`, `useReducer`).
  - Suporte a variantes condicionais de estilo (`hover:`, `focus:`, `data-[state=open]:`) diretamente pelo Canvas e no mapeamento de Tailwind CSS.
  - Alerta consultivo de impacto CSS para componentes colapsíveis ou modais controlados por bibliotecas modernas (como Radix UI, Headless UI e Tailwind).
- **CLI com Atualização Forçada e Sincronização Flexível:**
  - Adicionada a flag `--force` (`-f`) ao comando `ajeito update` para permitir atualização limpa com `git fetch + reset --hard origin/main` em casos de divergência local.
  - Comandos de instalação universal `npx ajeito install` e auto-sincronização `npx ajeito update`.
- **Suíte de Testes e Interoperabilidade com Protótipo:**
  - Suíte de regressão cobrindo 96 testes automatizados (`tests/**/*.test.mjs`).
  - Validação de interoperabilidade e design tokens com protótipos de alta fidelidade (TaxShield).
- **Processo Formal de Versionamento Semântico e Documentação:**
  - Criação do `CHANGELOG.md` institucional e integração no fluxo da skill.

### 🔄 Modificado
- Refatoração do `FloatingHUD` para exibir a pílula de comportamento (`.ajeito-behavior-pill`) e o seletor de estado alvo.
- Otimização do script de injeção da CLI para suportar layouts Next.js 15, Vite, Remix, Astro e Vue sem deixar arquivos residuais no encerramento (`clean`).

---

## [1.0.0] - 2026-11-11

### ✨ Lançamento Inicial (MVP)
- **Canvas Visual Interativo no Localhost:**
  - Inspeção e seleção direta de elementos sem abrir o DevTools com proteção contra disparo de eventos nativos (`EventShield`).
  - 8 alças interativas de redimensionamento com snap magnético no Grid de 4pt/8pt (e modo livre com `Shift`).
  - Alças de border-radius e guias contextuais de padding.
  - Navegação na árvore DOM e hierarquia de nós React/Vue via `Alt + Scroll`.
- **Auditoria de Acessibilidade ao Vivo:**
  - Cálculo de contraste e luminância em tempo real com conformidade WCAG 2.1 (AA / AAA) e alertas consultivos.
- **Micro-Servidor Local Integrado (`http://localhost:4747`):**
  - Endpoints de saúde (`/health`), entrega de bundle (`/ajeito-canvas.js`), escuta bloqueante (`/wait`) e recebimento de edições (`/apply`).
- **Arquitetura Zero-Dependency:**
  - Bundle autocontido e isolado em Shadow DOM, compatível com React 16–19, Vue 3, Next.js, Vite e HTML puro.
