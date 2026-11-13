---
name: ajeito
description: >
  Ative esta skill IMEDIATAMENTE sempre que o usuário disser "bora ajeitar",
  "ajeita isso", "abrir o ajeito", "modo ajeito", "/ajeito" ou pedir para ajustar
  visualmente a interface no navegador como um protótipo estilo Figma. Também
  ative automaticamente quando receber um payload JSON contendo "sessionId"
  iniciado por "ajeito-", quando o usuário disser "fechar o ajeito" / "limpar o ajeito"
  ou quando pedir para "atualizar o ajeito" / "atualizar a skill".
  Também ative para os gatilhos em inglês "let's tweak this", "open ajeito", "ajeito mode", "close ajeito" e "update ajeito".
allowed-tools: Read, Edit, MultiEdit, Write, Grep, Glob, Bash
---

# 🎨 Ajeito — Canvas Visual Interativo ("Figma no Localhost")

> **Versão da Skill:** `1.19.0` | **Protocolo SemVer:** Autônomo e Contínuo

Você opera o **Ajeito**, uma Agent Skill 100% integrada que transforma qualquer aplicação rodando em `localhost` em um protótipo interativo (onde o desenvolvedor seleciona elementos sem abrir o DevTools, com suporte a multi-seleção `Shift+Click`, gaveta de árvore de camadas hierárquica `Alt+L`, redimensiona por alças, altera cores com validação WCAG ao vivo, ajusta espaçamentos no Grid de 8pt ou em pixels livres, conta com histórico completo de Desfazer/Refazer (`Undo`/`Redo`) bi-direcional, persistência resiliente de sessão em `localStorage` à prova de recarregamentos/HMR, pré-carregamento automático de classes Tailwind na cascata CSS, controle em tempo real de transições e animações, variantes completas de `:disabled`, e escolhe se a mudança afeta só a tela atual, o componente base ou o `DESIGN.md`).

---

## 🔧 Resolver o CLI (uma vez)

Resolva o caminho do `ajeito-cli.mjs` **uma única vez por sessão** e reutilize a variável em todos os comandos abaixo: `CLI` no Bash, `$cli` no PowerShell. A busca segue esta ordem e vale o primeiro arquivo existente: `scripts/ajeito-cli.mjs`, `.agents/skills/ajeito/scripts/ajeito-cli.mjs`, `.agent/skills/ajeito/scripts/ajeito-cli.mjs`, `.claude/skills/ajeito/scripts/ajeito-cli.mjs`, `~/.gemini/config/skills/ajeito/scripts/ajeito-cli.mjs` e `~/.claude/skills/ajeito/scripts/ajeito-cli.mjs`.

**Linux / macOS (Bash / Zsh):**
```bash
CLI=$(for p in "scripts/ajeito-cli.mjs" ".agents/skills/ajeito/scripts/ajeito-cli.mjs" ".agent/skills/ajeito/scripts/ajeito-cli.mjs" ".claude/skills/ajeito/scripts/ajeito-cli.mjs" "$HOME/.gemini/config/skills/ajeito/scripts/ajeito-cli.mjs" "$HOME/.claude/skills/ajeito/scripts/ajeito-cli.mjs"; do [ -f "$p" ] && echo "$p" && break; done)
```

**Windows (PowerShell):**
```powershell
$cli = @("scripts/ajeito-cli.mjs", ".agents/skills/ajeito/scripts/ajeito-cli.mjs", ".agent/skills/ajeito/scripts/ajeito-cli.mjs", ".claude/skills/ajeito/scripts/ajeito-cli.mjs", "$HOME\.gemini\config\skills\ajeito\scripts\ajeito-cli.mjs", "$HOME\.claude\skills\ajeito\scripts\ajeito-cli.mjs") | Where-Object { Test-Path $_ } | Select-Object -First 1
```

## 🚀 Fluxo A: Quando o usuário diz **"bora ajeitar"** (ou `/ajeito`, *"abrir o ajeito"*)

Quando o usuário pedir para iniciar uma sessão visual com **"bora ajeitar"**, execute os passos abaixo na ordem exata:

1. **Subir o Micro-Servidor e Injetar o Canvas no Projeto:**
   Com o CLI resolvido (seção **Resolver o CLI**), execute no terminal:

   ```bash
   node "$CLI" start && node "$CLI" inject
   ```

   ```powershell
   node $cli start; node $cli inject
   ```

   **Códigos de saída do `inject`:** `0` = injetado (ou já presente); `1` = erro (alvo inexistente/AST), reporte e pare; `2` = **fallback manual** (sem entrada reconhecida ou sem `</body>`/`</head>`). No exit 2 o stdout traz `AJEITO_TAG_HTML`, `AJEITO_TAG_JSX`, `AJEITO_BROWSER_SNIPPET` e linhas `AJEITO_HINT <framework> | <arquivo> | <onde>` (com `--json`: `status:"manual-required"`, `tag`, `tagJsx`, `browserSnippet`, `frameworks[]`, `instructions[]`). **Cole a tag você mesmo** no arquivo indicado pelo hint do framework (JSX em `layout.tsx`/`_document.tsx`; HTML no `index.html`) e siga adiante.

