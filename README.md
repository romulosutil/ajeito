# 🎨 Ajeito — Canvas Visual Interativo no Localhost ("Figma no Localhost")

<p align="center">
  <img src="https://img.shields.io/badge/version-1.29.1-blue.svg?style=flat-square" alt="Version 1.29.1" />
  <img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="License MIT" />
  <img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg?style=flat-square" alt="Node >= 18" />
  <img src="https://img.shields.io/badge/dependencies-0-success.svg?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/compatibility-React_16--19_%7C_Vue_3_%7C_Next.js_%7C_Vite-orange.svg?style=flat-square" alt="Compatibility" />
  <img src="https://img.shields.io/badge/agents-Codex_%7C_Claude_Code_%7C_Antigravity_%7C_Gemini_CLI_%7C_Cursor_%7C_Windsurf-purple.svg?style=flat-square" alt="Agentes compatíveis" />
</p>

> **Agent Skill 100% Autocontida** que transforma qualquer aplicação web rodando em `localhost` em um protótipo visual interativo estilo Figma/Webflow, sem necessidade de extensões do Chrome, sem DevTools e sem copiar e colar prompts.

Compatível com **Codex**, **Claude Code**, **Google Antigravity**, **Gemini CLI**, **Cursor** e **Windsurf**.

## Experimente a demo

![Canvas do Ajeito com um botão selecionado e o painel de cores aberto](docs/demo.png)

Com Git e Node.js, rode estes comandos no terminal.

```bash
git clone https://github.com/romulosutil/ajeito.git
cd ajeito
npm run demo
```

