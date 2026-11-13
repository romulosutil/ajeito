# 🎨 Ajeito — Especificação de Produto, SDD & Plano de Demandas (100% Agent Skill)

---

# PARTE 1: Visão do Produto & Estratégia de Escopo (MVP vs. Pós-MVP)

## 1. O que é o "Ajeito"?
O **Ajeito** é uma **Agent Skill 100% autocontida** para Claude Code, Cursor e Windsurf que transforma qualquer aplicação web rodando em `localhost` em um **canvas de prototipação interativo (estilo Figma / Webflow)** — eliminando a necessidade de instalar extensões na Chrome Web Store e eliminando a complexidade do Chrome DevTools.

Quando o desenvolvedor digita **"bora ajeitar"** no chat do agente:
1. A própria Skill sobe um micro-servidor local (`http://localhost:4747`) em background e injeta automaticamente uma tag `<script src="http://localhost:4747/ajeito-canvas.js" defer data-ajeito="true">` no layout raiz do projeto.
2. O desenvolvedor vai para o navegador, passa o mouse e clica diretamente em qualquer botão, card ou texto (sem abrir o "Select Element" do DevTools e sem disparar os cliques reais da página), redimensiona pelas alças, muda cores com validação de contraste WCAG ao vivo, ajusta espaçamentos no Grid de 8pt (ou em pixels livres) e escolhe o escopo da mudança (**📍 Só na Tela**, **🧩 Componente Base** ou **🎨 Design System + `DESIGN.md`**).
3. Ao clicar em **"✨ Ajeitar Código (Pronto)"** na barra do navegador, o Canvas envia um `POST` direto para `localhost:4747/apply`. O agente (que já estava aguardando via `ajeito-cli.mjs wait`) recebe o payload JSON instantaneamente e edita os arquivos `.tsx`/`.vue`/`.css` com precisão cirúrgica.

## 2. Por que 100% Agent Skill (Sem Extensão do Chrome)?
* **Acesso Nativo ao `Main World`:** Como o script é carregado pela própria página em `localhost`, ele acessa diretamente `element.__reactFiber$`, `_debugSource`, `_debugStack` (React 19) e `__vueParentComponent` sem precisar das pontes assíncronas entre mundos isolados do Chrome Manifest V3.
* **Zero Copy-Paste:** O loop entre o clique no navegador e a edição do código pelo Claude acontece via HTTP local (`localhost:4747`), sem obrigar o usuário a dar `Ctrl+V` de blocos JSON gigantes no terminal.
* **Compatível com Modelos Rápidos (Haiku / Luna / Flash):** Como o script do navegador já resolve o caminho do arquivo (`fileName`), linha (`lineNumber`), sugestão de classe (`tailwindIntent`) e cálculo de contraste WCAG (`accessibilityCheck`), até modelos leves aplicam a mudança em 1 a 2 segundos via *Fast-Path*.

## 3. Divisão de Escopo: Fase 1 (MVP) vs. Fase 2 (Pós-MVP)

| Funcionalidade | Fase 1: MVP (Core Loop Funcional) | Fase 2: Pós-MVP (Figma Canvas Pro) |
| :--- | :--- | :--- |
| **Ativação & Servidor (`localhost:4747`)** | ✅ Comando `"bora ajeitar"` sobe servidor, injeta script e escuta via `wait`. | ✅ Suporte a WebSockets bidirecionais e Hot-Reload de tokens. |
| **Inspeção de Componentes & Design Atômico** | ✅ Leitura direta de React 16-19 / Vue 3 + Classificação em `atom`, `molecule`, `organism`, `page`. | ✅ Suporte estendido a SvelteKit, Solid e Web Components. |
| **Seleção Sem DevTools & Escudo de Eventos** | ✅ Hover/Click com bloqueio de cliques nativos + `Alt + Scroll` para subir/descer na hierarquia. | ✅ Árvore de camadas minimalista opcional (Layers Breadcrumb). |
| **Manipulação Geométrica** | ✅ Caixa de seleção com **8 alças de redimensionamento** (Snap 4pt/8pt ou livre com `Shift`). | ✅ **4 alças circulares internas de Border Radius** + **4 barras internas de Padding**. |
| **Movimentação & Layout** | ✅ Controles rápidos de Flexbox (`Row`, `Col`, `Center`, `Gap`) + Setas do teclado. | ✅ **Smart Drag & Drop** para reordenar irmãos em Flex/Grid com linha guia e Nudge com réguas vermelhas estilo Figma. |
| **Escopo & Design System Guardrails** | ✅ Seletor **`📍 Só na Tela`**, **`🧩 Comp. Base`**, **`🎨 DS + Docs`** + Toggle **Grid 8pt vs. Pixel Exato** + **Badge WCAG 2.1**. | ✅ Leitura prévia de paleta de tokens do `tailwind.config` dentro do Color Picker do navegador. |

