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
     * Color Pickers de Fundo e Texto + `EyeDropper` + Pílula de Contraste WCAG ao vivo (`AA 4.8:1 ✅` ou `FAIL 2.1:1 ⚠️`).
     * Presets de Padding e Radius no Grid de 4pt/8pt + Inputs numéricos livres (que marcam `exactValueRequested: true` automaticamente).
     * Atalhos de Flexbox (`Row`, `Col`, `Center`, `Gap`) e edição de texto inline com duplo clique.

---

### Demanda 4 (MVP): TopBar, Ponte HTTP (`POST /apply`), Bootstrapper (`index.ts`) e Bundle Executável (`scripts/ajeito-canvas.js`)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/topbar-bridge.ts`: Barra superior minimalista contendo:
     * Alternador de Modo (**`✏️ Editar`** vs. **`👆 Interagir com a Página`**).
     * Alternador de Fidelidade (**`🧲 Padrão DS (Grid 8pt)`** vs. **`🎯 Pixel Exato`**).
     * Botões de **Subir Nível (`⬆️ Pai`)** e **Desfazer (`↩️ Undo`)** com contador de modificações.
     * Campo de nota rápida para o Agente (`userNotes`).
     * Botão principal **`✨ Ajeitar Código (Pronto)`** que faz `POST http://localhost:4747/apply` (e copia um resumo enxuto para o clipboard como fallback de segurança).
  2. `src-canvas/index.ts`: Orquestrador que conecta `ShadowHost`, `SessionStore`, `EventShield`, `SelectionEngine`, `SelectionOverlay`, `FloatingHUD`, `GizmoHandles`, `DragEngine` e `TopBarBridge`.
  3. `scripts/ajeito-canvas.js`: Bundle JavaScript autocontido (IIFE zero-dependências) pronto para ser servido imediatamente pelo `ajeito-server.mjs` sem exigir etapa de build externa no projeto do usuário.
  4. `tests/topbar-bridge.test.mjs`: Testes de regressão cobrindo rendering, alternância de modos, fidelidade e fallback de clipboard.

---

## 🚀 FASE 2 — PÓS-MVP (Figma Canvas Pro)

### Demanda 5 (Pós-MVP): Alças Internas de Border Radius e Barras de Padding no Canvas (`gizmo-handles.ts`)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/gizmo-handles.ts`: Renderiza internamente sobre a caixa do elemento selecionado:
     * 4 alças circulares internas de Border Radius (`nw`, `ne`, `se`, `sw`) com snap magnético nos degraus clássicos (0, 2, 4, 6, 8, 12, 16, 24, 32px) e mapeamento Tailwind (`rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`).
     * 4 barras internas violetas de Padding (`top`, `right`, `bottom`, `left`) com suporte a arraste simétrico com tecla `Alt` (`py-*`, `px-*`) e snap no grid de 4px.
     * Pílula de dica em tempo real (`.ajeito-gizmo-pill`) e overlay sombreado (`.ajeito-padding-shade`).
     * Integração direta com `SessionStore` gravando `actionType: 'corner-radius-dragged'` e `actionType: 'padding-dragged'`.
  2. `tests/gizmo-handles.test.mjs`: Cobertura de testes validando inicialização das alças, limiar mínimo de dimensões (44x32px), cálculo de Tailwind Intent e suporte simétrico com `Alt`.

---

### Demanda 6 (Pós-MVP): Smart Drag & Drop (Reordenação em Flex/Grid e Nudge com Réguas Estilo Figma) (`drag-engine.ts`)
* **Status:** ✅ Concluída.
* **Escopo:**
  1. `src-canvas/ui/drag-engine.ts`: Motor avançado de manipulação posicional com dois modos inteligentes:
     * **Modo A (Nudge com Réguas Figma):** Ativado com a tecla `Alt` ou em containers com elemento único, desenha linhas-guia vermelhas tracejadas (`.ajeito-distance-guide--h` e `.ajeito-distance-guide--v`) com badges em pixels indicando a distância real até o container pai, gravando `actionType: 'drag-nudged'` e `recordNudgeOffset`.
     * **Modo B (Smart Reorder em Flex/Grid):** Identifica orientação de linha/coluna, calcula o irmão mais próximo via distância Euclidiana e exibe o indicador de inserção azul (`.ajeito-drop-line`), registrando `recordReorderInParent`.
     * Ciclo de vida estrito via `enable()` / `disable()` com captura prioritária de eventos do mouse.
  2. `tests/drag-engine.test.mjs`: Testes de regressão validando cálculo de réguas estilo Figma, limiar de arraste (6px) e reordenação em containers flex/grid.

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