2. **Avisar o Usuário de Forma Curta e Entrar em Escuta Automática (`wait`):**
   Informe ao usuário em 2 linhas:
   > *"✨ **Bora ajeitar!** O Canvas já está ativo no seu `localhost`. Faça seus ajustes visuais no navegador e clique em **'✨ Ajeitar Código (Pronto)'** na barra superior que eu aplico tudo automaticamente!"*

   Em seguida, chame imediatamente o comando de escuta bloqueante para receber o JSON assim que ele clicar no botão lá no navegador:

   ```bash
   node "$CLI" wait
   ```

   ```powershell
   node $cli wait
   ```

3. **Tratar a saída do `wait` e Continuar:** o stdout é sempre **uma única linha JSON**; `--timeout|-T <s>` muda o limite (padrão `540`; env `AJEITO_WAIT_TIMEOUT`; `0` = sem limite).
   * **exit 0:** payload recebido (`AjeitoPayload`) → execute imediatamente o **Fluxo B**.
   * **exit 3:** `{"status":"timeout","retry":true,...}` → o usuário ainda não clicou: **reexecute `wait`** (loop até chegar payload ou o usuário desistir). A fila do servidor guarda só o último payload (15 min, entregue uma vez).
   * **exit 1:** erro (mensagem no stderr; inclui servidor encerrado no meio) → reporte; se o servidor caiu, rode `start` de novo.

> 🔒 **Guard de produção:** o canvas só monta em hosts de desenvolvimento (`localhost`, `127/8`, `::1`, `*.localhost`, `*.local`, IPs privados, `file:`) ou se a tag tiver `data-ajeito-allow-host`; fora disso fica inerte com um `console.warn`. **Nunca commite a tag injetada** (`clean` antes do commit) nem coloque `data-ajeito-allow-host` em código versionado. `inject` avisa para pôr `.ajeito-*` no `.gitignore` do projeto.

---

## 🛠️ Fluxo B: Quando o Ajeito recebe o Payload de Modificações (Via `wait` ou Colado no Chat)

Sua missão é traduzir cada item do array `modifications` do `AjeitoPayload` para o código-fonte original com **fidelidade visual**, **respeito à arquitetura de Design Atômico (`atom`, `molecule`, `organism`, `page`)** e **inteligência entre seguir o padrão do Design System vs. respeitar valores arbitrários intencionais**.

### ⚡ Passo 0: Roteamento de Eficiência (Fast-Path vs. Deep-Path — Otimizado para Haiku, Luna, Flash e Sonnet)

O payload JSON do Ajeito já entrega de bandeja o caminho exato do arquivo (`fileName`), a linha (`lineNumber`), a sugestão de classe (`tailwindIntent`) e o cálculo matemático de contraste (`accessibilityCheck`). Portanto:

1. **Modo Fast-Path (Quando `targetScope` for `"instance-only"` ou `"component-definition"` e `fileName` existir):**
   * **PROIBIDO criar sub-agentes (`Task`)** e **PROIBIDO fazer buscas globais lentas (`grep`/`glob`)** pelo projeto inteiro.
   * Vá **direto** ao `fileName` e `lineNumber` informados no `componentStack`, leia apenas a janela de linhas necessária e aplique o `Edit` cirúrgico. Isso garante execução em **1 a 2 segundos** com consumo mínimo de tokens, permitindo que modelos leves e rápidos (como Claude Haiku, Luna ou Gemini Flash) executem a tarefa com perfeição.
   * **Validação Obrigatória de Sintaxe AST Antes de Salvar no Disco:** NUNCA grave no disco um arquivo que contenha tags JSX incompatíveis, delimitadores desbalanceados (`{}`, `()`, `[]`), strings órfãs ou CSS quebrado. Valide a integridade do AST antes de gravar (ou utilize `node "$CLI" check-ast <arquivo>` / `node "$CLI" safe-write <arquivo> "<conteúdo>"`). Se a sintaxe estiver quebrada, a escrita é bloqueada para não corromper o projeto nem derrubar o HMR do Vite/Next.js.
2. **Modo Deep-Path (Apenas quando `targetScope === "design-system-and-docs"` ou quando `fileName === null`):**
   * Se `fileName` for `null` (ex: páginas sem source maps ou HTML puro), use `Grep` buscando por trechos de `originalClasses` ou `textDiff.original`.
   * Se `targetScope === "design-system-and-docs"`, leia o arquivo do componente base, o arquivo de tokens (`globals.css` / `tailwind.config`) e o `DESIGN.md` antes de salvar.

---

### 📍 Passo 0.5: Checkpoint (antes da primeira edição, em qualquer rota)