---

# PARTE 2: Software Design Document (SDD)

## 1. Diagrama de Arquitetura e Fluxo de Dados

```
[ Usuário no Claude Code: "bora ajeitar" ]
       │
       ▼
[ SKILL.md ] ──(1. Bash)──► `node scripts/ajeito-cli.mjs start && inject`
       │                           │
       │                           ├──► Levanta `ajeito-server.mjs` (127.0.0.1:4747)
       │                           └──► Injeta `<script src="http://localhost:4747/ajeito-canvas.js" data-ajeito>` no layout.tsx / index.html
       │
       ├──(2. Bash)──► `node scripts/ajeito-cli.mjs wait` (Fica aguardando em GET http://127.0.0.1:4747/wait)
       │
       ▼
[ Navegador do Usuário (localhost:3000) ]
  Carrega `ajeito-canvas.js` no Main World e monta `#ajeito-root` (Shadow DOM Isolado):
  ├── `fiber-inspector.ts`  (Lê __reactFiber$, classifica Átomo/Molécula/Organismo/Página)
  ├── `event-shield.ts`     (Bloqueia cliques reais da página, habilita Ctrl+Z e Setas)
  ├── `selection-engine.ts` (Hover/Click, Alt+Scroll drill-down e detecção de listas .map)
  ├── `session-store.ts`    (Guarda diffs Before/After, TargetScope, DesignFidelity e calcula WCAG)
  ├── `selection-overlay.ts`(Caixa azul + 8 alças de resize com Snap 4pt/8pt)
  ├── `floating-hud.ts`     (Seletor de Escopo, Color Picker + Badge WCAG, Presets 8pt + Input Livre)
  └── `topbar-bridge.ts`    (Toggle Modo Editar/Interagir, Toggle Grid 8pt/Pixel Exato, Botão "✨ Ajeitar Código")
       │
       └──(3. Clique em "✨ Ajeitar Código")──► `POST http://localhost:4747/apply` (Envia AjeitoPayload JSON)
                                                        │
                                                        ▼
                                       `ajeito-cli.mjs wait` recebe o JSON no stdout e encerra com código 0
                                                        │
                                                        ▼
                                       [ Claude Code executa Fluxo B da SKILL.md ]
                                       Aplica mudanças no código-fonte (Fast-Path ou Deep-Path)
```

## 2. Estrutura de Diretórios da Skill (`.claude/skills/ajeito/`)

```text
.claude/skills/ajeito/
├── SKILL.md                           # Prompt de produção e regras do Agente ("bora ajeitar")
├── live_ui_editor_production_spec.md  # Este documento de Especificação e SDD
├── scripts/
│   ├── ajeito-server.mjs              # Micro-servidor HTTP zero-dependências (porta 4747)
│   ├── ajeito-cli.mjs                 # CLI orquestradora (start, inject, wait, clean)
│   └── ajeito-canvas.js               # Bundle IIFE autocontido servido para o navegador
└── src-canvas/                        # Código-fonte modular em TypeScript do Canvas Visual
    ├── index.ts                       # Bootstrapper principal e montagem do Shadow DOM
    ├── types/
    │   └── schema.ts                  # Contratos TypeScript (AjeitoPayload, TargetScopeMode, etc.)
    ├── core/
    │   ├── fiber-inspector.ts         # Extração de React Fiber / Vue e Design Atômico
    │   ├── event-shield.ts            # Bloqueio de eventos nativos (useCapture: true)
    │   ├── selection-engine.ts        # Raycasting, Alt+Scroll e detecção de .map()
    │   └── session-store.ts           # Estado Before/After, Undo Stack e cálculo WCAG 2.1
    └── ui/
        ├── shadow-host.ts             # Container #ajeito-root com Shadow DOM e CSS isolado
        ├── selection-overlay.ts       # Caixa de seleção, pílula atômica e 8 alças de resize
        ├── floating-hud.ts            # HUD contextual (Escopo, Cores+WCAG, Grid 8pt + Input Livre)
        ├── topbar-bridge.ts           # Barra superior, toggle de fidelidade e envio POST /apply
        ├── gizmo-handles.ts           # (Pós-MVP) Alças internas de Border Radius e Padding
        └── drag-engine.ts             # (Pós-MVP) Smart Reorder em Flex/Grid e réguas de distância