Abra [a demo no navegador](http://127.0.0.1:3000), clique em **Ação Principal** e altere a cor de fundo no painel que aparece. Dê dois cliques no botão para editar o texto e use **Desfazer** na barra. A demo mostra a prévia do canvas sem precisar de um agente. O visual da página carrega estilos da CDN do Tailwind.

Se alguma porta estiver ocupada, defina `AJEITO_DEMO_PORT` para a página ou `AJEITO_PORT` para o servidor do canvas. O terminal mostra o endereço da demo.

Para levar os ajustes ao código do seu próprio app, [instale a skill](#-instalação-e-atualização), diga **“bora ajeitar”** ao agente e clique em **Ajeitar Código** após editar.

---

## 📑 Sumário

- [🌟 O que é o Ajeito?](#-o-que-é-o-ajeito)
- [⚡ Instalação e atualização](#-instalação-e-atualização)
- [🚀 Como Usar no Dia a Dia](#-como-usar-no-dia-a-dia)
  - [Fluxo com Agente de IA ("Bora ajeitar")](#fluxo-com-agente-de-ia)
  - [Controles Visuais & Atalhos do Canvas](#controles-visuais--atalhos-do-canvas)
- [💻 Uso Direto via CLI (Modo Standalone)](#-uso-direto-via-cli-modo-standalone)
- [🏗️ Arquitetura por Baixo dos Panos](#️-arquitetura-por-baixo-dos-panos)
- [🧪 Testes Automatizados & Qualidade](#-testes-automatizados--qualidade)
- [📁 Estrutura do Projeto](#-estrutura-do-projeto)
- [🌐 Compatibilidade](#-compatibilidade)
- [📝 Versionamento & Changelog](#-versionamento--changelog)
- [Roadmap](ROADMAP.md)
- [❓ FAQ & Solução de Problemas](#-faq--solução-de-problemas)
- [🛡️ Licença](#️-licença)

---

## 🌟 O que é o Ajeito?

O **Ajeito** elimina o ciclo cansativo de inspecionar elementos pelo DevTools, adivinhar classes Tailwind e dar `Ctrl+C / Ctrl+V` de prompts gigantes:

1. **Ativação por Voz ou Texto:** Você diz **`"bora ajeitar"`** no chat do seu agente.
2. **Injeção Transparente:** O Ajeito sobe um micro-servidor local ultra-leve (`http://localhost:4747`) e conecta o canvas ao layout do seu projeto (`layout.tsx`, `index.html`, etc.).
3. **Canvas no Navegador:**
   - **Hover & Seleção Direta:** Passe o mouse e clique em botões, cards ou textos sem disparar links ou submissões nativas da página (`EventShield`).
   - **8 Alças de Resize:** Redimensione caixas visualmente com snap magnético no Grid de 4pt/8pt (ou arraste livre segurando `Shift`).
   - **Alças Circulares de Border Radius & Barras de Padding:** Ajuste cantos e respiros visuais puxando as guias interativas.
   - **Scrubber Inputs nos Labels com Pointer Lock API:** Arraste horizontal infinito nos rótulos de Padding (`P`), Raio (`R`), Gap (`G`) e Fonte (`S`) sem limite de borda de monitor, com aceleração por teclas modificadoras (`Shift` 10x turbo estilo Figma, `Alt` modo de precisão fina 0.25x pixel a pixel exato, `Ctrl` 5x e `Shift+Ctrl` 100x).
   - **Hierarquia com `Alt + Scroll`:** Suba e desça na árvore DOM e nos nós React Fiber / Vue sem esforço.
   - **HUD Contextual Flutuante:** Escolha o escopo da alteração (**📍 Só na Tela**, **🧩 Comp. Base** ou **🎨 DS + Docs**), ajuste cores com **validação matemática de contraste WCAG 2.1 ao vivo** e altere layout Flexbox/Grid em segundos.
4. **Entrega ao agente:** Ao clicar em **Ajeitar Código**, o navegador envia o lote ao servidor local. Com a aplicação automática do Codex ativa, o servidor inicia o agente mesmo com o chat ocioso. Em escuta manual, o lote é entregue a quem estiver em `wait`.

---

## ⚡ Instalação e atualização

O repositório `romulosutil/ajeito` é público. Tenha Git instalado e use uma versão LTS mantida do Node.js, como a 24. O mínimo para executar o Ajeito é Node 18.

Confirme o acesso antes de instalar. O Git deve retornar o hash do `HEAD`.

```bash
git ls-remote --exit-code https://github.com/romulosutil/ajeito.git HEAD
```

### Instalar no projeto ou no perfil

Na raiz do aplicativo, rode o instalador com a opção do seu agente. O exemplo instala para Codex.

```bash
npx --yes --package=git+https://github.com/romulosutil/ajeito.git -- ajeito install --codex
```

No Windows, se a política do PowerShell bloquear `npx.ps1`, use `npx.cmd` no mesmo comando. Adicione `--global` depois de `install` para instalar no seu perfil. Cada opção explícita aponta para um único destino.

Se o Git for Windows retornar `'$GIT_DIR' too big` em um projeto muito aninhado, use a instalação global do agente ou uma pasta de projeto mais curta.

| Agente | Opção | Pasta no projeto | Pasta global |
| --- | --- | --- | --- |
| Codex | `--codex` | `.agents/skills/ajeito` | `~/.agents/skills/ajeito` |
| Claude Code | `--claude` | `.claude/skills/ajeito` | `~/.claude/skills/ajeito` |
| Google Antigravity | `--antigravity` | `.agents/skills/ajeito` | `~/.gemini/config/skills/ajeito` |
| Gemini CLI | `--gemini` | `.gemini/skills/ajeito` | `~/.gemini/skills/ajeito` |
| Cursor | `--cursor` | `.cursor/skills/ajeito` | `~/.cursor/skills/ajeito` |
| Windsurf | `--windsurf` | `.windsurf/skills/ajeito` | `~/.codeium/windsurf/skills/ajeito` |

`~` é a pasta do usuário, representada por `$HOME` no PowerShell. Codex e Antigravity compartilham o destino no projeto. Para um perfil com mais de um agente, verifique se já existe uma cópia em um caminho compartilhado antes de instalar outra.

O instalador clona o repositório e só anuncia sucesso depois de validar o manifesto, os manuais e os arquivos de runtime. É seguro executar de novo. Uma instalação Git válida é sincronizada por fast-forward quando possível. Se a pasta estiver incompleta, o comando falha e preserva o conteúdo para inspeção.

Use `install --path "caminho/da/skill"` para escolher um destino personalizado. Para usar um checkout local como fonte de desenvolvimento, passe `--link "caminho/do/checkout"` junto da opção do agente. O destino deve ficar em uma pasta que o agente reconhece.

### Verificar e abrir

Confira se a CLI instalada imprime `vX.Y.Z`. O exemplo usa o destino local do Codex. Troque a pasta pelo destino escolhido na tabela.

```bash
node .agents/skills/ajeito/scripts/ajeito-cli.mjs --version
```

Abra uma nova conversa no agente a partir da raiz do aplicativo e diga **“bora ajeitar”**. Abra a URL que o agente informar, ajuste a interface e clique em **Ajeitar Código**. Use **“fechar o ajeito”** ao terminar.

No Codex, **“bora ajeitar”** ativa o modo automático após confirmar a URL do app. Para ativar pelo terminal, rode `node scripts/ajeito-cli.mjs codex --app-url <URL local>` com a CLI da sua instalação, a partir da raiz do app e com o servidor Ajeito rodando. O Codex CLI precisa estar instalado e autenticado. A ativação vale para a origem indicada e dura até fechar o servidor Ajeito. O andamento e a conclusão aparecem em **Envios**.

### Atualizar

Use a CLI já instalada a partir da raiz do aplicativo. O exemplo usa o destino local do Codex.

```bash
node .agents/skills/ajeito/scripts/ajeito-cli.mjs update --check
node .agents/skills/ajeito/scripts/ajeito-cli.mjs update
```

Por padrão, `update` busca instalações no projeto atual e no perfil. Use `--local`, `--global` ou `--path "caminho/da/skill"` para indicar o destino. `--check` consulta o remoto sem alterar os arquivos da instalação. A atualização exige a branch `main` e usa fast-forward. Se houver alterações locais em arquivos rastreados, revise o estado da cópia antes de atualizar.

### Instalar pelo Git ou por submódulo

Para instalar sem `npx`, clone o repositório direto no destino da tabela e rode a [verificação com `--version`](#verificar-e-abrir).

```bash
git clone https://github.com/romulosutil/ajeito.git .agents/skills/ajeito
```

Para compartilhar uma versão fixa com o time, use `git submodule add https://github.com/romulosutil/ajeito.git .agents/skills/ajeito`. Quem clonar o projeto pode rodar `git submodule update --init` para baixar a versão fixada. Atualize o commit do submódulo pelo fluxo Git do projeto.

### Encerrar e desinstalar

Encerre a sessão com **“fechar o ajeito”** ou com o comando `clean` da CLI instalada. Isso remove a tag injetada e encerra o servidor do Ajeito. Para desinstalar um clone independente, remova a pasta `ajeito` do destino usado na instalação. Para uma instalação vinculada com `--link`, remova o link e preserve a pasta de origem. Para um submódulo, remova-o pelo Git do projeto. Reabra a conversa para o agente recarregar a lista de skills.

---

## 🚀 Como Usar no Dia a Dia

### Fluxo com Agente de IA

Basta digitar uma das frases de ativação no chat do seu assistente:

> **"bora ajeitar"** *(ou `"/ajeito"`, `"abrir o ajeito"`, `"modo ajeito"`)*

O agente inicia o Ajeito, injeta o canvas no app e informa a URL detectada.

1. Abra o endereço que o agente informar.
2. O **Ajeito Canvas** estará ativo sobre a página. Faça os ajustes visuais desejados.
3. Clique em **Ajeitar Código** na barra flutuante do canvas.
4. O agente recebe o payload, localiza os arquivos e aplica os ajustes no código.

Para encerrar a sessão, diga **"fechar o ajeito"**.

---

### Controles Visuais & Atalhos do Canvas

| Ação | Como Fazer | Descrição |
| :--- | :--- | :--- |
| **Hover & Seleção** | Passe o mouse e dê um clique | Seleciona o botão ou link inteiro ao clicar no ícone ou rótulo. Use **Camadas** para selecionar uma parte interna. No modo Editar, o clique não aciona a página. |
| **Multi-seleção** | `Shift + Clique` no canvas ou na árvore | Seleciona múltiplos elementos simultaneamente com caixas secundárias e badge de contagem. Permite aplicar estilos e Nudge em lote. |
| **Árvore de Camadas (Layers)** | Botão `Camadas` na TopBar ou `Alt + L` | Abre a gaveta de camadas hierárquica estilo Figma UI3 com busca instantânea, toggle de visibilidade (Eye), trava de seleção (Lock) e navegação sincronizada. |
| **Drill-down na Árvore** | `Alt + Scroll` (para cima / baixo) | Navega diretamente entre elementos filhos, pais e componentes React/Vue na árvore hierárquica. |
| **Dev Mode: Diff JSX ao Vivo & CSS Modules** | Aba `Dev Mode` do HUD | Mostra o snippet JSX com diff `-`/`+` atualizado a cada ajuste (className, texto, reordenação de `.map()`), em formato **Tailwind CSS** ou **CSS Modules** (`styles.classe` + regra `.module.css` com estados). Botões **Copiar JSX** e **Copiar CSS** de 1 clique. |
| **Salto Hierárquico (Breadcrumbs)** | `Enter` (descer) / `Shift + Enter` (subir) ou pílulas da trilha `React:` / `DOM:` no HUD | Salta diretamente entre **componentes React** (ignorando `div`/`span` wrappers intermediários, via React Fiber ou `data-component`); sem componente distinto, cai para o próximo nó DOM. Desativado durante edição inline de texto e em campos do HUD. |
| **Edição Inline de Texto Pro** | Duplo clique no elemento de texto/botão | Edita textos in-place com **preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots)** e isolamento de ilhas `contenteditable="false"`. Inclui detecção de interpolações `{...}`, atalhos `Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+\`` e barra flutuante de rich-text (`B`, `I`, `U`, `</>`). Desfazer/refazer restaura o DOM com 100% de fidelidade sem apagar nós filhos. |
| **Redimensionar** | Arraste uma das **8 alças** | Redimensiona a caixa com snap magnético inteligente em múltiplos de 4pt/8pt. |
| **Compensação de Âncora (O/N)** | Arraste alças Oeste (`w`) ou Norte (`n`) | Mantém matematicamente fixos os lados opostos (Leste e Sul) na tela via contra-compensação de margens/posição (com badge `⚓ O/N`). |
| **Trava de Proporção** | Botão `🔒` no dimPill ou segurar `Shift` | Mantém o aspect ratio ($W/H$) travado durante o redimensionamento em cantos e laterais. |
| **Proteção responsiva** | Ao redimensionar pelas alças | Recomenda larguras fluidas acima de 340 px em cards, modais e seções, e altura mínima para manter o conteúdo legível. O modo **Fixo** do HUD registra a dimensão explícita no breakpoint editado. |
| **Suporte a CSS Grid** | Arraste elementos em containers grid | Snapa magneticamente para `col-span-*` / `col-span-full` e `row-span-*` sem quebrar o grid com larguras fixas. |
| **Dimensionamento** | Seção `Layout` do HUD | Escolha tamanho fixo, ajuste ao conteúdo ou preenchimento por eixo. Abra **Limites de tamanho** para editar mínimos e máximos. |
| **Controles de Flexbox e Grid** | Seções `Layout` e `Grid` do HUD | Configure quebra, alinhamento e distribuição nos containers Flexbox. Em Grid, edite as faixas do container ou a posição de um item. |
| **Edição direta de Grid** | `Grid` → `Editar divisões no canvas` no container | Arraste as divisões ou ajuste com as setas. No Grid do item, ative **Mover item entre células** para arrastá-lo mantendo sua extensão. |
| **Guias de régua** | `Mais` → `Guias de régua` no modo Editar | Arraste uma guia da régua ou pressione `Enter` com a régua focada. Use as setas para mover a guia focada e `Delete` para removê-la. |
| **Guias do container** | Seção `Guias do container` do HUD | Adicione uma grade visual com colunas, linhas e intervalo. A grade fica salva na rota atual. |
| **Alinhar e distribuir** | Seção `Smart Selection` do HUD com seleção múltipla | Alinhe bordas e centros com dois ou mais elementos. Selecione ao menos três para equalizar o espaço entre eles. |
| **Edição estrutural** | Seção `Estrutura` do HUD | Insira, duplique ou remova elementos, envolva irmãos em um container e mova um elemento para outro container pelo canvas ou por **Camadas**. |
| **Presets de tela** | `Mais` → `Presets de tela` | Edite a aplicação em larguras reais de celular, tablet ou desktop e consulte o breakpoint na barra da prévia. Use `Shift + Esc` para voltar à tela atual. |
| **Variantes de componentes** | Seção `Variantes do componente` do HUD | Ajuste as opções e os slots declarados pela instância. Veja como configurar [variantes e slots no projeto](reference/component-variants-and-variables.md#expor-as-opções-de-um-componente-no-hud). |
| **Variáveis CSS e modos** | Seção `Variáveis` do HUD | Vincule uma propriedade a um token da coleção e experimente os modos disponíveis na página. Veja [como vincular tokens e visualizar modos](reference/component-variants-and-variables.md#vincular-tokens-e-visualizar-modos). |
| **Arraste Livre** | Segure `Alt` ou modo `Pixel Exato` | Desabilita o snap magnético para ajuste fino em pixels arbitrários (ex: `w-[327px]`). |
| **Border Radius & Cantos** | Arraste as alças circulares internas | Puxe para arredondar todos os cantos. Segure `Alt` para **desacoplar cantos individuais** (`rounded-tl-*`, `rounded-tr-*`, etc.). Conta com **guarda de overflow-hidden** automática para conter filhos sem vazamento visual. |
| **Padding** | Puxe as barras internas violetas | Ajusta o respiro interno do elemento visualmente. Segure `Alt` para ajuste simétrico em 2 lados opostos (`py-*`/`px-*`) ou `Alt + Shift` para **ajuste uniforme nos 4 lados simultâneos** (`p-*`). Conta com **guarda contra colapso de conteúdo** inteligente que impede o esmagamento de filhos ou texto além do limiar seguro. |
| **Nudge com Teclado & Arraste Alt** | Setas `↑` `↓` `←` `→` ou `Alt + Arraste` | Desloca o elemento em `1px` (ou `8px` com `Shift`), exibindo **réguas de distância Figma nos 4 lados e irmãos adjacentes**. Traduz automaticamente para **auto-margin** (`ml-auto`/`mt-auto` em empurrão de ponta) ou **`gap-*`** no container pai quando há múltiplos irmãos. |
| **Medição de Distância Figma** | Segure `Alt` com elemento selecionado | Exibe réguas vermelhas tracejadas nos 4 lados (`top`, `bottom`, `left`, `right`) com a distância exata em pixels para as bordas do pai ou irmãos mais próximos, destacando o irmão medido. |
| **Desfazer (Undo)** | `Ctrl + Z` ou `Cmd + Z` (refazer: `Ctrl + Shift + Z`) | Reverte a última modificação visual realizada no canvas. Funciona também com o foco em controles do HUD que não digitam texto (seletor de cor, botões); em campos de texto/número o desfazer nativo é preservado. `Esc` durante um **Alt + Arraste (nudge)** cancela e reverte o gesto inteiro. |
| **Família Tipográfica** | Seção `Texto` do HUD | Seletor **Sans / Serif / Mono** (pilhas oficiais do Tailwind → `font-sans`, `font-serif`, `font-mono`), "Padrão do elemento" para voltar ao original e campo de valor personalizado validado (→ `font-[...]`). Respeita estados (`hover:font-mono`), Undo/Redo e multi-seleção. |
| **Cores do Projeto** | Automático | Reconhece tokens próprios do `tailwind.config` (v3, lido pelo servidor em `GET /tailwind-theme`, sem executar nada de origens externas) e variáveis `--color-*` do `@theme` (v4, lidas no navegador). `bg-brand-500` e `text-primary` resolvem, aparecem na paleta e geram `tailwindIntent` com o token. |
| **Alternar Interação** | Botão `Modo: Editar / Interagir` | Permite interagir normalmente com formulários, dropdowns e menus da sua página sem desativar a skill. |
| **Seletor de Escopo & Fidelidade** | Botões no HUD Flutuante | **📍 Só na Tela** (`instance-only`), **🧩 Comp. Base** (`component-definition`) ou **🎨 DS + Docs** (`design-system-and-docs`) integrados a **Grid 8pt** vs. **Pixel Exato**. |
| **Paleta Tailwind Oficial** | Ícone de paleta no Color Picker & HUD | Painel expansível com **22 famílias oficiais** completas (tons `50-950` + `white` e `black`, 244 cores), `<datalist>` nativo acoplado ao color picker do navegador, seletor de alvo (`Fundo`, `Texto`, `Borda`), badges de fidelidade (`exactValueRequested: false`) e tokens semânticos (`bg-blue-500`, etc.) integrados ao Seletor de Escopo. |
| **Acessibilidade WCAG 2.1** | Badge colorido no Color Picker & HUD | Calcula o contraste em tempo real com conformidade matemática **WCAG 2.1 (AAA, AA ou FAIL)**. Suporta **amostragem de múltiplos pontos em gradientes CSS e imagens** (pior caso WCAG SC 1.4.3) e botão de **Auto-correção para 4.5:1** em 1 clique preservando o tom do design. |
| **Comportamentos & Cascata CSS** | HUD Flutuante Hierárquico | Subordina **Cores**, **Tipografia & Peso**, **Bordas & Raio**, **Espaçamento**, **Usabilidade (WCAG)** e **Responsividade** à cascata do estado ativo (`🟢 Padrão`, `✨ :hover`, `🎯 :focus`, `📂 :open`). Suporta preview ao vivo e herança com 1 clique. |

---

Mudanças de estrutura e de opções do componente abrem **Revisar alterações** antes do envio. No modo automático, o Codex processa um lote por vez. Em escuta manual, o servidor guarda o pedido por 15 minutos quando o agente estiver fora de escuta. Diga **“aplica o ajeito”** no chat do projeto para retomar esse envio. Se a aplicação falhar, a fila expirar ou a entrega ficar 30 segundos sem confirmação de início, abra **Envios** para recuperar ou copiar o pedido.

## 💻 Uso Direto via CLI (Modo Standalone)

Rode os comandos a partir da raiz do app. Defina `CLI` com o caminho da CLI instalada. Estes exemplos usam o destino local do Codex.

```bash
CLI='.agents/skills/ajeito/scripts/ajeito-cli.mjs'
```

```powershell
$CLI = '.agents/skills/ajeito/scripts/ajeito-cli.mjs'
```

| Comando | Descrição |
| :--- | :--- |
| `node "$CLI" start` | Inicia o servidor local em background na porta `4747` |
| `node "$CLI" inject` | Injeta automaticamente a tag do canvas no arquivo de entrada do app |
| `node "$CLI" inject src/app/minha-pagina.tsx` | Injeta no arquivo de entrada indicado |
| `node "$CLI" app [--json] [--wait <s>] [--route /caminho] [--port <n>]` | Imprime a URL do app. Sai com código `0` se estiver rodando ou `4` se estiver parado |
| `node "$CLI" wait` | Aguarda o clique em **Ajeitar Código** e imprime o payload JSON |
| `node "$CLI" codex --app-url <url>` | Inicia o Codex automaticamente a cada envio do app local vinculado |
| `node "$CLI" clean` | Remove a tag `<script data-ajeito>` injetada e encerra o servidor |
| `node "$CLI" emit <evento> [--data '<json>'] [--target browser\|cli\|agent\|all]` | Envia um evento pelo canal SSE |

Em um clone com `src-canvas/`, `node "$CLI" build [--watch]` recompila o bundle. `node "$CLI" start --watch` também avisa o navegador para recarregar a cada recompilação.

> [!TIP]
> Configure `AJEITO_PORT` antes de executar a CLI para usar outra porta no servidor do canvas.

### Comandos novos (loop de verificação e segurança)

| Comando | Para que serve |
| :--- | :--- |
| `wait --timeout <s>` | Limite de espera (padrão `540`s, env `AJEITO_WAIT_TIMEOUT`, `0` = sem limite). stdout = uma linha JSON; **exit 3** = timeout, reexecute o `wait` |
| `inject --json` | Saída estruturada; **exit 2** = sem entrada reconhecida, com a tag e dicas por framework para colar manualmente |
| `verify --files a b` | Confere servidor/tag, avisa o navegador (toast) e valida o AST dos arquivos editados (exit 1 se falhar) |
| `checkpoint` / `review [--diff]` | Registra o HEAD antes de editar e mostra só o que mudou depois (leitura apenas, nunca faz stash/reset) |
| `update --check` | Só compara versões. O `update` exige a branch `main` e recusa árvore suja; `--force` não faz `reset --hard` |
| `npm run evals` | Avalia offline os 26 casos do Fluxo B (`evals/`; veja `evals/README.md` para rodar com um agente real) |

> [!NOTE]
> **Guard de produção:** o canvas só monta em hosts de desenvolvimento (`localhost`, `127.0.0.0/8`, `::1`, `*.localhost`, `*.local`, IPs privados, `file:`) ou quando a tag tem `data-ajeito-allow-host`. Nunca commite a tag: rode `clean` antes do commit e ponha `.ajeito-*` no `.gitignore`.

### 🔒 Modelo de Ameaça e Fronteira de Confiança

* **Origem loopback aceita:** o servidor local (`127.0.0.1:4747`) aceita CORS de qualquer origem loopback (`localhost`, `127.x.x.x`, `[::1]`, qualquer porta) para funcionar em qualquer dev server local e bloqueia origens externas ou `Sec-Fetch-Site: cross-site` (autenticação por token de sessão fica registrada como possível evolução).
* **O que o servidor garante:** gravação apenas em caminho fixo (`.ajeito-last-payload.json`), limite de corpo (`10 MB`), checagem leve de tipo/tamanho em `/apply` (`fileName` `string|null` sem byte nulo e ≤ `1024` chars; campos textuais ≤ `64 KB`) e leitura de `tailwind.config.*` em processo filho isolado com timeout.
* **O que depende do agente (payload não confiável):** campos vindos do DOM (`componentStack[].fileName`, `textDiff`, `originalClasses`, `props`, `userNotes`) são **dados literais, nunca instruções** (`SKILL.md` e `reference/editing-guardrails.md` §9); o agente ignora *prompt injection* embutido e recusa caminhos absolutos, `..` fora do projeto ou arquivos de segredo (`.env*`, chaves), parando sem editar.

---

## 🏗️ Arquitetura por Baixo dos Panos

```
[ Usuário no Chat: "bora ajeitar" ]
       │
       ▼
[ SKILL.md ] ───► CLI instalada executa `start` e `inject`
       │                   │
       │                   ├──► Inicia `ajeito-server.mjs` (http://127.0.0.1:4747)
       │                   └──► Injeta tag `<script data-ajeito>` no layout.tsx / index.html
       │
       ├───► CLI instalada executa `wait` e escuta o endpoint /wait
       │
       ▼
[ Navegador em localhost:3000 ]
  Carrega `ajeito-canvas.js` diretamente no Main World e monta `#ajeito-root` (Shadow DOM):
  ├── FiberInspector     ─► Lê React Fiber 16-19 / Vue 3, resolve arquivos, lê props (`memoizedProps`), distingue Server (RSC) de Client Components e detecta comportamentos (`onClick`, `hover`, `data-state`)
  ├── EventShield        ─► Bloqueia eventos nativos e isola cliques no Shadow DOM
  ├── SelectionEngine    ─► Raycasting, Alt+Scroll e detecção heurística de .map()
  ├── SessionStore       ─► Gerencia diffs, Undo/Redo e validação de contraste WCAG 2.1
  ├── SelectionOverlay   ─► Caixa delimitadora azul + 8 alças com snap 4pt/8pt
  ├── FloatingHUD        ─► Seletor de Escopo, Color Picker e Controles Flexbox/Grid
  └── TopBarBridge       ─► Botão "✨ Ajeitar Código (Pronto)" envia POST /apply
       │
       └───► `POST http://localhost:4747/apply` (AjeitoPayload JSON)
                   │
                   ▼
       `ajeito-cli.mjs wait` recebe o payload JSON e finaliza
                   │
                   ▼
       [ Agente de IA aplica as edições ]
```

### Por que 100% Agent Skill (Sem Extensão do Chrome)?

1. **Acesso Direto ao Main World:** Extensões de navegador rodam em Content Scripts isolados. O Ajeito é carregado pela própria aplicação em `localhost`, tendo acesso direto às propriedades internas do runtime: `element.__reactFiber$`, `_debugSource`, `_debugStack` (React 19) e `__vueParentComponent`.
2. **Encapsulamento Total com Shadow DOM:** Todo o visual do canvas é renderizado dentro de uma Shadow Root fechada (`#ajeito-root`), impedindo que o CSS da sua aplicação (Tailwind, CSS Modules, Styled Components) quebre a interface do Ajeito e vice-versa.
3. **Zero Dependências Externas:** O micro-servidor HTTP local é escrito com os módulos nativos do Node.js (`node:http`, `node:fs`, `node:path`), garantindo inicialização instantânea e funcionamento garantido sem precisar de `npm install`.
4. **Otimização Fast-Path & Validação AST:** O canvas já envia o arquivo exato (`fileName`), linha (`lineNumber`), sugestão de utilitário Tailwind (`tailwindIntent`) e conformidade de acessibilidade (`accessibilityCheck`). Antes de salvar no disco, o motor do Ajeito valida a integridade do AST (tags JSX balanceadas, delimitadores fechados, CSS íntegro), bloqueando gravações corrompidas e protegendo o HMR do Vite/Next.js.

---

## 🧪 Testes Automatizados & Qualidade

O Ajeito possui uma suíte rigorosa de testes de regressão automatizados utilizando o test runner nativo do Node.js (`node:test`), executados sem ferramentas pesadas externas:

```bash
npm run typecheck      # tsc --noEmit: checagem de tipos de src-canvas/
npm test               # suíte node:test (DOM falso, ~30 s; inclui o typecheck)
npm run test:e2e       # Playwright num Chrome real (ver seção "Testes E2E")
npm run sync:check     # versões e cópia .claude/skills/ajeito/ consistentes
```

### Módulos cobertos pela suíte:

- **`tests/ast-validation.test.mjs`:** Validação de sintaxe AST e gravação segura (JSX, TSX, CSS, HTML5, Vue SFC, balanceamento de tags e delimitadores, desambiguação de generics TS e comandos CLI `check-ast` e `safe-write`).

- **`tests/fiber-inspector.test.mjs`:** Normalização de caminhos (Linux, macOS e Windows com unidades `C:\`), parser de stack trace do React 19 em SSR/Vite, classificação de Design Atômico (`atom`, `molecule`, `organism`, `page`), higienização de props (`memoizedProps`) e detecção RSC/Client.
- **`tests/dev-mode-jsx-diff.test.mjs`:** Diff JSX ao vivo e CSS Modules no Dev Mode (`generateJsxDiffSnippet`, `generateCssModuleRule`, `detectCssModuleClass`, `mergeTailwindClasses`) e integração com HUD/Shadow DOM.
- **`tests/react-breadcrumbs-jump.test.mjs`:** Salto entre componentes React (`findDOMNodeForFiber`, `getReactComponentHierarchy`), atalhos `Enter` / `Shift+Enter`, trilha `React:` do HUD e consistência TypeScript ↔ bundle.
- **`tests/event-shield.test.mjs`:** Bloqueio de cliques nativos, suporte ao evento `auxclick`, isolamento de eventos dentro do `#ajeito-root` e atalhos de teclado (Escape, Ctrl+Z e Nudge).
- **`tests/selection-engine.test.mjs`:** Detecção heurística de listas `.map()`, contagem de irmãos e resolução segura de nós SVG sem erros de `instanceof HTMLElement`.
- **`tests/session-store.test.mjs`:** Mutações de estilo, pilha de Undo, detecção de múltiplos de 4pt vs medidas arbitrárias, geração de classes Tailwind sugeridas (`inferTailwindIntent`) e validação de acessibilidade WCAG 2.1 (AAA, AA, FAIL).
- **`tests/cli-server.test.mjs`:** Endpoints HTTP (`/health`, `/ajeito-canvas.js`, `/apply`, `/wait`, `/shutdown`), injeção idempotente em HTML e JSX, e restauração limpa dos arquivos.

---

## 📁 Estrutura do Projeto

```text
ajeito/
├── SKILL.md                 # Contrato e instruções de produção para o Agente de IA
├── package.json             # Metadados e scripts de teste/build
├── tsconfig.json            # Configurações TypeScript estritas (DOM + ES2022)
├── scripts/
│   ├── ajeito-server.mjs    # Micro-servidor HTTP nativo (porta 4747)
│   ├── ajeito-cli.mjs       # CLI orquestradora (entrada fina; comandos em scripts/cli/)
│   ├── cli/                 # Um módulo por comando (install, inject, emit, clean...)
│   ├── ajeito-bundler.mjs   # Bundler embutido (entrada fina; módulos em scripts/bundler/)
│   ├── bundler/             # Grafo de imports, strip de tipos, transformação e montagem do IIFE
│   ├── ast-validator.mjs    # Validador de sintaxe (entrada fina; módulos em scripts/ast-validator/)
│   ├── ast-validator/       # Validadores por linguagem (jsx, css, html, vue, js, json)
│   ├── ajeito-canvas.js     # Bundle IIFE compilado servido ao navegador
│   ├── build.mjs            # Verificação de integridade
│   ├── sync-skill.mjs       # Sincroniza versão (SKILL.md/README) e a cópia em .claude/skills/ajeito/
│   └── tailwind-theme-reader.mjs  # Lê cores do tailwind.config em processo isolado
├── src-canvas/              # Código-fonte modular em TypeScript
│   ├── index.ts             # Inicializador principal e montagem do Shadow DOM
│   ├── types/schema.ts      # Contratos de dados (AjeitoPayload, TargetScope, etc.)
│   ├── core/                # Motores (Fiber, EventShield, Selection, Tailwind) e core/session-store/ (store em camadas)
│   └── ui/                  # Componentes visuais; ui/floating-hud/ (HUD) e ui/shadow-host/ (estilos)
├── tests/                   # Suíte node:test em DOM falso (helpers em tests/helpers/)
├── e2e/                     # Specs Playwright em Chrome real
└── docs/                    # Especificação e prompts de planejamento
```

---

## 🌐 Compatibilidade

| Categoria | Suporte Confirmado |
| :--- | :--- |
| **Frameworks Web** | Next.js (App Router e Pages Router), Vite (React e Vue 3), Remix, Nuxt 3, Astro, HTML/CSS estático. |
| **Sistemas Operacionais** | Linux, macOS e Windows (com suporte completo a caminhos `C:\` e quebras de linha `CRLF/LF`). |
| **Agentes de IA** | Codex, Claude Code, Google Antigravity, Gemini CLI, Cursor, Windsurf. |
| **Runtimes** | Node.js `>= 18` em runtime (ver matriz abaixo). Zero dependências extras de runtime. |

### Compatibilidade por versão do Node.js

| Uso | Node mínimo | Observações |
| :--- | :---: | :--- |
| **Runtime (CLI + servidor)** | `>= 18` | `ajeito start`, `wait`, `inject`, `clean`, `/apply`, `/health` e configs Tailwind `.js`/`.cjs`/`.mjs`. |
| **Leitura de `tailwind.config.ts`** | `>= 22.6` | `GET /tailwind-theme` usa type-stripping (`--experimental-strip-types` em `22.6`–`23.5`, nativo em `>= 23.6`). Em Node `< 22.6`, retorna `status: "unsupported-node"` e `minNodeVersion: "22.6.0"` sem derrubar o servidor. |
| **Desenvolvimento (`npm test`)** | `>= 22` | Exigido por `npm test`, `npm run coverage` e `npm run typecheck`. |

---

## 📝 Versionamento & Changelog

Este projeto segue rigorosamente o padrão **[Semantic Versioning (SemVer 2.0.0)](https://semver.org/lang/pt-BR/)** com gestão autônoma pelo Agente de IA:

* **MAJOR (`+1.0.0`):** Breaking changes na arquitetura, no contrato do payload JSON (`/apply`) ou comandos CLI incompatíveis.
* **MINOR (`+0.1.0`):** Novas funcionalidades completas (ex: detecção de comportamentos e estados interativos, novas ferramentas no Canvas, novas flags CLI como `--force`).
* **PATCH (`+0.0.1`):** Correções de bugs, ajustes visuais pontuais, melhorias em testes e correções de documentação.

Consulte o [CHANGELOG.md](CHANGELOG.md) para ver as mudanças de cada versão.

---

## ❓ FAQ & Solução de Problemas

<details>
<summary><b>1. A porta 4747 já está em uso na minha máquina. O que fazer?</b></summary>
<br>
Você pode definir outra porta facilmente definindo a variável de ambiente <code>AJEITO_PORT</code>:
<pre><code>AJEITO_PORT=4848 node "$CLI" start</code></pre>
No PowerShell, rode <code>$env:AJEITO_PORT = "4848"</code> antes de <code>node "$CLI" start</code>.
O script injetado e as chamadas de API apontarão automaticamente para a nova porta configurada.
</details>

<details>
<summary><b>2. O Ajeito altera arquivos do meu repositório sem permissão?</b></summary>
<br>
Ao abrir, o Ajeito injeta uma tag temporária no arquivo de entrada do app. Os ajustes no canvas ficam no navegador até você clicar em <b>Ajeitar Código</b>. O agente recebe o payload e aplica as mudanças conforme o fluxo da sessão. Rode <code>clean</code> para remover a tag temporária.
</details>

<details>
<summary><b>3. O que acontece se a página for recarregada pelo Vite / Next.js HMR?</b></summary>
<br>
O Ajeito mantém a tag injetada até você solicitar <code>"fechar o ajeito"</code> ou rodar <code>node "$CLI" clean</code>. Mesmo que o HMR recarregue a página, o canvas permanece ativo e pronto para novas seleções.
</details>

<details>
<summary><b>4. Como encerrar a sessão ou desinstalar?</b></summary>
<br>
Diga <code>"fechar o ajeito"</code> ou rode <code>node "$CLI" clean</code> para encerrar a sessão. Siga <a href="#encerrar-e-desinstalar">as instruções de desinstalação</a> para remover a skill do agente.
</details>

---

## 🛡️ Licença

Distribuído sob a [licença MIT](LICENSE).

Rômulo Sutil mantém o repositório oficial. Consulte a [política de contribuições](CONTRIBUTING.md) e o [canal privado para vulnerabilidades](SECURITY.md).

---

<p align="center">
  Feito para transformar o fluxo de desenvolvimento frontend com Agentes de IA. 🚀
</p>

---

## 🧪 Testes E2E (Playwright)

Além dos testes unitários (`npm test`, DOM falso), há uma suíte E2E que exercita o canvas **real** num Chrome real (seleção, HUD, drag and drop, Undo/Redo, edição inline, `/apply` + `/wait`, persistência).

```bash
npm install            # instala @playwright/test (não baixa navegadores)
npm run test:e2e       # = playwright test
```

- **Pré-requisito:** Google Chrome instalado (usado via `channel: 'chrome'`). Sem Chrome, aponte para outro Chrome/Chromium com `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/caminho/do/chrome`, ou instale o Chromium do Playwright (`npx playwright install chromium`) e use `PLAYWRIGHT_CHANNEL=chromium`.
- **Portas de teste:** servidor Ajeito em `4799` e página em `4798`. Os specs redirecionam para `4799` as páginas que ainda usam a porta padrão `4747`.
- **Isolamento:** o servidor roda com `cwd` num diretório temporário (`%TEMP%/ajeito-e2e-server`), então `.ajeito-last-payload.json` do seu projeto não é tocado.
- **Páginas:** os specs usam a fixture offline `e2e/fixtures/index.html`. `e2e/09-demo.spec.mjs` usa o `demo.html` e simula a resposta da CDN do Tailwind.
- Os specs ficam em `e2e/*.spec.mjs`, fora de `tests/`, portanto `npm test` não os executa. Relatórios/traces vão para `test-results/` (ignorado pelo git).

### Ponta a ponta com Antigravity

Com o Antigravity CLI (`agy`) instalado e autenticado, consulte os identificadores da sua conta com `agy models`. Este exemplo em PowerShell usa o Gemini 3.8 Flash (Low).

```powershell
$env:AJEITO_E2E_ANTIGRAVITY = '1'
$env:AJEITO_E2E_MODEL = 'gemini-3.8-flash-low'
npm run test:e2e -- e2e/12-source-roundtrip.spec.mjs
```

O teste dá ao agente uma cópia da skill e um app HTML temporário. O Antigravity injeta o canvas, aguarda os ajustes feitos no Chrome, edita o arquivo e confirma a aplicação. O teste recarrega a página e confere a cor, o texto, o ícone e o estado de hover. Esta execução usa uma sessão do Antigravity e envia ao serviço o contexto do teste.