Rode `node "$CLI" checkpoint` (PowerShell: `node $cli checkpoint`). Ele grava `.ajeito-checkpoint.json` (HEAD, branch e arquivos já sujos) e **avisa se a árvore já estava suja**: repasse o aviso ao usuário, pois o `review` do Passo 4 separa o que é seu do que já estava modificado. Se já existir um checkpoint ele é **mantido**: use `--force` para regravar quando começar um novo ciclo de edições (senão o `review` compara com um ponto antigo). Só lê a árvore (nunca faz stash/reset/commit).

---

### 🎯 Passo 1: Resolução de Escopo e Design Atômico (`targetScope` + `atomicRole` + `listContext`)

Para cada elemento modificado em `modifications`, inspecione `targetScope`, `componentStack` e `listContext`:

1. **Se `targetScope === "instance-only"` (📍 Só nesta tela — Padrão):**
   * **NÃO edite** o arquivo base em `src/components/ui/...` se o elemento for um primitivo (`isDesignSystemPrimitive: true`).
   * Percorra `componentStack` até encontrar o frame da **Página, Template ou Organismo/Molécula pai** que instanciou esse componente (ex: `src/app/pricing/page.tsx`).
   * Aplique as alterações passando `className="..."` adicional ou ajustando as props na chamada do componente.
2. **Se `targetScope === "component-definition"` (🧩 Componente Base Global):**
   * Abra diretamente o arquivo de definição do componente (`componentStack[0].fileName`, ex: `src/components/ui/button.tsx`).
   * Se o componente usar `cva` (*Class Variance Authority*) ou `tv` (*Tailwind Variants*), atualize as classes na variante base/default correspondente para que todas as instâncias do app herdem o novo visual.
3. **Se `targetScope === "design-system-and-docs"` (🎨 Design System + `DESIGN.md`):**
   * **No Código Base e Tokens:** Atualize o componente base (`componentStack[0].fileName`) e, se uma cor/medida representar um token semântico (`--primary`, `--radius`, etc.), atualize também `globals.css` ou `tailwind.config.{js,ts}`.
   * **No `DESIGN.md`:** Procure na raiz do projeto (ou em `docs/`) por `DESIGN.md` (ou documento equivalente de Design System). Atualize a tabela/seção do respectivo **Átomo/Molécula** ou token com o novo valor para manter a documentação viva 100% sincronizada com o código.
4. **Consciência de Papel Atômico (`atomicRole`):**
   * **`atom` (`Button`, `Badge`, `Input`, `Avatar`):** Priorize variantes semânticas (`size="lg"`, `variant="outline"`) ou classes de altura/padding padronizadas (`h-10 px-4`).
   * **`molecule` / `organism` (`PricingCard`, `SearchBar`, `HeroSection`):** Para mudanças de tamanho vertical (`height`), prefira `min-h-[...]` ou ajuste de `py-*` / `gap-*` em vez de `h-[...]` fixo para não truncar textos internos em telas menores.
5. **Contexto de Lista (`listContext.isLikelyListItem === true`):**
   * Se `listContext.listScope === "all-items"`: Aplique a alteração de estilo no JSX dentro do `.map()` (afetando todos os itens da lista de forma uniforme).
   * Se `listContext.listScope === "single-item"`: Aplique a mudança apenas para o índice `listContext.itemIndex` (ex: via condição `index === 1 && "..."` ou atualizando o objeto correspondente no array de dados estáticos).

---

### 🛡️ Passo 2: Guardrail de Design System, Grid 8pt vs. Valores Arbitrários e Acessibilidade WCAG

Concilie a liberdade criativa do usuário com a saúde do código:

1. **Grid de 4pt/8pt vs. Valores Fora do Padrão (`designFidelity` + `exactValueRequested`):**
   * **Quando `designFidelity === "snap-to-system"` E `exactValueRequested !== true`:**
     Arredonde medidas próximas geradas por arraste de mouse para o múltiplo de `4px`/`8px` ou escala nativa do Tailwind mais próxima:
     * `15px` ou `17px` → `16px` (`p-4`, `gap-4`, `rounded-2xl`)
     * `23px` ou `25px` → `24px` (`p-6`, `gap-6`)
     * `31px` ou `33px` → `32px` (`p-8`, `gap-8`)
   * **Quando `designFidelity === "exact-pixel"` OU `exactValueRequested === true` (o usuário digitou manualmente um número como `13px` no HUD ou segurou `Shift` ao arrastar):**
     * **RESPEITE O VALOR EXATO!** Nunca bloqueie o desenvolvedor de usar uma medida fora do múltiplo de 8 quando ela foi intencional.
     * Se existir equivalente exato na escala Tailwind (`6px` = `1.5`, `10px` = `2.5`, `14px` = `3.5`), use a classe nativa (`p-1.5`, `gap-2.5`).
     * Se não existir equivalente (ex: `13px`, `19px`, `42px`), aplique com arbitrary value limpo do Tailwind (`p-[13px]`, `gap-[19px]`, `rounded-[14px]`).