```

---

# PARTE 3: Plano de Execução em Demandas Atômicas (Gemini / Claude Friendly)

O projeto está dividido em **4 Demandas de MVP** (para colocar o ciclo completo no ar rapidamente) e **2 Demandas de Pós-MVP** (refinamento avançado estilo Figma Pro).

---

## 📦 FASE 1 — MVP (Core Loop & Inspector Visual)

### Demanda 1 (MVP): Contratos TypeScript (`schema.ts`), Micro-Servidor (`ajeito-server.mjs`), CLI (`ajeito-cli.mjs`) e `SKILL.md`
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/types/schema.ts`: Define `AjeitoPayload`, `ElementModificationRecord`, `TargetScopeMode` (`instance-only`, `component-definition`, `design-system-and-docs`), `DesignFidelityMode` (`snap-to-system`, `exact-pixel`), `AtomicDesignRole` (`atom`, `molecule`, `organism`, `page`) e `AccessibilityContrastCheck`.
  2. `scripts/ajeito-server.mjs`: Servidor HTTP Node.js zero-dependências na porta `4747` com CORS liberado para redes privadas, servindo `/ajeito-canvas.js`, recebendo `POST /apply` e destravando `GET /wait`.
  3. `scripts/ajeito-cli.mjs`: Comandos `start`, `inject` (auto-detecta `layout.tsx`, `index.html`, `_document.tsx`), `wait` e `clean`.
  4. `SKILL.md`: Instruções completas do agente com gatilho `"bora ajeitar"` e roteamento *Fast-Path* vs. *Deep-Path*.

---

### Demanda 2 (MVP): Motor de Inspeção Fiber, Design Atômico, Escudo de Eventos e Session Store
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/core/fiber-inspector.ts`: Lê `__reactFiber$` (React 16–19, incluindo parser de `_debugStack`), `__vueParentComponent` e atributos `data-*`, montando a pilha `componentStack` e classificando cada frame em `atom`, `molecule`, `organism` ou `page`.
  2. `src-canvas/core/event-shield.ts`: Intercepta cliques, submits e links na fase de captura (`useCapture: true`) exceto dentro de `#ajeito-root`, além de gerenciar `Ctrl+Z`, `Escape` e Setas do teclado.
  3. `src-canvas/core/selection-engine.ts`: Seleção via `elementFromPoint`, navegação `Alt + Scroll` para subir/descer entre Átomo e Molécula, e heurística `detectListContext` para identificar itens gerados por `.map()`.
  4. `src-canvas/core/session-store.ts`: Armazena o estado `before`/`after`, controla `targetScope` e `designFidelity`, preserva `exactValueRequested` quando o usuário escolhe medidas fora do múltiplo de 8 e calcula a luminância relativa WCAG 2.1 (`AAA`, `AA`, `AA-Large`, `FAIL`).

---

