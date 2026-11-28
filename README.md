# 🎨 Ajeito — Canvas Visual Interativo no Localhost ("Figma no Localhost")

<p align="center">
  <img src="https://img.shields.io/badge/version-1.24.3-blue.svg?style=flat-square" alt="Version 1.24.3" />
  <img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="License MIT" />
  <img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg?style=flat-square" alt="Node >= 18" />
  <img src="https://img.shields.io/badge/dependencies-0-success.svg?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/compatibility-React_16--19_%7C_Vue_3_%7C_Next.js_%7C_Vite-orange.svg?style=flat-square" alt="Compatibility" />
  <img src="https://img.shields.io/badge/agents-Claude_Code_%7C_Antigravity_%7C_Cursor_%7C_Windsurf-purple.svg?style=flat-square" alt="Supported Agents" />
</p>

> **Agent Skill 100% Autocontida** que transforma qualquer aplicação web rodando em `localhost` em um protótipo visual interativo estilo Figma/Webflow, sem necessidade de extensões do Chrome, sem DevTools e sem copiar e colar prompts.

Compatível com **Claude Code**, **Google Antigravity**, **Gemini CLI**, **Cursor** e **Windsurf**.

## Experimente a demo

![Canvas do Ajeito com um botão selecionado e o painel de cores aberto](docs/demo.png)

Com Git e Node.js 18 ou superior, rode estes comandos no terminal.

```bash
git clone https://github.com/romulosutil/ajeito.git
cd ajeito
npm run demo
```