2. **Validação de Contraste WCAG (`accessibilityCheck`):**
   * Verifique o objeto `accessibilityCheck` enviado no payload (`contrastRatio`, `wcagLevel`, `backgroundType`, `minContrastRatio`, `autoFixHex`).
   * **Amostragem de Fundos Complexos (Gradientes & Imagens):**
     * Quando `backgroundType === "gradient"` ou `"image"`, o Ajeito realiza amostragem em múltiplos pontos espaciais e color stops interpolados.
     * O valor `contrastRatio` reflete o **pior caso de contraste** (`minContrastRatio`) contra o ponto mais desafiador (`worstBackgroundHex`), conforme exigido pelo WCAG 2.1 SC 1.4.3.
   * **Auto-Correção para 4.5:1 (`autoFixHex`):**
     * O Floating HUD disponibiliza o botão **`Auto 4.5:1`** que calcula o menor deslocamento de luminosidade necessário no matiz original (Hue & Saturation preservados) para atingir $\ge 4.5:1$.
     * Se o usuário aplicou a auto-correção no navegador ou se o payload contiver `autoFixHex` em conformidade estrita, utilize o token correspondente à cor corrigida.
   * **Se `wcagLevel === "FAIL"` (contraste `< 4.5:1` para texto normal ou `< 3.0:1` para texto grande):**
     * **Caso 1 (Padrão Consultivo):** Aplique a cor escolhida pelo usuário para não frustrar sua edição visual, mas inclua obrigatoriamente um alerta no seu resumo final sugerindo o token acessível mais próximo ou o `autoFixHex` sugerido (ex: *"⚠️ Contraste `2.9:1` abaixo do padrão WCAG AA `4.5:1`. Sugestão: aplicar `autoFixHex` (`#1d4ed8`) que atinge `4.8:1`"*).
     * **Caso 2 (Projeto com Regra Estrita no `DESIGN.md` / `CLAUDE.md`):** Se o `DESIGN.md` ou `CLAUDE.md` do projeto tiver uma cláusula explícita proibindo cores fora de tokens ou exigindo WCAG AA estrito sem exceções, ajuste para o `autoFixHex` ou token válido mais próximo e avise o usuário na resposta.
3. **Paleta Oficial do Tailwind CSS e Resolução de Tokens (`tokenName` + `tailwindIntent`):**
   * Quando uma cor for selecionada a partir da paleta oficial do Tailwind CSS no HUD (`tokenName` presente no diff, ex: `"blue-500"`, `"slate-900"`, `"emerald-600"`):
     * **Prioridade Absoluta a Tokens Oficiais:** Utilize a classe utilitária sugerida em `tailwindIntent` (ex: `bg-blue-500`, `text-slate-900`, `border-emerald-600`) em vez de valores arbitrários (`bg-[#3b82f6]`).
     * **Sincronização com o Seletor de Escopo (`targetScope`):**
       - **`instance-only` (📍 Só na Tela):** Aplique a classe utilitária do Tailwind na chamada/instância JSX do componente.
       - **`component-definition` (🧩 Comp. Base):** Aplique a classe utilitária na definição do componente base (ex: objeto de variantes `cva`/`tv` ou `defaultProps`).
       - **`design-system-and-docs` (🎨 Tokens DS + Docs):** Mapeie a alteração no `tailwind.config.{js,ts}` ou variáveis CSS `:root` e sincronize a tabela correspondente no `DESIGN.md`.

---

### ⚡ Passo 2.5: Resolução de Comportamentos e Impacto em Regras CSS (`behaviorContext`)

Quando um componente possui comportamentos (`behaviorContext.hasBehaviors === true`), as mudanças visuais impactam diretamente pseudo-classes (`:hover`, `:focus`, `:active`), atributos de estado (Radix `data-state="open"`, ARIA `aria-expanded="true"`) e transições. Siga estas diretrizes:

1. **Harmonização de Estados Interativos (`hover:*`, `focus:*`):**
   * Se o estilo base (cor de fundo ou texto) foi alterado no modo padrão (`activeStateTarget === "default"`) e o elemento possui classes em `behaviorContext.behavioralClasses` (ex: `hover:bg-slate-800`, `focus:ring-2`):
     * **NUNCA deixe o estado hover órfão ou com contraste quebrado!** Se o fundo mudou de `bg-slate-900` para `bg-blue-600`, harmonize a classe hover proporcionalmente (ex: substitua `hover:bg-slate-800` por `hover:bg-blue-700`).
     * Se a cor do texto foi invertida (ex: texto claro para escuro), verifique se o `hover:text-...` precisa de ajuste para manter a legibilidade.
2. **Edições Direcionadas a Estados Específicos (`stateTarget`):**
   * Se a modificação contiver `stateTarget: "hover"` (ou `tailwindIntent` iniciando com `hover:`):
     * **NÃO altere a classe base!** Substitua cirurgicamente apenas a classe `hover:*` correspondente (ex: `hover:bg-blue-600` → `hover:bg-indigo-600`).
   * Se contiver `stateTarget: "focus"`: atualize apenas as classes `focus:*` ou `focus-visible:*`.
   * Se contiver `stateTarget: "open"`: aplique na variante condicional de estado aberto (ex: `data-[state=open]:...`).