### Demanda 3 (MVP): Shadow DOM Host, Caixa de Seleção com 8 Alças de Resize e HUD Flutuante
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/shadow-host.ts`: Cria o elemento `#ajeito-root` com Shadow DOM (`mode: 'open'`) e folha de estilos CSS 100% isolada.
  2. `src-canvas/ui/selection-overlay.ts`: Renderiza a caixa tracejada de hover e a caixa sólida de seleção com a pílula atômica (`[Átomo] Button 📍 Tela`) e as **8 alças de redimensionamento** (com Snap magnético de `4px` no modo padrão ou livre de `1px` segurando `Shift`).
  3. `src-canvas/ui/floating-hud.ts`: Painel flutuante arrastável contendo:
     * Seletor de Escopo (**`📍 Só na Tela`** | **`🧩 Comp. Base`** | **`🎨 DS + Docs`**).
     * Seletor de Lista (`🔁 Todos (N)` | `1️⃣ Só item #X`) quando aplicável.
     * Color Pickers de Fundo e Texto + `EyeDropper` + Pílula de Contraste WCAG ao vivo (`AA 4.8:1 ✅` ou `FAIL 2.1:1 ⚠️`), amostragem em múltiplos pontos de gradientes e imagens (WCAG SC 1.4.3) e botão de Auto-correção para 4.5:1 (`Auto 4.5:1 🪄`).
     * Presets de Padding e Radius no Grid de 4pt/8pt + Inputs numéricos livres (que marcam `exactValueRequested: true` automaticamente).
     * Atalhos de Flexbox (`Row`, `Col`, `Center`, `Gap`) e edição de texto inline com duplo clique.

---

### Demanda 4 (MVP): TopBar, Ponte HTTP (`POST /apply`), Bootstrapper (`index.ts`) e Bundle Executável (`scripts/ajeito-canvas.js`)
* **Status:** ✅ Concluída (com Histórico de Refazer / Redo e Persistência de Sessão em localStorage).
* **Escopo:**
  1. `src-canvas/ui/topbar-bridge.ts`: Barra superior minimalista contendo:
     * Alternador de Modo (**`✏️ Editar`** vs. **`👆 Interagir com a Página`**) com persistência de estado.
     * Alternador de Fidelidade (**`🧲 Padrão DS (Grid 8pt)`** vs. **`🎯 Pixel Exato`**).
     * Botões de **Subir Nível (`⬆️ Pai`)**, **Desfazer (`↩️ Undo`)**, **Refazer (`↪️ Redo`)** e **Limpar Sessão (`🗑️ Limpar`)** com contador de modificações e controle visual `disabled`.
     * Campo de nota rápida para o Agente (`userNotes`).
     * Botão principal **`✨ Ajeitar Código (Pronto)`** que faz `POST http://localhost:4747/apply` (e limpa automaticamente o cache local após sucesso).
  2. `src-canvas/core/session-store.ts`:
     * Pilhas independentes de Undo e Redo (`undoStack` e `redoStack`) com suporte a mutações de estilo, texto e reordenação DOM.
     * Métodos `canUndo()`, `canRedo()`, `getUndoCount()`, `getRedoCount()`, `undoLastAction()` e `redoLastAction()`.
     * Persistência completa no `localStorage` via `persistToLocalStorage()`, `restoreFromLocalStorage()`, `clearLocalStorage()` e `clearSession(resetDom)`.
  3. `src-canvas/core/event-shield.ts`:
     * Interceptação de atalhos globais de Redo (`Ctrl+Shift+Z` / `Cmd+Shift+Z` e `Ctrl+Y` / `Cmd+Y`).
  4. `src-canvas/index.ts`: Orquestrador que conecta `ShadowHost`, `SessionStore`, `EventShield`, `SelectionEngine`, `SelectionOverlay`, `FloatingHUD`, `GizmoHandles`, `DragEngine` e `TopBarBridge`, restaurando sessão prévia do `localStorage` no startup.
  5. `scripts/ajeito-canvas.js`: Bundle JavaScript autocontido (IIFE zero-dependências) atualizado com suporte total a Redo e persistência.
  6. `tests/topbar-bridge.test.mjs` e `tests/undo-redo-storage.test.mjs`: Testes de regressão e validação algorítmica cobrindo ciclos de Undo/Redo, persistência e fallback.

---

## 🚀 FASE 2 — PÓS-MVP (Figma Canvas Pro)