Abra [a demo no navegador](http://127.0.0.1:3000), clique em **Ação Principal** e altere a cor de fundo no painel que aparece. Dê dois cliques no botão para editar o texto e use **Desfazer** na barra. A demo mostra a prévia do canvas sem precisar de um agente. O visual da página carrega estilos da CDN do Tailwind.

Se alguma porta estiver ocupada, defina `AJEITO_DEMO_PORT` para a página ou `AJEITO_PORT` para o servidor do canvas. O terminal mostra o endereço da demo.

Para levar os ajustes ao código do seu próprio app, [instale a skill](#-instalação--atualização-via-github), diga **“bora ajeitar”** ao agente e clique em **Ajeitar Código** após editar.

---

## 📑 Sumário

- [🌟 O que é o Ajeito?](#-o-que-é-o-ajeito)
- [⚡ Instalação & Atualização via GitHub](#-instalação--atualização-via-github)
- [📦 Instalação Manual pelo Git](#-instalação-manual-pelo-git)
  - [Claude Code (Global ou Projeto)](#1-claude-code)
  - [Google Antigravity / Gemini CLI](#2-google-antigravity--gemini-cli)
  - [Cursor & Windsurf](#3-cursor--windsurf)
  - [Como Submódulo Git (Para Equipes)](#4-como-submódulo-git-recomendado-para-equipes)
  - [Como Atualizar Manualmente](#5-como-atualizar-a-skill-manualmente)
- [🚀 Como Usar no Dia a Dia](#-como-usar-no-dia-a-dia)
  - [Fluxo com Agente de IA ("Bora ajeitar")](#fluxo-com-agente-de-ia)
  - [Controles Visuais & Atalhos do Canvas](#controles-visuais--atalhos-do-canvas)
- [💻 Uso Direto via CLI (Modo Standalone)](#-uso-direto-via-cli-modo-standalone)
- [🏗️ Arquitetura por Baixo dos Panos](#️-arquitetura-por-baixo-dos-panos)
- [🧪 Testes Automatizados & Qualidade](#-testes-automatizados--qualidade)
- [📁 Estrutura do Projeto](#-estrutura-do-projeto)
- [🌐 Compatibilidade](#-compatibilidade)
- [📝 Versionamento & Changelog](#-versionamento--changelog)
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
4. **Entrega Automática:** Ao clicar em **"✨ Ajeitar Código (Pronto)"**, o navegador envia o payload JSON via `POST /apply`. O agente recebe os dados instantaneamente e edita o código-fonte original (`.tsx`, `.vue`, `.html`, `.css`) com precisão cirúrgica via *Fast-Path*.

---

## ⚡ Instalação & Atualização via GitHub

Tenha Git e Node.js 18 ou superior. Rode o instalador a partir da raiz do seu projeto. O comando baixa a CLI e a skill do GitHub.

### 📥 1. Como Instalar

No Claude Code, rode este comando.

```bash
npx --yes github:romulosutil/ajeito install --claude
```

Abra uma nova conversa com o agente e diga **“bora ajeitar”**. Para outro agente, ajuste a opção do instalador.

| Agente | Opção | Pasta no projeto |
| --- | --- | --- |
| Claude Code | `--claude` | `.claude/skills/ajeito` |
| Antigravity e agentes que leem `.agents/skills` | Sem opção | `.agents/skills/ajeito` |
| Cursor | `--cursor` | `.cursor/skills/ajeito` |
| Windsurf | `--windsurf` | `.windsurf/skills/ajeito` |

Para disponibilizar a skill em todos os projetos do Claude Code, rode este comando.

```bash
npx --yes github:romulosutil/ajeito install --global --claude
```

---

### 🔄 2. Como Atualizar (Puxar tudo do GitHub)

Sempre que sair uma versão nova ou você quiser sincronizar melhorias:

```bash
npx --yes github:romulosutil/ajeito update
```

O comando busca as instalações do projeto atual e as globais. Atualiza por fast-forward a partir de `origin main` e exige que a instalação esteja na branch `main` com a árvore limpa. Use `update --check` para comparar versões.

* Se quiser atualizar apenas a instalação global:
  ```bash
  npx --yes github:romulosutil/ajeito update --global
  ```
* Se quiser atualizar apenas o projeto atual:
  ```bash
  npx --yes github:romulosutil/ajeito update --local
  ```

---

## 📦 Instalação Manual pelo Git

Se preferir fazer a instalação manual utilizando o Git tradicional:

```text
https://github.com/romulosutil/ajeito.git
```

### 1. Claude Code

#### Instalação Global (Recomendado — Disponível em todos os seus projetos)

Clone o repositório diretamente na pasta de skills global do Claude:

**Linux / macOS:**
```bash
git clone https://github.com/romulosutil/ajeito.git ~/.claude/skills/ajeito
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/romulosutil/ajeito.git "$HOME\.claude\skills\ajeito"
```

#### Instalação Local (Apenas no repositório atual)

Na raiz do seu projeto:

```bash
git clone https://github.com/romulosutil/ajeito.git .claude/skills/ajeito
```

---

### 2. Google Antigravity / Gemini CLI

#### No repositório do seu projeto (Recomendado):

Na raiz do seu projeto (ex: `silmer-web`):

**Linux / macOS:**
```bash
git clone https://github.com/romulosutil/ajeito.git .agents/skills/ajeito
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/romulosutil/ajeito.git .agents\skills\ajeito
```
*(O Antigravity também descobre em `.agent/skills/ajeito`).*

#### Globalmente na sua máquina (Disponível em todos os projetos):

O Antigravity carrega customizações globais a partir de `~/.gemini/config/skills/`.

**Linux / macOS:**
```bash
mkdir -p ~/.gemini/config/skills
git clone https://github.com/romulosutil/ajeito.git ~/.gemini/config/skills/ajeito
```

**Windows (PowerShell):**
```powershell
New-Item -ItemType Directory -Force -Path "$HOME\.gemini\config\skills"
git clone https://github.com/romulosutil/ajeito.git "$HOME\.gemini\config\skills\ajeito"
```

> **Nota:** Após clonar a skill, **abra uma nova conversa (ou recarregue a janela)** no Antigravity para que o agente indexe a nova skill no seu contexto antes de digitar *"bora ajeitar"*.

---

### 3. Cursor & Windsurf

Clone na pasta de regras/skills do seu projeto:

**Cursor:**
```bash
git clone https://github.com/romulosutil/ajeito.git .cursor/skills/ajeito
```

**Windsurf / Cascade:**
```bash
git clone https://github.com/romulosutil/ajeito.git .windsurf/skills/ajeito
```

---

### 4. Como Submódulo Git (Recomendado para Equipes)

Se você deseja versionar a skill junto com o repositório do seu time:

```bash
git submodule add https://github.com/romulosutil/ajeito.git .claude/skills/ajeito
```
*(ou altere o caminho para `.agent/skills/ajeito` conforme o agente utilizado).*

---

### 5. Como Atualizar a Skill Manualmente

Para obter melhorias, novos recursos e correções manualmente:

```bash
# Vá até a pasta onde clonou a skill:
cd ~/.claude/skills/ajeito   # ou .agents/skills/ajeito no projeto
git pull origin main
```

---

## 🚀 Como Usar no Dia a Dia

### Fluxo com Agente de IA

Basta digitar uma das frases de ativação no chat do seu assistente:

> **"bora ajeitar"** *(ou `"/ajeito"`, `"abrir o ajeito"`, `"modo ajeito"`)*

O agente executará em segundo plano:
```bash
node scripts/ajeito-cli.mjs start && node scripts/ajeito-cli.mjs inject
node scripts/ajeito-cli.mjs wait
```

1. Acesse o seu aplicativo em `localhost:3000` (ou a porta que estiver rodando).
2. O **Ajeito Canvas** estará ativo sobre a página. Faça os ajustes visuais desejados.
3. Clique em **"✨ Ajeitar Código (Pronto)"** na barra superior do navegador.
4. O agente receberá o payload com arquivo (`fileName`), linha (`lineNumber`), classes Tailwind sugeridas e aplicará as edições em 1 a 2 segundos.

Para encerrar e deixar o repositório 100% limpo:
> **"fechar o ajeito"** *(ou `"limpar o ajeito"`)*

---

### Controles Visuais & Atalhos do Canvas

| Ação | Como Fazer | Descrição |
| :--- | :--- | :--- |
| **Hover & Seleção** | Passe o mouse e dê um clique | Destaca o elemento e abre a caixa delimitadora azul. Cliques nativos da página são bloqueados com segurança. |
| **Multi-seleção** | `Shift + Clique` no canvas ou na árvore | Seleciona múltiplos elementos simultaneamente com caixas secundárias e badge de contagem. Permite aplicar estilos e Nudge em lote. |
| **Árvore de Camadas (Layers)** | Botão `Camadas` na TopBar ou `Alt + L` | Abre a gaveta de camadas hierárquica estilo Figma UI3 com busca instantânea, toggle de visibilidade (Eye), trava de seleção (Lock) e navegação sincronizada. |
| **Drill-down na Árvore** | `Alt + Scroll` (para cima / baixo) | Navega diretamente entre elementos filhos, pais e componentes React/Vue na árvore hierárquica. |
| **Dev Mode: Diff JSX ao Vivo & CSS Modules** | Aba `Dev Mode` do HUD | Mostra o snippet JSX com diff `-`/`+` atualizado a cada ajuste (className, texto, reordenação de `.map()`), em formato **Tailwind CSS** ou **CSS Modules** (`styles.classe` + regra `.module.css` com estados). Botões **Copiar JSX** e **Copiar CSS** de 1 clique. |
| **Salto Hierárquico (Breadcrumbs)** | `Enter` (descer) / `Shift + Enter` (subir) ou pílulas da trilha `React:` / `DOM:` no HUD | Salta diretamente entre **componentes React** (ignorando `div`/`span` wrappers intermediários, via React Fiber ou `data-component`); sem componente distinto, cai para o próximo nó DOM. Desativado durante edição inline de texto e em campos do HUD. |
| **Edição Inline de Texto Pro** | Duplo clique no elemento de texto/botão | Edita textos in-place com **preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots)** e isolamento de ilhas `contenteditable="false"`. Inclui detecção de interpolações `{...}`, atalhos `Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+\`` e barra flutuante de rich-text (`B`, `I`, `U`, `</>`). Desfazer/refazer restaura o DOM com 100% de fidelidade sem apagar nós filhos. |
| **Redimensionar** | Arraste uma das **8 alças** | Redimensiona a caixa com snap magnético inteligente em múltiplos de 4pt/8pt. |
| **Compensação de Âncora (O/N)** | Arraste alças Oeste (`w`) ou Norte (`n`) | Mantém matematicamente fixos os lados opostos (Leste e Sul) na tela via contra-compensação de margens/posição (com badge `⚓ O/N`). |
| **Trava de Proporção** | Botão `🔒` no dimPill ou segurar `Shift` | Mantém o aspect ratio ($W/H$) travado durante o redimensionamento em cantos e laterais. |
| **Guards Responsivos** | Automático em larguras > 340px e alturas | Recomenda `w-full max-w-*` para prevenir overflow mobile e converte altura em `min-h-*` em moléculas/organismos. |
| **Suporte a CSS Grid** | Arraste elementos em containers grid | Snapa magneticamente para `col-span-*` / `col-span-full` e `row-span-*` sem quebrar o grid com larguras fixas. |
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

## 💻 Uso Direto via CLI (Modo Standalone)

Você também pode utilizar o Ajeito manualmente pelo terminal, sem agente de IA:

| Comando | Descrição |
| :--- | :--- |
| `node scripts/ajeito-cli.mjs start` | Inicia o servidor local em background na porta `4747` |
| `node scripts/ajeito-cli.mjs inject` | Injeta automaticamente a tag do canvas no `layout.tsx` ou `index.html` |
| `node scripts/ajeito-cli.mjs inject src/app/minha-pagina.tsx` | Injeta em um arquivo de entrada customizado |
| `node scripts/ajeito-cli.mjs app [--json] [--wait <s>] [--route /caminho] [--port <n>]` | Descobre a porta do dev server do app, sonda via HTTP e imprime a URL real (exit `0` = rodando; `4` = parado, com o comando para subi-lo). Aliases: `url`, `app-url` |
| `node scripts/ajeito-cli.mjs wait` | Fica em escuta bloqueante e imprime o JSON retornado pelo navegador no stdout |
| `node scripts/ajeito-cli.mjs clean` | Remove a tag `<script data-ajeito>` injetada e encerra o servidor |
| `node scripts/ajeito-cli.mjs build [--watch]` | Compila `src-canvas/` em `scripts/ajeito-canvas.js` com o bundler embutido (zero configuração, sem dependências) |
| `node scripts/ajeito-cli.mjs start --watch` | Inicia o servidor recompilando o canvas a cada alteração e enviando `reload` ao navegador via SSE |
| `node scripts/ajeito-cli.mjs emit <evento> [--data '<json>'] [--target browser\|cli\|agent\|all]` | Envia um evento ao navegador pelo canal SSE (ex: `emit agent-status --data '{"message":"Aplicando..."}'`) |

> [!TIP]
> A porta do servidor pode ser customizada definindo a variável de ambiente `AJEITO_PORT` (ex: `AJEITO_PORT=4848 node scripts/ajeito-cli.mjs start`).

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
[ SKILL.md ] ───► `node scripts/ajeito-cli.mjs start && inject`
       │                   │
       │                   ├──► Inicia `ajeito-server.mjs` (http://127.0.0.1:4747)
       │                   └──► Injeta tag `<script data-ajeito>` no layout.tsx / index.html
       │
       ├───► `node scripts/ajeito-cli.mjs wait` (Fica em escuta no endpoint /wait)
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
       [ Agente de IA aplica as edições via Fast-Path (1 a 2 segundos) ]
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
| **Agentes de IA** | Claude Code, Google Antigravity, Gemini CLI, Cursor, Windsurf. |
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

Para consultar o histórico completo de lançamentos e novidades de cada versão, consulte o **[CHANGELOG.md](file:///c:/Users/sutil/dev/Pessoal/skills/ajeito/CHANGELOG.md)**.

---

## ❓ FAQ & Solução de Problemas

<details>
<summary><b>1. A porta 4747 já está em uso na minha máquina. O que fazer?</b></summary>
<br>
Você pode definir outra porta facilmente definindo a variável de ambiente <code>AJEITO_PORT</code>:
<pre><code>AJEITO_PORT=4848 node scripts/ajeito-cli.mjs start</code></pre>
O script injetado e as chamadas de API apontarão automaticamente para a nova porta configurada.
</details>

<details>
<summary><b>2. O Ajeito altera arquivos do meu repositório sem permissão?</b></summary>
<br>
Não! Durante a edição no navegador, as mudanças são puramente visuais na memória do navegador. Quando você clica em <b>"✨ Ajeitar Código (Pronto)"</b>, o payload JSON é entregue ao agente de IA, que apresenta ou aplica as mudanças de acordo com o fluxo padrão do seu agente (com diff e revisão se aplicável).
</details>

<details>
<summary><b>3. O que acontece se a página for recarregada pelo Vite / Next.js HMR?</b></summary>
<br>
O Ajeito mantém a tag injetada até você solicitar <code>"fechar o ajeito"</code> (ou rodar <code>node scripts/ajeito-cli.mjs clean</code>). Mesmo que o HMR recarregue a página, o canvas permanece ativo e pronto para novas seleções.
</details>

<details>
<summary><b>4. Como desinstalar ou limpar tudo?</b></summary>
<br>
Basta dizer <code>"fechar o ajeito"</code> para o seu agente ou rodar <code>node scripts/ajeito-cli.mjs clean</code>. A tag <code>&lt;script data-ajeito&gt;</code> é removida do layout e o micro-servidor é encerrado imediatamente.
</details>

---

## 🛡️ Licença

Distribuído sob a [licença MIT](LICENSE).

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