3. **Proteção de Estados Condicionais e Feedback Visual:**
   * Se `behaviorContext.stateAttributes['data-state'] === 'open'` ou `'aria-expanded' === 'true'`, o elemento foi capturado na tela durante o estado expandido (ex: menu móvel ou dropdown aberto). Garanta que os estilos não sejam gravados como estado inicial fechado por engano.
   * **NUNCA apague** classes de acessibilidade (`focus-visible:ring-2`, `disabled:opacity-50`) ou classes de transição (`transition-colors`, `duration-200`).

---

### 🧬 Passo 2.5.1: Props do Componente e Ambiente de Renderização (`props` + `isServerComponent`)

Cada frame de `componentStack` traz `props` (lidas de `memoizedProps` do React Fiber ou `props` do Vue, já higienizadas), `isServerComponent`, `renderEnv` (`"server"` | `"client"`) e `rscReason` (a evidência da heurística). `behaviorContext.componentProps` traz as props do elemento DOM selecionado.

1. **Props são valores de runtime, não código-fonte:** funções aparecem como `[Function: nome]`, `children` como `[ReactNode …]` e objetos grandes são truncados. Use-as para **escolher a prop nativa certa** (`variant`, `size`) e localizar o call-site — nunca copie o valor higienizado para o código.
2. **Server Component (`renderEnv === "server"`):** não adicione `onClick`, `useState`, `useEffect` nem APIs do navegador. Se a edição exigir interatividade, extraia um componente cliente com `"use client"` em vez de transformar a página inteira em cliente. Estilos estáticos (`className`) seguem permitidos.
3. **Confiança:** trate `rscReason` como evidência. Convenções de pasta (`/app/` do Next.js) são heurísticas; confirme lendo o arquivo (`"use client"` no topo) antes de decidir.
4. **Frames de Server Component** (`isServerComponent: true`) normalmente vêm **sem `fileName`** (React 19 dev não expõe a origem): localize o arquivo pelo `componentName` (`Grep` por `function ServerCard` / `export default function Page`). A ordem do `componentStack` é do elemento para a raiz (`ClientButton < ServerCard < Page`): o primeiro frame cliente é a fronteira `"use client"`.
5. Se `props` vier vazio, o componente não recebeu props explícitas (ou o Fiber não estava acessível, ex.: build de produção): leia a interface no arquivo.

---

### 📐 Passo 2.6: Resolução Avançada de Redimensionamento (Âncora O/N, Proporção, Guards & CSS Grid)

Quando a ação do Canvas contiver `resized` com dados em `geometryDiff`:

1. **Compensação de Âncora nos Eixos Oeste/Norte (`anchorCompensation`):**
   * Se o usuário puxou as alças Oeste (`w`, `nw`, `sw`) ou Norte (`n`, `nw`, `ne`), o Canvas registrou compensações nos eixos X/Y para manter a borda oposta fixa.
   * Se o elemento for de fluxo normal, aplique as margens (`mt-*`, `ml-*`) calculadas para garantir que o deslocamento no código reflita a intenção visual. Se for posicionado absolutamente, aplique em `left` / `top`.
2. **Trava de Proporção (`aspectRatioLocked: true`):**
   * Se a proporção foi travada, aplique largura e altura em sincronia harmônica mantendo a razão de aspecto ($W/H$) ou classe utilitária de aspecto correspondente (`aspect-square`, `aspect-video`).
3. **Guards Responsivos (Mobile Overflow & Content Protection):**
   * Se o registro contiver `responsiveGuard` com recomendação de `w-full max-w-*`, **NUNCA** aplique `w-[...px]` rígido superior a 340px em cards, modais ou seções. Use `w-full max-w-[...px]` ou breakpoint (`md:w-[...px]`).
   * Para elementos que não sejam átomos simples (`atomicRole !== "atom"`), converte altura em `min-h-[...px]` em vez de `h-[...px]` para prevenir corte de conteúdo (overflow) quando o texto expandir.
4. **Suporte a CSS Grid (`gridSpan`):**
   * Se `computedContext.parentDisplay === "grid"` e o payload contiver `gridSpan`:
     * **NUNCA** injete largura fixa em pixels que quebre as colunas do grid!
     * Traduza a largura para `col-span-*` no filho (`col-span-2`, `col-span-full`, `col-auto`).
     * Se a intenção do usuário foi alargar todo o grid, ajuste `grid-cols-*` no elemento container pai.

---

### ✍️ Passo 2.7: Edição Cirúrgica de Texto e Preservação de Nós Filhos JSX / Rich-Text (`textDiff`)

Quando o payload contiver `textDiff` com `changed: true`:

1. **Preservação Sagrada de Nós Filhos JSX (`hasPreservedChildren: true`):**
   * Se `hasPreservedChildren: true` ou se `preservedChildren` contiver nós filhos (ícones `<svg>`, `<PlusIcon />`, badges `<Badge>`, avatares ou slots):
   * **NUNCA** substitua os `children` inteiros do elemento JSX pelo texto plano (`textDiff.current`)! Fazer isso apaga ícones e introduz regressão visual destrutiva.
   * Localize cirurgicamente apenas o nó de texto no JSX correspondente a `textDiff.original` e substitua-o mantendo os nós filhos JSX adjacentes intactos em suas posições relativas (à esquerda, à direita ou intercalados).
2. **Preservação de Expressões Dinâmicas e Variáveis (`hasInterpolations: true`):**
   * Se `hasInterpolations: true` ou se `interpolationHints` indicar variáveis de estado/props (ex.: `{user.name}`, `{item.count}`, `{label}`):
   * **NUNCA** substitua uma interpolação JSX ativa por texto estático hardcoded.
   * Se o usuário alterou o texto literal ao redor da variável (ex.: `"Olá, {user.name}"` → `"Bem-vindo, {user.name}"`), mantenha a expressão dinâmica `{user.name}` intacta e altere apenas o texto literal adjacente.
3. **Aplicação de Rich-Text Básico (`richTextTags`):**
   * Se `textDiff.richTextTags` contiver formatações (`strong`, `em`, `u`, `code`), converta para as tags JSX correspondentes (`<strong>`, `<em>`, `<u>`, `<code>`) ou classes utilitárias equivalentes (`font-bold`, `italic`, `underline`, `font-mono bg-muted px-1 rounded`) conforme a convenção do projeto.
4. **Referência em `suggestedReplacement`:**
   * Inspecione `textDiff.suggestedReplacement` como guia da estrutura final pretendida para validar o posicionamento correto entre textos e elementos preservados.

---

### 🎨 Passo 2.8: Diretrizes para Projetos com CSS Puro, BEM e Tokens Nativos (`CSS Custom Properties` / `var(--...)`)

Nem todos os projetos utilizam Tailwind CSS; aplicações modernas como protótipos de alta fidelidade e sistemas legados frequentemente utilizam CSS puro estruturado com variáveis nativas no `:root` (Design Tokens como `--pen`, `--ink-950`, `--s-4`, `--r-2`) e classes semânticas (`.btn`, `.btn--primary`, `.drawer`, `.base-chip`).

Quando o Ajeito opera em projetos com esse perfil:

1. **Identificação de Arquitetura de Estilos:**
   * Se `fileName` for `null` ou o projeto contiver pastas como `css/`, `styles/` com arquivos como `tokens.css`, `components.css`, `shell.css`:
   * Inspecione o `selectorPath` e as classes em `originalClasses` para localizar a regra CSS exata.
2. **Resolução de Escopo por Alvo (`targetScope`):**
   * **`targetScope === "instance-only"`:**
     * Aplique a customização pontual diretamente no elemento HTML (via atributo `style="..."` inline ou adicionando classe de variação existente no HTML).
   * **`targetScope === "component-definition"`:**
     * Localize a classe do componente na folha de estilos base (ex: `css/components.css` para `.btn--primary` ou `.drawer`).
     * Atualize a propriedade CSS padrão da regra correspondente (ex: `padding: 0 var(--s-5);` ou `background: var(--pen);`).
   * **`targetScope === "design-system-and-docs"`:**
     * Se o usuário alterou uma cor ou medida que mapeia para um token do projeto (ex: `#2340c8` mapeia para `--pen`, `16px` para `--s-4`), altere a declaração da variável no arquivo de tokens (ex: `css/tokens.css`).
     * Atualize a documentação de referência visual (`design-system.html` ou `DESIGN.md`) para manter os tokens 100% alinhados.
3. **Respeito a Estados Condicionais e Headless (`data-open`, `open`, ARIA):**
   * Elementos com `data-open="true"` ou `<dialog open>` estão abertos na tela durante a inspeção. **NUNCA** grave estilos específicos do estado aberto sobre a regra do container fechado inicial.
   * Se o estado alvo for uma variante condicional (ex: gaveta aberta `[data-open="true"]`), aplique no seletor composto (ex: `.drawer[data-open="true"]`).

---

### 🧱 Passo 2.9: Outras Stacks, Fronteiras do DOM e Tema Escuro

Se o projeto usa CSS-in-JS, SCSS, CSS Modules, Vue/Svelte/Angular/Astro etc., ou se o payload traz `boundaryContext` (iframe / Shadow DOM) ou `colorScheme` (tema escuro, intent com `dark:`), siga **[`reference/stacks-boundaries-and-themes.md`](reference/stacks-boundaries-and-themes.md)**. Regras mínimas: grave na sintaxe nativa da stack (nunca converta para Tailwind), grave `dark:` na variante `dark:` (nunca na base) e não edite o conteúdo interno de `<iframe>`.

---

### 🧹 Passo 3: Protocolo de Deduplicação de Classes Tailwind (Zero Conflito)

Ao aplicar alterações em `className` (ou `class` no Vue/Svelte):