### Demanda 5 (Pós-MVP): Alças Internas de Border Radius e Barras de Padding no Canvas (`gizmo-handles.ts`)
* **Status:** ✅ Concluída (com Desacoplamento de Cantos via Alt, Ajuste Uniforme nos 4 Lados via Alt+Shift, Guarda de Overflow-Hidden e Guarda contra Colapso de Conteúdo).
* **Escopo:**
  1. `src-canvas/ui/gizmo-handles.ts`: Renderiza internamente sobre a caixa do elemento selecionado:
     * 4 alças circulares internas de Border Radius (`nw`, `ne`, `se`, `sw`) com snap magnético nos degraus clássicos (0, 2, 4, 6, 8, 12, 16, 24, 32px) e mapeamento Tailwind (`rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`).
     * **Desacoplamento de Cantos Individuais (Alt):** Ao segurar a tecla `Alt`, desacopla e ajusta cirurgicamente apenas aquele canto (`borderTopLeftRadius`, `borderTopRightRadius`, `borderBottomRightRadius`, `borderBottomLeftRadius`) gerando Tailwind Intent específico (`rounded-tl-*`, `rounded-tr-*`, etc.) e insets geométricos independentes.
     * **Guarda de `overflow-hidden`:** Ativa automaticamente `overflow: hidden` (`overflow-hidden`) ao aplicar raio de borda em containers com filhos para evitar vazamento visual, além de guardar as alças contra clipping fora de containers ancestrais com overflow.
     * 4 barras internas violetas de Padding (`top`, `right`, `bottom`, `left`) com suporte a arraste individual, arraste simétrico com tecla `Alt` (`py-*`, `px-*`) e **ajuste uniforme simultâneo nos 4 lados com `Alt + Shift` (`p-*`)**, com snap no grid de 4px ou modo exato.
     * **Guarda contra Colapso de Conteúdo (Content Collapse Guard):** Monitora a área interna disponível calculando as dimensões de filhos e limiares de segurança (mínimo de 16px). Clampa matematicamente o padding máximo permitido (`maxPad`), impedindo que o respiro esmague o conteúdo a zero, com badge visual em tempo real `[guarda contra colapso]` e realce `.ajeito-gizmo-pill--guarded`.
     * Pílula de dica em tempo real (`.ajeito-gizmo-pill`) e overlay sombreado (`.ajeito-padding-shade`).
     * Integração direta com `SessionStore` gravando `actionType: 'corner-radius-dragged'` e `actionType: 'padding-dragged'`.
  2. `tests/gizmo-handles.test.mjs`: Cobertura de testes validando inicialização das alças, limiar mínimo de dimensões (44x32px), cálculo de Tailwind Intent, suporte simétrico de padding, ajuste uniforme nos 4 lados com Alt+Shift, guarda contra colapso de conteúdo, desacoplamento de cantos com `Alt` e guarda de `overflow-hidden`.

---

### Demanda 6 (Pós-MVP): Smart Drag & Drop (Reordenação em Flex/Grid, Grid Quebrado, FLIP Animation e Nudge com Réguas Estilo Figma) (`drag-engine.ts`)
* **Status:** ✅ Concluída (com suporte a FLIP Animation, Grid Quebrado/Wrap e Coleções `.map()`).
* **Escopo:**
  1. `src-canvas/ui/drag-engine.ts` e `src-canvas/core/session-store.ts`: Motor avançado de manipulação posicional com dois modos inteligentes:
     * **Modo A (Nudge com Réguas Figma nos 4 Lados e Irmãos):** Ativado com a tecla `Alt` (inspeção contínua em keydown/keyup), arraste livre ou setas do teclado. Desenha linhas-guia vermelhas tracejadas nos 4 lados (`.ajeito-distance-guide--top`, `.ajeito-distance-guide--bottom`, `.ajeito-distance-guide--left`, `.ajeito-distance-guide--right`) com badges em pixels indicando a distância real até o container pai ou irmãos adjacentes com caixa de destaque (`.ajeito-distance-sibling-box`). Executa tradução semântica de Nudge no `SessionStore.recordNudgeOffset`: traduz para auto-margin (`ml-auto`, `mt-auto`) em empurrões de extremidade, para `gap-*` no container pai quando há múltiplos irmãos em Flex/Grid, ou margem pontual no filho.
     * **Modo B (Smart Reorder em Flex/Grid com Grid Quebrado):** Particionamento dinâmico 2D em linhas (`LayoutRowGroup`), identificação precisa da linha ativa em containers com `flex-wrap: wrap` ou multi-row CSS Grid, e posicionamento vertical da linha guia (`.ajeito-drop-line`) alinhada ao elemento ativo.
     * **Animação Fluida FLIP (First, Last, Invert, Play):** Transição acelerada por GPU a 60fps com curva spring `cubic-bezier(0.2, 0, 0, 1)`, tanto no drop quanto no undo (`Ctrl+Z`).
     * **Detecção e Reordenação em `.map()`:** Identificação de coleções iteradas via `.map()` e chaves React Fiber (`key`, `siblingKeys`), gravando `isMapList: true` e `suggestedAction` semântica para reordenar o array de dados ao invés de duplicar marcações JSX.
     * Ciclo de vida estrito via `enable()` / `disable()` com captura prioritária de eventos do mouse.
  2. `tests/drag-engine.test.mjs`: Testes de regressão validando cálculo de réguas estilo Figma, limiar de arraste (6px), reordenação em containers flex/grid, animação FLIP, particionamento de grid quebrado (wrap) e detecção de listas `.map()`.

---

### Demanda 7 (Pós-MVP): Reconhecimento de Comportamentos e Impacto em Regras CSS (`behaviorContext`)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/core/fiber-inspector.ts` (`detectComponentBehaviors`):
     * Detecta semântica nativa e roles ARIA (`button`, `a`, `role="button"`, `role="tab"`).
     * Lê atributos de estado Radix / ARIA (`data-state="open"|"checked"`, `aria-expanded`, `aria-selected`).
     * Inspeciona React Fiber (`onClick`, `onMouseEnter`, `onFocus`, `useState` / `useReducer` em `memoizedState`).
     * Extrai classes utilitárias ativas de pseudo-classes (`hover:*`, `focus:*`, `data-[state=...]:*`, `transition-*`).
     * Gera avisos contextuais de impacto no CSS (`cssImpactNotes`).
  2. `src-canvas/core/session-store.ts` & `src-canvas/types/schema.ts`:
     * Incorpora `behaviorContext` no `ElementModificationRecord`.
     * Adiciona `InteractiveStateTarget` (`default`, `hover`, `focus`, `active`, `open`) e método `setElementStateTarget`.
     * `inferTailwindIntent` aplica prefixos adequados para estados (`hover:bg-...`, `focus:ring-...`, `data-[state=open]:...`).
  3. `src-canvas/ui/selection-overlay.ts` & `src-canvas/ui/floating-hud.ts`:
     * Renderiza pílula `.ajeito-behavior-pill` no badge de seleção.
     * Renderiza seção `.ajeito-section--behaviors` no HUD com chips de comportamento, seletor de estado alvo (`🟢 Padrão`, `✨ Hover`, `🎯 Foco`, `📂 Aberto`) e alerta de impacto CSS.
  4. `SKILL.md`:
     * Adiciona o Passo 2.5 orientando o Agente a harmonizar estados interativos ao modificar o estilo base, proteger variantes condicionais e direcionar classes a estados específicos.
  5. `tests/behavior-detection.test.mjs`:
     * Testes unitários completos cobrindo semântica DOM, ARIA, Fiber, classes utilitárias, direcionamento por estado alvo e integração UI.


---