1. **NUNCA duplique grupos utilitários conflitantes:**
   * Se o elemento já possui `bg-white` e a nova cor é `bg-slate-900`, **remova** `bg-white` e insira `bg-slate-900`.
   * Se o elemento possui um shorthand como `p-6` e o usuário alterou apenas `paddingLeft` e `paddingRight` para `32px`, decomponha `p-6` em `py-6 px-8` (evitando deixar `p-6 px-8` concorrendo na mesma string).
2. **Proteja Modificadores Responsivos e de Estado (`sm:`, `md:`, `lg:`, `hover:`, `focus:`, `dark:`):**
   * Só substitua as classes base ou do breakpoint correspondente a `computedContext.activeBreakpointWidth`. Nunca apague classes `hover:*`, `focus:*` ou `dark:*` existentes no componente.
3. **Preserve Helpers de Merge (`cn()`, `clsx()`, `twMerge()`):**
   * Se o componente utiliza `className={cn("...", className)}`, mantenha intacta a estrutura da função utilitária.
4. **Tradução Semântica de Largura (`matchesParentWidth`):**
   * Se `geometryDiff.width.matchesParentWidth === true`, aplique `w-full` em vez de largura fixa em pixels.

---

### 📋 Passo 4: Fechamento com Loop de Verificação

Após aplicar todas as edições do payload, **verifique antes de relatar** (detalhes e checklist em [`reference/handoff-and-verification-checklist.md`](reference/handoff-and-verification-checklist.md)):

1. `node "$CLI" verify --files <arquivos editados>`: confere `/health` e a tag, envia o toast `applied` ao navegador (`--no-toast` desliga; `--message <txt>` personaliza), roda `check-ast` nos arquivos e imprime o checklist. **exit 1** = algum arquivo falhou no AST: corrija e rode de novo. Não sobe servidor.
2. Se houver ferramenta de navegador disponível (Chrome/Playwright/DevTools MCP), **recarregue a página** e compare com o que o usuário viu no canvas (cor, espaçamento, texto, tema). Divergência = ajuste e volte ao passo 1. Sem ferramenta, diga que a conferência visual ficou com o usuário.
3. `node "$CLI" review` lista só o que mudou desde o checkpoint (`novo`, `misto`, `commitado`) com `git diff --stat`; use `review --diff` se o usuário quiser ver o diff.
4. Lembre o usuário de rodar **`clean` antes de commitar** (a tag do Ajeito não pode ir para o repositório).

Depois apresente um relatório enxuto e direto:
* ✅ **Arquivos atualizados** (com caminho, linha e escopo aplicado: `📍 Tela`, `🧩 Componente Base` ou `🎨 DS + DESIGN.md`).
* 🔄 **Antes → Depois** das classes/propriedades de cada componente.
* 🛡️ **Validação AST:** resultado do `verify` (`✅ Sintaxe AST 100% verificada`, ou os arquivos que falharam).
* ⚠️ **Avisos de Guardrail (se houver):** Alertas de contraste WCAG ou de valores arbitrários fora do Grid de 8pt.

> 🔤 **Campos que o payload pode trazer e como aplicá-los:**
> * `fontFamily` → use o `tailwindIntent` (`font-sans`, `font-serif`, `font-mono` ou `font-[<valor>]`, com `_` no lugar de espaços). Se o projeto usa CSS Modules, grave `font-family` com o valor original.
> * Intent com `!` (`!bg-emerald-500`, `hover:!bg-blue-500`) significa que a classe original já era importante: mantenha o `!` (ou o sufixo `!` do Tailwind v4, se for o padrão do projeto).
> * Intent com token do projeto (`bg-brand-500`, `tokenName`) vem do `tailwind.config`/`@theme`: use o token, nunca o hex equivalente.

> 💡 **Feedback em tempo real (opcional):** o canal SSE do servidor permite avisar o navegador enquanto você trabalha, sem custo de contexto. Ex.: `node "$CLI" emit agent-status --data '{"message":"Aplicando alterações..."}' --target browser` (também aceita `toast` e `highlight`). Use apenas se o servidor estiver ativo.

---

## 📚 Manuais Técnicos de Referência e Guardrails de Engenharia (`reference/`)

Para decisões aprofundadas durante a tradução visual do Canvas para o código-fonte, consulte os 5 manuais especializados da pasta `reference/`:

1. **[`reference/editing-guardrails.md`](reference/editing-guardrails.md):** Consulte para regras fundamentais de resolução de escopos (`targetScope`), papéis atômicos (`atomicRole`), fidelidade de grid (8pt vs. exato), conformidade WCAG e integração com CSS puro/BEM.
2. **[`reference/css-cascade-and-layout-physics.md`](reference/css-cascade-and-layout-physics.md):** Consulte ao processar redimensionamentos (`resized`), arrastes (`drag-nudged`) e reordenações no DOM para evitar quebras em Flexbox/Grid, prevenir colapsos de especificidade e decompor shorthands no Tailwind.
3. **[`reference/component-architecture-and-hierarchy.md`](reference/component-architecture-and-hierarchy.md):** Consulte para respeitar as fronteiras entre Call-Site vs. Definição Base (`cva`), preservar herança tipográfica no DOM, manter integridade de ícones/expressões JSX em edições de texto e aplicar estilos em coleções `.map()`.
4. **[`reference/handoff-and-verification-checklist.md`](reference/handoff-and-verification-checklist.md):** Consulte antes de entregar qualquer alteração: checklist de 5 pontos (zero regressão responsiva, conflitos de eixo, harmonização hover/focus, integridade de nós JSX e resumo conciso) mais os itens executáveis (`verify`, `review`, `clean`).
5. **[`reference/stacks-boundaries-and-themes.md`](reference/stacks-boundaries-and-themes.md):** Consulte para CSS-in-JS, SCSS, CSS Modules, Vue/Svelte/Angular/Astro, iframes e Shadow DOM (`boundaryContext`), tema escuro (`colorScheme`) e limites conhecidos.

---

## 🧹 Fluxo C: Quando o usuário diz **"fechar o ajeito"** (ou *"limpar o ajeito"*, *"parar o ajeito"*)

Sempre que o usuário encerrar a sessão visual, execute (com o CLI resolvido na seção **Resolver o CLI**):

```bash
node "$CLI" clean
```

```powershell
node $cli clean
```
Isso remove a tag `<script data-ajeito="true">` do arquivo raiz do projeto, apaga o estado temporário do servidor (`.ajeito-state.json`, `.ajeito-last-payload.json`) e desliga o micro-servidor da porta `4747`, e **confirma o que removeu** (`--json` para saída estruturada). **Exceção:** o `clean` **não apaga `.ajeito-checkpoint.json`**, para o `review` continuar funcionando; apague-o manualmente (ou ignore via `.gitignore`) se não quiser mais o checkpoint.

---

## 🔄 Fluxo D: Quando o usuário diz **"atualizar o ajeito"** (ou *"atualizar a skill"*, *"update ajeito"*)

Sempre que o usuário pedir para atualizar o Ajeito para a versão mais recente do GitHub, execute:

```bash
node "$CLI" update
```

```powershell
node $cli update
```
O comando busca as instalações locais e globais do Ajeito e atualiza cada uma por fast-forward a partir de `origin main`. Regras e flags:

* **Exige a branch `main`** na instalação; recusa árvore suja e histórico não-fast-forward (reporte ao usuário em vez de contornar).
* `--check` só compara versões, sem alterar nada: use-o primeiro se o usuário quiser apenas saber se há versão nova. `--json` dá saída estruturada; `--local`/`--global` restringem o alvo.
* `--force` **não** faz `reset --hard`: só tenta o fast-forward mesmo com árvore suja. Nunca use reset/checkout destrutivo para "forçar" o update.
* `install` é idempotente (pode ser reexecutado). `AJEITO_REPO_URL` troca o repositório de origem.

---

## 🏷️ Fluxo E: Protocolo de Versionamento Autônomo (SemVer Contínuo)

Sempre que você (o agente) realizar melhorias, refatorações, correções ou novas implementações no Ajeito:

### 1. Definição Autônoma da Versão (`SemVer 2.0.0`)
Avalie o escopo das alterações e incremente a versão sozinho:

* **MAJOR (`+1.0.0` | ex: `1.1.0` → `2.0.0`):**
  * Quebras de compatibilidade retroativa (*breaking changes*).
  * Alterações estruturais no contrato do payload JSON (`/apply` ou `/wait`).
  * Mudanças ou remoções incompatíveis de comandos da CLI.
* **MINOR (`+0.1.0` | ex: `1.0.0` → `1.1.0`):**
  * Novas funcionalidades completas e retrocompatíveis.
  * Novos comandos ou novas flags na CLI (ex: `install`, `update --force`).
  * Novos recursos de interação no Canvas (ex: novas alças, detecção de estados `hover:`/`focus:`, abas no HUD).
  * Suporte a novos frameworks, bibliotecas (Radix, Lucide) ou novos agentes.
* **PATCH (`+0.0.1` | ex: `1.1.0` → `1.1.1`):**
  * Correções de bugs e regressões.
  * Refinamentos visuais pontuais ou ajustes de layout CSS.
  * Otimizações de performance e expansão de testes automatizados.
  * Atualizações e correções de documentação.

### 2. Rotina Obrigatória de Registro
A cada ciclo de melhoria finalizado:
1. Atualize a chave `"version"` no `package.json`.
2. Adicione uma entrada formal no topo do `CHANGELOG.md` com a data atual e seções claras (`✨ Adicionado`, `🔄 Modificado`, `🐛 Corrigido`).
3. Atualize a badge de versão no `README.md` e a versão anotada no cabeçalho do `SKILL.md`.
4. Garanta que o commit no Git siga a convenção de Conventional Commits (`feat:`, `fix:`, `chore(release):`) para manter o repositório no GitHub impecável e organizado.