### Demanda 8 (Pós-MVP): Redimensionamento Horizontal e Vertical Pro (`selection-overlay.ts` & `session-store.ts`)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/selection-overlay.ts`:
     * **Compensação de Âncora nos Eixos O/N (West / North):** Mantém matematicamente fixo o lado oposto (Leste e Sul) na tela durante o arraste das alças Oeste (`w`, `nw`, `sw`) e Norte (`n`, `nw`, `ne`), ajustando `marginLeft` / `marginTop` no fluxo normal e `left` / `top` em elementos posicionados.
     * **Trava de Proporção (Aspect Ratio Lock):** Botão interativo `.ajeito-ratio-lock-btn` com ícones SVG inline (`lock` / `unlock`) no `dimPill` e atalho com tecla `Shift` para manter proporção constante ($W/H$) nos 4 cantos e 4 eixos.
     * **Guards Responsivos (Mobile Overflow & Content Protection):** Clamping de viewport, recomendação automática de `w-full max-w-[...px]` quando largura ultrapassa 340px em não-átomos, e uso estrito de `minHeight` (`min-h-*`) em moléculas/organismos para prevenir corte de conteúdo.
     * **Suporte a CSS Grid (`col-span-*` e `row-span-*`):** Detecção automática de container pai `display: grid`, leitura de faixas e gap, snap magnético em colunas (`gridColumn: span X` / `col-span-full`) sem quebrar o layout com larguras fixas em pixels.
  2. `src-canvas/core/session-store.ts` & `src-canvas/types/schema.ts`:
     * Contratos `AnchorCompensationDiff`, `GridSpanDiff` e `ResponsiveGuardInfo`.
     * Métodos `recordAnchorCompensation`, `recordGridSpan` e `recordAspectRatioLocked`.
     * Extensão de `inferTailwindIntent` para `gridColumn`, `gridRow`, `minHeight` e guards responsivos.
  3. `tests/resize-features.test.mjs`:
     * 21 testes unitários automatizados validando compensação de âncora, trava de proporção, guards responsivos e suporte a grid.

---

### Demanda 9 (Pós-MVP): Bundler Embutido Zero-Configuração e Canal SSE Bidirecional (Servidor HTTP & CLI Nativa)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `scripts/ajeito-bundler.mjs`: compila `src-canvas/` em `scripts/ajeito-canvas.js` (IIFE) sem dependências externas — grafo de dependências com ordenação topológica, remoção de tipos TS, validação de sintaxe pós-build, cache por hash e modo `--watch`.
  2. `scripts/ajeito-server.mjs`: `GET/POST /events` (SSE com `handshake`, `ping` e broadcast por `target`), eventos `apply`/`apply-ack` em `POST /apply`, `/health` com métricas SSE, rebuild sob demanda de `/ajeito-canvas.js` e `AJEITO_WATCH=1` (`reload` + `toast`).
  3. `scripts/ajeito-cli.mjs`: comandos `build [--watch]`, `emit <evento>` e `start --watch`.
  4. `src-canvas/core/sse-client.ts`, `src-canvas/index.ts` e `src-canvas/ui/topbar-bridge.ts`: cliente `EventSource` com reconexão, eventos `agent-status`, `toast`, `reload` e `highlight`, e pílula de status SSE.
  5. `tests/ajeito-bundler.test.mjs` e `tests/sse-server.test.mjs`.

---

### Demanda 10 (Pós-MVP): Snippet com Diff de Código JSX ao Vivo & Suporte a CSS Modules no Dev Mode do HUD
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/floating-hud.ts`: `generateJsxDiffSnippet` (diff `-`/`+` da tag JSX, texto e reordenação `.map()`), `generateCssModuleRule` (regra com estados e `transform`/dimensões), `detectCssModuleClass`, `getCssModuleFileName` e `mergeTailwindClasses`.
  2. Dev Mode com abas **Tailwind CSS** / **CSS Modules**, badge `LIVE`, botões **Copiar JSX** / **Copiar CSS** e seleção automática de CSS Modules quando o elemento já usa módulo.
  3. `src-canvas/ui/shadow-host.ts`: estilos das linhas de diff e badges.
  4. `tests/dev-mode-jsx-diff.test.mjs`.

---

### Demanda 11 (Pós-MVP): Preservação de Filhos JSX e Rich-Text Básico na Edição Inline de Texto
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/types/schema.ts`:
     * Contratos `PreservedChildType`, `PreservedChildNodeInfo`, `RichTextFormatTag`, `InterpolationHint`.
     * Extensão de `TextContentDiff` com `originalHtml`, `currentHtml`, `hasPreservedChildren`, `preservedChildren`, `hasInterpolations`, `interpolationHints`, `richTextTags` e `suggestedReplacement`.
  2. `src-canvas/core/fiber-inspector.ts`:
     * `detectPreservedChildren(el, fiber)`: varre nós filhos preservando ícones SVG, badges, slots e elementos customizados com extração de tag, classes e HTML.
     * `detectInterpolations(el, fiber)`: inspeciona props e estado no React Fiber para identificar interpolações dinâmicas JSX (`{user.name}`, props).
     * `extractRichTextTags(el)`: detecta marcações semânticas ricas (`strong`, `em`, `u`, `code`).
  3. `src-canvas/core/selection-engine.ts`:
     * Duplo-clique refinado suportando elementos com múltiplos filhos estruturados (botões com ícones, badges, textos compostos).
  4. `src-canvas/ui/floating-hud.ts`:
     * `enableInlineTextEdit(el)`: isola nós filhos não-textuais como ilhas atômicas via `contenteditable="false"`, foca exclusivamente o primeiro nó de texto puro, e monta barra de formatação flutuante `.ajeito-inline-toolbar` com atalhos de rich-text (`Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+\``), pílulas informativas de filhos/interpolações protegidos e botões de confirmação/cancelamento.
  5. `src-canvas/core/session-store.ts`:
     * Histórico de Undo/Redo com restauração atômica de `previousHtml`/`newHtml`, garantindo 0% de perda ou corrupção de tags SVG/JSX ao desfazer/cancelar.
     * Síntese de `suggestedReplacement` cirúrgico orientando o agente a manter ícones e posições relativas.
  6. `src-canvas/ui/shadow-host.ts`:
     * Estilos encapsulados para barra de formatação inline, botões de ação e badges de status.
  7. `tests/inline-text-editing.test.mjs`:
     * 22 testes unitários automatizados cobrindo detecção de filhos, interpolações, rich-text, undo/redo de HTML e atalhos.

---

### Demanda 12 (Pós-MVP): Paleta de Cores Oficial do Tailwind CSS & Integração com Seletor de Escopo & Fidelidade
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/core/session-store.ts`:
     * Catálogo canônico `TAILWIND_PALETTE` com todas as 22 famílias oficiais completas (`slate`, `gray`, `zinc`, `neutral`, `stone`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`) e seus 11 tons (`50-950`) + `white` e `black` (244 cores).
     * Métodos `getTailwindPalette()`, `resolveTailwindColor(name)`, `findTailwindToken(hex)` e gerador de HTML5 `generateTailwindColorDatalistHtml(id)`.
     * Integração de fidelidade em `recordStyleChange`: sob `designFidelity === 'snap-to-system'`, tokens do Tailwind forçam `exactValueRequested: false`, preservam conformidade com o Design System e gravam o metadado `tokenName`.
  2. `src-canvas/types/schema.ts`:
     * Extensão de `StyleValueDiff` com `tokenName?: string`.
  3. `src-canvas/ui/shadow-host.ts`:
     * Injeção de `<datalist id="ajeito-tailwind-palette">` no interior da Shadow Root para integração semântica com os seletores nativos do navegador.
     * Estilização isolada com design Figma UI3 / Linear para o painel de paleta, seletor de alvo, barra de famílias com indicadores coloridos, grid de swatches e badge de escopo temático.
  4. `src-canvas/ui/floating-hud.ts`:
     * Botão toggle com ícone de paleta (`#ajeito-btn-toggle-palette`) na linha de cores do HUD.
     * Painel expansível `.ajeito-tailwind-palette-panel` com seletor de alvo (`Fundo`, `Texto`, `Borda`), barra de famílias e grid de tons 6x2 sem transbordamento visual (<320px).
     * Associação dos inputs nativos `#ajeito-color-bg`, `#ajeito-color-fg` e `#ajeito-color-border` ao datalist via `list="ajeito-tailwind-palette"`.
     * Pílula de token reconhecido (`.ajeito-token-pill`), feedback em toast e recálculo dinâmico de WCAG 2.1.
  5. `scripts/ajeito-server.mjs`:
     * Endpoints HTTP `GET /tailwind-config` e `GET /tokens` servindo as cores oficiais e realizando merge dinâmico com arquivos locais de configuração (`tailwind.config.{js,cjs,mjs,ts}`).
  6. `tests/tailwind-color-palette.test.mjs` & `tests/cli-server.test.mjs`:
     * 17 testes unitários automatizados validando integridade da paleta (244 cores), datalist HTML5, painel do HUD, contratos de Escopo & Fidelidade e rotas HTTP do servidor.
