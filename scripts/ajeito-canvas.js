/**
 * Ajeito — Bundle Executável IIFE (`scripts/ajeito-canvas.js`)
 * Arquivo pronto para execução direta no navegador servido por `ajeito-server.mjs`
 * em `http://localhost:4747/ajeito-canvas.js`.
 * Gerado automaticamente pelo Bundler Embutido Zero-Configuração do Ajeito.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || window.__AJEITO_INSTANCE__) {
    return;
  }

  // ============================================================================
  // MÓDULO: src-canvas/types/schema.ts
  // ============================================================================

  /**
   * Ajeito — Contrato de Dados Central (SDD Schema)
   * Define a comunicação entre o Canvas Interativo no navegador (Main World)
   * e a Agent Skill no Claude Code / Cursor via localhost:4747.
   */

       // Auto-correção de contraste WCAG (botão do HUD)

  /**
   * Define ONDE a alteração de um componente deve ser aplicada pelo Agente:
   * - 'instance-only': Edita apenas a chamada na tela/página atual (Call-Site override via className/props).
   * - 'component-definition': Edita o arquivo base do componente (ex: src/components/ui/button.tsx) afetando todo o app.
   * - 'design-system-and-docs': Edita o componente base, atualiza tokens globais (globals.css / tailwind.config) E documenta no DESIGN.md.
   */


  /**
   * Define como o Agente deve tratar medidas quebradas (ex: 13px, 23px) e cores fora dos tokens:
   * - 'snap-to-system': Arredonda arrastes próximos para a escala do Design System (ex: Grid de 4pt/8pt, tokens de cor e variantes de Átomos).
   * - 'exact-pixel': Força o uso exato do valor arbitrário escolhido pelo usuário (ex: p-[13px], bg-[#1a2b3c]), mesmo fora do múltiplo de 8.
   */


  /**
   * Classificação em Design Atômico inferida pelo caminho do arquivo e complexidade do componente:
   * - 'atom': Componentes base indivisíveis (/ui/, /atoms/, Button, Input, Badge, Icon, Avatar).
   * - 'molecule': Grupos simples de átomos (/molecules/, SearchBar, FormField, StatCard, NavItem).
   * - 'organism': Seções complexas (/organisms/, Header, PricingTable, Sidebar, HeroSection).
   * - 'page': Templates ou rotas (/app/, /pages/, /views/).
   */


  /**
   * Define se a edição em um item repetido (.map) vale para toda a lista ou apenas para o índice clicado.
   */


  /**
   * Categorias de comportamentos interativos detectados em um componente:
   * - 'clickable': Elementos clicáveis (onClick, button, a[href], role="button", cursor pointer).
   * - 'hoverable': Possui estilos ou listeners de hover (classes hover:*, onMouseEnter/Leave).
   * - 'focusable': Recebe foco de teclado ou entrada (focus:*, focus-visible:*, tabIndex >= 0, inputs).
   * - 'toggleable': Alterna estado marcado/desmarcado (data-state=checked, switch, checkbox, aria-pressed).
   * - 'collapsible': Expande/recolhe conteúdo (data-state=open/closed, aria-expanded, dropdown, accordion, dialog, popover).
   * - 'stateful': Possui gerenciamento de estado interno via hooks React (useState, useReducer) ou Vue setupState.
   * - 'form-control': Elemento de controle de formulário nativo ou customizado (input, textarea, select, form).
   * - 'animated': Possui transições CSS ou animações vinculadas a mudanças de estado.
   */


  /**
   * Estado alvo ativo para edição visual no HUD:
   * - 'default': Edita o estilo base padrão do elemento.
   * - 'hover': Edita especificamente a variante de hover (classes hover:*).
   * - 'focus': Edita especificamente a variante de foco (classes focus:* ou focus-visible:*).
   * - 'active': Edita a variante pressionada/ativa (classes active:*).
   * - 'open': Edita a variante condicional de estado aberto (classes data-[state=open]:* ou aria-expanded:*).
   */


  /**
   * Informações completas sobre comportamentos e estados detectados em um componente.
   * Utilizado pelo Canvas para renderizar badges e seletores de estado no HUD, e pelo
   * Agente (Claude/Gemini/Cursor) para harmonizar regras CSS sem quebrar interatividade.
   */
                              

  /** Tema de cor ativo da página no momento da edição. */


  /**
   * Fronteira do elemento selecionado (opcional, 1.19+): `<iframe>` (caixa opaca, conteúdo não editável)
   * ou elemento dentro de Shadow DOM aberto (selectorPath relativo à shadow root).
   */
                                          

  /** Como as instâncias iguais da página foram reconhecidas (ver `ElementModificationRecord.pageInstances`). */
       

  /**
   * Eventos trafegados no Canal SSE Bidirecional entre Navegador, Servidor e Agente
   */


  /** Fase do ciclo de aplicação de um payload (`POST /apply` -> agente -> código). */


  /**
   * Evento SSE `apply-status` (1.22+): progresso da aplicação do último payload, emitido pelo servidor
   * (`queued`/`delivered` ao receber o `/apply`) e pelo agente (`working`/`done`/`failed`).
   */


  /**
   * Detalhes de um erro de sintaxe AST identificado antes da gravação em disco.
   */


  /**
   * Resultado da auditoria de sintaxe AST executada no Fast-Path / Handoff.
   */


  /**
   * Resultado da operação de gravação segura com proteção contra quebra de AST.
   */


  /** Geometria do registro (width/height/nudge/anchor/grid) e a chave de dimensão espelhada de `styleDiff`. */


  /** Opções de `recordStyleChange` (e de tudo que o encaminha: HUD, drag, undo/redo). */


  /** Detalhes opcionais de `recordTextChange` (HTML antes/depois, filhos preservados, interpolações). */


  /**
   * `CSSStyleDeclaration` (inline ou computada) lida/escrita por nome dinâmico de propriedade
   * (camelCase, vindo de `styleDiff`): o DOM tipa só as chaves conhecidas, daí o índice de string.
   */


  /**
   * Internals de framework (React Fiber, `type`, `_debugOwner`, `_debugInfo`, props; instância Vue):
   * API NÃO pública, o formato muda por versão e por bundler (Next/Vite), então não há tipo estável.
   * Ficam como `any` nomeado e sempre defensivo (checam `typeof`/`Array.isArray` antes de usar).
   */


  /** Objeto de props genérico (props React/Vue extraídas e higienizadas): chaves e valores arbitrários. */

  // ============================================================================
  // MÓDULO: src-canvas/core/event-shield.ts
  // ============================================================================

  /**
   * Ajeito — Event Shield (Bloqueador de Eventos Nativos da Página)
   * Quando o modo de edição do Ajeito está ativo ("Editar"), este módulo intercepta
   * cliques, submits de formulários e navegação de links `<a href>` na fase de captura
   * (`useCapture: true`), permitindo que o usuário clique em botões de Checkout/Login
   * para editá-los sem disparar as ações reais da aplicação.
   */



  /** Tipos de <input> sem entrada de texto (sem undo nativo): Ctrl+Z vai para o undo global. */
  const NON_TEXT_INPUT_TYPES = new Set([
    'color', 'range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image', 'hidden',
  ]);

  class EventShield {
    active = false;
    isInlineEditingText = false;
    callbacks;

    boundPointerInterceptor;
    boundKeydownInterceptor;

    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.boundPointerInterceptor = this.handlePointerOrFormEvent.bind(this);
      this.boundKeydownInterceptor = this.handleKeydown.bind(this);
    }

    /**
     * Verifica se o evento originou dentro da UI isolada do próprio Ajeito (`#ajeito-root`).
     */
    static isEventInsideAjeitoUI(e) {
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        for (const node of path) {
          if (node instanceof HTMLElement && node.id === 'ajeito-root') {
            return true;
          }
        }
      }
      const target = e.target;
      return Boolean(target && target.closest && target.closest('#ajeito-root'));
    }

    /**
     * Alvo do teclado é um campo editável da PÁGINA (input/textarea/select/contenteditable)?
     * Usa o primeiro nó de composedPath() para enxergar dentro de Shadow DOM aberto.
     */
    static isEditableKeyTarget(e) {
      let node = e.target;
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        if (path && path.length > 0) node = path[0];
      }
      const el = node;
      if (!el) return false;
      if (el.isContentEditable) return true;
      const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    }

    /**
     * O alvo do teclado aceita digitação de texto (input textual/number editável, textarea, contenteditable)?
     * Nesses campos Ctrl+Z / Ctrl+Y pertencem ao undo NATIVO do campo. Controles não textuais do HUD
     * (input color/range/checkbox, botões, select, campos readonly/disabled) não têm undo nativo: ali o
     * Ctrl+Z deve acionar o undo global do Ajeito.
     */
    static isTextEntryTarget(e) {
      let node = e.target;
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        if (path && path.length > 0) node = path[0];
      }
      const el = node;
      if (!el) return false;
      if (el.isContentEditable) return true;
      const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
      if (tag === 'TEXTAREA') return !(el).readOnly && !(el).disabled;
      if (tag === 'INPUT') {
        const input = el;
        if (input.readOnly || input.disabled) return false;
        const type = String(input.type || input.getAttribute?.('type') || 'text').toLowerCase();
        return !NON_TEXT_INPUT_TYPES.has(type);
      }
      return false;
    }

    enable() {
      if (this.active) return;
      this.active = true;

      const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
      for (const evtName of blockedEvents) {
        window.addEventListener(evtName, this.boundPointerInterceptor, true);
      }
      window.addEventListener('keydown', this.boundKeydownInterceptor, true);
    }

    disable() {
      if (!this.active) return;
      this.active = false;

      const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
      for (const evtName of blockedEvents) {
        window.removeEventListener(evtName, this.boundPointerInterceptor, true);
      }
      window.removeEventListener('keydown', this.boundKeydownInterceptor, true);
    }

    isActive() {
      return this.active;
    }

    setInlineEditingText(editing) {
      this.isInlineEditingText = editing;
    }

    handlePointerOrFormEvent(e) {
      if (!this.active) return;

      // Nunca bloqueia interações dentro do HUD ou da TopBar do Ajeito
      if (EventShield.isEventInsideAjeitoUI(e)) {
        return;
      }

      // O cursor é posicionado por mousedown. No duplo clique, preserve a seleção nativa de palavras,
      // sempre bloqueando a propagação para os handlers da página.
      if (this.isInlineEditingText && e.type === 'dblclick') {
        const target = e.target;
        if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
          e.stopImmediatePropagation();
          return;
        }
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    /** Trata Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z e Ctrl/Cmd+Y. Retorna true se o evento foi consumido. */
    dispatchUndoRedo(e) {
      if (!(e.ctrlKey || e.metaKey) || typeof e.key !== 'string') return false;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onUndoShortcut?.();
        return true;
      }
      if ((e.key.toLowerCase() === 'z' && e.shiftKey) || (e.key.toLowerCase() === 'y' && !e.shiftKey)) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onRedoShortcut?.();
        return true;
      }
      return false;
    }

    handleKeydown(e) {
      if (!this.active) return;
      if (e.isComposing || e.keyCode === 229) return;
      const insideUi = EventShield.isEventInsideAjeitoUI(e);
      const dialogOpen = insideUi && e.composedPath?.().some((node) =>
        (node).nodeName === 'DIALOG' && (node).open);
      const layersShortcut = e.altKey && (e.key.toLowerCase() === 'l' || e.code === 'KeyL');
      if (layersShortcut && !dialogOpen && !this.isInlineEditingText && this.callbacks.onToggleLayersShortcut &&
        !(insideUi ? EventShield.isTextEntryTarget(e) : EventShield.isEditableKeyTarget(e))) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onToggleLayersShortcut();
        return;
      }
      if (dialogOpen) return;

      // Se o foco está num input dentro do #ajeito-root ou em edição de texto inline, não intercepta digitação
      if (insideUi || this.isInlineEditingText) {
        // Foco em controle NÃO textual do HUD (color, range, botões, scrubber em exibição): o undo/redo
        // global funciona. Em campo de texto/number digitável, durante edição inline ou com menu aberto,
        // o Ctrl+Z segue nativo.
        if (!this.isInlineEditingText && insideUi && !EventShield.isTextEntryTarget(e)) {
          if (this.dispatchUndoRedo(e)) return;
        }
        // Durante a edição inline o Esc pertence ao editor (cancelEdit). Se o shield fechasse o HUD
        // aqui, finishCurrentInlineEdit() confirmaria o texto antes do cancelamento.
        if (e.key === 'Escape' && !this.isInlineEditingText && this.callbacks.onEscapePressed) {
          this.callbacks.onEscapePressed();
        }
        return;
      }

      // Campo editável da página: Enter, setas e Ctrl+Z pertencem ao campo (só Esc segue global).
      if (EventShield.isEditableKeyTarget(e)) {
        if (e.key === 'Escape' && this.callbacks.onEscapePressed) {
          e.preventDefault();
          e.stopPropagation();
          this.callbacks.onEscapePressed();
        }
        return;
      }

      // Atalho Global: Shift+Enter para subir na hierarquia para o container/componente Pai (estilo Figma)
      if (e.key === 'Enter' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectParentShortcut) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onSelectParentShortcut();
        return;
      }

      // Atalho Global: Enter para descer na hierarquia para o elemento/componente Filho (estilo Figma drill-down)
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectChildShortcut) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onSelectChildShortcut();
        return;
      }

      // Atalho Global: Ctrl+Z / Cmd+Z (Desfazer) e Ctrl+Shift+Z / Cmd+Shift+Z / Ctrl+Y (Refazer)
      if (this.dispatchUndoRedo(e)) return;

      // Atalho Global: Escape para limpar seleção atual
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onEscapePressed?.();
        return;
      }

      // Atalho: Setas do teclado para Nudge de espaçamento (1px normal, 8px com Shift)
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (this.callbacks.onArrowNudge) {
          e.preventDefault();
          e.stopPropagation();
          const step = e.shiftKey ? 8 : 1;
          const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
          const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
          this.callbacks.onArrowNudge(dx, dy, e.shiftKey);
        }
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/drag-input.ts
  // ============================================================================

  /**
   * Liga toque e caneta aos controles de arraste que já usam eventos de mouse.
   * O pointerdown cancelado suprime o mousedown de compatibilidade.
   */


  function bindDragStart(element, start) {
    element.addEventListener('mousedown', (event) => {
      if (event.button === 0) start(event);
    });
    element.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' && event.isPrimary && event.button === 0) start(event);
    });
  }

  /** Observa somente o ponteiro que iniciou o gesto. Devolve o cleanup para cancelamentos externos. */
  function listenForDrag(pointerId, move, end) {
    const moveType = pointerId === undefined ? 'mousemove' : 'pointermove';
    const upType = pointerId === undefined ? 'mouseup' : 'pointerup';
    const matches = (event) => pointerId === undefined ||
      ('pointerId' in event && event.pointerId === pointerId);
    const cleanup = () => {
      window.removeEventListener(moveType, onMove, true);
      window.removeEventListener(upType, onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('blur', onBlur);
    };
    const finish = (event) => {
      cleanup();
      end(event);
    };
    const onMove = (event) => {
      if (!matches(event)) return;
      if (event.buttons === 0) finish(null);
      else move(event);
    };
    const onUp = (event) => { if (matches(event)) finish(event); };
    const onCancel = (event) => { if (matches(event)) finish(null); };
    const onBlur = () => finish(null);
    window.addEventListener(moveType, onMove, true);
    window.addEventListener(upType, onUp, true);
    if (pointerId !== undefined) window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('blur', onBlur);
    return cleanup;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/pointer-gesture.ts
  // ============================================================================

  /**
   * Ajeito — Gesto de ponteiro (press / arraste / clique), lógica PURA sem DOM.
   *
   * Regras (estilo Figma):
   * - Pressionar sobre o elemento selecionado (ou um filho dele) e mover >= 6px => ARRASTAR o
   *   selecionado, sem perder a seleção.
   * - Pressionar e soltar sem mover (< 6px) => CLIQUE: promove a seleção ao container pai.
   * - 2º pointerdown em até 450ms no mesmo alvo => início de duplo clique: seleciona o alvo,
   *   nunca promove (senão a edição inline abriria no container).
   * - Shift / multi-seleção => só seleção, nunca arraste.
   * - contenteditable => ignorado (a seleção de texto pertence ao navegador).
   *
   * Este módulo é importado pelos testes via `module.stripTypeScriptTypes`: sem enums e sem
   * parameter properties; só funções e constantes.
   */

  /** Distância mínima (px, hipotenusa) para um press virar arraste. */
  const PRESS_DRAG_THRESHOLD_PX = 6;

  /** Janela (ms) entre dois pointerdown no mesmo alvo para contar como duplo clique. */
  const DOUBLE_PRESS_WINDOW_MS = 450;



  /**
   * - 'ignore': não é conosco (botão secundário, UI do Ajeito, contenteditable).
   * - 'select': seleciona o alvo; não há promoção ao pai.
   * - 'press-selected': press sobre o selecionado/filho; promoção ao pai e arraste ficam pendentes
   *   até saber se o usuário moveu o ponteiro.
   */


  function classifyPressDown(input) {
    if (input.button !== 0 || input.insideUI || input.editable) return 'ignore';
    if (input.shift || input.multi) return 'select';
    if (input.doubleSequence) return 'select';
    if (input.hasSelected && input.targetInsideSelected) return 'press-selected';
    return 'select';
  }



  /** Resultado de um press ao soltar: 'drag' (moveu >= limiar) ou 'promote' (clique simples). */


  function resolvePressOutcome(points) {
    const threshold = points.threshold === undefined ? PRESS_DRAG_THRESHOLD_PX : points.threshold;
    const moved = Math.hypot(points.endX - points.startX, points.endY - points.startY);
    // moved > 0: com limiar 0 (ou negativo), um press sem movimento algum continua sendo clique.
    return moved > 0 && moved >= threshold ? 'drag' : 'promote';
  }



  /** 2º pointerdown rápido (0 <= diff <= 450ms) no mesmo alvo = início de duplo clique. Relógio retrocedendo não conta. */
  function isDoublePress(previous, now, target) {
    if (!previous || previous.target !== target) return false;
    const diff = now - previous.time;
    return diff >= 0 && diff <= DOUBLE_PRESS_WINDOW_MS;
  }



  /** O arraste só começa com botão primário, fora da UI, sem edição, sem Shift/multi e com pai. */
  function shouldStartDrag(input) {
    if (input.button !== 0 || input.insideUI || input.editable) return false;
    if (input.shift || input.multi) return false;
    if (!input.hasSelected) return false;
    return input.hasParent !== false;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/source-paths.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: normalização de caminhos de arquivo e parser de stack trace (React 19 / SSR / Vite / Webpack).
   */

  /**
   * Normaliza caminhos de arquivos absolutos ou URLs do bundler (Vite/Webpack/Next.js)
   * para caminhos relativos limpos a partir da raiz do projeto (ex: "src/components/ui/button.tsx").
   */
  function normalizeSourceFilePath(rawPath) {
    if (!rawPath || typeof rawPath !== 'string') return null;

    let cleaned = rawPath
      .trim()
      .replace(/^webpack-internal:\/\/\/(\([^)]+\)\/)?/, '')
      .replace(/^file:\/\/\//, '')
      .replace(/^https?:\/\/[^/]+\//, '')
      .replace(/\?.*$/, '')
      .replace(/\\/g, '/');

    // Garante que o caminho inicie com barra para casar marcadores no início da string
    const withLeadingSlash = cleaned.startsWith('/') ? cleaned : '/' + cleaned.replace(/^\.\//, '');

    // Remove prefixos comuns de pastas do sistema até encontrar marcadores típicos de projeto
    const projectMarkers = ['/src/', '/app/', '/pages/', '/components/', '/packages/', '/apps/'];
    for (const marker of projectMarkers) {
      const idx = withLeadingSlash.indexOf(marker);
      if (idx !== -1) {
        return withLeadingSlash.slice(idx + 1);
      }
    }

    return cleaned.replace(/^\/+/, '') || null;
  }

  /**
   * Extrai arquivo, linha e coluna de uma string de Error Stack do React 19 (`_debugStack.stack`).
   */
  function parseReact19DebugStack(stackString) {
    const lines = stackString.split('\n');
    for (const line of lines) {
      // Ignora frames internos do node_modules ou chunks do próprio React
      if (
        line.includes('node_modules') ||
        line.includes('react-dom') ||
        line.includes('ajeito-canvas')
      ) {
        continue;
      }

      // Casa formatos: "at Button (http://localhost:3000/src/components/ui/button.tsx:18:11)"
      // ou "http://localhost:5173/src/App.tsx:42:7" ou Windows "at Button (C:\Users\...\Button.tsx:18:11)"
      const match = line.match(
        /(?:\(|at\s+)(https?:\/\/[^\s)]+|webpack-internal:\/\/\/[^\s)]+|file:\/\/\/[^\s)]+|[a-zA-Z]:[\\/][^\s)]+|\/[^\s)]+):(\d+):(\d+)\)?/
      );
      if (match) {
        const rawUrl = match[1];
        const lineNum = parseInt(match[2], 10);
        const colNum = parseInt(match[3], 10);
        return {
          fileName: normalizeSourceFilePath(rawUrl),
          lineNumber: Number.isNaN(lineNum) ? null : lineNum,
          columnNumber: Number.isNaN(colNum) ? null : colNum,
        };
      }
    }
    return { fileName: null, lineNumber: null, columnNumber: null };
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/atomic-design.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: classificação de Design Atômico (atom / molecule / organism / page) e detecção de primitivos do Design System.
   */



  const ATOM_NAME_PATTERNS =
    /^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;

  const MOLECULE_NAME_PATTERNS =
    /(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;

  const ORGANISM_NAME_PATTERNS =
    /(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;

  const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;

  /**
   * Determina se um arquivo ou componente pertence à camada de primitivos / Design System.
   */
  function isPrimitivePathOrName(fileName, componentName) {
    const lowerFile = (fileName || '').toLowerCase();
    if (
      lowerFile.includes('/ui/') ||
      lowerFile.includes('/atoms/') ||
      lowerFile.includes('/molecules/') ||
      lowerFile.includes('/primitives/') ||
      lowerFile.includes('/design-system/')
    ) {
      return true;
    }
    return ATOM_NAME_PATTERNS.test(componentName);
  }

  /**
   * Classifica o papel do componente dentro da arquitetura de Design Atômico
   * (`atom`, `molecule`, `organism`, `page`) combinando caminho do arquivo, nome e posição na pilha.
   */
  function classifyAtomicRole(fileName, componentName, stackDepthIndex) {
    const lowerFile = (fileName || '').toLowerCase();

    // 1. Verificação explícita por estrutura de pastas
    if (
      lowerFile.includes('/app/') ||
      lowerFile.includes('/pages/') ||
      lowerFile.includes('/routes/') ||
      lowerFile.includes('/views/')
    ) {
      if (
        lowerFile.endsWith('page.tsx') ||
        lowerFile.endsWith('page.jsx') ||
        lowerFile.endsWith('layout.tsx') ||
        PAGE_NAME_PATTERNS.test(componentName)
      ) {
        return 'page';
      }
    }

    if (lowerFile.includes('/atoms/') || lowerFile.includes('/ui/') || lowerFile.includes('/primitives/')) {
      return 'atom';
    }
    if (lowerFile.includes('/molecules/')) {
      return 'molecule';
    }
    if (lowerFile.includes('/organisms/') || lowerFile.includes('/sections/') || lowerFile.includes('/blocks/')) {
      return 'organism';
    }

    // 2. Verificação por nomenclatura semântica do componente
    if (PAGE_NAME_PATTERNS.test(componentName)) return 'page';
    if (ATOM_NAME_PATTERNS.test(componentName)) return 'atom';
    if (MOLECULE_NAME_PATTERNS.test(componentName)) return 'molecule';
    if (ORGANISM_NAME_PATTERNS.test(componentName)) return 'organism';

    // 3. Fallback heurístico pela profundidade na pilha de componentes
    if (stackDepthIndex === 0) return 'atom';
    if (stackDepthIndex === 1) return 'molecule';
    if (stackDepthIndex === 2) return 'organism';
    return 'page';
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/fiber-nodes.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: acesso ao Fiber a partir do DOM (e vice-versa) e nome legível de componentes.
   */



  /**
   * Localiza a referência interna do React Fiber diretamente no elemento DOM.
   */
  function findReactFiberOnElement(el) {
    let current = el;
    while (current) {
      const keys = Object.keys(current);
      for (const key of keys) {
        if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
          return (current)[key];
        }
      }
      current = current.parentElement;
    }
    return null;
  }

  /**
   * Verifica se um nó é um elemento DOM válido (suporta navegadores e mocks de teste).
   */
  function isDOMElement(node) {
    if (!node || typeof node !== 'object') return false;
    if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement) return true;
    const maybe = node;
    return Boolean(maybe.nodeType === 1 && typeof maybe.tagName === 'string');
  }

  /**
   * Localiza o nó DOM raiz (HTMLElement) renderizado por um nó Fiber do React.
   * Percorre a subárvore `fiber.child` até encontrar o primeiro HostComponent válido.
   */
  function findDOMNodeForFiber(fiber) {
    if (!fiber) return null;
    if (isDOMElement(fiber.stateNode)) {
      return fiber.stateNode;
    }
    let node = fiber.child;
    while (node) {
      if (isDOMElement(node.stateNode)) {
        return node.stateNode;
      }
      if (node.child) {
        node = node.child;
      } else {
        while (node && !node.sibling && node !== fiber) {
          node = node.return;
        }
        if (!node || node === fiber) break;
        node = node.sibling;
      }
    }
    return null;
  }

  /**
   * Obtém o nome legível de um nó Fiber do React, ignorando wrappers internos irrelevantes.
   */
  function getFiberComponentName(fiber) {
    if (!fiber || !fiber.type) return null;
    const { type } = fiber;

    if (typeof type === 'string') return null; // Host component ('div', 'span')
    if (typeof type === 'function') {
      return type.displayName || type.name || null;
    }
    if (typeof type === 'object') {
      // forwardRef, memo, Context
      return (
        type.displayName ||
        type.render?.displayName ||
        type.render?.name ||
        type.type?.displayName ||
        type.type?.name ||
        null
      );
    }
    return null;
  }

  /**
   * Verifica se o nome do componente é apenas ruído interno do framework (Router, Boundary, Provider).
   */
  function isFrameworkInternalComponent(name) {
    return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.|LayoutRouterContext|TemplateContext|RedirectErrorBoundary|HTTPAccessFallback|InnerScrollAndFocusHandler|ClientPageRoot|ClientSegmentRoot|DevRootHTTPAccessFallbackBoundary|ReactDevOverlay|PathnameContextProviderAdapter)|[A-Za-z]Context$|^Router$/.test(
      name
    );
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/props.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: handlers conhecidos e higienização das props (`memoizedProps` / Vue `props`) para JSON seguro.
   */



  const KNOWN_EVENT_HANDLERS = [
    'onClick',
    'onDoubleClick',
    'onMouseEnter',
    'onMouseLeave',
    'onMouseDown',
    'onMouseUp',
    'onFocus',
    'onBlur',
    'onKeyDown',
    'onKeyUp',
    'onChange',
    'onInput',
    'onSubmit',
    'onToggle',
    'onSelect',
    'onPointerDown',
    'onPointerUp',
    'onOpenChange',
    'onValueChange',
  ];

  /**
   * Higieniza as props do React Fiber (`memoizedProps`) ou Vue para um objeto JSON seguro,
   * removendo referências circulares, nós DOM, símbolos e simplificando funções/ReactElements.
   */
  function sanitizeComponentProps(
    rawProps,
    maxDepth = 2,
    maxKeys = 25,
    seen = new WeakSet()
  ) {
    if (!rawProps || typeof rawProps !== 'object') {
      return {};
    }

    seen.add(rawProps);

    const result = {};
    let count = 0;

    for (const key of Object.keys(rawProps)) {
      if (count >= maxKeys) {
        result['__truncated__'] = `... (+${Object.keys(rawProps).length - maxKeys} propriedades)`;
        break;
      }

      // Ignora propriedades internas irrelevantes do React
      if (key === '__self' || key === '__source' || key === 'key' || key === 'ref') {
        continue;
      }

      const val = rawProps[key];

      // Tratamento especial para 'children'
      if (key === 'children') {
        if (typeof val === 'string' || typeof val === 'number') {
          result[key] = val;
          count++;
        } else if (Array.isArray(val)) {
          result[key] = `[ReactNode x${val.length}]`;
          count++;
        } else if (val && typeof val === 'object') {
          const elName =
            val.type?.displayName ||
            val.type?.name ||
            (typeof val.type === 'string' ? val.type : 'ReactElement');
          result[key] = `[ReactNode: <${elName}>]`;
          count++;
        }
        continue;
      }

      // Tipos primitivos imediatos
      if (val === null || val === undefined || typeof val === 'boolean' || typeof val === 'number') {
        result[key] = val;
        count++;
        continue;
      }

      if (typeof val === 'string') {
        result[key] = val.length > 200 ? `${val.slice(0, 197)}...` : val;
        count++;
        continue;
      }

      if (typeof val === 'function') {
        const fnName = val.displayName || val.name || key;
        result[key] = `[Function: ${fnName}]`;
        count++;
        continue;
      }

      if (typeof val === 'symbol') {
        result[key] = val.toString();
        count++;
        continue;
      }

      // Nós DOM e objetos do navegador
      if (typeof window !== 'undefined') {
        if (val === window) {
          result[key] = '[Window]';
          count++;
          continue;
        }
        if (typeof Node !== 'undefined' && val instanceof Node) {
          result[key] = `[DOM: <${val.nodeName?.toLowerCase()}>]`;
          count++;
          continue;
        }
      }

      // Detecção de React Element ($$typeof)
      if (val && typeof val === 'object' && (val.$$typeof || val._isReactElement)) {
        const elName =
          val.type?.displayName ||
          val.type?.name ||
          (typeof val.type === 'string' ? val.type : 'ReactElement');
        result[key] = `[ReactElement: <${elName}>]`;
        count++;
        continue;
      }

      // Objetos e Arrays complexos
      if (typeof val === 'object') {
        if (seen.has(val)) {
          result[key] = '[Circular]';
          count++;
          continue;
        }

        if (maxDepth <= 1) {
          result[key] = Array.isArray(val) ? `[Array(${val.length})]` : '[Object]';
          count++;
          continue;
        }

        seen.add(val);

        if (Array.isArray(val)) {
          const mapped = val.slice(0, 8).map((item) => {
            if (
              item === null ||
              item === undefined ||
              typeof item === 'boolean' ||
              typeof item === 'number'
            ) {
              return item;
            }
            if (typeof item === 'string') return item.length > 50 ? `${item.slice(0, 47)}...` : item;
            if (typeof item === 'function') return `[Function: ${item.name || 'anonymous'}]`;
            if (item && typeof item === 'object') {
              if (item.$$typeof) return '[ReactElement]';
              return '[Object]';
            }
            return String(item);
          });
          if (val.length > 8) {
            mapped.push(`... (+${val.length - 8} itens)`);
          }
          result[key] = mapped;
          count++;
        } else {
          result[key] = sanitizeComponentProps(val, maxDepth - 1, 10, seen);
          count++;
        }
      }
    }

    return result;
  }

  /**
   * Extrai e higieniza as propriedades passadas ao componente a partir de nós React Fiber
   * (`memoizedProps` ou `pendingProps`) ou componentes Vue (`props`).
   */
  function extractComponentProps(fiberOrComp) {
    if (!fiberOrComp) return {};

    // Caso 1: React Fiber
    const rawProps = fiberOrComp.memoizedProps || fiberOrComp.pendingProps;
    if (rawProps && typeof rawProps === 'object') {
      return sanitizeComponentProps(rawProps);
    }

    // Caso 2: Vue 3 Component Instance
    if (fiberOrComp.props && typeof fiberOrComp.props === 'object') {
      return sanitizeComponentProps(fiberOrComp.props);
    }

    return {};
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/rsc.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: detecção de React Server Components (RSC) vs Client Components.
   */



  /** Marcadores do stream RSC (Next.js Flight) que o framework pendura em `window`. */


  /**
   * Um Server Component não gera Fiber no navegador: no React 19 (dev) ele só existe como
   * `ReactComponentInfo` ({ name, env: 'Server', owner, props?, stack? }) em `fiber._debugOwner`
   * dos elementos que ele renderizou. Diferente de um Fiber, esse objeto não possui `tag` numérico.
   */
  function isServerComponentInfo(o) {
    return (
      Boolean(o) &&
      typeof o === 'object' &&
      typeof o.tag !== 'number' &&
      typeof o.name === 'string' &&
      String(o.env || '').toLowerCase() === 'server'
    );
  }

  /**
   * Coleta a cadeia de Server Components (do mais próximo ao mais distante) que renderizaram o Fiber,
   * percorrendo `_debugOwner` (atravessando Fibers de Client Components) e `owner` das infos de servidor.
   */
  function collectServerOwners(fiber, max = 6) {
    const owners = [];
    const seenNames = new Set();
    const seenObjs = new Set();
    let o = fiber?._debugOwner;
    let guard = 0;
    while (o && guard++ < 40 && owners.length < max) {
      if (seenObjs.has(o)) break;
      seenObjs.add(o);
      if (typeof o.tag === 'number') {
        o = o._debugOwner;
        continue;
      }
      if (isServerComponentInfo(o) && !seenNames.has(o.name)) {
        seenNames.add(o.name);
        owners.push(o);
      }
      o = o.owner;
    }
    return owners;
  }

  /**
   * Detecta se o componente ou frame é um React Server Component (RSC) ou Client Component (RCC),
   * combinando React 19 _debugInfo, referências de cliente, funções assíncronas,
   * hooks de estado, manipuladores de evento e convenções de estrutura de diretórios (/app/ vs /pages/).
   */
  function detectRSC(fiber, fileName, el) {
    const normFile = (fileName || '').toLowerCase();

    // 1. Verificação direta por convenção explícita de nomes de arquivo
    if (
      normFile.includes('.server.') ||
      normFile.endsWith('.server.tsx') ||
      normFile.endsWith('.server.jsx') ||
      normFile.endsWith('.server.js') ||
      normFile.endsWith('.server.ts')
    ) {
      return {
        isRSC: true,
        renderEnv: 'server',
        confidence: 'high',
        reason: 'Convenção de extensão de arquivo (.server)',
      };
    }

    if (
      normFile.includes('.client.') ||
      normFile.endsWith('.client.tsx') ||
      normFile.endsWith('.client.jsx') ||
      normFile.endsWith('.client.js') ||
      normFile.endsWith('.client.ts')
    ) {
      return {
        isRSC: false,
        renderEnv: 'client',
        confidence: 'high',
        reason: 'Convenção de extensão de arquivo (.client)',
      };
    }

    // 2. React 19: Metadados _debugInfo e propriedade env
    if (fiber) {
      if (fiber.env === 'Server' || fiber.type?.env === 'Server') {
        return {
          isRSC: true,
          renderEnv: 'server',
          confidence: 'high',
          reason: 'React 19 fiber.env: Server',
        };
      }
      if (fiber.env === 'Client' || fiber.type?.env === 'Client') {
        return {
          isRSC: false,
          renderEnv: 'client',
          confidence: 'high',
          reason: 'React 19 fiber.env: Client',
        };
      }

      // No React 19 um Server Component não possui Fiber próprio: ele aparece apenas como
      // entrada de `_debugInfo` ({ name, env }) nos Fibers que ele renderizou. Por isso só
      // atribuímos o ambiente quando a entrada pertence a ESTE componente (mesmo nome) ou
      // quando o Fiber é um elemento host (<div>) produzido diretamente por um Server Component.
      // Um Client Component filho de um Server Component não deve ser marcado como RSC.
      const debugInfo = fiber._debugInfo || fiber.type?._debugInfo;
      if (Array.isArray(debugInfo)) {
        const ownName = getFiberComponentName(fiber);
        const isHost = typeof fiber.type === 'string';
        const entries = debugInfo.filter((info) => info && typeof info === 'object' && info.env);

        let matched = null;
        if (ownName) {
          matched = entries.find((info) => info.name === ownName) || null;
        } else if (isHost) {
          // A entrada mais próxima do elemento é a última da lista
          matched = entries.length > 0 ? entries[entries.length - 1] : null;
        }

        if (matched) {
          const envVal = String(matched.env).toLowerCase();
          if (envVal === 'server') {
            return {
              isRSC: true,
              renderEnv: 'server',
              confidence: 'high',
              reason: `React 19 _debugInfo: Server (${matched.name || 'anônimo'})`,
            };
          }
          if (envVal === 'client') {
            return {
              isRSC: false,
              renderEnv: 'client',
              confidence: 'high',
              reason: `React 19 _debugInfo: Client (${matched.name || 'anônimo'})`,
            };
          }
        }
      }

      // 2b. Elemento host renderizado diretamente por um Server Component (React 19: _debugOwner sem Fiber)
      if (typeof fiber.type === 'string' && isServerComponentInfo(fiber._debugOwner)) {
        return {
          isRSC: true,
          renderEnv: 'server',
          confidence: 'high',
          reason: `React 19 _debugOwner: Server (${fiber._debugOwner.name})`,
        };
      }

      // 3. Verificação de Client Reference Boundary ($$typeof === Symbol.for('react.client.reference'))
      const type = fiber.type;
      if (type && typeof type === 'object') {
        const typeSymbol = type.$$typeof;
        if (
          typeSymbol === Symbol.for('react.client.reference') ||
          String(typeSymbol).includes('react.client.reference')
        ) {
          return {
            isRSC: false,
            renderEnv: 'client',
            confidence: 'high',
            reason: 'Fronteira React Client Reference ("use client")',
          };
        }
        if (
          typeSymbol === Symbol.for('react.server.reference') ||
          String(typeSymbol).includes('react.server.reference')
        ) {
          return {
            isRSC: true,
            renderEnv: 'server',
            confidence: 'high',
            reason: 'Referência de Server Action ("use server")',
          };
        }
      }

      // 4. Detecção de Componentes Assíncronos (React 19 Server Components)
      if (
        typeof type === 'function' &&
        (type.constructor?.name === 'AsyncFunction' ||
          (type)[Symbol.toStringTag] === 'AsyncFunction')
      ) {
        return {
          isRSC: true,
          renderEnv: 'server',
          confidence: 'high',
          reason: 'Função assíncrona (Async Server Component do React 19)',
        };
      }

      // 5. Hooks de Estado do Cliente (useState / useReducer / useEffect)
      // Server Components NUNCA possuem hooks de estado no Fiber
      if (fiber.memoizedState !== null && fiber.memoizedState !== undefined) {
        return {
          isRSC: false,
          renderEnv: 'client',
          confidence: 'high',
          reason: 'Possui hooks de estado no cliente (useState / useReducer)',
        };
      }

      // 6. Manipuladores de Eventos do Cliente em memoizedProps
      // Server Components NUNCA recebem event handlers no cliente
      const props = fiber.memoizedProps || fiber.pendingProps;
      if (props && typeof props === 'object') {
        for (const handler of KNOWN_EVENT_HANDLERS) {
          if (typeof props[handler] === 'function') {
            return {
              isRSC: false,
              renderEnv: 'client',
              confidence: 'high',
              reason: `Possui manipulador de eventos cliente (${handler})`,
            };
          }
        }
      }
    }

    // 7. Heurística Next.js App Router (/app/ vs /pages/)
    // No Next.js App Router, componentes dentro de /app/ sem hooks de cliente são Server Components por padrão
    // Só vale sem Fiber: se o componente tem Fiber no navegador, ele executou no cliente.
    if (
      !fiber &&
      normFile.includes('/app/') &&
      (normFile.endsWith('page.tsx') ||
        normFile.endsWith('page.jsx') ||
        normFile.endsWith('layout.tsx') ||
        normFile.endsWith('layout.jsx'))
    ) {
      return {
        isRSC: true,
        renderEnv: 'server',
        confidence: 'medium',
        reason: 'Next.js App Router (Página / Layout Server Component por padrão)',
      };
    }

    if (normFile.includes('/pages/')) {
      return {
        isRSC: false,
        renderEnv: 'client',
        confidence: 'medium',
        reason: 'Next.js Pages Router (SSR clássico / Client)',
      };
    }

    // 8. Marcadores no DOM do Framework (Next.js Flight stream: window.__next_f)
    if (
      typeof window !== 'undefined' &&
      ((window).__next_f || (window).__flight_chunks__)
    ) {
      if (normFile.includes('/app/')) {
        return {
          isRSC: true,
          renderEnv: 'server',
          confidence: 'medium',
          reason: 'Stream RSC do Next.js ativo na pasta /app/',
        };
      }
    }

    // 9. Fallback: um componente com Fiber no navegador é, por definição, executado no cliente
    // (Server Components não geram Fiber); sem Fiber, não há evidência alguma.
    if (fiber && typeof fiber.type !== 'string') {
      return {
        isRSC: false,
        renderEnv: 'client',
        confidence: 'medium',
        reason: 'Componente com Fiber no cliente (Server Components não geram Fiber)',
      };
    }
    return {
      isRSC: false,
      renderEnv: 'client',
      confidence: 'low',
      reason: 'Componente cliente padrão',
    };
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/component-stack.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: pilha hierárquica de componentes (`[Átomo, Molécula, Organismo, Página]`) de um elemento clicado.
   */



  /**
   * Extrai a pilha hierárquica de componentes (até 4 níveis: `[Átomo, Molécula, Organismo, Página]`)
   * a partir de qualquer elemento HTML clicado na página.
   */
  function extractComponentStack(el, maxFrames = 4) {
    const stack = [];
    const seenSignatures = new Set();

    // 1. Tentativa via atributos de instrumentação no DOM (Sentry, Vite Inspector, Vue Inspector, Astro)
    let domCursor = el;
    while (domCursor && stack.length < maxFrames) {
      const dataSource =
        domCursor.getAttribute('data-ajeito-source') ||
        domCursor.getAttribute('data-v-inspector') ||
        domCursor.getAttribute('data-astro-source-file') ||
        domCursor.getAttribute('data-sentry-source-file');

      const dataCompName =
        domCursor.getAttribute('data-ajeito-component') ||
        domCursor.getAttribute('data-sentry-component') ||
        domCursor.getAttribute('data-component');

      if (dataSource || dataCompName) {
        let fileName = normalizeSourceFilePath(dataSource);
        let lineNumber = null;

        // Suporta formato "src/components/Card.vue:14:3"
        if (fileName && /:\d+(:\d+)?$/.test(fileName)) {
          const parts = fileName.split(':');
          fileName = parts[0];
          lineNumber = parseInt(parts[1], 10) || null;
        }

        const compName =
          dataCompName ||
          (fileName ? fileName.split('/').pop()?.replace(/\.[a-z]+$/i, '') || 'Component' : 'Component');

        const sig = `${compName}@${fileName || 'unknown'}`;
        if (!seenSignatures.has(sig)) {
          seenSignatures.add(sig);
          const depth = stack.length;
          const rscInfo = detectRSC(null, fileName, domCursor);
          stack.push({
            componentName: compName,
            fileName,
            lineNumber,
            columnNumber: null,
            isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
            atomicRole: classifyAtomicRole(fileName, compName, depth),
            props: {},
            memoizedProps: {},
            isServerComponent: rscInfo.isRSC,
            renderEnv: rscInfo.renderEnv,
            rscReason: rscInfo.reason,
          });
        }
      }
      domCursor = domCursor.parentElement;
    }

    // 2. Inspeção direta via React Fiber (React 16, 17, 18 e 19)
    const startFiber = findReactFiberOnElement(el);

    // 2a. Server Components (React 19): só existem em _debugOwner, nunca como Fiber.
    const serverOwners = startFiber ? collectServerOwners(startFiber) : [];
    const pushServerFrames = () => {
      for (const info of serverOwners) {
        if (stack.length >= maxFrames) break;
        const sig = `${info.name}@server`;
        if (seenSignatures.has(sig)) continue;
        seenSignatures.add(sig);

        let fileName = null;
        let lineNumber = null;
        let columnNumber = null;
        const infoFrame = Array.isArray(info.stack) && Array.isArray(info.stack[0]) ? info.stack[0] : null;
        if (infoFrame && typeof infoFrame[1] === 'string') {
          fileName = normalizeSourceFilePath(infoFrame[1]);
          lineNumber = typeof infoFrame[2] === 'number' ? infoFrame[2] : null;
          columnNumber = typeof infoFrame[3] === 'number' ? infoFrame[3] : null;
        } else if (info.debugStack && typeof info.debugStack.stack === 'string') {
          const parsed = parseReact19DebugStack(info.debugStack.stack);
          fileName = parsed.fileName;
          lineNumber = parsed.lineNumber;
          columnNumber = parsed.columnNumber;
        }

        const depth = stack.length;
        const serverProps = info.props && typeof info.props === 'object' ? sanitizeComponentProps(info.props) : {};
        stack.push({
          componentName: info.name,
          fileName,
          lineNumber,
          columnNumber,
          isDesignSystemPrimitive: isPrimitivePathOrName(fileName, info.name),
          atomicRole: classifyAtomicRole(fileName, info.name, depth),
          props: serverProps,
          memoizedProps: serverProps,
          isServerComponent: true,
          renderEnv: 'server',
          rscReason: `React 19 _debugOwner: Server (${info.name})`,
        });
      }
    };

    // Elemento renderizado direto por um Server Component: ele é o dono real, antes dos wrappers do cliente
    if (startFiber && isServerComponentInfo(startFiber._debugOwner)) {
      pushServerFrames();
    }

    if (startFiber) {
      let curr = startFiber;
      while (curr && stack.length < maxFrames) {
        const compName = getFiberComponentName(curr);
        if (compName && !isFrameworkInternalComponent(compName)) {
          let fileName = null;
          let lineNumber = null;
          let columnNumber = null;

          // React <= 18: _debugSource no próprio fiber ou no _debugOwner
          const debugSource = curr._debugSource || curr._debugOwner?._debugSource;
          if (debugSource && debugSource.fileName) {
            fileName = normalizeSourceFilePath(debugSource.fileName);
            lineNumber = typeof debugSource.lineNumber === 'number' ? debugSource.lineNumber : null;
            columnNumber = typeof debugSource.columnNumber === 'number' ? debugSource.columnNumber : null;
          }

          // React 19+: _debugStack (Error instance com stack trace)
          if (!fileName && curr._debugStack && typeof curr._debugStack.stack === 'string') {
            const parsed = parseReact19DebugStack(curr._debugStack.stack);
            fileName = parsed.fileName;
            lineNumber = parsed.lineNumber;
            columnNumber = parsed.columnNumber;
          }

          const sig = `${compName}@${fileName || 'nofilesrc'}`;
          if (!seenSignatures.has(sig)) {
            seenSignatures.add(sig);
            const depth = stack.length;
            const sanitizedProps = extractComponentProps(curr);
            const rscInfo = detectRSC(curr, fileName, el);

            stack.push({
              componentName: compName,
              fileName,
              lineNumber,
              columnNumber,
              isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
              atomicRole: classifyAtomicRole(fileName, compName, depth),
              props: sanitizedProps,
              memoizedProps: sanitizedProps,
              isServerComponent: rscInfo.isRSC,
              renderEnv: rscInfo.renderEnv,
              rscReason: rscInfo.reason,
            });
          }
        }
        curr = curr.return;
      }
    }

    // Server Components acima de Client Components (ex.: ClientButton < ServerCard < Page)
    pushServerFrames();

    // 3. Inspeção direta via Vue 3 (`__vueParentComponent`)
    if (stack.length === 0) {
      let vueEl = el;
      while (vueEl && !vueEl.__vueParentComponent) {
        vueEl = vueEl.parentElement;
      }
      let vueComp = vueEl?.__vueParentComponent;
      while (vueComp && stack.length < maxFrames) {
        const rawFile = vueComp.type?.__file || null;
        const fileName = normalizeSourceFilePath(rawFile);
        const compName =
          vueComp.type?.name ||
          vueComp.type?.__name ||
          (fileName ? fileName.split('/').pop()?.replace(/\.vue$/i, '') : null);

        if (compName) {
          const sig = `${compName}@${fileName || 'vue'}`;
          if (!seenSignatures.has(sig)) {
            seenSignatures.add(sig);
            const depth = stack.length;
            const vueProps = extractComponentProps(vueComp);
            stack.push({
              componentName: compName,
              fileName,
              lineNumber: null,
              columnNumber: null,
              isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
              atomicRole: classifyAtomicRole(fileName, compName, depth),
              props: vueProps,
              memoizedProps: vueProps,
              isServerComponent: false,
              renderEnv: 'client',
              rscReason: 'Componente Vue 3 (Client)',
            });
          }
        }
        vueComp = vueComp.parent;
      }
    }

    // 4. Fallback Semântico se for uma página HTML estática ou sem metadados de framework
    if (stack.length === 0) {
      const tag = el.tagName ? el.tagName.toLowerCase() : 'element';
      const firstClass = typeof el.className === 'string' && el.className.trim()
        ? el.className.trim().split(/\s+/).find((c) => !c.startsWith('ajeito-') && /^[a-zA-Z0-9_-]+$/.test(c))
        : null;
      const fallbackName = el.id
        ? `#${el.id}`
        : firstClass
          ? `${tag}.${firstClass}`
          : tag === 'button'
            ? 'Button'
            : tag;
      stack.push({
        componentName: fallbackName,
        fileName: null,
        lineNumber: null,
        columnNumber: null,
        isDesignSystemPrimitive: tag === 'button' || tag === 'input',
        atomicRole: tag === 'button' || tag === 'input' ? 'atom' : 'molecule',
        props: {},
        memoizedProps: {},
        isServerComponent: false,
        renderEnv: 'client',
        rscReason: 'Elemento HTML sem framework',
      });
    }

    return stack;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/hierarchy.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: hierarquia de componentes React ligada ao DOM (breadcrumbs / salto) e seletor CSS determinístico.
   */



  /**
   * Extrai a hierarquia de componentes React com seus respectivos nós DOM vinculados,
   * permitindo o Salto entre componentes React na navegação hierárquica (Breadcrumbs).
   * Retorna do componente mais próximo (folha) até o ancestral mais distante (raiz).
   */
  function getReactComponentHierarchy(el, maxDepth = 6) {
    const items = [];
    const seenSignatures = new Set();

    // 1. Resolução via React Fiber no elemento clicado ou em seus ancestrais
    const startFiber = findReactFiberOnElement(el);
    if (startFiber) {
      let curr = startFiber;
      while (curr && items.length < maxDepth) {
        const compName = getFiberComponentName(curr);
        if (compName && !isFrameworkInternalComponent(compName)) {
          const domEl = findDOMNodeForFiber(curr);
          if (domEl && domEl.id !== 'ajeito-root' && !domEl.hasAttribute('data-ajeito-ignore')) {
            let fileName = null;
            let lineNumber = null;
            let columnNumber = null;

            const debugSource = curr._debugSource || curr._debugOwner?._debugSource;
            if (debugSource && debugSource.fileName) {
              fileName = normalizeSourceFilePath(debugSource.fileName);
              lineNumber = typeof debugSource.lineNumber === 'number' ? debugSource.lineNumber : null;
              columnNumber = typeof debugSource.columnNumber === 'number' ? debugSource.columnNumber : null;
            }

            if (!fileName && curr._debugStack && typeof curr._debugStack.stack === 'string') {
              const parsed = parseReact19DebugStack(curr._debugStack.stack);
              fileName = parsed.fileName;
              lineNumber = parsed.lineNumber;
              columnNumber = parsed.columnNumber;
            }

            const sig = `${compName}@${domEl === el ? 'current' : domEl.tagName}`;
            if (!seenSignatures.has(sig)) {
              seenSignatures.add(sig);
              const depth = items.length;
              items.push({
                componentName: compName,
                fileName,
                lineNumber,
                columnNumber,
                isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
                atomicRole: classifyAtomicRole(fileName, compName, depth),
                domElement: domEl,
                depthIndex: depth,
              });
            }
          }
        }
        curr = curr.return;
      }
    }

    // 2. Fallback via anotações de componentes no DOM (Vite Inspector, data-component, data-ajeito-component)
    if (items.length === 0) {
      let domCursor = el;
      while (domCursor && items.length < maxDepth) {
        const dataCompName =
          domCursor.getAttribute('data-ajeito-component') ||
          domCursor.getAttribute('data-sentry-component') ||
          domCursor.getAttribute('data-component');
        const dataSource =
          domCursor.getAttribute('data-ajeito-source') ||
          domCursor.getAttribute('data-v-inspector') ||
          domCursor.getAttribute('data-astro-source-file');

        if (dataCompName || dataSource) {
          let fileName = normalizeSourceFilePath(dataSource);
          let lineNumber = null;
          if (fileName && /:\d+(:\d+)?$/.test(fileName)) {
            const parts = fileName.split(':');
            fileName = parts[0];
            lineNumber = parseInt(parts[1], 10) || null;
          }

          const compName =
            dataCompName ||
            (fileName ? fileName.split('/').pop()?.replace(/\.[a-z]+$/i, '') || 'Component' : 'Component');

          const sig = `${compName}@${domCursor.tagName}`;
          if (!seenSignatures.has(sig)) {
            seenSignatures.add(sig);
            const depth = items.length;
            items.push({
              componentName: compName,
              fileName,
              lineNumber,
              columnNumber: null,
              isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
              atomicRole: classifyAtomicRole(fileName, compName, depth),
              domElement: domCursor,
              depthIndex: depth,
            });
          }
        }
        domCursor = domCursor.parentElement;
      }
    }

    return items;
  }

  /**
   * Localiza o componente React ancestral direto (pai) cujo nó DOM seja diferente do elemento atual.
   */
  function findParentReactComponent(el) {
    const hierarchy = getReactComponentHierarchy(el);
    for (const item of hierarchy) {
      if (item.domElement && item.domElement !== el) {
        return item;
      }
    }
    return null;
  }

  /**
   * Localiza o primeiro componente React filho dentro do elemento atual.
   */
  function findChildReactComponent(el) {
    const children = Array.from(el.querySelectorAll('*'));
    for (const child of children) {
      if (isDOMElement(child) && child.id !== 'ajeito-root' && !child.hasAttribute('data-ajeito-ignore')) {
        const hierarchy = getReactComponentHierarchy(child);
        for (const item of hierarchy) {
          if (item.domElement && item.domElement !== el && el.contains(item.domElement)) {
            return item;
          }
        }
      }
    }
    return null;
  }

  /**
   * Gera um seletor CSS determinístico e legível para localizar o elemento no DOM.
   */
  function buildDeterministicSelector(el) {
    if (el.id && !el.id.startsWith('radix-') && !el.id.startsWith('headlessui-')) {
      return `#${CSS.escape(el.id)}`;
    }

    const segments = [];
    let current = el;

    while (current && current !== document.body && segments.length < 5) {
      let segment = current.tagName.toLowerCase();

      if (current.id && !current.id.startsWith('radix-')) {
        segment += `#${CSS.escape(current.id)}`;
        segments.unshift(segment);
        break;
      }

      // Pega até 2 classes semânticas (evitando classes com caracteres especiais arbitrários)
      const cleanClasses = Array.from(current.classList)
        .filter((c) => /^[a-zA-Z0-9_-]+$/.test(c) && !c.startsWith('ajeito-'))
        .slice(0, 2);

      if (cleanClasses.length > 0) {
        segment += `.${cleanClasses.join('.')}`;
      }

      const parent = current.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(
          (child) => child.tagName === current.tagName && child.id !== 'ajeito-root'
        );
        if (siblings.length > 1) {
          const idx = Array.from(parent.children).indexOf(current) + 1;
          segment += `:nth-child(${idx})`;
        }
      }

      segments.unshift(segment);
      current = parent;
    }

    return segments.join(' > ');
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/behaviors.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: comportamentos, eventos e estados interativos de um componente (DOM + ARIA + Fiber + classes utilitárias).
   */



  const NATIVE_INTERACTIVE_TAGS = new Set([
    'button',
    'a',
    'input',
    'select',
    'textarea',
    'details',
    'summary',
    'dialog',
    'form',
  ]);

  const INTERACTIVE_ARIA_ROLES = new Set([
    'button',
    'link',
    'tab',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'checkbox',
    'radio',
    'switch',
    'combobox',
    'option',
    'dialog',
    'alertdialog',
    'slider',
    'spinbutton',
    'searchbox',
    'treeitem',
  ]);

  /**
   * Reconhece e classifica comportamentos, eventos e estados interativos de um componente
   * através da combinação de semântica DOM, atributos de estado (Radix / ARIA),
   * React Fiber (props, handlers, useState) e classes utilitárias ativas de CSS.
   */
  function detectComponentBehaviors(el, startFiber) {
    const tagName = el.tagName ? el.tagName.toLowerCase() : '';
    const role = el.getAttribute ? el.getAttribute('role')?.toLowerCase() || null : null;

    const eventHandlers = [];
    const stateAttributes = {};
    const detectedStates = [];
    const typesSet = new Set();
    let hasStateHooks = false;

    // 1. Detecção via Semântica Nativa do DOM e Atributos ARIA
    const isNativeInteractive = NATIVE_INTERACTIVE_TAGS.has(tagName);
    const isAriaRoleInteractive = role ? INTERACTIVE_ARIA_ROLES.has(role) : false;

    if (isNativeInteractive || isAriaRoleInteractive) {
      if (tagName === 'button' || tagName === 'a' || role === 'button' || role === 'link') {
        typesSet.add('clickable');
        typesSet.add('focusable');
      }
      if (['input', 'textarea', 'select', 'form'].includes(tagName)) {
        typesSet.add('form-control');
        typesSet.add('focusable');
      }
      if (tagName === 'dialog' || role === 'dialog' || role === 'alertdialog') {
        typesSet.add('collapsible');
        typesSet.add('focusable');
      }
      if (tagName === 'details' || tagName === 'summary') {
        typesSet.add('clickable');
        typesSet.add('collapsible');
      }
    }

    // 2. Leitura de Atributos de Estado (Radix UI, Headless UI, ARIA)
    const stateAttrNames = [
      'data-state',
      'data-open',
      'data-disabled',
      'data-highlighted',
      'data-orientation',
      'data-active',
      'data-expanded',
      'aria-expanded',
      'aria-selected',
      'aria-checked',
      'aria-pressed',
      'aria-haspopup',
      'aria-current',
      'aria-disabled',
    ];

    for (const attr of stateAttrNames) {
      if (typeof el.getAttribute === 'function') {
        const val = el.getAttribute(attr);
        if (val !== null && val !== '') {
          stateAttributes[attr] = val;
        }
      }
    }

    // Identificação de Estados Específicos
    if (stateAttributes['data-state']) {
      detectedStates.push(`data-state=${stateAttributes['data-state']}`);
      const ds = stateAttributes['data-state'].toLowerCase();
      if (ds === 'open' || ds === 'closed') typesSet.add('collapsible');
      if (ds === 'checked' || ds === 'unchecked' || ds === 'on' || ds === 'off') typesSet.add('toggleable');
    }

    if (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false') {
      detectedStates.push('data-open');
      typesSet.add('collapsible');
    }

    if (stateAttributes['aria-expanded'] !== undefined) {
      detectedStates.push(`aria-expanded=${stateAttributes['aria-expanded']}`);
      typesSet.add('collapsible');
    }

    if (stateAttributes['aria-selected'] !== undefined) {
      detectedStates.push(`aria-selected=${stateAttributes['aria-selected']}`);
      typesSet.add('toggleable');
    }

    if (stateAttributes['aria-checked'] !== undefined || stateAttributes['aria-pressed'] !== undefined) {
      const val = stateAttributes['aria-checked'] || stateAttributes['aria-pressed'];
      detectedStates.push(`checked=${val}`);
      typesSet.add('toggleable');
    }

    if (
      stateAttributes['aria-disabled'] === 'true' ||
      stateAttributes['data-disabled'] !== undefined ||
      (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))
    ) {
      detectedStates.push('disabled');
    }

    // 3. Inspeção do React Fiber (Props, Event Handlers, State Hooks e RSC)
    const fiber = startFiber || findReactFiberOnElement(el);
    let fiberFileName = null;
    if (fiber) {
      const debugSource = fiber._debugSource || fiber._debugOwner?._debugSource;
      if (debugSource && debugSource.fileName) {
        fiberFileName = normalizeSourceFilePath(debugSource.fileName);
      } else if (fiber._debugStack && typeof fiber._debugStack.stack === 'string') {
        fiberFileName = parseReact19DebugStack(fiber._debugStack.stack).fileName;
      }
    }

    const rscInfo = detectRSC(fiber, fiberFileName, el);
    const componentProps = fiber ? extractComponentProps(fiber) : {};

    if (fiber) {
      let curr = fiber;
      let depth = 0;
      while (curr && depth < 3) {
        const props = curr.memoizedProps || curr.pendingProps;
        if (props && typeof props === 'object') {
          for (const handlerName of KNOWN_EVENT_HANDLERS) {
            if (typeof props[handlerName] === 'function' && !eventHandlers.includes(handlerName)) {
              eventHandlers.push(handlerName);
            }
          }

          if (props.disabled !== undefined && !detectedStates.includes('disabled')) {
            if (props.disabled) detectedStates.push('disabled');
          }

          if (props.open !== undefined || props.isOpen !== undefined || props.defaultOpen !== undefined) {
            typesSet.add('collapsible');
          }
        }

        // Detecta presença de hooks de estado (useState / useReducer)
        if (typeof curr.type === 'function' && curr.memoizedState !== null) {
          hasStateHooks = true;
          typesSet.add('stateful');
        }

        curr = curr.return;
        depth++;
      }
    }

    if (eventHandlers.some((h) => h === 'onClick' || h === 'onPointerDown')) {
      typesSet.add('clickable');
    }
    if (eventHandlers.some((h) => h === 'onMouseEnter' || h === 'onMouseLeave')) {
      typesSet.add('hoverable');
    }
    if (eventHandlers.some((h) => h === 'onFocus' || h === 'onBlur')) {
      typesSet.add('focusable');
    }

    // 4. Detecção de Classes Utilitárias Comportamentais (hover, focus, transition, etc.)
    const rawClassString = typeof el.className === 'string' ? el.className : '';
    const classTokens = rawClassString.split(/\s+/).filter(Boolean);
    const behavioralClasses = classTokens.filter((cls) =>
      /^(hover|focus|focus-visible|focus-within|active|disabled|data-\[|group-hover|peer-hover|group-data|aria-expanded|aria-selected):/.test(
        cls
      ) || /^(cursor-pointer|cursor-not-allowed|transition|duration-|ease-|animate-)/.test(cls)
    );

    const hasHoverClasses = behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:'));
    const hasFocusClasses = behavioralClasses.some((c) => c.startsWith('focus:') || c.startsWith('focus-visible:') || c.startsWith('focus-within:'));
    const hasActiveClasses = behavioralClasses.some((c) => c.startsWith('active:'));
    const hasDisabledClasses = behavioralClasses.some((c) => c.startsWith('disabled:'));
    const hasTransitionClasses = behavioralClasses.some((c) => /^(transition|duration-|ease-|animate-)/.test(c));

    if (hasHoverClasses) {
      typesSet.add('hoverable');
      if (!detectedStates.includes('hover')) detectedStates.push('hover');
    }
    if (hasFocusClasses) {
      typesSet.add('focusable');
      if (!detectedStates.includes('focus-visible')) detectedStates.push('focus-visible');
    }
    if (hasActiveClasses) {
      if (!detectedStates.includes('active')) detectedStates.push('active');
    }
    if (hasDisabledClasses) {
      if (!detectedStates.includes('disabled')) detectedStates.push('disabled');
    }
    if (hasTransitionClasses) {
      typesSet.add('animated');
    }

    // 5. Cursor e TabIndex no DOM
    const computedCursor =
      typeof el.style?.cursor === 'string' && el.style.cursor
        ? el.style.cursor
        : typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
          ? window.getComputedStyle(el)?.cursor
          : '';

    if (computedCursor === 'pointer' || behavioralClasses.includes('cursor-pointer')) {
      typesSet.add('clickable');
    }

    if (el.tabIndex !== undefined && el.tabIndex >= 0) {
      typesSet.add('focusable');
    }

    const types = Array.from(typesSet);
    const hasBehaviors =
      types.length > 0 ||
      eventHandlers.length > 0 ||
      detectedStates.length > 0 ||
      behavioralClasses.length > 0;

    const isInteractive =
      types.includes('clickable') ||
      types.includes('focusable') ||
      types.includes('toggleable') ||
      types.includes('collapsible') ||
      types.includes('form-control');

    // 6. Geração de Avisos Contextuais de Impacto no CSS (cssImpactNotes)
    const cssImpactNotes = [];

    const hoverCls = behavioralClasses.filter((c) => c.startsWith('hover:'));
    if (hoverCls.length > 0) {
      cssImpactNotes.push(
        `Possui regras de :hover (${hoverCls.slice(0, 3).join(', ')}). Ao alterar a cor de fundo ou texto base, certifique-se de harmonizar o hover para não gerar contraste incoerente.`
      );
    }

    const focusCls = behavioralClasses.filter((c) => c.startsWith('focus'));
    if (focusCls.length > 0) {
      cssImpactNotes.push(
        `Possui regras de foco (${focusCls.slice(0, 3).join(', ')}). Mantenha ou ajuste o anel de foco (ring) para conformidade de acessibilidade.`
      );
    }

    const disabledCls = behavioralClasses.filter((c) => c.startsWith('disabled:'));
    if (disabledCls.length > 0 || detectedStates.includes('disabled')) {
      cssImpactNotes.push(
        `Possui regras ou estado :disabled (${disabledCls.slice(0, 3).join(', ') || 'estado desabilitado detectado'}). Ao alterar estilos na base, certifique-se de que o estado desabilitado mantenha opacidade reduzida ou cursor apropriado.`
      );
    }

    const transitionCls = behavioralClasses.filter((c) => /^(transition|duration-|ease-)/.test(c));
    if (transitionCls.length > 0) {
      cssImpactNotes.push(
        `Possui controle de transições (${transitionCls.slice(0, 3).join(', ')}). Animações de estado coordenadas na cascata.`
      );
    }

    if (stateAttributes['data-state'] === 'open' || stateAttributes['aria-expanded'] === 'true' || (stateAttributes['data-open'] !== undefined && stateAttributes['data-open'] !== 'false')) {
      const stateLabel = stateAttributes['data-open'] ? 'data-open' : (stateAttributes['data-state'] ? 'data-state=open' : 'aria-expanded=true');
      cssImpactNotes.push(
        `Elemento atualmente no estado aberto/expandido (${stateLabel}). Modificações visuais podem refletir o estado condicional aberto em vez do container recolhido inicial.`
      );
    }

    if (stateAttributes['data-state'] === 'checked' || stateAttributes['aria-checked'] === 'true') {
      const stateLabel = stateAttributes['data-state'] ? 'data-state=checked' : 'aria-checked=true';
      cssImpactNotes.push(
        `Elemento atualmente marcado/selecionado (${stateLabel}). Mudanças de estilo podem afetar a variante ativa.`
      );
    }

    if (isInteractive && hoverCls.length === 0 && !hasTransitionClasses) {
      cssImpactNotes.push(
        `Componente interativo sem variante explícita de hover ou transição. Recomenda-se fornecer feedback tátil ou visual.`
      );
    }

    if (rscInfo.isRSC) {
      cssImpactNotes.push(
        `Componente identificado como React Server Component (RSC). Não possui hooks de estado (useState) nem aceita manipuladores de evento (onClick). Para aplicar alterações visuais, utilize props/classes estáticas no servidor ou extraia um componente filho com 'use client' caso interatividade seja necessária.`
      );
    }

    return {
      hasBehaviors,
      isInteractive,
      types,
      eventHandlers,
      detectedStates,
      stateAttributes,
      behavioralClasses,
      hasStateHooks,
      activeStateTarget: 'default',
      cssImpactNotes,
      isRSC: rscInfo.isRSC,
      renderEnv: rscInfo.renderEnv,
      rscReason: rscInfo.reason,
      componentProps,
    };
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/text-structure.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: estrutura de texto editável (filhos JSX preservados, interpolações e tags rich-text).
   */



  /**
   * Detecta nós filhos JSX estruturais que devem ser preservados durante edições de texto
   * (ícones SVG, componentes Lucide/Heroicons/FontAwesome, badges e slots).
   */
  function detectPreservedChildren(el, startFiber) {
    const preserved = [];
    if (!el || !el.childNodes) return preserved;

    const fiber = startFiber || findReactFiberOnElement(el);
    const childNodes = Array.from(el.childNodes);

    childNodes.forEach((node, idx) => {
      if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
        const childEl = node;
        const tag = childEl.tagName.toLowerCase();
        const cls = typeof childEl.className === 'string' ? childEl.className : '';

        // Tags de formatação pura de rich-text (b, strong, i, em, u, code, s) não são widgets isolados
        const isFormatOnly = ['strong', 'b', 'em', 'u', 'code', 's', 'del', 'br'].includes(tag);
        const isSvg = tag === 'svg' || (typeof SVGElement !== 'undefined' && childEl instanceof SVGElement);
        const isIconClass = /\b(icon|lucide|fa-|tabler|heroicon|feather|material-icons)\b/i.test(cls);
        const isIconAttr = childEl.getAttribute?.('role') === 'img' || childEl.getAttribute?.('aria-hidden') === 'true';
        const isIcon = isSvg || (tag === 'i' && !cls.includes('italic')) || isIconClass || isIconAttr;
        const isBadge = /\b(badge|chip|tag|pill|label|status)\b/i.test(cls);

        let fiberComponentName;
        let childType = 'element';

        const childFiber = findReactFiberOnElement(childEl);
        if (childFiber) {
          const compName = getFiberComponentName(childFiber);
          if (compName && !isFrameworkInternalComponent(compName)) {
            fiberComponentName = compName;
            if (/icon|svg/i.test(compName)) {
              childType = 'icon';
            } else if (/badge|chip|pill|tag/i.test(compName)) {
              childType = 'badge';
            }
          }
        }

        if (isIcon) {
          childType = 'icon';
        } else if (isBadge) {
          childType = 'badge';
        } else if (isFormatOnly) {
          return;
        }

        const rawOuter = childEl.outerHTML || `<${tag}></${tag}>`;
        const snippet = rawOuter.length > 90 ? rawOuter.slice(0, 87) + '...' : rawOuter;

        preserved.push({
          type: childType,
          tagName: tag,
          className: cls || undefined,
          outerHtmlSnippet: snippet,
          fiberComponentName,
          index: idx,
        });
      }
    });

    // Fallback para inspecionar props.children do Fiber caso nós JSX não estejam diretamente expostos
    if (fiber && preserved.length === 0) {
      const props = fiber.memoizedProps || fiber.pendingProps;
      if (props && Array.isArray(props.children)) {
        props.children.forEach((c, i) => {
          if (c && typeof c === 'object' && (c.$$typeof || c.type)) {
            const compName = typeof c.type === 'string' ? c.type : (c.type?.name || c.type?.displayName || 'JSXElement');
            if (!isFrameworkInternalComponent(compName)) {
              preserved.push({
                type: /icon/i.test(compName) ? 'icon' : 'element',
                tagName: typeof c.type === 'string' ? c.type : 'component',
                outerHtmlSnippet: `<${compName} />`,
                fiberComponentName: compName,
                index: i,
              });
            }
          }
        });
      }
    }

    return preserved;
  }

  /**
   * Detecta expressões dinâmicas e interpolações JSX ({user.name}, {count}, etc.)
   * a partir das props do React Fiber ou análise heurística de padrões textuais.
   */
  function detectInterpolations(el, startFiber) {
    const hints = [];
    let hasInterpolations = false;

    const fiber = startFiber || findReactFiberOnElement(el);
    if (fiber) {
      let curr = fiber;
      let depth = 0;
      while (curr && depth < 2) {
        const props = curr.memoizedProps || curr.pendingProps;
        if (props && typeof props === 'object') {
          const children = props.children;
          if (Array.isArray(children)) {
            for (const child of children) {
              if (typeof child === 'number') {
                hasInterpolations = true;
                hints.push(`Valor numérico interpolado detectado no JSX ({${child}}). Preserve a variável ou estado intacto no código!`);
              } else if (child && typeof child === 'object' && !child.$$typeof && !child.type) {
                hasInterpolations = true;
                hints.push(`Expressão ou objeto dinâmico detectado no JSX. Evite hardcodear valores estáticos!`);
              }
            }
          }
          if (props.user || props.count || props.item || props.data) {
            hasInterpolations = true;
            hints.push(`Componente recebe props dinâmicas de dados. Mantenha as interpolações JSX no código fonte.`);
          }
        }
        curr = curr.return;
        depth++;
      }
    }

    const rawText = el?.textContent || '';
    const curlyMatches = rawText.match(/\{[^}]+\}/g);
    if (curlyMatches) {
      hasInterpolations = true;
      for (const match of curlyMatches) {
        hints.push(`Padrão de interpolação textual JSX detectado: "${match}". Preserve a sintaxe dinâmica no arquivo fonte.`);
      }
    }

    return {
      hasInterpolations,
      interpolationHints: Array.from(new Set(hints)),
    };
  }

  /**
   * Extrai tags de formatação básica rich-text presentes no elemento (`strong`, `b`, `em`, `i`, `u`, `code`, `s`)
   * e mapeia suas classes utilitárias Tailwind correspondentes.
   */
  function extractRichTextTags(el) {
    const tags = [];
    if (!el || !el.querySelectorAll) return tags;

    const formatEls = el.querySelectorAll('strong, b, em, i, u, code, s, del');
    formatEls.forEach((item) => {
      const rawTag = item.tagName.toLowerCase();
      let normTag = 'b';
      let tailwindClass = '';

      if (rawTag === 'strong' || rawTag === 'b') {
        normTag = rawTag;
        tailwindClass = 'font-bold';
      } else if (rawTag === 'em' || rawTag === 'i') {
        normTag = rawTag;
        tailwindClass = 'italic';
      } else if (rawTag === 'u') {
        normTag = 'u';
        tailwindClass = 'underline';
      } else if (rawTag === 'code') {
        normTag = 'code';
        tailwindClass = 'font-mono bg-slate-100';
      } else if (rawTag === 's' || rawTag === 'del') {
        normTag = 's';
        tailwindClass = 'line-through';
      }

      tags.push({
        tag: normTag,
        text: item.textContent || '',
        tailwindClass,
      });
    });

    return tags;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector/hud-sections.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector: heurística de seções de accordion abertas por padrão no Floating HUD.
   */



  const TEXT_PURE_TAGS = new Set([
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'P',
    'SPAN',
    'LABEL',
    'B',
    'STRONG',
    'EM',
    'I',
    'SMALL',
    'SUB',
    'SUP',
  ]);

  const LAYOUT_CONTAINER_TAGS = new Set([
    'DIV',
    'SECTION',
    'ARTICLE',
    'MAIN',
    'ASIDE',
    'NAV',
    'UL',
    'OL',
    'FORM',
    'CARD',
    'HEADER',
    'FOOTER',
  ]);

  const INTERACTIVE_CONTROL_TAGS = new Set([
    'BUTTON',
    'INPUT',
    'TEXTAREA',
    'SELECT',
  ]);

  const BLOCK_LEVEL_TAGS = new Set([
    'DIV',
    'SECTION',
    'ARTICLE',
    'MAIN',
    'ASIDE',
    'NAV',
    'UL',
    'OL',
    'LI',
    'FORM',
    'HEADER',
    'FOOTER',
    'P',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'BLOCKQUOTE',
    'TABLE',
    'CARD',
  ]);

  /**
   * Verifica se um elemento possui filhos com tags de bloco.
   */
  function hasBlockLevelChildren(el) {
    if (!el) return false;
    if (el.children && el.children.length > 0) {
      for (let i = 0; i < el.children.length; i++) {
        const child = el.children[i];
        const childTag = (child.tagName || '').toUpperCase();
        if (BLOCK_LEVEL_TAGS.has(childTag)) {
          return true;
        }
      }
    }
    if (typeof el.querySelector === 'function') {
      try {
        const blockSelector =
          'div, section, article, main, aside, nav, ul, ol, li, form, header, footer, p, h1, h2, h3, h4, h5, h6, table, card';
        if (el.querySelector(blockSelector)) {
          return true;
        }
      } catch {
        // Ignora erro de seletor se mock ou seletor inválido
      }
    }
    return false;
  }

  /**
   * Verifica se um elemento interativo (como botão) possui texto direto.
   */
  function hasDirectTextContent(el) {
    if (!el) return false;
    if (el.childNodes && el.childNodes.length > 0) {
      for (let i = 0; i < el.childNodes.length; i++) {
        const node = el.childNodes[i];
        if (node && (node.nodeType === 3 || (node).nodeType === 'text')) {
          const text = (node.textContent || node.nodeValue || '').trim();
          if (text.length > 0) {
            return true;
          }
        }
      }
    }
    const textContent = (el.textContent || '').trim();
    if (textContent.length > 0) {
      if (!el.children || el.children.length === 0) {
        return true;
      }
      if (!hasBlockLevelChildren(el)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Heurística de Classificação de Conteúdo para o Floating HUD (Exibição Contextual Inteligente).
   * Determina quais seções de accordion devem abrir por padrão para reduzir ruído visual:
   * - Texto Puro (H1-H6, P, SPAN, LABEL, B, STRONG, EM, A sem filhos de bloco):
   *     Abre por padrão: ['colors', 'typography']
   *     Mantém fechado por padrão: spacing, borders, motion, disabled
   * - Containers de Layout (DIV, SECTION, ARTICLE, MAIN, ASIDE, NAV, UL, FORM, CARD):
   *     Abre por padrão: ['spacing', 'borders', 'colors']
   *     Mantém fechado por padrão: typography, disabled
   * - Controles Interativos (BUTTON, INPUT, TEXTAREA, SELECT, nós com role button):
   *     Abre por padrão: ['colors', 'borders', 'spacing']
   *     Se o botão tiver texto direto, abre também 'typography'
   * - Elementos com Estados Específicos:
   *     Se activeStateTarget === 'disabled' ou elemento disabled, abre automaticamente a seção 'disabled'
   */
  function inferOptimalOpenSections(el, role, activeStateTarget) {
    const sections = new Set();
    if (!el) {
      sections.add('colors');
      sections.add('typography');
      sections.add('borders');
      sections.add('spacing');
      return sections;
    }

    const rawTag = (el.tagName || '').toUpperCase();
    const ariaRole =
      typeof el.getAttribute === 'function' ? el.getAttribute('role') : (el).role || null;
    const isButtonRole = ariaRole === 'button';

    // 1. Controles Interativos (BUTTON, INPUT, TEXTAREA, SELECT, nós com role button)
    if (INTERACTIVE_CONTROL_TAGS.has(rawTag) || isButtonRole) {
      sections.add('colors');
      sections.add('borders');
      sections.add('spacing');
      if (rawTag === 'BUTTON' || isButtonRole) {
        if (hasDirectTextContent(el)) {
          sections.add('typography');
        }
      }
    }
    // 2. Texto Puro (H1-H6, P, SPAN, LABEL, B, STRONG, EM, A sem filhos de bloco)
    else if (
      TEXT_PURE_TAGS.has(rawTag) ||
      (rawTag === 'A' && !hasBlockLevelChildren(el))
    ) {
      sections.add('colors');
      sections.add('typography');
    }
    // 3. Containers de Layout (DIV, SECTION, ARTICLE, MAIN, ASIDE, NAV, UL, FORM, CARD, ou A com filhos de bloco)
    else if (
      LAYOUT_CONTAINER_TAGS.has(rawTag) ||
      (rawTag === 'A' && hasBlockLevelChildren(el)) ||
      role === 'organism' ||
      role === 'page'
    ) {
      sections.add('spacing');
      sections.add('borders');
      sections.add('colors');
    }
    // 4. Fallback semântico para outros elementos
    else {
      if (role === 'atom') {
        const hasText = (el.textContent || '').trim().length > 0;
        if (hasText) {
          sections.add('colors');
          sections.add('typography');
        } else {
          sections.add('spacing');
          sections.add('borders');
          sections.add('colors');
        }
      } else {
        sections.add('spacing');
        sections.add('borders');
        sections.add('colors');
      }
    }

    // 5. Elementos com Estados Específicos: se activeStateTarget === 'disabled', abre automaticamente 'disabled'
    const isDisabledAttr =
      (typeof el.hasAttribute === 'function' &&
        (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true')) ||
      (el).disabled === true;

    if (activeStateTarget === 'disabled' || isDisabledAttr) {
      sections.add('disabled');
    }

    return sections;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/fiber-inspector.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector & Classificador de Design Atômico (Main World) — ponto de entrada.
   * Como o script do Ajeito roda diretamente no Main World da página (100% Skill),
   * temos acesso nativo a `__reactFiber$`, `__vueParentComponent`, Svelte meta
   * e atributos de compiladores sem precisar de ponte de extensão.
   *
   * A implementação vive em `./fiber-inspector/*` (uma responsabilidade por módulo). Este arquivo só
   * reexporta a API pública, para que os imports existentes continuem válidos.
   */

  // ============================================================================
  // MÓDULO: src-canvas/core/dom-boundaries.ts
  // ============================================================================

  /**
   * Ajeito — Fronteiras do DOM da aplicação (`core/dom-boundaries.ts`): Shadow DOM aberto e `<iframe>`.
   *
   * Shadow DOM ABERTO (web components da própria app): `document.elementFromPoint` devolve o HOST
   * (retargeting). Descemos por `shadowRoot.elementFromPoint` até o nó real, como faria
   * `event.composedPath()[0]`. A navegação ao pai atravessa a fronteira (filho do topo do shadow -> host).
   * Limites: shadow root FECHADO é invisível (seleciona-se o host); o `selectorPath` do registro é
   * relativo à shadow root (o payload leva a cadeia de hosts em `boundaryContext.shadowHostSelectors`);
   * classes Tailwind globais podem não alcançar estilos encapsulados.
   *
   * `<iframe>`: o canvas NÃO injeta nada no frame (nem same-origin). O iframe é selecionado como caixa
   * opaca (tamanho, borda, raio, margem editáveis); o conteúdo interno não é editável e o payload/HUD
   * avisam isso. Em modo edição, `pointer-events: none` nos iframes deixa o hover/clique chegarem ao
   * documento pai (senão o frame engoliria os eventos); o alvo é resolvido por geometria.
   *
   * Sem dependências de módulo (só `import type`): testável com DOM falso / type-stripping do Node.
   */



  /** Id do `<style>` que desliga o hit-testing dos iframes durante o modo edição. */
  const IFRAME_HIT_STYLE_ID = 'ajeito-iframe-hit-testing';

  /** Shadow root (ou nó raiz duck-typed): tem `host` e é DocumentFragment (nodeType 11). */
  function shadowRootOf(node) {
    if (!node || typeof (node).getRootNode !== 'function') return null;
    const root = (node).getRootNode();
    if (root && (root).host && (root).nodeType === 11) return root;
    return null;
  }

  /** true se o elemento vive dentro de uma shadow root (aberta; uma fechada nunca nos dá o nó). */
  function isInsideShadowRoot(el) {
    return Boolean(shadowRootOf(el));
  }

  /** Pai "composto": `parentElement` ou, no topo de uma shadow root, o host dela. */
  function composedParentElement(el) {
    if (!el) return null;
    if (el.parentElement) return el.parentElement;
    const root = shadowRootOf(el);
    return root ? (root.host) : null;
  }

  /** `closest` que atravessa fronteiras de shadow root (sobe pelos hosts). */
  function composedClosest(el, selector) {
    let current = el;
    let guard = 0;
    while (current && guard++ < 64) {
      const hit = typeof current.closest === 'function' ? current.closest(selector) : null;
      if (hit) return hit;
      const root = shadowRootOf(current);
      current = root ? root.host : null;
    }
    return null;
  }

  /** Hosts de shadow root acima do elemento, do mais externo para o mais interno. */
  function getShadowHostChain(el) {
    const chain = [];
    let root = shadowRootOf(el);
    let guard = 0;
    while (root && guard++ < 32) {
      chain.unshift(root.host);
      root = shadowRootOf(root.host);
    }
    return chain;
  }

  /**
   * `elementFromPoint` que desce por shadow roots ABERTAS (equivale a `composedPath()[0]`).
   * `isOpaqueHost` impede descer em hosts que não são da app (ex.: o `#ajeito-root`, cuja shadow root
   * também é aberta).
   */
  function deepElementFromPoint(
    doc,
    x,
    y,
    isOpaqueHost = () => false
  ) {
    let el = doc.elementFromPoint(x, y);
    let guard = 0;
    while (el && guard++ < 32) {
      if (isOpaqueHost(el)) break;
      const root = (el).shadowRoot;
      if (!root || typeof root.elementFromPoint !== 'function') break;
      const inner = root.elementFromPoint(x, y);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el;
  }

  function rectContains(r, x, y) {
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  /**
   * Com `pointer-events: none` nos iframes, o `elementFromPoint` devolve o que está ATRÁS do frame
   * (normalmente o container). Procura, no candidato e nos descendentes, o iframe mais interno cuja caixa
   * contém o ponto. Devolve null se não houver.
   */
  function findIframeAtPoint(candidate, x, y) {
    if (!candidate) return null;
    if (candidate.tagName === 'IFRAME') return candidate;
    if (typeof candidate.querySelectorAll !== 'function') return null;
    const frames = Array.from(candidate.querySelectorAll('iframe'));
    let found = null;
    for (const frame of frames) {
      if (typeof frame.getBoundingClientRect !== 'function') continue;
      const r = frame.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (rectContains(r, x, y)) found = frame; // ordem do documento: o último que contém é o mais à frente
    }
    return found;
  }

  /** Liga/desliga `pointer-events: none` em todos os iframes da página (só durante o modo edição). */
  function setIframeHitTesting(doc, disabledForEdit) {
    if (!doc || typeof doc.getElementById !== 'function') return;
    const existing = doc.getElementById(IFRAME_HIT_STYLE_ID);
    if (!disabledForEdit) {
      existing?.remove?.();
      return;
    }
    if (existing || typeof doc.createElement !== 'function') return;
    const style = doc.createElement('style');
    style.id = IFRAME_HIT_STYLE_ID;
    style.setAttribute('data-ajeito-ignore', '');
    style.textContent = 'iframe { pointer-events: none !important; }';
    (doc.head || doc.documentElement)?.appendChild(style);
  }

  /** Origem do iframe: same-origin se o documento interno é acessível (cross-origin dá null). */
  function iframeIsSameOrigin(frame) {
    try {
      return Boolean(frame.contentDocument);
    } catch {
      return false;
    }
  }

  const IFRAME_BOUNDARY_WARNING =
    'Iframe selecionado como caixa opaca: só o próprio <iframe> (tamanho, borda, raio, margem) é editável. ' +
    'O conteúdo interno não é editável pelo Ajeito; edite a página do frame diretamente.';

  const SHADOW_BOUNDARY_WARNING =
    'Elemento dentro de Shadow DOM aberto: o selectorPath é relativo à shadow root (veja shadowHostSelectors). ' +
    'Classes Tailwind globais podem não alcançar estilos encapsulados; edite o template/CSS do componente.';

  /**
   * Descreve a fronteira do elemento selecionado (iframe ou shadow DOM), ou null para elemento comum.
   * `buildSelector` gera o seletor de cada host (injetado para manter o módulo sem dependências).
   */
  function describeSelectionBoundary(
    el,
    buildSelector = (host) => host.tagName.toLowerCase()
  ) {
    if (!el) return null;
    const hosts = getShadowHostChain(el);
    const shadowHostSelectors = hosts.length > 0 ? hosts.map((h) => buildSelector(h)) : undefined;

    if (el.tagName === 'IFRAME') {
      const frame = el;
      const src = typeof frame.getAttribute === 'function' ? frame.getAttribute('src') || undefined : undefined;
      return {
        kind: 'iframe',
        sameOrigin: iframeIsSameOrigin(frame),
        iframeSrc: src,
        contentEditable: false,
        ...(shadowHostSelectors ? { shadowHostSelectors } : {}),
        warning: IFRAME_BOUNDARY_WARNING,
      };
    }
    if (shadowHostSelectors) {
      return {
        kind: 'shadow-dom',
        contentEditable: true,
        shadowHostSelectors,
        warning: SHADOW_BOUNDARY_WARNING,
      };
    }
    return null;
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/selection-engine.ts
  // ============================================================================

  /**
   * Ajeito — Selection Engine (Raycasting, Alt+Scroll Drill-down, Stretched Links e Detecção de `.map()`)
   * Permite selecionar qualquer elemento sem abrir o DevTools, navegar entre
   * Átomo <-> Molécula <-> Organismo girando a roda do mouse com `Alt` pressionado,
   * subir para containers pais (Cards, Listas, Sections) e detectar listas repetidas.
   */



      

  /** Press sobre o selecionado (ou filho) cuja promoção ao pai só é decidida ao soltar. */


  const IGNORED_TAGS = new Set([
    'HTML',
    'HEAD',
    'SCRIPT',
    'STYLE',
    'META',
    'LINK',
    'NOSCRIPT',
    'BR',
    'ASTRO-DEV-TOOLBAR',
  ]);

  class SelectionEngine {
    enabled = false;
    hoveredElement = null;
    selectedElement = null;
    selectedElements = [];
    cancelTouchTap = null;
    lastHandledPointerTime = 0;
    lastPointerDownTime = 0;
    lastPointerDownTarget = null;
    pendingPromote = null;
    callbacks;

    boundMouseMove;
    boundMouseDown;
    boundPointerDown;
    boundDoubleClick;
    boundWheelDrilldown;

    constructor(callbacks) {
      this.callbacks = callbacks;
      this.boundMouseMove = this.handleMouseMove.bind(this);
      this.boundMouseDown = this.handleMouseDown.bind(this);
      this.boundPointerDown = this.handlePointerDown.bind(this);
      this.boundDoubleClick = this.handleDoubleClick.bind(this);
      this.boundWheelDrilldown = this.handleWheelDrilldown.bind(this);
    }

    enable() {
      if (this.enabled) return;
      this.enabled = true;
      // Iframes engoliriam hover/clique (eventos do frame não chegam ao documento pai): durante o modo
      // edição ficam sem hit-testing e são resolvidos por geometria como caixa opaca.
      setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, true);
      window.addEventListener('mousemove', this.boundMouseMove, true);
      window.addEventListener('pointerdown', this.boundPointerDown, true);
      window.addEventListener('mousedown', this.boundMouseDown, true);
      window.addEventListener('dblclick', this.boundDoubleClick, true);
      window.addEventListener('wheel', this.boundWheelDrilldown, { capture: true, passive: false });
    }

    disable() {
      if (!this.enabled) return;
      this.enabled = false;
      setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, false);
      window.removeEventListener('mousemove', this.boundMouseMove, true);
      window.removeEventListener('pointerdown', this.boundPointerDown, true);
      window.removeEventListener('mousedown', this.boundMouseDown, true);
      window.removeEventListener('dblclick', this.boundDoubleClick, true);
      window.removeEventListener('wheel', this.boundWheelDrilldown, true);
      this.cancelPendingPromote();
      this.cancelTouchTap?.();
      this.cancelTouchTap = null;
      this.setHoveredElement(null);
    }

    getSelectedElement() {
      return this.selectedElement;
    }

    getSelectedElements() {
      return [...this.selectedElements];
    }

    isMultiSelectMode() {
      return this.callbacks.isMultiSelectMode?.() ?? false;
    }

    isElementSelected(el) {
      return this.selectedElements.includes(el);
    }

    getHoveredElement() {
      return this.hoveredElement;
    }

    selectElementProgrammatically(el, isMulti = false) {
      if (!el) {
        if (typeof document !== 'undefined') {
          document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
            node.removeAttribute('data-ajeito-editing-base');
          });
        }
        this.selectedElement = null;
        this.selectedElements = [];
        this.callbacks.onSelectChange(null, null, []);
        this.callbacks.onMultiSelectChange?.([], null);
        return;
      }

      if (isMulti) {
        const idx = this.selectedElements.indexOf(el);
        if (idx !== -1) {
          // Toggle off (remove da multi-seleção)
          this.selectedElements.splice(idx, 1);
          this.selectedElement = this.selectedElements[this.selectedElements.length - 1] || null;
        } else {
          // Adiciona à multi-seleção
          this.selectedElements.push(el);
          this.selectedElement = el;
        }
      } else {
        // Seleção única
        this.selectedElements = [el];
        this.selectedElement = el;
      }

      const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
      this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
      this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
    }

    toggleElementSelection(el) {
      this.selectElementProgrammatically(el, true);
    }

    selectMultipleElements(els) {
      this.selectedElements = [...els];
      this.selectedElement = els[els.length - 1] || null;
      const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
      this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
      this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
    }

    clearSelection() {
      this.cancelTouchTap?.();
      this.cancelTouchTap = null;
      this.selectElementProgrammatically(null);
    }

    /**
     * Obtém a hierarquia de ancestrais visíveis de um elemento até o document.body
     * para exibição na barra de breadcrumbs.
     */
    static getElementHierarchy(el, maxDepth = 6) {
      const hierarchy = [el];
      let parent = composedParentElement(el);
      while (
        parent &&
        parent !== document.body &&
        parent !== document.documentElement &&
        hierarchy.length < maxDepth
      ) {
        if (parent.id !== 'ajeito-root' && !parent.hasAttribute('data-ajeito-ignore')) {
          const rect = parent.getBoundingClientRect();
          if (rect.width > 2 && rect.height > 2) {
            hierarchy.push(parent);
          }
        }
        parent = composedParentElement(parent);
      }
      return hierarchy;
    }

    /**
     * Sobe um nível na árvore DOM (ex: do Átomo `<button>` ou link `<a>` para a Molécula `.card` pai).
     */
    selectParentElement() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      // Pai composto: no topo de uma shadow root ABERTA sobe para o host (web component da app).
      let parent = composedParentElement(base);
      while (parent && parent !== document.body && parent !== document.documentElement) {
        if (parent.id === 'ajeito-root' || parent.hasAttribute('data-ajeito-ignore')) {
          parent = composedParentElement(parent);
          continue;
        }
        const rect = parent.getBoundingClientRect();
        // Pula wrappers invisíveis de 0px
        if (rect.width > 2 && rect.height > 2) {
          this.selectElementProgrammatically(parent);
          return parent;
        }
        parent = composedParentElement(parent);
      }
      return null;
    }

    /**
     * Desce um nível na árvore DOM para o primeiro filho visível.
     */
    selectFirstChildElement() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      for (const child of Array.from(base.children)) {
        if (child instanceof HTMLElement && child.id !== 'ajeito-root' && !child.hasAttribute('data-ajeito-ignore')) {
          const rect = child.getBoundingClientRect();
          if (rect.width > 2 && rect.height > 2) {
            this.selectElementProgrammatically(child);
            return child;
          }
        }
      }
      return null;
    }

    /**
     * Salto entre componentes React: sobe diretamente para o nó DOM do componente React pai,
     * saltando wrappers intermediários não-semânticos (divs, spans).
     */
    selectParentComponent() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      const parentComp = findParentReactComponent(base);
      if (parentComp && parentComp.domElement) {
        this.selectElementProgrammatically(parentComp.domElement);
        return parentComp.domElement;
      }

      return this.selectParentElement();
    }

    /**
     * Salto entre componentes React: desce diretamente para o nó DOM do primeiro componente React filho.
     */
    selectChildComponent() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      const childComp = findChildReactComponent(base);
      if (childComp && childComp.domElement) {
        this.selectElementProgrammatically(childComp.domElement);
        return childComp.domElement;
      }

      return this.selectFirstChildElement();
    }

    /**
     * Navegação hierárquica ascendente combinada (Shift+Enter):
     * Tenta primeiro o salto para o componente React pai; se não houver componente distinto,
     * sobe para o próximo container DOM visível.
     */
    selectParentComponentOrElement() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      const parentComp = findParentReactComponent(base);
      if (parentComp && parentComp.domElement && parentComp.domElement !== base) {
        this.selectElementProgrammatically(parentComp.domElement);
        return {
          element: parentComp.domElement,
          name: parentComp.componentName,
          isComponent: true,
        };
      }

      const parent = this.selectParentElement();
      if (parent) {
        return {
          element: parent,
          name: parent.tagName.toLowerCase(),
          isComponent: false,
        };
      }

      return null;
    }

    /**
     * Navegação hierárquica descendente combinada (Enter):
     * Tenta primeiro o salto para o primeiro componente React filho; se não houver componente,
     * desce para o primeiro nó DOM filho visível.
     */
    selectChildComponentOrElement() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      const childComp = findChildReactComponent(base);
      if (childComp && childComp.domElement && childComp.domElement !== base) {
        this.selectElementProgrammatically(childComp.domElement);
        return {
          element: childComp.domElement,
          name: childComp.componentName,
          isComponent: true,
        };
      }

      const child = this.selectFirstChildElement();
      if (child) {
        return {
          element: child,
          name: child.tagName.toLowerCase(),
          isComponent: false,
        };
      }

      return null;
    }

    /**
     * Obtém a hierarquia de componentes React para exibição nos Breadcrumbs.
     */
    static getReactComponentHierarchy(el, maxDepth = 6) {
      return getReactComponentHierarchy(el, maxDepth);
    }

    /**
     * Detecta se um elemento faz parte de uma lista renderizada via `.map()` / `v-for`
     * analisando os elementos irmãos dentro do mesmo container pai.
     */
    static GENERIC_CLASSES = new Set([
      // utilitárias de layout/display genéricas (Tailwind): não identificam "o tipo" do item
      'flex', 'grid', 'block', 'inline', 'inline-block', 'inline-flex', 'inline-grid', 'hidden', 'contents',
      'flow-root', 'table', 'relative', 'absolute', 'fixed', 'sticky', 'static', 'container',
      // classes de estado: variam entre itens da mesma lista
      'active', 'selected', 'current', 'open', 'opened', 'disabled', 'checked', 'expanded', 'collapsed',
      'show', 'shown', 'visible', 'hover', 'focus', 'focused', 'highlight', 'highlighted',
    ]);

    static meaningfulClasses(el) {
      return Array.from(el.classList).filter(
        (c) =>
          !SelectionEngine.GENERIC_CLASSES.has(c) &&
          !c.includes(':') &&
          !c.startsWith('is-') &&
          !c.startsWith('has-')
      );
    }

    static sameClassSet(a, b) {
      const ac = Array.from(a.classList);
      return ac.length === b.classList.length && ac.every((c) => b.classList.contains(c));
    }

    static detectListContext(el, onMatch) {
      const defaultCtx = {
        isLikelyListItem: false,
        siblingCount: 1,
        itemIndex: 0,
        listScope: 'all-items',
      };

      // Verifica o próprio elemento ou o container imediato caso o usuário tenha clicado dentro de um card
      let candidate = el;
      for (let depth = 0; depth < 3 && candidate && candidate !== document.body; depth++) {
        const parent = candidate.parentElement;
        if (!parent) break;

        const validChildren = Array.from(parent.children).filter(
          (c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
        );

        if (validChildren.length >= 2) {
          const targetTag = candidate.tagName;
          const targetClasses = SelectionEngine.meaningfulClasses(candidate);

          const matchingSiblings = validChildren.filter((sib) => {
            if (sib.tagName !== targetTag) return false;
            if (sib === candidate) return true;
            if (targetClasses.length > 0) {
              // Simétrico: basta compartilhar alguma classe significativa (ignora estado/utilitárias genéricas)
              return targetClasses.some((c) => sib.classList.contains(c));
            }
            // Sem classe significativa: só casa com irmão de conjunto de classes idêntico (inclui "sem classe")
            return SelectionEngine.sameClassSet(candidate, sib);
          });

          if (matchingSiblings.length >= 2 && matchingSiblings.length >= validChildren.length * 0.6) {
            onMatch?.(candidate, matchingSiblings);
            return {
              isLikelyListItem: true,
              siblingCount: matchingSiblings.length,
              itemIndex: Math.max(0, matchingSiblings.indexOf(candidate)),
              listScope: 'all-items',
            };
          }
        }
        candidate = parent;
      }

      return defaultCtx;
    }

    resolveTargetElementAtPoint(clientX, clientY) {
      // Desce por shadow roots ABERTAS da app (equivale a composedPath()[0]); nunca na do #ajeito-root.
      const rawEl = deepElementFromPoint(document, clientX, clientY, SelectionEngine.isOpaqueShadowHost);
      if (!rawEl) return null;

      // Camada travada no painel de camadas (e UI interna) usa data-ajeito-ignore: nem hover nem seleção
      // pelo canvas, para o elemento e todos os seus descendentes (atravessando hosts de shadow root).
      if (typeof rawEl.closest === 'function' && composedClosest(rawEl, '[data-ajeito-ignore]')) return null;

      // Iframe sem hit-testing (modo edição): o ponto caiu no que está atrás do frame. Seleciona o próprio
      // <iframe> como caixa opaca; o conteúdo interno nunca é tocado.
      const frame = SelectionEngine.documentHasIframe() ? findIframeAtPoint(rawEl, clientX, clientY) : null;
      if (frame) {
        return composedClosest(frame, '[data-ajeito-ignore], #ajeito-root') ? null : frame;
      }

      // Se for um elemento interno de um <svg> (<path>, <circle>, <rect>, <svg>), localiza o elemento clicável ou container HTML
      if (rawEl instanceof SVGElement) {
        const closestClickable = rawEl.closest('button, a, [role="button"]');
        if (closestClickable instanceof HTMLElement) {
          return closestClickable;
        }
        let curr = rawEl;
        while (curr && !(curr instanceof HTMLElement)) {
          curr = curr.parentElement;
        }
        if (curr instanceof HTMLElement && curr !== document.body && curr.id !== 'ajeito-root') {
          return curr;
        }
      }

      if (!(rawEl instanceof HTMLElement)) return null;
      if (rawEl.id === 'ajeito-root' || composedClosest(rawEl, '#ajeito-root')) return null;
      if (rawEl.closest('astro-dev-toolbar')) return null;
      if (rawEl.tagName.startsWith('ASTRO-')) return null;
      if (IGNORED_TAGS.has(rawEl.tagName)) return null;

      // Tratamento de Stretched Link (Tailwind card pattern: <a class="absolute inset-0">)
      // Se o elemento clicado for um link <a> cujo tamanho cobre quase 100% do pai, o usuário clicou no card!
      if (rawEl.tagName === 'A' && rawEl.parentElement) {
        const parent = rawEl.parentElement;
        if (parent !== document.body && parent !== document.documentElement) {
          const aRect = rawEl.getBoundingClientRect();
          const pRect = parent.getBoundingClientRect();
          const isStretchedOverlay =
            pRect.width > 24 &&
            pRect.height > 24 &&
            Math.abs(aRect.width - pRect.width) <= 8 &&
            Math.abs(aRect.height - pRect.height) <= 8;

          if (isStretchedOverlay && this.selectedElement !== parent) {
            return parent.closest('[data-ajeito-ignore]') ? null : parent;
          }
        }
      }

      return rawEl;
    }

    /** Host cuja shadow root não pertence à app (UI do Ajeito / camada travada): não descer nele. */
    static isOpaqueShadowHost(el) {
      return el.id === 'ajeito-root' || (typeof el.hasAttribute === 'function' && el.hasAttribute('data-ajeito-ignore'));
    }

    /** Atalho barato: só procura iframe por geometria se a página tiver algum. */
    static documentHasIframe() {
      try {
        return typeof document.querySelector === 'function' && document.querySelector('iframe') !== null;
      } catch {
        return false;
      }
    }

    setHoveredElement(el) {
      if (this.hoveredElement === el) return;
      this.hoveredElement = el;
      this.callbacks.onHoverChange(el);
    }

    handleMouseMove(e) {
      if (!this.enabled) return;
      if (EventShield.isEventInsideAjeitoUI(e)) {
        this.setHoveredElement(null);
        return;
      }

      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
        this.setHoveredElement(null);
        return;
      }
      this.setHoveredElement(target);
    }

    handlePointerDown(e) {
      if (!this.enabled || e.button !== 0 || e.isPrimary === false) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      // Um novo press descarta qualquer promoção pendente de um press anterior que nunca foi solto.
      this.cancelPendingPromote();
      this.cancelTouchTap?.();
      this.cancelTouchTap = null;

      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (!target || target.isContentEditable || target.closest?.('[contenteditable="true"]')) return;

      e.preventDefault();
      e.stopPropagation();
      this.lastHandledPointerTime = Date.now();
      if (e.pointerType === 'touch') {
        // O dedo pode estar começando a rolar. Só seleciona ao soltar sem deslocamento.
        let moved = false;
        const movedFromStart = (event) => resolvePressOutcome({
          startX: e.clientX, startY: e.clientY, endX: event.clientX, endY: event.clientY,
        }) === 'drag';
        this.cancelTouchTap = listenForDrag(e.pointerId, (event) => { moved ||= movedFromStart(event); }, (event) => {
          this.cancelTouchTap = null;
          if (event && !moved && !movedFromStart(event) && target.isConnected) this.selectFromPress(e, target, false);
        });
        return;
      }
      this.selectFromPress(e, target, true);
    }

    selectFromPress(e, target, canDrag) {
      const now = Date.now();
      // Segundo press rápido no mesmo alvo mantém o texto para o dblclick.
      const isDoubleClickSequence = isDoublePress(
        { time: this.lastPointerDownTime, target: this.lastPointerDownTarget }, now, target
      );
      this.lastPointerDownTime = now;
      this.lastPointerDownTarget = target;

      if (e.shiftKey || this.isMultiSelectMode()) {
        this.selectElementProgrammatically(target, true);
        return;
      }

      if (this.selectedElements.length > 1) {
        this.selectElementProgrammatically(target, false);
        return;
      }

      if (!isDoubleClickSequence && this.selectedElement &&
        (target === this.selectedElement || this.selectedElement.contains(target))) {
        if (canDrag) this.beginPendingPromote(e, target, this.selectedElement);
        else if (!this.selectParentElement()) this.selectElementProgrammatically(target, false);
      } else {
        this.selectElementProgrammatically(target, false);
      }

      if (canDrag) {
        this.callbacks.onPointerDownOnSelection?.(e.clientX, e.clientY, {
          shiftKey: e.shiftKey, altKey: e.altKey, pointerId: e.pointerId,
        });
      }
    }

    /** Só sobe ao pai se o mesmo ponteiro soltar sem ter arrastado. */
    beginPendingPromote(start, target, selected) {
      this.cancelPendingPromote();

      const onMove = (ev) => {
        const pending = this.pendingPromote;
        if (!pending || pending.dragged) return;
        if (
          resolvePressOutcome({
            startX: pending.x,
            startY: pending.y,
            endX: ev.clientX,
            endY: ev.clientY,
          }) === 'drag'
        ) {
          pending.dragged = true;
        }
      };
      this.pendingPromote = {
        x: start.clientX,
        y: start.clientY,
        target,
        selected,
        dragged: false,
        cleanup: listenForDrag(start.pointerId, onMove, (event) => {
          if (event) this.resolvePendingPromote(event.clientX, event.clientY);
          else this.cancelPendingPromote();
        }),
      };
    }

    resolvePendingPromote(endX, endY) {
      const pending = this.pendingPromote;
      if (!pending) return;
      this.cancelPendingPromote();
      if (!this.enabled) return;

      const outcome = resolvePressOutcome({
        startX: pending.x,
        startY: pending.y,
        endX,
        endY,
      });
      // Arraste (mesmo que o ponteiro tenha voltado ao ponto inicial) nunca promove.
      if (pending.dragged || outcome === 'drag') return;
      // A seleção mudou no meio do gesto (Esc, camadas, atalho): nada a promover.
      if (this.selectedElement !== pending.selected) return;

      if (!this.selectParentElement()) {
        this.selectElementProgrammatically(pending.target, false);
      }
    }

    cancelPendingPromote() {
      const pending = this.pendingPromote;
      this.pendingPromote = null;
      if (pending) pending.cleanup();
    }

    handleMouseDown(e) {
      if (!this.enabled || e.button !== 0) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      // Se o pointerdown acabou de processar este clique, ignora o mousedown sintético
      if (Date.now() - this.lastHandledPointerTime < 250) {
        return;
      }

      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target) {
        if (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]'))) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();

        if (e.shiftKey || this.isMultiSelectMode()) {
          this.selectElementProgrammatically(target, true);
          return;
        }

        this.selectElementProgrammatically(target, false);
      }
    }

    handleDoubleClick(e) {
      if (!this.enabled || this.isMultiSelectMode()) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      const target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (SelectionEngine.canEditText(target)) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onDoubleClickInlineEdit(target);
      }
    }

    static canEditText(target) {
      return Boolean(target && !IGNORED_TAGS.has(target.tagName) &&
        !['IMG', 'VIDEO', 'CANVAS', 'HR', 'BR', 'IFRAME', 'AUDIO', 'INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) &&
        (target.textContent || '').trim() &&
        (target.children.length <= 6 || Array.from(target.children).every((child) =>
          ['SVG', 'I', 'SPAN', 'STRONG', 'B', 'EM', 'U', 'CODE', 'SMALL', 'A'].includes(child.tagName.toUpperCase()))));
    }

    /**
     * Scroll-Wheel Drill-down: Segurar `Alt` + Rolar o mouse navega pela hierarquia
     * (Rolar para cima = sobe para a Molécula/Organismo pai; Rolar para baixo = desce para o Átomo filho).
     */
    handleWheelDrilldown(e) {
      if (!this.enabled || !e.altKey) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      e.preventDefault();
      e.stopPropagation();

      if (!this.selectedElement && this.hoveredElement) {
        this.selectElementProgrammatically(this.hoveredElement);
      }

      if (e.deltaY < 0) {
        this.selectParentElement();
      } else if (e.deltaY > 0) {
        this.selectFirstChildElement();
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/tailwind-colors.ts
  // ============================================================================

  /**
   * Ajeito — Cores Tailwind/CSS (módulo PURO)
   * Paleta oficial do Tailwind, resolução de tokens (`slate-700/50`), parser de cores CSS com alfa
   * (rgb/hsl/hex/oklab/oklch/lab/lch/color()/color-mix()), composição de camadas translúcidas e
   * montagem das regras da folha de preview dos estados.
   *
   * Sem imports, sem enums e sem parameter properties: os testes transpilam este arquivo com o
   * `stripTypes` do bundler e o executam isolado (tests/tailwind-colors.test.mjs).
   */

  const TAILWIND_PALETTE = {
    slate: {
      '50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8',
      '500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617',
    },
    gray: {
      '50': '#f9fafb', '100': '#f3f4f6', '200': '#e5e7eb', '300': '#d1d5db', '400': '#9ca3af',
      '500': '#6b7280', '600': '#4b5563', '700': '#374151', '800': '#1f2937', '900': '#111827', '950': '#030712',
    },
    zinc: {
      '50': '#fafafa', '100': '#f4f4f5', '200': '#e4e4e7', '300': '#d4d4d8', '400': '#a1a1aa',
      '500': '#71717a', '600': '#52525b', '700': '#3f3f46', '800': '#27272a', '900': '#18181b', '950': '#09090b',
    },
    neutral: {
      '50': '#fafafa', '100': '#f5f5f5', '200': '#e5e5e5', '300': '#d4d4d4', '400': '#a3a3a3',
      '500': '#737373', '600': '#525252', '700': '#404040', '800': '#262626', '900': '#171717', '950': '#0a0a0a',
    },
    stone: {
      '50': '#fafaf9', '100': '#f5f5f4', '200': '#e7e5e4', '300': '#d6d3d1', '400': '#a8a29e',
      '500': '#78716c', '600': '#57534e', '700': '#44403c', '800': '#292524', '900': '#1c1917', '950': '#0c0a09',
    },
    red: {
      '50': '#fef2f2', '100': '#fee2e2', '200': '#fecaca', '300': '#fca5a5', '400': '#f87171',
      '500': '#ef4444', '600': '#dc2626', '700': '#b91c1c', '800': '#991b1b', '900': '#7f1d1d', '950': '#450a0a',
    },
    orange: {
      '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c',
      '500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12', '950': '#431407',
    },
    amber: {
      '50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d', '400': '#fbbf24',
      '500': '#f59e0b', '600': '#d97706', '700': '#b45309', '800': '#92400e', '900': '#78350f', '950': '#451a03',
    },
    yellow: {
      '50': '#fefce8', '100': '#fef9c3', '200': '#fef08a', '300': '#fde047', '400': '#facc15',
      '500': '#eab308', '600': '#ca8a04', '700': '#a16207', '800': '#854d0e', '900': '#713f12', '950': '#422006',
    },
    lime: {
      '50': '#f7fee7', '100': '#ecfccb', '200': '#d9f99d', '300': '#bef264', '400': '#a3e635',
      '500': '#84cc16', '600': '#65a30d', '700': '#4d7c0f', '800': '#3f6212', '900': '#365314', '950': '#1a2e05',
    },
    green: {
      '50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac', '400': '#4ade80',
      '500': '#22c55e', '600': '#16a34a', '700': '#15803d', '800': '#166534', '900': '#14532d', '950': '#052e16',
    },
    emerald: {
      '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399',
      '500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b', '950': '#022c22',
    },
    teal: {
      '50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4', '400': '#2dd4bf',
      '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '800': '#115e59', '900': '#134e4a', '950': '#042f2e',
    },
    cyan: {
      '50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9', '400': '#22d3ee',
      '500': '#06b6d4', '600': '#0891b2', '700': '#0e7490', '800': '#155e75', '900': '#164e63', '950': '#083344',
    },
    sky: {
      '50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8',
      '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e', '950': '#082f49',
    },
    blue: {
      '50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd', '400': '#60a5fa',
      '500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8', '800': '#1e40af', '900': '#1e3a8a', '950': '#172554',
    },
    indigo: {
      '50': '#eef2ff', '100': '#e0e7ff', '200': '#c7d2fe', '300': '#a5b4fc', '400': '#818cf8',
      '500': '#6366f1', '600': '#4f46e5', '700': '#4338ca', '800': '#3730a3', '900': '#312e81', '950': '#1e1b4b',
    },
    violet: {
      '50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa',
      '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95', '950': '#2e1065',
    },
    purple: {
      '50': '#faf5ff', '100': '#f3e8ff', '200': '#e9d5ff', '300': '#d8b4fe', '400': '#c084fc',
      '500': '#a855f7', '600': '#9333ea', '700': '#7e22ce', '800': '#6b21a8', '900': '#581c87', '950': '#3b0764',
    },
    fuchsia: {
      '50': '#fdf4ff', '100': '#fae8ff', '200': '#f5d0fe', '300': '#f0abfc', '400': '#e879f9',
      '500': '#d946ef', '600': '#c026d3', '700': '#a21caf', '800': '#86198f', '900': '#701a75', '950': '#4a044e',
    },
    pink: {
      '50': '#fdf2f8', '100': '#fce7f3', '200': '#fbcfe8', '300': '#f9a8d4', '400': '#f472b6',
      '500': '#ec4899', '600': '#db2777', '700': '#be185d', '800': '#9d174d', '900': '#831843', '950': '#500724',
    },
    rose: {
      '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185',
      '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337', '950': '#4c0519',
    },
  };

  // ------------------------------------------------------------------------------------------
  // Cores do tema do projeto-alvo (tailwind.config v3 via GET /tailwind-theme; `--color-*` do
  // @theme/:root no Tailwind v4, lidas do CSS no navegador). Um registro por fonte ('config' e 'css');
  // 'css' vence em caso de nome repetido. O tema do projeto é autoritativo: sobrepõe a paleta oficial.
  // ------------------------------------------------------------------------------------------

  /** Cores válidas por fonte: nome ("brand-500", "primary") -> valor CSS original. */
  const TAILWIND_CUSTOM_SOURCES = {};
  /** Registro resolvido (mescla das fontes): `hex` só existe para cores opacas (#rrggbb minúsculo). */
  let TAILWIND_CUSTOM_COLORS = {};
  /** Sobe a cada mudança do registro: invalida o snapshot de classes pré-carregadas dos elementos. */
  let TAILWIND_CUSTOM_VERSION = 0;

  /** Achata `{ brand: { 500: '#111', DEFAULT: '#222' } }` em `{ 'brand-500': '#111', brand: '#222' }`. */
  function tailwindFlattenColorTree(input, prefix, out, depth) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || depth > 6) return;
    const tree = input;
    for (const key of Object.keys(tree)) {
      if (key === '__proto__') continue;
      const v = tree[key];
      const name = key === 'DEFAULT' ? prefix : prefix ? `${prefix}-${key}` : key;
      if (typeof v === 'string') {
        if (name) out[name] = v;
      } else if (v && typeof v === 'object') {
        tailwindFlattenColorTree(v, name, out, depth + 1);
      }
    }
  }

  function tailwindRebuildCustomColors() {
    const merged = {};
    for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES).sort()) {
      for (const [name, value] of Object.entries(TAILWIND_CUSTOM_SOURCES[source])) {
        const rgba = parseCssColorToRgba(value);
        const toHex = (n) => (n < 16 ? '0' : '') + n.toString(16);
        const hex = rgba && rgba[3] >= 1 ? `#${toHex(rgba[0])}${toHex(rgba[1])}${toHex(rgba[2])}` : null;
        merged[name] = { value, hex };
      }
    }
    TAILWIND_CUSTOM_COLORS = merged;
  }

  /**
   * Registra as cores custom de UMA fonte (`'config'` = tailwind.config via servidor; `'css'` =
   * `--color-*` do navegador), substituindo as dela. Aceita mapa plano ou aninhado. Só entram nomes
   * seguros e valores que o parser de cores entende (var(), `<alpha-value>` e lixo são descartados).
   * Devolve true quando o registro mudou (e então a versão sobe).
   */
  function setCustomTailwindColors(source, colors) {
    const flat = {};
    tailwindFlattenColorTree(colors, '', flat, 0);
    const clean = {};
    for (const [name, raw] of Object.entries(flat)) {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(name)) continue;
      if (/^(?:white|black|transparent|current|currentcolor|inherit)$/i.test(name)) continue;
      const value = String(raw).trim();
      if (!value || value.length > 200 || !parseCssColorToRgba(value)) continue;
      clean[name] = value;
    }
    const previous = TAILWIND_CUSTOM_SOURCES[source] || {};
    if (JSON.stringify(previous) === JSON.stringify(clean)) return false;
    if (Object.keys(clean).length === 0) delete TAILWIND_CUSTOM_SOURCES[source];
    else TAILWIND_CUSTOM_SOURCES[source] = clean;
    tailwindRebuildCustomColors();
    TAILWIND_CUSTOM_VERSION++;
    return true;
  }

  /** Remove todas as cores custom (todas as fontes). */
  function clearCustomTailwindColors() {
    if (Object.keys(TAILWIND_CUSTOM_SOURCES).length === 0) return;
    for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES)) delete TAILWIND_CUSTOM_SOURCES[source];
    tailwindRebuildCustomColors();
    TAILWIND_CUSTOM_VERSION++;
  }

  function getTailwindCustomVersion() {
    return TAILWIND_CUSTOM_VERSION;
  }

  /** Cópia do registro: nome -> valor CSS (hex quando opaca). */
  function getCustomTailwindColors() {
    const out = {};
    for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) out[name] = entry.hex || entry.value;
    return out;
  }


  const TAILWIND_SPECIAL_TOKEN_SEGMENTS = ['selection', 'caret', 'scrollbar', 'placeholder'];
  const TAILWIND_PROPERTY_AFFINITY = {
    color: ['text', 'foreground', 'fg', 'ink', 'content', 'heading', 'body'],
    backgroundColor: ['bg', 'background', 'surface', 'page', 'card', 'canvas', 'base'],
    borderColor: ['border', 'line', 'divider', 'outline', 'stroke'],
  };
  /**
   * Token custom de cor opaca igual a `hex` (ex.: "brand-500"), ou null. Token com segmento (`-._`/camelCase) especial
   * (selection/caret/scrollbar/placeholder) nunca casa: gerava `text-selection-text` num <main>. Com `property` vence a maior
   * afinidade: +2 se um segmento é dela, -1 se é de outra; o último (papel em `card-foreground`) +1/-2. Sem ela, no empate: ordem.
   */
  function findCustomTailwindToken(hex, property) {
    const target = String(hex || '').trim().toLowerCase();
    if (!target) return null;
    const aff = TAILWIND_PROPERTY_AFFINITY;
    const own = (property && Object.prototype.hasOwnProperty.call(aff, property) && aff[property]) || null;
    const other = (s) => Object.values(aff).some((list) => list !== own && list.includes(s));
    let best = null, bestScore = -Infinity;
    for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
      if (entry.hex !== target) continue;
      const segs = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[-._]+/);
      if (segs.some((s) => TAILWIND_SPECIAL_TOKEN_SEGMENTS.includes(s))) continue;
      if (!own) return name;
      const last = segs[segs.length - 1];
      const score = (segs.some((s) => own.includes(s)) ? 2 : 0) - (segs.some(other) ? 1 : 0) + (own.includes(last) ? 1 : other(last) ? -2 : 0);
      if (score > bestScore) (best = name), (bestScore = score);
    }
    return best;
  }

  /**
   * Cores custom opacas agrupadas como a paleta oficial (família -> tom -> hex): `brand-500` vira
   * `brand` / `500` e `brand-dark-500` vira `brand-dark` / `500`. Nomes sem hífen (`primary`) ficam
   * de fora (o HUD monta o token como `família-tom`); eles seguem resolvendo e no datalist.
   */
  function getCustomTailwindPalette() {
    const out = {};
    for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
      const dash = name.lastIndexOf('-');
      if (!entry.hex || dash <= 0 || dash === name.length - 1) continue;
      const family = name.slice(0, dash);
      if (family === '__proto__') continue;
      (out[family] = out[family] || {})[name.slice(dash + 1)] = entry.hex;
    }
    return out;
  }

  /**
   * Cores custom opacas que NÃO entram em `getCustomTailwindPalette` por não terem família/tom (`primary`,
   * `brand` do `DEFAULT`): nome do token -> hex. O HUD as mostra no grupo "Projeto" (token = o próprio nome,
   * ex.: `bg-primary`).
   */
  function getCustomTailwindFlatColors() {
    const out = {};
    for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
      const dash = name.lastIndexOf('-');
      const inPalette = dash > 0 && dash !== name.length - 1;
      if (!entry.hex || inPalette || name === '__proto__') continue;
      out[name] = entry.hex;
    }
    return out;
  }

  /**
   * Resolve um token de cor do Tailwind para um valor CSS:
   *   "slate-700"      -> "#334155"
   *   "slate-700/50"   -> "rgba(51, 65, 85, 0.5)"   (sufixo de opacidade /NN, /[.3], /[30%])
   *   "white/10"       -> "rgba(255, 255, 255, 0.1)"
   *   "[#ff0000]"      -> "#ff0000"                 (valor arbitrário: só cores)
   *   "[url(/x.png)]"  -> null                      ([var(--x)], [1.2em] etc. NÃO são cores)
   * Autocontida de propósito: os testes extraem esta função do bundle isoladamente.
   */
  function resolveTailwindColor(name) {
    let base = String(name || '').trim();
    if (!base) return null;

    // Sufixo de opacidade fora dos colchetes
    let alpha = null;
    const suffix = base.match(/^(.*?)\/(\d+(?:\.\d+)?|\[[^\]]*\])$/);
    if (suffix) {
      base = suffix[1];
      const rawAlpha = suffix[2];
      if (rawAlpha.startsWith('[')) {
        const inner = rawAlpha.slice(1, -1).trim();
        const n = parseFloat(inner);
        if (!/^\d*\.?\d+%?$/.test(inner) || Number.isNaN(n)) return null;
        alpha = inner.endsWith('%') ? n / 100 : n;
      } else {
        alpha = parseFloat(rawAlpha) / 100;
      }
      alpha = Math.max(0, Math.min(1, alpha));
    }
    if (!base) return null;

    if (base === 'transparent') return 'transparent';

    let hex = null; // cor sólida em hex (permite montar rgba com o alfa do sufixo)
    let literal = null; // valor literal quando não dá para montar rgba direto
    if (base === 'white') {
      hex = '#ffffff';
    } else if (base === 'black') {
      hex = '#000000';
    } else if (base.startsWith('[') && base.endsWith(']')) {
      const raw = base
        .slice(1, -1)
        .trim()
        .replace(/^color:/i, '')
        .trim()
        .replace(/_/g, ' ');
      if (/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw)) {
        hex = raw;
      } else if (/^(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^()]*\)$/i.test(raw)) {
        literal = raw;
      } else if (
        // `bg-[red]` é válido no Tailwind. A tabela é opcional (typeof) porque os testes extraem esta função
        // do bundle isoladamente; sem ela cai em null como antes. `currentcolor`/`inherit` seguem fora (não são cor resolvível).
        typeof CSS_NAMED_COLOR_HEX !== 'undefined' &&
        /^[a-z]+$/i.test(raw) &&
        Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, raw.toLowerCase())
      ) {
        literal = raw.toLowerCase();
      } else if (raw.toLowerCase() === 'transparent') {
        literal = 'transparent';
      } else {
        return null;
      }
    } else {
      // Cor do tema do projeto (tailwind.config / @theme). `typeof`: os testes extraem esta função do
      // bundle isoladamente, sem o registro; nesse caso só a paleta oficial vale.
      const custom =
        typeof TAILWIND_CUSTOM_COLORS !== 'undefined' && Object.prototype.hasOwnProperty.call(TAILWIND_CUSTOM_COLORS, base)
          ? TAILWIND_CUSTOM_COLORS[base]
          : null;
      if (custom) {
        if (custom.hex) hex = custom.hex;
        else literal = custom.value;
      } else {
        const m = base.match(/^([a-z]+)-(\d{2,3})$/);
        if (!m || !Object.prototype.hasOwnProperty.call(TAILWIND_PALETTE, m[1])) return null;
        hex = TAILWIND_PALETTE[m[1]][m[2]] || null;
        if (!hex) return null;
      }
    }

    if (alpha === null || alpha >= 1) return hex || literal;

    const roundedAlpha = Math.round(alpha * 1000) / 1000;
    if (hex) {
      const digits = hex.slice(1);
      const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
    }
    return `color-mix(in srgb, ${literal} ${Math.round(alpha * 10000) / 100}%, transparent)`;
  }

  // ------------------------------------------------------------------------------------------
  // Parser de cores CSS (com alfa) — rgb/hsl/hex/nomes e espaços modernos (oklab/oklch/lab/lch/
  // color()/color-mix()), usados pelos computed styles do Tailwind v4.
  // ------------------------------------------------------------------------------------------

  const CSS_NAMED_COLOR_HEX = {
    aliceblue: 'f0f8ff', antiquewhite: 'faebd7', aqua: '00ffff', aquamarine: '7fffd4', azure: 'f0ffff',
    beige: 'f5f5dc', bisque: 'ffe4c4', black: '000000', blanchedalmond: 'ffebcd', blue: '0000ff',
    blueviolet: '8a2be2', brown: 'a52a2a', burlywood: 'deb887', cadetblue: '5f9ea0', chartreuse: '7fff00',
    chocolate: 'd2691e', coral: 'ff7f50', cornflowerblue: '6495ed', cornsilk: 'fff8dc', crimson: 'dc143c',
    cyan: '00ffff', darkblue: '00008b', darkcyan: '008b8b', darkgoldenrod: 'b8860b', darkgray: 'a9a9a9',
    darkgreen: '006400', darkgrey: 'a9a9a9', darkkhaki: 'bdb76b', darkmagenta: '8b008b', darkolivegreen: '556b2f',
    darkorange: 'ff8c00', darkorchid: '9932cc', darkred: '8b0000', darksalmon: 'e9967a', darkseagreen: '8fbc8f',
    darkslateblue: '483d8b', darkslategray: '2f4f4f', darkslategrey: '2f4f4f', darkturquoise: '00ced1',
    darkviolet: '9400d3', deeppink: 'ff1493', deepskyblue: '00bfff', dimgray: '696969', dimgrey: '696969',
    dodgerblue: '1e90ff', firebrick: 'b22222', floralwhite: 'fffaf0', forestgreen: '228b22', fuchsia: 'ff00ff',
    gainsboro: 'dcdcdc', ghostwhite: 'f8f8ff', gold: 'ffd700', goldenrod: 'daa520', gray: '808080',
    green: '008000', greenyellow: 'adff2f', grey: '808080', honeydew: 'f0fff0', hotpink: 'ff69b4',
    indianred: 'cd5c5c', indigo: '4b0082', ivory: 'fffff0', khaki: 'f0e68c', lavender: 'e6e6fa',
    lavenderblush: 'fff0f5', lawngreen: '7cfc00', lemonchiffon: 'fffacd', lightblue: 'add8e6',
    lightcoral: 'f08080', lightcyan: 'e0ffff', lightgoldenrodyellow: 'fafad2', lightgray: 'd3d3d3',
    lightgreen: '90ee90', lightgrey: 'd3d3d3', lightpink: 'ffb6c1', lightsalmon: 'ffa07a',
    lightseagreen: '20b2aa', lightskyblue: '87cefa', lightslategray: '778899', lightslategrey: '778899',
    lightsteelblue: 'b0c4de', lightyellow: 'ffffe0', lime: '00ff00', limegreen: '32cd32', linen: 'faf0e6',
    magenta: 'ff00ff', maroon: '800000', mediumaquamarine: '66cdaa', mediumblue: '0000cd',
    mediumorchid: 'ba55d3', mediumpurple: '9370db', mediumseagreen: '3cb371', mediumslateblue: '7b68ee',
    mediumspringgreen: '00fa9a', mediumturquoise: '48d1cc', mediumvioletred: 'c71585', midnightblue: '191970',
    mintcream: 'f5fffa', mistyrose: 'ffe4e1', moccasin: 'ffe4b5', navajowhite: 'ffdead', navy: '000080',
    oldlace: 'fdf5e6', olive: '808000', olivedrab: '6b8e23', orange: 'ffa500', orangered: 'ff4500',
    orchid: 'da70d6', palegoldenrod: 'eee8aa', palegreen: '98fb98', paleturquoise: 'afeeee',
    palevioletred: 'db7093', papayawhip: 'ffefd5', peachpuff: 'ffdab9', peru: 'cd853f', pink: 'ffc0cb',
    plum: 'dda0dd', powderblue: 'b0e0e6', purple: '800080', rebeccapurple: '663399', red: 'ff0000',
    rosybrown: 'bc8f8f', royalblue: '4169e1', saddlebrown: '8b4513', salmon: 'fa8072', sandybrown: 'f4a460',
    seagreen: '2e8b57', seashell: 'fff5ee', sienna: 'a0522d', silver: 'c0c0c0', skyblue: '87ceeb',
    slateblue: '6a5acd', slategray: '708090', slategrey: '708090', snow: 'fffafa', springgreen: '00ff7f',
    steelblue: '4682b4', tan: 'd2b48c', teal: '008080', thistle: 'd8bfd8', tomato: 'ff6347',
    turquoise: '40e0d0', violet: 'ee82ee', wheat: 'f5deb3', white: 'ffffff', whitesmoke: 'f5f5f5',
    yellow: 'ffff00', yellowgreen: '9acd32',
  };



  function cssColorToByte(v) {
    return Math.max(0, Math.min(255, Math.round(v)));
  }

  function cssColorClampUnit(v) {
    return Math.max(0, Math.min(1, v));
  }

  function cssColorHexToRgba(hex) {
    const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (!m) return null;
    const digits = m[1];
    const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
    return [r, g, b, a];
  }

  function cssColorSrgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function cssColorLinearToSrgb(c) {
    const v = Math.max(0, Math.min(1, c));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  }

  function cssColorLinearToByteTuple(r, g, b) {
    return [
      cssColorToByte(cssColorLinearToSrgb(r) * 255),
      cssColorToByte(cssColorLinearToSrgb(g) * 255),
      cssColorToByte(cssColorLinearToSrgb(b) * 255),
    ];
  }

  function cssColorOklabToLinear(L, a, b) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }

  function cssColorLinearToOklab(r, g, b) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  function cssColorLabToLinear(L, a, b) {
    // CIE Lab (D50) -> XYZ D50 -> sRGB linear (matriz Bradford)
    const fy = (L + 16) / 116;
    const fx = fy + a / 500;
    const fz = fy - b / 200;
    const eps = 216 / 24389;
    const kappa = 24389 / 27;
    const inv = (t) => (t * t * t > eps ? t * t * t : (116 * t - 16) / kappa);
    const x = inv(fx) * 0.96422;
    const y = L > kappa * eps ? Math.pow(fy, 3) : L / kappa;
    const z = inv(fz) * 0.82521;
    return [
      3.1338561 * x - 1.6168667 * y - 0.4906146 * z,
      -0.9787684 * x + 1.9161415 * y + 0.033454 * z,
      0.0719453 * x - 0.2289914 * y + 1.4052427 * z,
    ];
  }

  function cssColorHslToRgb(h, s, l) {
    const hn = (((h % 360) + 360) % 360) / 360;
    const hue = (p, q, t) => {
      const tc = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      if (tc < 1 / 6) return p + (q - p) * 6 * tc;
      if (tc < 1 / 2) return q;
      if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [
      cssColorToByte(hue(p, q, hn + 1 / 3) * 255),
      cssColorToByte(hue(p, q, hn) * 255),
      cssColorToByte(hue(p, q, hn - 1 / 3) * 255),
    ];
  }

  /** Número CSS com porcentagem opcional (`pctScale` = valor de 100%). `none` = 0. */
  function cssColorNumber(token, pctScale) {
    if (token === undefined) return null;
    const t = token.trim().toLowerCase();
    if (t === 'none') return 0;
    // Token estrito: número CSS com % opcional. Sufixo lixo ("10px", "10abc", "0.5xyz") invalida.
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/.test(t)) return null;
    const n = parseFloat(t);
    if (Number.isNaN(n)) return null;
    return t.endsWith('%') ? (n / 100) * pctScale : n;
  }

  function cssColorHue(token) {
    if (token === undefined) return null;
    const t = token.trim().toLowerCase();
    if (t === 'none') return 0;
    // Número CSS + unidade de ângulo opcional (deg/grad/rad/turn); qualquer outro sufixo invalida.
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:deg|grad|rad|turn)?$/.test(t)) return null;
    const n = parseFloat(t);
    if (Number.isNaN(n)) return null;
    if (t.endsWith('turn')) return n * 360;
    if (t.endsWith('grad')) return n * 0.9;
    if (t.endsWith('rad')) return (n * 180) / Math.PI;
    return n;
  }

  function cssColorAlpha(token) {
    if (token === undefined) return 1;
    const n = cssColorNumber(token, 1);
    return n === null ? null : cssColorClampUnit(n);
  }

  /** Divide os argumentos de uma função de cor: `a b c / d`, `a, b, c, d` ou `a b c`. */
  function cssColorSplitArgs(body) {
    const slash = body.lastIndexOf('/');
    if (slash >= 0) {
      // Alfa vazio após "/" fica como '' (inválido em cssColorAlpha), não vira "sem alfa".
      return {
        parts: body.slice(0, slash).split(/[\s,]+/).filter(Boolean),
        alpha: body.slice(slash + 1).trim(),
      };
    }
    const parts = body.split(/[\s,]+/).filter(Boolean);
    // 4º token sem "/" só é alfa na sintaxe legada (separada por vírgulas): `rgb(1 2 3 4)` é inválido.
    if (parts.length === 4 && body.includes(',')) return { parts: parts.slice(0, 3), alpha: parts[3] };
    return { parts, alpha: undefined };
  }

  /** Quebra por vírgulas no nível superior (ignora vírgulas dentro de parênteses). */
  function cssColorSplitTopLevel(body) {
    const out = [];
    let depth = 0;
    let current = '';
    for (const ch of body) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) out.push(current.trim());
    return out;
  }

  function cssColorMix(body) {
    const args = cssColorSplitTopLevel(body);
    if (args.length !== 3) return null;
    const spaceMatch = args[0].toLowerCase().match(/^in\s+([a-z0-9-]+)/);
    if (!spaceMatch) return null;
    const space = spaceMatch[1];
    if (space !== 'srgb' && space !== 'srgb-linear' && space !== 'oklab') return null;

    const parsed = [];
    for (const arg of [args[1], args[2]]) {
      let colorText = arg.trim();
      let pct = null;
      const tail = colorText.match(/\s+(\d+(?:\.\d+)?)%$/);
      const head = colorText.match(/^(\d+(?:\.\d+)?)%\s+/);
      if (tail) {
        pct = parseFloat(tail[1]);
        colorText = colorText.slice(0, tail.index).trim();
      } else if (head) {
        pct = parseFloat(head[1]);
        colorText = colorText.slice(head[0].length).trim();
      }
      const color = parseCssColorToRgba(colorText);
      if (!color) return null;
      parsed.push({ color, pct });
    }

    let p1 = parsed[0].pct;
    let p2 = parsed[1].pct;
    if (p1 === null && p2 === null) {
      p1 = 50;
      p2 = 50;
    } else if (p1 === null) {
      p1 = 100 - (p2);
    } else if (p2 === null) {
      p2 = 100 - p1;
    }
    const sum = p1 + (p2);
    if (sum <= 0) return null;
    const w1 = p1 / sum;
    const w2 = (p2) / sum;
    const alphaScale = Math.min(1, sum / 100);

    const toSpace = (c) => {
      const lin = [
        cssColorSrgbToLinear(c[0] / 255),
        cssColorSrgbToLinear(c[1] / 255),
        cssColorSrgbToLinear(c[2] / 255),
      ];
      if (space === 'srgb') return [c[0] / 255, c[1] / 255, c[2] / 255];
      if (space === 'srgb-linear') return lin;
      return cssColorLinearToOklab(lin[0], lin[1], lin[2]);
    };
    const c1 = toSpace(parsed[0].color);
    const c2 = toSpace(parsed[1].color);
    const a1 = parsed[0].color[3] * w1;
    const a2 = parsed[1].color[3] * w2;
    const alpha = a1 + a2;
    if (alpha <= 0) return [0, 0, 0, 0];
    const mix = [0, 1, 2].map((i) => (c1[i] * a1 + c2[i] * a2) / alpha);

    let rgb;
    if (space === 'srgb') {
      rgb = [cssColorToByte(mix[0] * 255), cssColorToByte(mix[1] * 255), cssColorToByte(mix[2] * 255)];
    } else if (space === 'srgb-linear') {
      rgb = cssColorLinearToByteTuple(mix[0], mix[1], mix[2]);
    } else {
      const lin = cssColorOklabToLinear(mix[0], mix[1], mix[2]);
      rgb = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
    }
    return [rgb[0], rgb[1], rgb[2], cssColorClampUnit(alpha * alphaScale)];
  }

  /**
   * Lê uma cor CSS e devolve `[r, g, b, a]` (r/g/b 0-255 inteiros, a 0-1), ou null se não for uma
   * cor suportada. Suporta: nomes CSS, #hex 3/4/6/8, rgb()/rgba(), hsl()/hsla(), oklab(), oklch(),
   * lab(), lch(), color(srgb|srgb-linear|display-p3) e color-mix(in srgb|srgb-linear|oklab, ...).
   */
  function parseCssColorToRgba(cssColor) {
    if (!cssColor) return null;
    const s = String(cssColor).trim().toLowerCase();
    if (!s) return null;
    if (s === 'transparent') return [0, 0, 0, 0];
    if (s.startsWith('#')) return cssColorHexToRgba(s);
    if (Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, s)) {
      return cssColorHexToRgba(`#${CSS_NAMED_COLOR_HEX[s]}`);
    }

    const fn = s.match(/^([a-z-]+)\(([\s\S]*)\)$/);
    if (!fn) return null;
    const name = fn[1];
    const body = fn[2].trim();
    if (name === 'color-mix') return cssColorMix(body);
    if (body.includes('(')) return null;

    // color(<espaço> c1 c2 c3 [/ a]) tem 4 tokens antes do alfa: não pode usar a forma legada com vírgulas
    const { parts, alpha: alphaToken } =
      name === 'color'
        ? {
            parts: (body.split('/')[0] || '').split(/\s+/).filter(Boolean),
            alpha: body.includes('/') ? body.slice(body.lastIndexOf('/') + 1).trim() : undefined,
          }
        : cssColorSplitArgs(body);
    const a = cssColorAlpha(alphaToken);
    if (a === null) return null;

    if (name === 'rgb' || name === 'rgba') {
      if (parts.length !== 3) return null;
      const ch = parts.map((p) => cssColorNumber(p, 255));
      if (ch.some((v) => v === null)) return null;
      return [cssColorToByte(ch[0]), cssColorToByte(ch[1]), cssColorToByte(ch[2]), a];
    }

    if (name === 'hsl' || name === 'hsla') {
      if (parts.length !== 3) return null;
      const h = cssColorHue(parts[0]);
      const sat = cssColorNumber(parts[1], 100);
      const light = cssColorNumber(parts[2], 100);
      if (h === null || sat === null || light === null) return null;
      const [r, g, b] = cssColorHslToRgb(h, cssColorClampUnit(sat / 100), cssColorClampUnit(light / 100));
      return [r, g, b, a];
    }

    if (name === 'oklab' || name === 'oklch') {
      if (parts.length !== 3) return null;
      const L = cssColorNumber(parts[0], 1);
      if (L === null) return null;
      let A;
      let B;
      if (name === 'oklab') {
        A = cssColorNumber(parts[1], 0.4);
        B = cssColorNumber(parts[2], 0.4);
      } else {
        const C = cssColorNumber(parts[1], 0.4);
        const H = cssColorHue(parts[2]);
        if (C === null || H === null) return null;
        A = C * Math.cos((H * Math.PI) / 180);
        B = C * Math.sin((H * Math.PI) / 180);
      }
      if (A === null || B === null) return null;
      const lin = cssColorOklabToLinear(L, A, B);
      const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
      return [r, g, b, a];
    }

    if (name === 'lab' || name === 'lch') {
      if (parts.length !== 3) return null;
      const L = cssColorNumber(parts[0], 100);
      if (L === null) return null;
      let A;
      let B;
      if (name === 'lab') {
        A = cssColorNumber(parts[1], 125);
        B = cssColorNumber(parts[2], 125);
      } else {
        const C = cssColorNumber(parts[1], 150);
        const H = cssColorHue(parts[2]);
        if (C === null || H === null) return null;
        A = C * Math.cos((H * Math.PI) / 180);
        B = C * Math.sin((H * Math.PI) / 180);
      }
      if (A === null || B === null) return null;
      const lin = cssColorLabToLinear(L, A, B);
      const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
      return [r, g, b, a];
    }

    if (name === 'color') {
      const space = parts[0];
      if (parts.length !== 4) return null;
      const c = [1, 2, 3].map((i) => cssColorNumber(parts[i], 1));
      if (c.some((v) => v === null)) return null;
      const [c0, c1, c2] = c;
      if (space === 'srgb') {
        return [
          cssColorToByte(c0 * 255),
          cssColorToByte(c1 * 255),
          cssColorToByte(c2 * 255),
          a,
        ];
      }
      if (space === 'srgb-linear') {
        const [r, g, b] = cssColorLinearToByteTuple(c0, c1, c2);
        return [r, g, b, a];
      }
      if (space === 'display-p3') {
        const lr = cssColorSrgbToLinear(c0);
        const lg = cssColorSrgbToLinear(c1);
        const lb = cssColorSrgbToLinear(c2);
        const [r, g, b] = cssColorLinearToByteTuple(
          1.2249401 * lr - 0.2249404 * lg,
          -0.0420569 * lr + 1.0420571 * lg,
          -0.0196376 * lr - 0.0786361 * lg + 1.0982735 * lb
        );
        return [r, g, b, a];
      }
      return null;
    }

    return null;
  }

  /**
   * Contrato legado: `[r, g, b]` ou null. Com `ignoreTransparent`, cores quase transparentes
   * (alfa < 0.1) viram null e as demais voltam SEM compor; sem a flag, cores translúcidas são
   * compostas sobre o branco do canvas do navegador.
   */
  function parseCssColorToRgb(cssColor, ignoreTransparent = false) {
    const c = parseCssColorToRgba(cssColor);
    if (!c) return null;
    const [r, g, b, a] = c;
    if (ignoreTransparent) {
      return a < 0.1 ? null : [r, g, b];
    }
    if (a >= 1) return [r, g, b];
    return [
      Math.round(r * a + 255 * (1 - a)),
      Math.round(g * a + 255 * (1 - a)),
      Math.round(b * a + 255 * (1 - a)),
    ];
  }

  /**
   * Alpha blending "source-over" de camadas de cor, da MAIS PRÓXIMA (topo) para a mais distante,
   * sobre o branco do canvas do navegador. Lista vazia => null (nenhuma cor visível).
   */
  function compositeLayers(layers) {
    if (!layers || layers.length === 0) return null;
    let out = [255, 255, 255];
    for (let i = layers.length - 1; i >= 0; i--) {
      const [r, g, b, alpha] = layers[i];
      // Alfa NaN/ausente => camada ignorada (a=0); senão NaN contaminaria todos os canais.
      const numeric = Number(alpha);
      const a = Number.isNaN(numeric) ? 0 : Math.max(0, Math.min(1, numeric));
      out = [
        Math.round(r * a + out[0] * (1 - a)),
        Math.round(g * a + out[1] * (1 - a)),
        Math.round(b * a + out[2] * (1 - a)),
      ];
    }
    return out;
  }



  /**
   * Monta as regras CSS (folha `#ajeito-preview-sheet`) que simulam :hover/:focus/:active/:disabled
   * do elemento `id`.
   * - Fora da edição (`isEditing` falso): TODAS as regras, para os estados reais continuarem
   *   funcionando na página.
   * - Em edição (elemento tem data-ajeito-state-target / data-ajeito-editing-base): só as regras do
   *   estado da aba ativa. As demais, com `!important`, venceriam o inline do preview e mostrariam
   *   o valor de outro estado.
   * `toValue` converte tokens internos em CSS válido (ex.: transitionProperty "colors").
   */
  function buildPreviewCss(
    record,
    id,
    activeTarget,
    isEditing,
    toValue = (_prop, diff) => (diff && diff.after) || ''
  ) {
    const diffs = record && record.cascadeDiffs ? record.cascadeDiffs : {};
    // Valor seguro para uma declaração: ';', '{' e '}' só valem DENTRO de aspas/parênteses (ex.: url(data:...;base64,...));
    // aspas/parênteses desbalanceados são rejeitados. Evita `red; } body { display: none` escapar da regra.
    const safeValue = (value) => {
      let depth = 0;
      let quote = '';
      for (let i = 0; i < value.length; i++) {
        const ch = value[i];
        if (ch === '\\') {
          i++;
          continue;
        }
        if (quote) {
          if (ch === quote) quote = '';
          continue;
        }
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '(') depth++;
        else if (ch === ')') {
          depth--;
          if (depth < 0) return false;
        } else if (ch === '{' || ch === '}') return false;
        else if (ch === ';' && depth === 0) return false;
      }
      return depth === 0 && !quote;
    };
    /** Declarações válidas do ramo (valor vazio/inseguro é pulado) + as props realmente emitidas. */
    const declarations = (branch) => {
      const emitted = {};
      const out = [];
      for (const [p, d] of Object.entries(branch)) {
        const prop = p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
        if (!/^-{0,2}[a-z][a-z0-9-]*$/.test(prop)) continue;
        const value = String(toValue(p, d) ?? '').trim();
        if (!value || !safeValue(value)) continue;
        emitted[p] = true;
        out.push(`${prop}: ${value} !important;`);
      }
      return { css: out.join(' '), emitted };
    };
    // A cor de fundo de um estado precisa cobrir o gradiente/imagem da classe base (vale para todos os estados)
    const withBgImageReset = (branch) => {
      const { css, emitted } = declarations(branch);
      if (!css) return null;
      const reset = emitted.backgroundColor && !emitted.backgroundImage ? ' background-image: none !important;' : '';
      return `${css}${reset}`;
    };
    const wanted = (state) => !isEditing || activeTarget === state;
    const present = (state) => {
      const branch = diffs[state];
      return branch && Object.keys(branch).length > 0 ? branch : null;
    };
    const rules = [];

    const hover = present('hover');
    const hoverBody = hover && wanted('hover') ? withBgImageReset(hover) : null;
    if (hoverBody) {
      rules.push(`[data-ajeito-id="${id}"]:not([data-ajeito-editing-base="true"]):hover { ${hoverBody} }`);
    }

    const focus = present('focus');
    const focusBody = focus && wanted('focus') ? withBgImageReset(focus) : null;
    if (focusBody) {
      rules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusBody} }`);
    }

    const active = present('active');
    const activeBody = active && wanted('active') ? withBgImageReset(active) : null;
    if (activeBody) {
      rules.push(`[data-ajeito-id="${id}"]:active { ${activeBody} }`);
    }

    const disabled = present('disabled');
    const disabledBody = disabled && wanted('disabled') ? withBgImageReset(disabled) : null;
    if (disabledBody) {
      rules.push(
        `[data-ajeito-id="${id}"]:disabled, [data-ajeito-id="${id}"][disabled], [data-ajeito-id="${id}"][aria-disabled="true"], [data-ajeito-id="${id}"][data-disabled] { ${disabledBody} }`
      );
    }

    return rules.join('\n');
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/contrast.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (camada estática 1/2): contraste WCAG 2.1, amostragem de fundo
   * (sólido/gradiente/imagem), auto-correção de cor e utilitários de conversão de cor.
   * Só métodos estáticos; é a base da cadeia de herança que forma `SessionStore`.
   */



  class SessionStoreContrast {
    /**
     * Calcula a taxa de contraste WCAG 2.1 entre a cor do texto (`color`)
     * e a cor de fundo efetiva (`backgroundColor`) do elemento ou de seus ancestrais.
     * Suporta amostragem de gradientes (linear/radial) e imagens, identificando o pior caso
     * de contraste (WCAG SC 1.4.3) e oferecendo sugestão matemática de auto-correção para 4.5:1.
     */
    static computeElementContrast(el, customFgHex, customBgHex) {
      // Elementos com `transition-all`/`transition-colors`: logo após trocar a cor, o computed style
      // devolve o valor NO MEIO da animação (ex.: #e9d5ff em vez de #2e1065) e o payload ia com um
      // FAIL falso. Desliga a transição só durante a leitura e restaura o style inline intacto.
      const style = el?.style;
      if (!style || typeof style.setProperty !== 'function' || typeof style.cssText !== 'string') {
        return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
      }
      const savedCssText = style.cssText;
      try {
        style.setProperty('transition', 'none', 'important');
        return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
      } finally {
        style.cssText = savedCssText;
      }
    }

    static computeElementContrastNow(el, customFgHex, customBgHex) {
      const computed = window.getComputedStyle(el);
      const fgRgb =
        (customFgHex ? SessionStoreContrast.parseCssColorToRgb(customFgHex) : null) ||
        SessionStoreContrast.parseCssColorToRgb(computed.color) || [15, 23, 42];
      const fgHex = SessionStoreContrast.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);

      const sampling = SessionStoreContrast.resolveBackgroundSampling(el, customBgHex);
      const lumFg = SessionStoreContrast.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);

      let minRatio = Infinity;
      let maxRatio = -Infinity;
      let worstBgHex = sampling.primaryHex;

      for (const bgHex of sampling.sampledBackgrounds) {
        const bgRgb = SessionStoreContrast.parseCssColorToRgb(bgHex) || [255, 255, 255];
        const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
        const brightest = Math.max(lumFg, lumBg);
        const darkest = Math.min(lumFg, lumBg);
        const ratio = (brightest + 0.05) / (darkest + 0.05);
        if (ratio < minRatio) {
          minRatio = ratio;
          worstBgHex = bgHex;
        }
        if (ratio > maxRatio) {
          maxRatio = ratio;
        }
      }

      if (minRatio === Infinity) {
        minRatio = 1.0;
        maxRatio = 1.0;
      }

      const fontSizePx = parseFloat(computed.fontSize || '16');
      const fontWeight = parseInt(computed.fontWeight || '400', 10);
      const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);

      let wcagLevel = 'FAIL';
      if (minRatio >= 7.0) {
        wcagLevel = 'AAA';
      } else if (minRatio >= 4.5) {
        wcagLevel = 'AA';
      } else if (minRatio >= 3.0 && isLargeText) {
        wcagLevel = 'AA-Large';
      }

      const autoFixResult = SessionStoreContrast.calculateAutoFixColor(
        fgHex,
        sampling.sampledBackgrounds,
        4.5,
        isLargeText
      );
      const reportedMin = Math.floor(minRatio * 100) / 100;

      return {
        foregroundHex: fgHex,
        backgroundHex: worstBgHex,
        contrastRatio: reportedMin,
        wcagLevel,
        isLargeText,
        backgroundType: sampling.backgroundType,
        sampledBackgrounds: sampling.sampledBackgrounds,
        minContrastRatio: reportedMin,
        maxContrastRatio: Math.floor(maxRatio * 100) / 100,
        worstBackgroundHex: worstBgHex,
        autoFixHex: autoFixResult.autoFixHex,
        canAutoFix: minRatio < 4.5 && autoFixResult.achievedRatio >= 4.5,
      };
    }

    /**
     * Resolve a amostragem de fundo do elemento analisando hierarquia DOM,
     * CSS gradients (linear, radial, conic), URLs de imagem de fundo e tags <img> sobrepostas.
     * A subida pelos ancestrais para no primeiro background-color opaco: o que fica acima dele
     * (gradiente, imagem ou <img> de um ancestral mais externo) está coberto e não conta.
     */
    static resolveBackgroundSampling(el, customBgHex) {
      if (customBgHex) {
        const hex = customBgHex.startsWith('#') ? customBgHex : `#${customBgHex}`;
        return {
          backgroundType: 'solid',
          primaryHex: hex,
          sampledBackgrounds: [hex],
          worstBackgroundHex: hex,
        };
      }

      let curr = el;
      let foundGradientStr = null;
      let foundImageUrl = null;
      let foundImageEl = null;
      let foundSolidRgb = null;
      let foundGradientEl = null;

      while (curr) {
        if (typeof window !== 'undefined' && window.getComputedStyle) {
          const comp = window.getComputedStyle(curr);
          const bgImg = comp.backgroundImage || '';
          if (bgImg && bgImg !== 'none') {
            if (/gradient/i.test(bgImg)) {
              if (!foundGradientStr) {
                foundGradientStr = bgImg;
                foundGradientEl = curr;
              }
            } else if (/url\(/i.test(bgImg)) {
              if (!foundImageUrl) foundImageUrl = bgImg;
            }
          }

          // Detecta <img> ou <picture> próximo atuando como camada de fundo
          if (!foundImageEl && curr.querySelector) {
            const img = curr.querySelector('img, picture');
            if (img && img instanceof HTMLElement && img !== el && !img.contains(el)) {
              try {
                const imgRect = img.getBoundingClientRect();
                const elRect = el.getBoundingClientRect();
                if (
                  imgRect.width > 20 &&
                  imgRect.height > 20 &&
                  elRect.left >= imgRect.left - 10 &&
                  elRect.right <= imgRect.right + 10 &&
                  elRect.top >= imgRect.top - 10 &&
                  elRect.bottom <= imgRect.bottom + 10
                ) {
                  foundImageEl = img;
                }
              } catch {
                // noop
              }
            }
          }

          if (!foundSolidRgb) {
            const parsed = SessionStoreContrast.parseCssColorToRgb(comp.backgroundColor, true);
            if (parsed) foundSolidRgb = parsed;
          }

          if (foundGradientStr || foundImageUrl || foundImageEl) {
            break;
          }

          // Barreira opaca: um background-color sólido (alfa 1) cobre tudo o que está atrás dele.
          // Gradiente/url()/<img> de ancestrais ACIMA (ex.: seção com gradiente em volta de um card
          // branco) não aparecem sob o texto; o fallback sólido compõe até esta camada. O gradiente
          // ou a imagem do PRÓPRIO elemento opaco já foram tratados acima (estão por cima da cor).
          const ownRgba = parseCssColorToRgba(comp.backgroundColor || '');
          if (ownRgba && ownRgba[3] >= 1) {
            break;
          }
        }
        curr = curr.parentElement;
      }

      // 1. Caso Fundo com Gradiente
      if (foundGradientStr) {
        // Fundo sob o gradiente = background-color do próprio elemento + ancestrais (alpha blending)
        const backdrop = foundGradientEl
          ? SessionStoreContrast.compositeSolidBackground(foundGradientEl) || [255, 255, 255]
          : null;
        const extractedRgb = SessionStoreContrast.extractColorsFromCssString(foundGradientStr, backdrop);
        if (extractedRgb.length > 0) {
          const hexList = Array.from(
            new Set(extractedRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2])))
          );
          return {
            backgroundType: 'gradient',
            primaryHex: hexList[0],
            sampledBackgrounds: hexList,
            worstBackgroundHex: hexList[0],
            gradientCss: foundGradientStr,
          };
        }
      }

      // 2. Caso Fundo com Imagem
      if (foundImageUrl || foundImageEl) {
        const sampledRgb = SessionStoreContrast.sampleImageBackground(foundImageEl || el);
        const hexList = sampledRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2]));
        if (hexList.length === 0) {
          const fallbackHex = foundSolidRgb
            ? SessionStoreContrast.rgbToHex(foundSolidRgb[0], foundSolidRgb[1], foundSolidRgb[2])
            : '#1e293b';
          hexList.push(fallbackHex);
        }
        return {
          backgroundType: 'image',
          primaryHex: hexList[0],
          sampledBackgrounds: Array.from(new Set(hexList)),
          worstBackgroundHex: hexList[0],
        };
      }

      // 3. Caso Fundo Sólido Padrão (com composição alfa de camadas translúcidas, ex.: bg-slate-800/60)
      const composited = SessionStoreContrast.compositeSolidBackground(el);
      const solidRgb = composited || foundSolidRgb;
      const solidHex = solidRgb
        ? SessionStoreContrast.rgbToHex(solidRgb[0], solidRgb[1], solidRgb[2])
        : '#ffffff';

      return {
        backgroundType: 'solid',
        primaryHex: solidHex,
        sampledBackgrounds: [solidHex],
        worstBackgroundHex: solidHex,
      };
    }

    /**
     * Compõe (alpha blending "source-over") os background-color translúcidos do elemento
     * e de seus ancestrais até encontrar uma camada opaca (ou o branco do canvas do navegador).
     * Retorna null se nenhuma camada tiver cor visível.
     */
    static compositeSolidBackground(el, ownColor) {
      if (typeof window === 'undefined' || !window.getComputedStyle) return null;
      const layers = [];
      let curr = el;
      // `ownColor`: valor de background-color da ABA ativa do HUD (ex.: pré-carregado
      // rgba(51, 65, 85, 0.5)); sem ele, usa o computed real do elemento.
      let useOwnColor = Boolean(ownColor);
      while (curr) {
        const bg = useOwnColor ? String(ownColor) : window.getComputedStyle(curr).backgroundColor || '';
        useOwnColor = false;
        const c = parseCssColorToRgba(bg);
        if (c && c[3] > 0) {
          layers.push([c[0], c[1], c[2], Math.min(1, c[3])]);
          if (c[3] >= 1) break;
        }
        curr = curr.parentElement;
      }
      return compositeLayers(layers);
    }

    /**
     * Amostra pixels de um elemento <img> ou imagem de fundo via Canvas 2D offscreen.
     */
    static sampleImageBackground(imgOrEl, textRect) {
      if (typeof document === 'undefined') return [];
      try {
        const img =
          imgOrEl instanceof HTMLImageElement
            ? imgOrEl
            : (imgOrEl.querySelector('img'));

        if (img && img.complete && img.naturalWidth > 0) {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0, 64, 64);
            const coords = [
              [8, 8],
              [56, 8],
              [32, 32],
              [8, 56],
              [56, 56],
            ];
            const samples = [];
            for (const [x, y] of coords) {
              const px = ctx.getImageData(x, y, 1, 1).data;
              if (px[3] > 20) {
                samples.push([px[0], px[1], px[2]]);
              }
            }
            if (samples.length > 0) return samples;
          }
        }
      } catch {
        // Ignora silenciosamente em caso de restrição de segurança CORS
      }
      return [];
    }

    /**
     * Extrai e interpola pontos de cor a partir de definições de gradiente CSS
     * (linear-gradient, radial-gradient, conic-gradient) para amostragem fiel.
     */
    static extractColorsFromCssString(cssStr, backdrop) {
      if (!cssStr) return [];
      const colors = [];

      // 1. Cores RGBA / RGB
      const rgbRegex = /rgba?\(\s*\d+\s*[,\s]+\s*\d+\s*[,\s]+\s*\d+(?:\s*[,/\s]+\s*[\d.]+%?\s*)?\)/gi;
      let rgbMatch;
      while ((rgbMatch = rgbRegex.exec(cssStr)) !== null) {
        // Paradas translúcidas (ex.: from-slate-800/80) são compostas sobre o fundo REAL por baixo
        // do gradiente (backdrop), não sobre branco — antes, card escuro virava #a5a9b1 e FAIL falso.
        if (backdrop) {
          const m = rgbMatch[0].match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/i);
          if (m && m[4] !== undefined) {
            const alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
            if (Number.isFinite(alpha) && alpha < 1) {
              const a = Math.max(0, alpha);
              colors.push([
                Math.round(parseInt(m[1], 10) * a + backdrop[0] * (1 - a)),
                Math.round(parseInt(m[2], 10) * a + backdrop[1] * (1 - a)),
                Math.round(parseInt(m[3], 10) * a + backdrop[2] * (1 - a)),
              ]);
              continue;
            }
          }
        }
        const parsed = SessionStoreContrast.parseCssColorToRgb(rgbMatch[0]);
        if (parsed) colors.push(parsed);
      }

      // 2. Cores Hex (#fff, #ffffff, #ffffffff)
      const hexRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
      let hexM;
      while ((hexM = hexRegex.exec(cssStr)) !== null) {
        const parsed = SessionStoreContrast.parseCssColorToRgb(hexM[0]);
        if (parsed) colors.push(parsed);
      }

      // 3. Cores HSL
      const hslRegex = /hsla?\(\s*[\d.]+\s*(?:deg)?[,\s]+[\d.]+%[,\s]+[\d.]+(?:%|\s*[,/\s]+[\d.]+%?)?\)/gi;
      let hslM;
      while ((hslM = hslRegex.exec(cssStr)) !== null) {
        const parsed = SessionStoreContrast.parseCssColorToRgb(hslM[0]);
        if (parsed) colors.push(parsed);
      }

      // Se houver 2 ou mais paradas, interpola pontos intermediários (50%) para amostragem contínua
      if (colors.length >= 2) {
        const interpolated = [];
        for (let i = 0; i < colors.length - 1; i++) {
          const c1 = colors[i];
          const c2 = colors[i + 1];
          interpolated.push(c1);
          interpolated.push([
            Math.round((c1[0] + c2[0]) / 2),
            Math.round((c1[1] + c2[1]) / 2),
            Math.round((c1[2] + c2[2]) / 2),
          ]);
        }
        interpolated.push(colors[colors.length - 1]);
        return interpolated;
      }

      return colors;
    }

    /**
     * Calcula matematicamente o ajuste mínimo de tom/luminosidade na cor do texto
     * para atingir o contraste alvo WCAG (4.5:1 AA por padrão), preservando o matiz
     * (Hue) e saturação da identidade visual do design original.
     */
    static calculateAutoFixColor(fgHex, backgroundHexes, targetRatio = 4.5, isLargeText = false) {
      const bgList = Array.isArray(backgroundHexes) ? backgroundHexes : [backgroundHexes];
      const safeBgList = bgList.length > 0 ? bgList : ['#ffffff'];

      const bgRgbList = safeBgList.map((bg) => {
        return SessionStoreContrast.parseCssColorToRgb(bg) || [255, 255, 255];
      });

      const fgRgb = SessionStoreContrast.parseCssColorToRgb(fgHex) || [15, 23, 42];
      const [h, s, origL] = SessionStoreContrast.rgbToHsl(fgRgb[0], fgRgb[1], fgRgb[2]);

      const evalContrastAgainstAll = (testRgb) => {
        const lumFg = SessionStoreContrast.relativeLuminance(testRgb[0], testRgb[1], testRgb[2]);
        let minRatio = Infinity;
        let worstHex = safeBgList[0];
        for (let i = 0; i < bgRgbList.length; i++) {
          const bgRgb = bgRgbList[i];
          const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
          const brightest = Math.max(lumFg, lumBg);
          const darkest = Math.min(lumFg, lumBg);
          const ratio = (brightest + 0.05) / (darkest + 0.05);
          if (ratio < minRatio) {
            minRatio = ratio;
            worstHex = safeBgList[i];
          }
        }
        return { minRatio, worstHex };
      };

      // Se a cor atual já atinge o contraste exigido, preserva
      const currentEval = evalContrastAgainstAll(fgRgb);
      if (currentEval.minRatio >= targetRatio) {
        return {
          autoFixHex: fgHex,
          targetRatio,
          achievedRatio: currentEval.minRatio,
          worstBackgroundHex: currentEval.worstHex,
        };
      }

      // Calcula luminância média do fundo para priorizar escurecer vs clarear
      const avgBgLum =
        bgRgbList.reduce((acc, c) => acc + SessionStoreContrast.relativeLuminance(c[0], c[1], c[2]), 0) /
        bgRgbList.length;

      // 1. Busca por Escurecimento (diminuir Lightness mantendo Tom/Saturação)
      let bestDarkenL = null;
      let bestDarkenRatio = 0;
      for (let l = origL; l >= 0; l--) {
        const rgb = SessionStoreContrast.hslToRgb(h, s, l);
        const { minRatio } = evalContrastAgainstAll(rgb);
        if (minRatio >= targetRatio) {
          bestDarkenL = l;
          bestDarkenRatio = minRatio;
          break; // Maior L que atinge targetRatio (menor alteração visual)
        }
      }

      // 2. Busca por Clareamento (aumentar Lightness mantendo Tom/Saturação)
      let bestLightenL = null;
      let bestLightenRatio = 0;
      for (let l = origL; l <= 100; l++) {
        const rgb = SessionStoreContrast.hslToRgb(h, s, l);
        const { minRatio } = evalContrastAgainstAll(rgb);
        if (minRatio >= targetRatio) {
          bestLightenL = l;
          bestLightenRatio = minRatio;
          break; // Menor L que atinge targetRatio (menor alteração visual)
        }
      }

      let chosenRgb = null;
      if (avgBgLum >= 0.179) {
        // Fundo predominantemente claro: prioriza escurecer
        if (bestDarkenL !== null) {
          chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
        } else if (bestLightenL !== null) {
          chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
        }
      } else {
        // Fundo predominantemente escuro: prioriza clarear
        if (bestLightenL !== null) {
          chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
        } else if (bestDarkenL !== null) {
          chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
        }
      }

      // Se mantendo a saturação ainda não alcança (ex: amarelo muito vivo ou fundo misto), desatura para preto ou branco
      if (!chosenRgb) {
        const blackEval = evalContrastAgainstAll([0, 0, 0]);
        const whiteEval = evalContrastAgainstAll([255, 255, 255]);
        chosenRgb = blackEval.minRatio >= whiteEval.minRatio ? [0, 0, 0] : [255, 255, 255];
      }

      const finalEval = evalContrastAgainstAll(chosenRgb);
      const autoFixHex = SessionStoreContrast.rgbToHex(chosenRgb[0], chosenRgb[1], chosenRgb[2]);

      return {
        autoFixHex,
        targetRatio,
        achievedRatio: finalEval.minRatio,
        worstBackgroundHex: finalEval.worstHex,
      };
    }

    static rgbToHsl(r, g, b) {
      const rn = r / 255;
      const gn = g / 255;
      const bn = b / 255;
      const max = Math.max(rn, gn, bn);
      const min = Math.min(rn, gn, bn);
      let h = 0;
      let s = 0;
      const l = (max + min) / 2;

      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case rn:
            h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            break;
          case gn:
            h = ((bn - rn) / d + 2) * 60;
            break;
          case bn:
            h = ((rn - gn) / d + 4) * 60;
            break;
        }
      }
      return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
    }

    static hslToRgb(h, s, l) {
      const hn = (((h % 360) + 360) % 360) / 360;
      const sn = Math.max(0, Math.min(100, s)) / 100;
      const ln = Math.max(0, Math.min(100, l)) / 100;

      if (sn === 0) {
        const val = Math.round(ln * 255);
        return [val, val, val];
      }

      const hue2rgb = (p, q, t) => {
        let tc = t;
        if (tc < 0) tc += 1;
        if (tc > 1) tc -= 1;
        if (tc < 1 / 6) return p + (q - p) * 6 * tc;
        if (tc < 1 / 2) return q;
        if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
        return p;
      };

      const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
      const p = 2 * ln - q;
      const r = Math.round(hue2rgb(p, q, hn + 1 / 3) * 255);
      const g = Math.round(hue2rgb(p, q, hn) * 255);
      const b = Math.round(hue2rgb(p, q, hn - 1 / 3) * 255);

      return [r, g, b];
    }

    static resolveEffectiveBackgroundRgb(el) {
      let curr = el;
      while (curr) {
        const bg = window.getComputedStyle(curr).backgroundColor;
        const parsed = SessionStoreContrast.parseCssColorToRgb(bg, true);
        if (parsed) return parsed;
        curr = curr.parentElement;
      }
      return [255, 255, 255];
    }

    static parseCssColorToRgb(cssColor, ignoreTransparent = false) {
      return parseCssColorToRgb(cssColor, ignoreTransparent);
    }

    /**
     * Cor CSS com alfa (`[r, g, b, a]`): rgb/hsl/hex/nomes e oklab/oklch/lab/lch/color()/color-mix().
     */
    static parseCssColorToRgba(cssColor) {
      return parseCssColorToRgba(cssColor);
    }

    static rgbToHex(r, g, b) {
      const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    static relativeLuminance(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/tailwind-statics.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (camada estática 2/2): paleta/tokens do Tailwind, conversão classe -> CSS,
   * pré-carga das classes existentes e inferência do `tailwindIntent`. Só métodos estáticos.
   */




  /**
   * Pilhas padrão de `font-sans` / `font-serif` / `font-mono` (iguais no Tailwind v3 e v4). A
   * comparação ignora aspas, caixa e espaços; `sans` aceita também a pilha sem as fontes de emoji.
   */
  const TAILWIND_FONT_STACKS = {
    sans: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
    serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  };

  function tailwindNormalizeFontStack(value) {
    return String(value || '')
      .replace(/["']/g, '')
      .replace(/\s*,\s*/g, ',')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /** 'sans' | 'serif' | 'mono' quando `value` é exatamente a pilha padrão do Tailwind; senão null. */
  function tailwindFontStackKey(value) {
    const v = tailwindNormalizeFontStack(value);
    if (!v) return null;
    if (v === 'ui-sans-serif,system-ui,sans-serif') return 'sans';
    for (const key of Object.keys(TAILWIND_FONT_STACKS)) {
      if (tailwindNormalizeFontStack(TAILWIND_FONT_STACKS[key]) === v) return key;
    }
    return null;
  }

  /** `Open Sans, serif` -> `Open_Sans,serif` (espaço vira `_`, `_` literal vira `\_`, vírgulas sem espaço). */
  function tailwindFontArbitrary(value) {
    return String(value || '')
      .trim()
      .replace(/\s*,\s*/g, ',')
      .replace(/_/g, '\\_')
      .replace(/\s+/g, '_');
  }

  /** Inverso de `tailwindFontArbitrary` (conteúdo de `font-[...]`): `_` vira espaço, `\_` vira `_`. */
  function tailwindDecodeArbitrary(inner) {
    return String(inner || '')
      .replace(/\\_/g, '\uE000')
      .replace(/_/g, ' ')
      .replace(/\uE000/g, '_')
      .trim();
  }

  class SessionStoreTailwind extends SessionStoreContrast {
    /**
     * Verifica se uma medida em pixels foge do Grid padrão de 4pt/8pt (ex: 13px, 19px).
     */
    static isNonGridPixelValue(val) {
      const match = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
      if (!match) return false;
      const num = parseFloat(match[1]);
      if (num === 0 || num === 1 || num === 2) return false;
      return num % 4 !== 0;
    }

    /**
     * Retorna a paleta completa de cores oficiais do Tailwind CSS.
     */
    static getTailwindPalette() {
      const custom = getCustomTailwindPalette();
      if (Object.keys(custom).length === 0) return TAILWIND_PALETTE;
      // Cores do tema do projeto: famílias novas entram depois das oficiais; tons repetidos sobrepõem.
      const merged = {};
      for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) merged[family] = { ...shades };
      for (const [family, shades] of Object.entries(custom)) {
        merged[family] = { ...(merged[family] || {}), ...shades };
      }
      return merged;
    }

    /**
     * Cores do tema do projeto (tailwind.config v3 / `--color-*` do Tailwind v4): nome do token -> valor
     * CSS (hex quando opaca). Inclui nomes sem hífen (`primary`), que a grade de famílias não mostra.
     */
    static getCustomTailwindColors() {
      return getCustomTailwindColors();
    }

    /**
     * Cores do tema do projeto sem família/tom (`primary`, `brand`): nome -> hex. Complementa
     * `getTailwindPalette` (que só agrupa `família-tom`); o HUD as lista no grupo "Projeto".
     */
    static getCustomTailwindFlatColors() {
      return getCustomTailwindFlatColors();
    }

    /**
     * Resolve um token de cor do Tailwind (ex: "slate-900", "blue-500", "white") para seu valor hexadecimal.
     */
    static resolveTailwindColor(name) {
      return resolveTailwindColor(name);
    }

    /**
     * Identifica se uma cor hexadecimal corresponde a um token oficial do Tailwind CSS. `property` (opcional)
     * desempata tokens do tema com o mesmo hex pela afinidade do nome (ver `findCustomTailwindToken`); tokens
     * de propósito especial (`selection-*`, `caret`...) nunca casam e caem para a paleta oficial / hex.
     */
    static findTailwindToken(hex, property) {
      if (!hex) return null;
      const lower = hex.toLowerCase().trim();
      if (lower === '#ffffff') return { family: 'base', shade: 'white', token: 'white', hex: '#ffffff' };
      if (lower === '#000000') return { family: 'base', shade: 'black', token: 'black', hex: '#000000' };

      // Tema do projeto primeiro: é autoritativo (um `brand-500` vale mais que um `blue-500` igual)
      const customToken = findCustomTailwindToken(lower, property);
      if (customToken) {
        const dash = customToken.lastIndexOf('-');
        return {
          family: dash > 0 ? customToken.slice(0, dash) : customToken,
          shade: dash > 0 ? customToken.slice(dash + 1) : 'DEFAULT',
          token: customToken,
          hex: lower,
        };
      }

      for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
        for (const [shade, h] of Object.entries(shades)) {
          if (h.toLowerCase() === lower) {
            return { family, shade, token: `${family}-${shade}`, hex: h };
          }
        }
      }
      return null;
    }

    /**
     * Gera o elemento HTML <datalist> com as cores oficiais do Tailwind CSS
     * para ser anexado ao DOM e lido pelo seletor nativo de cor (<input type="color" list="...">).
     */
    static generateTailwindColorDatalistHtml(id = 'ajeito-tailwind-palette') {
      const options = [
        '<option value="#ffffff">white</option>',
        '<option value="#000000">black</option>',
      ];
      for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
        for (const [shade, hex] of Object.entries(shades)) {
          options.push(`<option value="${hex}">${family}-${shade}</option>`);
        }
      }
      // Cores do tema do projeto (nomes e valores já validados em `setCustomTailwindColors`)
      for (const [name, value] of Object.entries(getCustomTailwindColors())) {
        if (/^#[0-9a-f]{6}$/.test(value)) options.push(`<option value="${value}">${name}</option>`);
      }
      return `<datalist id="${id}">${options.join('')}</datalist>`;
    }

    /**
     * Converte uma classe utilitária do Tailwind para propriedades e valores de estilo CSS.
     */
    static parseTailwindUtility(utility) {
      const u = utility.trim();

      // 1. Background color
      if (u.startsWith('bg-')) {
        const col = resolveTailwindColor(u.slice(3));
        if (col) return { backgroundColor: col };
      }

      // 2. Text color e Font size
      if (u.startsWith('text-')) {
        const rest = u.slice(5);
        const fontSizes = {
          xs: '12px',
          sm: '14px',
          base: '16px',
          lg: '18px',
          xl: '20px',
          '2xl': '24px',
          '3xl': '30px',
          '4xl': '36px',
        };
        if (fontSizes[rest]) {
          return { fontSize: fontSizes[rest] };
        }
        const sizeArbitrary = rest.match(/^\[(\d+)px\]$/);
        if (sizeArbitrary) {
          return { fontSize: `${sizeArbitrary[1]}px` };
        }
        const col = resolveTailwindColor(rest);
        if (col) return { color: col };
      }

      // 3. Font weight
      if (u.startsWith('font-')) {
        const rest = u.slice(5);
        const weights = {
          thin: '100',
          extralight: '200',
          light: '300',
          normal: '400',
          medium: '500',
          semibold: '600',
          bold: '700',
          extrabold: '800',
          black: '900',
        };
        if (weights[rest]) return { fontWeight: weights[rest] };
        const arb = rest.match(/^\[(\d+)\]$/);
        if (arb) return { fontWeight: arb[1] };
        const weightHint = rest.match(/^\[weight:(\d+)\]$/);
        if (weightHint) return { fontWeight: weightHint[1] };

        // Família tipográfica: font-sans/serif/mono (pilhas padrão), font-[Inter,sans-serif],
        // font-['Open_Sans'], font-[family-name:var(--x)] e (v4) font-(family-name:--x)
        if (rest === 'sans' || rest === 'serif' || rest === 'mono') {
          return { fontFamily: TAILWIND_FONT_STACKS[rest] };
        }
        const famVar = rest.match(/^\((?:family-name:)?(--[\w-]+)\)$/);
        if (famVar) return { fontFamily: `var(${famVar[1]})` };
        const famArb = rest.match(/^\[([^\]]+)\]$/);
        if (famArb) {
          const hint = famArb[1].match(/^([a-z-]+):(.*)$/);
          // Qualquer outra dica de tipo (weight:, length:...) não é família
          if (hint && hint[1] !== 'family-name' && hint[1] !== 'family') return null;
          const decoded = tailwindDecodeArbitrary(hint ? hint[2] : famArb[1]);
          if (decoded) return { fontFamily: decoded };
        }
      }

      // 4. Border width, color, style
      if (u.startsWith('border-')) {
        const rest = u.slice(7);
        const widths = {
          '0': '0px',
          '2': '2px',
          '4': '4px',
          '8': '8px',
        };
        if (widths[rest]) return { borderWidth: widths[rest] };
        const arbWidth = rest.match(/^\[(\d+)px\]$/);
        if (arbWidth) return { borderWidth: `${arbWidth[1]}px` };

        const styles = ['solid', 'dashed', 'dotted', 'double', 'none'];
        if (styles.includes(rest)) return { borderStyle: rest };

        const col = resolveTailwindColor(rest);
        if (col) return { borderColor: col };
      } else if (u === 'border') {
        return { borderWidth: '1px' };
      }

      // 5. Border radius
      if (u.startsWith('rounded-')) {
        const rest = u.slice(8);
        const radii = {
          none: '0px',
          sm: '2px',
          md: '6px',
          lg: '8px',
          xl: '12px',
          '2xl': '16px',
          '3xl': '24px',
          full: '9999px',
        };
        if (radii[rest]) return { borderRadius: radii[rest] };
        const arb = rest.match(/^\[(\d+)px\]$/);
        if (arb) return { borderRadius: `${arb[1]}px` };
      } else if (u === 'rounded') {
        return { borderRadius: '4px' };
      }

      // 6. Padding
      if (u.startsWith('p-')) {
        const rest = u.slice(2);
        const scale = {
          '0': '0px',
          '1': '4px',
          '2': '8px',
          '3': '12px',
          '4': '16px',
          '5': '20px',
          '6': '24px',
          '8': '32px',
          '10': '40px',
          '12': '48px',
        };
        if (scale[rest]) return { padding: scale[rest], paddingTop: scale[rest] };
        const arb = rest.match(/^\[(\d+)px\]$/);
        if (arb) return { padding: `${arb[1]}px`, paddingTop: `${arb[1]}px` };
      }

      // 7. Gap
      if (u.startsWith('gap-')) {
        const rest = u.slice(4);
        const scale = {
          '0': '0px',
          '1': '4px',
          '2': '8px',
          '3': '12px',
          '4': '16px',
          '6': '24px',
          '8': '32px',
        };
        if (scale[rest]) return { gap: scale[rest] };
        const arb = rest.match(/^\[(\d+)px\]$/);
        if (arb) return { gap: `${arb[1]}px` };
      }

      // 8. Opacity
      if (u.startsWith('opacity-')) {
        const rest = u.slice(8);
        const opacities = {
          '0': '0',
          '25': '0.25',
          '50': '0.5',
          '60': '0.6',
          '75': '0.75',
          '80': '0.8',
          '100': '1',
        };
        if (opacities[rest]) return { opacity: opacities[rest] };
        const arb = rest.match(/^\[([0-9.]+)\]$/);
        if (arb) return { opacity: arb[1] };
      }

      // 9. Cursor
      if (u.startsWith('cursor-')) {
        const rest = u.slice(7);
        return { cursor: rest };
      }

      // 10. Transitions
      if (u.startsWith('transition-')) {
        const rest = u.slice(11);
        return { transitionProperty: rest };
      } else if (u === 'transition') {
        return { transitionProperty: 'all' };
      }

      if (u.startsWith('duration-')) {
        const rest = u.slice(9);
        if (/^\d+$/.test(rest)) return { transitionDuration: `${rest}ms` };
        const arb = rest.match(/^\[(\d+)ms\]$/);
        if (arb) return { transitionDuration: `${arb[1]}ms` };
      }

      if (u.startsWith('ease-')) {
        const rest = u.slice(5);
        return { transitionTimingFunction: rest === 'in-out' ? 'ease-in-out' : (rest === 'in' ? 'ease-in' : (rest === 'out' ? 'ease-out' : rest)) };
      }

      return null;
    }

    /**
     * Divide uma classe Tailwind em variantes, utilitária e marcador de importância, respeitando
     * colchetes/parênteses (`data-[state=open]:`, `bg-[color:var(--x)]`):
     *   "hover:!p-4"    -> { variants: ['hover'], utility: 'p-4', important: true }   (v3: `!` antes da utilitária)
     *   "bg-red-500!"   -> { variants: [], utility: 'bg-red-500', important: true }   (v4: `!` no fim)
     *   "!bg-red-500"   -> { variants: [], utility: 'bg-red-500', important: true }   (v4 ainda aceita o prefixo)
     */
    static splitTailwindToken(token) {
      const raw = String(token || '').trim();
      const segments = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (ch === '\\') {
          i++;
        } else if (ch === '[' || ch === '(') {
          depth++;
        } else if ((ch === ']' || ch === ')') && depth > 0) {
          depth--;
        } else if (ch === ':' && depth === 0) {
          segments.push(raw.slice(start, i));
          start = i + 1;
        }
      }
      let utility = raw.slice(start);
      const variants = segments.filter(Boolean);
      let important = false;
      if (utility.startsWith('!')) {
        important = true;
        utility = utility.slice(1);
      }
      if (utility.endsWith('!')) {
        important = true;
        utility = utility.slice(0, -1);
      }
      // `!hover:p-4`: marcador antes das variantes
      if (variants.length > 0 && variants[0].startsWith('!')) {
        important = true;
        variants[0] = variants[0].slice(1);
      }
      return { variants, utility, important };
    }

    /** True quando a intenção/classe (ex.: "hover:!bg-red-500", "bg-red-500!") é marcada como importante. */
    static isImportantTailwindIntent(intent) {
      return intent ? SessionStoreTailwind.splitTailwindToken(intent).important : false;
    }

    /** Marca a utilitária como importante com o `!` do v3 (vale no v3 e no v4): "hover:p-4" -> "hover:!p-4". */
    static markTailwindImportant(intent) {
      const parts = SessionStoreTailwind.splitTailwindToken(intent);
      if (parts.important) return intent;
      return [...parts.variants, `!${parts.utility}`].join(':');
    }

    /**
     * Pré-carrega classes utilitárias existentes no HTML/JSX do elemento para a estrutura de cascata,
     * indexando estilos da base e de modificadores (:hover, :focus, :active, :disabled, open).
     * - Variantes lidas: hover, focus, focus-visible, focus-within (as três na aba Foco; vale a
     *   precedência da folha do Tailwind: focus-within < focus < focus-visible), active, disabled,
     *   data-[state=open|active] e aria-expanded. Classes com outras variantes (md:, dark:, group-*)
     *   ou combinadas (md:hover:) são ignoradas.
     * - Importância (`!p-4`, `hover:!p-4`, `p-4!`): uma classe importante vence a não importante da
     *   mesma propriedade/estado, independentemente da ordem no atributo.
     * - Nunca sobrescreve um override já gravado (diff não pré-carregado) na mesma propriedade/estado.
     */
    static preloadExistingClasses(el, record) {
      const rawClass = typeof el.className === 'string' ? el.className : '';
      if (!rawClass.trim()) return;

      record.cascadeDiffs = record.cascadeDiffs || {
        default: {},
        hover: {},
        focus: {},
        active: {},
        open: {},
        disabled: {},
      };

      // Variante -> [aba de estado, precedência dentro da aba]
      const stateVariants = {
        hover: ['hover', 1],
        'focus-within': ['focus', 1],
        focus: ['focus', 2],
        'focus-visible': ['focus', 3],
        active: ['active', 1],
        disabled: ['disabled', 1],
        'data-[state=open]': ['open', 1],
        'data-[state=active]': ['open', 1],
        'aria-expanded': ['open', 1],
      };
      const seen = {};
      const tokens = rawClass.split(/\s+/).filter(Boolean);

      for (const token of tokens) {
        const parts = SessionStoreTailwind.splitTailwindToken(token);
        if (parts.variants.length > 1) continue;

        let stateTarget = 'default';
        let rank = 0;
        if (parts.variants.length === 1) {
          const mapped = Object.prototype.hasOwnProperty.call(stateVariants, parts.variants[0])
            ? stateVariants[parts.variants[0]]
            : null;
          if (!mapped) continue;
          stateTarget = mapped[0];
          rank = mapped[1];
        }

        record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

        const parsed = SessionStoreTailwind.parseTailwindUtility(parts.utility);
        if (parsed) {
          for (const [prop, val] of Object.entries(parsed)) {
            const current = record.cascadeDiffs[stateTarget][prop];
            if (current && !current.isPreloaded) continue;
            const key = `${stateTarget}|${prop}`;
            const previous = seen[key];
            if (previous && (previous.important ? !parts.important || previous.rank > rank : !parts.important && previous.rank > rank)) {
              continue;
            }
            seen[key] = { important: parts.important, rank };
            record.cascadeDiffs[stateTarget][prop] = {
              before: val,
              after: val,
              tailwindIntent: token,
              stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
              inheritedFromBase: false,
              isPreloaded: true,
            };
          }
        }
      }
    }

    /**
     * Infere a classe utilitária do Tailwind para valores de espaçamento, borda, dimensões e cores,
     * aplicando o modificador do estado alvo quando aplicável (ex: hover:bg-slate-800)
     * e guards responsivos/grid (ex: col-span-2, col-span-full, min-h-*, w-full max-w-*).
     */
    static inferTailwindIntent(cssProperty, value, stateTarget = 'default', options = {}) {
      let baseIntent;

      // 1. Suporte a CSS Grid Columns e Rows
      if (cssProperty === 'gridColumn') {
        const v = value.trim();
        if (v === '1 / -1' || v === 'full' || v === '1/-1') {
          baseIntent = 'col-span-full';
        } else if (v === 'auto' || v === 'span 1') {
          baseIntent = v === 'auto' ? 'col-auto' : 'col-span-1';
        } else {
          const m = v.match(/span\s+(\d+)/);
          if (m) {
            baseIntent = `col-span-${m[1]}`;
          } else {
            baseIntent = `col-[${v.replace(/\s+/g, '_')}]`;
          }
        }
      } else if (cssProperty === 'gridRow') {
        const v = value.trim();
        if (v === '1 / -1' || v === 'full' || v === '1/-1') {
          baseIntent = 'row-span-full';
        } else if (v === 'auto' || v === 'span 1') {
          baseIntent = v === 'auto' ? 'row-auto' : 'row-span-1';
        } else {
          const m = v.match(/span\s+(\d+)/);
          if (m) {
            baseIntent = `row-span-${m[1]}`;
          } else {
            baseIntent = `row-[${v.replace(/\s+/g, '_')}]`;
          }
        }
      }

      // Suporte a margens auto (ml-auto, mr-auto, mt-auto, mb-auto, mx-auto, m-auto)
      const trimmedVal = value.trim().toLowerCase();
      if (!baseIntent && (trimmedVal === 'auto' || trimmedVal === '0 auto')) {
        if (cssProperty === 'marginLeft') baseIntent = 'ml-auto';
        else if (cssProperty === 'marginRight') baseIntent = 'mr-auto';
        else if (cssProperty === 'marginTop') baseIntent = 'mt-auto';
        else if (cssProperty === 'marginBottom') baseIntent = 'mb-auto';
        else if (cssProperty === 'margin') baseIntent = trimmedVal === '0 auto' ? 'mx-auto' : 'm-auto';
      }

      const numMatch = value.trim().match(/^(\d+(?:\.\d+)?)px$/);
      if (!baseIntent && numMatch) {
        const px = parseFloat(numMatch[1]);
        const scaleUnit = px / 4;
        const isScale = Number.isInteger(scaleUnit);

        const prefixMap = {
          padding: 'p',
          paddingTop: 'pt',
          paddingRight: 'pr',
          paddingBottom: 'pb',
          paddingLeft: 'pl',
          margin: 'm',
          marginTop: 'mt',
          marginRight: 'mr',
          marginBottom: 'mb',
          marginLeft: 'ml',
          gap: 'gap',
          columnGap: 'gap-x',
          rowGap: 'gap-y',
          width: 'w',
          height: 'h',
          minHeight: 'min-h',
        };

        const cornerPropMap = {
          borderTopLeftRadius: 'rounded-tl',
          borderTopRightRadius: 'rounded-tr',
          borderBottomRightRadius: 'rounded-br',
          borderBottomLeftRadius: 'rounded-bl',
        };

        if (cornerPropMap[cssProperty]) {
          const prefix = cornerPropMap[cssProperty];
          const cornerMap = {
            0: `${prefix}-none`,
            2: `${prefix}-sm`,
            4: `${prefix}`,
            6: `${prefix}-md`,
            8: `${prefix}-lg`,
            12: `${prefix}-xl`,
            16: `${prefix}-2xl`,
            24: `${prefix}-3xl`,
          };
          if (px >= 9990 || px >= 48) baseIntent = `${prefix}-full`;
          else if (cornerMap[px]) baseIntent = cornerMap[px];
          else baseIntent = `${prefix}-[${px}px]`;
        } else if (cssProperty === 'borderRadius') {
          const radiusMap = {
            0: 'rounded-none',
            2: 'rounded-sm',
            4: 'rounded',
            6: 'rounded-md',
            8: 'rounded-lg',
            12: 'rounded-xl',
            16: 'rounded-2xl',
            24: 'rounded-3xl',
          };
          if (px >= 9990) baseIntent = 'rounded-full';
          else if (radiusMap[px]) baseIntent = radiusMap[px];
          else baseIntent = `rounded-[${px}px]`;
        } else if (cssProperty === 'fontSize') {
          const fontMap = {
            12: 'text-xs',
            14: 'text-sm',
            16: 'text-base',
            18: 'text-lg',
            20: 'text-xl',
            24: 'text-2xl',
            30: 'text-3xl',
            36: 'text-4xl',
          };
          if (fontMap[px]) baseIntent = fontMap[px];
          else baseIntent = `text-[${px}px]`;
        } else if (cssProperty === 'borderWidth') {
          const borderMap = {
            0: 'border-0',
            1: 'border',
            2: 'border-2',
            4: 'border-4',
            8: 'border-8',
          };
          if (borderMap[px]) baseIntent = borderMap[px];
          else baseIntent = `border-[${px}px]`;
        } else if (cssProperty === 'width') {
          // Guard Responsivo: se largura > 340px em não-átomos, recomenda w-full max-w-[...px] para prevenir quebra mobile
          if (px > 340 && options.atomicRole && options.atomicRole !== 'atom') {
            baseIntent = isScale && scaleUnit > 0 ? `w-full max-w-${scaleUnit}` : `w-full max-w-[${px}px]`;
          } else {
            baseIntent = isScale && scaleUnit > 0 ? `w-${scaleUnit}` : `w-[${px}px]`;
          }
        } else if (cssProperty === 'height') {
          // Guard Responsivo: em moléculas/organismos/páginas, nunca emite h-[...px] rígido que corta conteúdo; usa min-h
          if (options.atomicRole && options.atomicRole !== 'atom') {
            baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
          } else {
            baseIntent = isScale && scaleUnit > 0 ? `h-${scaleUnit}` : `h-[${px}px]`;
          }
        } else if (cssProperty === 'minHeight') {
          baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
        } else {
          const prefix = prefixMap[cssProperty];
          if (prefix) {
            baseIntent = isScale && scaleUnit > 0 ? `${prefix}-${scaleUnit}` : `${prefix}-[${px}px]`;
          }
        }
      } else if (cssProperty === 'fontWeight') {
        const weightMap = {
          '400': 'font-normal',
          '500': 'font-medium',
          '600': 'font-semibold',
          '700': 'font-bold',
          '800': 'font-extrabold',
          normal: 'font-normal',
          medium: 'font-medium',
          semibold: 'font-semibold',
          bold: 'font-bold',
        };
        baseIntent = weightMap[value.toLowerCase()] || `font-[${value}]`;
      } else if (cssProperty === 'fontFamily') {
        // Pilhas padrão -> font-sans/serif/mono; qualquer outra -> font-[<valor>] (espaço vira `_`)
        const stack = value.trim();
        if (stack) {
          const key = tailwindFontStackKey(stack);
          baseIntent = key ? `font-${key}` : `font-[${tailwindFontArbitrary(stack)}]`;
        }
      } else if (cssProperty === 'borderWidth') {
        const borderMap = {
          '0': 'border-0',
          '0px': 'border-0',
          '1': 'border',
          '1px': 'border',
          '2': 'border-2',
          '2px': 'border-2',
          '4': 'border-4',
          '4px': 'border-4',
          '8': 'border-8',
          '8px': 'border-8',
        };
        baseIntent = borderMap[value.toLowerCase()] || `border-[${value}]`;
      } else if (cssProperty === 'borderStyle') {
        const styleMap = {
          solid: 'border-solid',
          dashed: 'border-dashed',
          dotted: 'border-dotted',
          double: 'border-double',
          none: 'border-none',
        };
        baseIntent = styleMap[value.toLowerCase()] || `border-${value}`;
      } else if (cssProperty === 'borderColor' && value.startsWith('#')) {
        if (value.toLowerCase() === '#ffffff') baseIntent = 'border-white';
        else if (value.toLowerCase() === '#000000') baseIntent = 'border-black';
        else baseIntent = `border-[${value}]`;
      } else if (cssProperty === 'backgroundColor' && value.startsWith('#')) {
        if (value.toLowerCase() === '#ffffff') baseIntent = 'bg-white';
        else if (value.toLowerCase() === '#000000') baseIntent = 'bg-black';
        else baseIntent = `bg-[${value}]`;
      } else if (cssProperty === 'color' && value.startsWith('#')) {
        if (value.toLowerCase() === '#ffffff') baseIntent = 'text-white';
        else if (value.toLowerCase() === '#000000') baseIntent = 'text-black';
        else baseIntent = `text-[${value}]`;
      } else if (cssProperty === 'overflow') {
        const v = value.trim();
        if (v === 'hidden') baseIntent = 'overflow-hidden';
        else if (v === 'auto') baseIntent = 'overflow-auto';
        else if (v === 'visible') baseIntent = 'overflow-visible';
        else if (v === 'scroll') baseIntent = 'overflow-scroll';
        else if (v === 'clip') baseIntent = 'overflow-clip';
      } else if (cssProperty === 'opacity') {
        const v = parseFloat(value);
        if (v === 0) baseIntent = 'opacity-0';
        else if (v === 0.25) baseIntent = 'opacity-25';
        else if (v === 0.5) baseIntent = 'opacity-50';
        else if (v === 0.6) baseIntent = 'opacity-60';
        else if (v === 0.75) baseIntent = 'opacity-75';
        else if (v === 0.8) baseIntent = 'opacity-80';
        else if (v === 1) baseIntent = 'opacity-100';
        else baseIntent = `opacity-[${value}]`;
      } else if (cssProperty === 'cursor') {
        const v = value.trim().toLowerCase();
        if (v === 'pointer') baseIntent = 'cursor-pointer';
        else if (v === 'not-allowed') baseIntent = 'cursor-not-allowed';
        else if (v === 'default') baseIntent = 'cursor-default';
        else if (v === 'wait') baseIntent = 'cursor-wait';
        else baseIntent = `cursor-${v}`;
      } else if (cssProperty === 'transitionProperty' || cssProperty === 'transition') {
        const v = value.trim().toLowerCase();
        if (v === 'none') baseIntent = 'transition-none';
        else if (v === 'all') baseIntent = 'transition-all';
        else if (v === 'colors' || v.includes('color')) baseIntent = 'transition-colors';
        else if (v === 'opacity') baseIntent = 'transition-opacity';
        else if (v === 'transform') baseIntent = 'transition-transform';
        else if (v === 'shadow' || v.includes('shadow')) baseIntent = 'transition-shadow';
        else baseIntent = 'transition';
      } else if (cssProperty === 'transitionDuration') {
        const v = value.trim();
        const m = v.match(/^(\d+)ms$/);
        const ms = m ? parseInt(m[1], 10) : parseInt(v, 10);
        const durationMap = {
          0: 'duration-0',
          75: 'duration-75',
          100: 'duration-100',
          150: 'duration-150',
          200: 'duration-200',
          300: 'duration-300',
          500: 'duration-500',
          700: 'duration-700',
          1000: 'duration-1000',
        };
        baseIntent = durationMap[ms] || `duration-[${v}]`;
      } else if (cssProperty === 'transitionTimingFunction') {
        const v = value.trim().toLowerCase();
        if (v === 'linear') baseIntent = 'ease-linear';
        else if (v === 'ease-in' || v.includes('0.4, 0, 1')) baseIntent = 'ease-in';
        else if (v === 'ease-out' || v.includes('0, 0, 0.2')) baseIntent = 'ease-out';
        else if (v === 'ease-in-out' || v.includes('0.4, 0, 0.2')) baseIntent = 'ease-in-out';
        else baseIntent = `ease-[${value}]`;
      }

      if (!baseIntent) return undefined;

      // Aplica o modificador correspondente ao estado alvo ativo
      if (stateTarget === 'hover') return `hover:${baseIntent}`;
      if (stateTarget === 'focus') return `focus:${baseIntent}`;
      if (stateTarget === 'active') return `active:${baseIntent}`;
      if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;
      if (stateTarget === 'disabled') return `disabled:${baseIntent}`;

      return baseIntent;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/base.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (base de instância): estado da sessão, listeners, configurações
   * (fidelidade, notas, modo de edição), contadores de undo/redo, chave/provider do storage e
   * `persistToLocalStorage`. Todos os demais métodos de instância herdam daqui. Também declara os
   * tipos públicos (entrada de undo/redo e formato serializado no localStorage).
   */



                       

  /**
   * Métodos implementados em subclasses (`state-preview.ts`) que `records.ts` (mais acima na cadeia de
   * herança) precisa chamar: declarados aqui só para o TypeScript (mesclagem de interface, sem código).
   */


  class SessionStoreBase extends SessionStoreTailwind {
    sessionId;
    records = new Map();
    undoStack = [];
    redoStack = [];
    designFidelity = 'snap-to-system';
    userNotes = '';
    changeListeners = new Set();
    counter = 0;
    isPerformingRedo = false;
    /** > 0 enquanto uma operação em lote roda: `emitChange` fica silencioso (ver `rollbackToUndoDepth`). */
    emitSuppressionDepth = 0;
    originalStyleAttrs = new WeakMap();
    autoPersistenceEnabled = true;
    customStorageKey;
    customStorageProvider;
    editModeEnabled = true;
    /** Computed do elemento SEM estado (clone limpo), por elemento/propriedade. */
    baseComputedCache = new WeakMap();
    /** <div> descartável com o style inline ORIGINAL do elemento (leitura do valor autoral). */
    authorialInlineProbes = new WeakMap();
    /**
     * Snapshot das classes usado no pré-carregamento (`className` + versão das cores do tema) por
     * elemento: se mudar (HMR, tema carregado depois), o pré-carregamento é refeito (records.ts).
     */
    preloadKeys = new WeakMap();
    /** Regras CSS de preview por id de elemento (criado sob demanda em `syncDynamicPreviewStylesheet`). */
    _previewCssMap;

    constructor() {
      super();
      this.sessionId = `ajeito-${Date.now().toString(36)}`;
    }

    originalChildOrders = new Map();

    applyChildOrder(parent, nodes) {
      if (parent.childNodes.length !== nodes.length || nodes.some((node) => node.parentNode !== parent)) return;
      for (const [index, node] of nodes.entries()) {
        const current = parent.childNodes[index];
        if (current !== node) parent.insertBefore(node, current);
      }
    }

    getStorageSelector(el, fallback) {
      const selectorPath = fallback || buildDeterministicSelector(el);
      if (selectorPath.startsWith('#') || !this.originalChildOrders.size || !el.ownerDocument) {
        return selectorPath;
      }

      // Seletores posicionais salvos devem encontrar os elementos na ordem original, antes do replay.
      const segments = [];
      let touched = false;
      let node = el;
      while (node.parentElement) {
        const parent = node.parentElement;
        const original = this.originalChildOrders.get(parent);
        const originalIndex = original?.filter((child) => child.nodeType === 1).indexOf(node) ?? -1;
        const index = originalIndex >= 0 ? originalIndex : Array.from(parent.children).indexOf(node);
        touched ||= originalIndex >= 0;
        segments.unshift(`:nth-child(${index + 1})`);
        node = parent;
      }
      return touched && node === el.ownerDocument.documentElement
        ? `:root > ${segments.join(' > ')}`
        : selectorPath;
    }

    onChange(listener) {
      this.changeListeners.add(listener);
      return () => this.changeListeners.delete(listener);
    }

    emitChange() {
      // Operações em lote (ex.: `rollbackToUndoDepth`) suprimem as notificações intermediárias e emitem uma só no fim.
      if (this.emitSuppressionDepth > 0) return;
      for (const listener of this.changeListeners) {
        listener();
      }
    }

    getDesignFidelity() {
      return this.designFidelity;
    }

    setDesignFidelity(mode) {
      this.designFidelity = mode;
      this.persistToLocalStorage();
      this.emitChange();
    }

    getUserNotes() {
      return this.userNotes;
    }

    setUserNotes(notes) {
      this.userNotes = notes;
      this.persistToLocalStorage();
    }

    isEditMode() {
      return this.editModeEnabled;
    }

    setEditMode(enabled) {
      this.editModeEnabled = enabled;
      this.persistToLocalStorage();
      this.emitChange();
    }

    canUndo() {
      return this.undoStack.length > 0;
    }

    canRedo() {
      return this.redoStack.length > 0;
    }

    getUndoCount() {
      return this.undoStack.length;
    }

    getRedoCount() {
      return this.redoStack.length;
    }

    clearUndoRedo() {
      this.undoStack = [];
      this.redoStack = [];
      this.persistToLocalStorage();
      this.emitChange();
    }

    enableAutoPersistence(enabled = true) {
      this.autoPersistenceEnabled = enabled;
    }

    isAutoPersistenceEnabled() {
      return this.autoPersistenceEnabled;
    }

    setStorageKey(key) {
      this.customStorageKey = key;
    }

    setStorageProvider(storage) {
      this.customStorageProvider = storage;
    }

    getStorageKey() {
      if (this.customStorageKey) return this.customStorageKey;
      const path =
        typeof window !== 'undefined' && window.location && window.location.pathname
          ? window.location.pathname
          : '';
      return path ? `ajeito:session:${path}` : 'ajeito:session';
    }

    getStorage() {
      if (this.customStorageProvider) {
        return this.customStorageProvider;
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage;
      }
      return null;
    }

    /**
     * Contraste WCAG do elemento, resolvido pela classe concreta (`this.constructor`): o código dos
     * módulos superiores não pode referenciar `SessionStore` (dependência circular) e, assim, quem
     * substitui `SessionStore.computeElementContrast` (testes/harness) continua sendo respeitado.
     */
    computeContrast(el) {
      return (this.constructor).computeElementContrast(el);
    }

    /**
     * Persiste o estado completo da sessão no localStorage.
     */
    persistToLocalStorage(customKey) {
      if (!this.autoPersistenceEnabled) return false;
      const storage = this.getStorage();
      if (!storage) return false;

      const key = customKey || this.getStorageKey();

      try {
        const activeRecords = [];
        for (const [el, rec] of this.records.entries()) {
          const hasStyles = Object.keys(rec.styleDiff).length > 0;
          const hasText = Boolean(rec.textDiff?.changed);
          const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
          const hasLayout = Boolean(rec.layoutAction);

          if (hasStyles || hasText || hasGeo || hasLayout) {
            activeRecords.push({
              selectorPath: this.getStorageSelector(el, rec.selectorPath),
              tagName: rec.tagName,
              targetScope: rec.targetScope,
              listScope: rec.listContext.listScope,
              originalClasses: rec.originalClasses,
              styleDiff: rec.styleDiff,
              cascadeDiffs: rec.cascadeDiffs,
              textDiff: rec.textDiff,
              canvasActions: rec.canvasActions,
              geometryDiff: rec.geometryDiff,
              layoutAction: rec.layoutAction,
            });
          }
        }

        // Preferências (fidelidade, modo Interagindo) NÃO são lixo de sessão: se diferirem do padrão,
        // vivem na MESMA chave, num estado "vazio" (sem registros/pilhas), e sobrevivem ao reload.
        // clearSession remove a sessão e re-persiste só as preferências (ver clearSession).
        const hasNonDefaultPrefs = this.designFidelity !== 'snap-to-system' || !this.editModeEnabled;
        if (
          activeRecords.length === 0 &&
          this.undoStack.length === 0 &&
          this.redoStack.length === 0 &&
          !this.userNotes &&
          !hasNonDefaultPrefs
        ) {
          storage.removeItem(key);
          return true;
        }

        // Local de propósito: os testes extraem este método isolado do bundle (sem helpers/estáticos).
        const serializeEntry = (entry) => ({
          selectorPath: this.getStorageSelector(entry.element, entry.selectorPath),
          type: entry.type,
          cssProperty: entry.cssProperty,
          previousInlineValue: entry.previousInlineValue,
          newValue: entry.newValue,
          styleOptions: entry.styleOptions,
          previousText: entry.previousText,
          newText: entry.newText,
          previousHtml: entry.previousHtml,
          newHtml: entry.newHtml,
          textDetails: entry.textDetails,
          previousDiffEntry: entry.previousDiffEntry,
          parentSelector: entry.parent ? this.getStorageSelector(entry.parent, entry.parentSelector) : undefined,
          previousIndex: entry.previousIndex,
          newIndex: entry.newIndex,
          previousSiblingIndex: entry.previousSiblingIndex,
          previousLayoutAction: entry.previousLayoutAction,
          addedFlags: entry.addedFlags,
          removedFlags: entry.removedFlags,
          geometryKey: entry.geometryKey,
          previousGeometryEntry: entry.previousGeometryEntry,
          autoInline: entry.autoInline,
          autoStyleDiffKeys: entry.autoStyleDiffKeys,
          previousTextDiff: entry.previousTextDiff,
        });
        const serializedUndo = this.undoStack.map(serializeEntry);
        const serializedRedo = this.redoStack.map(serializeEntry);
        const childOrders = [];
        for (const [parent, original] of this.originalChildOrders) {
          if (parent.isConnected === false || parent.childNodes.length !== original.length) continue;
          const originalIndex = new Map(original.map((node, index) => [node, index]));
          const order = Array.from(parent.childNodes, (node) => originalIndex.get(node) ?? -1);
          if (order.includes(-1) || order.every((index, position) => index === position)) continue;
          childOrders.push({ parentSelector: this.getStorageSelector(parent), order });
        }

        const state = {
          version: 1,
          sessionId: this.sessionId,
          url: typeof window !== 'undefined' && window.location ? window.location.href : '',
          timestamp: Date.now(),
          designFidelity: this.designFidelity,
          userNotes: this.userNotes,
          editModeEnabled: this.editModeEnabled,
          records: activeRecords,
          undoStack: serializedUndo,
          redoStack: serializedRedo,
          childOrders: childOrders.length > 0 ? childOrders : undefined,
        };

        try {
          storage.setItem(key, JSON.stringify(state));
        } catch {
          // Quota excedida (as pilhas, com HTML/diffs, são a parte pesada): regrava ao menos os
          // registros e as preferências, sem undo/redo, em vez de deixar o estado salvo desatualizado.
          storage.setItem(key, JSON.stringify({ ...state, undoStack: [], redoStack: [] }));
        }
        return true;
      } catch {
        return false;
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/records.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (registros): criação/consulta de `ElementModificationRecord`, contagem de
   * modificações reais, flags de ação, escopo (instance/component/list) e limpeza de registros vazios.
   */



  class SessionStoreRecords extends SessionStoreBase {
    /**
     * Quantos elementos têm modificação REAL. Registros vazios (ensureRecord de seleção, aba de
     * estado, valor no-op) continuam existindo para o HUD, mas não contam: o payload já os filtra,
     * e o contador habilita o botão "Ajeitar".
     */
    getModificationCount() {
      let n = 0;
      for (const [el, rec] of this.records.entries()) {
        // Elemento que saiu do DOM (HMR/remount) não vai no payload: também não conta no botão.
        if (el.isConnected === false) continue;
        if (SessionStoreRecords.hasModifications(rec)) n++;
      }
      return n;
    }

    /**
     * O elemento tem um nó de texto DIRETO não-vazio (não conta texto só dos descendentes)?
     * Container que só embrulha outros elementos (ex.: div com padding editado) responde false.
     */
    static hasDirectTextNode(el) {
      const nodes = el?.childNodes;
      if (!nodes) return false;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (node && node.nodeType === 3 && String(node.textContent || '').trim() !== '') return true;
      }
      return false;
    }

    /**
     * O diff do registro toca alguma propriedade que muda o contraste do elemento ou do texto dentro
     * dele (cor, fundo, gradiente, opacidade), em qualquer estado (`hover:color` conta)?
     */
    static touchesContrastProps(rec) {
      const contrastProps = ['color', 'backgroundColor', 'backgroundImage', 'opacity'];
      for (const key of Object.keys(rec.styleDiff || {})) {
        const prop = key.includes(':') ? key.split(':').pop(): key;
        if (contrastProps.includes(prop)) return true;
      }
      return false;
    }

    /**
     * Função pura do alerta de contraste: a modificação só conta no toast/alerta quando o FAIL é
     * relevante, isto é, o elemento tem texto direto OU o diff mexe em cor/fundo/opacidade.
     * Um container sem texto e com só espaçamento editado tem "contraste" sem sentido (lê a cor
     * herdada sobre um fundo qualquer) e gerava falso alarme.
     */
    static isContrastAlertRelevant(rec, hasDirectText) {
      if (!rec.accessibilityCheck || rec.accessibilityCheck.wcagLevel !== 'FAIL') return false;
      return hasDirectText || SessionStoreRecords.touchesContrastProps(rec);
    }

    static hasModifications(rec) {
      return (
        Object.keys(rec.styleDiff).length > 0 ||
        Boolean(rec.textDiff?.changed) ||
        Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0) ||
        Boolean(rec.layoutAction)
      );
    }

    getRecordForElement(el) {
      return this.records.get(el);
    }

    getRecord(el) {
      return this.records.get(el);
    }

    /**
     * Cria ou recupera o registro de modificação para um elemento DOM.
     */
    ensureRecord(el, listContextOverride) {
      let existing = this.records.get(el);
      if (existing) {
        // HMR pode ter trocado `className`: o pré-carregamento acompanha as classes atuais
        this.syncPreloadedClasses(el, existing);
        return existing;
      }

      // Guarda o atributo style original (antes de qualquer preview do Ajeito) para que
      // Undo total / Limpar devolvam o elemento exatamente ao estado inicial.
      if (!this.originalStyleAttrs.has(el) && typeof el.getAttribute === 'function') {
        this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
      }

      this.counter += 1;
      const parent = el.parentElement;
      const parentComputed = parent ? window.getComputedStyle(parent) : null;
      const stack = extractComponentStack(el);
      const listContext = listContextOverride || SelectionEngine.detectListContext(el);
      const behaviorContext = detectComponentBehaviors(el);

      const record = {
        id: `ajeito-${this.counter}`,
        tagName: el.tagName.toLowerCase(),
        selectorPath: this.getStorageSelector(el),
        componentStack: stack,
        targetScope: 'instance-only',
        listContext,
        behaviorContext,
        originalClasses: typeof el.className === 'string' ? el.className : '',
        computedContext: {
          parentDisplay: parentComputed?.display || 'block',
          parentFlexDirection: parentComputed?.flexDirection || undefined,
          parentAlignItems: parentComputed?.alignItems || undefined,
          parentJustifyContent: parentComputed?.justifyContent || undefined,
          parentGap: parentComputed?.gap || undefined,
          activeBreakpointWidth: window.innerWidth,
        },
        canvasActions: [],
        styleDiff: {},
        cascadeDiffs: {
          default: {},
          hover: {},
          focus: {},
          active: {},
          open: {},
          disabled: {},
        },
      };

      SessionStoreTailwind.preloadExistingClasses(el, record);
      this.preloadKeys.set(el, SessionStoreRecords.preloadKeyFor(el));

      this.records.set(el, record);
      return record;
    }

    /**
     * Anota a fronteira do elemento (iframe opaco / Shadow DOM aberto) no registro. `null` remove.
     * Não conta como modificação: só acompanha o registro no payload quando houver edição real.
     */
    setBoundaryContext(el, ctx) {
      if (!el) return;
      if (!ctx && !this.records.has(el)) return;
      const record = this.ensureRecord(el);
      if (ctx) record.boundaryContext = ctx;
      else delete record.boundaryContext;
    }

    /** Snapshot das classes do pré-carregamento: `className` atual + versão das cores do tema do projeto. */
    static preloadKeyFor(el) {
      return `${typeof el.className === 'string' ? el.className : ''}|${getTailwindCustomVersion()}`;
    }

    /**
     * Refaz o pré-carregamento das classes de `el` se elas mudaram desde o snapshot (HMR trocou
     * `className`/`class`, ou as cores do tema chegaram depois). Devolve true se recalculou.
     * Nunca toca em override do usuário: só as entradas `isPreloaded` são descartadas e recalculadas.
     */
    refreshPreloadedClasses(el) {
      const record = this.records.get(el);
      return record ? this.syncPreloadedClasses(el, record) : false;
    }

    syncPreloadedClasses(el, record) {
      const key = SessionStoreRecords.preloadKeyFor(el);
      const previous = this.preloadKeys.get(el);
      if (previous === undefined) {
        this.preloadKeys.set(el, key);
        return false;
      }
      if (previous === key) return false;
      this.preloadKeys.set(el, key);

      // 1. Descarta o que o snapshot antigo pré-carregou (os overrides do usuário não têm isPreloaded)
      const droppedProps = new Set();
      for (const branch of Object.values(record.cascadeDiffs || {})) {
        if (!branch) continue;
        for (const [prop, diff] of Object.entries(branch)) {
          if (diff && diff.isPreloaded) {
            delete branch[prop];
            droppedProps.add(prop);
          }
        }
      }
      // 2. Relê as classes atuais (sem sobrescrever overrides) e atualiza o contexto enviado ao agente
      SessionStoreTailwind.preloadExistingClasses(el, record);
      record.originalClasses = typeof el.className === 'string' ? el.className : '';
      // 3. Propriedades que as classes novas não definem mais voltam ao inline autoral
      for (const prop of droppedProps) this.resetInlineIfUnused(el, record, prop);
      // 4. Se o elemento já estava em preview, reaplica a cascata com o snapshot novo
      if (typeof el.getAttribute === 'function' && el.getAttribute('data-ajeito-id')) {
        this.applyStatePreview(el, record.behaviorContext?.activeStateTarget || 'default');
      }
      return true;
    }

    /** Flags que uma ação adicionou/removeu (para o undo/redo inverter exatamente isso). */
    static flagDelta(before, after) {
      const added = after.filter((f) => !before.includes(f));
      const removed = before.filter((f) => !after.includes(f));
      return {
        addedFlags: added.length > 0 ? added : undefined,
        removedFlags: removed.length > 0 ? removed : undefined,
      };
    }

    addActionFlag(record, action) {
      if (!record.canvasActions.includes(action)) {
        record.canvasActions.push(action);
      }
    }

    /**
     * Atualiza o escopo de aplicação (`instance-only`, `component-definition`, `design-system-and-docs`).
     */
    setElementTargetScope(el, scope) {
      const record = this.ensureRecord(el);
      record.targetScope = scope;
      this.persistToLocalStorage();
      this.emitChange();
    }

    /**
     * Atualiza o escopo de lista (`all-items` vs `single-item`).
     */
    setElementListScope(el, listScope) {
      const record = this.ensureRecord(el);
      record.listContext.listScope = listScope;
      this.persistToLocalStorage();
      this.emitChange();
    }

    cleanupEmptyRecord(el) {
      const rec = this.records.get(el);
      if (!rec) return;
      const hasStyles = Object.keys(rec.styleDiff).length > 0;
      const hasText = Boolean(rec.textDiff?.changed);
      const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
      const hasLayout = Boolean(rec.layoutAction);
      if (!hasStyles && !hasText && !hasGeo && !hasLayout) {
        this.restoreOriginalInlineStyles(el, rec);
        this.records.delete(el);
      }
    }

    /**
     * Devolve ao elemento os valores inline originais de todas as propriedades que o preview
     * do Ajeito escreveu (inclusive as pré-carregadas das classes, ex.: font-weight/color),
     * e remove as regras de preview (:hover/:focus) e atributos de estado associados.
     * Sem isso, um Undo total deixava `color`/`font-weight` inline que anulam `hover:`/`md:`.
     */
    restoreOriginalInlineStyles(el, rec) {
      if (typeof document === 'undefined' || !el?.style) return;
      const props = new Set();
      for (const branch of Object.values(rec.cascadeDiffs || {})) {
        for (const k of Object.keys(branch || {})) props.add(k);
      }
      for (const k of Object.keys(rec.styleDiff || {})) {
        props.add(k.includes(':') ? k.split(':').pop(): k);
      }

      const originalAttr = this.originalStyleAttrs.get(el) ?? '';
      const tmp = document.createElement('div');
      tmp.setAttribute('style', originalAttr);
      for (const prop of props) {
        el.style[prop] = (tmp.style)[prop] || '';
      }
      if (props.has('backgroundColor')) {
        el.style.backgroundImage = tmp.style.backgroundImage || '';
      }
      if (!originalAttr && el.getAttribute('style') === '') {
        el.removeAttribute('style');
      }

      el.removeAttribute?.('data-ajeito-state-target');
      el.removeAttribute?.('data-ajeito-editing-base');
      const id = (el.getAttribute?.('data-ajeito-id')) || rec.id;
      const map = this._previewCssMap;
      if (map?.delete(id)) {
        const sheet = document.getElementById('ajeito-preview-sheet');
        if (sheet) sheet.textContent = Array.from(map.values()).join('\n');
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/state-preview.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (estado/cascata): aba de estado ativa (default/hover/focus/active/open/disabled),
   * preview ao vivo no inline style + folha de simulação, estilo efetivo (base -> estado) e leitura do
   * computed do elemento SEM estado.
   */



  class SessionStoreStatePreview extends SessionStoreRecords {
    /**
     * Atualiza o estado interativo alvo da edição no HUD ('default', 'hover', 'focus', 'active', 'open').
     * Aplica preview em tempo real no elemento conforme a cascata CSS.
     */
    setElementStateTarget(el, target) {
      const record = this.ensureRecord(el);
      record.behaviorContext.activeStateTarget = target;
      this.applyStatePreview(el, target);
      this.emitChange();
    }

    /**
     * Aplica a cascata CSS no inline style do elemento para simulação ao vivo do estado ativo
     * e sincroniza as regras de :hover / :focus / :active na folha de estilo de preview
     * para não destruir o comportamento interativo nativo do componente.
     */
    applyStatePreview(el, target) {
      const record = this.records.get(el);
      if (!record) return;

      // Atribui ID determinístico para escopo da folha dinâmica
      if (typeof el.setAttribute === 'function' && !el.getAttribute('data-ajeito-id')) {
        el.setAttribute('data-ajeito-id', record.id);
      }

      if (target !== 'default') {
        if (typeof el.setAttribute === 'function') {
          el.setAttribute('data-ajeito-state-target', target);
        }
        if (typeof el.removeAttribute === 'function') {
          el.removeAttribute('data-ajeito-editing-base');
        }
      } else {
        if (typeof el.removeAttribute === 'function') {
          el.removeAttribute('data-ajeito-state-target');
        }
        if (typeof el.setAttribute === 'function') {
          el.setAttribute('data-ajeito-editing-base', 'true');
        }
      }

      // Propriedades registradas em qualquer nível da cascata
      const propsToApply = new Set();
      if (record.cascadeDiffs) {
        for (const st of ['default', 'hover', 'focus', 'active', 'open', 'disabled']) {
          const branch = record.cascadeDiffs[st];
          if (branch) {
            for (const k of Object.keys(branch)) {
              propsToApply.add(k);
            }
          }
        }
      }

      // 1. Aplica o nível base (default). Sem diff no base, a propriedade volta ao valor INLINE
      // AUTORAL (ex.: style="color:red" do próprio HTML), nunca a '' (isso apagava o style autoral).
      for (const prop of propsToApply) {
        const baseDiff = record.cascadeDiffs?.default?.[prop];
        if (baseDiff) {
          SessionStoreStatePreview.writeInlinePreview(el, prop, baseDiff);
        } else {
          el.style[prop] = this.getAuthorialInline(el, prop);
        }
      }
      // O background-image:none que o preview de um estado escreve não pode vazar ao voltar ao base
      if (propsToApply.has('backgroundColor') && !propsToApply.has('backgroundImage')) {
        el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
      }

      // 2. Se o estado selecionado for uma pseudo-classe (hover, focus, active, open, disabled), aplica seus overrides subordinados
      if (target !== 'default' && record.cascadeDiffs?.[target]) {
        for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
          SessionStoreStatePreview.writeInlinePreview(el, prop, diff);
        }
        if (record.cascadeDiffs[target]['backgroundColor'] && !record.cascadeDiffs[target]['backgroundImage']) {
          el.style.backgroundImage = 'none';
        }
      }

      // 3. Sincroniza a folha de estilo de simulação dinâmica para preservar :hover e :focus reais
      this.syncDynamicPreviewStylesheet(el, record, target);
    }

    /**
     * Valor inline AUTORAL (style="..." original do HTML/JSX, anterior a qualquer preview do Ajeito)
     * de uma propriedade. '' quando o elemento não tinha essa propriedade inline.
     */
    getAuthorialInline(el, prop) {
      if (typeof document === 'undefined') return '';
      const original = this.originalStyleAttrs.get(el);
      if (!original) return '';
      let probe = this.authorialInlineProbes.get(el);
      if (!probe) {
        probe = document.createElement('div');
        probe.setAttribute('style', original);
        this.authorialInlineProbes.set(el, probe);
      }
      return String((probe.style)[prop] || '');
    }

    /**
     * Solta o preview de estado de um elemento que deixou de ser editado (outro elemento selecionado
     * ou desseleção): reaplica só o nível default, remove os atributos de edição, zera o estado
     * ativo e devolve à folha de preview TODAS as regras de estado (hover/focus reais voltam a
     * funcionar). Sem isso o inline do Hover ficava preso no elemento anterior.
     */
    releaseStatePreview(el) {
      if (!el) return;
      const record = this.records.get(el);
      if (record) {
        if (record.behaviorContext) record.behaviorContext.activeStateTarget = 'default';
        this.applyStatePreview(el, 'default');
      }
      if (typeof el.removeAttribute === 'function') {
        el.removeAttribute('data-ajeito-state-target');
        el.removeAttribute('data-ajeito-editing-base');
      }
      if (record) this.syncDynamicPreviewStylesheet(el, record, 'default');
    }

    /**
     * Escreve o valor do diff no inline do preview. Override do usuário marcado importante (`!bg-red-500`
     * herdado da classe da página) é escrito com prioridade `important`; sem isso a classe `!` da página
     * venceria o inline e a edição não apareceria na tela. Entradas pré-carregadas (valor que a página
     * já tem) e elementos sem `style.setProperty` seguem a atribuição simples.
     */
    static writeInlinePreview(el, prop, diff) {
      const value = SessionStoreStatePreview.toInlinePreviewValue(prop, diff);
      if (
        value &&
        !diff.isPreloaded &&
        SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent) &&
        typeof el.style.setProperty === 'function'
      ) {
        el.style.setProperty(prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), value, 'important');
        return;
      }
      el.style[prop] = value;
    }

    /**
     * Converte tokens internos da cascata em CSS válido para o style inline do preview.
     * `transitionProperty` guarda tokens do Tailwind ("colors", "shadow"); escrevê-los crus gerava
     * `transition-property: colors` (inválido) e `transition` virava `all` (mais amplo que o Tailwind v3).
     */
    static toInlinePreviewValue(prop, diff) {
      const value = diff?.after ?? '';
      if (prop !== 'transitionProperty') return value;
      const intent = (diff.tailwindIntent || '').replace(/^[a-z-]+:/, '');
      const TW_DEFAULT =
        'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter';
      const TW_COLORS = 'color, background-color, border-color, text-decoration-color, fill, stroke';
      if (intent === 'transition') return TW_DEFAULT;
      const v = value.trim().toLowerCase();
      if (v === 'colors') return TW_COLORS;
      if (v === 'shadow') return 'box-shadow';
      return value;
    }

    /**
     * Monta o shorthand `transition` com duração/easing em CADA propriedade da lista.
     * `transition: color, background-color 200ms ease` só anima a última (as demais ficam 0s).
     */
    static buildTransitionShorthand(propList, duration, easing) {
      const props = String(propList || 'all')
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (props.length === 0 || props.includes('none')) return 'none';
      return props.map((p) => `${p} ${duration} ${easing}`).join(', ');
    }

    syncDynamicPreviewStylesheet(el, record, activeTarget = record.behaviorContext?.activeStateTarget || 'default') {
      if (typeof document === 'undefined') return;
      let sheet = document.getElementById('ajeito-preview-sheet');
      if (!sheet) {
        sheet = document.createElement('style');
        sheet.id = 'ajeito-preview-sheet';
        document.head?.appendChild(sheet);
      }

      const id = el.getAttribute ? el.getAttribute('data-ajeito-id') || record.id : record.id;
      // Em edição (atributos de estado presentes) só as regras da aba ativa; solto, todas.
      const isEditing =
        typeof el.getAttribute === 'function' &&
        Boolean(el.getAttribute('data-ajeito-state-target') || el.getAttribute('data-ajeito-editing-base'));
      const css = buildPreviewCss(record, id, activeTarget, isEditing, SessionStoreStatePreview.toInlinePreviewValue);

      const previewMap = (this._previewCssMap = this._previewCssMap || new Map());
      previewMap.set(id, css);

      let fullCss = '';
      for (const r of previewMap.values()) {
        fullCss += r + '\n';
      }
      sheet.textContent = fullCss;
    }

    /**
     * Remove uma sobrescrita específica de um estado subordinado, fazendo a propriedade
     * voltar a herdar o valor da base na cascata CSS.
     */
    removeStateStyleOverride(el, cssProperty, target) {
      const record = this.records.get(el);
      if (!record || !record.cascadeDiffs?.[target]) return;

      delete record.cascadeDiffs[target][cssProperty];
      delete record.styleDiff[`${target}:${cssProperty}`];

      this.resetInlineIfUnused(el, record, cssProperty);
      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
      this.emitChange();
    }

    /**
     * applyStatePreview só itera propriedades que ainda existem na cascata; quando a última
     * ocorrência de `prop` some (override removido ou valor revertido ao original), o inline que o
     * preview escreveu ficava preso. Devolve a propriedade ao valor inline AUTORAL.
     */
    resetInlineIfUnused(el, record, prop) {
      for (const branch of Object.values(record.cascadeDiffs || {})) {
        if (branch && branch[prop]) return;
      }
      el.style[prop] = this.getAuthorialInline(el, prop);
      if (prop === 'backgroundColor') {
        let hasImage = false;
        for (const branch of Object.values(record.cascadeDiffs || {})) {
          if (branch && branch['backgroundImage']) hasImage = true;
        }
        if (!hasImage) el.style.backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
      }
    }

    /**
     * Obtém o estilo efetivo considerando a cascata CSS (Base -> Estado Ativo)
     * e indica se o valor exibido é herdado da base ou sobrescrito no estado.
     */
    getEffectiveStyle(el, cssProperty, target) {
      const record = this.records.get(el);
      // HMR pode ter trocado as classes do elemento: o pré-carregamento é refeito antes de ler
      if (record) this.syncPreloadedClasses(el, record);
      const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';

      // 1. Se estiver em estado pseudo-classe e houver override específico para esse estado
      if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
        const diff = record.cascadeDiffs[activeTarget][cssProperty];
        // `!` na classe do base (bg-red-500!) vence a classe do estado SEM `!` (hover:bg-blue-500):
        // no CSS real o importante ganha de qualquer variante, então o valor efetivo é o do base.
        const baseDiff = record.cascadeDiffs.default?.[cssProperty];
        if (
          diff.isPreloaded &&
          baseDiff &&
          SessionStoreStatePreview.isImportantTailwindIntent(baseDiff.tailwindIntent) &&
          !SessionStoreStatePreview.isImportantTailwindIntent(diff.tailwindIntent)
        ) {
          return {
            value: baseDiff.after,
            isInherited: true,
            tailwindIntent: baseDiff.tailwindIntent,
            isPreloaded: Boolean(baseDiff.isPreloaded),
          };
        }
        return {
          value: diff.after,
          isInherited: false,
          tailwindIntent: diff.tailwindIntent,
          isPreloaded: Boolean(diff.isPreloaded),
        };
      }

      // 2. Herança da Base (default)
      if (record?.cascadeDiffs?.default?.[cssProperty]) {
        const diff = record.cascadeDiffs.default[cssProperty];
        return {
          value: diff.after,
          isInherited: activeTarget !== 'default',
          tailwindIntent: diff.tailwindIntent,
          isPreloaded: Boolean(diff.isPreloaded),
        };
      }

      // 3. Sem diff em nenhum nível: valor do base SEM estado. O computed do próprio elemento
      // refletiria :hover/:focus/:disabled REAIS (cursor sobre o botão) e o preview do Ajeito.
      const val = this.readBaseComputed(el, cssProperty) || el.style[cssProperty] || '';
      return {
        value: val,
        isInherited: activeTarget !== 'default',
      };
    }

    /**
     * Computed style de uma propriedade no elemento SEM nenhum estado (hover/focus/active/disabled)
     * e sem o preview do Ajeito: lê um clone raso (sem data-ajeito-*, sem disabled, com o style
     * inline autoral), invisível (visibility:hidden; position:fixed; pointer-events:none;
     * transition:none), inserido logo após o elemento e removido em seguida. Cacheado por
     * elemento/propriedade (invalida ao mudar class, style original ou largura da janela).
     * Elementos customizados (tag com hífen) não são clonados (o construtor teria efeitos
     * colaterais): nesse caso cai no getComputedStyle do próprio elemento, sem cache.
     * Público para poder ser stubado nos testes.
     */
    readBaseComputed(el, cssProperty) {
      const cls = typeof el.className === 'string' ? el.className : '';
      const original = this.originalStyleAttrs.get(el) ?? '';
      const width = typeof window !== 'undefined' ? window.innerWidth : 0;
      const key = cls + '|' + original + '|' + width;
      let entry = this.baseComputedCache.get(el);
      if (!entry || entry.key !== key) {
        entry = { key, values: {} };
        this.baseComputedCache.set(el, entry);
      }
      if (Object.prototype.hasOwnProperty.call(entry.values, cssProperty)) {
        return entry.values[cssProperty];
      }
      const fromClone = this.readComputedOnCleanClone(el, cssProperty);
      if (fromClone !== null) {
        entry.values[cssProperty] = fromClone;
        return fromClone;
      }
      return typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? String((window.getComputedStyle(el))[cssProperty] || '')
        : '';
    }

    readComputedOnCleanClone(el, cssProperty) {
      if (
        typeof document === 'undefined' ||
        typeof window === 'undefined' ||
        typeof window.getComputedStyle !== 'function' ||
        typeof el.cloneNode !== 'function' ||
        !el.parentNode ||
        el.isConnected === false ||
        String(el.tagName || '').includes('-')
      ) {
        return null;
      }
      let clone = null;
      try {
        clone = el.cloneNode(false);
        for (const attr of [
          'data-ajeito-id',
          'data-ajeito-state-target',
          'data-ajeito-editing-base',
          'disabled',
          'aria-disabled',
          'data-disabled',
        ]) {
          clone.removeAttribute(attr);
        }
        const authorial = this.originalStyleAttrs.has(el)
          ? this.originalStyleAttrs.get(el) || ''
          : (typeof el.getAttribute === 'function' && el.getAttribute('style')) || '';
        const separator = authorial.trim() && !authorial.trim().endsWith(';') ? ';' : '';
        clone.setAttribute(
          'style',
          authorial +
            separator +
            'visibility:hidden !important;position:fixed !important;pointer-events:none !important;transition:none !important;animation:none !important;'
        );
        el.parentNode.insertBefore(clone, el.nextSibling);
        return String((window.getComputedStyle(clone))[cssProperty] || '');
      } catch {
        return null;
      } finally {
        if (clone) {
          if (typeof clone.remove === 'function') clone.remove();
          else clone.parentNode?.removeChild(clone);
        }
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/color-scheme.ts
  // ============================================================================

  /**
   * Ajeito — Tema de cor ativo da página (`core/color-scheme.ts`).
   *
   * Lacuna coberta: editar uma cor com a página em tema escuro gravava a intenção como BASE
   * (`bg-slate-900`), o que, aplicado no código, sobrescreve o tema claro. Agora:
   *  - o tema ativo é detectado (`html.dark`/`body.dark`, `data-theme|data-mode|data-color-scheme`,
   *    `style.colorScheme` do <html>, e por último `prefers-color-scheme`);
   *  - se o projeto usa a variante `dark:` do Tailwind (há classes `dark:` no DOM), a intenção de cor
   *    editada no escuro recebe o prefixo `dark:` (`dark:bg-slate-900`, `dark:hover:bg-x`);
   *  - o diff ganha `colorScheme: 'dark'` (campo opcional; no tema claro nada muda no payload).
   * Sem dependências de módulo: testável com objetos falsos.
   */



  const THEME_ATTRS = ['data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'];

  /** Propriedades de cor em que o tema escuro muda a intenção. Espaçamento/tamanho não dependem do tema. */
  const COLOR_PROPERTIES = new Set([
    'color',
    'backgroundColor',
    'borderColor',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'outlineColor',
    'textDecorationColor',
    'caretColor',
    'accentColor',
    'fill',
    'stroke',
  ]);

  function isColorProperty(cssProperty) {
    return COLOR_PROPERTIES.has(cssProperty);
  }

  function schemeFromToken(value) {
    const v = String(value || '').toLowerCase();
    if (!v) return null;
    const hasDark = /\bdark\b/.test(v);
    const hasLight = /\blight\b/.test(v);
    if (hasDark && hasLight) return null; // "light dark": ambos suportados, não diz qual está ativo
    if (hasDark) return 'dark';
    if (/\blight\b/.test(v)) return 'light';
    return null;
  }

  /** Detecta o tema ativo. Sinais explícitos do DOM vencem a preferência do sistema. */
  function detectColorScheme(doc, win) {
    let usesDarkVariant = false;
    try {
      usesDarkVariant = Boolean(doc?.querySelector?.('[class*="dark:"]'));
    } catch {}

    const nodes = [doc?.documentElement, doc?.body].filter(Boolean);

    for (const node of nodes) {
      try {
        if (node.classList?.contains('dark')) return { scheme: 'dark', source: 'class', usesDarkVariant };
        if (node.classList?.contains('light')) return { scheme: 'light', source: 'class', usesDarkVariant };
      } catch {}
    }
    for (const node of nodes) {
      for (const attr of THEME_ATTRS) {
        const s = schemeFromToken(node.getAttribute?.(attr));
        if (s) return { scheme: s, source: 'attribute', usesDarkVariant };
      }
    }
    const styleScheme = schemeFromToken(doc?.documentElement?.style?.colorScheme);
    if (styleScheme) {
      return { scheme: styleScheme, source: 'style', usesDarkVariant };
    }
    try {
      if (win?.matchMedia?.('(prefers-color-scheme: dark)')?.matches) {
        return { scheme: 'dark', source: 'media', usesDarkVariant };
      }
    } catch {}
    return { scheme: 'light', source: 'default', usesDarkVariant };
  }

  /** true se a intenção já carrega a variante `dark:` em qualquer posição das variantes. */
  function hasDarkVariant(intent) {
    const parts = String(intent || '').split(':');
    return parts.slice(0, -1).includes('dark');
  }

  /** Prefixa `dark:` na intenção (antes das demais variantes), sem duplicar. Vazio fica vazio. */
  function withDarkVariant(intent) {
    if (!intent) return intent;
    return hasDarkVariant(intent) ? intent : `dark:${intent}`;
  }

  /**
   * Decide como gravar uma edição de cor conforme o tema. Devolve `colorScheme` só no escuro (payload do
   * tema claro fica idêntico ao anterior) e a intenção ajustada.
   */
  function resolveSchemeForEdit(cssProperty, intent, detection) {
    if (detection.scheme !== 'dark' || !isColorProperty(cssProperty)) {
      return { tailwindIntent: intent };
    }
    return {
      colorScheme: 'dark',
      tailwindIntent: intent && detection.usesDarkVariant ? withDarkVariant(intent) : intent,
    };
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/style-records.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (edição de estilo): `recordStyleChange` (diff Tailwind, cascata, geometria,
   * efeitos automáticos, contraste, undo) e registros de âncora, grid-span e trava de proporção.
   */




  class SessionStoreStyleRecords extends SessionStoreStatePreview {
    /** Tema ativo da página (document/window reais); fora do navegador, claro. */
    static detectPageColorScheme() {
      try {
        if (typeof document === 'undefined') return { scheme: 'light', source: 'default', usesDarkVariant: false };
        return detectColorScheme(document, typeof window !== 'undefined' ? window : undefined);
      } catch {
        return { scheme: 'light', source: 'default', usesDarkVariant: false };
      }
    }

    /**
     * Aplica e registra uma mutação de estilo CSS no elemento, calculando contraste WCAG
     * sempre que cores forem alteradas e preservando a flag `exactValueRequested`.
     */
    recordStyleChange(el, cssProperty, newValue, options = {}) {
      // Alvo ausente ou removido do DOM (evento tardio de um controle cujo elemento já saiu da tela):
      // não há o que pintar, e gravar criaria um record fantasma (e undo) para um nó morto.
      if (!el || !el.style || el.isConnected === false) return;

      const previousInline = el.style[cssProperty] || '';

      const record = this.ensureRecord(el);
      // Snapshots para o undo reverter TUDO que esta mutação causa (flags, geometria, efeitos auto).
      const flagsBefore = [...record.canvasActions];
      const geometryKey =
        cssProperty === 'width' ? 'width' : cssProperty === 'height' || cssProperty === 'minHeight' ? 'height' : undefined;
      const previousGeometryEntry = geometryKey ? record.geometryDiff?.[geometryKey] : undefined;
      const autoInline = {};
      const autoStyleDiffKeys = [];
      // Valor do base SEM estado (clone limpo): o computed real refletiria :hover/:focus sob o cursor
      const computedBefore = this.readBaseComputed(el, cssProperty);
      const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';
      // No estado base o diff pode ser o PRÉ-CARREGADO das classes (só em cascadeDiffs.default)
      const existingDiff =
        stateTarget === 'default'
          ? record.styleDiff[cssProperty] || record.cascadeDiffs?.default?.[cssProperty]
          : record.cascadeDiffs?.[stateTarget]?.[cssProperty];
      // Tema escuro ativo + propriedade de cor: a intenção vira `dark:` (se o projeto usa a variante) e o
      // diff ganha `colorScheme: 'dark'`. No tema claro (ou fora de cor) nada muda.
      const schemeDetection = isColorProperty(cssProperty) ? SessionStoreStyleRecords.detectPageColorScheme() : null;
      const isDarkEdit = schemeDetection?.scheme === 'dark';
      const callerIntent =
        options.tailwindIntent && schemeDetection
          ? resolveSchemeForEdit(cssProperty, options.tailwindIntent, schemeDetection).tailwindIntent
          : options.tailwindIntent;

      // Mesma guarda de no-op abaixo, para a edição no escuro: compara com a intenção já com `dark:`.
      if (
        isDarkEdit &&
        !this.isPerformingRedo &&
        existingDiff &&
        !existingDiff.isPreloaded &&
        existingDiff.colorScheme === 'dark' &&
        existingDiff.after === newValue &&
        (!callerIntent || callerIntent === existingDiff.tailwindIntent)
      ) {
        return;
      }

      // No-op: mesmo valor já registrado (ex.: 'input' + 'change' do mesmo campo numérico).
      // Sem esta guarda, cada edição digitada empilhava 2 entradas iguais e exigia 2× Ctrl+Z.
      if (
        !this.isPerformingRedo &&
        existingDiff &&
        !existingDiff.isPreloaded &&
        existingDiff.after === newValue &&
        (!options.tailwindIntent || options.tailwindIntent === existingDiff.tailwindIntent)
      ) {
        return;
      }
      // No-op sem diff anterior: valor pedido idêntico ao computado atual (ex.: backgroundImage
      // "none → none" ao escolher cor sólida). Só no estado base, para não perder overrides de estado.
      if (
        !this.isPerformingRedo &&
        !existingDiff &&
        stateTarget === 'default' &&
        typeof newValue === 'string' &&
        newValue.trim() !== '' &&
        newValue.trim() === String(computedBefore || '').trim()
      ) {
        return;
      }

      // No-op: valor pedido idêntico ao que a classe do base já define (diff pré-carregado).
      // No tema escuro não vale: o pré-carregado é a classe BASE (clara); `dark:` são ignoradas no preload.
      if (
        !this.isPerformingRedo &&
        !isDarkEdit &&
        stateTarget === 'default' &&
        existingDiff?.isPreloaded &&
        typeof newValue === 'string' &&
        newValue.trim() === String(existingDiff.after ?? '').trim()
      ) {
        return;
      }

      // Em estado subordinado sem diff próprio, o "antes" é o valor efetivo do base (diff default).
      const baseDiffForBefore = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty] : undefined;
      const originalBefore = existingDiff
        ? existingDiff.before
        : baseDiffForBefore?.after || computedBefore || previousInline;

      record.cascadeDiffs = record.cascadeDiffs || {};
      record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

      const detectedToken =
        options.tokenName ||
        ((cssProperty === 'backgroundColor' || cssProperty === 'color' || cssProperty === 'borderColor') &&
        newValue.startsWith('#')
          ? SessionStoreTailwind.findTailwindToken(newValue, cssProperty)?.token
          : undefined);

      const isExact =
        options.exactValueRequested ??
        (this.designFidelity === 'exact-pixel' || (detectedToken ? false : SessionStoreTailwind.isNonGridPixelValue(newValue)));

      const primaryRole = record.componentStack[0]?.atomicRole || 'atom';
      // Cor que corresponde a um token oficial da paleta: a intenção é a classe do token
      // (ex.: bg-violet-950), não o valor arbitrário bg-[#2e1065].
      const TOKEN_PREFIX = { backgroundColor: 'bg', color: 'text', borderColor: 'border' };
      const tokenIntent =
        !options.tailwindIntent && detectedToken && TOKEN_PREFIX[cssProperty]
          ? `${TOKEN_PREFIX[cssProperty]}-${detectedToken}`
          : undefined;
      let twIntent =
        options.tailwindIntent ||
        tokenIntent ||
        SessionStoreTailwind.inferTailwindIntent(cssProperty, newValue, stateTarget, { atomicRole: primaryRole });

      // `inferTailwindIntent` já devolve a variante do estado (`open` => `data-[state=open]:`); só prefixa o
      // que ainda não carrega a variante (intenções do chamador), senão saía `open:data-[state=open]:...`.
      const stateVariantPrefixes = stateTarget === 'open' ? ['open:', 'data-[state=open]:'] : [`${stateTarget}:`];
      if (twIntent && stateTarget !== 'default' && !stateVariantPrefixes.some((pre) => twIntent.startsWith(pre))) {
        twIntent = `${stateTarget}:${twIntent}`;
      }

      // A classe que o usuário está substituindo era importante (`!bg-red-500`, `hover:p-4!`), ou o
      // estado edita uma propriedade cujo base é importante (que venceria o estado): a nova intenção
      // gerada herda o `!`, senão a mudança não teria efeito no código. Intenção dada pelo chamador
      // (options.tailwindIntent) nunca é alterada.
      if (twIntent && !options.tailwindIntent) {
        const baseIntent = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty]?.tailwindIntent : undefined;
        if (
          SessionStoreTailwind.isImportantTailwindIntent(existingDiff?.tailwindIntent) ||
          SessionStoreTailwind.isImportantTailwindIntent(baseIntent)
        ) {
          twIntent = SessionStoreTailwind.markTailwindImportant(twIntent);
        }
      }

      // Variante `dark:` por último (fica à frente das variantes de estado: `dark:hover:bg-x`).
      if (schemeDetection && isDarkEdit) {
        twIntent = resolveSchemeForEdit(cssProperty, twIntent, schemeDetection).tailwindIntent;
      }

      const diffEntry = {
        before: originalBefore,
        after: newValue,
        tailwindIntent: twIntent,
        tokenName: detectedToken,
        exactValueRequested: isExact,
        stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
        inheritedFromBase: false,
        isPreloaded: false,
        ...(isDarkEdit ? { colorScheme: 'dark'} : {}),
      };

      // Voltou manualmente ao valor ORIGINAL (16px→20px→16px): não há mudança a reportar. A entrada
      // before===after ia ao payload; remove o diff (o undo continua podendo restaurar o anterior).
      const isRevert =
        Boolean(existingDiff) &&
        !existingDiff.isPreloaded &&
        String(newValue ?? '').trim() === String(existingDiff.before ?? '').trim();

      if (isRevert) {
        delete record.cascadeDiffs[stateTarget][cssProperty];
        delete record.styleDiff[stateTarget === 'default' ? cssProperty : `${stateTarget}:${cssProperty}`];
        this.resetInlineIfUnused(el, record, cssProperty);
      } else {
        // Salva no ramo correspondente da cascata CSS
        record.cascadeDiffs[stateTarget][cssProperty] = diffEntry;

        // Preserva compatibilidade e acessibilidade direta em styleDiff
        if (stateTarget === 'default') {
          record.styleDiff[cssProperty] = diffEntry;
        } else {
          record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
        }
      }

      // Coordena transições no inline style para pré-visualização ao vivo
      if (['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'transition'].includes(cssProperty)) {
        try {
          const propDiff = record.cascadeDiffs?.[stateTarget]?.transitionProperty || record.cascadeDiffs?.default?.transitionProperty;
          const prop = propDiff ? SessionStoreStatePreview.toInlinePreviewValue('transitionProperty', propDiff) : 'all';
          const dur = record.cascadeDiffs?.[stateTarget]?.transitionDuration?.after || record.cascadeDiffs?.default?.transitionDuration?.after || '200ms';
          const ease = record.cascadeDiffs?.[stateTarget]?.transitionTimingFunction?.after || record.cascadeDiffs?.default?.transitionTimingFunction?.after || 'ease-in-out';
          el.style.transition = SessionStoreStatePreview.buildTransitionShorthand(prop, dur, ease);
        } catch {}
      }

      // Se o elemento for display: inline e estiver recebendo padding/margin/width/height/minHeight,
      // converte para inline-block para que a edição manual tenha impacto visual real imediato
      if (
        !isRevert &&
        ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height', 'minHeight'].includes(cssProperty) &&
        typeof window !== 'undefined' &&
        typeof window.getComputedStyle === 'function'
      ) {
        try {
          const compDisplay = window.getComputedStyle(el).display;
          if (compDisplay === 'inline') {
            autoInline.display = el.style.display || '';
            el.style.display = 'inline-block';
          }
        } catch {}
      }

      // Se estiver definindo borderWidth > 0, garante borderStyle: solid caso não haja
      if (!isRevert && cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
        if (!record.cascadeDiffs[stateTarget]?.borderStyle && !el.style.borderStyle) {
          autoInline.borderStyle = '';
          el.style.borderStyle = 'solid';
        }
      }

      // Guarda de overflow-hidden: ao aplicar border-radius em elementos containers com filhos,
      // garante overflow: hidden para evitar que elementos filhos vazem nos cantos arredondados
      const isRadiusProperty = [
        'borderRadius',
        'borderTopLeftRadius',
        'borderTopRightRadius',
        'borderBottomRightRadius',
        'borderBottomLeftRadius',
      ].includes(cssProperty);

      if (
        !isRevert &&
        isRadiusProperty &&
        newValue !== '0px' &&
        newValue !== '0' &&
        typeof window !== 'undefined' &&
        typeof window.getComputedStyle === 'function' &&
        el.children &&
        el.children.length > 0
      ) {
        try {
          const comp = window.getComputedStyle(el);
          if (comp.overflow === 'visible' && !el.style.overflow) {
            autoInline.overflow = '';
            el.style.overflow = 'hidden';
            if (!record.styleDiff.overflow) {
              record.styleDiff.overflow = {
                before: comp.overflow,
                after: 'hidden',
                tailwindIntent: 'overflow-hidden',
                stateTarget,
              };
              autoStyleDiffKeys.push('overflow');
            }
          }
        } catch {}
      }

      // Aplica o preview no DOM de acordo com o estado ativo
      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);

      if (!isRevert) this.addActionFlag(record, options.actionType || 'style-changed');

      if (isRevert) {
        // Reverteu ao original: a geometria derivada e as flags acompanham o diff removido
        const siblingProp = cssProperty === 'height' ? 'minHeight' : cssProperty === 'minHeight' ? 'height' : null;
        if (geometryKey && record.geometryDiff && !(siblingProp && record.styleDiff[siblingProp])) {
          delete record.geometryDiff[geometryKey];
          if (Object.keys(record.geometryDiff).length === 0) delete record.geometryDiff;
        }
        if (Object.keys(record.styleDiff).length === 0) {
          record.canvasActions = record.canvasActions.filter((a) => a !== 'style-changed');
        }
        const g = record.geometryDiff;
        if (
          geometryKey &&
          (!g || (!g.width && !g.height && !g.anchorCompensation)) &&
          !record.styleDiff.gridColumn &&
          !record.styleDiff.gridRow
        ) {
          record.canvasActions = record.canvasActions.filter((a) => a !== 'resized');
        }
      } else if (cssProperty === 'width' || cssProperty === 'height' || cssProperty === 'minHeight') {
        // Se mudou largura ou altura/minHeight, sincroniza também em geometryDiff
        record.geometryDiff = record.geometryDiff || {};
        const numMatch = newValue.match(/^(\d+(?:\.\d+)?)px$/);
        const px = numMatch ? parseFloat(numMatch[1]) : 0;

        if (cssProperty === 'width') {
          const parentW = el.parentElement?.getBoundingClientRect().width || 0;
          const elW = el.getBoundingClientRect().width;
          const isResponsiveGuardApplied = px > 340 && primaryRole !== 'atom';
          record.geometryDiff.width = {
            before: originalBefore,
            after: newValue,
            matchesParentWidth: parentW > 0 && Math.abs(parentW - elW) <= 4,
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
            anchorCompensated: options.anchorCompensated,
            responsiveGuard: options.responsiveGuard || (isResponsiveGuardApplied ? {
              applied: true,
              guardType: 'max-width',
              breakpointSafe: true,
              warningNote: 'Largura > 340px adaptada para fluidez responsiva (w-full max-w-*)',
            } : undefined),
          };
        } else {
          const isMinHeightGuard = (cssProperty === 'minHeight' || primaryRole !== 'atom');
          record.geometryDiff.height = {
            before: originalBefore,
            after: newValue,
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
            anchorCompensated: options.anchorCompensated,
            responsiveGuard: options.responsiveGuard || (isMinHeightGuard ? {
              applied: true,
              guardType: 'min-height',
              breakpointSafe: true,
              warningNote: 'Altura adaptada para min-height prevenindo corte de conteúdo (overflow)',
            } : undefined),
          };
        }
        this.addActionFlag(record, 'resized');
      }

      // Sempre recalcula o contraste WCAG para manter o badge de acessibilidade atualizado
      record.accessibilityCheck = this.computeContrast(el);

      this.undoStack.push({
        element: el,
        selectorPath: buildDeterministicSelector(el),
        type: 'style',
        cssProperty,
        previousInlineValue: previousInline,
        newValue,
        previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
        styleOptions: { ...options, stateTarget },
        ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
        geometryKey,
        previousGeometryEntry,
        autoInline: Object.keys(autoInline).length > 0 ? autoInline : undefined,
        autoStyleDiffKeys: autoStyleDiffKeys.length > 0 ? autoStyleDiffKeys : undefined,
      });

      if (!this.isPerformingRedo) {
        this.redoStack = [];
      }

      this.persistToLocalStorage();
      this.emitChange();
    }

    /**
     * Registra compensação de âncora nos eixos Oeste (W) e/ou Norte (N) para garantir
     * que os cantos opostos (Leste e Sul) permaneçam travados na tela durante o redimensionamento.
     */
    recordAnchorCompensation(el, deltaX, deltaY, axes, method = 'margin') {
      const record = this.ensureRecord(el);
      record.geometryDiff = record.geometryDiff || {};
      record.geometryDiff.anchorCompensation = {
        deltaX,
        deltaY,
        axes,
        method,
      };
      this.addActionFlag(record, 'resized');
      this.emitChange();
    }

    /**
     * Registra alteração de colunas/linhas em container CSS Grid (col-span-*, row-span-*).
     */
    recordGridSpan(el, type, span, totalTracks, options = {}) {
      const cssPropName = type === 'column' ? 'gridColumn' : 'gridRow';
      // Span inalterado (1 coluna em item "auto", sem diff anterior): não é mudança.
      // Antes gravava "gridColumn auto → auto" / "col-auto" no payload.
      {
        const existing = this.records.get(el)?.styleDiff?.[cssPropName];
        const computedVal =
          typeof window !== 'undefined' ? String((window.getComputedStyle(el))[cssPropName] || '') : '';
        if (!existing && span === 1 && /^auto(\s*\/\s*auto)?$/.test(computedVal.trim())) {
          return;
        }
      }
      const record = this.ensureRecord(el);
      record.geometryDiff = record.geometryDiff || {};
      const tailwindIntent =
        type === 'column'
          ? span >= totalTracks
            ? 'col-span-full'
            : span === 1
              ? 'col-auto'
              : `col-span-${span}`
          : span >= totalTracks
            ? 'row-span-full'
            : span === 1
              ? 'row-auto'
              : `row-span-${span}`;

      record.geometryDiff.gridSpan = {
        type,
        span,
        totalTracks,
        tailwindIntent,
      };

      const cssProp = type === 'column' ? 'gridColumn' : 'gridRow';
      const cssVal = span >= totalTracks ? '1 / -1' : span === 1 ? 'auto' : `span ${span}`;
      this.recordStyleChange(el, cssProp, cssVal, {
        actionType: 'resized',
        exactValueRequested: options.exactValueRequested ?? false,
        tailwindIntent,
      });
    }

    /**
     * Registra se o elemento foi redimensionado com trava de proporção ativa.
     */
    recordAspectRatioLocked(el, locked) {
      const record = this.ensureRecord(el);
      record.geometryDiff = record.geometryDiff || {};
      record.geometryDiff.aspectRatioLocked = locked;
      this.emitChange();
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/text-layout-records.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (texto e layout): edição de texto inline, nudge de posição, animação FLIP e
   * reordenação de irmãos no DOM (com `layoutAction` para o agente).
   */



  class SessionStoreTextLayoutRecords extends SessionStoreStyleRecords {
    /**
     * Registra edição de texto inline (`dblclick`), com suporte à preservação cirúrgica de nós filhos
     * (ícones JSX, badges e slots), detecção de interpolações dinâmicas e formatação rich-text.
     */
    recordTextChange(el, originalText, newText, details) {
      if (originalText === newText && (details?.originalHtml === undefined || details.originalHtml === details.currentHtml)) {
        return;
      }
      const record = this.ensureRecord(el);
      const existing = record.textDiff;
      const flagsBefore = [...record.canvasActions];
      const hasPreserved = Boolean(details?.preservedChildren && details.preservedChildren.length > 0);
      const hasInterp = Boolean(details?.hasInterpolations);

      let suggested = details?.suggestedReplacement;
      if (!suggested) {
        if (hasPreserved) {
          const firstIcon = details?.preservedChildren?.find((c) => c.type === 'icon');
          const iconName = firstIcon?.fiberComponentName || (firstIcon?.tagName ? `<${firstIcon.tagName} />` : 'ícone filho');
          suggested = `Substitua cirurgicamente apenas o nó de texto '${originalText.trim()}' por '${newText.trim()}', preservando o ${iconName} e a integridade de tags JSX filhas.`;
        } else if (hasInterp) {
          suggested = `Preserve as interpolações dinâmicas JSX ({...}) intactas, substituindo apenas a parte estática do texto '${originalText.trim()}' por '${newText.trim()}'.`;
        } else {
          suggested = `Substitua o texto '${originalText.trim()}' por '${newText.trim()}'.`;
        }
      }

      // Voltou ao texto ORIGINAL (a→b→a): nada a reportar. O undo ainda restaura o textDiff anterior.
      const revertsToOriginal =
        Boolean(existing?.changed) &&
        existing.original === newText &&
        (existing.originalHtml === undefined || details?.currentHtml === undefined || existing.originalHtml === details.currentHtml);

      if (revertsToOriginal) {
        delete record.textDiff;
        record.canvasActions = record.canvasActions.filter((a) => a !== 'text-edited');
        this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
        return;
      }

      record.textDiff = {
        changed: true,
        original: existing ? existing.original : originalText,
        current: newText,
        originalHtml: existing?.originalHtml ?? details?.originalHtml,
        currentHtml: details?.currentHtml,
        hasPreservedChildren: hasPreserved,
        preservedChildren: details?.preservedChildren || existing?.preservedChildren || [],
        hasInterpolations: hasInterp,
        interpolationHints: details?.interpolationHints || existing?.interpolationHints || [],
        richTextTags: details?.richTextTags || existing?.richTextTags || [],
        suggestedReplacement: suggested,
      };

      // Quando o usuário edita o texto de um card em lista, o padrão natural é apenas aquele card
      if (record.listContext.isLikelyListItem) {
        record.listContext.listScope = 'single-item';
      }
      this.addActionFlag(record, 'text-edited');

      this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
    }

    pushTextUndo(el, record, previousTextDiff, flagsBefore, originalText, newText, details) {
      this.undoStack.push({
        element: el,
        selectorPath: buildDeterministicSelector(el),
        type: 'text',
        previousText: originalText,
        newText,
        previousHtml: details?.originalHtml,
        newHtml: details?.currentHtml,
        textDetails: details,
        previousTextDiff,
        ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
      });

      if (!this.isPerformingRedo) {
        this.redoStack = [];
      }

      this.persistToLocalStorage();
      this.emitChange();
    }

    /**
     * Registra deslocamento visual (Nudge por arraste com Alt ou setas do teclado)
     * com tradução arquitetural inteligente para auto-margin (ml-auto, mt-auto),
     * gap no container pai (gap-*, gap-x-*, gap-y-*) ou margem pontual (mt-*, ml-*).
     */
    recordNudgeOffset(el, deltaX, deltaY, exactValueRequested, override) {
      const record = this.ensureRecord(el);
      record.geometryDiff = record.geometryDiff || {};

      // O deslocamento reportado é o TOTAL acumulado em relação às margens originais (styleDiff),
      // não só o delta da última tecla/arraste. Antes, 2× → (1px cada) virava "ml-[1px]" e um nudge
      // vertical seguinte apagava o eixo X da sugestão.
      if (!override) {
        const totalFromDiff = (prop, fallback) => {
          const d = record.styleDiff[prop];
          if (!d || !/px$/.test(String(d.after)) || !/px$/.test(String(d.before))) return fallback;
          const a = parseFloat(d.after);
          const b = parseFloat(d.before);
          return Number.isFinite(a) && Number.isFinite(b) ? a - b : fallback;
        };
        deltaX = totalFromDiff('marginLeft', deltaX);
        deltaY = totalFromDiff('marginTop', deltaY);
      }

      const toTw = (prefix, px) => {
        if (px === 0) return '';
        const unit = px / 4;
        return Number.isInteger(unit) && unit > 0 ? `${prefix}-${unit}` : `${prefix}-[${px}px]`;
      };

      let layoutTranslation = override?.layoutTranslation || 'margin';
      let suggestedCss = override?.suggestedCss;
      let suggestedParentCss = override?.suggestedParentCss;
      let autoMarginDirection = override?.autoMarginDirection;
      let gapValuePx = override?.gapValuePx;

      const parent = el.parentElement;
      if (!override?.layoutTranslation && parent && parent !== document.body) {
        const parentComputed = window.getComputedStyle(parent);
        const isFlex = parentComputed.display.includes('flex');
        const isGrid = parentComputed.display.includes('grid');
        const flexDir = parentComputed.flexDirection;
        const isRow = isGrid || (isFlex && !flexDir.startsWith('column'));
        const isColumn = isFlex && flexDir.startsWith('column');

        const siblings = Array.from(parent.children).filter(
          (c) => c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root'
        );

        const elRect = el.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();

        // 1. Árvore de Decisão: Empurrão de Extremidade (Auto-Margin)
        if (isFlex) {
          if (isRow && deltaX > 0) {
            const padRight = parseFloat(parentComputed.paddingRight || '0') || 0;
            const distRight = parentRect.right - elRect.right - padRight;
            if (distRight <= 24 && deltaX >= 16) {
              layoutTranslation = 'auto-margin';
              autoMarginDirection = 'left';
              suggestedCss = 'ml-auto';
            }
          } else if (isRow && deltaX < 0) {
            const padLeft = parseFloat(parentComputed.paddingLeft || '0') || 0;
            const distLeft = elRect.left - parentRect.left - padLeft;
            if (distLeft <= 24 && deltaX <= -16) {
              layoutTranslation = 'auto-margin';
              autoMarginDirection = 'right';
              suggestedCss = 'mr-auto';
            }
          } else if (isColumn && deltaY > 0) {
            const padBottom = parseFloat(parentComputed.paddingBottom || '0') || 0;
            const distBottom = parentRect.bottom - elRect.bottom - padBottom;
            if (distBottom <= 24 && deltaY >= 16) {
              layoutTranslation = 'auto-margin';
              autoMarginDirection = 'top';
              suggestedCss = 'mt-auto';
            }
          } else if (isColumn && deltaY < 0) {
            const padTop = parseFloat(parentComputed.paddingTop || '0') || 0;
            const distTop = elRect.top - parentRect.top - padTop;
            if (distTop <= 24 && deltaY <= -16) {
              layoutTranslation = 'auto-margin';
              autoMarginDirection = 'bottom';
              suggestedCss = 'mb-auto';
            }
          }
        }

        // 2. Árvore de Decisão: Afastamento entre Irmãos (Gap)
        if (layoutTranslation === 'margin' && (isFlex || isGrid) && siblings.length >= 1) {
          if (isRow && Math.abs(deltaX) >= 4) {
            const curGap = parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;
            const snap = (v) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
            const nextGap = Math.max(0, snap(curGap + Math.abs(deltaX)));
            const unit = nextGap / 4;
            const cls = Number.isInteger(unit) && unit > 0
              ? (isGrid ? `gap-${unit}` : `gap-x-${unit}`)
              : (isGrid ? `gap-[${nextGap}px]` : `gap-x-[${nextGap}px]`);
            layoutTranslation = 'gap';
            gapValuePx = nextGap;
            suggestedParentCss = cls;
            suggestedCss = cls;
          } else if (isColumn && Math.abs(deltaY) >= 4) {
            const curGap = parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
            const snap = (v) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
            const nextGap = Math.max(0, snap(curGap + Math.abs(deltaY)));
            const unit = nextGap / 4;
            const cls = Number.isInteger(unit) && unit > 0
              ? `gap-y-${unit}`
              : `gap-y-[${nextGap}px]`;
            layoutTranslation = 'gap';
            gapValuePx = nextGap;
            suggestedParentCss = cls;
            suggestedCss = cls;
          }
        }
      }

      if (!suggestedCss) {
        suggestedCss = [toTw('mt', Math.round(deltaY)), toTw('ml', Math.round(deltaX))]
          .filter(Boolean)
          .join(' ') || 'mt-0';
      }

      const nudgeResult = {
        deltaX: Math.round(deltaX),
        deltaY: Math.round(deltaY),
        suggestedCss,
        exactValueRequested,
        layoutTranslation,
        suggestedParentCss,
        autoMarginDirection,
        gapValuePx,
      };

      record.geometryDiff.nudgeOffset = nudgeResult;
      this.addActionFlag(record, 'drag-nudged');
      // Persiste também a sugestão de nudge (antes o localStorage ficava um passo atrás).
      this.persistToLocalStorage();
      this.emitChange();
      return nudgeResult;
    }

    static flipAnimations = new WeakMap();

    /** Anima os deslocamentos visuais dos irmãos após uma mutação de layout. */
    static async animateFlip(container, mutateFn, duration = 260) {
      if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        mutateFn();
        return;
      }

      const firstRects = new Map();
      for (const child of Array.from(container.children)) {
        if (child instanceof HTMLElement && child.id !== 'ajeito-root' && typeof child.animate === 'function') {
          firstRects.set(child, child.getBoundingClientRect());
        }
      }

      const active = SessionStoreTextLayoutRecords.flipAnimations;
      // Mede a posição visível antes de cancelar o movimento anterior (ex.: undo durante a animação).
      for (const child of firstRects.keys()) active.get(child)?.cancel();
      mutateFn();

      const finished = [];
      const offsets = Array.from(firstRects, ([child, first]) => {
        const last = child.getBoundingClientRect();
        return { child, dx: first.left - last.left, dy: first.top - last.top };
      });
      for (const { child, dx, dy } of offsets) {
        if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) continue;
        // A translação soma à do app e termina sem escrever no atributo style dos elementos.
        const animation = child.animate(
          [{ translate: `${dx}px ${dy}px`, composite: 'add' }, { translate: '0px 0px', composite: 'add' }],
          { duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        );
        active.set(child, animation);
        finished.push(animation.finished.catch(() => {}).then(() => {
          if (active.get(child) === animation) active.delete(child);
        }));
      }
      await Promise.all(finished);
    }

    /**
     * Reordena fisicamente o elemento no DOM dentro do container pai com animação fluida FLIP,
     * detecta se é uma iteração de lista .map() (inclusive chaves do React Fiber)
     * e grava layoutAction estruturado para o Agente reordenar o JSX ou o array correspondente.
     */
    recordReorderInParent(el, parent, previousIndex, newIndex) {
      if (previousIndex === newIndex) return;
      const previousSibling = el.nextSibling;
      const siblings = Array.from(parent.children).filter(
        (c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );
      const targetSibling = siblings[newIndex];
      if (!targetSibling) return;
      // Posição serializável do irmão seguinte (entre os filhos, sem o próprio el); -1 = era o último
      const elPos = siblings.indexOf(el);
      const previousSiblingIndex = elPos >= 0 ? (elPos < siblings.length - 1 ? elPos : -1) : undefined;

      // Detecção de lista (.map() / v-for / React Fiber)
      const listCtx = SelectionEngine.detectListContext(el);
      const fiber = findReactFiberOnElement(el);
      const itemKey = fiber && fiber.key != null ? String(fiber.key) : null;
      const siblingKeys = siblings.map((s) => {
        const fib = findReactFiberOnElement(s);
        return fib && fib.key != null ? String(fib.key) : null;
      });
      const hasAnyKeys = siblingKeys.some((k) => k !== null);
      const isMapList = listCtx.isLikelyListItem || hasAnyKeys;

      const record = this.ensureRecord(el);
      const previousLayoutAction = record.layoutAction;
      if (!this.originalChildOrders.has(parent)) {
        this.originalChildOrders.set(parent, Array.from(parent.childNodes));
      }

      // Mutação DOM sob Animação Fluida FLIP
      SessionStoreTextLayoutRecords.animateFlip(parent, () => {
        if (newIndex > previousIndex) {
          parent.insertBefore(el, targetSibling.nextSibling);
        } else {
          parent.insertBefore(el, targetSibling);
        }
      });

      const flagsBefore = [...record.canvasActions];
      record.layoutAction = {
        type: 'reorder-in-parent',
        previousIndex,
        newIndex,
        parentSelector: buildDeterministicSelector(parent),
        isMapList,
        itemKey,
        siblingKeys: hasAnyKeys ? siblingKeys : undefined,
        suggestedAction: isMapList
          ? `Reordenar item de índice ${previousIndex} (${itemKey ? `key: "${itemKey}"` : 'item'}) para índice ${newIndex} no array de dados do .map()`
          : `Mover nó JSX de índice ${previousIndex} para índice ${newIndex} no container pai`,
      };

      if (isMapList) {
        record.listContext.isLikelyListItem = true;
        record.listContext.itemIndex = newIndex;
        record.listContext.isMapIteration = true;
        record.listContext.itemKey = itemKey;
      }

      this.addActionFlag(record, 'reordered');

      this.undoStack.push({
        element: el,
        selectorPath: record.selectorPath,
        type: 'reorder',
        parent,
        parentSelector: buildDeterministicSelector(parent),
        previousIndex,
        newIndex,
        previousSibling,
        previousSiblingIndex,
        previousLayoutAction,
        targetSibling: newIndex > previousIndex ? targetSibling.nextSibling : targetSibling,
        ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
      });

      if (!this.isPerformingRedo) {
        this.redoStack = [];
      }

      this.persistToLocalStorage();
      this.emitChange();
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/undo-redo.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (undo/redo): `undoLastAction` e `redoLastAction` (estilo, texto e reorder),
   * revertendo flags, geometria e efeitos automáticos gravados em cada `UndoEntry`.
   */



  class SessionStoreUndoRedo extends SessionStoreTextLayoutRecords {
    /**
     * Desfaz a última alteração realizada na sessão (`Ctrl+Z`).
     */
    undoLastAction() {
      const last = this.undoStack.pop();
      if (!last) return null;

      // Inverte flags de canvasActions e a chave de geometryDiff (width/height) tocadas pela ação desfeita.
      // (Local de propósito: os testes extraem este método isolado do bundle.)
      const restoreFlagsAndGeometry = (rec) => {
        if (last.geometryKey) {
          if (last.previousGeometryEntry) {
            rec.geometryDiff = rec.geometryDiff || {};
            rec.geometryDiff[last.geometryKey] = last.previousGeometryEntry;
          } else if (rec.geometryDiff) {
            delete rec.geometryDiff[last.geometryKey];
            if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
          }
        }
        if (last.addedFlags && last.addedFlags.length > 0) {
          rec.canvasActions = rec.canvasActions.filter((f) => !last.addedFlags.includes(f));
        }
        for (const f of last.removedFlags || []) {
          if (!rec.canvasActions.includes(f)) rec.canvasActions.push(f);
        }
      };

      if (last.type === 'style' && last.cssProperty) {
        const prop = last.cssProperty;
        (last.element.style)[prop] = last.previousInlineValue || '';
        // Efeitos colaterais automáticos da mutação (display:inline-block, borderStyle:solid, overflow:hidden)
        for (const [p, v] of Object.entries(last.autoInline || {})) {
          (last.element.style)[p] = v || '';
        }
        // Um "voltar ao original" removeu o registro/diff: o undo precisa recriá-lo
        const rec =
          this.records.get(last.element) || (last.previousDiffEntry ? this.ensureRecord(last.element) : undefined);
        if (rec) {
          for (const k of last.autoStyleDiffKeys || []) delete rec.styleDiff[k];
          restoreFlagsAndGeometry(rec);
          // Restaura o ramo correto da cascata (default → styleDiff[prop]; estados → styleDiff["hover:prop"]).
          // Antes, o diff anterior era gravado sempre em styleDiff[prop] e cascadeDiffs mantinha o valor novo.
          const stateTarget = last.styleOptions?.stateTarget || 'default';
          const diffKey = stateTarget === 'default' ? prop : `${stateTarget}:${prop}`;
          rec.cascadeDiffs = rec.cascadeDiffs || {};
          rec.cascadeDiffs[stateTarget] = rec.cascadeDiffs[stateTarget] || {};
          const prev = last.previousDiffEntry;
          if (prev) {
            rec.cascadeDiffs[stateTarget][prop] = prev;
            if (prev.isPreloaded) {
              delete rec.styleDiff[diffKey];
            } else {
              rec.styleDiff[diffKey] = prev;
            }
          } else {
            delete rec.cascadeDiffs[stateTarget][prop];
            delete rec.styleDiff[diffKey];
          }
          if (Object.keys(rec.styleDiff).length > 0) {
            this.applyStatePreview(last.element, rec.behaviorContext?.activeStateTarget || 'default');
          }
          // Undo de nudge: o nudgeOffset (sugestão mt-*/ml-*/gap-* para a IA) precisa acompanhar as
          // margens restantes; antes ficava no payload mesmo com o DOM já restaurado.
          if (last.styleOptions?.actionType === 'drag-nudged' && rec.geometryDiff?.nudgeOffset) {
            const hasMarginDiff = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom'].some(
              (p) => rec.styleDiff[p]
            );
            if (hasMarginDiff) {
              this.recordNudgeOffset(last.element, 0, 0, Boolean(rec.geometryDiff.nudgeOffset.exactValueRequested));
            } else {
              delete rec.geometryDiff.nudgeOffset;
              if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
              rec.canvasActions = rec.canvasActions.filter((a) => a !== 'drag-nudged');
            }
          }
          rec.accessibilityCheck = this.computeContrast(last.element);
          this.cleanupEmptyRecord(last.element);
        }
      } else if (last.type === 'text') {
        if (typeof last.previousHtml === 'string') {
          last.element.innerHTML = last.previousHtml;
        } else if (typeof last.previousText === 'string') {
          last.element.textContent = last.previousText;
        }
        const rec =
          this.records.get(last.element) || (last.previousTextDiff ? this.ensureRecord(last.element) : undefined);
        if (rec) {
          // Restaura o textDiff ANTERIOR (2ª edição desfeita mantém a 1ª), não apaga tudo
          if (last.previousTextDiff) rec.textDiff = last.previousTextDiff;
          else delete rec.textDiff;
          restoreFlagsAndGeometry(rec);
          this.cleanupEmptyRecord(last.element);
        }
      } else if (last.type === 'reorder' && last.parent) {
        const parent = last.parent;
        const element = last.element;
        let prevSibling = last.previousSibling || null;
        if (!prevSibling && last.previousSiblingIndex !== undefined && last.previousSiblingIndex >= 0) {
          // Entrada restaurada do localStorage: reconstrói o irmão pela posição serializada
          const others = Array.from(parent.children).filter(
            (c) => c !== element && c instanceof HTMLElement && c.id !== 'ajeito-root'
          );
          prevSibling = others[last.previousSiblingIndex] || null;
        }
        SessionStoreTextLayoutRecords.animateFlip(parent, () => {
          parent.insertBefore(element, prevSibling);
        });
        const rec = this.records.get(element);
        if (rec) {
          if (last.previousLayoutAction) rec.layoutAction = last.previousLayoutAction;
          else delete rec.layoutAction;
          restoreFlagsAndGeometry(rec);
          this.cleanupEmptyRecord(element);
        }
      }

      this.redoStack.push(last);
      this.persistToLocalStorage();
      this.emitChange();
      return last.element;
    }

    /**
     * Reverte (e DESCARTA) as entradas de undo acima de `depth`: usa a mesma lógica de `undoLastAction`, mas
     * não deixa as entradas desfeitas na pilha redo (o gesto revertido "nunca aconteceu") e notifica/persiste
     * uma única vez no fim. `depth` >= profundidade atual (ou inválido) é no-op.
     */
    rollbackToUndoDepth(depth) {
      const target = Number.isFinite(depth) ? Math.max(0, Math.floor(depth)) : Infinity;
      if (this.undoStack.length <= target) return;

      this.emitSuppressionDepth++;
      try {
        while (this.undoStack.length > target) {
          const redoBefore = this.redoStack.length;
          if (!this.undoLastAction()) break;
          if (this.redoStack.length > redoBefore) this.redoStack.pop();
        }
      } finally {
        this.emitSuppressionDepth--;
      }

      this.persistToLocalStorage();
      this.emitChange();
    }

    /**
     * Refaz a última alteração desfeita na sessão (`Ctrl+Shift+Z` / `Ctrl+Y`).
     */
    redoLastAction() {
      const entry = this.redoStack.pop();
      if (!entry) return null;

      this.isPerformingRedo = true;
      try {
        if (entry.type === 'style' && entry.cssProperty && entry.newValue !== undefined) {
          this.recordStyleChange(entry.element, entry.cssProperty, entry.newValue, entry.styleOptions);
        } else if (entry.type === 'text' && typeof entry.newText === 'string') {
          if (typeof entry.newHtml === 'string') {
            entry.element.innerHTML = entry.newHtml;
          } else {
            entry.element.textContent = entry.newText;
          }
          this.recordTextChange(entry.element, entry.previousText || '', entry.newText, entry.textDetails);
        } else if (
          entry.type === 'reorder' &&
          entry.parent &&
          entry.previousIndex !== undefined &&
          entry.newIndex !== undefined
        ) {
          this.recordReorderInParent(entry.element, entry.parent, entry.previousIndex, entry.newIndex);
        }
      } finally {
        this.isPerformingRedo = false;
      }

      this.persistToLocalStorage();
      this.emitChange();
      return entry.element;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/persistence.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (persistência): restauração do estado salvo no localStorage (re-aplica os
   * diffs no DOM), limpeza do storage e `clearSession`. A gravação (`persistToLocalStorage`) fica em base.ts.
   */



  class SessionStorePersistence extends SessionStoreUndoRedo {
    /**
     * Restaura o estado da sessão a partir do localStorage, aplicando modificações de volta ao DOM.
     */
    restoreFromLocalStorage(customKey) {
      const storage = this.getStorage();
      if (!storage) return false;

      const key = customKey || this.getStorageKey();

      try {
        const raw = storage.getItem(key);
        if (!raw) return false;

        const state = JSON.parse(raw);
        if (!state || state.version !== 1) return false;

        if (state.sessionId) this.sessionId = state.sessionId;
        if (state.designFidelity) this.designFidelity = state.designFidelity;
        if (typeof state.userNotes === 'string') this.userNotes = state.userNotes;
        if (typeof state.editModeEnabled === 'boolean') this.editModeEnabled = state.editModeEnabled;

        const previewOrders = new Map();
        if (Array.isArray(state.childOrders) && typeof document !== 'undefined') {
          for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
          for (const item of state.childOrders) {
            if (!item || typeof item.parentSelector !== 'string' || !Array.isArray(item.order)) continue;
            let parent;
            try {
              parent = document.querySelector(item.parentSelector);
            } catch {
              continue;
            }
            if (!parent) continue;
            const original = Array.from(parent.childNodes);
            if (
              item.order.length !== original.length || new Set(item.order).size !== original.length ||
              item.order.some((index) => !Number.isInteger(index) || index < 0 || index >= original.length)
            ) continue;
            this.originalChildOrders.set(parent, original);
            previewOrders.set(parent, item.order.map((index) => original[index]));
          }
        }

        let restoredCount = 0;

        if (Array.isArray(state.records) && typeof document !== 'undefined') {
          for (const item of state.records) {
            // Item nulo/malformado não pode abortar a restauração dos válidos seguintes
            if (!item || typeof item !== 'object' || !item.selectorPath) continue;
            let el = null;
            try {
              el = document.querySelector(item.selectorPath);
            } catch {}
            if (!el) continue;

            const rec = this.ensureRecord(el);
            rec.targetScope = item.targetScope || 'instance-only';
            if (item.listScope === 'single-item' || item.listScope === 'all-items') {
              rec.listContext.listScope = item.listScope;
            } else if (item.textDiff?.changed && rec.listContext.isLikelyListItem) {
              rec.listContext.listScope = 'single-item';
            }
            if (item.canvasActions) rec.canvasActions = item.canvasActions;
            if (item.geometryDiff) rec.geometryDiff = item.geometryDiff;
            if (item.layoutAction) rec.layoutAction = item.layoutAction;
            if (item.cascadeDiffs) {
              rec.cascadeDiffs = item.cascadeDiffs;
              // O pré-carregamento salvo vale para as classes de quando foi salvo: se o HMR as mudou
              // entre sessões, a próxima leitura detecta a diferença e recalcula (sem tocar nos overrides).
              if (typeof item.originalClasses === 'string') {
                this.preloadKeys.set(el, `${item.originalClasses}|${getTailwindCustomVersion()}`);
              }
            }
            if (item.styleDiff) rec.styleDiff = item.styleDiff;
            if (item.textDiff) rec.textDiff = item.textDiff;

            // Re-aplica estilos inline no elemento
            if (item.styleDiff) {
              for (const [prop, diff] of Object.entries(item.styleDiff)) {
                if (!prop.includes(':') && diff?.after) {
                  el.style[prop] = diff.after;
                }
              }
            }

            // Se tiver texto editado, re-aplica
            if (item.textDiff?.changed) {
              if (typeof item.textDiff.currentHtml === 'string') {
                el.innerHTML = item.textDiff.currentHtml;
              } else if (typeof item.textDiff.current === 'string') {
                el.textContent = item.textDiff.current;
              }
            }

            // Re-aplica a cascata UMA vez, no estado ativo do elemento (normalmente "default").
            // Antes, iterava todos os estados e o último (disabled) ficava "preso" no preview.
            if (item.cascadeDiffs) {
              this.applyStatePreview(el, rec.behaviorContext?.activeStateTarget || 'default');
            }

            rec.accessibilityCheck = this.computeContrast(el);
            restoredCount++;
          }
        }

        // Reconecta uma entrada serializada ao DOM real; null (nula/malformada/elemento sumiu) é pulada.
        // Local de propósito: os testes extraem este método isolado do bundle (sem helpers/estáticos).
        const deserializeEntry = (item) => {
          if (!item || typeof item !== 'object' || !item.selectorPath) return null;
          let el = null;
          try {
            el = document.querySelector(item.selectorPath);
          } catch {}
          if (!el) return null;
          let parent;
          if (item.parentSelector) {
            try {
              parent = (document.querySelector(item.parentSelector)) || undefined;
            } catch {}
          }
          return {
            element: el,
            selectorPath: item.selectorPath,
            type: item.type,
            cssProperty: item.cssProperty,
            previousInlineValue: item.previousInlineValue,
            newValue: item.newValue,
            styleOptions: item.styleOptions,
            previousText: item.previousText,
            newText: item.newText,
            previousHtml: item.previousHtml,
            newHtml: item.newHtml,
            textDetails: item.textDetails ?? (typeof item.newHtml === 'string'
              ? { originalHtml: item.previousHtml, currentHtml: item.newHtml }
              : undefined),
            previousDiffEntry: item.previousDiffEntry,
            parent,
            parentSelector: item.parentSelector,
            previousIndex: item.previousIndex,
            newIndex: item.newIndex,
            previousSiblingIndex: item.previousSiblingIndex,
            previousLayoutAction: item.previousLayoutAction,
            addedFlags: item.addedFlags,
            removedFlags: item.removedFlags,
            geometryKey: item.geometryKey,
            previousGeometryEntry: item.previousGeometryEntry,
            autoInline: item.autoInline,
            autoStyleDiffKeys: item.autoStyleDiffKeys,
            previousTextDiff: item.previousTextDiff,
          };
        };

        // Restaura pilhas de Undo e Redo conectando aos elementos reais
        if (Array.isArray(state.undoStack) && typeof document !== 'undefined') {
          this.undoStack = [];
          for (const item of state.undoStack) {
            const entry = deserializeEntry(item);
            if (entry) this.undoStack.push(entry);
          }
        }

        if (Array.isArray(state.redoStack) && typeof document !== 'undefined') {
          this.redoStack = [];
          for (const item of state.redoStack) {
            const entry = deserializeEntry(item);
            if (entry) this.redoStack.push(entry);
          }
        }

        // Os seletores de registros e do histórico referenciam a ordem original da página.
        for (const [parent, nodes] of previewOrders) this.applyChildOrder(parent, nodes);

        this.emitChange();
        // Só sobrou redo (desfez tudo): também é uma sessão restaurada
        return restoredCount > 0 || this.undoStack.length > 0 || this.redoStack.length > 0;
      } catch {
        return false;
      }
    }

    /**
     * Remove os dados da sessão gravados no localStorage.
     */
    clearLocalStorage(customKey) {
      const storage = this.getStorage();
      if (!storage) return;
      const key = customKey || this.getStorageKey();
      try {
        storage.removeItem(key);
        // Preferências (fidelidade/modo Interagindo) não são sessão: se diferirem do padrão, regrava só
        // elas num estado vazio (sem registros, pilhas nem notas) para sobreviverem ao reload.
        if (this.autoPersistenceEnabled && (this.designFidelity !== 'snap-to-system' || !this.editModeEnabled)) {
          const prefsOnly = {
            version: 1,
            sessionId: this.sessionId,
            url: typeof window !== 'undefined' && window.location ? window.location.href : '',
            timestamp: Date.now(),
            designFidelity: this.designFidelity,
            userNotes: '',
            editModeEnabled: this.editModeEnabled,
            records: [],
            undoStack: [],
            redoStack: [],
          };
          storage.setItem(key, JSON.stringify(prefsOnly));
        }
      } catch {}
    }

    /**
     * Chamado depois que o `POST /apply` foi aceito: as modificações enviadas viram responsabilidade
     * do agente. Esquece os registros em memória e as pilhas de Undo/Redo (senão o próximo envio
     * reenviava tudo, com o `accessibilityCheck` antigo) e limpa o storage, como um reload faria.
     *
     * NÃO reverte o DOM: as prévias inline continuam visíveis até o agente aplicar e o HMR chegar.
     * Antes de esquecer, cada elemento é solto do preview de estado (volta ao nível default, sem
     * atributos de edição, com todas as regras :hover/:focus na `#ajeito-preview-sheet`): sem
     * registro, ninguém mais conseguiria tirar um inline de Hover forçado do elemento.
     * As regras da folha de preview (`_previewCssMap`) e o style original (`originalStyleAttrs`)
     * são mantidos de propósito: as prévias de estado seguem ativas e um "Limpar"/Undo total
     * posterior ainda devolve o inline autoral verdadeiro.
     */
    markPayloadSent() {
      for (const el of Array.from(this.records.keys())) {
        if (el.isConnected === false) continue;
        try {
          this.releaseStatePreview(el);
        } catch {
          // Elemento em estado inesperado não pode impedir o esquecimento dos demais
        }
      }
      this.records.clear();
      this.originalChildOrders.clear();
      this.undoStack = [];
      this.redoStack = [];
      // A nota foi junto no payload: mantê-la a reenviaria no próximo "Ajeitar código"
      this.userNotes = '';
      this.clearLocalStorage();
      this.emitChange();
    }

    /**
     * Limpa todas as modificações da sessão atual e remove dados persistidos no localStorage.
     * Se resetDom for true, desfaz as alterações visuais aplicadas nos elementos DOM da página.
     */
    clearSession(resetDom = false) {
      if (resetDom) {
        for (const [el, rec] of this.records.entries()) {
          // Restaura o inline ORIGINAL (não o computed "before", que deixava ex. font-size: 18px
          // fixo no style e anulava classes responsivas/hover depois do "Limpar").
          this.restoreOriginalInlineStyles(el, rec);
          if (typeof rec.textDiff?.originalHtml === 'string') {
            el.innerHTML = rec.textDiff.originalHtml;
          } else if (typeof rec.textDiff?.original === 'string') {
            el.textContent = rec.textDiff.original;
          }
        }
        for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
      }
      this.records.clear();
      this.originalChildOrders.clear();
      this.undoStack = [];
      this.redoStack = [];
      this.userNotes = '';
      this.clearLocalStorage();
      this.emitChange();
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store/store.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
   * Classe final `SessionStore`: guarda todas as mutações feitas pelo usuário na sessão atual, calcula o
   * contraste WCAG em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
   * A implementação é uma cadeia de herança por responsabilidade (contrast -> tailwind-statics -> base ->
   * records -> state-preview -> style-records -> text-layout-records -> undo-redo -> persistence -> store).
   */



  /** Conta as instâncias iguais de um elemento na página (injetado pelo bootstrap; ver core/page-instances). */


  class SessionStore extends SessionStorePersistence {
    pageInstanceCounter = null;

    /** Separa os rascunhos de abas da mesma página e migra a sessão salva antes desse isolamento. */
    isolateTabDraft() {
      const previousKey = this.getStorageKey();
      try {
        const tabKey = 'ajeito:tab';
        let tabId = sessionStorage.getItem(tabKey);
        let cloned = false;
        try {
          cloned = Boolean(tabId && window.opener?.sessionStorage.getItem(tabKey) === tabId);
        } catch {
          // O opener de outra origem não compartilha este storage.
        }
        if (!tabId || cloned) {
          tabId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
          sessionStorage.setItem(tabKey, tabId);
        }
        const key = `${previousKey}:${tabId}`;
        const legacy = localStorage.getItem(previousKey);
        if (legacy && !localStorage.getItem(key)) {
          localStorage.setItem(key, legacy);
          localStorage.removeItem(previousKey);
        }
        this.setStorageKey(key);
      } catch {
        // A sessão em memória funciona quando o navegador desabilita storage.
      }
    }

    /** Liga a contagem de instâncias iguais (`pageInstances`) recalculada a cada `buildPayload`. */
    setPageInstanceCounter(counter) {
      this.pageInstanceCounter = counter;
    }

    /**
     * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
     */
    buildPayload() {
      const activeModifications = [];
      for (const [el, rec] of this.records.entries()) {
        if (!SessionStore.hasModifications(rec)) continue;
        // Elemento que saiu do DOM (HMR/remount): a prévia sumiu junto e o seletor pode apontar
        // para outro nó; não vai para o agente.
        if (el.isConnected === false) continue;
        // O instantâneo da última edição pode estar velho (outra edição mudou o fundo de um
        // ancestral, HMR trocou classes): recalcula agora, sobre o DOM atual, no estado default.
        rec.accessibilityCheck = this.computeContrastInDefaultState(el, rec);
        // Quantas instâncias iguais a página tem agora ("Esta tela" altera todas); falha não bloqueia o envio.
        if (this.pageInstanceCounter) {
          try {
            const info = this.pageInstanceCounter(el, rec);
            if (info) rec.pageInstances = info;
          } catch {
            // contagem é informativa
          }
        }
        activeModifications.push(rec);
      }

      return {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        designFidelity: this.designFidelity,
        userNotes: this.userNotes.trim() || undefined,
        // Opcional: só aparece quando a página está em tema escuro (payload do tema claro inalterado).
        ...(SessionStore.detectPageColorScheme().scheme === 'dark' ? { colorScheme: 'dark'} : {}),
        modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
      };
    }

    /**
     * Contraste do elemento no nível default da cascata. Se o HUD está mostrando outra aba
     * (Hover/Foco...), o inline do preview tem os valores desse estado: troca para default só
     * durante a leitura e devolve exatamente o mesmo estado de preview em seguida.
     */
    computeContrastInDefaultState(el, rec) {
      const active = rec.behaviorContext?.activeStateTarget || 'default';
      const previewing =
        active !== 'default' &&
        typeof el.getAttribute === 'function' &&
        el.getAttribute('data-ajeito-state-target') === active;
      if (!previewing) return this.computeContrast(el);
      try {
        this.applyStatePreview(el, 'default');
        return this.computeContrast(el);
      } finally {
        this.applyStatePreview(el, active);
      }
    }

    /**
     * Quantas modificações do payload têm contraste abaixo do WCAG AA que vale alertar (ver
     * `isContrastAlertRelevant`): container sem texto direto e sem diff de cor/fundo/opacidade não
     * conta. O `accessibilityCheck` continua no payload; só o alerta da barra é filtrado.
     */
    countContrastAlerts(payload) {
      const byId = new Map();
      for (const [el, rec] of this.records.entries()) byId.set(rec.id, el);
      let n = 0;
      for (const mod of payload.modifications) {
        const el = byId.get(mod.id);
        if (SessionStore.isContrastAlertRelevant(mod, SessionStore.hasDirectTextNode(el))) n++;
      }
      return n;
    }

    /** Separa o rascunho do lote que já foi persistido pelo controle de envio. */
    detachApplyDraft(payload) {
      const sent = new Set(payload.modifications.map((mod) => mod.id));
      const elements = new Set();
      for (const [el, rec] of this.records) {
        if (!sent.has(rec.id)) continue;
        elements.add(el);
        this.releaseStatePreview(el);
        this.records.delete(el);
        this.baseComputedCache.delete(el);
        // O próximo rascunho parte da prévia do lote que está em andamento.
        this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
        if (rec.layoutAction && el.parentElement) this.originalChildOrders.delete(el.parentElement);
      }
      this.undoStack = this.undoStack.filter((entry) => !elements.has(entry.element));
      this.redoStack = this.redoStack.filter((entry) => !elements.has(entry.element));
      if (this.userNotes.trim() === (payload.userNotes || '')) this.userNotes = '';
      this.persistToLocalStorage();
      this.emitChange();
    }

    /** Reaplica o que estiver livre no rascunho e mantém o lote intacto para cópia. */
    recoverApplyDraft(payload) {
      let restored = 0;
      let skipped = 0;
      for (const sent of payload.modifications) {
        let el;
        try {
          el = document.querySelector(sent.selectorPath);
        } catch {
          el = null;
        }
        if (!el || el.tagName.toLowerCase() !== sent.tagName.toLowerCase()) {
          skipped++;
          continue;
        }
        const current = this.ensureRecord(el);
        const hasNewer = SessionStore.hasModifications(current);
        if (hasNewer && (
          current.targetScope !== sent.targetScope || current.listContext.listScope !== sent.listContext.listScope
        )) {
          skipped++;
          continue;
        }
        const branches = { ...sent.cascadeDiffs, default: sent.styleDiff };
        for (const [state, diffs] of Object.entries(branches)) {
          const target = state;
          for (const [property, diff] of Object.entries(diffs || {})) {
            if (diff.isPreloaded) continue;
            const newer = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
            if (newer && !newer.isPreloaded) {
              skipped++;
              continue;
            }
            this.recordStyleChange(el, property, diff.after, {
              stateTarget: target,
              tailwindIntent: diff.tailwindIntent,
              exactValueRequested: diff.exactValueRequested,
              tokenName: diff.tokenName,
            });
            const recovered = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
            if (!recovered || recovered.isPreloaded) {
              const branch = target === 'default' ? current.styleDiff : ((current.cascadeDiffs ??= {})[target] ??= {});
              branch[property] = { ...diff };
              this.applyStatePreview(el, current.behaviorContext.activeStateTarget);
            }
            restored++;
          }
        }
        const edit = sent.textDiff;
        if (edit?.changed) {
          if (current.textDiff?.changed) skipped++;
          else {
            this.recordTextChange(el, edit.original, edit.current, edit);
            if (edit.currentHtml !== undefined) el.innerHTML = edit.currentHtml;
            else el.textContent = edit.current;
            restored++;
          }
        }
        const layout = sent.layoutAction;
        if (layout && el.parentElement) {
          const index = Array.from(el.parentElement.children).indexOf(el);
          if (current.layoutAction || index !== layout.previousIndex) skipped++;
          else {
            this.recordReorderInParent(el, el.parentElement, index, layout.newIndex);
            restored++;
          }
        }
        if (!hasNewer) {
          current.canvasActions = [...sent.canvasActions];
          if (sent.geometryDiff) current.geometryDiff = structuredClone(sent.geometryDiff);
        }
        this.setElementTargetScope(el, sent.targetScope);
        if (sent.listContext.listScope) this.setElementListScope(el, sent.listContext.listScope);
      }
      if (!this.userNotes && payload.userNotes) {
        this.setUserNotes(payload.userNotes);
        this.emitChange();
      }
      return { restored, skipped };
    }

    /**
     * Remove redundância do registro antes do envio ao agente: `memoizedProps` é apenas um alias
     * ergonômico de `props` nos frames do `componentStack`. `behaviorContext.componentProps` é mantido
     * porque descreve as props do elemento selecionado (nó host), distintas das do componente.
     */
    static slimRecordForPayload(rec) {
      const componentStack = rec.componentStack.map((frame) => {
        const { memoizedProps: _alias, ...rest } = frame;
        return rest;
      });
      return { ...rec, componentStack };
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/session-store.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (ponto de entrada).
   * A implementação vive em `./session-store/*` (uma camada por responsabilidade; ver store.ts).
   * Este arquivo só reexporta a API pública, para que os imports existentes continuem válidos.
   */

  // ============================================================================
  // MÓDULO: src-canvas/core/edit-target.ts
  // ============================================================================

  /**
   * Ajeito — Alvo de edição do Floating HUD (lógica PURA, sem DOM nem imports).
   *
   * Problema que resolve: os controles do HUD (seletor de cor nativo, scrubbers, menus, EyeDropper...)
   * emitem eventos TARDIOS (`input` contínuo, `change` ao fechar/confirmar, promessa resolvida depois de
   * um `await`). Se o alvo da escrita for resolvido NO DISPARO a partir da seleção atual, trocar a
   * seleção no meio da edição faz o valor "infectar" o novo elemento. Aqui o alvo é um SNAPSHOT
   * capturado quando o controle nasce (render/abertura), e a escrita vai só para ele.
   *
   * Semântica de evento tardio: o controle pertence ao(s) elemento(s) capturado(s); no máximo termina de
   * gravar o valor neles (idempotente com os `input` anteriores: o store ignora valor repetido) e NUNCA
   * toca no elemento que passou a ser o selecionado. Elementos removidos do DOM são ignorados.
   *
   * Importado pelos testes via `stripTypes`: sem enums e sem parameter properties.
   */

         

  /** Elemento utilizável como alvo: existe e não foi removido do DOM (`isConnected === false`). */
  function isEditableTarget(el) {
    if (!el || typeof el !== 'object') return false;
    return el.isConnected !== false;
  }

  /** Captura o alvo de edição: cópia defensiva da seleção, sem null/duplicados; o primário sempre entra. */
  function captureEditTargets(primary, selection, epoch, stateTarget) {
    const targets = [];
    const source = selection && selection.length > 0 ? selection : primary ? [primary] : [];
    for (const el of source) {
      if (el && targets.indexOf(el) === -1) targets.push(el);
    }
    if (primary && targets.indexOf(primary) === -1) targets.unshift(primary);
    return { primary: primary || null, targets, epoch, stateTarget: stateTarget || 'default' };
  }

  /** `true` quando o HUD passou a descrever outra seleção (outro primário ou outro conjunto). */
  function selectionChanged(prevPrimary, prevSelection, nextPrimary, nextSelection) {
    if (prevPrimary !== nextPrimary) return true;
    // Compara como CONJUNTOS (nos dois sentidos): o tamanho sozinho é enganado por duplicados
    // (ex.: [a,b,c] vs [a,a,c] têm o mesmo tamanho, mas b saiu da seleção).
    for (const el of nextSelection) {
      if (prevSelection.indexOf(el) === -1) return true;
    }
    for (const el of prevSelection) {
      if (nextSelection.indexOf(el) === -1) return true;
    }
    return false;
  }

  /**
   * Grava `prop: value` APENAS nos elementos do snapshot (nunca na seleção atual do HUD). Ignora
   * null/removidos do DOM sem lançar. Devolve quantos elementos receberam a escrita.
   */
  function applyStyleToTargets(targets, prop, value, options, record) {
    let written = 0;
    for (const el of targets || []) {
      if (!isEditableTarget(el)) continue;
      record(el, prop, value, options);
      written += 1;
    }
    return written;
  }

  /** Cor `#rgb`, `#rgba`, `#rrggbb` ou `#rrggbbaa` (o `<input type="color">` nativo sempre entrega `#rrggbb`). */
  function isValidHexColor(value) {
    return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value);
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/icons.ts
  // ============================================================================

  /**
   * Ajeito — Biblioteca de Ícones SVG Vetoriais Inline (Estilo Lucide / Figma UI3)
   * Substitui 100% dos emojis da interface visual por SVGs inline limpos,
   * com espessura de traço consistente (stroke-width: 1.75 - 2px) e tamanho uniforme.
   */

  const AjeitoIcons = {
    svg(inner, size = 14, strokeWidth = 1.75) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="ajeito-icon" style="vertical-align:middle;flex-shrink:0;">${inner}</svg>`;
    },

    sparkles(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
        size
      );
    },

    layers(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>',
        size
      );
    },

    cursorClick(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="m13 13 6 6"/>',
        size
      );
    },

    hand(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
        size
      );
    },

    magnet(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m6 15-4-4 6.7-6.7a7.07 7.07 0 0 1 10 0l4.7 4.7-4 4"/><path d="m9 12 3 3"/><path d="m15 6 3 3"/>',
        size
      );
    },

    crosshair(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
        size
      );
    },

    cornerLeftUp(size = 14) {
      return AjeitoIcons.svg(
        '<polyline points="14 9 9 4 4 9"/><path d="M20 20h-7a4 4 0 0 1-4-4V4"/>',
        size
      );
    },

    rotateCcw(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
        size
      );
    },

    rotateCw(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.99 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
        size
      );
    },

    trash2(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
        size
      );
    },

    mapPin(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        size
      );
    },

    component(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M5.5 8.5 9 12l-3.5 3.5L2 12l3.5-3.5Z"/><path d="m12 2 3.5 3.5L12 9 8.5 5.5 12 2Z"/><path d="M18.5 8.5 22 12l-3.5 3.5L15 12l3.5-3.5Z"/><path d="m12 15 3.5 3.5L12 22l-3.5-3.5L12 15Z"/>',
        size
      );
    },

    bookOpen(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
        size
      );
    },

    palette(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
        size
      );
    },

    pipette(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m14 7 3 3"/><path d="M7.7 13.3 2 19l3 3 5.7-5.7a6.02 6.02 0 0 0 8.5-8.5l-3-3a6 6 0 0 0-8.5 8.5z"/>',
        size
      );
    },

    arrowRight(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        size
      );
    },

    arrowUp(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
        size
      );
    },

    arrowDown(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
        size
      );
    },

    alignCenter(size = 14) {
      return AjeitoIcons.svg(
        '<line x1="21" x2="3" y1="6" y2="6"/><line x1="17" x2="7" y1="12" y2="12"/><line x1="19" x2="5" y1="18" y2="18"/>',
        size
      );
    },

    check(size = 14) {
      return AjeitoIcons.svg('<polyline points="20 6 9 17 4 12"/>', size);
    },

    checkCircle2(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
        size
      );
    },

    alertTriangle(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
        size
      );
    },

    wand2(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
        size
      );
    },

    sliders(size = 14) {
      return AjeitoIcons.svg(
        '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="1" x2="7" y1="14" y2="14"/><line x1="9" x2="15" y1="8" y2="8"/><line x1="17" x2="23" y1="16" y2="16"/>',
        size
      );
    },

    code(size = 14) {
      return AjeitoIcons.svg(
        '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
        size
      );
    },

    plus(size = 14) {
      return AjeitoIcons.svg(
        '<line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>',
        size
      );
    },

    info(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
        size
      );
    },

    alertCircle(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
        size
      );
    },

    x(size = 14) {
      return AjeitoIcons.svg(
        '<line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/>',
        size
      );
    },

    chevronRight(size = 12) {
      return AjeitoIcons.svg('<polyline points="9 18 15 12 9 6"/>', size);
    },

    chevronDown(size = 12) {
      return AjeitoIcons.svg('<polyline points="6 9 12 15 18 9"/>', size);
    },

    type(size = 14) {
      return AjeitoIcons.svg(
        '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
        size
      );
    },

    copy(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
        size
      );
    },

    activity(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
        size
      );
    },

    zap(size = 14) {
      return AjeitoIcons.svg(
        '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
        size
      );
    },

    mousePointer(size = 14) {
      return AjeitoIcons.svg(
        '<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>',
        size
      );
    },

    focus(size = 14) {
      return AjeitoIcons.svg(
        '<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
        size
      );
    },

    lock(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        size
      );
    },

    unlock(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
        size
      );
    },

    grid(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
        size
      );
    },

    image(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
        size
      );
    },

    eye(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
        size
      );
    },

    eyeOff(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
        size
      );
    },

    box(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        size
      );
    },

    refreshCw(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        size
      );
    },

    search(size = 14) {
      return AjeitoIcons.svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', size);
    },

    messageSquare(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
        size
      );
    },

    loader(size = 14) {
      return AjeitoIcons.svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>', size);
    },

    bot(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
        size
      );
    },

    anchor(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
        size
      );
    },

    // --- HUD: barra de edição inline e prefixos dos fields ---
    bold(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
        size
      );
    },

    italic(size = 14) {
      return AjeitoIcons.svg(
        '<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>',
        size
      );
    },

    underline(size = 14) {
      return AjeitoIcons.svg('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>', size);
    },

    gap(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="6" height="16" x="3" y="4" rx="1"/><rect width="6" height="16" x="15" y="4" rx="1"/><path d="M12 9v6"/>',
        size
      );
    },

    padding(size = 14) {
      return AjeitoIcons.svg(
        '<rect width="18" height="18" x="3" y="3" rx="2"/><rect width="8" height="8" x="8" y="8" rx="1"/>',
        size
      );
    },

    aLargeSmall(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M21 14h-5"/><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"/><path d="M4.5 13h6"/><path d="m3 16 4.5-9 4.5 9"/>',
        size
      );
    },

    square(size = 14) {
      return AjeitoIcons.svg('<rect width="18" height="18" x="3" y="3" rx="2"/>', size);
    },

    radius(size = 14) {
      return AjeitoIcons.svg('<path d="M4 20v-8a8 8 0 0 1 8-8h8"/>', size);
    },

    droplet(size = 14) {
      return AjeitoIcons.svg(
        '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
        size
      );
    },
  };

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/hud-helpers.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: helpers puros
   * Escape de HTML, rótulos pt-BR, normalizadores de CSS e item de menu de presets (sem estado).
   */



  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Variantes de toast aceitas pelo HUD (espelha `AjeitoToastVariant` do shadow host). */


  /** Rótulos curtos (sentence case) dos papéis do Design Atômico. */
  const ROLE_LABELS = {
    atom: 'Átomo',
    molecule: 'Molécula',
    organism: 'Organismo',
    page: 'Página',
  };

  /** Rótulos de escopo (glossário da UI). */
  const SCOPE_LABELS = {
    'instance-only': 'Esta tela',
    'component-definition': 'Componente',
    'design-system-and-docs': 'Design system',
  };

  /**
   * "Lista → Só este" num item de lista: a lista tem precedência sobre as instâncias iguais da página,
   * então "Esta tela" altera só o item escolhido (HUD, contornos e plano não anunciam as outras).
   */
  function isSingleListItem(rec) {
    const ctx = rec?.listContext;
    return !!ctx && ctx.isLikelyListItem === true && ctx.listScope === 'single-item';
  }

  function resolveEffectiveScope(rec) {
    if (rec.targetScope === 'component-definition') return { kind: 'component', label: 'Componente em todo o produto' };
    if (rec.targetScope === 'design-system-and-docs') return { kind: 'design-system', label: 'Tokens, componente, tela e documentação' };
    if (isSingleListItem(rec)) return { kind: 'single', label: 'Só este item' };
    const list = rec.listContext;
    if (list?.isLikelyListItem && list.siblingCount > 1) return { kind: 'list', label: `${list.siblingCount} itens da lista` };
    const count = rec.pageInstances?.count;
    if (count && count > 1) return { kind: 'page', label: `${count} instâncias iguais nesta tela` };
    return { kind: 'single', label: 'Só este item' };
  }

  const FONT_WEIGHT_LABELS = {
    '100': 'Fino',
    '200': 'Extraleve',
    '300': 'Leve',
    '400': 'Regular',
    '500': 'Médio',
    '600': 'Semibold',
    '700': 'Negrito',
    '800': 'Extranegrito',
    '900': 'Black',
  };

  const CURSOR_LABELS = {
    default: 'Padrão',
    auto: 'Automático',
    pointer: 'Mão',
    'not-allowed': 'Bloqueado',
    text: 'Texto',
  };

  const TRANSITION_PROP_LABELS = {
    none: 'Nenhuma',
    colors: 'Cores',
    all: 'Tudo',
    opacity: 'Opacidade',
    transform: 'Transformação',
  };

  const TRANSITION_EASE_LABELS = {
    linear: 'Linear',
    'ease-in': 'Entrada',
    'ease-out': 'Saída',
    'ease-in-out': 'Entrada e saída',
    ease: 'Suave',
  };

  /** Tooltip único do prefixo arrastável (scrubber) dos fields numéricos. */
  const SCRUBBER_HINT = 'Arraste para ajustar · Shift ×10 · Alt precisão';

  /** Normaliza `transition-property` computado para uma das chaves de preset. */
  function normalizeTransitionProp(value) {
    const v = String(value || '').trim().toLowerCase();
    if (!v || v === 'none') return 'none';
    if (v === 'all') return 'all';
    if (v === 'opacity') return 'opacity';
    if (v === 'transform') return 'transform';
    if (v.includes('background-color') && v.includes('color')) return 'colors';
    if (v === 'colors') return 'colors';
    return v;
  }

  /** Converte uma duração CSS (`0.2s`, `200ms`) em milissegundos inteiros. */
  function durationToMs(value) {
    const v = String(value || '').split(',')[0].trim().toLowerCase();
    const num = parseFloat(v);
    if (Number.isNaN(num)) return null;
    return Math.round(v.endsWith('ms') ? num : num * 1000);
  }

  /** Texto curto do badge de contraste: "AA 4.8" / "Falha 3.1". */
  function formatContrastBadgeText(contrast) {
    const level =
      contrast.wcagLevel === 'FAIL' ? 'Falha' : contrast.wcagLevel === 'AA-Large' ? 'AA' : contrast.wcagLevel;
    const ratio = Number(contrast.contrastRatio);
    // Trunca (não arredonda): 4.47 reprovado não pode aparecer como "Falha 4.5"
    return `${level} ${Number.isFinite(ratio) ? (Math.floor(ratio * 10) / 10).toFixed(1) : '—'}`;
  }

  /** Resume uma nota de impacto (fiber-inspector) numa linha curta; a nota completa vai para o tooltip. */
  function summarizeImpactNote(note) {
    const text = String(note || '');
    if (/:hover/.test(text)) return 'Tem estilo :hover — revise o contraste.';
    if (/foco|focus/i.test(text)) return 'Tem anel de foco — mantenha-o visível.';
    if (/disabled|desabilitad/i.test(text)) return 'Tem estado desativado — mantenha a opacidade.';
    if (/transi/i.test(text)) return 'Tem transição — a mudança será animada.';
    if (/aberto|expandido/i.test(text)) return 'Tem estado aberto — revise as duas variantes.';
    const first = text.split(/[.(]/)[0].trim();
    if (!first) return 'Revise o impacto nos estados.';
    return first.length > 60 ? `${first.slice(0, 57)}…` : `${first}.`;
  }

  /**
   * Item do menu de presets. `attrs` carrega os mesmos `data-prop`/`data-transition-*`
   * que os antigos chips usavam, para reaproveitar a mesma lógica de aplicação.
   */
  function renderMenuItem(attrs, label, isCurrent, hint = '') {
    return `<button type="button" class="ajeito-menu-item${isCurrent ? ' ajeito-menu-item--current' : ''}" role="menuitemradio" aria-checked="${isCurrent ? 'true' : 'false'}" tabindex="-1" ${attrs}><span class="ajeito-menu-item-check" aria-hidden="true">${AjeitoIcons.check(12)}</span><span class="ajeito-menu-item-label">${label}</span>${hint ? `<span class="ajeito-menu-item-hint">${hint}</span>` : ''}</button>`;
  }

  /** Valor mínimo aceito pelos campos numéricos/scrubbers do HUD (fontSize >= 1px; demais >= 0px). */
  function getScrubberMinValue(cssProp) {
    return cssProp === 'fontSize' ? 1 : 0;
  }

  /** Contexto compartilhado pelos módulos `bind-*`: o alvo capturado no render e os helpers de gravação. */

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/code-generation.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: geração de código
   * Dev Mode: classe de CSS Module, regra `.module.css`, merge de classes Tailwind e diff de JSX.
   */



  function detectCssModuleClass(rawClasses, componentName, tagName) {
    if (rawClasses) {
      const list = rawClasses.trim().split(/\s+/);
      for (const cls of list) {
        // 1. Next.js / Webpack / CRA: Component_local__hash (ex: Button_button__1a2b3)
        const m1 = cls.match(/^[A-Za-z0-9-]+_([a-zA-Z][a-zA-Z0-9_-]*)__[a-zA-Z0-9_-]+$/);
        if (m1) return { className: m1[1], isExistingModule: true };

        // 2. Vite / Rollup: _local_hash_index ou _local_hash (ex: _button_1x8e2_1)
        const m2 = cls.match(/^_([a-zA-Z][a-zA-Z0-9_-]*)_[a-zA-Z0-9]{4,}(?:_\d+)?$/);
        if (m2) return { className: m2[1], isExistingModule: true };

        // 3. Scoped genérico: local_hash (ex: button_8f32a) evitando utilitários do Tailwind
        const m3 = cls.match(/^([a-zA-Z][a-zA-Z0-9-]*)_[a-f0-9]{4,}$/i);
        if (m3 && !/^(bg|text|border|p|m|gap|rounded|w|h|flex|grid)_/.test(cls)) {
          return { className: m3[1], isExistingModule: true };
        }
      }
    }

    // Fallback semântico a partir do nome do componente ou da tag
    if (componentName && componentName !== 'Unknown' && !/^(div|span|button|section|article)$/i.test(componentName)) {
      const c = componentName.charAt(0).toLowerCase() + componentName.slice(1);
      return { className: c, isExistingModule: false };
    }

    if (tagName) {
      const t = tagName.toLowerCase();
      const tagMap = {
        button: 'button',
        a: 'link',
        h1: 'title',
        h2: 'heading',
        h3: 'subheading',
        input: 'input',
        textarea: 'textarea',
        ul: 'list',
        li: 'item',
        nav: 'nav',
        header: 'header',
        footer: 'footer',
        div: 'container',
        span: 'label',
        img: 'image',
        section: 'section',
        article: 'article',
        p: 'text',
        form: 'form',
        table: 'table',
      };
      return { className: tagMap[t] || t, isExistingModule: false };
    }

    return { className: 'root', isExistingModule: false };
  }

  function getCssModuleFileName(fileName, componentName) {
    if (fileName) {
      const base = fileName.split(/[\\/]/).pop() || '';
      if (base) {
        return base.replace(/\.(tsx?|jsx?|vue|svelte|html)$/, '.module.css');
      }
    }
    const name = componentName && componentName !== 'Unknown' ? componentName : 'Component';
    return `${name}.module.css`;
  }

  /**
   * Resolve o arquivo `.module.css` real do elemento, em ordem de confiabilidade:
   *  1. Vite (dev): a folha injetada `<style data-vite-dev-id="/src/Foo.module.css">` que contém a classe com hash;
   *  2. Webpack / Next / CRA: o prefixo da classe (`Foo_button__hash` -> `Foo.module.css`);
   *  3. Heurística por `fileName`/`componentName` (`getCssModuleFileName`).
   * O `fileName` do Fiber costuma ser o local onde o JSX foi escrito (call-site), não a definição do componente.
   */
  function resolveCssModuleFileName(rawClasses, fileName, componentName, doc) {
    const tokens = (rawClasses || '').trim().split(/\s+/).filter(Boolean);
    const targetDoc = doc ?? (typeof document !== 'undefined' ? document : null);

    if (targetDoc && tokens.length > 0) {
      try {
        const sheets = targetDoc.querySelectorAll('style[data-vite-dev-id]');
        for (const sheet of Array.from(sheets)) {
          const devId = sheet.getAttribute('data-vite-dev-id') || '';
          if (!/\.module\.(css|scss|sass|less)(\?|$)/.test(devId)) continue;
          const css = sheet.textContent || '';
          if (tokens.some((t) => css.includes(`.${t}`))) {
            const base = devId.split('?')[0].split(/[\\/]/).pop();
            if (base) return base;
          }
        }
      } catch {
        /* ignora e segue para heurísticas */
      }
    }

    for (const token of tokens) {
      const m = token.match(/^([A-Za-z0-9-]+)_[a-zA-Z][a-zA-Z0-9_-]*__[a-zA-Z0-9_-]+$/);
      if (m) return `${m[1]}.module.css`;
    }

    return getCssModuleFileName(fileName, componentName);
  }

  const CSS_PROP_MAP = {
    backgroundColor: 'background-color',
    borderRadius: 'border-radius',
    borderTopLeftRadius: 'border-top-left-radius',
    borderTopRightRadius: 'border-top-right-radius',
    borderBottomLeftRadius: 'border-bottom-left-radius',
    borderBottomRightRadius: 'border-bottom-right-radius',
    borderWidth: 'border-width',
    borderColor: 'border-color',
    borderStyle: 'border-style',
    fontFamily: 'font-family',
    fontSize: 'font-size',
    fontWeight: 'font-weight',
    lineHeight: 'line-height',
    letterSpacing: 'letter-spacing',
    textAlign: 'text-align',
    paddingTop: 'padding-top',
    paddingRight: 'padding-right',
    paddingBottom: 'padding-bottom',
    paddingLeft: 'padding-left',
    marginTop: 'margin-top',
    marginRight: 'margin-right',
    marginBottom: 'margin-bottom',
    marginLeft: 'margin-left',
    flexDirection: 'flex-direction',
    alignItems: 'align-items',
    justifyContent: 'justify-content',
    boxShadow: 'box-shadow',
    transitionProperty: 'transition-property',
    transitionDuration: 'transition-duration',
    transitionTimingFunction: 'transition-timing-function',
  };

  /** Arredonda valores medidos do navegador (ex.: 13.3333px -> 13.33px) para ficarem legíveis no diff. */
  function tidyCssValue(value) {
    return value.replace(/(\d+\.\d{3,})(px|rem|em|%)?/g, (_m, num, unit) => {
      return `${parseFloat(parseFloat(num).toFixed(2))}${unit || ''}`;
    });
  }

  function toKebabCase(prop) {
    if (CSS_PROP_MAP[prop]) return CSS_PROP_MAP[prop];
    return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  }

  function generateCssModuleRule(record, className) {
    const diffLines = [];
    const cleanLines = [];
    let hasStyles = false;

    // 1. Bloco Principal (.className)
    const baseDiffs = record.cascadeDiffs?.default || {};
    const baseEntries = Object.entries(baseDiffs).filter(([_, d]) => !d.isPreloaded);

    const nudge = record.geometryDiff?.nudgeOffset;
    // geometryDiff espelha width/height/minHeight de cascadeDiffs.default: só emite aqui o que o
    // bloco base ainda não trouxe (senão a propriedade sairia duplicada).
    const baseProps = new Set(baseEntries.map(([prop]) => prop));
    const geomW = baseProps.has('width') ? undefined : record.geometryDiff?.width;
    const geomH = baseProps.has('height') || baseProps.has('minHeight') ? undefined : record.geometryDiff?.height;

    const hasBaseContent = baseEntries.length > 0 || Boolean(nudge) || Boolean(geomW) || Boolean(geomH);

    diffLines.push(`.${className} {`);
    cleanLines.push(`.${className} {`);

    if (hasBaseContent) {
      hasStyles = true;
      for (const [prop, diff] of baseEntries) {
        const kebab = toKebabCase(prop);
        if (diff.before && diff.before !== diff.after) {
          diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
        }
        diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
        cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
      }

      if (nudge && (nudge.deltaX !== 0 || nudge.deltaY !== 0)) {
        diffLines.push(`+  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
        cleanLines.push(`  transform: translate(${nudge.deltaX}px, ${nudge.deltaY}px);`);
      }

      if (geomW) {
        diffLines.push(`+  width: ${tidyCssValue(geomW.after)};`);
        cleanLines.push(`  width: ${tidyCssValue(geomW.after)};`);
      }
      if (geomH) {
        diffLines.push(`+  height: ${tidyCssValue(geomH.after)};`);
        cleanLines.push(`  height: ${tidyCssValue(geomH.after)};`);
      }
    } else {
      diffLines.push(`   /* Nenhuma propriedade base alterada */`);
      cleanLines.push(`   /* Nenhuma propriedade base alterada */`);
    }

    diffLines.push(`}`);
    cleanLines.push(`}`);

    // 2. Estados Interativos (:hover, :focus, :active, etc.)
    const stateSelectors = {
      hover: `.${className}:hover`,
      focus: `.${className}:focus`,
      active: `.${className}:active`,
      open: `.${className}[data-state="open"]`,
      disabled: `.${className}:disabled`,
    };

    if (record.cascadeDiffs) {
      for (const [state, sel] of Object.entries(stateSelectors)) {
        const branch = record.cascadeDiffs[state];
        if (!branch) continue;
        const validEntries = Object.entries(branch).filter(([_, d]) => !d.isPreloaded);
        if (validEntries.length > 0) {
          hasStyles = true;
          diffLines.push('');
          cleanLines.push('');
          diffLines.push(`${sel} {`);
          cleanLines.push(`${sel} {`);
          for (const [prop, diff] of validEntries) {
            const kebab = toKebabCase(prop);
            if (diff.before && diff.before !== diff.after) {
              diffLines.push(`-  ${kebab}: ${tidyCssValue(diff.before)};`);
            }
            diffLines.push(`+  ${kebab}: ${tidyCssValue(diff.after)};`);
            cleanLines.push(`  ${kebab}: ${tidyCssValue(diff.after)};`);
          }
          diffLines.push(`}`);
          cleanLines.push(`}`);
        }
      }
    }

    return {
      rules: diffLines.join('\n'),
      diffLines,
      cleanCss: cleanLines.join('\n'),
      hasStyles,
    };
  }

  function mergeTailwindClasses(originalClasses, newClasses) {
    if (!originalClasses || !originalClasses.trim()) {
      return (newClasses || []).join(' ');
    }
    if (!newClasses || newClasses.length === 0) {
      return originalClasses.trim();
    }

    const origTokens = originalClasses.trim().split(/\s+/);

    const getUtilityPrefix = (cls) => {
      const parts = cls.split(':');
      const base = parts.pop() || '';
      const modifier = parts.join(':');

      let category = '';
      if (base.startsWith('bg-')) category = 'bg';
      else if (base.startsWith('text-')) category = base.match(/^text-(xs|sm|base|lg|xl|\d+xl|\[\d+px\])$/) ? 'text-size' : 'text-color';
      else if (base.startsWith('p-') || base.startsWith('px-') || base.startsWith('py-') || base.startsWith('pt-') || base.startsWith('pb-') || base.startsWith('pl-') || base.startsWith('pr-')) {
        category = base.split('-')[0];
      } else if (base.startsWith('m-') || base.startsWith('mx-') || base.startsWith('my-') || base.startsWith('mt-') || base.startsWith('mb-') || base.startsWith('ml-') || base.startsWith('mr-')) {
        category = base.split('-')[0];
      } else if (base.startsWith('rounded')) {
        category = base.startsWith('rounded-t-') || base.startsWith('rounded-b-') || base.startsWith('rounded-l-') || base.startsWith('rounded-r-') ? base.slice(0, 9) : 'rounded';
      } else if (base.startsWith('border-') || base === 'border') {
        if (base === 'border' || base.match(/^border-(0|2|4|8|\[\d+px\])$/)) category = 'border-width';
        else if (['border-solid', 'border-dashed', 'border-dotted', 'border-none'].includes(base)) category = 'border-style';
        else category = 'border-color';
      } else if (base.startsWith('font-')) category = 'font';
      else if (base.startsWith('gap-')) category = 'gap';
      else if (base.startsWith('w-')) category = 'w';
      else if (base.startsWith('h-')) category = 'h';
      else if (base.startsWith('opacity-')) category = 'opacity';
      else if (base.startsWith('translate-x-')) category = 'translate-x';
      else if (base.startsWith('translate-y-')) category = 'translate-y';
      else category = base;

      return modifier ? `${modifier}:${category}` : category;
    };

    const finalClasses = [];
    const handledNew = new Set();

    for (const token of origTokens) {
      const tokenCat = getUtilityPrefix(token);
      const repIdx = newClasses.findIndex((nc) => getUtilityPrefix(nc) === tokenCat);
      if (repIdx !== -1) {
        const rep = newClasses[repIdx];
        if (!handledNew.has(rep)) {
          finalClasses.push(rep);
          handledNew.add(rep);
        }
      } else {
        finalClasses.push(token);
      }
    }

    for (const nc of newClasses) {
      if (!handledNew.has(nc)) {
        finalClasses.push(nc);
        handledNew.add(nc);
      }
    }

    return finalClasses.join(' ');
  }

  function generateJsxDiffSnippet(record, primaryFrame, format, el) {
    const isCustom =
      primaryFrame.componentName &&
      primaryFrame.componentName !== 'Unknown' &&
      primaryFrame.componentName !== record.tagName.toUpperCase() &&
      /^[A-Z]/.test(primaryFrame.componentName);
    const jsxTag = isCustom ? primaryFrame.componentName : record.tagName;
    const isSelfClosing = /^(input|img|br|hr|meta|link)$/i.test(record.tagName);

    const origClasses = (record.originalClasses || '').trim();

    // Compila classes novas do Tailwind
    const compiledTailwind = [];
    if (record.cascadeDiffs) {
      for (const branch of Object.values(record.cascadeDiffs)) {
        if (!branch) continue;
        for (const diff of Object.values(branch)) {
          if (diff?.tailwindIntent && !diff.isPreloaded) {
            compiledTailwind.push(diff.tailwindIntent);
          }
        }
      }
    }
    if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
      const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
      if (!compiledTailwind.includes(nudgeCls)) {
        compiledTailwind.push(nudgeCls);
      }
    }

    const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
    const cssRule = generateCssModuleRule(record, cssMod.className);

    let beforeTag = '';
    let afterTag = '';
    let tagChanged = false;

    if (format === 'tailwind') {
      const afterClasses = mergeTailwindClasses(origClasses, compiledTailwind);
      beforeTag = origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`;
      afterTag = afterClasses ? `<${jsxTag} className="${afterClasses}">` : `<${jsxTag}>`;
      tagChanged = compiledTailwind.length > 0 && beforeTag !== afterTag;
    } else {
      // CSS Modules
      beforeTag = cssMod.isExistingModule
        ? `<${jsxTag} className={styles.${cssMod.className}}>`
        : (origClasses ? `<${jsxTag} className="${origClasses}">` : `<${jsxTag}>`);
      afterTag = `<${jsxTag} className={styles.${cssMod.className}}>`;
      tagChanged = beforeTag !== afterTag;
    }

    const textChanged = Boolean(
      record.textDiff &&
      record.textDiff.original !== record.textDiff.current &&
      record.textDiff.original.trim() !== record.textDiff.current.trim()
    );

    const layoutAction = record.layoutAction;

    const hasChanges =
      (format === 'tailwind' ? tagChanged : (tagChanged || cssRule.hasStyles)) ||
      textChanged ||
      Boolean(layoutAction);

    const diffLines = [];

    if (!hasChanges) {
      diffLines.push(`// Nenhum diff ainda. Ajuste estilos, dimensões ou texto no canvas.`);
      if (isSelfClosing) {
        diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
      } else {
        diffLines.push(`  ${afterTag}`);
        const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
        diffLines.push(`    ${text}`);
        diffLines.push(`  </${jsxTag}>`);
      }
    } else {
      // Em CSS Modules a tag costuma ficar estável: avisa que o diff real vive no .module.css
      if (format === 'css-modules' && !tagChanged && !textChanged && !layoutAction && cssRule.hasStyles) {
        diffLines.push(`// className inalterado — mudanças em ${resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName)}`);
      }
      // Renderiza com marcadores de diff (- / +)
      if (isSelfClosing) {
        if (tagChanged) {
          diffLines.push(`- ${beforeTag.replace(/>$/, ' />')}`);
          diffLines.push(`+ ${afterTag.replace(/>$/, ' />')}`);
        } else {
          diffLines.push(`  ${afterTag.replace(/>$/, ' />')}`);
        }
      } else {
        // Tag de Abertura
        if (tagChanged) {
          diffLines.push(`- ${beforeTag}`);
          diffLines.push(`+ ${afterTag}`);
        } else {
          diffLines.push(`  ${afterTag}`);
        }

        // Reordenação de nós / .map()
        if (layoutAction) {
          if (layoutAction.isMapList) {
            diffLines.push(`-   {/* Item anterior: #${layoutAction.previousIndex + 1} */}`);
            diffLines.push(`+   {/* Item reordenado: #${layoutAction.newIndex + 1} no array .map()${layoutAction.itemKey ? ` (key: "${layoutAction.itemKey}")` : ''} */}`);
          } else {
            diffLines.push(`-   {/* Posição anterior: nó #${layoutAction.previousIndex + 1} */}`);
            diffLines.push(`+   {/* Nova posição: nó #${layoutAction.newIndex + 1} */}`);
          }
        }

        // Conteúdo / Texto
        if (textChanged) {
          diffLines.push(`-   ${record.textDiff.original}`);
          diffLines.push(`+   ${record.textDiff.current}`);
        } else {
          const text = el.children.length > 0 ? '{children}' : (el.textContent?.trim() || '{children}');
          diffLines.push(`    ${text}`);
        }

        // Tag de Fechamento
        diffLines.push(`  </${jsxTag}>`);
      }
    }

    const rawDiff = diffLines.join('\n');
    const formattedHtml = diffLines
      .map((line) => {
        if (line.startsWith('- ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
        }
        if (line.startsWith('+ ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
        }
        if (line.startsWith('//') || line.startsWith('/*')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
        }
        return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
      })
      .join('');

    return { rawDiff, formattedHtml, hasChanges };
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/field-menu.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: menu de presets dos fields
   * `position: fixed` no ui-layer, teclado ↑↓/Home/End/Enter/Esc. O preset grava no alvo capturado ao ABRIR o menu
   * (`openMenu.editCtx`), nunca na seleção do momento do clique. Funções com `this` = FloatingHUD.
   */



  function createFieldMenu() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const menu = document.createElement('div');
    menu.className = 'ajeito-menu ajeito-hud-menu';
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    this.uiLayer.appendChild(menu);
    this.menuEl = menu;

    // Rolar o corpo do HUD reposiciona o menu junto do field
    this.hudEl.addEventListener('scroll', () => this.positionFieldMenu(), true);

    menu.addEventListener('click', (e) => {
      const item = (e.target)?.closest('.ajeito-menu-item');
      if (!item) return;
      e.preventDefault();
      const trigger = this.openMenu?.trigger || null;
      // O alvo é o capturado ao ABRIR o menu. Sem menu aberto (clique tardio num item que sobrou de
      // outra seleção) não há alvo: ignora em vez de adivinhar pela seleção atual.
      const editCtx = this.openMenu?.editCtx || null;
      this.closeFieldMenu();
      if (!editCtx) return;
      this.applyPresetFromItem(item, editCtx);
      // Devolve o foco ao field equivalente após o re-render
      const key = trigger?.dataset.fieldMenu;
      if (key) {
        (this.hudEl.querySelector(`[data-field-menu="${key}"]`))?.focus?.();
      }
    });

    menu.addEventListener('keydown', (e) => {
      const items = Array.from(menu.querySelectorAll('.ajeito-menu-item'));
      if (items.length === 0) return;
      const root = menu.getRootNode();
      const active = (root && root.activeElement);
      const idx = active ? items.indexOf(active) : -1;
      const focusAt = (i) => {
        const next = items[(i + items.length) % items.length];
        items.forEach((it) => it.classList.remove('ajeito-menu-item--focused'));
        next.classList.add('ajeito-menu-item--focused');
        next.focus({ preventScroll: true });
      };

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusAt(idx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusAt(idx <= 0 ? items.length - 1 : idx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        focusAt(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        focusAt(items.length - 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const trigger = this.openMenu?.trigger;
        this.closeFieldMenu();
        trigger?.focus?.();
      } else if (e.key === 'Tab') {
        this.closeFieldMenu();
      }
    });
  }

  function toggleFieldMenu(key, trigger, editCtx) {
    if (this.openMenu && this.openMenu.key === key) {
      this.closeFieldMenu();
      return;
    }
    this.openFieldMenu(key, trigger, true, editCtx);
  }

  function openFieldMenu(key, trigger, focusItem = true, editCtx = this.renderEditCtx) {
    const menu = this.menuEl;
    const html = this.fieldMenus.get(key);
    if (!menu || !html) return;

    if (this.openMenu && this.openMenu.trigger !== trigger) {
      this.openMenu.trigger.setAttribute('aria-expanded', 'false');
    }

    // Enquanto o menu está aberto, o Esc pertence a ele (o EventShield não limpa a seleção)
    let suppressedShield = this.openMenu?.suppressedShield || false;
    if (!suppressedShield && !this.activeInlineEdit) {
      this.shield.setInlineEditingText(true);
      suppressedShield = true;
    }

    if (menu.innerHTML !== html) menu.innerHTML = html;
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    this.openMenu = { key, trigger, suppressedShield, editCtx };
    this.positionFieldMenu();

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.boundMenuOutsidePointer, true);
      window.addEventListener('resize', this.boundMenuViewportChange);
    }

    if (focusItem) {
      const target =
        (menu.querySelector('.ajeito-menu-item--current')) ||
        (menu.querySelector('.ajeito-menu-item'));
      if (target) {
        target.classList.add('ajeito-menu-item--focused');
        target.focus?.({ preventScroll: true });
      }
    }
  }

  function positionFieldMenu() {
    const menu = this.menuEl;
    if (!menu || !this.openMenu || menu.hidden) return;
    const trigger = this.openMenu.trigger;
    const anchor = (trigger.closest('.ajeito-field')) || trigger;
    if (typeof anchor.getBoundingClientRect !== 'function') return;
    const rect = anchor.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    menu.style.minWidth = `${Math.round(Math.max(120, rect.width))}px`;
    const menuW = menu.offsetWidth || Math.max(120, rect.width);
    const menuH = menu.offsetHeight || 160;

    let left = rect.left;
    left = Math.max(8, Math.min(vw - menuW - 8, left));
    let top = rect.bottom + 4;
    if (top + menuH > vh - 8) {
      top = Math.max(8, rect.top - menuH - 4);
    }
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  function handleMenuOutsidePointer(e) {
    if (!this.openMenu || !this.menuEl) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (path.includes(this.menuEl)) return;
    // Clique no próprio gatilho: o handler de click alterna (fecha)
    if (path.includes(this.openMenu.trigger)) return;
    this.closeFieldMenu();
  }

  function closeFieldMenu() {
    const state = this.openMenu;
    this.openMenu = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.boundMenuOutsidePointer, true);
      window.removeEventListener('resize', this.boundMenuViewportChange);
    }
    if (this.menuEl) {
      this.menuEl.hidden = true;
      this.menuEl.innerHTML = '';
    }
    if (state) {
      state.trigger.setAttribute('aria-expanded', 'false');
      if (state.suppressedShield && !this.activeInlineEdit) {
        this.shield.setInlineEditingText(false);
      }
    }
  }

  /** Aplica o preset escolhido num item de menu (mesmos data-attrs dos antigos chips). */
  function applyPresetFromItem(item, ctx) {
    const data = item.dataset;
    if (data.fontFamilyReset !== undefined) {
      // "Padrão do elemento": remove a sobrescrita de família de CADA alvo capturado (volta ao original)
      this.resetEditToOriginal(ctx, 'fontFamily');
    } else if (data.prop) {
      const prop = data.prop;
      const val = data.val || '';
      this.applyEdit(ctx, prop, val, {
        exactValueRequested: false,
        ...(data.twIntent ? { tailwindIntent: data.twIntent } : {}),
      });
      if (prop === 'borderWidth' && val !== '0px') {
        this.applyEdit(ctx, 'borderStyle', 'solid');
      }
    } else if (data.transitionProp !== undefined) {
      this.applyEdit(ctx, 'transitionProperty', data.transitionProp || 'none');
    } else if (data.transitionDuration !== undefined) {
      this.applyEdit(ctx, 'transitionDuration', data.transitionDuration || '200ms');
    } else if (data.transitionEase !== undefined) {
      this.applyEdit(ctx, 'transitionTimingFunction', data.transitionEase || 'ease-in-out');
    } else {
      return;
    }
    // Só redesenha o painel se ele ainda descreve o alvo do preset (senão pertence a outra seleção)
    if (ctx.epoch === this.renderEpoch) this.renderContent();
    this.onUpdateOverlay();
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/field-controls.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: controles reutilizáveis (HTML)
   * Accordion, field numérico 24px com scrubber e field-dropdown. Funções com `this` = FloatingHUD.
   */



  function renderAccordionSection(sectionId, title, statusHtml, bodyHtml) {
    const isOpen = this.openSections.has(sectionId);
    return `
        <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
          <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="ajeito-accordion-body-${sectionId}" data-accordion-header="${sectionId}">
            <div class="ajeito-accordion-title">
              <span class="ajeito-accordion-chevron" aria-hidden="true">${AjeitoIcons.chevronRight(12)}</span>
              <span class="ajeito-accordion-heading">${title}</span>
            </div>
            <div class="ajeito-accordion-status">
              ${statusHtml}
            </div>
          </div>
          <div class="ajeito-accordion-body" id="ajeito-accordion-body-${sectionId}"${isOpen ? '' : ' hidden'}>
            ${bodyHtml}
          </div>
        </div>
      `;
  }

  /** Field numérico 24px estilo Figma: [prefixo/scrubber][input mono][unidade][menu de presets]. */
  function renderNumberField(opts) {
    const prefix = opts.scrubbable !== false
      ? `<span class="ajeito-field-prefix ajeito-scrubber-label" title="${SCRUBBER_HINT}">${opts.icon}</span>`
      : `<span class="ajeito-field-prefix ajeito-field-prefix--static" aria-hidden="true">${opts.icon}</span>`;
    const menuBtn = opts.menuKey
      ? `<button type="button" class="ajeito-field-menu-btn" data-field-menu="${opts.menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="Valores de ${opts.label.toLowerCase()}" title="Valores predefinidos">${AjeitoIcons.chevronDown(12)}</button>`
      : '';
    return `
        <div class="ajeito-prop">
          <label class="ajeito-prop-caption" for="${opts.inputId}">${opts.label}</label>
          <div class="ajeito-field ajeito-scrubber-field" id="${opts.fieldId}">
            ${prefix}
            <input type="number" class="ajeito-field-input" id="${opts.inputId}" value="${opts.value}" inputmode="decimal" />
            <span class="ajeito-field-suffix">${opts.unit}</span>
            ${menuBtn}
          </div>
        </div>`;
  }

  /** Field-dropdown: o field inteiro abre o menu de opções. */
  function renderSelectField(label, valueLabel, menuKey) {
    return `
        <div class="ajeito-prop">
          <span class="ajeito-prop-caption">${label}</span>
          <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="${menuKey}" aria-haspopup="menu" aria-expanded="false" aria-label="${label}: ${escapeHtml(valueLabel)}">
            <span class="ajeito-field-value">${escapeHtml(valueLabel)}</span>
            <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
          </button>
        </div>`;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/inline-edit.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: edição de texto inline
   * `contentEditable` com preservação de filhos JSX, rich-text e barra flutuante. Funções com `this` = FloatingHUD.
   */



  /**
   * Localiza o primeiro nó de texto editável direto dentro do elemento ou de seus filhos,
   * ignorando elementos marcados como protegidos (ilhas void de ícones/badges).
   */
  function findFirstEditableTextNode(node) {
    if (node.nodeType === 3 /* Node.TEXT_NODE */) {
      if ((node.textContent || '').trim().length > 0) {
        return node;
      }
    }
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      if (child.nodeType === 1 /* Node.ELEMENT_NODE */) {
        const childEl = child;
        if (
          childEl.getAttribute('contenteditable') === 'false' ||
          childEl.getAttribute('data-ajeito-preserved') === 'true'
        ) {
          continue; // Pula ícones e nós filhos protegidos
        }
      }
      const found = this.findFirstEditableTextNode(child);
      if (found) return found;
    }
    return null;
  }

  function toggleInlineCodeFormat(containerEl) {
    if (typeof window === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);

    let parent = sel.anchorNode?.parentElement;
    let codeEl = null;
    while (parent && containerEl.contains(parent)) {
      if (parent.tagName === 'CODE') {
        codeEl = parent;
        break;
      }
      parent = parent.parentElement;
    }

    if (codeEl) {
      const parentNode = codeEl.parentNode;
      if (parentNode) {
        while (codeEl.firstChild) {
          parentNode.insertBefore(codeEl.firstChild, codeEl);
        }
        parentNode.removeChild(codeEl);
      }
    } else if (!range.collapsed) {
      const content = range.extractContents();
      const codeNode = document.createElement('code');
      codeNode.appendChild(content);
      range.insertNode(codeNode);
      range.selectNodeContents(codeNode);
    }
  }

  function removeInlineToolbar() {
    if (this.inlineToolbarEl) {
      this.inlineToolbarEl.remove();
      this.inlineToolbarEl = null;
    }
  }

  /**
   * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão,
   * garantindo a preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots), detecção
   * de interpolações dinâmicas e suporte completo a atalhos e barra flutuante de rich-text.
   */
  function enableInlineTextEdit(el) {
    if (this.activeInlineEdit) {
      this.finishCurrentInlineEdit();
    }

    const originalHtml = el.innerHTML;
    const originalText = el.textContent || '';

    this.removeInlineToolbar();

    // 1. ANÁLISE DE FILHOS ESTRUTURAIS E INTERPOLAÇÕES
    const preservedChildren = detectPreservedChildren(el);
    const interpInfo = detectInterpolations(el);
    const hasPreserved = preservedChildren.length > 0;
    const hasInterp = interpInfo.hasInterpolations;

    const protectedElements = [];

    // 2. ISOLAMENTO E PROTEÇÃO DE NÓS FILHOS (Ícones, Badges, Slots)
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
        const childEl = node;
        const tag = childEl.tagName.toLowerCase();
        const isRichTextFormatTag = ['strong', 'b', 'em', 'i', 'u', 'code', 's', 'del', 'br'].includes(tag);
        if (!isRichTextFormatTag) {
          protectedElements.push({
            el: childEl,
            prevContentEditable: childEl.getAttribute('contenteditable'),
            hadInlineStyle: childEl.hasAttribute('style'),
            prevUserSelect: childEl.style.userSelect,
            prevPointerEvents: childEl.style.pointerEvents,
          });
          childEl.setAttribute('contenteditable', 'false');
          childEl.setAttribute('data-ajeito-preserved', 'true');
          childEl.style.userSelect = 'none';
          childEl.style.pointerEvents = 'none';
        }
      }
    });

    // Atributo `contenteditable` ORIGINAL do elemento (null = ausente): restaurado exatamente na saída,
    // em vez de deixar `contenteditable="false"` (que mudaria o DOM/semântica do app do usuário).
    const prevContentEditableAttr = el.getAttribute('contenteditable');
    const restoreContentEditable = () => {
      if (prevContentEditableAttr === null) {
        el.removeAttribute('contenteditable');
      } else {
        el.setAttribute('contenteditable', prevContentEditableAttr);
      }
    };

    this.shield.setInlineEditingText(true);
    el.setAttribute('contenteditable', 'true');
    if (typeof el.focus === 'function') el.focus();

    // 3. SELEÇÃO CIRÚRGICA: Seleciona apenas o nó de texto, NUNCA o elemento inteiro
    if (typeof window !== 'undefined' && typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        const targetTextNode = this.findFirstEditableTextNode(el);
        if (targetTextNode) {
          range.selectNodeContents(targetTextNode);
        } else {
          range.selectNodeContents(el);
        }
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }

    // 4. BARRA DE FERRAMENTAS FLUTUANTE DE RICH-TEXT & PRESERVAÇÃO
    let toolbar = null;
    let positionToolbar = () => {};
    let updateButtonStates = () => {};

    if (typeof document !== 'undefined' && typeof document.createElement === 'function' && this.uiLayer) {
      toolbar = document.createElement('div');
      toolbar.className = 'ajeito-inline-toolbar';

      let badgesHtml = '';
      if (hasPreserved) {
        const count = preservedChildren.length;
        const label = count === 1 ? '1 ícone preservado' : `${count} ícones preservados`;
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Ícones e filhos JSX ficam protegidos durante a edição">${AjeitoIcons.lock(10)}${label}</span>`;
      }
      if (hasInterp) {
        badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">${AjeitoIcons.code(10)}Expressão JSX</span>`;
      }

      toolbar.setAttribute('role', 'toolbar');
      toolbar.setAttribute('aria-label', 'Formatação do texto');
      toolbar.innerHTML = `
          ${badgesHtml ? `${badgesHtml}<div class="ajeito-inline-divider" aria-hidden="true"></div>` : ''}
          <div class="ajeito-inline-group">
            <button type="button" class="ajeito-inline-btn" data-cmd="bold" aria-label="Negrito (Ctrl+B)" title="Negrito (Ctrl+B)">${AjeitoIcons.bold(14)}</button>
            <button type="button" class="ajeito-inline-btn" data-cmd="italic" aria-label="Itálico (Ctrl+I)" title="Itálico (Ctrl+I)">${AjeitoIcons.italic(14)}</button>
            <button type="button" class="ajeito-inline-btn" data-cmd="underline" aria-label="Sublinhado (Ctrl+U)" title="Sublinhado (Ctrl+U)">${AjeitoIcons.underline(14)}</button>
            <button type="button" class="ajeito-inline-btn" data-cmd="code" aria-label="Código (Ctrl+E)" title="Código (Ctrl+E)">${AjeitoIcons.code(14)}</button>
          </div>
          <div class="ajeito-inline-divider" aria-hidden="true"></div>
          <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" aria-label="Confirmar (Enter)" title="Confirmar (Enter)">${AjeitoIcons.check(14)}</button>
          <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" aria-label="Cancelar (Esc)" title="Cancelar (Esc)">${AjeitoIcons.x(14)}</button>
        `;

      this.uiLayer.appendChild(toolbar);
      this.inlineToolbarEl = toolbar;

      positionToolbar = () => {
        if (!toolbar || typeof el.getBoundingClientRect !== 'function') return;
        const rect = el.getBoundingClientRect();
        const tbWidth = toolbar.offsetWidth || 230;
        const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
        let left = rect.left + rect.width / 2 - tbWidth / 2;
        left = Math.max(12, Math.min(winWidth - tbWidth - 12, left));
        let top = rect.top - 42;
        if (top < 10) {
          top = rect.bottom + 8;
        }
        toolbar.style.left = `${Math.round(left)}px`;
        toolbar.style.top = `${Math.round(top)}px`;
      };
      positionToolbar();

      updateButtonStates = () => {
        if (!toolbar || typeof document.queryCommandState !== 'function') return;
        const isBold = document.queryCommandState('bold');
        const isItalic = document.queryCommandState('italic');
        const isUnderline = document.queryCommandState('underline');
        const setPressed = (cmd, on) => {
          const btn = toolbar?.querySelector(`[data-cmd="${cmd}"]`);
          btn?.classList.toggle('ajeito-inline-btn--active', on);
          btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
        };
        setPressed('bold', Boolean(isBold));
        setPressed('italic', Boolean(isItalic));
        setPressed('underline', Boolean(isUnderline));
      };

      toolbar.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = (e.target)?.closest('button');
        if (!target) return;

        const cmd = target.dataset.cmd;
        const action = target.dataset.action;

        if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
          if (typeof document.execCommand === 'function') {
            document.execCommand(cmd, false);
            updateButtonStates();
          }
        } else if (cmd === 'code') {
          this.toggleInlineCodeFormat(el);
        } else if (action === 'confirm') {
          finishEdit();
        } else if (action === 'cancel') {
          cancelEdit();
        }
      });
    }

    const cleanupProtectedElements = () => {
      protectedElements.forEach(({ el: child, prevContentEditable, hadInlineStyle, prevUserSelect, prevPointerEvents }) => {
        if (prevContentEditable !== null) {
          child.setAttribute('contenteditable', prevContentEditable);
        } else {
          child.removeAttribute('contenteditable');
        }
        child.removeAttribute('data-ajeito-preserved');
        child.style.userSelect = prevUserSelect;
        child.style.pointerEvents = prevPointerEvents;
        if (!hadInlineStyle && !child.style.cssText) child.removeAttribute('style');
      });
    };

    let isDone = false;

    const onWindowPointerDown = (e) => {
      const target = e.target;
      if (!target) return;
      if (el.contains(target) || (toolbar && toolbar.contains(target))) {
        return;
      }
      finishEdit();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', onWindowPointerDown, true);
    }

    const cancelEdit = () => {
      if (isDone) return;
      isDone = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onWindowPointerDown, true);
      }
      this.activeInlineEdit = null;
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('keydown', onKey);
      if (typeof document !== 'undefined') {
        document.removeEventListener('selectionchange', updateButtonStates);
      }

      el.innerHTML = originalHtml;
      cleanupProtectedElements();
      restoreContentEditable();
      this.shield.setInlineEditingText(false);
      this.removeInlineToolbar();
      this.onUpdateOverlay();
    };

    const finishEdit = () => {
      if (isDone) return;
      isDone = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', onWindowPointerDown, true);
      }
      this.activeInlineEdit = null;
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('keydown', onKey);
      if (typeof document !== 'undefined') {
        document.removeEventListener('selectionchange', updateButtonStates);
      }

      cleanupProtectedElements();
      restoreContentEditable();
      this.shield.setInlineEditingText(false);
      this.removeInlineToolbar();

      const updatedText = el.textContent || '';
      const updatedHtml = el.innerHTML;
      const richTextTags = extractRichTextTags(el);

      if (originalText !== updatedText || originalHtml !== updatedHtml) {
        this.store.recordTextChange(el, originalText, updatedText, {
          originalHtml,
          currentHtml: updatedHtml,
          preservedChildren,
          hasInterpolations: hasInterp,
          interpolationHints: interpInfo.interpolationHints,
          richTextTags,
        });
      }

      this.onUpdateOverlay();
    };

    const onBlur = (e) => {
      if (toolbar && e.relatedTarget && toolbar.contains(e.relatedTarget)) {
        return;
      }
      finishEdit();
    };

    const onKey = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      const restoreFocus = () => {
        const edit = this.hudEl?.querySelector('#ajeito-hud-edit-text');
        const target = edit?.getClientRects().length ? edit : this.hudEl?.querySelector('#ajeito-hud-close');
        target?.focus({ preventScroll: true });
      };
      // Em um <button contenteditable>, o Chrome usa Espaço para ativar o botão.
      // Insira o espaço pelo editor para preservar a seleção e o undo nativos.
      if (el.tagName === 'BUTTON' && e.key === ' ' && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof document.execCommand === 'function') document.execCommand('insertText', false, ' ');
        return;
      }
      const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
      const mod = isMac ? e.metaKey : e.ctrlKey;

      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('bold', false);
          updateButtonStates();
        }
      } else if (mod && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('italic', false);
          updateButtonStates();
        }
      } else if (mod && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        if (typeof document.execCommand === 'function') {
          document.execCommand('underline', false);
          updateButtonStates();
        }
      } else if (mod && (e.key === '`' || e.key.toLowerCase() === 'e')) {
        e.preventDefault();
        this.toggleInlineCodeFormat(el);
      } else if (e.key === 'Enter') {
        if (!e.shiftKey) {
          e.preventDefault();
          finishEdit();
          restoreFocus();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelEdit();
        restoreFocus();
      }
    };

    el.addEventListener('blur', onBlur);
    el.addEventListener('keydown', onKey);
    if (typeof document !== 'undefined') {
      document.addEventListener('selectionchange', updateButtonStates);
    }

    this.activeInlineEdit = {
      element: el,
      finish: finishEdit,
      cancel: cancelEdit,
    };
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/font-family.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: família tipográfica (lógica PURA, sem DOM nem imports).
   * Presets Tailwind (Sans/Serif/Mono), rótulos pt-BR e validação do valor personalizado.
   * Importado pelos testes via `stripTypes`: sem enums e sem parameter properties.
   */

  /** Stacks oficiais do Tailwind (`font-sans`, `font-serif`, `font-mono`) com o rótulo exibido no HUD. */


  const FONT_FAMILY_PRESETS = [
    {
      key: 'sans',
      label: 'Sans',
      value: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
      intent: 'font-sans',
    },
    {
      key: 'serif',
      label: 'Serif',
      value: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
      intent: 'font-serif',
    },
    {
      key: 'mono',
      label: 'Mono',
      value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
      intent: 'font-mono',
    },
  ];

  /** Rótulo do item "sem sobrescrita": o elemento mantém a família que o app dele define. */
  const FONT_FAMILY_DEFAULT_LABEL = 'Padrão do elemento';

  /** Normaliza uma lista de famílias para comparação (sem aspas, minúscula, sem espaços em volta das vírgulas). */
  function normalizeFontFamilyList(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/["']/g, '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .join(',');
  }

  /** Chave do preset Tailwind (`sans` | `serif` | `mono`) cujo stack é igual ao valor, ou `null`. */
  function classifyFontFamily(value) {
    const normalized = normalizeFontFamilyList(value);
    if (!normalized) return null;
    const hit = FONT_FAMILY_PRESETS.find((p) => normalizeFontFamilyList(p.value) === normalized);
    return hit ? hit.key : null;
  }

  /** Primeira família da lista, sem aspas (`"Inter", sans-serif` -> `Inter`). */
  function firstFontFamilyName(value) {
    const first = splitFontFamilyList(String(value || ''))[0] || '';
    return first.replace(/^["']|["']$/g, '').trim();
  }

  /** Texto exibido no field Família: preset (Sans/Serif/Mono), 1ª família do valor próprio ou o padrão. */
  function fontFamilyLabel(value, hasOverride) {
    if (!hasOverride) return FONT_FAMILY_DEFAULT_LABEL;
    const key = classifyFontFamily(value);
    const preset = FONT_FAMILY_PRESETS.find((p) => p.key === key);
    if (preset) return preset.label;
    return firstFontFamilyName(value) || FONT_FAMILY_DEFAULT_LABEL;
  }

  /** Divide uma lista de famílias por vírgulas FORA de aspas e parênteses. */
  function splitFontFamilyList(value) {
    const parts = [];
    let current = '';
    let quote = '';
    let depth = 0;
    for (const ch of value) {
      if (quote) {
        current += ch;
        if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
      } else if (ch === '(') {
        depth += 1;
        current += ch;
      } else if (ch === ')') {
        depth -= 1;
        current += ch;
      } else if (ch === ',' && depth === 0) {
        parts.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    parts.push(current.trim());
    return parts;
  }

   

  const FONT_FAMILY_MAX_LENGTH = 200;
  /** Identificador CSS (nome de família sem aspas): não começa com dígito; aceita Unicode e hífens. */
  const FONT_IDENT = '-?[A-Za-z_\\u00A0-\\uFFFF][\\w\\u00A0-\\uFFFF-]*';
  const UNQUOTED_FAMILY_RE = new RegExp('^' + FONT_IDENT + '(?:\\s+' + FONT_IDENT + ')*$');
  const QUOTED_FAMILY_RE = /^(?:"[^"\\\n]+"|'[^'\\\n]+')$/;
  const VAR_FAMILY_RE = /^var\(\s*--[\w-]+\s*(?:,\s*[^()]+)?\)$/;

  /**
   * Valida o valor digitado no campo de família personalizada. Aceita só uma lista de famílias CSS
   * (nomes, nomes entre aspas, genéricas e `var(--x)`); recusa tudo o que pudesse escapar da declaração
   * (`;`, `{}`, `<>`, `url()`, `!important`, quebras de linha) ou virar CSS inválido.
   */
  function validateFontFamilyInput(raw) {
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) return { ok: false, reason: 'empty' };
    const invalid = (message) => ({ ok: false, reason: 'invalid', message });
    if (text.length > FONT_FAMILY_MAX_LENGTH) return invalid(`Use até ${FONT_FAMILY_MAX_LENGTH} caracteres.`);
    if (/[;{}<>\\@\u0000-\u001f]/.test(text) || /!\s*important|url\s*\(|expression\s*\(/i.test(text)) {
      return invalid('Use só nomes de fonte separados por vírgula.');
    }
    const families = splitFontFamilyList(text);
    for (const family of families) {
      if (!family) return invalid('Há uma vírgula sobrando ou um nome vazio.');
      if (!(UNQUOTED_FAMILY_RE.test(family) || QUOTED_FAMILY_RE.test(family) || VAR_FAMILY_RE.test(family))) {
        return invalid('Nome inválido. Ex.: Inter, "Open Sans", sans-serif');
      }
    }
    const value = families.join(', ');
    // Rede de segurança no navegador real: o próprio CSS decide se a declaração vale.
    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('font-family', value)) {
      return invalid('O navegador não aceitou esse valor.');
    }
    return { ok: true, value };
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/field-menu-presets.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: presets dos menus
   * Monta o HTML dos menus de presets (gap, padding, peso, tamanho, borda, raio, opacidade, cursor, transição).
   */



  /** Valores atuais (lidos da cascata) que marcam o item corrente de cada menu. */
         

  /** Registra em `fieldMenus` o HTML dos presets de cada field (mesmos data-attrs dos antigos chips). */
  function registerFieldMenuPresets(values) {
    const {
      currentGap,
      currentPadding,
      currentFontWeight,
      currentFontFamilyKey,
      fontFamilyIsDefault,
      currentFontSize,
      currentBorderWidth,
      currentRadius,
      currentOpacity,
      currentCursor,
      currentTransProp,
      currentTransDurMs,
      currentTransEase,
    } = values;
    this.fieldMenus.set(
      'gap',
      [0, 4, 8, 12, 16, 24, 32]
        .map((v) => renderMenuItem(`data-prop="gap" data-val="${v}px"`, `${v}`, currentGap === v, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'padding',
      [0, 4, 8, 12, 16, 24, 32]
        .map((v) => renderMenuItem(`data-prop="padding" data-val="${v}px"`, `${v}`, currentPadding === v, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'fontWeight',
      [
        { val: '400', label: 'Regular' },
        { val: '500', label: 'Médio' },
        { val: '600', label: 'Semibold' },
        { val: '700', label: 'Negrito' },
      ]
        .map((w) => renderMenuItem(`data-prop="fontWeight" data-val="${w.val}"`, w.label, currentFontWeight === w.val, w.val))
        .join('')
    );
    this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(currentFontFamilyKey, fontFamilyIsDefault));
    this.fieldMenus.set(
      'fontSize',
      [12, 14, 16, 18, 20, 24]
        .map((s) => renderMenuItem(`data-prop="fontSize" data-val="${s}px"`, `${s}`, currentFontSize === s, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'borderWidth',
      [0, 1, 2, 4]
        .map((bw) => renderMenuItem(`data-prop="borderWidth" data-val="${bw}px"`, `${bw}`, currentBorderWidth === bw, 'px'))
        .join('')
    );
    this.fieldMenus.set(
      'borderRadius',
      [0, 4, 8, 12, 16, 9999]
        .map((v) =>
          renderMenuItem(
            `data-prop="borderRadius" data-val="${v}px"`,
            v === 9999 ? 'Total' : `${v}`,
            v === 9999 ? currentRadius >= 9999 : currentRadius === v,
            v === 9999 ? '9999' : 'px'
          )
        )
        .join('')
    );
    this.fieldMenus.set(
      'opacity',
      [
        { val: '1', label: '100' },
        { val: '0.75', label: '75' },
        { val: '0.6', label: '60' },
        { val: '0.5', label: '50' },
        { val: '0.25', label: '25' },
      ]
        .map((op) => renderMenuItem(`data-prop="opacity" data-val="${op.val}"`, op.label, String(currentOpacity) === op.val, '%'))
        .join('')
    );
    this.fieldMenus.set(
      'cursor',
      [
        { val: 'default', label: 'Padrão' },
        { val: 'pointer', label: 'Mão' },
        { val: 'not-allowed', label: 'Bloqueado' },
      ]
        .map((c) => renderMenuItem(`data-prop="cursor" data-val="${c.val}"`, c.label, currentCursor === c.val, c.val))
        .join('')
    );
    this.fieldMenus.set(
      'transitionProperty',
      [
        { val: 'none', label: 'Nenhuma' },
        { val: 'colors', label: 'Cores' },
        { val: 'all', label: 'Tudo' },
        { val: 'opacity', label: 'Opacidade' },
        { val: 'transform', label: 'Transformação' },
      ]
        .map((p) => renderMenuItem(`data-transition-prop="${p.val}"`, p.label, currentTransProp === p.val))
        .join('')
    );
    this.fieldMenus.set(
      'transitionDuration',
      [
        { val: '150ms', ms: 150 },
        { val: '200ms', ms: 200 },
        { val: '300ms', ms: 300 },
        { val: '500ms', ms: 500 },
      ]
        .map((d) => renderMenuItem(`data-transition-duration="${d.val}"`, `${d.ms}`, currentTransDurMs === d.ms, 'ms'))
        .join('')
    );
    this.fieldMenus.set(
      'transitionEase',
      [
        { val: 'linear', label: 'Linear' },
        { val: 'ease-in', label: 'Entrada' },
        { val: 'ease-out', label: 'Saída' },
        { val: 'ease-in-out', label: 'Entrada e saída' },
      ]
        .map((e) => renderMenuItem(`data-transition-ease="${e.val}"`, e.label, currentTransEase === e.val))
        .join('')
    );
  }

  /**
   * Menu do field Família: "Padrão do elemento" (remove a sobrescrita) + Sans/Serif/Mono do Tailwind.
   * Os presets carregam o valor CSS do stack e a intenção Tailwind (`font-sans`...) nos data-attrs.
   */
  function buildFontFamilyMenuHtml(currentKey, isDefault) {
    const reset = renderMenuItem('data-font-family-reset="true"', FONT_FAMILY_DEFAULT_LABEL, isDefault);
    const presets = FONT_FAMILY_PRESETS.map((p) =>
      renderMenuItem(
        `data-prop="fontFamily" data-val="${escapeHtml(p.value)}" data-tw-intent="${p.intent}"`,
        p.label,
        !isDefault && currentKey === p.key,
        p.intent
      )
    ).join('');
    return reset + presets;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/view-model.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: view-model do render
   * Lê a cascata efetiva e deriva todos os valores que os templates do painel usam (sem escrever HTML).
   */



  /** Resultado de `buildHudViewModel`: tudo o que os templates do painel precisam. */


  /**
   * Deriva os valores do render a partir da cascata efetiva do elemento. Efeitos colaterais, na mesma ordem de
   * sempre: `hudEl.dataset.scope`, limpeza de `fieldMenus` e registro dos presets de cada menu.
   */
  function buildHudViewModel(el) {
    const record = this.store.ensureRecord(el);
    const primaryFrame = record.componentStack[0] || {
      componentName: `<${record.tagName}>`,
      atomicRole: 'atom',
      fileName: null,
    };
    const activeTarget = record.behaviorContext.activeStateTarget || 'default';

    // Borda temática por escopo no HUD
    this.hudEl.dataset.scope = record.targetScope;

    // Lê estilos efetivos com base na cascata CSS (Base -> Pseudo-classes/Estados)
    const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
    const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
    const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
    const familyStyle = this.store.getEffectiveStyle(el, 'fontFamily', activeTarget);
    const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
    const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
    const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
    const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
    const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
    const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);
    const opacityStyle = this.store.getEffectiveStyle(el, 'opacity', activeTarget);
    const cursorStyle = this.store.getEffectiveStyle(el, 'cursor', activeTarget);
    const transPropStyle = this.store.getEffectiveStyle(el, 'transitionProperty', activeTarget);
    const transDurStyle = this.store.getEffectiveStyle(el, 'transitionDuration', activeTarget);
    const transEaseStyle = this.store.getEffectiveStyle(el, 'transitionTimingFunction', activeTarget);

    // Fundo próprio transparente (ex.: <h2> dentro de card escuro): o contraste e o swatch
    // devem usar o fundo efetivo herdado dos ancestrais, nunca um #FFFFFF fictício.
    const ownBgRgb = SessionStore.parseCssColorToRgb(bgStyle.value, true);
    const bgIsInherited = !ownBgRgb;
    // Fundo próprio translúcido (rgb(r g b / 50%), rgba(), hex8, oklch(... / .5); ex.: bg-slate-700/50).
    const ownBgAlpha = SessionStore.parseCssColorToRgba(bgStyle.value)?.[3] ?? 1;
    const ownBgIsTranslucent = Boolean(ownBgRgb) && ownBgAlpha < 1;
    // O campo Fundo mostra o valor DA ABA (cor própria + alfa); a cor composta sobre os ancestrais
    // (valor da aba sobre o fundo real) só alimenta o cálculo de contraste.
    const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el, bgStyle.value) : null;
    const bgHex = compositedOwnBg
      ? SessionStore.rgbToHex(...compositedOwnBg)
      : ownBgRgb
        ? SessionStore.rgbToHex(...ownBgRgb)
        : SessionStore.resolveBackgroundSampling(el).primaryHex;
    const bgOwnHex = ownBgRgb ? SessionStore.rgbToHex(...ownBgRgb) : bgHex;
    const bgAlphaPct = ownBgIsTranslucent ? String(Math.round(ownBgAlpha * 1000) / 10) : '';
    const bgSwatchCss =
      ownBgRgb && ownBgIsTranslucent
        ? `rgba(${ownBgRgb[0]}, ${ownBgRgb[1]}, ${ownBgRgb[2]}, ${Math.round(ownBgAlpha * 1000) / 1000})`
        : bgOwnHex;
    const fgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
    );
    const borderHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
    );

    // Menu de presets aberto antes do re-render: reabre no field equivalente (ou fecha se sumiu)
    const reopenMenuKey = this.openMenu ? this.openMenu.key : null;
    this.fieldMenus.clear();

    // Reconhecimento de Tokens Oficiais da Paleta Tailwind CSS (tailwind.config)
    // A propriedade desempata tokens de mesmo hex (`ink` no Texto, `page` no Fundo; nunca `selection-text`)
    const bgToken = SessionStore.findTailwindToken(bgOwnHex, 'backgroundColor');
    const fgToken = SessionStore.findTailwindToken(fgHex, 'color');
    const borderToken = SessionStore.findTailwindToken(borderHex, 'borderColor');

    const palette = SessionStore.getTailwindPalette();
    // Cores do tema sem família/tom (`primary`, `brand`) não cabem na grade `família-tom`: ganham o grupo "Projeto".
    const projectColors = SessionStore.getCustomTailwindFlatColors();
    const projectEntries = Object.entries(projectColors);
    const PROJECT_GROUP = '@projeto';
    const isProjectGroup = this.selectedPaletteFamily === PROJECT_GROUP && projectEntries.length > 0;
    // Família pedida que não existe mais (ex.: grupo "Projeto" sumiu do tema): cai em `blue`, com o token certo.
    const requestedFamily = this.selectedPaletteFamily || 'blue';
    const currentFamily = isProjectGroup ? 'Projeto' : palette[requestedFamily] ? requestedFamily : 'blue';
    const shadesObj = isProjectGroup ? {} : palette[currentFamily] || {};
    const activePaletteHex = (
      this.activePaletteTarget === 'bg' ? bgOwnHex : this.activePaletteTarget === 'fg' ? fgHex : borderHex
    ).toLowerCase();

    const renderFamilyBtn = (id, label, dotColor, isActive) =>
      `<button type="button" class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${id}" aria-pressed="${isActive ? 'true' : 'false'}" aria-label="${label}" title="${label}"><span class="ajeito-family-dot" style="--swatch:${dotColor};"></span></button>`;
    const paletteFamiliesHtml =
      Object.keys(palette)
        .map((family) =>
          renderFamilyBtn(family, family, palette[family]['500'] || '#3b82f6', !isProjectGroup && family === currentFamily)
        )
        .join('') +
      (projectEntries.length > 0 ? renderFamilyBtn(PROJECT_GROUP, 'Projeto', projectEntries[0][1], isProjectGroup) : '');

    const renderPaletteShade = (tokenName, hex) => {
      const isCurrentVal = activePaletteHex === hex.toLowerCase();
      const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';
      return `<button type="button" class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="--swatch:${hex};" aria-label="${tokenName}" title="${tokenName} · ${hex.toUpperCase()}"></button>`;
    };
    const paletteShadesHtml =
      (isProjectGroup
        ? projectEntries.map(([name, hex]) => renderPaletteShade(name, hex))
        : Object.entries(shadesObj).map(([shade, hex]) => renderPaletteShade(`${currentFamily}-${shade}`, String(hex)))
      ).join('') +
      renderPaletteShade('white', '#ffffff') +
      renderPaletteShade('black', '#000000');

    const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
    const wcagPass = contrast.wcagLevel !== 'FAIL';
    const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
    const canAutoFix = Boolean(contrast.canAutoFix && contrast.autoFixHex);
    const contrastTypeIcon =
      contrast.backgroundType === 'gradient'
        ? AjeitoIcons.palette(10)
        : contrast.backgroundType === 'image'
          ? AjeitoIcons.image(10)
          : '';
    const contrastTooltip =
      contrast.backgroundType && contrast.backgroundType !== 'solid'
        ? `Contraste WCAG 2.1 em ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`
        : `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})${contrast.wcagLevel === 'AA-Large' ? ' · AA só para texto grande' : ''}`;

    const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
    const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
    const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
    const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
    const rawFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
    const currentFontWeight = rawFontWeight === 'normal' ? '400' : rawFontWeight === 'bold' ? '700' : rawFontWeight;
    // Família: só conta como "sobrescrita" um diff do usuário (isPreloaded === false); a família que o app
    // já define (classe/estilo original) é o "Padrão do elemento".
    const currentFontFamily = String(familyStyle.value || '');
    const fontFamilyIsDefault = familyStyle.isPreloaded !== false;
    const currentFontFamilyKey = fontFamilyIsDefault ? null : classifyFontFamily(currentFontFamily);
    const fontFamilyCustomValue = !fontFamilyIsDefault && !currentFontFamilyKey ? currentFontFamily : '';
    const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
    const currentOpacity = opacityStyle.value || '1';
    const currentOpacityPct = Math.round((parseFloat(String(currentOpacity)) || 0) * 100);
    const currentCursor = cursorStyle.value || 'default';
    const currentTransProp = normalizeTransitionProp(transPropStyle.value || 'none');
    const currentTransDurMs = durationToMs(transDurStyle.value || '200ms');
    const currentTransEase = String(transEaseStyle.value || 'ease-in-out').split(',')[0].trim();

    // Layout: direção/centralização reais lidas do estilo computado
    const computedLayout =
      typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null;
    const isFlexLayout = Boolean(computedLayout && /flex/.test(computedLayout.display || ''));
    const flexDir = isFlexLayout ? String(computedLayout?.flexDirection || 'row') : '';
    const isRowDir = isFlexLayout && flexDir.startsWith('row');
    const isColumnDir = isFlexLayout && flexDir.startsWith('column');
    const isCentered =
      isFlexLayout && computedLayout?.alignItems === 'center' && computedLayout?.justifyContent === 'center';

    // Breakpoint ativo (escala Tailwind) para a cascata responsiva
    const winW = window.innerWidth;
    const bpName =
      winW >= 1536 ? '2xl' : winW >= 1280 ? 'xl' : winW >= 1024 ? 'lg' : winW >= 768 ? 'md' : winW >= 640 ? 'sm' : 'xs';

    // Status de herança vs sobrescrita no header das seções (só fora do estado Padrão)
    const renderInheritanceBadge = (isOverridden, revertKey) => {
      if (activeTarget === 'default') {
        return '';
      }
      if (isOverridden) {
        return `<span class="ajeito-badge ajeito-badge--accent" title="Alterado em :${activeTarget}">Alterado</span><button type="button" class="ajeito-icon-btn ajeito-revert-btn" data-revert="${revertKey}" aria-label="Voltar ao valor base" title="Voltar ao valor base">${AjeitoIcons.rotateCcw(12)}</button>`;
      }
      return '<span class="ajeito-section-inherited" title="Herdado do estado Padrão">Herdado</span>';
    };

    const colorsStatusHtml =
      renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors') +
      // Seção recolhida: o problema de contraste continua visível no header (some quando aberta)
      `<button type="button" class="ajeito-icon-btn ajeito-autofix-hint" id="ajeito-action-autofix-contrast" aria-label="Corrigir contraste" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.alertTriangle(12)}</button>`;
    const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited || !familyStyle.isInherited, 'typography');
    const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
    const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited, 'spacing');
    const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
    const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');

    // Trilha hierárquica (Breadcrumbs DOM)
    const crumbSeparator = `<span class="ajeito-crumb-sep" aria-hidden="true">${AjeitoIcons.chevronRight(10)}</span>`;
    const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
    const breadcrumbsHtml = hierarchy
      .slice()
      .reverse()
      .map((ancestor) => {
        const isCurrent = ancestor === el;
        const tag = ancestor.tagName.toLowerCase();
        const firstCls = ancestor.classList[0] ? `.${ancestor.classList[0]}` : '';
        const name = `${tag}${firstCls}`;
        const cls = isCurrent ? 'ajeito-crumb-pill ajeito-crumb-pill--current' : 'ajeito-crumb-pill';
        return `<button type="button" class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;"${isCurrent ? ' aria-current="true"' : ''}>${escapeHtml(name)}</button>`;
      })
      .join(crumbSeparator);

    // Trilha de Componentes React (Salto entre componentes React)
    const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
    const hasReactHierarchy = reactHierarchy.length > 0;
    const reactBreadcrumbsHtml = hasReactHierarchy
      ? reactHierarchy
          .slice()
          .reverse()
          .map((item) => {
            const isCurrent = item.domElement === el;
            const cls = isCurrent
              ? 'ajeito-crumb-pill ajeito-crumb-pill--react ajeito-crumb-pill--current'
              : 'ajeito-crumb-pill ajeito-crumb-pill--react';
            const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}" aria-hidden="true"></span>`;
            const fileInfo = item.fileName
              ? ` · ${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''}`
              : '';
            return `<button type="button" class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Selecionar &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}"${isCurrent ? ' aria-current="true"' : ''}>${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
          })
          .join(crumbSeparator)
      : '';

    // Verifica se elemento possui estado de foco
    const hasFocusState =
      record.behaviorContext.detectedStates.includes('focus') ||
      record.behaviorContext.detectedStates.includes('focus-visible') ||
      (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

    // Estados que o elemento já possui (ponto no segmento correspondente)
    const detectedStates = record.behaviorContext.detectedStates || [];
    const behavioralClasses = record.behaviorContext.behavioralClasses || [];
    const hasStateDiffs = (st) => {
      const branch = record.cascadeDiffs ? (record.cascadeDiffs)[st] : null;
      return Boolean(branch && Object.keys(branch).length > 0);
    };
    const stateExists = {
      hover:
        detectedStates.includes('hover') ||
        behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:')) ||
        hasStateDiffs('hover'),
      focus: Boolean(hasFocusState),
      disabled:
        detectedStates.includes('disabled') ||
        behavioralClasses.some((c) => c.startsWith('disabled:')) ||
        hasStateDiffs('disabled'),
      open:
        detectedStates.some((s) => s === 'data-state=open' || s === 'data-open' || s === 'aria-expanded=true' || s === 'active') ||
        behavioralClasses.some((c) => c.startsWith('active:') || c.startsWith('open:') || c.startsWith('data-[state=open]:')) ||
        hasStateDiffs('open'),
    };
    const stateDot = (st) => (stateExists[st] ? '<span class="ajeito-state-dot" aria-hidden="true"></span>' : '');
    const stateTitle = (base, st) => (stateExists[st] ? `${base} · já definido` : base);
    const statePressed = (st) => (activeTarget === st ? 'true' : 'false');

    const impactNotes = record.behaviorContext.cssImpactNotes || [];

    // Lista de classes do Tailwind compiladas para o Dev Mode
    const compiledTailwindClasses = [];
    if (record.cascadeDiffs) {
      for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
        if (!branch) continue;
        for (const diff of Object.values(branch)) {
          if (diff?.tailwindIntent && !diff.isPreloaded) {
            compiledTailwindClasses.push(diff.tailwindIntent);
          }
        }
      }
    }
    if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
      const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
      if (!compiledTailwindClasses.includes(nudgeCls)) {
        compiledTailwindClasses.push(nudgeCls);
      }
    }

    // Preparação dos dados para o Dev Mode (JSX Diff & CSS Modules)
    const cssModInfo = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
    const cssModFileName = resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName);
    const cssRuleResult = generateCssModuleRule(record, cssModInfo.className);
    const jsxDiffResult = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);

    const cssModHtml = cssRuleResult.diffLines
      .map((line) => {
        if (line.startsWith('- ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
        }
        if (line.startsWith('+ ')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
        }
        if (line.trimStart().startsWith('/*')) {
          return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
        }
        return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
      })
      .join('');

    const propsCount = primaryFrame.props ? Object.keys(primaryFrame.props).length : 0;
    const frameLine = 'lineNumber' in primaryFrame && primaryFrame.lineNumber ? `:${primaryFrame.lineNumber}` : '';
    const fileTooltip = primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : `<${record.tagName}>`;
    const roleKey = String(primaryFrame.atomicRole || 'atom');
    const roleLabel = ROLE_LABELS[roleKey] || roleKey;


    // ---------------------------------------------------------------------
    // Menus de presets dos fields (mesmos data-attrs dos antigos chips)
    // ---------------------------------------------------------------------
    registerFieldMenuPresets.call(this, {
      currentGap,
      currentPadding,
      currentFontWeight,
      currentFontFamilyKey,
      fontFamilyIsDefault,
      currentFontSize,
      currentBorderWidth,
      currentRadius,
      currentOpacity,
      currentCursor,
      currentTransProp,
      currentTransDurMs,
      currentTransEase,
    });

    const fontWeightLabel = FONT_WEIGHT_LABELS[currentFontWeight] || currentFontWeight;
    const familyLabel = fontFamilyLabel(currentFontFamily, !fontFamilyIsDefault);
    const cursorLabel = CURSOR_LABELS[currentCursor] || currentCursor;
    const transPropLabel = TRANSITION_PROP_LABELS[currentTransProp] || currentTransProp;
    const transDurLabel = currentTransDurMs === null ? '—' : `${currentTransDurMs} ms`;
    const transEaseLabel = TRANSITION_EASE_LABELS[currentTransEase] || currentTransEase;

    const scopeIcon =
      record.targetScope === 'design-system-and-docs'
        ? AjeitoIcons.bookOpen(10)
        : record.targetScope === 'component-definition'
          ? AjeitoIcons.component(10)
          : AjeitoIcons.mapPin(10);

    return {
     el, record, primaryFrame, activeTarget, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex,
     borderHex, reopenMenuKey, bgToken, fgToken, borderToken, currentFamily, paletteFamiliesHtml,
     paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon, contrastTooltip, currentPadding,
     currentRadius, currentGap, currentFontSize, currentBorderWidth, currentOpacityPct, isRowDir,
     isColumnDir, isCentered, winW, bpName, colorsStatusHtml, typoStatusHtml, borderStatusHtml,
     spacingStatusHtml, opacityStatusHtml, transitionStatusHtml, breadcrumbsHtml, hasReactHierarchy,
     reactBreadcrumbsHtml, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
     compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount, frameLine, fileTooltip,
     roleKey, roleLabel, fontWeightLabel, familyLabel, fontFamilyCustomValue, cursorLabel, transPropLabel, transDurLabel, transEaseLabel,
     scopeIcon,
    };
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/render-code-tab.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: aba Código
   * Template HTML da aba Código (Dev Mode).
   */



  /** Aba Código: diff do JSX, classes Tailwind / regra CSS Module, arquivo, seletor, ambiente e props. */
  function renderHudCodeTab(v) {
    const {
      record, primaryFrame, compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount,
      frameLine,
    } = v;
    return `
        <!-- ================= ABA CÓDIGO ================= -->
        <div class="ajeito-devmode-container">
          <div class="ajeito-devmode-tabs" role="group" aria-label="Formato">
            <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'tailwind' ? 'true' : 'false'}" data-dev-format="tailwind">Tailwind</button>
            <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'css-modules' ? 'true' : 'false'}" data-dev-format="css-modules">CSS Modules</button>
          </div>

          <!-- Diff do JSX ao vivo -->
          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Diff do JSX <span class="ajeito-live-badge" title="Atualiza a cada alteração"><span class="ajeito-live-dot" aria-hidden="true"></span>ao vivo</span></span>
              <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-jsx" aria-label="Copiar JSX" title="Copiar JSX">${AjeitoIcons.copy(12)}</button>
            </div>
            <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-jsx-diff-preview">
              ${jsxDiffResult.formattedHtml}
            </div>
          </div>

          ${
            this.devModeFormat === 'tailwind'
              ? `
          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Classes Tailwind</span>
              <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-tw" aria-label="Copiar classes" title="Copiar classes">${AjeitoIcons.copy(12)}</button>
            </div>
            <div class="ajeito-code-snippet${compiledTailwindClasses.length > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-tw-classes-preview">${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe alterada */'}</div>
          </div>
          `
              : `
          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Regra CSS Module <code class="ajeito-code-block-sub" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code></span>
              <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-cssmodule" aria-label="Copiar CSS" title="Copiar CSS">${AjeitoIcons.copy(12)}</button>
            </div>
            <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-cssmodule-preview">
              ${cssModHtml}
            </div>
          </div>
          <!-- Compatibilidade com seletores Tailwind existentes -->
          <div id="ajeito-tw-classes-preview" hidden>${escapeHtml(compiledTailwindClasses.join(' '))}</div>
          <button type="button" id="ajeito-copy-tw" hidden tabindex="-1" aria-hidden="true"></button>
          `
          }

          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Arquivo</span>
            </div>
            <div class="ajeito-code-snippet">
              ${
                this.devModeFormat === 'css-modules'
                  ? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} <span class="ajeito-code-arrow" aria-hidden="true">${AjeitoIcons.arrowRight(10)}</span> ${escapeHtml(cssModFileName)}`
                  : escapeHtml(primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : 'Layout / HTML estático')
              }
            </div>
          </div>

          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Seletor</span>
            </div>
            <div class="ajeito-code-snippet ajeito-code-snippet--muted">${escapeHtml(record.selectorPath || '')}</div>
          </div>

          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Ambiente & Renderização</span>
            </div>
            <div class="ajeito-code-snippet ajeito-code-env">
              <span class="ajeito-code-env-kind">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(12)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(12)} Client Component`}</span>
              ${primaryFrame.rscReason ? `<span class="ajeito-code-env-reason">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
            </div>
          </div>

          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Props do Componente <span class="ajeito-code-block-count">${propsCount}</span></span>
              ${propsCount > 0 ? `<button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-props" aria-label="Copiar props" title="Copiar props (JSON)">${AjeitoIcons.copy(12)}</button>` : ''}
            </div>
            <div class="ajeito-code-snippet ajeito-code-snippet--scroll${propsCount > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-props-snippet">${propsCount > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop capturada */'}</div>
          </div>

          ${
            record.layoutAction
              ? `
          <div class="ajeito-code-block">
            <div class="ajeito-code-block-header">
              <span class="ajeito-code-block-title">Reordenação <span class="ajeito-code-block-count">${record.layoutAction.isMapList ? '.map()' : 'posição no pai'}</span></span>
            </div>
            <div class="ajeito-code-snippet">${
              record.layoutAction.isMapList
                ? escapeHtml(`// Item #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1} no array do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`)
                : escapeHtml(`// Nó JSX: posição #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1}`)
            }</div>
          </div>
          `
              : ''
          }
        </div>
        `;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/render-design-sections.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: seções de propriedades
   * Accordions Layout · Cor · Texto · Borda · Aparência · Transição (templates HTML).
   */



  /** Accordion Layout (direção, centralizar, gap, padding). */
  function renderLayoutSection(v) {
    const { currentPadding, currentGap, isRowDir, isColumnDir, isCentered, spacingStatusHtml } = v;
    const rect = this.activeElement?.getBoundingClientRect();
    return this.renderAccordionSection(
            'spacing',
            'Layout',
            spacingStatusHtml,
            `
            ${rect ? `<div class="ajeito-prop-grid">${(['width', 'height']).map((dimension) => {
              const label = dimension === 'width' ? 'Largura' : 'Altura';
              return `<label class="ajeito-prop"><span class="ajeito-prop-caption">${label} (px)</span><input class="ajeito-field ajeito-field-input" id="ajeito-dimension-${dimension}" data-resize-dimension="${dimension}" type="number" min="0" value="${Math.round(rect[dimension])}"></label>`;
            }).join('')}</div>` : ''}
            <div class="ajeito-prop">
              <span class="ajeito-prop-caption">Direção</span>
              <div class="ajeito-prop-row">
                <div class="ajeito-segmented ajeito-segmented--icons" role="group" aria-label="Direção">
                  <button type="button" class="ajeito-seg-btn ${isRowDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isRowDir ? 'true' : 'false'}" data-flex-dir="row" aria-label="Horizontal" title="Horizontal">${AjeitoIcons.arrowRight(14)}</button>
                  <button type="button" class="ajeito-seg-btn ${isColumnDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isColumnDir ? 'true' : 'false'}" data-flex-dir="column" aria-label="Vertical" title="Vertical">${AjeitoIcons.arrowDown(14)}</button>
                </div>
                <button type="button" class="ajeito-icon-btn" data-flex-center="true" aria-pressed="${isCentered ? 'true' : 'false'}" aria-label="Centralizar" title="Centralizar">${AjeitoIcons.alignCenter(14)}</button>
              </div>
            </div>
            <div class="ajeito-prop-grid">
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-gap', inputId: 'ajeito-input-gap', label: 'Gap', icon: AjeitoIcons.gap(12), value: currentGap, unit: 'px', menuKey: 'gap' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding', inputId: 'ajeito-input-padding', label: 'Padding', icon: AjeitoIcons.padding(12), value: currentPadding, unit: 'px', menuKey: 'padding' })}
            </div>
            `
    );
  }

  /** Accordion Cor (fundo, texto, contraste WCAG, paleta Tailwind). */
  function renderColorsSection(v) {
    const {
      record, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex, bgToken, fgToken, currentFamily,
      paletteFamiliesHtml, paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon,
      contrastTooltip, colorsStatusHtml, scopeIcon,
    } = v;
    return this.renderAccordionSection(
            'colors',
            'Cor',
            colorsStatusHtml,
            `
            <div class="ajeito-color-row">
              <span class="ajeito-prop-label">Fundo</span>
              <div class="ajeito-color-chip${bgIsInherited ? ' ajeito-color-chip--inherited' : ''}${bgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" role="button" tabindex="0" aria-label="Cor de fundo ${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` com ${bgAlphaPct}% de opacidade` : ''}${bgIsInherited ? ' (herdada)' : ''}" title="${bgIsInherited ? `Herdado do container · ${bgToken ? `${bgToken.token} ` : ''}${bgOwnHex.toUpperCase()}` : `Fundo · ${bgToken ? `${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''} ` : ''}${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` · ${bgAlphaPct}%` : ''}`}">
                <span class="ajeito-swatch-preview" style="--swatch:${bgSwatchCss};"></span>
                <span class="ajeito-swatch-hex">${bgOwnHex.toUpperCase()}</span>
                ${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''}</span>` : bgAlphaPct ? `<span class="ajeito-token-pill">${bgAlphaPct}%</span>` : ''}
                <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgOwnHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
              </div>
              ${
                'EyeDropper' in window
                  ? `<button type="button" class="ajeito-icon-btn" id="ajeito-eyedropper" aria-label="Conta-gotas" title="Capturar cor da tela">${AjeitoIcons.pipette(14)}</button>`
                  : ''
              }
              <button type="button" class="ajeito-icon-btn" id="ajeito-btn-toggle-palette" aria-pressed="${this.isPaletteOpen ? 'true' : 'false'}" aria-controls="ajeito-palette-panel" aria-label="Paleta Tailwind" title="Paleta Tailwind">${AjeitoIcons.palette(14)}</button>
            </div>
            <div class="ajeito-color-row">
              <span class="ajeito-prop-label">Texto</span>
              <div class="ajeito-color-chip${fgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-fg" role="button" tabindex="0" aria-label="Cor do texto ${fgHex.toUpperCase()}" title="Texto · ${fgToken ? `${fgToken.token} ` : ''}${fgHex.toUpperCase()}">
                <span class="ajeito-swatch-preview" style="--swatch:${fgHex};"></span>
                <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
                ${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}
                <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
              </div>
              <span class="ajeito-wcag-badge ${wcagClass}" title="${escapeHtml(contrastTooltip)}">${contrastTypeIcon}${formatContrastBadgeText(contrast)}</span>
              <button type="button" class="ajeito-btn ajeito-btn--ghost ajeito-autofix-btn" id="ajeito-btn-autofix-color" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.wand2(12)}Corrigir</button>
            </div>

            <!-- Painel da paleta oficial Tailwind -->
            <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel"${this.isPaletteOpen ? '' : ' hidden'}>
              <div class="ajeito-palette-header">
                <div class="ajeito-palette-targets" role="group" aria-label="Aplicar cor em">
                  <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'bg' ? 'true' : 'false'}" data-palette-target="bg">Fundo</button>
                  <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'fg' ? 'true' : 'false'}" data-palette-target="fg">Texto</button>
                  <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'border' ? 'true' : 'false'}" data-palette-target="border">Borda</button>
                </div>
                <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo da cor: ${SCOPE_LABELS[record.targetScope] || record.targetScope}">${scopeIcon}${SCOPE_LABELS[record.targetScope] || record.targetScope}</span>
              </div>
              <div class="ajeito-palette-families-bar" role="group" aria-label="Família de cor">
                ${paletteFamiliesHtml}
              </div>
              <div class="ajeito-palette-shades-grid" role="group" aria-label="Tons de ${currentFamily}">
                ${paletteShadesHtml}
              </div>
            </div>
            `
    );
  }

  /** Accordion Texto (família, peso e tamanho). */
  function renderTypographySection(v) {
    const { currentFontSize, typoStatusHtml, fontWeightLabel, familyLabel, fontFamilyCustomValue } = v;
    return this.renderAccordionSection(
            'typography',
            'Texto',
            typoStatusHtml,
            `
            ${SelectionEngine.canEditText(this.activeElement) ? '<button type="button" class="ajeito-btn" id="ajeito-hud-edit-text">Editar texto</button>' : ''}
            <div class="ajeito-prop-grid">
              <div class="ajeito-prop ajeito-prop--wide">
                <span class="ajeito-prop-caption">Família</span>
                <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="fontFamily" aria-haspopup="menu" aria-expanded="false" aria-label="Família: ${escapeHtml(familyLabel)}">
                  <span class="ajeito-field-value">${escapeHtml(familyLabel)}</span>
                  <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
                </button>
              </div>
              <div class="ajeito-prop ajeito-prop--wide">
                <label class="ajeito-prop-caption" for="ajeito-input-font-family">Valor personalizado</label>
                <div class="ajeito-field ajeito-field--text">
                  <input type="text" class="ajeito-field-input ajeito-field-input--text" id="ajeito-input-font-family" value="${escapeHtml(fontFamilyCustomValue)}" placeholder="Inter, sans-serif" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="200" aria-describedby="ajeito-font-family-hint" aria-invalid="false" />
                </div>
                <span class="ajeito-field-hint" id="ajeito-font-family-hint" role="status" aria-live="polite" hidden></span>
              </div>
              ${this.renderSelectField('Peso', fontWeightLabel, 'fontWeight')}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-font-size', inputId: 'ajeito-input-font-size', label: 'Tamanho', icon: AjeitoIcons.aLargeSmall(12), value: currentFontSize, unit: 'px', menuKey: 'fontSize' })}
            </div>
            `
    );
  }

  /** Accordion Borda (espessura, cor e raio). */
  function renderBordersSection(v) {
    const { borderHex, borderToken, currentRadius, currentBorderWidth, borderStatusHtml } = v;
    return this.renderAccordionSection(
            'borders',
            'Borda',
            borderStatusHtml,
            `
            <div class="ajeito-prop-grid">
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-border-width', inputId: 'ajeito-input-border-width', label: 'Espessura', icon: AjeitoIcons.square(12), value: currentBorderWidth, unit: 'px', menuKey: 'borderWidth' })}
              <div class="ajeito-prop">
                <span class="ajeito-prop-caption">Cor</span>
                <div class="ajeito-color-chip" id="ajeito-chip-border" role="button" tabindex="0" aria-label="Cor da borda ${borderHex.toUpperCase()}" title="Borda ${borderToken ? `· ${borderToken.token}` : borderHex.toUpperCase()}">
                  <span class="ajeito-swatch-preview" style="--swatch:${borderHex};"></span>
                  <span class="ajeito-swatch-hex">${borderHex.toUpperCase()}</span>
                  <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
                </div>
              </div>
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius', inputId: 'ajeito-input-radius', label: 'Raio', icon: AjeitoIcons.radius(12), value: currentRadius, unit: 'px', menuKey: 'borderRadius' })}
            </div>
            `
    );
  }

  /** Accordion Aparência (opacidade e cursor). */
  function renderAppearanceSection(v) {
    const { currentOpacityPct, opacityStatusHtml, cursorLabel } = v;
    return this.renderAccordionSection(
            'disabled',
            'Aparência',
            opacityStatusHtml,
            `
            <div class="ajeito-prop-grid">
              ${this.renderNumberField({ fieldId: 'ajeito-field-opacity', inputId: 'ajeito-input-opacity', label: 'Opacidade', icon: AjeitoIcons.droplet(12), value: currentOpacityPct, unit: '%', menuKey: 'opacity', scrubbable: false })}
              ${this.renderSelectField('Cursor', cursorLabel, 'cursor')}
            </div>
            `
    );
  }

  /** Accordion Transição (propriedade, duração e curva). */
  function renderTransitionSection(v) {
    const { transitionStatusHtml, transPropLabel, transDurLabel, transEaseLabel } = v;
    return this.renderAccordionSection(
            'motion',
            'Transição',
            transitionStatusHtml,
            `
            <div class="ajeito-prop-grid">
              ${this.renderSelectField('Propriedade', transPropLabel, 'transitionProperty')}
              ${this.renderSelectField('Duração', transDurLabel, 'transitionDuration')}
              ${this.renderSelectField('Curva', transEaseLabel, 'transitionEase')}
            </div>
            `
    );
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/render-design-tab.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: aba Design
   * Template HTML da aba Design: contexto (escopo/lista/estado) e grupo de accordions.
   */




  /** Contexto: `Aplicar em`, `Lista` e `Estado` da cascata (+ anel de foco vazio e aviso de impacto). */
  function renderHudContextSection(v) {
    const {
      record, activeTarget, winW, bpName, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
    } = v;
    const scope = resolveEffectiveScope(record);
    const stateLabel = { default: 'Padrão', hover: 'Hover', focus: 'Foco', disabled: 'Desativado', open: 'Aberto', active: 'Ativo' }[activeTarget];
    return `<!-- A. Contexto: onde aplicar, lista e estado da cascata -->
        <div class="ajeito-section ajeito-section--behaviors ajeito-hud-context">
          <details id="ajeito-hud-scope-details">
          <summary id="ajeito-hud-scope-summary">Onde aplicar · ${escapeHtml(scope.label)}</summary>
          <div class="ajeito-context-group">
            <div class="ajeito-segmented ajeito-hud-scope" role="group" aria-label="Onde aplicar">
              <button type="button" class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'instance-only' ? 'true' : 'false'}" data-scope="instance-only">Esta tela</button>
              <button type="button" class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'component-definition' ? 'true' : 'false'}" data-scope="component-definition" title="Altera o componente em todo o produto (inclui esta tela)">Componente</button>
              <button type="button" class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'design-system-and-docs' ? 'true' : 'false'}" data-scope="design-system-and-docs" title="Altera tokens, componente e esta tela, e atualiza o DESIGN.md">Design system</button>
            </div>
          </div>

          ${
            record.targetScope === 'instance-only' && record.listContext.isLikelyListItem
              ? `
          <div class="ajeito-context-group">
            <span class="ajeito-context-label">Lista</span>
            <div class="ajeito-segmented ajeito-segmented--2" role="group" aria-label="Lista">
              <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'all-items' ? 'true' : 'false'}" data-list-scope="all-items" title="Aplica nos ${record.listContext.siblingCount} itens da lista">Todos (${record.listContext.siblingCount})</button>
              <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'single-item' ? 'true' : 'false'}" data-list-scope="single-item" title="Só o item #${record.listContext.itemIndex + 1}">Só este</button>
            </div>
          </div>
          `
              : ''
          }
          <p class="ajeito-scope-explanation">${scope.kind === 'component' ? 'Altera a definição do componente e pode afetar outras telas.' : scope.kind === 'design-system' ? 'Altera tokens compartilhados, o componente e a documentação do design system.' : 'Nesta tela, escolha quais itens recebem a alteração.'}</p>
          </details>

          <details id="ajeito-hud-state-details">
          <summary id="ajeito-hud-state-summary">Estado · ${escapeHtml(stateLabel)}</summary>
          <div class="ajeito-context-group">
            <div class="ajeito-context-label-row">
              <span class="ajeito-badge ajeito-badge--mono ajeito-bp-chip" title="Breakpoint ativo">${bpName} · ${winW}</span>
            </div>
            <div class="ajeito-segmented ajeito-segmented--states ajeito-behavior-chips" role="group" aria-label="Estado">
              <button type="button" class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('default')}" data-state-target="default" title="Estilo base">Padrão</button>
              <button type="button" class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('hover')}" data-state-target="hover" title="${stateTitle('Variante hover:', 'hover')}">Hover${stateDot('hover')}</button>
              <button type="button" class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('focus')}" data-state-target="focus" title="${stateTitle('Variante focus: / focus-visible:', 'focus')}">Foco${stateDot('focus')}</button>
              <button type="button" class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('disabled')}" data-state-target="disabled" title="${stateTitle('Variante disabled:', 'disabled')}">Desativado${stateDot('disabled')}</button>
              <button type="button" class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('open')}" data-state-target="open" title="${stateTitle('Aberto / ativo (data-[state=open], active:)', 'open')}">Aberto${stateDot('open')}</button>
            </div>
          </div>

          ${
            activeTarget === 'focus' && !hasFocusState
              ? `
          <div class="ajeito-empty-row">
            <span>Sem estilo de foco.</span>
            <button type="button" class="ajeito-btn ajeito-btn--ghost" id="ajeito-action-add-focus" title="Adicionar Estado de Foco (anel acessível)">${AjeitoIcons.plus(12)}Adicionar anel</button>
          </div>
          `
              : ''
          }
          </details>

          ${
            impactNotes.length > 0
              ? `
          <details id="ajeito-hud-impact-details">
            <summary id="ajeito-hud-impact-summary">Ver impactos (${impactNotes.length})</summary>
            <ul>${impactNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>
          </details>
          `
              : ''
          }
        </div>`;
  }

  /** Grupo de accordions de propriedades subordinadas à cascata. */
  function renderHudAccordions(v) {
    return `<!-- B. Propriedades subordinadas à cascata (accordions) -->
        <div class="ajeito-accordion-group">
          <!-- 1. Layout -->
          ${renderLayoutSection.call(this, v)}

          <!-- 2. Cor -->
          ${renderColorsSection.call(this, v)}

          <!-- 3. Texto -->
          ${renderTypographySection.call(this, v)}

          <!-- 4. Borda -->
          ${renderBordersSection.call(this, v)}

          <!-- 5. Aparência -->
          ${renderAppearanceSection.call(this, v)}

          <!-- 6. Transição -->
          ${renderTransitionSection.call(this, v)}
        </div>`;
  }

  /** Aba Design: contexto da cascata + accordions de propriedades. */
  function renderHudDesignTab(v) {
    return `
        <!-- ================= ABA DESIGN ================= -->

        ${renderHudContextSection.call(this, v)}

        ${renderHudAccordions.call(this, v)}
        `;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/bind-chrome.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: listeners de navegação e cascata
   * Todos recebem `HudBindContext` (alvo capturado no render); funções com `this` = FloatingHUD.
   */




  /** Fechar, accordions (clique/teclado), abas Design/Código e formato do Dev Mode. */
  function bindHeaderAndTabs(b) {
    const { el } = b;
    // Fechar HUD
    this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
      if (this.onClose) this.onClose();
      else this.showForElement(null);
    });
    this.hudEl.querySelector('#ajeito-hud-edit-text')?.addEventListener('click', () => {
      this.enableInlineTextEdit(el);
    });
    for (const field of this.hudEl.querySelectorAll('[data-resize-dimension]')) {
      const dimension = field.dataset.resizeDimension === 'width' ? 'width' : 'height';
      const commit = () => {
        if (!b.isLive() || field.value === field.defaultValue) return;
        if (field.value === '' || !field.validity.valid) { field.value = field.defaultValue; return; }
        field.defaultValue = field.value;
        this.onResizeDimension?.(el, dimension, field.valueAsNumber);
      };
      field.addEventListener('change', commit);
      field.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        commit();
      });
    }

    // Alternar Accordions (Clique e Acessibilidade por Teclado: Enter / Espaço)
    this.hudEl.querySelectorAll('.ajeito-accordion-header').forEach((header) => {
      const sectionId = header.dataset.accordionHeader;
      if (!sectionId) return;

      const toggle = () => {
        const item = this.hudEl.querySelector(`.ajeito-accordion-item[data-accordion-id="${sectionId}"]`);
        const body = item?.querySelector('.ajeito-accordion-body');
        const willBeOpen = !this.openSections.has(sectionId);

        if (willBeOpen) {
          this.openSections.add(sectionId);
          item?.classList.add('ajeito-accordion-item--open');
          header.setAttribute('aria-expanded', 'true');
          if (body) body.hidden = false;
        } else {
          this.openSections.delete(sectionId);
          item?.classList.remove('ajeito-accordion-item--open');
          header.setAttribute('aria-expanded', 'false');
          if (body) body.hidden = true;
          if (this.openMenu && body && body.contains(this.openMenu.trigger)) {
            this.closeFieldMenu();
          }
        }

        this.recordUserSectionOverride(el, sectionId, willBeOpen);
      };

      // Ações no header (reverter, corrigir contraste) não alternam a seção
      const isHeaderAction = (target) =>
        Boolean((target)?.closest?.('.ajeito-revert-btn, button'));

      header.addEventListener('click', (e) => {
        if (isHeaderAction(e.target)) {
          return;
        }
        toggle();
      });

      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if (isHeaderAction(e.target)) {
            return;
          }
          e.preventDefault();
          toggle();
        }
      });
    });

    // Alternar Abas (Design vs Dev Mode)
    this.hudEl.querySelectorAll('[data-hud-tab]').forEach((btn) => {
      const activate = (tab) => {
        this.currentTab = tab;
        this.renderContent();
        this.hudEl.querySelector(`#ajeito-hud-tab-${tab}`)?.focus();
      };
      btn.addEventListener('click', () => activate(btn.dataset.hudTab === 'dev' ? 'dev' : 'design'));
      btn.addEventListener('keydown', (e) => {
        if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        activate(e.key === 'Home' ? 'design' : e.key === 'End' ? 'dev' : this.currentTab === 'design' ? 'dev' : 'design');
      });
    });

    // Alternar Formato no Dev Mode (Tailwind vs CSS Modules)
    this.hudEl.querySelectorAll('[data-dev-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.devModeFormat = (btn.dataset.devFormat) || 'tailwind';
        this.renderContent();
      });
    });
  }

  /** Aba Código: copiar diff JSX, regra CSS Module, classes Tailwind e props. */
  function bindCodeCopy(b) {
    const { el, record } = b;
    const primaryFrame = record.componentStack[0] || {
      componentName: 'Unknown',
      atomicRole: 'atom',
      fileName: null,
    };

    // Copiar (aba Código): ícone vira "Copiado" por 1,5 s e volta ao estado original
    const flashCopied = (btn) => {
      if (!btn) return;
      const idleHtml = btn.innerHTML;
      const idleLabel = btn.getAttribute('aria-label') || '';
      btn.classList.add('ajeito-copy-btn--done');
      btn.innerHTML = `${AjeitoIcons.check(12)}<span>Copiado</span>`;
      btn.setAttribute('aria-label', 'Copiado');
      setTimeout(() => {
        btn.classList.remove('ajeito-copy-btn--done');
        btn.innerHTML = idleHtml;
        btn.setAttribute('aria-label', idleLabel);
      }, 1500);
    };
    const copyToClipboard = async (text, btnSelector) => {
      const btn = this.hudEl.querySelector(btnSelector);
      try {
        if (!navigator.clipboard) throw new Error('clipboard indisponível');
        await navigator.clipboard.writeText(text);
        flashCopied(btn);
      } catch {
        this.onToast?.('Não foi possível copiar. Selecione o texto e copie manualmente.', 'error');
      }
    };

    // Copiar Diff JSX ao Vivo no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', () => {
      const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
      void copyToClipboard(jsxDiff.rawDiff, '#ajeito-copy-jsx');
    });

    // Copiar Regra CSS Module no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', () => {
      const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
      const rule = generateCssModuleRule(record, cssMod.className);
      void copyToClipboard(rule.cleanCss, '#ajeito-copy-cssmodule');
    });

    // Copiar classes Tailwind no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', () => {
      const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
      void copyToClipboard(snippet, '#ajeito-copy-tw');
    });

    // Copiar Props do Componente no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', () => {
      const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
      void copyToClipboard(snippet, '#ajeito-copy-props');
    });
  }

  /** Gatilhos dos menus de presets, breadcrumbs DOM/React, saltos pai/filho e anel de foco. */
  function bindMenusAndBreadcrumbs(b) {
    const { el, ctx, edit } = b;
    // Menus de presets: gatilhos (botão de chevron do field ou field-dropdown inteiro)
    this.hudEl.querySelectorAll('[data-field-menu]').forEach((trigger) => {
      const key = trigger.dataset.fieldMenu || '';
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggleFieldMenu(key, trigger, ctx);
      });
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && !(this.openMenu && this.openMenu.key === key)) {
          e.preventDefault();
          this.openFieldMenu(key, trigger, true, ctx);
        }
      });
    });

    // Trilha de uma linha: mantém o item atual visível (rolagem horizontal escondida)
    const trail = this.hudEl.querySelector('.ajeito-breadcrumbs-trail');
    if (trail) {
      trail.scrollLeft = trail.scrollWidth;
    }

    // Cliques nos Breadcrumbs DOM
    const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
    this.hudEl.querySelectorAll('[data-ancestor-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.ancestorIdx || '0', 10);
        const targetAncestor = hierarchy[idx];
        if (targetAncestor && this.onSelectElement) {
          this.onSelectElement(targetAncestor);
        }
      });
    });

    // Cliques nos Breadcrumbs de Componentes React (Salto entre componentes React)
    const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
    this.hudEl.querySelectorAll('[data-react-comp-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.reactCompIdx || '0', 10);
        const targetComp = reactHierarchy[idx];
        if (targetComp && targetComp.domElement && this.onSelectElement) {
          this.onSelectElement(targetComp.domElement);
        }
      });
    });

    // Botões de Ação Rápida de Salto na Barra de Breadcrumbs (Shift+Enter / Enter)
    this.hudEl.querySelector('#ajeito-jump-parent')?.addEventListener('click', () => {
      this.onJumpParent?.();
    });

    this.hudEl.querySelector('#ajeito-jump-child')?.addEventListener('click', () => {
      this.onJumpChild?.();
    });

    // Ação: Adicionar Estado de Foco (Borda / Ring)
    this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
      this.store.setElementStateTarget(el, 'focus');
      edit('borderWidth', '2px', { stateTarget: 'focus' });
      edit('borderColor', '#38bdf8', { stateTarget: 'focus' });
      edit('borderStyle', 'solid', { stateTarget: 'focus' });
      this.renderContent();
      this.onUpdateOverlay();
    });
  }

  /** Arrastar o HUD pelo título e botões de escopo, lista e estado da cascata. */
  function bindDragAndCascadeContext(b) {
    const { el } = b;
    // Arrastar HUD pela barra de título
    const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag');
    if (dragHeader) {
      bindDragStart(dragHeader, (e) => {
        if ((e.target).closest('#ajeito-hud-close')) return;
        e.preventDefault();
        const rect = this.hudEl.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        listenForDrag(e.pointerId, (moveEvt) => {
          if (!b.isLive()) return;
          this.userDraggedPosition = { x: moveEvt.clientX - offsetX, y: moveEvt.clientY - offsetY };
          this.reposition();
        }, () => {});
      });
    }

    // Botões de Escopo (TargetScopeMode)
    this.hudEl.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scope = btn.dataset.scope;
        this.store.setElementTargetScope(el, scope);
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Botões de Escopo de Lista (ListScopeMode)
    this.hudEl.querySelectorAll('[data-list-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listScope = btn.dataset.listScope;
        this.store.setElementListScope(el, listScope);
        this.renderContent();
        // Recalcula os contornos das instâncias iguais ("Só este" os esconde em Esta tela).
        this.onUpdateOverlay();
      });
    });

    // Botões de Estado Alvo (InteractiveStateTarget: default, hover, focus, active, open)
    this.hudEl.querySelectorAll('[data-state-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stateTarget;
        this.store.setElementStateTarget(el, target);
        if (target === 'disabled') {
          this.openSections.add('disabled');
        }
        this.renderContent();
        this.onUpdateOverlay();
      });
    });
  }

  /** Reverter uma seção do estado ativo para o valor herdado do Padrão. */
  function bindCascadeRevert(b) {
    const { el, record } = b;
    // Botões de Reversão de Cascata (Voltar a herdar da base)
    this.hudEl.querySelectorAll('[data-revert]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const section = btn.dataset.revert;
        const target = record.behaviorContext.activeStateTarget;
        if (target === 'default') return;

        if (section === 'colors') {
          this.store.removeStateStyleOverride(el, 'backgroundColor', target);
          this.store.removeStateStyleOverride(el, 'color', target);
        } else if (section === 'typography') {
          this.store.removeStateStyleOverride(el, 'fontFamily', target);
          this.store.removeStateStyleOverride(el, 'fontWeight', target);
          this.store.removeStateStyleOverride(el, 'fontSize', target);
        } else if (section === 'borders') {
          this.store.removeStateStyleOverride(el, 'borderWidth', target);
          this.store.removeStateStyleOverride(el, 'borderColor', target);
          this.store.removeStateStyleOverride(el, 'borderRadius', target);
        } else if (section === 'spacing') {
          this.store.removeStateStyleOverride(el, 'padding', target);
          this.store.removeStateStyleOverride(el, 'paddingTop', target);
          this.store.removeStateStyleOverride(el, 'gap', target);
        } else if (section === 'opacity') {
          this.store.removeStateStyleOverride(el, 'opacity', target);
          this.store.removeStateStyleOverride(el, 'cursor', target);
        } else if (section === 'transitions') {
          this.store.removeStateStyleOverride(el, 'transitionProperty', target);
          this.store.removeStateStyleOverride(el, 'transitionDuration', target);
          this.store.removeStateStyleOverride(el, 'transitionTimingFunction', target);
        }

        this.renderContent();
        this.onUpdateOverlay();
      });
    });
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/bind-colors.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: controles de cor
   * `edit`/`stateTargetNow`/`isLive` vêm do contexto capturado no render: eventos tardios gravam no alvo original.
   */



  /** API nativa EyeDropper (ainda fora do lib.dom do TS): abre o conta-gotas e resolve com a cor escolhida. */


  /** Cores: fundo/texto/borda (input nativo + chip), badge WCAG ao vivo, auto-correção, paleta Tailwind e EyeDropper. */
  function bindColorControls(b) {
    const { el, isLive, edit, stateTargetNow } = b;
    // Função de atualização em tempo real do badge de acessibilidade WCAG
    // Enquanto o fundo for herdado (transparente) e o usuário não escolher um novo,
    // o contraste é resolvido pelos ancestrais (inclui gradientes/imagens).
    let bgPicked = false;
    const getContrastBg = () =>
      bgPicked || bgInput?.closest('[data-bg-inherited="false"]') ? bgInput?.value : undefined;
    const updateWCAGBadge = () => {
      const bgVal = getContrastBg();
      const fgVal = fgInput?.value;
      const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
      const badge = this.hudEl.querySelector('.ajeito-wcag-badge');
      if (badge) {
        const wcagPass = contrast.wcagLevel !== 'FAIL';
        const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
        const typeIcon =
          contrast.backgroundType === 'gradient'
            ? AjeitoIcons.palette(10)
            : contrast.backgroundType === 'image'
              ? AjeitoIcons.image(10)
              : '';
        badge.className = `ajeito-wcag-badge ${wcagClass}`;
        let tooltip = `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
        if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
          tooltip += ` · fundo ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`;
        }
        badge.title = tooltip;
        badge.innerHTML = `${typeIcon}${formatContrastBadgeText(contrast)}`;
      }

      // Atualiza botões de auto-correção (o do header só aparece com a seção recolhida, via CSS)
      const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast');
      const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color');
      const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);

      for (const btn of [autofixBtn1, autofixBtn2]) {
        if (!btn) continue;
        btn.hidden = !shouldShow;
        if (contrast.autoFixHex) {
          btn.title = `Corrigir contraste para 4.5:1 (${contrast.autoFixHex})`;
        }
      }
    };

    // Atualiza swatch/hex de um chip de cor no lugar (sem re-render: o input nativo continua aberto)
    const updateColorChip = (chip, hex) => {
      if (!chip) return;
      const preview = chip.querySelector('.ajeito-swatch-preview');
      const hexSpan = chip.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.setProperty('--swatch', hex);
      if (hexSpan) hexSpan.textContent = hex.toUpperCase();
      // Valor escolhido manualmente: deixa de ser token/herdado
      chip.querySelector('.ajeito-token-pill')?.remove();
      chip.querySelector('.ajeito-swatch-label')?.remove();
      chip.classList.remove('ajeito-color-chip--inherited', 'ajeito-color-chip--token');
    };

    // Handler do Botão de Auto-correção para 4.5:1 (WCAG AA)
    const handleAutoFix = () => {
      const currentContrast = SessionStore.computeElementContrast(el, fgInput?.value, getContrastBg());
      if (!currentContrast.autoFixHex) return;
      const targetHex = currentContrast.autoFixHex;

      this.store.recordStyleChange(el, 'color', targetHex, {
        actionType: 'wcag-autofix',
        exactValueRequested: true,
      });

      if (fgInput) fgInput.value = targetHex;
      updateColorChip(this.hudEl.querySelector('#ajeito-chip-fg'), targetHex);

      updateWCAGBadge();
      this.onUpdateOverlay();
      this.onToast?.(`Contraste corrigido · texto ${targetHex.toUpperCase()}`, 'success');
    };

    this.hudEl.querySelector('#ajeito-action-autofix-contrast')?.addEventListener('click', handleAutoFix);
    this.hudEl.querySelector('#ajeito-btn-autofix-color')?.addEventListener('click', handleAutoFix);

    // Pickers de Cor com Swatches
    const bgInput = this.hudEl.querySelector('#ajeito-color-bg');
    const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
    bgChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'bg';
      if (e.target !== bgInput) bgInput?.click();
    });

    // Chips de cor são role="button": Enter/Espaço abrem o seletor nativo
    this.hudEl.querySelectorAll('.ajeito-color-chip[role="button"]').forEach((chip) => {
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          (chip.querySelector('.ajeito-color-input'))?.click();
        }
      });
    });

    const handleBgColorChange = () => {
      if (!bgInput) return;
      // O seletor nativo entrega sempre #rrggbb; qualquer outra coisa (vazio, "transparent", "#GGG") é ruído.
      if (!isValidHexColor(bgInput.value)) return;
      bgPicked = true;
      const activeTarget = stateTargetNow();
      edit('backgroundColor', bgInput.value, { stateTarget: activeTarget });
      edit('backgroundImage', 'none', { stateTarget: activeTarget });
      updateColorChip(bgChip, bgInput.value);
      bgChip?.setAttribute('data-bg-inherited', 'false');
      // Órfão: o badge/botões de contraste que existem agora pertencem a OUTRO elemento
      if (isLive()) updateWCAGBadge();
      this.onUpdateOverlay();
    };
    bgInput?.addEventListener('input', handleBgColorChange);
    bgInput?.addEventListener('change', handleBgColorChange);

    const fgInput = this.hudEl.querySelector('#ajeito-color-fg');
    const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
    fgChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'fg';
      if (e.target !== fgInput) fgInput?.click();
    });

    const handleFgColorChange = () => {
      if (!fgInput) return;
      if (!isValidHexColor(fgInput.value)) return;
      edit('color', fgInput.value, { stateTarget: stateTargetNow() });
      updateColorChip(fgChip, fgInput.value);
      if (isLive()) updateWCAGBadge();
      this.onUpdateOverlay();
    };
    fgInput?.addEventListener('input', handleFgColorChange);
    fgInput?.addEventListener('change', handleFgColorChange);

    // Cor da Borda (borderColor)
    const borderInput = this.hudEl.querySelector('#ajeito-color-border');
    const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
    borderChip?.addEventListener('click', (e) => {
      this.activePaletteTarget = 'border';
      if (e.target !== borderInput) borderInput?.click();
    });

    const handleBorderColorChange = () => {
      if (!borderInput) return;
      if (!isValidHexColor(borderInput.value)) return;
      const activeTarget = stateTargetNow();
      edit('borderColor', borderInput.value, { stateTarget: activeTarget });
      edit('borderStyle', 'solid', { stateTarget: activeTarget });
      updateColorChip(borderChip, borderInput.value);
      this.onUpdateOverlay();
    };
    borderInput?.addEventListener('input', handleBorderColorChange);
    borderInput?.addEventListener('change', handleBorderColorChange);

    // Toggle e Seleção da Paleta Oficial Tailwind CSS (tailwind.config)
    this.hudEl.querySelector('#ajeito-btn-toggle-palette')?.addEventListener('click', () => {
      this.isPaletteOpen = !this.isPaletteOpen;
      this.renderContent();
    });

    this.hudEl.querySelectorAll('[data-palette-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activePaletteTarget = (btn.dataset.paletteTarget) || 'bg';
        this.renderContent();
      });
    });

    this.hudEl.querySelectorAll('[data-palette-family]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPaletteFamily = btn.dataset.paletteFamily || 'blue';
        this.renderContent();
      });
    });

    this.hudEl.querySelectorAll('[data-palette-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hex = btn.dataset.paletteHex;
        const token = btn.dataset.paletteToken;
        const target = this.activePaletteTarget;
        const prop = target === 'bg' ? 'backgroundColor' : target === 'fg' ? 'color' : 'borderColor';
        const twPrefix = target === 'bg' ? 'bg' : target === 'fg' ? 'text' : 'border';

        const activeTarget = stateTargetNow();
        const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
        const fullTwClass = `${statePrefix}${twPrefix}-${token}`;

        edit(prop, hex, {
          tailwindIntent: fullTwClass,
          tokenName: token,
          exactValueRequested: false,
          stateTarget: activeTarget,
        });

        if (target === 'bg') {
          // Garante que gradiente/background-image não cubra a cor sólida selecionada
          edit('backgroundImage', 'none', {
            stateTarget: activeTarget,
          });
        }

        if (target === 'border') {
          edit('borderStyle', 'solid', { stateTarget: activeTarget });
        }

        if (target === 'bg' && bgInput) bgInput.value = hex;
        if (target === 'fg' && fgInput) fgInput.value = hex;
        if (target === 'border' && borderInput) borderInput.value = hex;

        // Sem toast: o swatch e o token atualizados no HUD já mostram o resultado
        if (isLive()) this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // EyeDropper nativo do navegador
    this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
      try {
        const dropper = new (window).EyeDropper();
        const result = await dropper.open();
        // A promessa resolve DEPOIS de o usuário clicar na tela (e a seleção pode ter mudado): o alvo é o
        // capturado ao renderizar o botão (`ctx`), nunca a seleção lida agora.
        if (result?.sRGBHex && isValidHexColor(result.sRGBHex)) {
          edit('backgroundColor', result.sRGBHex, {
            exactValueRequested: true,
            stateTarget: stateTargetNow(),
          });
          bgPicked = true;
          if (bgInput) bgInput.value = result.sRGBHex;
          updateColorChip(bgChip, result.sRGBHex);
          bgChip?.setAttribute('data-bg-inherited', 'false');
          if (isLive()) updateWCAGBadge();
          this.onUpdateOverlay();
        }
      } catch {
        // Cancelado pelo usuário
      }
    });
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/bind-scrubber.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: scrubber
   * Arraste infinito no prefixo do field (Pointer Lock API) com aceleração por teclas modificadoras.
   */



  /** Fields numéricos com scrubber (Pointer Lock, Shift/Ctrl/Alt) e digitação direta. */
  function bindScrubberFields(b) {
    const { ctx, isLive, edit } = b;
    // Helper: Scrubber Inputs Estilo Figma com Pointer Lock API (arraste infinito) e Aceleração por Teclas Modificadoras
    const bindScrubberField = (
      containerSelector,
      inputSelector,
      cssProp,
      gridStep
    ) => {
      const container = this.hudEl.querySelector(containerSelector);
      const input = this.hudEl.querySelector(inputSelector);
      const label = container?.querySelector('.ajeito-scrubber-label');
      if (!input || !label) return;

      // Piso por propriedade: CSS rejeita padding/radius/gap negativos e fontSize <= 0 esconde o texto.
      // Sem essa guarda, "-5" era descartado pelo navegador mas gravado como "-5px" no payload.
      const minValue = getScrubberMinValue(cssProp);
      input.min = String(minValue);

      // Espessura de borda sem border-style não aparece: garante 'solid' uma vez por field
      let borderStyleEnsured = false;
      const ensureBorderStyle = (num) => {
        if (cssProp !== 'borderWidth' || num <= 0 || borderStyleEnsured) return;
        borderStyleEnsured = true;
        const currentStyle = isEditableTarget(ctx.primary) ? window.getComputedStyle(ctx.primary).borderTopStyle : 'solid';
        if (!currentStyle || currentStyle === 'none' || currentStyle === 'hidden') {
          edit('borderStyle', 'solid');
        }
      };

      // Evento de digitação direta (atualiza instantaneamente em 'input' e em 'change')
      const handleInputOrChange = (evt) => {
        const num = parseFloat(input.value);
        if (!Number.isFinite(num) || num < minValue) {
          // Valor intermediário/inválido: não grava. No blur/Enter ('change'), restaura o valor real
          // do elemento DONO deste campo (capturado), não do que estiver selecionado agora.
          if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
            const current = parseFloat(window.getComputedStyle(ctx.primary)[cssProp]);
            input.value = String(Number.isNaN(current) ? minValue : Math.max(minValue, current));
          }
          return;
        }
        edit(cssProp, `${num}px`, {
          exactValueRequested: true,
        });
        ensureBorderStyle(num);
        this.onUpdateOverlay();
      };
      input.addEventListener('input', handleInputOrChange);
      input.addEventListener('change', handleInputOrChange);

      // Micro-interação de Arraste Infinito com Pointer Lock API e Teclas Modificadoras
      bindDragStart(label, (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.activeScrub?.cancel();

        const initialVal = parseFloat(input.value) || 0;
        const undoDepth = this.store.getUndoCount();
        let virtualVal = initialVal;
        let lastApplied = initialVal;
        let lastClientX = e.clientX;
        let isDragging = true;
        let hadPointerLock = false;
        const usePointerLock = e.pointerId === undefined;

        // No mouse, mantém o arraste infinito. Toque/caneta usam o deslocamento na tela.
        if (usePointerLock) {
          try {
            const lockPromise = label.requestPointerLock?.();
            if (lockPromise && typeof lockPromise.catch === 'function') {
              lockPromise.catch(() => {});
            }
          } catch {
            // O arraste comum continua quando o navegador recusa o Pointer Lock.
          }
        }

        // Estilos visuais e cursor de arraste ativo
        label.classList.add('is-dragging', 'ajeito-scrubber-label--dragging');
        container?.classList.add('is-dragging', 'ajeito-scrubber-field--dragging');
        const prevBodyCursor = document.body.style.cursor;
        document.body.style.cursor = 'ew-resize';

        const updateModifierVisuals = (evt) => {
          if (evt.shiftKey) {
            label.classList.add('ajeito-scrubber-label--accelerated');
            label.classList.remove('ajeito-scrubber-label--precision');
          } else if (evt.altKey) {
            label.classList.add('ajeito-scrubber-label--precision');
            label.classList.remove('ajeito-scrubber-label--accelerated');
          } else {
            label.classList.remove('ajeito-scrubber-label--accelerated', 'ajeito-scrubber-label--precision');
          }
        };

        const onMove = (moveEvt) => {
          if (!isDragging) return;
          // Rede de segurança: se a seleção mudou sem passar pelo cancelamento, encerra sem aplicar nada
          if (!isLive()) {
            cleanupDrag(false);
            return;
          }

          // Arraste Infinito: prioriza movementX nativo do Pointer Lock API; fallback para clientX delta
          let dx = 0;
          if (usePointerLock && typeof moveEvt.movementX === 'number' &&
            !Number.isNaN(moveEvt.movementX) && moveEvt.movementX !== 0) {
            dx = moveEvt.movementX;
          } else {
            dx = moveEvt.clientX - lastClientX;
          }
          lastClientX = moveEvt.clientX;

          if (dx === 0) return;

          updateModifierVisuals(moveEvt);

          // Cálculo de Aceleração com Teclas Modificadoras:
          // - Shift + (Ctrl|Meta): Super Turbo 100x
          // - Shift: Turbo 10x (Aceleração Rápida padrão Figma)
          // - Ctrl | Meta: Aceleração Secundária 5x
          // - Alt: Modo Precisão Fina 0.25x (ajuste pixel-a-pixel exato sem snap)
          // - Normal: 1x (respeita gridStep se snap-to-system ou 1px se exact-pixel)
          const isShift = moveEvt.shiftKey;
          const isCtrlMeta = moveEvt.ctrlKey || moveEvt.metaKey;
          const isAlt = moveEvt.altKey;
          const isFidelityExact = this.store.getDesignFidelity() === 'exact-pixel';

          let speedMultiplier = 1;
          let isExact = isFidelityExact;

          if (isShift && isCtrlMeta) {
            speedMultiplier = 100;
            isExact = true;
          } else if (isShift) {
            speedMultiplier = 10;
          } else if (isCtrlMeta) {
            speedMultiplier = 5;
          } else if (isAlt) {
            speedMultiplier = 0.25;
            isExact = true;
          }

          const baseStep = isExact ? 1 : gridStep;
          const deltaValue = (dx / 3) * speedMultiplier * baseStep;
          virtualVal += deltaValue;

          // Clampa no piso zero (padding, radius, gap e fontSize não admitem valores negativos em CSS)
          if (virtualVal < minValue) {
            virtualVal = minValue;
          }

          let nextVal = 0;
          if (isExact) {
            nextVal = Math.max(minValue, Math.round(virtualVal));
          } else {
            nextVal = Math.max(minValue, Math.round(virtualVal / gridStep) * gridStep);
          }

          if (nextVal !== lastApplied) {
            lastApplied = nextVal;
            input.value = String(nextVal);
            edit(cssProp, `${nextVal}px`, {
              exactValueRequested: isExact,
            });
            ensureBorderStyle(nextVal);
            this.onUpdateOverlay();
          }
        };

        const cleanupDrag = (rerender = true) => {
          if (!isDragging) return;
          isDragging = false;
          if (this.activeScrub === scrubHandle) this.activeScrub = null;

          stopTrackingDrag();
          document.removeEventListener('pointerlockchange', onLockChange);
          window.removeEventListener('keydown', onKeyDown, true);

          const rootNode = label.getRootNode();
          const isLocked = usePointerLock && (document.pointerLockElement === label ||
            (rootNode && rootNode.pointerLockElement === label) ||
            Boolean(document.pointerLockElement));

          if (isLocked) {
            try {
              document.exitPointerLock?.();
            } catch {
              // Silencioso se já liberado
            }
          }

          label.classList.remove(
            'is-dragging',
            'ajeito-scrubber-label--dragging',
            'ajeito-scrubber-label--accelerated',
            'ajeito-scrubber-label--precision'
          );
          container?.classList.remove('is-dragging', 'ajeito-scrubber-field--dragging');
          document.body.style.cursor = prevBodyCursor;

          // Seleção trocada durante o arraste: quem chamou (showForElement) já redesenha o painel novo
          if (rerender && isLive()) this.renderContent();
        };

        // Handle do scrub em andamento: showForElement o cancela se a seleção mudar no meio do arraste
        const scrubHandle = { cancel: () => {
          cleanupDrag(false);
          this.store.rollbackToUndoDepth(undoDepth);
          this.onUpdateOverlay();
          if (isLive()) this.renderContent();
        } };
        this.activeScrub = scrubHandle;

        const onLockChange = () => {
          const rootNode = label.getRootNode();
          const currentLock = (rootNode && rootNode.pointerLockElement) || document.pointerLockElement;
          if (currentLock) hadPointerLock = true;
          else if (hadPointerLock && isDragging) scrubHandle.cancel();
        };

        const onKeyDown = (keyEvt) => {
          if (keyEvt.key === 'Escape' && !keyEvt.isComposing) {
            keyEvt.preventDefault();
            scrubHandle.cancel();
          }
        };

        const stopTrackingDrag = listenForDrag(e.pointerId, onMove, (upEvent) => {
          if (upEvent) cleanupDrag();
          else scrubHandle.cancel();
        });
        if (usePointerLock) document.addEventListener('pointerlockchange', onLockChange);
        window.addEventListener('keydown', onKeyDown, true);
      });
    };

    bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
    bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
    bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
    bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);
    bindScrubberField('#ajeito-scrubber-border-width', '#ajeito-input-border-width', 'borderWidth', 1);
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/bind-fields.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: fields de opacidade e layout
   * Opacidade em %, direção do flex e centralização.
   */




  /** Opacidade digitada em % (0–100) -> opacity 0–1. */
  function bindOpacityField(b) {
    const { ctx, edit } = b;
    // Transições e presets (Grid 4pt/8pt -> exactValueRequested: false) vêm dos menus dos fields:
    // ver applyPresetFromItem(), que grava no alvo capturado ao abrir o menu (multi-seleção).

    // Opacidade digitada em % (0–100) -> opacity 0–1
    const opacityInput = this.hudEl.querySelector('#ajeito-input-opacity');
    if (opacityInput) {
      opacityInput.min = '0';
      opacityInput.max = '100';
      const handleOpacityInput = (evt) => {
        const pct = parseFloat(opacityInput.value);
        if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
          if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
            const current = parseFloat(window.getComputedStyle(ctx.primary).opacity);
            opacityInput.value = String(Math.round((Number.isNaN(current) ? 1 : current) * 100));
          }
          return;
        }
        edit('opacity', String(Math.round(pct) / 100), {
          exactValueRequested: true,
        });
        this.onUpdateOverlay();
      };
      opacityInput.addEventListener('input', handleOpacityInput);
      opacityInput.addEventListener('change', handleOpacityInput);
    }
  }

  /**
   * Família tipográfica personalizada: campo de texto com validação. Grava só em `change`/Enter (digitar
   * "Int" a cada tecla empilharia lixo no undo); enquanto digita só mostra o aviso de valor inválido.
   * Grava no alvo capturado (`edit`) e atualiza o field/menu da família NO LUGAR (sem re-render, para não
   * roubar o foco de quem confirma com Tab).
   */
  function bindFontFamilyField(b) {
    const { isLive, edit } = b;
    const input = this.hudEl.querySelector('#ajeito-input-font-family');
    if (!input) return;
    const hint = this.hudEl.querySelector('#ajeito-font-family-hint');
    const renderedValue = input.value;

    const setInvalid = (message) => {
      input.setAttribute('aria-invalid', 'true');
      if (hint) {
        hint.textContent = message;
        hint.hidden = false;
      }
    };
    const clearInvalid = () => {
      input.setAttribute('aria-invalid', 'false');
      if (hint) {
        hint.textContent = '';
        hint.hidden = true;
      }
    };

    input.addEventListener('input', () => {
      const result = validateFontFamilyInput(input.value);
      if (result.ok || result.reason === 'empty') clearInvalid();
      else setInvalid(result.message || 'Valor inválido.');
    });

    const commit = () => {
      const result = validateFontFamilyInput(input.value);
      if (!result.ok) {
        if (result.reason === 'empty') {
          // Vazio não grava nada: volta ao valor do render (use "Padrão do elemento" para remover)
          input.value = renderedValue;
          clearInvalid();
        } else {
          setInvalid(result.message || 'Valor inválido.');
        }
        return;
      }
      clearInvalid();
      const value = result.value;
      edit('fontFamily', value, { exactValueRequested: true });
      this.onUpdateOverlay();
      // Só atualiza o painel se ele ainda descreve o alvo desta gravação
      if (!isLive()) return;
      input.value = value;
      const label = fontFamilyLabel(value, true);
      const trigger = this.hudEl.querySelector('[data-field-menu="fontFamily"]');
      const valueEl = trigger?.querySelector('.ajeito-field-value');
      if (valueEl) valueEl.textContent = label;
      trigger?.setAttribute('aria-label', `Família: ${label}`);
      this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(classifyFontFamily(value), false));
    };
    input.addEventListener('change', commit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit();
      }
    });
  }

  /** Direção do flex e centralização. */
  function bindFlexControls(b) {
    const { isLive, edit } = b;
    // Direção do flex (segmented com estado ativo real, lido do estilo computado no render)
    this.hudEl.querySelectorAll('[data-flex-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-pressed') === 'true') return;
        const dir = btn.dataset.flexDir;
        edit('display', 'flex');
        edit('flexDirection', dir);
        if (isLive()) this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Centralizar (toggle): liga centraliza nos dois eixos; desliga volta ao alinhamento padrão
    const centerBtn = this.hudEl.querySelector('[data-flex-center]');
    centerBtn?.addEventListener('click', () => {
      const isOn = centerBtn.getAttribute('aria-pressed') === 'true';
      if (isOn) {
        edit('alignItems', 'normal');
        edit('justifyContent', 'normal');
      } else {
        edit('display', 'flex');
        edit('alignItems', 'center');
        edit('justifyContent', 'center');
      }
      if (isLive()) this.renderContent();
      this.onUpdateOverlay();
    });
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/bind-listeners.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: listeners do painel
   * Captura o alvo de edição (`ctx`) e delega cada grupo de controles aos módulos `bind-*`.
   */




  /**
   * Liga os controles do painel recém-renderizado.
   *
   * ALVO DAS EDIÇÕES: capturado AQUI, no render. Cada handler grava em `ctx` (snapshot), nunca
   * na seleção do momento do evento: `input`/`change` tardios do seletor de cor, scrub arrastado,
   * promessa do EyeDropper etc. continuam pertencendo ao elemento cujo painel os criou.
   */
  function bindHUDListeners(el) {
    const record = this.store.ensureRecord(el);

    const ctx = this.captureEditContext(el, record);
    this.renderEditCtx = ctx;
    // Painel ainda vigente? Falso = controle órfão: grava no alvo capturado, mas não toca no painel atual.
    const isLive = () => ctx.epoch === this.renderEpoch;
    const edit = (prop, val, options) =>
      this.applyEdit(ctx, prop, val, options);
    const stateTargetNow = () => this.resolveEditStateTarget(ctx);
    const b = { el, record, ctx, isLive, edit, stateTargetNow };

    bindHeaderAndTabs.call(this, b);
    bindCodeCopy.call(this, b);
    bindMenusAndBreadcrumbs.call(this, b);
    bindDragAndCascadeContext.call(this, b);
    bindColorControls.call(this, b);
    bindCascadeRevert.call(this, b);
    bindOpacityField.call(this, b);
    bindScrubberFields.call(this, b);
    bindFontFamilyField.call(this, b);
    bindFlexControls.call(this, b);
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud/render-content.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD: render do painel
   * Orquestra view-model + templates (cabeçalho, aba Código, aba Design) e religa os listeners.
   */




  /**
   * Redesenha o painel do elemento selecionado (`activeElement`) e religa os listeners. O alvo das edições é
   * capturado em `bindHUDListeners`, nunca lido dos handlers.
   */
  function renderContent() {
    const el = this.activeElement;
    if (!el) return;

    const v = buildHudViewModel.call(this, el);
    const { reopenMenuKey } = v;
    const sameTarget = this.renderEditCtx?.primary === el;
    const active = (this.hudEl.getRootNode()).activeElement;
    const control = sameTarget && active instanceof HTMLElement && this.hudEl.contains(active) ? active : null;
    const identity = control && ['id', 'data-hud-tab', 'data-accordion-header', 'data-scope', 'data-list-scope',
      'data-state-target', 'data-field-menu', 'data-palette-family', 'data-palette-target', 'data-palette-token',
      'data-flex-dir', 'data-dev-format']
      .map((attr) => [attr, control.getAttribute(attr)]).find(([, value]) => value);
    const openDetails = sameTarget ? Array.from(this.hudEl.querySelectorAll('details[open][id]'), (detail) => detail.id) : [];
    const panelId = `#ajeito-hud-panel-${this.currentTab}`;
    const scrollTop = sameTarget ? this.hudEl.querySelector(panelId)?.scrollTop || 0 : 0;

    this.hudEl.innerHTML = `${renderHudHeader.call(this, v)}

        <div class="ajeito-hud-body" role="tabpanel" id="ajeito-hud-panel-${this.currentTab}" aria-labelledby="ajeito-hud-tab-${this.currentTab}">
        ${this.currentTab === 'dev' ? renderHudCodeTab.call(this, v) : renderHudDesignTab.call(this, v)}
        </div>
        <div role="tabpanel" id="ajeito-hud-panel-${this.currentTab === 'dev' ? 'design' : 'dev'}" aria-labelledby="ajeito-hud-tab-${this.currentTab === 'dev' ? 'design' : 'dev'}" hidden></div>
        ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
      `;

    for (const id of openDetails) this.hudEl.querySelector(`#${id}`)?.setAttribute('open', '');
    bindHUDListeners.call(this, el);
    const panel = this.hudEl.querySelector(panelId);
    if (panel) panel.scrollTop = scrollTop;
    if (identity) {
      const [attr, value] = identity;
      const next = this.hudEl.querySelector(`[${attr}="${CSS.escape(value)}"]`);
      next?.focus({ preventScroll: true });
    }
    this.reposition();

    // Mantém o menu de presets aberto sobre o field equivalente; fecha se o field sumiu
    if (reopenMenuKey) {
      const nextTrigger = this.hudEl.querySelector(`[data-field-menu="${reopenMenuKey}"]`);
      if (nextTrigger && this.fieldMenus.has(reopenMenuKey)) {
        this.openFieldMenu(reopenMenuKey, nextTrigger, false);
      } else {
        this.closeFieldMenu();
      }
    }
  }

  /** Cabeçalho fixo: papel · nome · arquivo, abas `Design | Código` e trilha de breadcrumbs. */
  function renderHudHeader(v) {
    const {
      record, primaryFrame, breadcrumbsHtml, hasReactHierarchy, reactBreadcrumbsHtml, fileTooltip, roleKey,
      roleLabel,
    } = v;
    return `
        <div class="ajeito-hud-sticky-header">
          <!-- Linha de título (arrastável) -->
          <div class="ajeito-hud-header" id="ajeito-hud-drag">
            <div class="ajeito-hud-title">
              <span class="ajeito-badge ajeito-hud-role ajeito-hud-role--${roleKey}" title="Papel no Design Atômico">${escapeHtml(roleLabel)}</span>
              ${primaryFrame.isServerComponent ? `<span class="ajeito-badge ajeito-badge--accent ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
              <span class="ajeito-hud-name" title="${escapeHtml(primaryFrame.componentName)}">${escapeHtml(primaryFrame.componentName)}</span>
              <span class="ajeito-hud-file" title="${escapeHtml(fileTooltip)}">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
            </div>
            <button type="button" class="ajeito-icon-btn" id="ajeito-hud-close" aria-label="Fechar (Esc)" title="Fechar (Esc)">${AjeitoIcons.x(14)}</button>
          </div>

          ${
            this.allSelectedElements.length > 1
              ? `<div class="ajeito-hud-multi-banner"><span>${this.allSelectedElements.length} itens selecionados · Primário: ${escapeHtml(primaryFrame.componentName)}${this.activeElement?.id ? ` #${escapeHtml(this.activeElement.id)}` : ''}. Estilos editam o conjunto. Texto, dimensões e alcance editam o primário. Estado escolhe a variante dos estilos do conjunto.</span></div>`
              : ''
          }

          <!-- Abas: Design | Código -->
          <div class="ajeito-hud-tabs" role="tablist" aria-label="Painel">
            ${(['design', 'dev']).map((tab) => `<button type="button" role="tab" id="ajeito-hud-tab-${tab}" aria-controls="ajeito-hud-panel-${tab}" tabindex="${this.currentTab === tab ? 0 : -1}" class="ajeito-hud-tab ${this.currentTab === tab ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === tab}" data-hud-tab="${tab}">${tab === 'design' ? 'Design' : 'Código'}</button>`).join('')}
          </div>

          <!-- Trilha única (React quando existir; senão DOM) + saltos pai/filho -->
          <div class="ajeito-breadcrumbs-section">
            ${
              hasReactHierarchy
                ? `<nav class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react" aria-label="Componentes React" title="Componentes React">${reactBreadcrumbsHtml}</nav>`
                : `<nav class="ajeito-breadcrumbs-trail" aria-label="Hierarquia DOM" title="Hierarquia DOM">${breadcrumbsHtml}</nav>`
            }
            <div class="ajeito-breadcrumbs-actions">
              <button type="button" class="ajeito-icon-btn" id="ajeito-jump-parent" aria-label="Selecionar pai (Shift+Enter)" title="Selecionar pai (Shift+Enter)">${AjeitoIcons.arrowUp(14)}</button>
              <button type="button" class="ajeito-icon-btn" id="ajeito-jump-child" aria-label="Selecionar filho (Enter)" title="Selecionar filho (Enter)">${AjeitoIcons.arrowDown(14)}</button>
            </div>
          </div>
        </div>`;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
   * Exibe os controles contextuais ao lado do elemento selecionado:
   * 1. Header fixo: papel · nome · arquivo, abas `Design | Código` e trilha única (React ou DOM) + pai/filho
   * 2. Contexto: `Aplicar em` (Esta tela / Componente / Design system), `Lista` e `Estado` da cascata
   *    (pontos nos estados já existentes, chip de breakpoint, "Adicionar anel" no Foco vazio)
   * 3. Seções Layout · Cor · Texto · Borda · Aparência · Transição com fields 24px em grade de 2 colunas,
   *    scrubber no prefixo (Pointer Lock + Shift/Alt/Ctrl) e menu de presets por field
   * 4. Cor: swatch + hex mono, conta-gotas, paleta Tailwind e contraste WCAG 2.1 ao vivo
   * 5. Edição de texto inline ao dar duplo clique
   *
   * Este arquivo é o ponto de entrada (API pública) e guarda o estado do HUD. A lógica foi dividida em
   * `./floating-hud/*` (menus, controles, edição inline, view-model, templates e listeners): cada módulo exporta
   * funções com `this: FloatingHUD`, chamadas pelos métodos da classe via `.call(this)`.
   */






  class FloatingHUD {
    uiLayer;
    store;
    shield;
    onUpdateOverlay;
    onSelectElement;
    onJumpParent;
    onJumpChild;
    onToast;
    onClose;
    onResizeDimension;

    hudEl;

    // Menu de presets dos fields (um único elemento no ui-layer: nunca fica órfão em re-render)
    menuEl = null;
    fieldMenus = new Map();
    openMenu   = null;
    boundMenuOutsidePointer;
    boundMenuViewportChange;
    activeElement = null;
    allSelectedElements = [];
    /**
     * Geração do HUD: incrementa quando a seleção muda (showForElement). Controles criados numa geração
     * anterior são "órfãos": seus eventos tardios (change do seletor de cor, promessa do EyeDropper...)
     * terminam de gravar no alvo que CAPTURARAM, mas não mexem no painel nem na seleção atual.
     */
    renderEpoch = 0;
    /** Alvo capturado pelo último render (usado ao reabrir o menu de presets depois de um re-render). */
    renderEditCtx = null;
    /** Scrub (arraste com pointer lock) em andamento; showForElement o encerra se a seleção mudar. */
    activeScrub = null;
    userDraggedPosition = null;
    currentTab = 'design';
    devModeFormat = 'tailwind';
    inlineToolbarEl = null;
    activeInlineEdit = null;

    // Paleta Oficial Tailwind CSS & Seleção de Tokens
    isPaletteOpen = false;
    selectedPaletteFamily = 'blue';
    activePaletteTarget = 'bg';

    // Seções em Accordion Colapsáveis (Persistência durante a sessão)
    openSections = new Set([
      'colors',
      'typography',
      'borders',
      'spacing',
    ]);

    // Memória de Preferências do Usuário (User Override por elemento ou por tipo)
    userExpandedSections = new Map();

    /**
     * Infere as seções ideais para o elemento com base na semântica DOM e Design Atômico.
     */
    inferOptimalOpenSections(el, role, activeStateTarget) {
      return inferOptimalOpenSections(el, role, activeStateTarget);
    }

    /**
     * Aplica a exibição contextual inteligente respeitando eventuais overrides manuais do usuário.
     */
    applyContextualSections(el, rec) {
      const record = rec || this.store.ensureRecord(el);
      const primaryFrame = record.componentStack?.[0] || {
        componentName: `<${record.tagName || el.tagName || 'div'}>`,
        atomicRole: 'atom',
        fileName: null,
      };
      const activeTarget = record.behaviorContext?.activeStateTarget || 'default';
      const optimal = this.inferOptimalOpenSections(el, primaryFrame.atomicRole, activeTarget);

      const typeKey = (el.tagName || '').toLowerCase();
      const elementOverride = this.userExpandedSections.get(el);
      const typeOverride = typeKey ? this.userExpandedSections.get(typeKey) : undefined;

      if (elementOverride) {
        this.openSections = new Set(elementOverride);
      } else if (typeOverride) {
        this.openSections = new Set(typeOverride);
      } else {
        this.openSections = new Set(optimal);
      }

      if (activeTarget === 'disabled') {
        this.openSections.add('disabled');
      }
    }

    /**
     * Registra a preferência manual do usuário ao expandir/colapsar uma seção de accordion.
     */
    recordUserSectionOverride(el, sectionId, willBeOpen) {
      if (willBeOpen) {
        this.openSections.add(sectionId);
      } else {
        this.openSections.delete(sectionId);
      }

      // Grava para a instância específica do elemento
      this.userExpandedSections.set(el, new Set(this.openSections));

      // Grava também para a chave de tipo (tagName)
      const typeKey = (el.tagName || '').toLowerCase();
      if (typeKey) {
        this.userExpandedSections.set(typeKey, new Set(this.openSections));
      }
    }

    constructor(uiLayer, store, shield, onUpdateOverlay, onSelectElement, onJumpParent, onJumpChild, onToast) {
      this.uiLayer = uiLayer;
      this.store = store;
      this.shield = shield;
      this.onUpdateOverlay = onUpdateOverlay;
      this.onSelectElement = onSelectElement;
      this.onJumpParent = onJumpParent;
      this.onJumpChild = onJumpChild;
      this.onToast = onToast;

      this.hudEl = document.createElement('div');
      this.hudEl.className = 'ajeito-hud';
      this.hudEl.style.display = 'none';
      this.hudEl.style.flexDirection = 'column';
      this.uiLayer.appendChild(this.hudEl);
      this.hudEl.addEventListener('toggle', () => this.reposition(), true);

      this.boundMenuOutsidePointer = (e) => this.handleMenuOutsidePointer(e);
      this.boundMenuViewportChange = () => this.closeFieldMenu();
      this.createFieldMenu();
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', () => this.reposition());
        window.visualViewport?.addEventListener('resize', () => this.reposition());
        window.visualViewport?.addEventListener('scroll', () => this.reposition());
      }
    }

    // ---------------------------------------------------------------------------
    // Delegação: a lógica vive em `./floating-hud/*` (funções com `this` = FloatingHUD)
    // ---------------------------------------------------------------------------

    renderAccordionSection(sectionId, title, statusHtml, bodyHtml) {
      return renderAccordionSection.call(this, sectionId, title, statusHtml, bodyHtml);
    }

    /** Menu de presets dos fields (position: fixed no ui-layer, teclado ↑↓/Enter/Esc). */
    createFieldMenu() {
      createFieldMenu.call(this);
    }

    toggleFieldMenu(key, trigger, editCtx) {
      toggleFieldMenu.call(this, key, trigger, editCtx);
    }

    openFieldMenu(key, trigger, focusItem = true, editCtx = this.renderEditCtx) {
      openFieldMenu.call(this, key, trigger, focusItem, editCtx);
    }

    positionFieldMenu() {
      positionFieldMenu.call(this);
    }

    handleMenuOutsidePointer(e) {
      handleMenuOutsidePointer.call(this, e);
    }

    closeFieldMenu() {
      closeFieldMenu.call(this);
    }

    /** Aplica o preset escolhido num item de menu (mesmos data-attrs dos antigos chips). */
    applyPresetFromItem(item, ctx) {
      applyPresetFromItem.call(this, item, ctx);
    }

    /** Field numérico 24px estilo Figma: [prefixo/scrubber][input mono][unidade][menu de presets]. */
    renderNumberField(opts) {
      return renderNumberField.call(this, opts);
    }

    /** Field-dropdown: o field inteiro abre o menu de opções. */
    renderSelectField(label, valueLabel, menuKey) {
      return renderSelectField.call(this, label, valueLabel, menuKey);
    }

    findFirstEditableTextNode(node) {
      return findFirstEditableTextNode.call(this, node);
    }

    toggleInlineCodeFormat(containerEl) {
      toggleInlineCodeFormat.call(this, containerEl);
    }

    removeInlineToolbar() {
      removeInlineToolbar.call(this);
    }

    /**
     * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão,
     * garantindo a preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots), detecção
     * de interpolações dinâmicas e suporte completo a atalhos e barra flutuante de rich-text.
     */
    enableInlineTextEdit(el) {
      enableInlineTextEdit.call(this, el);
    }

    renderContent() {
      renderContent.call(this);
    }

    bindHUDListeners(el) {
      bindHUDListeners.call(this, el);
    }

    isInlineEditing() {
      return Boolean(this.activeInlineEdit);
    }

    getInlineEditingElement() {
      return this.activeInlineEdit ? this.activeInlineEdit.element : null;
    }

    finishCurrentInlineEdit() {
      if (this.activeInlineEdit) {
        const active = this.activeInlineEdit;
        this.activeInlineEdit = null;
        active.finish();
      }
    }

    cancelCurrentInlineEdit() {
      if (this.activeInlineEdit) {
        const active = this.activeInlineEdit;
        this.activeInlineEdit = null;
        active.cancel();
      }
    }

    showForElement(el, listContext = null, allSelected) {
      if (this.activeInlineEdit && this.activeInlineEdit.element !== el) {
        this.finishCurrentInlineEdit();
      }
      const previousPrimary = this.activeElement;
      const previouslyEdited = new Set(this.allSelectedElements);
      if (previousPrimary) previouslyEdited.add(previousPrimary);
      this.activeElement = el;
      const previousSelection = this.allSelectedElements;
      this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
      // Seleção trocada (outro primário, outro conjunto ou desseleção): invalida os controles do painel
      // anterior. Eventos tardios deles ainda gravam no alvo que capturaram (idempotente), mas o menu
      // de presets aberto fecha e um scrub em andamento termina sem aplicar mais nada.
      if (selectionChanged(previousPrimary, previousSelection, el, this.allSelectedElements)) {
        this.renderEpoch += 1;
        this.activeScrub?.cancel();
        this.closeFieldMenu();
      }
      // Quem deixou de ser editado (outro elemento ou desseleção) volta ao nível default: o inline do
      // preview de Hover/Foco não pode ficar preso e o estado ativo não pode ficar dessincronizado.
      for (const prev of previouslyEdited) {
        if (prev === el) continue;
        if (prev === previousPrimary || !this.allSelectedElements.includes(prev)) {
          this.store.releaseStatePreview(prev);
        }
      }
      if (!el && this.allSelectedElements.length === 0) {
        this.hudEl.style.display = 'none';
        this.closeFieldMenu();
        this.removeInlineToolbar();
        if (typeof document !== 'undefined') {
          document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
            node.removeAttribute('data-ajeito-editing-base');
          });
        }
        return;
      }

      const primary = el || this.allSelectedElements[0];
      const rec = this.store.ensureRecord(primary, listContext);
      if (detectCssModuleClass(rec.originalClasses).isExistingModule) {
        this.devModeFormat = 'css-modules';
      }
      this.applyContextualSections(primary, rec);
      this.hudEl.style.display = 'flex';
      this.hudEl.style.flexDirection = 'column';
      this.renderContent();
    }

    /**
     * Snapshot do alvo de edição do painel que está sendo desenhado. É o ÚNICO lugar que lê a seleção
     * viva para fins de escrita e só é chamado no render (bindHUDListeners): todo handler de controle
     * grava no snapshot, nunca no que estiver selecionado quando o evento disparar.
     */
    captureEditContext(el, record) {
      return captureEditTargets(
        el,
        this.allSelectedElements,
        this.renderEpoch,
        record.behaviorContext?.activeStateTarget || 'default'
      );
    }

    /**
     * Aba de estado em que a edição deve cair: a que o painel exibia ao renderizar o controle (trocar de
     * aba sempre re-renderiza, então equivale à aba atual do painel vigente). Em controle órfão é a
     * única resposta correta: o elemento já voltou ao Padrão ao perder a seleção, e um `change` tardio
     * da aba Hover não pode cair no default (nem no estado do novo elemento).
     */
    resolveEditStateTarget(ctx) {
      return (ctx.stateTarget) || 'default';
    }

    /** Grava `prop` APENAS nos elementos do snapshot (ignora removidos do DOM), na aba de estado do snapshot. */
    applyEdit(ctx, prop, val, options) {
      const stateTarget = options?.stateTarget ?? this.resolveEditStateTarget(ctx);
      applyStyleToTargets(
        ctx.targets,
        prop,
        val,
        { ...options, stateTarget },
        (target, p, v, o) => this.store.recordStyleChange(target, p, v, o)
      );
    }

    /**
     * Remove a sobrescrita de `prop` APENAS nos elementos do snapshot, devolvendo cada um ao valor original
     * dele ("Padrão do elemento"). Na aba Padrão regrava o `before` do diff do usuário (o store trata como
     * "voltou ao original": remove o diff e o inline, com undo); em estados, remove o override do estado.
     * Alvos sem sobrescrita ficam como estão (cada alvo tem o próprio original: sem valor único para todos).
     */
    resetEditToOriginal(ctx, prop) {
      const stateTarget = this.resolveEditStateTarget(ctx);
      for (const target of ctx.targets) {
        if (!isEditableTarget(target)) continue;
        if (stateTarget !== 'default') {
          this.store.removeStateStyleOverride(target, prop, stateTarget);
          continue;
        }
        const record = this.store.getRecordForElement(target);
        const diff = record?.cascadeDiffs?.default?.[prop] || record?.styleDiff?.[prop];
        if (!diff || diff.isPreloaded || typeof diff.before !== 'string') continue;
        this.store.recordStyleChange(target, prop, diff.before, { stateTarget: 'default' });
      }
    }

    refresh() {
      if (!this.activeElement) return;
      this.renderContent();
    }

    reposition() {
      if (!this.activeElement || this.hudEl.style.display === 'none') return;
      const viewport = window.visualViewport;
      const vw = viewport?.width || window.innerWidth;
      const vh = viewport?.height || window.innerHeight;
      const minX = (viewport?.offsetLeft || 0) + 8;
      const minY = (viewport?.offsetTop || 0) + 8;
      const bottom = minY + vh - 124;
      const compact = vw < 680;
      this.hudEl.style.width = `${Math.min(320, vw - 16)}px`;
      this.hudEl.style.maxHeight = `${Math.max(80, bottom - minY)}px`;
      const hud = this.hudEl.getBoundingClientRect();
      const target = this.activeElement.getBoundingClientRect();
      const maxX = minX + vw - hud.width - 16;
      const maxY = bottom - hud.height;
      const naturalX = target.right + 12 <= maxX ? target.right + 12 : target.left - hud.width - 12;
      const x = compact ? maxX : this.userDraggedPosition?.x ?? (naturalX >= minX ? naturalX : maxX);
      const y = compact ? maxY : this.userDraggedPosition?.y ?? target.top;
      const left = Math.max(minX, Math.min(maxX, x));
      const top = Math.max(minY, Math.min(maxY, y));
      this.hudEl.style.left = `${Math.round(left)}px`;
      this.hudEl.style.top = `${Math.round(top)}px`;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/html-escape.ts
  // ============================================================================

  /**
   * Ajeito — Escape de rótulos vindos da página do usuário (id, classes, displayName de componentes)
   * antes de interpolá-los em `innerHTML` no Shadow DOM do canvas.
   *
   * Regressão (QA 1.16.4): um elemento com `id='x"><img src=x onerror=...>'` executava o handler
   * ao ser selecionado, pois o rótulo do badge/HUD/camadas era montado via template string crua.
   */
  function escapeHtmlLabel(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/instance-outlines.ts
  // ============================================================================

  /**
   * Ajeito — Contorno das instâncias iguais (alcance do escopo "Esta tela")
   * Enquanto um elemento está selecionado, as OUTRAS instâncias iguais na página ganham uma borda
   * tracejada leve, desenhada no Shadow DOM (nada é escrito no DOM do app). Reposiciona junto com o
   * sync da `SelectionOverlay` (scroll/resize/edições) e só desenha o que está na viewport.
   */

  /** Máximo de contornos desenhados ao mesmo tempo (o resto fica sem caixa, mas conta no HUD). */
  const MAX_INSTANCE_OUTLINES = 120;

  class InstanceOutlines {
    layer;
    elements = [];
    boxes = [];

    constructor(layer) {
      this.layer = layer;
    }

    /** Define as outras instâncias (sem o elemento selecionado). Lista vazia apaga os contornos. */
    setElements(elements) {
      this.elements = elements.slice(0, 500);
      this.sync();
    }

    getElements() {
      return this.elements;
    }

    sync() {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
      let used = 0;
      for (const el of this.elements) {
        if (used >= MAX_INSTANCE_OUTLINES) break;
        if (!el || el.isConnected === false || typeof el.getBoundingClientRect !== 'function') continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) continue;
        if (vw && vh && (r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw)) continue;
        const box = this.boxAt(used++);
        box.style.display = 'block';
        box.style.top = `${r.top}px`;
        box.style.left = `${r.left}px`;
        box.style.width = `${r.width}px`;
        box.style.height = `${r.height}px`;
      }
      for (let i = used; i < this.boxes.length; i++) this.boxes[i].style.display = 'none';
    }

    boxAt(i) {
      let box = this.boxes[i];
      if (!box) {
        box = document.createElement('div');
        box.className = 'ajeito-instance-outline';
        box.setAttribute('aria-hidden', 'true');
        this.layer.appendChild(box);
        this.boxes[i] = box;
      }
      return box;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/selection-overlay.ts
  // ============================================================================

  /**
   * Ajeito — Selection Overlay & 8 Alças de Resize (Com Snap 4pt/8pt e Shift Livre)
   * Renderiza a caixa de hover, a caixa de seleção ativa estilo Figma com a pílula
   * de classificação atômica (`[Átomo] Button`), ícones SVG inline (`AjeitoIcons`),
   * cor dinâmica (Azul vs Violeta de Componente Base) e 8 alças interativas para redimensionar.
   */




  class SelectionOverlay {
    overlayLayer;
    store;
    onAfterResize;
    onSelectAncestor;

    hoverBox;
    hoverBadge;

    selectBox;
    selectBadge;
    selectBadgeContent;
    moveGrip;
    dimPill;
    multiBadge;
    secondarySelectBoxes = [];
    /** Contornos tracejados das outras instâncias iguais do selecionado (alcance de "Esta tela"). */
    instanceOutlines;

    currentHovered = null;
    currentSelected = null;
    currentSelectedList = [];
    rafId = null;

    // Estado de arraste de redimensionamento
    isResizing = false;
    /** Elemento que está sendo redimensionado: capturado no início do arraste (a seleção pode mudar no meio). */
    resizeTarget = null;
    resizeDir = null;
    startX = 0;
    startY = 0;
    startWidth = 0;
    startHeight = 0;
    // padding + borda (px) a descontar para gravar width/height CSS quando box-sizing é content-box
    contentBoxExtraW = 0;
    contentBoxExtraH = 0;
    // Último estado de "proporção travada" gravado no store durante o arraste atual
    lastRecordedRatioLock = false;

    // Trava de proporção (Aspect Ratio Lock)
    isAspectRatioLocked = false;
    initialAspectRatio = 1;

    // Estado inicial para compensação de âncora nos eixos O/N
    startMarginLeft = 0;
    startMarginTop = 0;
    startLeft = 0;
    startTop = 0;
    isPositionedAbsolute = false;
    hasExplicitLeft = false;
    hasExplicitTop = false;

    // Contexto de container CSS Grid
    isGridParent = false;
    gridColCount = 1;
    gridColTrackWidth = 0;
    gridColGap = 0;
    gridRowCount = 1;
    gridRowTrackHeight = 0;
    gridRowGap = 0;

    // Metadados visuais de feedback durante o arraste
    activeAnchorCompX = 0;
    activeAnchorCompY = 0;
    activeColSpan = 1;
    activeRowSpan = 1;
    activeResponsiveWarning = null;

    constructor(overlayLayer, store, onAfterResize, onSelectAncestor, onMoveStart) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onAfterResize = onAfterResize;
      this.onSelectAncestor = onSelectAncestor;
      this.instanceOutlines = new InstanceOutlines(overlayLayer);

      // 1. Constrói Hover Box
      this.hoverBox = document.createElement('div');
      this.hoverBox.className = 'ajeito-hover-box';
      this.hoverBadge = document.createElement('div');
      this.hoverBadge.className = 'ajeito-hover-badge';
      this.hoverBox.appendChild(this.hoverBadge);
      this.overlayLayer.appendChild(this.hoverBox);

      // 2. Constrói Selection Box + 8 Handles
      this.selectBox = document.createElement('div');
      this.selectBox.className = 'ajeito-select-box';

      this.selectBadge = document.createElement('div');
      this.selectBadge.className = 'ajeito-select-badge';
      this.selectBadgeContent = document.createElement('span');
      this.selectBadgeContent.style.display = 'contents';
      this.moveGrip = document.createElement('span');
      this.moveGrip.className = 'ajeito-select-badge-btn ajeito-move-grip';
      this.moveGrip.title = 'Arraste para mover o elemento';
      this.moveGrip.innerHTML = `${AjeitoIcons.hand(16)}<span>Mover</span>`;
      if (onMoveStart) {
        this.moveGrip.addEventListener('pointerdown', (event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          onMoveStart(event);
        });
      }
      this.selectBadge.append(this.moveGrip, this.selectBadgeContent);
      this.selectBox.appendChild(this.selectBadge);

      this.dimPill = document.createElement('div');
      this.dimPill.className = 'ajeito-dim-pill';
      this.selectBox.appendChild(this.dimPill);

      const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      for (const dir of directions) {
        const handle = document.createElement('div');
        handle.className = `ajeito-handle ajeito-handle--${dir}`;
        handle.dataset.dir = dir;
        bindDragStart(handle, (e) => this.startResizeDrag(e, dir));
        this.selectBox.appendChild(handle);
      }

      this.overlayLayer.appendChild(this.selectBox);

      // 3. Constrói Badge de Resumo de Multi-seleção
      this.multiBadge = document.createElement('div');
      this.multiBadge.className = 'ajeito-multi-badge';
      this.multiBadge.style.display = 'none';
      this.overlayLayer.appendChild(this.multiBadge);

      // Sincroniza posição em scroll/resize da janela
      const syncBound = () => this.scheduleSync();
      window.addEventListener('scroll', syncBound, true);
      window.addEventListener('resize', syncBound, true);
    }

    setHoveredElement(el) {
      if (this.isResizing) return;
      this.currentHovered = el && el !== this.currentSelected && !this.currentSelectedList.includes(el) ? el : null;
      this.scheduleSync();
    }

    setSelectedElement(el, allSelected) {
      this.currentSelected = el;
      this.currentSelectedList = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
      if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
        this.currentHovered = null;
      }
      this.scheduleSync();
    }

    setSelectedElements(allSelected, primary = null) {
      this.currentSelectedList = [...allSelected];
      this.currentSelected = primary || allSelected[allSelected.length - 1] || null;
      if (this.currentHovered && this.currentSelectedList.includes(this.currentHovered)) {
        this.currentHovered = null;
      }
      this.scheduleSync();
    }

    /** Outras instâncias iguais do elemento selecionado (sem ele); lista vazia apaga os contornos. */
    setPageInstances(others) {
      this.instanceOutlines.setElements(others);
    }

    toggleAspectRatioLock() {
      this.isAspectRatioLocked = !this.isAspectRatioLocked;
      if (this.currentSelected) {
        this.store.recordAspectRatioLocked(this.currentSelected, this.isAspectRatioLocked);
      }
      this.scheduleSync();
      return this.isAspectRatioLocked;
    }

    setAspectRatioLocked(locked) {
      this.isAspectRatioLocked = locked;
      if (this.currentSelected) {
        this.store.recordAspectRatioLocked(this.currentSelected, locked);
      }
      this.scheduleSync();
    }

    isAspectLocked() {
      return this.isAspectRatioLocked;
    }

    scheduleSync() {
      if (this.rafId !== null) return;
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        this.renderBoxes();
      });
    }

    renderBoxes() {
      this.instanceOutlines.sync();

      // Atualiza Hover Box
      if (this.currentHovered && document.body.contains(this.currentHovered)) {
        const rect = this.currentHovered.getBoundingClientRect();
        this.hoverBox.style.display = 'block';
        this.hoverBox.style.top = `${rect.top}px`;
        this.hoverBox.style.left = `${rect.left}px`;
        this.hoverBox.style.width = `${rect.width}px`;
        this.hoverBox.style.height = `${rect.height}px`;

        const stack = extractComponentStack(this.currentHovered, 1);
        const topFrame = stack[0];
        const hoverBehavior = detectComponentBehaviors(this.currentHovered);
        const hoverBehaviorIcon = hoverBehavior.hasBehaviors ? ` ${AjeitoIcons.zap(11)}` : '';
        const label = topFrame
          ? `${escapeHtmlLabel(topFrame.componentName)} &lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`
          : `&lt;${this.currentHovered.tagName.toLowerCase()}&gt;${hoverBehaviorIcon}`;
        this.hoverBadge.innerHTML = label;
      } else {
        this.hoverBox.style.display = 'none';
      }

      // Atualiza Selection Box
      if (this.currentSelected && document.body.contains(this.currentSelected)) {
        const rect = this.currentSelected.getBoundingClientRect();
        this.selectBox.style.display = 'block';
        this.selectBox.style.top = `${rect.top}px`;
        this.selectBox.style.left = `${rect.left}px`;
        this.selectBox.style.width = `${rect.width}px`;
        this.selectBox.style.height = `${rect.height}px`;
        this.selectBox.style.setProperty('--ajeito-handle-hit-x', `${Math.max(1, rect.width / 2 - 1)}px`);
        this.selectBox.style.setProperty('--ajeito-handle-hit-y', `${Math.max(1, rect.height / 2 - 1)}px`);

        const stack = extractComponentStack(this.currentSelected, 2);
        const primary = stack[0] || {
          componentName: `<${this.currentSelected.tagName.toLowerCase()}>`,
          atomicRole: 'atom',
          fileName: null,
        };

        const roleLabels = {
          atom: 'Átomo',
          molecule: 'Molécula',
          organism: 'Organismo',
          page: 'Página',
        };
        const roleText = roleLabels[primary.atomicRole] || 'Elemento';

        const rec = this.store.getRecordForElement(this.currentSelected);
        const isComponentScope =
          rec?.targetScope === 'component-definition' || rec?.targetScope === 'design-system-and-docs';

        // Cor Dinâmica estilo Figma: Violeta para Componente Mestre/DS e Azul para Instância
        this.selectBox.classList.toggle('ajeito-select-box--component', isComponentScope);
        this.selectBox.classList.toggle('ajeito-select-box--instance', !isComponentScope);

        // Escopo e papel não aparecem no badge (vivem no HUD); ficam no tooltip
        const scopeLabel =
          rec?.targetScope === 'component-definition'
            ? 'Componente'
            : rec?.targetScope === 'design-system-and-docs'
              ? 'Design system'
              : 'Esta tela';
        this.selectBadge.title = `${roleText} · ${scopeLabel}`;
        this.dimPill.classList.toggle('ajeito-dim-pill--component', isComponentScope);

        // Comportamento interativo vira só o ícone zap (detalhes no tooltip)
        const behaviorInfo = rec?.behaviorContext;
        const behaviorPill = behaviorInfo?.hasBehaviors
          ? `<span class="ajeito-behavior-pill" title="${escapeHtmlLabel(
              `${behaviorInfo.types.includes('clickable') ? 'Interativo' : 'Comportamento'}: ${behaviorInfo.types.join(', ')}${
                behaviorInfo.detectedStates.length > 0 ? ` (${behaviorInfo.detectedStates.join(', ')})` : ''
              }${behaviorInfo.activeStateTarget !== 'default' ? ` · editando ${behaviorInfo.activeStateTarget}` : ''}`
            )}">${AjeitoIcons.zap(10)}</span>`
          : '';

        // Botão rápido para subir para o Pai direto na Badge
        const parentEl = this.currentSelected.parentElement;
        const parentTag = parentEl ? parentEl.tagName.toLowerCase() : '';
        const parentBtnHtml =
          parentEl && parentEl !== document.body && parentEl !== document.documentElement
            ? `<button type="button" class="ajeito-select-badge-btn" id="ajeito-badge-parent" aria-label="Selecionar pai (${parentTag})" title="Selecionar pai (${parentTag})">${AjeitoIcons.cornerLeftUp(12)}</button>`
            : '';

        const rscPill = primary.isServerComponent
          ? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${String(primary.rscReason || 'React Server Component (RSC)').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}">RSC</span>`
          : '';

        this.moveGrip.hidden = this.currentSelectedList.length > 1 || !parentEl || parentEl === document.body;
        this.selectBadgeContent.innerHTML = `
          <span class="ajeito-select-badge-name">${escapeHtmlLabel(primary.componentName)}</span>
          ${rscPill}
          ${behaviorPill}
          ${parentBtnHtml}
        `;

        // Listener para o botão de subir nível
        if (parentBtnHtml) {
          this.selectBadge.querySelector('#ajeito-badge-parent')?.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (parentEl && this.onSelectAncestor) {
              this.onSelectAncestor(parentEl);
            }
          });
        }

        // Ajusta badge se o elemento estiver colado no topo da viewport
        this.selectBadge.style.top = rect.top < 28 ? '4px' : '-24px';
        this.selectBadge.classList.toggle('ajeito-select-badge--above', rect.top >= 54);

        const widthPx = Math.round(rect.width);
        const heightPx = Math.round(rect.height);

        let gridBadge = '';
        if (this.isGridParent && this.gridColCount > 1) {
          const spanText = this.activeColSpan >= this.gridColCount ? 'full' : `${this.activeColSpan}`;
          gridBadge = `<span class="ajeito-dim-badge" title="CSS Grid: ${this.gridColCount} colunas">${AjeitoIcons.grid(10)} col-${spanText}/${this.gridColCount}</span>`;
        }

        let guardBadge = '';
        if (this.activeResponsiveWarning) {
          guardBadge = `<span class="ajeito-dim-badge" data-tone="warning" title="Guarda responsiva: largura acima de 340px adaptada">${this.activeResponsiveWarning}</span>`;
        } else if (primary.atomicRole !== 'atom' && (this.isResizing || rec?.geometryDiff?.height?.responsiveGuard)) {
          guardBadge = `<span class="ajeito-dim-badge" title="Guarda de altura: usa min-height">min-h</span>`;
        }

        let anchorBadge = '';
        if (this.isResizing && (this.activeAnchorCompX !== 0 || this.activeAnchorCompY !== 0)) {
          const axes =
            this.activeAnchorCompX !== 0 && this.activeAnchorCompY !== 0
              ? 'ON'
              : this.activeAnchorCompX !== 0
                ? 'O'
                : 'N';
          anchorBadge = `<span class="ajeito-dim-badge" data-tone="muted" title="Âncora compensada (O = oeste, N = norte)">${AjeitoIcons.anchor(10)} ${axes}</span>`;
        }

        let nudgeBadge = '';
        const nudge = rec?.geometryDiff?.nudgeOffset;
        if (nudge) {
          if (nudge.layoutTranslation === 'auto-margin') {
            nudgeBadge = `<span class="ajeito-dim-badge" data-tone="component" title="Nudge vira margem automática: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          } else if (nudge.layoutTranslation === 'gap') {
            nudgeBadge = `<span class="ajeito-dim-badge" data-tone="accent" title="Nudge vira gap no container pai: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          } else if (nudge.suggestedCss) {
            nudgeBadge = `<span class="ajeito-dim-badge" title="Nudge de margem: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          }
        }

        const lockIcon = this.isAspectRatioLocked ? AjeitoIcons.lock(10) : AjeitoIcons.unlock(10);
        const lockTitle = this.isAspectRatioLocked ? 'Destravar proporção' : 'Travar proporção (Shift)';
        const lockBtnClass = `ajeito-ratio-lock-btn ${
          this.isAspectRatioLocked ? 'ajeito-ratio-lock-btn--active' : ''
        }`;
        const lockButtonHtml = `<button type="button" class="${lockBtnClass}" id="ajeito-btn-ratio-lock" aria-label="${lockTitle}" aria-pressed="${this.isAspectRatioLocked}" title="${lockTitle}">${lockIcon}</button>`;

        this.dimPill.innerHTML = `<span class="ajeito-dim-value"><span>${widthPx} × ${heightPx}</span>${lockButtonHtml}</span>${gridBadge}${guardBadge}${anchorBadge}${nudgeBadge}`;

        this.dimPill.querySelector('#ajeito-btn-ratio-lock')?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          this.toggleAspectRatioLock();
        });
      } else {
        this.selectBox.style.display = 'none';
      }

      // 3. Renderiza Caixas Secundárias e Badge de Multi-seleção
      const isMulti = this.currentSelectedList.length > 1;
      if (isMulti) {
        const validSecondary = this.currentSelectedList.filter(
          (el) => el !== this.currentSelected && document.body.contains(el)
        );

        // Garante que existam caixas secundárias suficientes
        while (this.secondarySelectBoxes.length < validSecondary.length) {
          const box = document.createElement('div');
          box.className = 'ajeito-select-box ajeito-select-box--secondary';
          const badge = document.createElement('div');
          badge.className = 'ajeito-select-badge';
          box.appendChild(badge);
          this.overlayLayer.appendChild(box);
          this.secondarySelectBoxes.push(box);
        }

        // Posiciona as caixas secundárias
        validSecondary.forEach((secEl, idx) => {
          const secBox = this.secondarySelectBoxes[idx];
          const secRect = secEl.getBoundingClientRect();
          secBox.style.display = 'block';
          secBox.style.top = `${secRect.top}px`;
          secBox.style.left = `${secRect.left}px`;
          secBox.style.width = `${secRect.width}px`;
          secBox.style.height = `${secRect.height}px`;

          const badge = secBox.querySelector('.ajeito-select-badge');
          if (badge) {
            badge.textContent = `<${secEl.tagName.toLowerCase()}>`;
          }
        });

        // Esconde caixas secundárias excedentes
        for (let i = validSecondary.length; i < this.secondarySelectBoxes.length; i++) {
          this.secondarySelectBoxes[i].style.display = 'none';
        }

        // Atualiza Badge Geral de Multi-seleção
        const allValid = this.currentSelectedList.filter((el) => document.body.contains(el));
        if (allValid.length > 1) {
          let minTop = Infinity;
          let minLeft = Infinity;
          for (const el of allValid) {
            const r = el.getBoundingClientRect();
            if (r.top < minTop) minTop = r.top;
            if (r.left < minLeft) minLeft = r.left;
          }

          this.multiBadge.style.display = 'inline-flex';
          this.multiBadge.style.top = `${Math.max(8, minTop - 28)}px`;
          this.multiBadge.style.left = `${Math.max(8, minLeft)}px`;
          this.multiBadge.innerHTML = `${AjeitoIcons.layers(12)} Multi-seleção: ${allValid.length} elementos`;
        } else {
          this.multiBadge.style.display = 'none';
        }
      } else {
        for (const box of this.secondarySelectBoxes) {
          box.style.display = 'none';
        }
        this.multiBadge.style.display = 'none';
      }
    }

    startResizeDrag(e, dir) {
      if (!this.currentSelected || this.isResizing) return;
      e.preventDefault();
      e.stopPropagation();

      this.startX = e.clientX;
      this.startY = e.clientY;
      this.prepareResize(this.currentSelected, dir);
      listenForDrag(e.pointerId, (moveEvt) => this.handleResizeMove(moveEvt), () => this.finishResize());
    }

    resizeDimension(el, dimension, value) {
      if (this.isResizing || !Number.isFinite(value) || value < 0 || el.isConnected === false) return;
      this.startX = 0;
      this.startY = 0;
      this.prepareResize(el, dimension === 'width' ? 'e' : 's');
      this.handleResizeMove({
        clientX: dimension === 'width' ? value - this.startWidth : 0,
        clientY: dimension === 'height' ? value - this.startHeight : 0,
        altKey: false,
        shiftKey: false,
      }, true);
      this.finishResize();
    }

    finishResize() {
      const resized = this.resizeTarget;
      this.isResizing = false;
      this.resizeDir = null;
      this.resizeTarget = null;
      if (resized) this.onAfterResize?.(resized);
    }

    prepareResize(el, dir) {
      this.isResizing = true;
      this.resizeDir = dir;
      this.resizeTarget = el;
      const rect = el.getBoundingClientRect();
      this.startWidth = rect.width;
      this.startHeight = rect.height;
      this.initialAspectRatio =
        rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;

      // 1. Inspeciona CSS Computed para compensação de âncora nos eixos O/N
      const computed = window.getComputedStyle(el);
      // getBoundingClientRect() é a caixa de borda; com content-box o `width`/`height` CSS é só o
      // conteúdo. Todo o cálculo do arraste segue em tamanho visual e o extra é descontado ao gravar.
      const px = (v) => parseFloat(v || '0') || 0;
      if (computed.boxSizing === 'content-box') {
        this.contentBoxExtraW =
          px(computed.paddingLeft) + px(computed.paddingRight) + px(computed.borderLeftWidth) + px(computed.borderRightWidth);
        this.contentBoxExtraH =
          px(computed.paddingTop) + px(computed.paddingBottom) + px(computed.borderTopWidth) + px(computed.borderBottomWidth);
      } else {
        this.contentBoxExtraW = 0;
        this.contentBoxExtraH = 0;
      }
      this.lastRecordedRatioLock = false;
      this.startMarginLeft =parseFloat(computed.marginLeft || '0') || 0;
      this.startMarginTop = parseFloat(computed.marginTop || '0') || 0;
      this.startLeft = parseFloat(computed.left || '0') || 0;
      this.startTop = parseFloat(computed.top || '0') || 0;
      this.isPositionedAbsolute =
        computed.position === 'absolute' || computed.position === 'fixed';
      this.hasExplicitLeft = computed.left !== 'auto';
      this.hasExplicitTop = computed.top !== 'auto';
      this.activeAnchorCompX = 0;
      this.activeAnchorCompY = 0;
      this.activeResponsiveWarning = null;

      // 2. Inspeciona se o container pai é CSS Grid para suporte a col-span / row-span
      const parent = el.parentElement;
      const parentComputed = parent ? window.getComputedStyle(parent) : null;
      this.isGridParent = parentComputed ? parentComputed.display.includes('grid') : false;

      if (this.isGridParent && parentComputed && parent) {
        const templateCols = parentComputed.gridTemplateColumns;
        const colTracks = templateCols ? templateCols.split(/\s+/).filter(Boolean) : [];
        this.gridColCount = Math.max(1, colTracks.length);
        this.gridColGap =
          parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;

        const parentWidth = parent.getBoundingClientRect().width;
        const parsedColTrack = colTracks[0] ? parseFloat(colTracks[0]) : 0;
        this.gridColTrackWidth =
          parsedColTrack > 0
            ? parsedColTrack
            : (parentWidth - this.gridColGap * (this.gridColCount - 1)) / this.gridColCount;

        const templateRows = parentComputed.gridTemplateRows;
        const rowTracks = templateRows ? templateRows.split(/\s+/).filter(Boolean) : [];
        this.gridRowCount = Math.max(1, rowTracks.length);
        this.gridRowGap =
          parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
        const parsedRowTrack = rowTracks[0] ? parseFloat(rowTracks[0]) : 0;
        this.gridRowTrackHeight = parsedRowTrack > 0 ? parsedRowTrack : 40;
      } else {
        this.gridColCount = 1;
        this.gridRowCount = 1;
      }

    }

    handleResizeMove(e, fromField = false) {
      const el = this.resizeTarget;
      // O alvo é o elemento capturado no início do arraste, nunca a seleção atual: trocar a seleção no
      // meio do gesto não pode redimensionar o outro elemento. Elemento removido do DOM encerra a escrita.
      if (!this.isResizing || !el || !this.resizeDir || el.isConnected === false) return;
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      // Modos de fidelidade e proporção
      const isShiftHeld = e.shiftKey;
      const isAltHeld = e.altKey;
      const isExactFidelity = this.store.getDesignFidelity() === 'exact-pixel';
      const isExactMode = isAltHeld || isExactFidelity;

      // Trava de proporção: ativada pelo botão toggle do HUD/dimPill OU pela tecla Shift
      const isProportional = !fromField && (this.isAspectRatioLocked || isShiftHeld);

      const snapValue = (raw) => {
        const clamped = Math.max(16, Math.round(raw));
        if (isExactMode) return clamped;
        return Math.max(16, Math.round(clamped / 4) * 4);
      };

      const affectsWidth = ['e', 'ne', 'se', 'w', 'nw', 'sw'].includes(this.resizeDir);
      const affectsHeight = ['s', 'se', 'sw', 'n', 'ne', 'nw'].includes(this.resizeDir);
      const isCorner = ['nw', 'ne', 'se', 'sw'].includes(this.resizeDir);

      const signX = this.resizeDir.includes('w') ? -1 : 1;
      const signY = this.resizeDir.includes('n') ? -1 : 1;

      let targetW = this.startWidth;
      let targetH = this.startHeight;

      // 1. CÁLCULO BASE DAS DIMENSÕES (COM TRAVA DE PROPORÇÃO)
      // Grava a trava só quando ela muda durante o arraste (Shift segurado/solto) e reflete o estado
      // do último movimento: Shift temporário não deixa "proporção travada" persistente no store.
      if (isProportional !== this.lastRecordedRatioLock) {
        this.store.recordAspectRatioLocked(el, isProportional);
        this.lastRecordedRatioLock = isProportional;
      }
      if (isProportional) {
        if (isCorner) {
          const rawDeltaX = dx * signX;
          const rawDeltaY = dy * signY;
          if (Math.abs(rawDeltaX) >= Math.abs(rawDeltaY * this.initialAspectRatio)) {
            targetW = snapValue(this.startWidth + rawDeltaX);
            targetH = snapValue(targetW / this.initialAspectRatio);
          } else {
            targetH = snapValue(this.startHeight + rawDeltaY);
            targetW = snapValue(targetH * this.initialAspectRatio);
          }
        } else if (affectsWidth) {
          targetW = snapValue(this.startWidth + dx * signX);
          targetH = snapValue(targetW / this.initialAspectRatio);
        } else if (affectsHeight) {
          targetH = snapValue(this.startHeight + dy * signY);
          targetW = snapValue(targetH * this.initialAspectRatio);
        }
      } else {
        if (affectsWidth) {
          targetW = snapValue(this.startWidth + dx * signX);
        }
        if (affectsHeight) {
          targetH = snapValue(this.startHeight + dy * signY);
        }
      }

      // 2. GUARDS RESPONSIVOS (Anti-Overflow, Viewport Clamping & Papel Atômico)
      const maxSafeViewportW = Math.max(200, window.innerWidth - 16);
      if (targetW > maxSafeViewportW) {
        targetW = maxSafeViewportW;
        // Com proporção travada a altura é re-derivada da largura já limitada (senão a proporção quebra)
        if (isProportional) targetH = snapValue(targetW / this.initialAspectRatio);
      }
      targetH = Math.max(16, targetH);

      const stack = extractComponentStack(el, 1);
      const primaryRole = stack[0]?.atomicRole || 'atom';

      this.activeResponsiveWarning = null;
      if (targetW > 340 && primaryRole !== 'atom') {
        this.activeResponsiveWarning = 'max-w guard';
      }

      // Valores CSS a gravar: com content-box, tamanho visual (borda) menos padding+borda
      const cssWidth = Math.max(0, targetW - this.contentBoxExtraW);
      const cssHeight = Math.max(0, targetH - this.contentBoxExtraH);

      // Dimensões resolvidas pela malha do Grid (col-span/row-span) não usam a largura/altura
      // arrastada; a compensação de âncora O/N não pode usar targetW/targetH nesses eixos.
      let widthHandledByGrid = false;
      let heightHandledByGrid = false;

      // 3. SUPORTE A CSS GRID (col-span-* e row-span-*)
      if (fromField && this.isGridParent && this.gridRowCount > 1 && !isExactMode && affectsHeight) {
        const effectiveTrack = Math.max(20, this.gridRowTrackHeight + this.gridRowGap);
        const span = Math.min(this.gridRowCount, Math.max(1, Math.round((targetH + this.gridRowGap / 2) / effectiveTrack)));
        this.store.recordGridSpan(el, 'row', span, this.gridRowCount, { exactValueRequested: false });
        el.style.height = '';
        heightHandledByGrid = true;
      } else if (this.isGridParent && this.gridColCount > 1 && !isExactMode && affectsWidth) {
        widthHandledByGrid = true;
        const effectiveTrack = Math.max(20, this.gridColTrackWidth + this.gridColGap);
        const spanCols = Math.min(
          this.gridColCount,
          Math.max(1, Math.round((targetW + this.gridColGap / 2) / effectiveTrack))
        );
        this.activeColSpan = spanCols;

        this.store.recordGridSpan(el, 'column', spanCols, this.gridColCount, {
          exactValueRequested: false,
        });

        // Limpa inline width fixo para não concorrer com as colunas do Grid
        el.style.width = '';

        // Se houver redimensionamento vertical associado em grid
        if (affectsHeight || isProportional) {
          if (this.gridRowCount > 1) {
            const effectiveRowTrack = Math.max(20, this.gridRowTrackHeight + this.gridRowGap);
            const spanRows = Math.min(
              this.gridRowCount,
              Math.max(1, Math.round((targetH + this.gridRowGap / 2) / effectiveRowTrack))
            );
            this.activeRowSpan = spanRows;
            this.store.recordGridSpan(el, 'row', spanRows, this.gridRowCount, {
              exactValueRequested: false,
            });
            el.style.height = '';
            heightHandledByGrid = true;
          } else {
            // Altura convencional com minHeight guard em moléculas/organismos
            const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
            this.store.recordStyleChange(el, heightProp, `${cssHeight}px`, {
              actionType: 'resized',
              exactValueRequested: isExactMode,
            });
          }
        }
      } else {
        // Redimensionamento convencional (Flexbox, Block, ou Grid com fidelidade exata)
        if (affectsWidth || isProportional) {
          this.store.recordStyleChange(el, 'width', `${cssWidth}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
          });
        }

        if (affectsHeight || isProportional) {
          // Regra de Ouro: Moléculas, Organismos e Páginas usam minHeight para prevenir corte de conteúdo
          const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
          this.store.recordStyleChange(el, heightProp, `${cssHeight}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
          });
        }
      }

      // 4. COMPENSAÇÃO DE ÂNCORA NOS EIXOS O/N (Oeste / Norte)
      // Garante que ao puxar alças Oeste (w, nw, sw) ou Norte (n, nw, ne),
      // o lado oposto permaneça matematicamente fixo na tela.
      const compensatedAxes = [];
      let deltaXCompensation = 0;
      let deltaYCompensation = 0;

      // Eixo Oeste (W): o lado Leste (East) deve permanecer ancorado.
      // Em Grid, a largura vira col-span (o item continua preso à trilha): compensar com margem
      // negativa gerava "margin-left: -164px", que só ESTICAVA o card por cima do vizinho.
      if (this.resizeDir.includes('w') && !widthHandledByGrid) {
        const deltaW = targetW - this.startWidth;
        deltaXCompensation = -deltaW;
        compensatedAxes.push('west');

        if (this.isPositionedAbsolute && this.hasExplicitLeft) {
          const nextLeft = Math.round(this.startLeft - deltaW);
          this.store.recordStyleChange(el, 'left', `${nextLeft}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
            anchorCompensated: true,
          });
        } else {
          const nextMarginLeft = Math.round(this.startMarginLeft - deltaW);
          this.store.recordStyleChange(el, 'marginLeft', `${nextMarginLeft}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
            anchorCompensated: true,
          });
        }
      }

      // Eixo Norte (N): o lado Sul (South) deve permanecer ancorado
      if (this.resizeDir.includes('n') && !heightHandledByGrid) {
        const deltaH = targetH - this.startHeight;
        deltaYCompensation = -deltaH;
        compensatedAxes.push('north');

        if (this.isPositionedAbsolute && this.hasExplicitTop) {
          const nextTop = Math.round(this.startTop - deltaH);
          this.store.recordStyleChange(el, 'top', `${nextTop}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
            anchorCompensated: true,
          });
        } else {
          const nextMarginTop = Math.round(this.startMarginTop - deltaH);
          this.store.recordStyleChange(el, 'marginTop', `${nextMarginTop}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
            anchorCompensated: true,
          });
        }
      }

      if (compensatedAxes.length > 0) {
        const method =
          this.isPositionedAbsolute && (this.hasExplicitLeft || this.hasExplicitTop)
            ? 'position'
            : 'margin';
        this.store.recordAnchorCompensation(
          el,
          deltaXCompensation,
          deltaYCompensation,
          compensatedAxes,
          method
        );
        this.activeAnchorCompX = deltaXCompensation;
        this.activeAnchorCompY = deltaYCompensation;
      }

      this.scheduleSync();
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-base.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS (TOKENS, BASE e PRIMITIVOS)
   * Tokens do design system "Inspector UI3", base/superfícies do navegador e primitivos reutilizados (botões, inputs, etc.).
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const BASE_STYLES = `
        /* =========================================================================
           TOKENS — Inspector UI3 (neutros opacos, um acento azul)
           ========================================================================= */
        :host {
          color-scheme: dark;

          /* Superfícies */
          --ajeito-bg-surface: #1e1e1e;
          --ajeito-bg-elevated: #2b2b2b;
          --ajeito-bg-control: #2a2a2a;
          --ajeito-bg-hover: rgba(255, 255, 255, 0.06);
          --ajeito-bg-pressed: rgba(255, 255, 255, 0.10);
          --ajeito-bg-active: #3a3a3a;

          /* Bordas */
          --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
          --ajeito-border-default: rgba(255, 255, 255, 0.12);
          --ajeito-border-focus: #3b82f6;

          /* Texto */
          --ajeito-text-primary: #f2f2f2;
          --ajeito-text-secondary: #b3b3b3;
          --ajeito-text-tertiary: #8c8c8c;
          --ajeito-text-disabled: #5c5c5c;
          --ajeito-text-on-accent: #ffffff;

          /* Acento */
          --ajeito-accent: #3b82f6;
          --ajeito-accent-hover: #2f6fe0;
          --ajeito-accent-soft: rgba(59, 130, 246, 0.16);
          --ajeito-accent-primary: var(--ajeito-accent);
          --ajeito-accent-glow: #60a5fa;
          --ajeito-selection: rgba(59, 130, 246, 0.4);

          /* Componente / escopo global */
          --ajeito-component: #a78bfa;
          --ajeito-component-soft: rgba(167, 139, 250, 0.16);
          --ajeito-component-solid: #7c3aed;

          /* Semânticos */
          --ajeito-success: #22c55e;
          --ajeito-success-soft: rgba(34, 197, 94, 0.14);
          --ajeito-warning: #f59e0b;
          --ajeito-warning-soft: rgba(245, 158, 11, 0.14);
          --ajeito-warning-solid: #b45309;
          --ajeito-danger: #ef4444;
          --ajeito-danger-soft: rgba(239, 68, 68, 0.14);
          --ajeito-danger-text: #f87171;

          /* Guias de medição do canvas (réguas, espaçamento) */
          --ajeito-measure: #f43f5e;
          --ajeito-measure-soft: rgba(244, 63, 94, 0.06);
          --ajeito-spacing-guide: #ec4899;
          --ajeito-spacing-guide-soft: rgba(236, 72, 153, 0.2);
          --ajeito-handle-fill: #ffffff;

          /* Papéis do Design Atômico (fg também usado em .ajeito-role-dot--*) */
          --ajeito-atom-bg: rgba(96, 165, 250, 0.16);
          --ajeito-atom-fg: #60a5fa;
          --ajeito-molecule-bg: rgba(167, 139, 250, 0.16);
          --ajeito-molecule-fg: #a78bfa;
          --ajeito-organism-bg: rgba(244, 114, 182, 0.16);
          --ajeito-organism-fg: #f472b6;
          --ajeito-page-bg: rgba(52, 211, 153, 0.16);
          --ajeito-page-fg: #34d399;

          /* Tipografia */
          --ajeito-font-sans: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
          --ajeito-font-mono: 'JetBrains Mono', 'SF Mono', Consolas, ui-monospace, monospace;
          --ajeito-text-xs: 10px;
          --ajeito-text-sm: 11px;
          --ajeito-text-md: 12px;
          --ajeito-weight-regular: 400;
          --ajeito-weight-medium: 500;
          --ajeito-weight-strong: 600;

          /* Espaço (base 4) */
          --ajeito-space-1: 4px;
          --ajeito-space-2: 8px;
          --ajeito-space-3: 12px;
          --ajeito-space-4: 16px;

          /* Raios */
          --ajeito-radius-xs: 4px;
          --ajeito-radius-sm: 6px;
          --ajeito-radius-md: 8px;
          --ajeito-radius-lg: 12px;
          --ajeito-radius-pill: 9999px;

          /* Sombras */
          --ajeito-shadow-elevation: 0 8px 24px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.08);
          --ajeito-shadow-menu: 0 4px 12px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.08);
          --ajeito-shadow-segment: 0 1px 2px rgba(0, 0, 0, 0.3);

          /* Movimento */
          --ajeito-ease: cubic-bezier(0.16, 1, 0.3, 1);
          --ajeito-duration-fast: 120ms;
          --ajeito-duration: 180ms;

          /* Tamanhos de controle */
          --ajeito-control-h: 24px;
          --ajeito-toolbar-btn: 32px;

          /* Scrollbar */
          --ajeito-scrollbar-thumb: rgba(255, 255, 255, 0.16);
          --ajeito-scrollbar-thumb-hover: rgba(255, 255, 255, 0.3);

          /* Camadas */
          --ajeito-z-hud: 10;
          --ajeito-z-toolbar: 20;
          --ajeito-z-drawer: 22;
          --ajeito-z-overlay: 25;
          --ajeito-z-lock: 28; /* overlay de "aplicando": acima de todo o canvas; só os toasts passam por cima */
          --ajeito-z-toast: 30;

          font-family: var(--ajeito-font-sans);
          font-size: var(--ajeito-text-sm);
          color: var(--ajeito-text-primary);
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        /* =========================================================================
           BASE & SUPERFÍCIES DO NAVEGADOR
           ========================================================================= */
        :host, * {
          box-sizing: border-box;
          font-family: var(--ajeito-font-sans);
          -webkit-font-smoothing: antialiased;
          user-select: none;
        }

        button,
        input,
        select,
        textarea {
          font: inherit;
          color: inherit;
          letter-spacing: inherit;
        }

        input,
        textarea,
        [contenteditable] {
          caret-color: var(--ajeito-accent);
        }

        ::selection {
          background: var(--ajeito-selection);
          color: var(--ajeito-text-primary);
        }

        * {
          scrollbar-width: thin;
          scrollbar-color: var(--ajeito-scrollbar-thumb) transparent;
        }
        *::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        *::-webkit-scrollbar-track,
        *::-webkit-scrollbar-corner {
          background: transparent;
        }
        *::-webkit-scrollbar-thumb {
          background: var(--ajeito-scrollbar-thumb);
          border-radius: var(--ajeito-radius-pill);
        }
        *::-webkit-scrollbar-thumb:hover {
          background: var(--ajeito-scrollbar-thumb-hover);
        }

        /* Foco por teclado uniforme em todos os controles */
        button:focus-visible,
        input:focus-visible,
        select:focus-visible,
        textarea:focus-visible,
        a:focus-visible,
        [role="button"]:focus-visible,
        [tabindex]:focus-visible {
          outline: 2px solid var(--ajeito-border-focus);
          outline-offset: 1px;
        }
        :focus:not(:focus-visible) {
          outline: none;
        }
        /* Inputs dentro de um field: o próprio field mostra o foco (border-focus) */
        .ajeito-field input:focus-visible,
        .ajeito-scrubber-field input:focus-visible,
        .ajeito-field-input:focus-visible,
        .ajeito-num-input:focus-visible,
        .ajeito-notes-input:focus-visible,
        .ajeito-layers-search-input:focus-visible {
          outline: none;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }

        .ajeito-overlay-layer,
        .ajeito-ui-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
        }

        /* =========================================================================
           PRIMITIVOS — vocabulário único reutilizado em toda a UI
           ========================================================================= */

        /* Icon button: 24×24 (painel) / 32×32 (--lg, toolbar). Sempre com aria-label + title. */
        .ajeito-icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: var(--ajeito-control-h);
          height: var(--ajeito-control-h);
          padding: 0;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-sm);
          color: var(--ajeito-text-secondary);
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-icon-btn:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }
        .ajeito-icon-btn:active {
          background: var(--ajeito-bg-pressed);
        }
        .ajeito-icon-btn--lg {
          width: var(--ajeito-toolbar-btn);
          height: var(--ajeito-toolbar-btn);
        }
        .ajeito-icon-btn--active,
        .ajeito-icon-btn[aria-pressed="true"] {
          background: var(--ajeito-bg-active);
          color: var(--ajeito-text-primary);
        }
        .ajeito-icon-btn:disabled,
        .ajeito-icon-btn[disabled],
        .ajeito-icon-btn[aria-disabled="true"] {
          background: transparent;
          color: var(--ajeito-text-disabled);
          cursor: default;
          pointer-events: none;
        }

        /* Botão de texto: 24px (painel) / 32px (--lg, toolbar) */
        .ajeito-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: var(--ajeito-space-1);
          height: var(--ajeito-control-h);
          padding: 0 var(--ajeito-space-2);
          background: transparent;
          color: var(--ajeito-text-primary);
          border: 1px solid var(--ajeito-border-default);
          border-radius: var(--ajeito-radius-sm);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), border-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-btn:hover {
          background: var(--ajeito-bg-hover);
        }
        .ajeito-btn:active {
          background: var(--ajeito-bg-pressed);
        }
        .ajeito-btn--lg {
          height: var(--ajeito-toolbar-btn);
          padding: 0 var(--ajeito-space-3);
        }
        .ajeito-btn--primary {
          background: var(--ajeito-accent);
          color: var(--ajeito-text-on-accent);
          border-color: transparent;
        }
        .ajeito-btn--primary:hover,
        .ajeito-btn--primary:active {
          background: var(--ajeito-accent-hover);
        }
        .ajeito-btn--ghost {
          background: transparent;
          border-color: transparent;
          color: var(--ajeito-text-secondary);
        }
        .ajeito-btn--ghost:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }
        .ajeito-btn--active {
          background: var(--ajeito-bg-active) !important;
          color: var(--ajeito-text-primary) !important;
          border-color: transparent !important;
        }
        .ajeito-btn:disabled,
        .ajeito-btn[disabled] {
          opacity: 0.4;
          cursor: not-allowed;
          pointer-events: none;
        }

        /* Segmented control: trilho bg-control, item ativo neutro (único estilo de "ativo") */
        .ajeito-segmented {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2px;
          width: 100%;
          padding: 2px;
          background: var(--ajeito-bg-control);
          border: none;
          border-radius: var(--ajeito-radius-sm);
        }
        .ajeito-seg-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: var(--ajeito-space-1);
          min-width: 0;
          height: 20px;
          padding: 0 6px;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          text-align: center;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-seg-btn:hover {
          color: var(--ajeito-text-primary);
        }

        /* Field numérico estilo Figma: [prefixo/scrubber][input mono][sufixo][menu] */
        .ajeito-field,
        .ajeito-scrubber-field {
          display: inline-flex;
          align-items: center;
          min-width: 0;
          height: var(--ajeito-control-h);
          padding: 0 2px 0 0;
          background: var(--ajeito-bg-control);
          border: 1px solid transparent;
          border-radius: var(--ajeito-radius-xs);
          transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-field:hover,
        .ajeito-scrubber-field:hover {
          border-color: var(--ajeito-border-default);
        }
        .ajeito-field:focus-within,
        .ajeito-field.is-dragging,
        .ajeito-scrubber-field:focus-within,
        .ajeito-scrubber-field.is-dragging,
        .ajeito-scrubber-field--dragging {
          border-color: var(--ajeito-border-focus);
        }
        .ajeito-field--full {
          width: 100%;
        }
        .ajeito-field-prefix {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          min-width: 22px;
          height: 100%;
          padding: 0 2px;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          cursor: ew-resize;
          user-select: none;
          transition: color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-field-prefix:hover,
        .ajeito-field.is-dragging .ajeito-field-prefix {
          color: var(--ajeito-text-primary);
        }
        .ajeito-field-input {
          flex: 1;
          width: 100%;
          min-width: 0;
          height: 100%;
          padding: 0 2px;
          background: transparent;
          border: none;
          outline: none;
          color: var(--ajeito-text-primary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-variant-numeric: tabular-nums;
          user-select: text;
        }
        .ajeito-field-suffix {
          flex-shrink: 0;
          padding: 0 4px 0 2px;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-field-menu-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 16px;
          height: 18px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: 3px;
          color: var(--ajeito-text-tertiary);
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-field-menu-btn:hover,
        .ajeito-field-menu-btn[aria-expanded="true"] {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }

        /* Menu / popover de presets (posicionado com position: fixed no ui-layer) */
        .ajeito-menu {
          position: fixed;
          z-index: var(--ajeito-z-overlay);
          display: flex;
          flex-direction: column;
          min-width: 120px;
          max-height: 280px;
          overflow-y: auto;
          padding: var(--ajeito-space-1);
          background: var(--ajeito-bg-elevated);
          border-radius: var(--ajeito-radius-md);
          box-shadow: var(--ajeito-shadow-menu);
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          pointer-events: auto;
        }
        .ajeito-menu[hidden] {
          display: none;
        }
        .ajeito-menu-item {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-2);
          width: 100%;
          height: var(--ajeito-control-h);
          padding: 0 var(--ajeito-space-2);
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
          text-align: left;
          white-space: nowrap;
          cursor: pointer;
        }
        .ajeito-menu-item:hover,
        .ajeito-menu-item--focused {
          background: var(--ajeito-bg-hover);
        }
        .ajeito-menu-item:focus-visible {
          outline-offset: -2px;
        }
        .ajeito-menu-item-check {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 12px;
          color: var(--ajeito-text-primary);
          visibility: hidden;
        }
        .ajeito-menu-item--current .ajeito-menu-item-check {
          visibility: visible;
        }
        .ajeito-menu-item--current {
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-menu-item-hint {
          margin-left: auto;
          padding-left: var(--ajeito-space-3);
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-variant-numeric: tabular-nums;
        }
        .ajeito-menu-label {
          padding: var(--ajeito-space-1) var(--ajeito-space-2);
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-menu-separator {
          height: 1px;
          margin: var(--ajeito-space-1) calc(-1 * var(--ajeito-space-1));
          background: var(--ajeito-border-subtle);
        }

        /* Badge: 16px, 10px/500, fundo soft da cor semântica */
        .ajeito-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
          white-space: nowrap;
        }
        .ajeito-badge--neutral { background: var(--ajeito-bg-pressed); color: var(--ajeito-text-secondary); }
        .ajeito-badge--accent { background: var(--ajeito-accent-soft); color: var(--ajeito-accent-glow); }
        .ajeito-badge--component { background: var(--ajeito-component-soft); color: var(--ajeito-component); }
        .ajeito-badge--success { background: var(--ajeito-success-soft); color: var(--ajeito-success); }
        .ajeito-badge--warning { background: var(--ajeito-warning-soft); color: var(--ajeito-warning); }
        .ajeito-badge--danger { background: var(--ajeito-danger-soft); color: var(--ajeito-danger-text); }
        .ajeito-badge--mono {
          font-family: var(--ajeito-font-mono);
          font-variant-numeric: tabular-nums;
        }

        /* Divisor vertical 1px × 16px */
        .ajeito-divider {
          flex-shrink: 0;
          align-self: center;
          width: 1px;
          height: 16px;
          margin: 0 var(--ajeito-space-1);
          background: var(--ajeito-border-subtle);
        }

        /* Tecla de atalho */
        .ajeito-kbd,
        .ajeito-mini-kbd {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          background: var(--ajeito-bg-pressed);
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }

  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-overlays-hud.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS (OVERLAYS DO CANVAS, HUD FLUTUANTE e SEÇÕES DO PAINEL)
   * Overlays do canvas (hover, seleção, alças), HUD flutuante (Inspector) e seções do painel.
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const OVERLAYS_HUD_STYLES = `
        /* =========================================================================
           OVERLAYS DO CANVAS (hover, seleção, alças)
           ========================================================================= */

        /* Caixa de Hover: 1px sólido acento, sem preenchimento */
        .ajeito-hover-box {
          position: fixed;
          pointer-events: none;
          border: 1px solid var(--ajeito-accent);
          background: transparent;
          border-radius: 0;
          display: none;
        }

        .ajeito-hover-badge {
          position: absolute;
          top: -20px;
          left: -1px;
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          height: 18px;
          padding: 0 6px;
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          border-radius: var(--ajeito-radius-xs);
          box-shadow: var(--ajeito-shadow-menu);
          white-space: nowrap;
        }

        /* Caixa de Seleção Ativa (estilo Figma): 1.5px; azul = esta tela, violeta = componente/DS */
        .ajeito-select-box {
          --ajeito-select-color: var(--ajeito-accent);
          --ajeito-select-badge-bg: var(--ajeito-accent-hover);
          position: fixed;
          pointer-events: none;
          border: 1.5px solid var(--ajeito-select-color);
          background: transparent;
          display: none;
          transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-select-box--component {
          --ajeito-select-color: var(--ajeito-component);
          --ajeito-select-badge-bg: var(--ajeito-component-solid);
          border-color: var(--ajeito-component) !important;
          background: transparent !important;
        }
        .ajeito-select-box--instance {
          border-color: var(--ajeito-accent) !important;
          background: transparent !important;
        }

        /* Badge de seleção: uma linha 20px, fundo da cor do escopo, texto branco */
        .ajeito-select-badge {
          position: absolute;
          top: -24px;
          left: -1.5px;
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          max-width: 320px;
          height: 20px;
          padding: 0 2px 0 6px;
          background: var(--ajeito-select-badge-bg);
          color: var(--ajeito-text-on-accent);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
          border-radius: var(--ajeito-radius-xs);
          white-space: nowrap;
          pointer-events: auto;
        }
        .ajeito-select-badge-name {
          min-width: 0;
          padding-right: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .ajeito-select-badge .ajeito-behavior-pill {
          height: auto;
          padding: 0;
          background: transparent;
          color: inherit;
          opacity: 0.9;
        }
        .ajeito-select-badge .ajeito-rsc-pill {
          height: 14px;
          padding: 0 4px;
          background: rgba(255, 255, 255, 0.2);
          color: var(--ajeito-text-on-accent);
        }
        .ajeito-select-badge-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 16px;
          height: 16px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: 3px;
          color: inherit;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-select-badge-btn:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        .ajeito-move-grip { display: none; touch-action: none; user-select: none; }

        .ajeito-role-pill {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }
        .ajeito-role-pill--atom { background: var(--ajeito-atom-bg); color: var(--ajeito-atom-fg); }
        .ajeito-role-pill--molecule { background: var(--ajeito-molecule-bg); color: var(--ajeito-molecule-fg); }
        .ajeito-role-pill--organism { background: var(--ajeito-organism-bg); color: var(--ajeito-organism-fg); }
        .ajeito-role-pill--page { background: var(--ajeito-page-bg); color: var(--ajeito-page-fg); }

        .ajeito-behavior-pill {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-warning-soft);
          color: var(--ajeito-warning);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }

        .ajeito-rsc-pill {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }
        .ajeito-rsc-pill--server {
          background: var(--ajeito-accent-soft);
          color: var(--ajeito-accent-glow);
        }
        .ajeito-rsc-pill--client {
          background: var(--ajeito-component-soft);
          color: var(--ajeito-component);
        }

        /* 8 Alças de Redimensionamento (Handles): 7×7 brancas, borda 1px da cor do escopo */
        .ajeito-handle {
          position: absolute;
          --ajeito-hit-x: 50%;
          --ajeito-hit-y: 50%;
          width: min(var(--ajeito-handle-size, 20px), var(--ajeito-handle-hit-x, 20px));
          height: min(var(--ajeito-handle-size, 20px), var(--ajeito-handle-hit-y, 20px));
          transform: translate(calc(-1 * var(--ajeito-hit-x)), calc(-1 * var(--ajeito-hit-y)));
          pointer-events: auto;
          touch-action: none;
        }
        .ajeito-handle::after {
          content: '';
          position: absolute;
          top: var(--ajeito-hit-y);
          left: var(--ajeito-hit-x);
          width: min(7px, 100%);
          height: min(7px, 100%);
          background: var(--ajeito-handle-fill);
          border: 1px solid var(--ajeito-select-color, var(--ajeito-accent));
          border-radius: 1px;
          transform: translate(-50%, -50%);
          pointer-events: none;
        }
        .ajeito-handle:hover::after { transform: translate(-50%, -50%) scale(1.2); }
        .ajeito-handle--nw, .ajeito-handle--n, .ajeito-handle--ne { --ajeito-hit-y: 72%; }
        .ajeito-handle--sw, .ajeito-handle--s, .ajeito-handle--se { --ajeito-hit-y: 28%; }
        .ajeito-handle--nw, .ajeito-handle--w, .ajeito-handle--sw { --ajeito-hit-x: 72%; }
        .ajeito-handle--ne, .ajeito-handle--e, .ajeito-handle--se { --ajeito-hit-x: 28%; }
        .ajeito-handle--nw { top: 0; left: 0; cursor: nwse-resize; }
        .ajeito-handle--n  { top: 0; left: 50%; cursor: ns-resize; }
        .ajeito-handle--ne { top: 0; left: 100%; cursor: nesw-resize; }
        .ajeito-handle--e  { top: 50%; left: 100%; cursor: ew-resize; }
        .ajeito-handle--se { top: 100%; left: 100%; cursor: nwse-resize; }
        .ajeito-handle--s  { top: 100%; left: 50%; cursor: ns-resize; }
        .ajeito-handle--sw { top: 100%; left: 0; cursor: nesw-resize; }
        .ajeito-handle--w  { top: 50%; left: 0; cursor: ew-resize; }

        @media (any-pointer: coarse) {
          .ajeito-select-badge { height: 44px; z-index: 1; }
          .ajeito-select-badge--above { transform: translateY(-28px); }
          .ajeito-select-badge-btn { width: 44px; height: 44px; }
          .ajeito-move-grip:not([hidden]) {
            display: inline-flex;
            width: auto;
            min-width: 44px;
            gap: 4px;
            padding-inline: 6px;
            cursor: grab;
          }
          .ajeito-handle { --ajeito-handle-size: 44px; }
          .ajeito-handle--nw, .ajeito-handle--n, .ajeito-handle--ne { --ajeito-hit-y: 86%; }
          .ajeito-handle--sw, .ajeito-handle--s, .ajeito-handle--se { --ajeito-hit-y: 14%; }
          .ajeito-handle--nw, .ajeito-handle--w, .ajeito-handle--sw { --ajeito-hit-x: 86%; }
          .ajeito-handle--ne, .ajeito-handle--e, .ajeito-handle--se { --ajeito-hit-x: 14%; }
          #ajeito-hud-drag, #ajeito-hud-edit-text { min-height: 44px; }
          #ajeito-hud-close { min-width: 44px; min-height: 44px; }
        }

        /* Pílula de Dimensão: valor mono "W × H" na cor do escopo + badges extras neutros */
        .ajeito-dim-pill {
          --ajeito-dim-bg: var(--ajeito-accent-hover);
          position: absolute;
          bottom: -26px;
          left: 50%;
          transform: translateX(-50%);
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          white-space: nowrap;
          pointer-events: auto;
          user-select: none;
        }
        .ajeito-dim-pill--component {
          --ajeito-dim-bg: var(--ajeito-component-solid);
        }
        .ajeito-dim-pill--warning {
          --ajeito-dim-bg: var(--ajeito-warning-solid);
        }
        .ajeito-dim-pill--grid {
          --ajeito-dim-bg: var(--ajeito-accent);
        }
        .ajeito-dim-value {
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          height: 20px;
          padding: 0 2px 0 6px;
          background: var(--ajeito-dim-bg);
          color: var(--ajeito-text-on-accent);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          border-radius: var(--ajeito-radius-xs);
        }
        .ajeito-ratio-lock-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 16px;
          height: 16px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: 3px;
          color: var(--ajeito-text-on-accent);
          opacity: 0.75;
          line-height: 1;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), opacity var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-ratio-lock-btn:hover {
          background: rgba(255, 255, 255, 0.2);
          opacity: 1;
        }
        .ajeito-ratio-lock-btn--active {
          background: rgba(255, 255, 255, 0.24);
          opacity: 1;
        }
        .ajeito-dim-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          height: 20px;
          padding: 0 6px;
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-text-secondary);
          border-radius: var(--ajeito-radius-xs);
          box-shadow: var(--ajeito-shadow-menu);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-variant-numeric: tabular-nums;
        }
        .ajeito-dim-badge[data-tone="muted"] { color: var(--ajeito-text-tertiary); }
        .ajeito-dim-badge[data-tone="warning"] { color: var(--ajeito-warning); }
        .ajeito-dim-badge[data-tone="component"] { color: var(--ajeito-component); }
        .ajeito-dim-badge[data-tone="accent"] { color: var(--ajeito-accent-glow); }

        /* =========================================================================
           HUD FLUTUANTE (Inspector)
           ========================================================================= */
        .ajeito-hud {
          position: fixed;
          width: 320px;
          max-width: 320px;
          box-sizing: border-box;
          background: var(--ajeito-bg-surface);
          color: var(--ajeito-text-primary);
          border: none;
          border-radius: var(--ajeito-radius-lg);
          box-shadow: var(--ajeito-shadow-elevation);
          padding: 0;
          pointer-events: auto;
          display: none;
          flex-direction: column !important;
          gap: 0;
          font-size: var(--ajeito-text-sm);
          z-index: var(--ajeito-z-hud);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          overflow-x: hidden;
          transition: box-shadow var(--ajeito-duration) var(--ajeito-ease);
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
        }
        /* Com a toolbar no rodapé (44px + 12px), o HUD posicionado a partir de top: 64px não pode
           descer sobre ela: 64 (topo) + 56 (toolbar) + 16 (respiro) = 136px reservados. */
        .ajeito-ui-layer .ajeito-hud {
          max-height: calc(100vh - 136px);
        }
        .ajeito-hud-context details { padding: 4px 0; }
        .ajeito-hud-context summary {
          cursor: pointer;
          min-height: 24px;
          color: #f8fafc;
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-hud-context details ul, .ajeito-scope-explanation { margin: 4px 0; }
        .ajeito-hud .ajeito-hud-multi-banner { white-space: normal; height: auto; }
        .ajeito-hud-tab--active, .ajeito-seg-btn--active { color: #f8fafc; }
        /* Elementos com [hidden] somem mesmo quando a classe define display (icon-btn, btn, field) */
        .ajeito-hud [hidden] {
          display: none !important;
        }
        .ajeito-hud-sticky-header {
          position: sticky;
          top: 0;
          z-index: 10;
          background: var(--ajeito-bg-surface);
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-2);
          width: 100%;
          flex-shrink: 0;
          padding: var(--ajeito-space-2) var(--ajeito-space-3) var(--ajeito-space-2);
          border-bottom: 1px solid var(--ajeito-border-subtle);
          border-radius: var(--ajeito-radius-lg) var(--ajeito-radius-lg) 0 0;
        }
        /* Um único scroll: o corpo encolhe dentro do max-height do HUD (min-height: 0) */
        .ajeito-hud-body {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          min-height: 0;
          gap: 0;
          width: 100%;
          max-height: calc(100vh - 84px);
          padding-bottom: var(--ajeito-space-1);
          overflow-y: auto;
          overflow-x: hidden;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
        }
        .ajeito-hud::-webkit-scrollbar,
        .ajeito-hud-body::-webkit-scrollbar {
          width: 4px;
        }
        .ajeito-hud::-webkit-scrollbar-track,
        .ajeito-hud-body::-webkit-scrollbar-track {
          background: transparent;
        }
        .ajeito-hud::-webkit-scrollbar-thumb,
        .ajeito-hud-body::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.16);
          border-radius: 9999px;
        }
        .ajeito-hud::-webkit-scrollbar-thumb:hover,
        .ajeito-hud-body::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
        /* Escopo global (Componente / Design system) marca o topo com hairline violeta */
        .ajeito-hud[data-scope="component-definition"],
        .ajeito-hud[data-scope="design-system-and-docs"] {
          box-shadow: inset 0 1px 0 var(--ajeito-component), var(--ajeito-shadow-elevation);
        }
        .ajeito-hud[data-scope="instance-only"] {
          box-shadow: var(--ajeito-shadow-elevation);
        }

        /* Linha de título: papel · nome · arquivo · fechar */
        .ajeito-hud-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          width: 100%;
          min-height: var(--ajeito-control-h);
          margin-right: -4px;
          cursor: grab;
          touch-action: none;
          flex-shrink: 0;
        }
        .ajeito-hud-header:active {
          cursor: grabbing;
        }

        .ajeito-hud-title {
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
        }
        .ajeito-hud-name {
          min-width: 0;
          flex: 0 1 auto;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--ajeito-text-primary);
          font-size: 13px;
          font-weight: var(--ajeito-weight-strong);
        }
        .ajeito-hud-file {
          min-width: 0;
          flex: 0 1 auto;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
        }
        .ajeito-hud-role--atom { background: var(--ajeito-atom-bg); color: var(--ajeito-atom-fg); }
        .ajeito-hud-role--molecule { background: var(--ajeito-molecule-bg); color: var(--ajeito-molecule-fg); }
        .ajeito-hud-role--organism { background: var(--ajeito-organism-bg); color: var(--ajeito-organism-fg); }
        .ajeito-hud-role--page { background: var(--ajeito-page-bg); color: var(--ajeito-page-fg); }

        .ajeito-hud-multi-banner {
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
        }

        /* Abas Design / Código, abas do Dev e alvos da paleta usam o trilho do segmented */
        .ajeito-hud-tabs,
        .ajeito-devmode-tabs,
        .ajeito-palette-targets {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 2px;
          background: var(--ajeito-bg-control);
          border: none;
          border-radius: var(--ajeito-radius-sm);
        }
        .ajeito-hud-tabs {
          width: 100%;
          flex-shrink: 0;
        }
        .ajeito-hud-tab,
        .ajeito-devmode-tab-btn,
        .ajeito-palette-target-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: 1;
          gap: var(--ajeito-space-1);
          height: 20px;
          padding: 0 6px;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          white-space: nowrap;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-hud-tab:hover,
        .ajeito-devmode-tab-btn:hover,
        .ajeito-palette-target-btn:hover {
          color: var(--ajeito-text-primary);
        }

        /* Trilha única (uma linha, rolagem horizontal escondida) + saltos pai/filho */
        .ajeito-breadcrumbs-section {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          width: 100%;
          min-width: 0;
        }
        .ajeito-breadcrumbs-trail {
          display: flex;
          align-items: center;
          flex: 1;
          flex-wrap: nowrap;
          gap: 2px;
          min-width: 0;
          overflow-x: auto;
          overflow-y: hidden;
          white-space: nowrap;
          scrollbar-width: none;
        }
        .ajeito-breadcrumbs-trail::-webkit-scrollbar {
          display: none;
        }
        .ajeito-breadcrumbs-trail--react,
        .ajeito-breadcrumbs-trail--dom {
          padding: 0;
        }
        .ajeito-breadcrumbs-label {
          display: none;
        }
        .ajeito-crumb-pill {
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
          gap: var(--ajeito-space-1);
          height: 20px;
          padding: 0 4px;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
          white-space: nowrap;
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-crumb-pill:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }
        .ajeito-crumb-pill--current {
          color: var(--ajeito-text-primary);
          font-weight: var(--ajeito-weight-medium);
          cursor: default;
        }
        .ajeito-crumb-pill--react {
          color: var(--ajeito-text-secondary);
        }
        .ajeito-crumb-pill--react:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }
        .ajeito-crumb-pill--react.ajeito-crumb-pill--current {
          color: var(--ajeito-text-primary);
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-crumb-sep {
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-role-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .ajeito-role-dot--atom { background: var(--ajeito-atom-fg); }
        .ajeito-role-dot--molecule { background: var(--ajeito-molecule-fg); }
        .ajeito-role-dot--organism { background: var(--ajeito-organism-fg); }
        .ajeito-role-dot--page { background: var(--ajeito-page-fg); }

        .ajeito-breadcrumbs-actions {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          gap: 2px;
          margin-right: -4px;
        }
        /* Legado: botões de salto com texto (o HUD atual usa .ajeito-icon-btn) */
        .ajeito-jump-btn {
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          height: 20px;
          padding: 0 6px;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          cursor: pointer;
        }
        .ajeito-jump-btn:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }

        /* =========================================================================
           SEÇÕES DO PAINEL
           ========================================================================= */
        .ajeito-section {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-2);
          width: 100%;
          min-width: 0;
          flex-shrink: 0;
        }

        .ajeito-section-label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
        }

        /* Contexto (Aplicar em · Lista · Estado) — sem card, sem título grande */
        .ajeito-section--behaviors {
          padding: 0;
          background: transparent;
          border: none;
          box-shadow: none;
        }
        .ajeito-hud-context {
          padding: var(--ajeito-space-3) var(--ajeito-space-3) var(--ajeito-space-3);
          gap: 10px;
        }
        .ajeito-context-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: 100%;
          min-width: 0;
        }
        .ajeito-context-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
        }
        .ajeito-context-label {
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-bp-chip {
          background: transparent;
          color: var(--ajeito-text-tertiary);
          padding: 0;
        }

        /* Segmented: variações do HUD */
        .ajeito-segmented--2 {
          grid-template-columns: repeat(2, 1fr);
        }
        .ajeito-segmented--states {
          display: flex;
        }
        .ajeito-segmented--states .ajeito-seg-btn {
          position: relative;
          flex: 1 1 auto;
          padding: 0 4px;
        }
        .ajeito-segmented--icons {
          display: inline-flex;
          width: auto;
        }
        .ajeito-segmented--icons .ajeito-seg-btn {
          width: 28px;
          padding: 0;
        }
        /* Escopo global ativo usa o violeta de "componente" */
        .ajeito-hud-scope .ajeito-seg-btn--active[data-scope="component-definition"],
        .ajeito-hud-scope .ajeito-seg-btn--active[data-scope="design-system-and-docs"] {
          color: var(--ajeito-component) !important;
        }
        /* Ponto 4px: o elemento já possui estilo nesse estado */
        .ajeito-state-dot {
          position: absolute;
          top: 3px;
          right: 3px;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--ajeito-accent);
          pointer-events: none;
        }

        /* Estado Foco vazio: "Sem estilo de foco." + Adicionar anel */
        .ajeito-empty-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          min-height: var(--ajeito-control-h);
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-empty-row .ajeito-btn {
          margin-right: -8px;
        }

        /* Aviso de impacto: uma linha, ícone âmbar, nota completa no tooltip */
        .ajeito-behavior-warning {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          line-height: 16px;
        }
        .ajeito-behavior-warning-icon {
          display: inline-flex;
          flex-shrink: 0;
          color: var(--ajeito-warning);
        }
        .ajeito-behavior-warning-text {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .ajeito-behavior-warning-more {
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-variant-numeric: tabular-nums;
        }

        /* Legado (contratos de teste): cascata, herança e chips de comportamento */
        .ajeito-cascade-breadcrumb {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-cascade-context-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          width: 100%;
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-cascade-subhead {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-strong);
        }
        .ajeito-inheritance-tag {
          display: inline-flex;
          align-items: center;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }
        .ajeito-inheritance-tag--inherited {
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-inheritance-tag--overridden {
          background: var(--ajeito-accent-soft);
          color: var(--ajeito-accent-glow);
        }
        .ajeito-behavior-chips {
          min-width: 0;
        }
        .ajeito-behavior-chip {
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          height: 20px;
          padding: 0 6px;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-bg-control);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-behavior-chip--rsc { background: var(--ajeito-accent-soft); color: var(--ajeito-accent-glow); }
        .ajeito-behavior-chip--handler { font-family: var(--ajeito-font-mono); }

  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-accordions-palette.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS (ACCORDIONS e PALETA DE CORES)
   * Accordions das seções (Layout, Cor, Texto, Borda, Aparência, Transição) e paleta oficial do Tailwind.
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const ACCORDIONS_PALETTE_STYLES = `
        /* =========================================================================
           ACCORDIONS (seções Layout · Cor · Texto · Borda · Aparência · Transição)
           ========================================================================= */
        .ajeito-accordion-group {
          display: flex;
          flex-direction: column;
          width: 100%;
          border-top: 1px solid var(--ajeito-border-subtle);
        }

        .ajeito-accordion-item {
          display: flex;
          flex-direction: column;
          width: 100%;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
        }

        .ajeito-accordion-item:first-child {
          border-top: none;
        }

        .ajeito-accordion-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          min-height: 32px;
          margin: 2px 4px;
          padding: 6px 8px;
          cursor: pointer;
          border-radius: var(--ajeito-radius-sm);
          user-select: none;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }

        .ajeito-accordion-header:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .ajeito-accordion-header:focus-visible {
          outline-offset: -2px;
        }

        .ajeito-accordion-title {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          overflow: hidden;
        }

        .ajeito-accordion-chevron {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 12px;
          height: 12px;
          color: var(--ajeito-text-tertiary);
          transition: transform var(--ajeito-duration) var(--ajeito-ease);
          transform: rotate(0deg);
        }

        .ajeito-accordion-item--open .ajeito-accordion-chevron {
          transform: rotate(90deg);
        }

        .ajeito-accordion-heading {
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-md);
          font-weight: var(--ajeito-weight-strong);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ajeito-accordion-status {
          display: flex;
          align-items: center;
          gap: 2px;
          flex-shrink: 0;
          margin: -4px -4px -4px 0;
        }

        .ajeito-accordion-body {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-2);
          width: 100%;
          padding: var(--ajeito-space-1) var(--ajeito-space-3) var(--ajeito-space-3);
        }

        .ajeito-section-inherited {
          padding-right: 4px;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }

        /* Reverter (icon-btn no header; aria-label "Voltar ao valor base") */
        .ajeito-revert-btn {
          color: var(--ajeito-text-secondary);
        }

        /* Problema de contraste visível com a seção Cor recolhida */
        .ajeito-autofix-hint {
          color: var(--ajeito-warning);
        }
        .ajeito-accordion-item--open .ajeito-autofix-hint {
          display: none;
        }

        /* Grade de fields (2 colunas, 24px) */
        .ajeito-prop-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: var(--ajeito-space-2);
          width: 100%;
        }
        .ajeito-prop {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-1);
          min-width: 0;
        }
        /* Field de largura total na grade de 2 colunas (Família) */
        .ajeito-prop--wide {
          grid-column: 1 / -1;
        }
        .ajeito-field--text {
          padding: 0 4px 0 6px;
        }
        .ajeito-field-input--text {
          text-overflow: ellipsis;
        }
        .ajeito-field-input--text::placeholder {
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-field:has(.ajeito-field-input[aria-invalid="true"]) {
          border-color: var(--ajeito-danger);
        }
        .ajeito-field-hint {
          color: var(--ajeito-danger-text);
          font-size: var(--ajeito-text-sm);
          line-height: 14px;
        }
        .ajeito-prop-caption {
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
          line-height: 14px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .ajeito-prop-row {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
        }
        .ajeito-prop .ajeito-field,
        .ajeito-prop .ajeito-scrubber-field,
        .ajeito-prop .ajeito-color-chip {
          width: 100%;
        }
        .ajeito-field-input::-webkit-outer-spin-button,
        .ajeito-field-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .ajeito-field-input[type="number"] {
          -moz-appearance: textfield;
          appearance: textfield;
        }
        .ajeito-field-prefix--static {
          cursor: default;
        }
        .ajeito-field-prefix--static:hover {
          color: var(--ajeito-text-tertiary);
        }
        /* Field-dropdown (Peso, Cursor, Transição): o field inteiro abre o menu */
        .ajeito-field--select {
          justify-content: space-between;
          gap: var(--ajeito-space-1);
          padding: 0 4px 0 8px;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          text-align: left;
          cursor: pointer;
        }
        .ajeito-field--select[aria-expanded="true"] {
          border-color: var(--ajeito-border-focus);
        }
        .ajeito-field-value {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .ajeito-field-chevron {
          display: inline-flex;
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-menu-item-label {
          flex: 1;
          min-width: 0;
        }

        /* Linhas de cor: rótulo · chip (swatch + hex) · ações */
        .ajeito-color-row {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          width: 100%;
          min-width: 0;
        }
        .ajeito-prop-label {
          flex-shrink: 0;
          width: 40px;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }
        .ajeito-row {
          display: flex;
          align-items: center;
          gap: 6px;
          width: 100%;
          min-width: 0;
        }

        /* Color chip (field de cor estilo Figma) */
        .ajeito-color-chip {
          position: relative;
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;
          height: var(--ajeito-control-h);
          padding: 0 6px 0 4px;
          background: var(--ajeito-bg-control);
          border: 1px solid transparent;
          border-radius: var(--ajeito-radius-xs);
          cursor: pointer;
          overflow: hidden;
          white-space: nowrap;
          transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-color-chip:hover {
          border-color: var(--ajeito-border-default);
        }
        .ajeito-color-chip:focus-within,
        .ajeito-color-chip:focus-visible {
          border-color: var(--ajeito-border-focus);
          outline: none;
        }
        .ajeito-swatch-preview {
          flex-shrink: 0;
          width: 16px;
          height: 16px;
          border-radius: 3px;
          background: var(--swatch, transparent);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
        }
        .ajeito-swatch-hex {
          flex-shrink: 0;
          color: var(--ajeito-text-primary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-variant-numeric: tabular-nums;
        }
        .ajeito-color-chip--inherited .ajeito-swatch-hex {
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-swatch-label {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }

        .ajeito-color-input {
          position: absolute;
          opacity: 0;
          pointer-events: none;
          width: 0;
          height: 0;
        }
        .ajeito-color-input::-webkit-color-swatch-wrapper {
          padding: 0;
        }
        .ajeito-color-input::-webkit-color-swatch {
          border: 1px solid var(--ajeito-border-default);
          border-radius: var(--ajeito-radius-xs);
        }

        /* =========================================================================
           PALETA DE CORES OFICIAL DO TAILWIND.CONFIG
           ========================================================================= */
        .ajeito-token-pill {
          display: inline-flex;
          align-items: center;
          flex-shrink: 1;
          min-width: 0;
          height: 16px;
          padding: 0 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-secondary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
          white-space: nowrap;
        }
        /* Chip com token: mostra o nome do token no lugar do hex (hex vai para o tooltip) */
        .ajeito-color-chip--token .ajeito-swatch-hex {
          display: none;
        }
        .ajeito-color-chip .ajeito-token-pill {
          display: block;
          height: auto;
          padding: 0;
          background: none;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
        }
        .ajeito-color-chip--inherited .ajeito-token-pill {
          color: var(--ajeito-text-tertiary);
        }

        .ajeito-tailwind-palette-panel {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-2);
          width: 100%;
          padding: var(--ajeito-space-2);
          background: var(--ajeito-bg-control);
          border: none;
          border-radius: var(--ajeito-radius-sm);
        }

        .ajeito-palette-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          width: 100%;
        }
        .ajeito-palette-header .ajeito-palette-targets {
          flex: 1;
          background: var(--ajeito-bg-surface);
        }

        .ajeito-palette-scope-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          color: var(--ajeito-component);
          font-size: var(--ajeito-text-sm);
          white-space: nowrap;
        }
        .ajeito-palette-scope-badge--ds {
          color: var(--ajeito-component);
        }
        .ajeito-palette-scope-badge--inst {
          color: var(--ajeito-text-tertiary);
        }

        /* Famílias: grade de pontos (tom 500), nome no tooltip */
        .ajeito-palette-families-bar {
          display: grid;
          grid-template-columns: repeat(11, minmax(0, 1fr));
          gap: 2px;
          width: 100%;
        }
        .ajeito-palette-family-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 20px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-palette-family-btn:hover {
          background: var(--ajeito-bg-hover);
        }
        .ajeito-family-dot {
          display: inline-block;
          flex-shrink: 0;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--swatch, transparent);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
        }

        /* Tons: uma faixa de quadrados (50…950 + branco + preto) */
        .ajeito-palette-shades-grid {
          display: grid;
          grid-template-columns: repeat(13, minmax(0, 1fr));
          gap: 2px;
          width: 100%;
        }
        .ajeito-palette-swatch-btn {
          position: relative;
          display: block;
          width: 100%;
          height: 18px;
          padding: 0;
          background: var(--swatch, transparent);
          border: none;
          border-radius: 3px;
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
          cursor: pointer;
        }
        .ajeito-palette-swatch-btn:hover {
          z-index: 2;
          box-shadow: 0 0 0 1px var(--ajeito-text-primary);
        }
        .ajeito-palette-swatch-btn--active {
          z-index: 3;
          box-shadow: 0 0 0 1px var(--ajeito-bg-control), 0 0 0 2px var(--ajeito-accent);
        }

        /* Contraste: "AA 4.8" / "Falha 3.1" */
        .ajeito-wcag-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          line-height: 1;
          white-space: nowrap;
        }
        .ajeito-wcag-badge--pass {
          background: var(--ajeito-success-soft);
          color: var(--ajeito-success);
        }
        .ajeito-wcag-badge--fail {
          background: var(--ajeito-danger-soft);
          color: var(--ajeito-danger-text);
        }
        .ajeito-autofix-btn {
          flex-shrink: 0;
          padding: 0 6px;
        }

        /* Legado (contratos de teste) */
        .ajeito-wcag-type-tag {
          display: inline-flex;
          align-items: center;
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-btn-autofix {
          display: inline-flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          color: var(--ajeito-text-secondary);
          cursor: pointer;
        }
        .ajeito-preset-chips {
          display: flex;
          flex-wrap: wrap;
          gap: var(--ajeito-space-1);
          flex: 1;
          min-width: 0;
        }
        .ajeito-chip-btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          flex-shrink: 0;
          height: 20px;
          padding: 0 6px;
          background: var(--ajeito-bg-control);
          border: 1px solid transparent;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          white-space: nowrap;
          cursor: pointer;
        }
        .ajeito-chip-btn:hover {
          border-color: var(--ajeito-border-default);
          color: var(--ajeito-text-primary);
        }
        .ajeito-chip-btn--autofix {
          color: var(--ajeito-text-secondary);
        }

        /* ESTADO ATIVO ÚNICO (neutro, igual ao segmented): abas do HUD, abas do Dev,
           segmentados, alvos da paleta, famílias da paleta e chips. */
        .ajeito-seg-btn--active,
        .ajeito-seg-btn[aria-pressed="true"],
        .ajeito-hud-tab--active,
        .ajeito-devmode-tab-btn--active,
        .ajeito-palette-target-btn--active,
        .ajeito-palette-family-btn--active,
        .ajeito-chip-btn--active {
          background: var(--ajeito-bg-active) !important;
          color: var(--ajeito-text-primary) !important;
          border-color: transparent !important;
          box-shadow: var(--ajeito-shadow-segment);
        }

        /* Scrubber (compõe com .ajeito-field: label = prefixo arrastável) */
        .ajeito-scrubber-label {
          touch-action: pan-y;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          min-width: 22px;
          height: 100%;
          padding: 0 2px;
          border-radius: 3px;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          cursor: ew-resize;
          user-select: none;
          transition: color var(--ajeito-duration-fast) var(--ajeito-ease), background-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-scrubber-label:hover,
        .ajeito-scrubber-label.is-dragging,
        .ajeito-scrubber-label--dragging {
          color: var(--ajeito-text-primary);
        }
        .ajeito-scrubber-label--accelerated {
          color: var(--ajeito-accent-glow) !important;
          background: var(--ajeito-accent-soft) !important;
        }
        .ajeito-scrubber-label--precision {
          color: var(--ajeito-text-primary) !important;
          background: var(--ajeito-bg-pressed) !important;
        }
        .ajeito-scrubber-unit {
          padding-right: 2px;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
        }

        .ajeito-num-input {
          flex-shrink: 0;
          width: 44px;
          min-width: 44px;
          padding: 0 4px;
          background: transparent;
          border: none;
          color: var(--ajeito-text-primary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-variant-numeric: tabular-nums;
          text-align: right;
          user-select: text;
        }
        .ajeito-num-input:focus {
          outline: none;
        }

  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-devmode-toolbar-toasts.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS (ABA CÓDIGO (Dev Mode), TOOLBAR e TOASTS)
   * Aba Código (Dev Mode), toolbar principal (cápsula no rodapé) e toasts.
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const DEVMODE_TOOLBAR_TOASTS_STYLES = `
        /* =========================================================================
           ABA CÓDIGO (Dev Mode)
           ========================================================================= */
        .ajeito-devmode-container {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-3);
          width: 100%;
          padding: var(--ajeito-space-3);
        }
        .ajeito-code-block {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }
        .ajeito-code-block-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          min-height: var(--ajeito-control-h);
        }
        .ajeito-code-block-header .ajeito-copy-btn {
          margin-right: -4px;
        }
        .ajeito-code-block-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-md);
          font-weight: var(--ajeito-weight-strong);
          white-space: nowrap;
        }
        .ajeito-code-block-sub,
        .ajeito-code-block-count {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
          font-variant-numeric: tabular-nums;
        }
        /* "ao vivo": ponto verde + texto discreto */
        .ajeito-live-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
        }
        .ajeito-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--ajeito-success);
        }
        /* Copiar: ícone vira "Copiado" por 1,5 s */
        .ajeito-copy-btn--done {
          width: auto;
          gap: 4px;
          padding: 0 6px;
          color: var(--ajeito-success);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-copy-btn--done:hover {
          color: var(--ajeito-success);
        }
        .ajeito-diff-badge {
          display: inline-flex;
          align-items: center;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }
        .ajeito-diff-badge--modified {
          background: var(--ajeito-success-soft);
          color: var(--ajeito-success);
        }
        .ajeito-diff-container {
          display: flex;
          flex-direction: column;
          max-height: 200px;
          white-space: pre;
          overflow: auto;
        }
        .ajeito-diff-line,
        .ajeito-diff-line * {
          font-family: var(--ajeito-font-mono);
        }
        .ajeito-diff-line {
          display: block;
          padding: 0 4px;
          border-radius: 2px;
        }
        .ajeito-diff-line--add {
          background: var(--ajeito-success-soft);
          color: var(--ajeito-success);
        }
        .ajeito-diff-line--del {
          background: var(--ajeito-danger-soft);
          color: var(--ajeito-danger-text);
        }
        .ajeito-diff-line--ctx {
          color: var(--ajeito-text-secondary);
        }
        .ajeito-diff-line--hint {
          color: var(--ajeito-text-tertiary);
          font-style: italic;
          white-space: pre-wrap;
        }
        .ajeito-code-snippet {
          padding: var(--ajeito-space-2);
          background: var(--ajeito-bg-control);
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-primary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          line-height: 1.5;
          word-break: break-all;
          user-select: text;
        }
        .ajeito-code-snippet--muted,
        .ajeito-code-snippet--empty {
          color: var(--ajeito-text-secondary);
        }
        .ajeito-code-snippet--scroll {
          max-height: 140px;
          overflow-y: auto;
          white-space: pre-wrap;
        }
        .ajeito-code-arrow {
          display: inline-flex;
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-code-env {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .ajeito-code-env-kind {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .ajeito-code-env-reason {
          color: var(--ajeito-text-tertiary);
        }

        /* =========================================================================
           TOOLBAR PRINCIPAL — cápsula no rodapé central (só ícones 32px)
           ========================================================================= */
        .ajeito-topbar {
          position: fixed;
          bottom: 12px;
          left: 50%;
          transform: translateX(-50%);
          height: 44px;
          background: var(--ajeito-bg-surface);
          backdrop-filter: blur(12px);
          border: none;
          border-radius: var(--ajeito-radius-lg);
          padding: 6px;
          display: flex;
          align-items: center;
          gap: 2px;
          box-shadow: var(--ajeito-shadow-elevation);
          pointer-events: auto;
          z-index: 20;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          /* Telas estreitas: a cápsula cabe na viewport e rola horizontalmente
             (antes "Ajeitar código" ficava inalcançável). */
          max-width: calc(100vw - 16px);
          box-sizing: border-box;
          overflow-x: auto;
          overflow-y: hidden;
          scrollbar-width: none;
        }

        .ajeito-topbar::-webkit-scrollbar {
          display: none;
        }

        .ajeito-topbar > * {
          flex-shrink: 0;
        }

        #ajeito-btn-multi-select { display: none; }
        @media (any-pointer: coarse) {
          #ajeito-btn-multi-select { display: inline-flex; }
          .ajeito-topbar {
            height: 56px;
            --ajeito-toolbar-btn: 44px;
          }
          .ajeito-topbar button { min-width: 44px; min-height: 44px; }
          .ajeito-send-more, .ajeito-send-status { margin-bottom: 12px; }
        }

        .ajeito-topbar-group {
          display: flex;
          align-items: center;
          gap: 2px;
        }

        .ajeito-topbar .ajeito-icon-btn:focus-visible,
        .ajeito-topbar .ajeito-btn:focus-visible {
          outline-offset: -2px;
        }
        .ajeito-topbar .ajeito-btn[aria-pressed="true"] {
          background: #334155;
          color: #f8fafc;
        }
        .ajeito-topbar .ajeito-btn--primary,
        .ajeito-send-dialog .ajeito-btn--primary {
          background: #1d4ed8;
          color: #fff;
        }
        .ajeito-topbar .ajeito-btn--primary:hover,
        .ajeito-send-dialog .ajeito-btn--primary:hover {
          background: #1e40af;
        }
        .ajeito-topbar .ajeito-badge-counter {
          min-width: 24px;
          height: 28px;
          background: #334155;
          color: #f8fafc;
        }
        .ajeito-send-status {
          position: fixed;
          bottom: 62px;
          left: 50%;
          transform: translateX(-50%);
          width: max-content;
          max-width: min(530px, calc(100vw - 16px));
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: var(--ajeito-radius-md);
          color: #e2e8f0;
          background: var(--ajeito-bg-surface);
          box-shadow: var(--ajeito-shadow-menu);
          font-size: var(--ajeito-text-sm);
          z-index: var(--ajeito-z-toolbar);
        }
        .ajeito-send-status:has(span:empty):not(:has(button)) { display: none; }
        .ajeito-send-status button { pointer-events: auto; }
        .ajeito-send-more {
          position: fixed;
          bottom: 116px;
          left: 50%;
          transform: translateX(-50%);
          display: grid;
          gap: 4px;
          padding: 8px;
          max-height: calc(100dvh - 130px);
          overflow: auto;
          pointer-events: auto;
          background: var(--ajeito-bg-surface);
          border-radius: var(--ajeito-radius-md);
          box-shadow: var(--ajeito-shadow-menu);
          z-index: var(--ajeito-z-drawer);
        }
        .ajeito-send-more[hidden], .ajeito-compact-actions { display: none; }
        .ajeito-toolbar-compact .ajeito-topbar-secondary, .ajeito-toolbar-compact .ajeito-topbar-brand { display: none; }
        .ajeito-toolbar-compact .ajeito-compact-actions { display: grid; gap: 4px; }
        .ajeito-send-dialog {
          position: fixed;
          inset: 0;
          margin: auto;
          box-sizing: border-box;
          width: min(580px, calc(100vw - 24px));
          max-height: calc(100dvh - 24px);
          padding: 16px;
          border: 1px solid #475569;
          border-radius: var(--ajeito-radius-lg);
          background: var(--ajeito-bg-surface);
          color: #f8fafc;
          font-size: var(--ajeito-text-md);
          pointer-events: auto;
          overflow: auto;
          overflow-wrap: anywhere;
          user-select: text;
        }
        .ajeito-send-dialog::backdrop { background: #0008; }
        .ajeito-send-dialog h2, .ajeito-send-dialog h3 { margin: 0 0 8px; }
        .ajeito-send-dialog p, .ajeito-send-dialog ul { margin: 0 0 10px; }
        .ajeito-send-dialog .ajeito-apply-plan-list { max-height: none; }
        .ajeito-send-dialog button { margin: 4px 4px 4px 0; }
        .ajeito-send-dialog textarea {
          display: block;
          width: 100%;
          min-height: 150px;
          color: #f8fafc;
          background: var(--ajeito-bg-control);
          user-select: text;
        }
        .ajeito-send-entry { padding: 8px 0; border-bottom: 1px solid #475569; }
        .ajeito-send-dialog :focus-visible, .ajeito-send-more :focus-visible,
        .ajeito-send-status :focus-visible, .ajeito-topbar :focus-visible,
        .ajeito-hud summary:focus-visible, .ajeito-layer-item:focus-visible {
          outline: 2px solid #93c5fd;
          outline-offset: -2px;
        }

        /* Marca + ponto de status do canal com o agente (substitui a pílula "SSE") */
        .ajeito-topbar-brand {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: var(--ajeito-toolbar-btn);
          height: var(--ajeito-toolbar-btn);
          color: var(--ajeito-accent-glow);
          cursor: default;
        }
        .ajeito-topbar-brand .ajeito-sse-dot {
          position: absolute;
          right: 5px;
          bottom: 6px;
          box-shadow: 0 0 0 2px var(--ajeito-bg-surface);
        }

        .ajeito-led-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--ajeito-success);
        }
        .ajeito-led-dot--inactive {
          background: var(--ajeito-text-disabled);
        }

        .ajeito-sse-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--ajeito-text-disabled);
          transition: background-color var(--ajeito-duration) var(--ajeito-ease);
        }
        .ajeito-sse-pill--connected .ajeito-sse-dot {
          background: var(--ajeito-success);
        }
        /* Servidor conectado, mas nenhum agente em "ajeito wait": o clique só enfileira */
        .ajeito-sse-pill--connected.ajeito-sse-pill--idle .ajeito-sse-dot {
          background: var(--ajeito-warning);
        }

        /* Primário "Ajeitar código" */
        .ajeito-topbar-apply {
          margin-left: 2px;
          gap: 6px;
        }
        .ajeito-topbar-apply[aria-disabled="true"] {
          background: var(--ajeito-bg-active);
          color: #cbd5e1;
          cursor: default;
        }
        .ajeito-topbar-apply[aria-disabled="true"]:hover {
          background: var(--ajeito-bg-active);
        }
        .ajeito-topbar-apply:disabled,
        .ajeito-topbar-apply[disabled] {
          opacity: 0.7;
        }

        @keyframes ajeito-spin {
          to { transform: rotate(360deg); }
        }


        .ajeito-badge-counter {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: var(--ajeito-radius-xs);
          background: var(--ajeito-bg-pressed);
          color: inherit;
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .ajeito-btn--primary .ajeito-badge-counter {
          background: rgba(255, 255, 255, 0.2);
        }

        .ajeito-notes-input {
          width: 160px;
          height: var(--ajeito-toolbar-btn);
          margin-left: 2px;
          padding: 0 var(--ajeito-space-2);
          background: var(--ajeito-bg-control);
          border: 1px solid transparent;
          border-radius: var(--ajeito-radius-sm);
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          user-select: text;
          transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-notes-input::placeholder {
          color: #a9b6c7;
        }
        .ajeito-notes-input:hover {
          border-color: var(--ajeito-border-default);
        }
        .ajeito-notes-input:focus {
          outline: none;
          border-color: var(--ajeito-border-focus);
        }
        @media (max-width: 640px) {
          .ajeito-topbar { gap: 1px; padding: 4px; }
          .ajeito-topbar .ajeito-topbar-secondary, .ajeito-topbar-brand { display: none; }
          .ajeito-topbar > .ajeito-btn, .ajeito-topbar .ajeito-mode-btn { padding-inline: 6px; }
          .ajeito-compact-actions { display: grid; gap: 4px; }
          .ajeito-send-more { width: min(280px, calc(100vw - 24px)); }
          .ajeito-notes-input {
            width: 100%;
          }
          .ajeito-topbar .ajeito-icon-btn--lg,
          .ajeito-topbar-brand {
            width: 28px;
          }
          .ajeito-topbar .ajeito-divider {
            margin: 0 2px;
          }
        }

        /* =========================================================================
           TOASTS (info | success | warning | error) — rodapé central, acima da toolbar
           ========================================================================= */
        .ajeito-toast-container {
          position: fixed;
          bottom: 68px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--ajeito-space-2);
          width: max-content;
          max-width: calc(100vw - 32px);
          pointer-events: none;
          z-index: var(--ajeito-z-toast);
        }
        /* Com o status do agente visível, os toasts sobem para não cobri-lo */
        .ajeito-ui-layer:has(.ajeito-send-status:not(:has(span:empty))) ~ .ajeito-toast-container {
          bottom: 94px;
        }
        .ajeito-toast {
          display: flex;
          align-items: flex-start;
          gap: var(--ajeito-space-2);
          max-width: 360px;
          padding: var(--ajeito-space-2) var(--ajeito-space-3);
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-text-primary);
          border: none;
          border-radius: var(--ajeito-radius-md);
          box-shadow: var(--ajeito-shadow-menu);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
          line-height: 1.4;
          opacity: 0;
          transform: translateY(4px);
          transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease);
        }
        .ajeito-toast--visible {
          opacity: 1;
          transform: translateY(0);
        }
        .ajeito-toast-icon {
          display: inline-flex;
          flex-shrink: 0;
          width: 14px;
          height: 15px;
          align-items: center;
          color: var(--ajeito-text-secondary);
        }
        .ajeito-toast-message {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .ajeito-toast--info .ajeito-toast-icon { color: var(--ajeito-accent-glow); }
        .ajeito-toast--success .ajeito-toast-icon { color: var(--ajeito-success); }
        .ajeito-toast--warning .ajeito-toast-icon { color: var(--ajeito-warning); }
        .ajeito-toast--error .ajeito-toast-icon { color: var(--ajeito-danger-text); }

  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-canvas-tools.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS (GIZMOS, DRAG & DROP, MULTI-SELEÇÃO, CAMADAS e EDIÇÃO INLINE)
   * Gizmos, smart drag & drop, multi-seleção, gaveta de camadas e barra flutuante de edição inline de texto.
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const CANVAS_TOOLS_STYLES = `
        /* =========================================================================
           GIZMOS (Border Radius & Padding)
           ========================================================================= */
        .ajeito-gizmo-layer {
          position: fixed;
          pointer-events: none;
          display: none;
        }
        .ajeito-radius-dot {
          position: absolute;
          width: 9px;
          height: 9px;
          border-radius: 999px;
          background: var(--ajeito-handle-fill);
          border: 1.5px solid var(--ajeito-accent);
          pointer-events: auto;
          cursor: pointer;
          touch-action: none;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
          transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-radius-dot:hover {
          transform: scale(1.35);
        }
        .ajeito-radius-dot--decoupled {
          box-shadow: 0 0 0 1.5px var(--ajeito-accent), 0 1px 2px rgba(0, 0, 0, 0.35);
        }
        .ajeito-padding-bar {
          position: absolute;
          background: var(--ajeito-spacing-guide);
          border-radius: 999px;
          pointer-events: auto;
          touch-action: none;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
          transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-padding-bar:hover {
          transform: scale(1.2);
        }
        .ajeito-padding-bar--h {
          width: 24px;
          height: 4px;
          cursor: ns-resize;
        }
        .ajeito-padding-bar--v {
          width: 4px;
          height: 24px;
          cursor: ew-resize;
        }
        @media (any-pointer: coarse) {
          .ajeito-radius-dot::before, .ajeito-padding-bar::before {
            content: '';
            position: absolute;
            inset: -7px;
          }
          .ajeito-layer-item { min-height: 44px; }
          .ajeito-inline-toolbar .ajeito-inline-action { min-width: 44px; min-height: 44px; }
        }
        .ajeito-padding-shade {
          position: absolute;
          inset: 0;
          border-style: solid;
          border-color: var(--ajeito-spacing-guide-soft);
          pointer-events: none;
          display: none;
        }
        .ajeito-gizmo-pill {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          display: none;
          padding: 2px 6px;
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-text-primary);
          border: none;
          border-radius: var(--ajeito-radius-xs);
          box-shadow: var(--ajeito-shadow-menu);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .ajeito-gizmo-pill--guarded {
          color: var(--ajeito-warning);
          box-shadow: inset 0 0 0 1px var(--ajeito-warning), var(--ajeito-shadow-menu);
        }

        /* =========================================================================
           SMART DRAG & DROP E RÉGUAS DE DISTÂNCIA
           ========================================================================= */
        .ajeito-drop-line {
          position: fixed;
          background: #38bdf8;
          border-radius: 999px;
          pointer-events: none;
          display: none;
          z-index: 25;
          transition: top 60ms ease, left 60ms ease, width 60ms ease, height 60ms ease;
        }
        .ajeito-drop-line--map {
          background: #a855f7;
        }
        .ajeito-drop-badge {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%) translateY(-4px);
          padding: 2px 6px;
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-accent-glow);
          border: none;
          border-radius: var(--ajeito-radius-xs);
          box-shadow: var(--ajeito-shadow-menu);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          pointer-events: none;
        }
        .ajeito-drop-badge--map {
          color: #d8b4fe;
          background: var(--ajeito-bg-elevated);
        }
        .ajeito-distance-guide {
          position: fixed;
          pointer-events: none;
          display: none;
          z-index: 25;
        }
        .ajeito-distance-guide--h {
          border-top: 1px dashed var(--ajeito-measure);
          height: 0;
        }
        .ajeito-distance-guide--v {
          border-left: 1px dashed var(--ajeito-measure);
          width: 0;
        }
        .ajeito-distance-guide--top,
        .ajeito-distance-guide--bottom {
          border-left: 1px dashed var(--ajeito-measure);
          width: 0;
        }
        .ajeito-distance-guide--left,
        .ajeito-distance-guide--right {
          border-top: 1px dashed var(--ajeito-measure);
          height: 0;
        }
        .ajeito-distance-sibling-box {
          position: fixed;
          pointer-events: none;
          border: 1px dashed var(--ajeito-measure);
          background: var(--ajeito-measure-soft);
          border-radius: 2px;
          display: none;
          z-index: 24;
        }
        .ajeito-distance-label {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 1px 4px;
          background: var(--ajeito-measure);
          color: var(--ajeito-text-on-accent);
          border-radius: 3px;
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        /* =========================================================================
           MULTI-SELEÇÃO
           ========================================================================= */
        .ajeito-select-box--secondary {
          position: fixed;
          pointer-events: none;
          border: 1px solid rgba(59, 130, 246, 0.6) !important;
          background: transparent !important;
          display: none;
          z-index: 15;
        }
        .ajeito-select-box--secondary .ajeito-select-badge {
          top: -20px;
          left: -1px;
          height: 18px;
          padding: 0 6px;
          background: var(--ajeito-bg-elevated);
          color: var(--ajeito-text-secondary);
          font-family: var(--ajeito-font-mono);
          box-shadow: var(--ajeito-shadow-menu);
        }

        .ajeito-multi-badge {
          position: fixed;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 20px;
          padding: 0 var(--ajeito-space-2);
          background: var(--ajeito-accent-hover);
          color: var(--ajeito-text-on-accent);
          border: none;
          border-radius: var(--ajeito-radius-xs);
          box-shadow: var(--ajeito-shadow-menu);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-medium);
          white-space: nowrap;
          pointer-events: auto;
          z-index: 25;
        }

        /* =========================================================================
           GAVETA DE CAMADAS (Layers Drawer)
           ========================================================================= */
        .ajeito-layers-drawer {
          position: fixed;
          top: 12px;
          left: 12px;
          width: 260px;
          max-width: calc(100vw - 24px);
          max-height: calc(100vh - 80px);
          display: flex;
          flex-direction: column;
          background: var(--ajeito-bg-surface);
          border: none;
          border-radius: var(--ajeito-radius-lg);
          box-shadow: var(--ajeito-shadow-elevation);
          z-index: var(--ajeito-z-drawer);
          opacity: 0;
          visibility: hidden;
          transform: translateX(-8px);
          pointer-events: none;
          transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease), visibility 0s linear var(--ajeito-duration);
          overflow: hidden;
        }

        .ajeito-layers-drawer--open {
          opacity: 1;
          visibility: visible;
          transform: translateX(0);
          pointer-events: auto;
          transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease), visibility 0s;
        }

        .ajeito-layers-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--ajeito-space-2);
          flex-shrink: 0;
          height: 36px;
          padding: 0 6px 0 var(--ajeito-space-3);
        }

        .ajeito-layers-title {
          display: flex;
          align-items: baseline;
          gap: 6px;
          min-width: 0;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-md);
          font-weight: var(--ajeito-weight-strong);
        }

        .ajeito-layers-count {
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-regular);
          font-variant-numeric: tabular-nums;
        }

        .ajeito-layers-actions {
          display: flex;
          align-items: center;
          gap: 2px;
        }

        .ajeito-layers-search-bar {
          flex-shrink: 0;
          padding: 0 var(--ajeito-space-2) var(--ajeito-space-2);
          border-bottom: 1px solid var(--ajeito-border-subtle);
        }

        .ajeito-layers-search-field {
          display: flex;
          align-items: center;
          gap: 6px;
          height: var(--ajeito-control-h);
          padding: 0 var(--ajeito-space-2);
          background: var(--ajeito-bg-control);
          border: 1px solid transparent;
          border-radius: var(--ajeito-radius-xs);
          cursor: text;
          transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-layers-search-field:hover {
          border-color: var(--ajeito-border-default);
        }
        .ajeito-layers-search-field:focus-within {
          border-color: var(--ajeito-border-focus);
        }
        .ajeito-layers-search-icon {
          display: inline-flex;
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
        }

        .ajeito-layers-search-input {
          flex: 1;
          width: 100%;
          min-width: 0;
          height: 100%;
          padding: 0;
          background: transparent;
          border: none;
          color: var(--ajeito-text-primary);
          font-size: var(--ajeito-text-sm);
          outline: none;
          user-select: text;
        }
        .ajeito-layers-search-input::placeholder {
          color: var(--ajeito-text-tertiary);
        }

        .ajeito-layers-tree {
          flex: 1;
          min-height: 0;
          padding: var(--ajeito-space-1);
          overflow-y: auto;
          overflow-x: hidden;
        }
        .ajeito-layers-tree[hidden],
        .ajeito-layers-empty[hidden] {
          display: none;
        }

        .ajeito-layers-empty {
          padding: var(--ajeito-space-4) var(--ajeito-space-3);
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
          text-align: center;
        }

        .ajeito-layer-item {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          height: var(--ajeito-control-h);
          padding-right: var(--ajeito-space-1);
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          white-space: nowrap;
          cursor: pointer;
          user-select: none;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }

        .ajeito-layer-item:hover,
        .ajeito-layer-item--hovered {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }

        .ajeito-layer-item--selected,
        .ajeito-layer-item--selected:hover {
          background: var(--ajeito-accent-soft);
          color: var(--ajeito-text-primary);
        }

        .ajeito-layer-item--primary .ajeito-layer-name {
          font-weight: var(--ajeito-weight-medium);
        }

        .ajeito-layer-item--hidden .ajeito-layer-label,
        .ajeito-layer-item--hidden .ajeito-layer-icon {
          opacity: 0.5;
        }

        .ajeito-layer-caret {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 16px;
          height: 16px;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-tertiary);
          cursor: pointer;
        }
        .ajeito-layer-caret:hover {
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-primary);
        }
        .ajeito-layer-caret--empty {
          visibility: hidden;
        }

        .ajeito-layer-icon {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
        }

        .ajeito-layer-label {
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;
          overflow: hidden;
        }

        .ajeito-layer-name {
          flex-shrink: 0;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ajeito-layer-role {
          flex-shrink: 0;
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
        }

        .ajeito-layer-classes {
          min-width: 0;
          color: var(--ajeito-text-tertiary);
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ajeito-layer-tools {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          gap: 2px;
          margin-left: auto;
          opacity: 0;
          transition: opacity var(--ajeito-duration-fast) var(--ajeito-ease);
        }

        .ajeito-layer-item:hover .ajeito-layer-tools,
        .ajeito-layer-item--selected .ajeito-layer-tools,
        .ajeito-layer-item:focus-within .ajeito-layer-tools {
          opacity: 1;
        }
        /* Camada oculta/travada mantém o botão ativo sempre visível */
        .ajeito-layer-tools .ajeito-layer-btn--active {
          opacity: 1;
        }
        .ajeito-layer-item--hidden .ajeito-layer-tools,
        .ajeito-layer-item--locked .ajeito-layer-tools {
          opacity: 1;
        }
        .ajeito-layer-item--hidden:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active),
        .ajeito-layer-item--locked:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active) {
          visibility: hidden;
        }

        .ajeito-layer-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-xs);
          color: var(--ajeito-text-tertiary);
          cursor: pointer;
        }
        .ajeito-layer-btn:hover {
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-primary);
        }
        .ajeito-layer-btn--active {
          color: var(--ajeito-text-primary);
        }

        .ajeito-layers-footer {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          height: 28px;
          padding: 0 var(--ajeito-space-3);
          border-top: 1px solid var(--ajeito-border-subtle);
          color: var(--ajeito-text-tertiary);
          font-size: var(--ajeito-text-sm);
        }

        /* =========================================================================
           BARRA FLUTUANTE DE EDIÇÃO INLINE DE TEXTO (Rich-text & Preservação)
           ========================================================================= */
        .ajeito-inline-toolbar {
          position: fixed;
          z-index: 2147483647;
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-1);
          padding: var(--ajeito-space-1);
          background: var(--ajeito-bg-elevated);
          border: none;
          border-radius: var(--ajeito-radius-md);
          box-shadow: var(--ajeito-shadow-menu);
          font-family: var(--ajeito-font-sans);
          pointer-events: auto;
          user-select: none;
          animation: ajeito-toolbar-fade-in var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        @keyframes ajeito-toolbar-fade-in {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .ajeito-inline-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          height: 16px;
          padding: 0 5px;
          border-radius: var(--ajeito-radius-xs);
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          line-height: 1;
        }
        .ajeito-inline-badge--preserved {
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-secondary);
          margin-left: 2px;
        }
        .ajeito-inline-badge--interp {
          background: var(--ajeito-bg-pressed);
          color: var(--ajeito-text-secondary);
        }
        .ajeito-inline-badge--preserved + .ajeito-inline-badge--interp {
          margin-left: 2px;
        }
        .ajeito-inline-group {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .ajeito-inline-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: var(--ajeito-control-h);
          height: var(--ajeito-control-h);
          padding: 0;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-sm);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-strong);
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-inline-btn:hover {
          background: var(--ajeito-bg-hover);
          color: var(--ajeito-text-primary);
        }
        .ajeito-inline-btn--active {
          background: var(--ajeito-bg-active) !important;
          color: var(--ajeito-text-primary) !important;
        }
        .ajeito-inline-divider {
          flex-shrink: 0;
          width: 1px;
          height: 16px;
          margin: 0 2px;
          background: var(--ajeito-border-subtle);
        }
        .ajeito-inline-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: var(--ajeito-control-h);
          height: var(--ajeito-control-h);
          padding: 0;
          background: transparent;
          border: none;
          border-radius: var(--ajeito-radius-sm);
          color: var(--ajeito-text-secondary);
          font-size: var(--ajeito-text-sm);
          font-weight: var(--ajeito-weight-strong);
          cursor: pointer;
          transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
        }
        .ajeito-inline-action--confirm:hover {
          background: var(--ajeito-success-soft);
          color: var(--ajeito-success);
        }
        .ajeito-inline-action--cancel:hover {
          background: var(--ajeito-danger-soft);
          color: var(--ajeito-danger-text);
        }
  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles-apply-lock.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: CSS do overlay "aplicando no código" e dos contornos de instâncias iguais.
   * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
   */

  const APPLY_LOCK_STYLES = `
        /* =========================================================================
           OVERLAY "APLICANDO NO CÓDIGO" (ApplyLock) — trava a tela até o agente terminar
           ========================================================================= */
        .ajeito-apply-lock {
          position: fixed;
          inset: 0;
          z-index: var(--ajeito-z-lock);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--ajeito-space-4);
          background: rgba(10, 10, 10, 0.55);
          pointer-events: auto;
          cursor: progress;
          overscroll-behavior: contain;
          touch-action: none;
        }
        .ajeito-apply-lock-card {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-3);
          width: min(400px, 100%);
          max-height: calc(100vh - 32px);
          padding: var(--ajeito-space-4);
          background: var(--ajeito-bg-surface);
          color: var(--ajeito-text-primary);
          border-radius: var(--ajeito-radius-lg);
          box-shadow: var(--ajeito-shadow-elevation);
          cursor: default;
          outline: none;
        }
        .ajeito-apply-lock-card:focus-visible {
          box-shadow: var(--ajeito-shadow-elevation), 0 0 0 2px var(--ajeito-border-focus);
        }
        .ajeito-apply-lock-head {
          display: flex;
          align-items: center;
          gap: var(--ajeito-space-2);
        }
        .ajeito-apply-lock-spinner {
          flex-shrink: 0;
          width: 16px;
          height: 16px;
          border: 2px solid var(--ajeito-border-default);
          border-top-color: var(--ajeito-accent-glow);
          border-radius: 50%;
          animation: ajeito-spin 0.8s linear infinite;
        }
        .ajeito-apply-lock[data-phase="queued"] .ajeito-apply-lock-spinner {
          border-top-color: var(--ajeito-warning);
        }
        .ajeito-apply-lock-title {
          flex: 1;
          min-width: 0;
          margin: 0;
          font-size: var(--ajeito-text-md);
          font-weight: var(--ajeito-weight-strong);
          line-height: 1.3;
        }
        .ajeito-apply-lock-timer {
          flex-shrink: 0;
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-sm);
          color: var(--ajeito-text-tertiary);
          font-variant-numeric: tabular-nums;
        }
        .ajeito-apply-lock-status {
          margin: 0;
          font-size: var(--ajeito-text-sm);
          line-height: 1.45;
          color: var(--ajeito-text-secondary);
          overflow-wrap: anywhere;
        }
        .ajeito-apply-lock-plan {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-1);
          min-height: 0;
        }
        .ajeito-apply-lock-plan-label {
          font-size: var(--ajeito-text-xs);
          font-weight: var(--ajeito-weight-medium);
          color: var(--ajeito-text-tertiary);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .ajeito-apply-plan-list {
          display: flex;
          flex-direction: column;
          gap: var(--ajeito-space-1);
          margin: 0;
          padding: 0;
          list-style: none;
          max-height: 240px;
          overflow-y: auto;
          overscroll-behavior: contain;
        }
        .ajeito-apply-plan-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: var(--ajeito-space-2);
          background: var(--ajeito-bg-control);
          border-radius: var(--ajeito-radius-sm);
        }
        .ajeito-apply-plan-head {
          display: flex;
          align-items: baseline;
          gap: var(--ajeito-space-2);
          min-width: 0;
        }
        .ajeito-apply-plan-name {
          flex-shrink: 0;
          max-width: 50%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-weight: var(--ajeito-weight-medium);
        }
        .ajeito-apply-plan-meta {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: var(--ajeito-text-xs);
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-apply-plan-changes {
          font-family: var(--ajeito-font-mono);
          font-size: var(--ajeito-text-xs);
          color: var(--ajeito-text-secondary);
          overflow-wrap: anywhere;
        }
        .ajeito-apply-plan-more {
          padding: 0 var(--ajeito-space-2);
          font-size: var(--ajeito-text-xs);
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-apply-lock-help {
          margin: 0;
          font-size: var(--ajeito-text-xs);
          line-height: 1.45;
          color: var(--ajeito-text-tertiary);
        }
        .ajeito-apply-lock[data-phase="queued"] .ajeito-apply-lock-help {
          color: var(--ajeito-warning);
        }
        .ajeito-apply-lock-actions {
          display: flex;
          justify-content: flex-end;
        }
        @media (prefers-reduced-motion: reduce) {
          .ajeito-apply-lock-spinner {
            animation: none;
            border-color: var(--ajeito-accent-glow);
            opacity: 0.7;
          }
        }

        /* Contorno tracejado das outras instâncias iguais do selecionado (alcance de "Esta tela") */
        .ajeito-instance-outline {
          position: fixed;
          display: none;
          pointer-events: none;
          border: 1px dashed rgba(96, 165, 250, 0.55);
          border-radius: 2px;
          z-index: 14;
        }
  `;

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host/styles.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host: composição da folha de estilos isolada.
   * A ORDEM dos fragmentos importa (cascata CSS): tokens/base -> overlays/HUD -> accordions/paleta
   * -> Dev Mode/toolbar/toasts -> ferramentas do canvas -> overlay de "aplicando".
   */


  function composeIsolatedStylesheet() {
    // Cada fragmento começa com uma quebra de linha (legibilidade do fonte) que é descartada aqui.
    const parts = [
      BASE_STYLES,
      OVERLAYS_HUD_STYLES,
      ACCORDIONS_PALETTE_STYLES,
      DEVMODE_TOOLBAR_TOASTS_STYLES,
      CANVAS_TOOLS_STYLES,
      APPLY_LOCK_STYLES,
    ];
    return '\n' + parts.map((part) => part.slice(1)).join('') + '    ';
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/shadow-host.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host (`#ajeito-root`)
   * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
   * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
   * Implementa os tokens do design system "Inspector UI3" (neutros opacos, um acento azul).
   * Entrada fina: o CSS vive em ./shadow-host/ (fragmentos compostos por ./shadow-host/styles.ts).
   */




  class ShadowHost {
    hostElement;
    shadowRoot;
    overlayLayer;
    uiLayer;
    toastContainer;

    constructor() {
      const existing = document.getElementById('ajeito-root');
      if (existing) {
        existing.remove();
      }

      this.hostElement = document.createElement('div');
      this.hostElement.id = 'ajeito-root';
      this.hostElement.setAttribute('data-ajeito-ignore', 'true');

      // Garante que o host ocupe a viewport sem bloquear cliques nas áreas vazias
      Object.assign(this.hostElement.style, {
        position: 'fixed',
        inset: '0',
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: '2147483647',
        margin: '0',
        padding: '0',
        border: 'none',
        background: 'transparent',
      });

      this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = ShadowHost.getIsolatedStylesheet();
      this.shadowRoot.appendChild(styleEl);

      // Injeta o datalist com a paleta oficial do Tailwind CSS para os color pickers
      const datalistContainer = document.createElement('div');
      datalistContainer.innerHTML = SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette');
      if (datalistContainer.firstElementChild) {
        this.shadowRoot.appendChild(datalistContainer.firstElementChild);
      }

      this.overlayLayer = document.createElement('div');
      this.overlayLayer.className = 'ajeito-overlay-layer';

      this.uiLayer = document.createElement('div');
      this.uiLayer.className = 'ajeito-ui-layer';

      this.toastContainer = document.createElement('div');
      this.toastContainer.className = 'ajeito-toast-container';
      this.toastContainer.setAttribute('aria-live', 'polite');

      this.shadowRoot.appendChild(this.overlayLayer);
      this.shadowRoot.appendChild(this.uiLayer);
      this.shadowRoot.appendChild(this.toastContainer);

      document.documentElement.appendChild(this.hostElement);
    }

    getShadowRoot() {
      return this.shadowRoot;
    }

    getOverlayLayer() {
      return this.overlayLayer;
    }

    getUILayer() {
      return this.uiLayer;
    }

    /**
     * Exibe uma notificação Toast flutuante não-bloqueante dentro do Shadow DOM.
     * Variantes: info | success | warning (alias legado: warn) | error.
     */
    showToast(message, variant = 'info', durationMs = 3200) {
      const kind = variant === 'warn' ? 'warning' : variant;

      const toast = document.createElement('div');
      toast.className = `ajeito-toast ajeito-toast--${kind}`;
      toast.setAttribute('role', kind === 'error' || kind === 'warning' ? 'alert' : 'status');

      const icon = document.createElement('span');
      icon.className = 'ajeito-toast-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = ShadowHost.getToastIcon(kind);

      const text = document.createElement('span');
      text.className = 'ajeito-toast-message';
      text.textContent = message;

      toast.appendChild(icon);
      toast.appendChild(text);
      this.toastContainer.appendChild(toast);

      requestAnimationFrame(() => {
        toast.classList.add('ajeito-toast--visible');
      });

      setTimeout(() => {
        toast.classList.remove('ajeito-toast--visible');
        setTimeout(() => toast.remove(), 220);
      }, durationMs);
    }

    static getToastIcon(kind) {
      switch (kind) {
        case 'success':
          return AjeitoIcons.checkCircle2(14);
        case 'warning':
          return AjeitoIcons.alertTriangle(14);
        case 'error':
          return AjeitoIcons.alertCircle(14);
        default:
          return AjeitoIcons.info(14);
      }
    }

    destroy() {
      this.hostElement.remove();
    }

    static getIsolatedStylesheet() {
      return composeIsolatedStylesheet();
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/apply-attempts.ts
  // ============================================================================

  const CONFIRMATION_MS = 10 * 60 * 1000;
  const PHASE_ORDER = [
      'queued',
      'delivered',
      'working',
      'done',
      'failed'
  ];
  const APPLY_PHASE_LABELS = {
      sending: 'Enviando',
      queued: 'Na fila',
      delivered: 'Agente recebeu',
      working: 'Aplicando',
      done: 'Concluído',
      failed: 'Falhou',
      uncertain: 'Sem confirmação'
  };
  class ApplyAttempts {
      store;
      serverUrl;
      onChange;
      attempts = [];
      queue = null;
      deadline;
      constructor(store, serverUrl, onChange) {
          this.store = store;
          this.serverUrl = serverUrl;
          this.onChange = onChange;
      }
      get key() {
          return `${this.store.getStorageKey()}:envios`;
      }
      save(attempts = this.attempts) {
          try {
              sessionStorage.setItem(this.key, JSON.stringify(attempts));
              return true;
          } catch  {
              return false;
          }
      }
      restore() {
          try {
              const raw = JSON.parse(sessionStorage.getItem(this.key) || '[]');
              if (Array.isArray(raw)) this.attempts = raw.filter((item)=>item && typeof item.id === 'string');
          } catch  {}
          for (const attempt of this.attempts){
              if (attempt.phase === 'sending') attempt.phase = 'uncertain';
          }
          this.changed();
      }
      changed(attempt) {
          this.save();
          this.onChange(attempt);
          clearTimeout(this.deadline);
          let next = Infinity;
          const now = Date.now();
          for (const item of this.attempts){
              if (item.phase === 'queued') next = Math.min(next, item.expiresAt ?? item.startedAt + CONFIRMATION_MS);
              if (item.phase === 'working' || item.phase === 'delivered') next = Math.min(next, (item.deliveryAt ?? item.startedAt) + CONFIRMATION_MS);
          }
          if (Number.isFinite(next)) {
              this.deadline = setTimeout(()=>{
                  const at = Date.now();
                  for (const item of this.attempts){
                      const until = item.phase === 'queued' ? item.expiresAt ?? item.startedAt + CONFIRMATION_MS : (item.deliveryAt ?? item.startedAt) + CONFIRMATION_MS;
                      if ([
                          'queued',
                          'working',
                          'delivered'
                      ].includes(item.phase) && at >= until) {
                          this.markUncertain(item, 'O prazo de acompanhamento terminou. Você pode recuperar ou copiar o pedido.');
                      }
                  }
              }, Math.max(0, next - now));
          }
      }
      markUncertain(item, message) {
          item.phase = 'uncertain';
          item.message = message;
          this.changed(item);
      }
      handleStatus(event) {
          if (event?.attemptId && event.phase === 'queued' && event.expiresAt && event.expiresAt > Date.now()) {
              this.queue = {
                  attemptId: event.attemptId,
                  expiresAt: event.expiresAt
              };
          } else if (event?.attemptId === this.queue?.attemptId) {
              this.queue = null;
          }
          const item = this.attempts.find((attempt)=>attempt.id === event?.attemptId);
          const phase = event?.phase;
          if (!item || !phase || !PHASE_ORDER.includes(phase)) return false;
          if (event.sessionId && event.sessionId !== item.sessionId) return false;
          if (item.phase === 'done' || item.phase === 'failed') return true;
          if (PHASE_ORDER.indexOf(phase) < PHASE_ORDER.indexOf(item.phase)) return true;
          if (phase === 'queued' && event.expiresAt !== undefined && event.expiresAt <= Date.now()) {
              this.markUncertain(item, 'O prazo da fila terminou.');
              return true;
          }
          if (item.phase === phase && item.message === event.message && item.expiresAt === event.expiresAt) return true;
          item.phase = phase;
          if ((phase === 'delivered' || phase === 'working') && !item.deliveryAt) item.deliveryAt = event.at || Date.now();
          item.message = event.message;
          item.expiresAt = event.expiresAt;
          if (phase === 'done') item.payload = null;
          if (phase !== 'queued' && this.queue?.attemptId === item.id) this.queue = null;
          this.changed(item);
          return true;
      }
      release(id) {
          const item = this.attempts.find((attempt)=>attempt.id === id);
          if (!item) return;
          item.released = true;
          this.changed(item);
      }
      async refresh() {
          const pending = this.attempts.filter((item)=>item.payload && item.phase !== 'failed');
          const ids = pending.map((item)=>item.id);
          if (!ids.length) ids.push('');
          await Promise.all(ids.map(async (id, index)=>{
              try {
                  const response = await fetch(`${this.serverUrl}/apply-status?attemptId=${encodeURIComponent(id)}`, {
                      signal: AbortSignal.timeout(2500)
                  });
                  if (!response.ok) return;
                  const data = await response.json();
                  if (index === 0) this.queue = data.queue ?? null;
                  if (data.status && data.status.attemptId === id) {
                      const item = pending[index];
                      this.handleStatus(data.status);
                      if (item?.payload) this.onChange(item);
                  } else {
                      const item = pending[index];
                      if (item && item.phase !== 'sending' && item.phase !== 'uncertain' && item.phase !== 'done' && item.phase !== 'failed') {
                          this.markUncertain(item, 'O servidor não tem mais o resultado desta tentativa.');
                      }
                  }
              } catch  {}
          }));
          return this.queue?.expiresAt && this.queue.expiresAt > Date.now() ? this.queue : null;
      }
      async submit(draft, replace) {
          if (this.attempts.some((item)=>item.phase === 'sending')) return false;
          const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n)=>n.toString(16).padStart(2, '0')).join('');
          const payload = JSON.parse(JSON.stringify({
              ...draft,
              attemptId: id
          }));
          const item = {
              id,
              payload,
              sessionId: payload.sessionId,
              startedAt: Date.now(),
              phase: 'sending'
          };
          const nextAttempts = [
              item,
              ...this.attempts.filter((entry)=>entry.payload)
          ];
          if (!this.save(nextAttempts)) return false;
          this.attempts = nextAttempts;
          this.store.detachApplyDraft(payload);
          this.changed(item);
          try {
              const url = new URL(`${this.serverUrl}/apply`);
              if (replace) url.searchParams.set('replace', replace);
              const response = await fetch(url, {
                  method: 'POST',
                  headers: {
                      'Content-Type': 'application/json'
                  },
                  body: JSON.stringify(payload),
                  signal: AbortSignal.timeout(2500)
              });
              if (response.ok) {
                  item.acceptedAt = Date.now();
                  this.save();
              }
              if (item.phase === 'done' || item.phase === 'failed') return true;
              if (!response.ok) {
                  if (response.status >= 500) throw new Error('Resposta inconclusiva.');
                  item.phase = 'failed';
                  item.message = response.status === 409 ? 'Já existe outro pedido na fila. Recupere este lote para revisar e confirmar a substituição.' : 'O servidor recusou o envio. Você pode recuperar ou copiar o pedido.';
                  this.changed(item);
                  return true;
              }
              const data = await response.json();
              if (data?.status?.attemptId === id && this.handleStatus(data.status)) return true;
              if (item.phase === 'sending') this.markUncertain(item, 'O servidor aceitou o pedido sem informar o identificador da tentativa.');
          } catch  {
              if (item.phase === 'sending') {
                  this.markUncertain(item, 'A resposta do envio não chegou. O agente pode ter recebido o pedido.');
                  void this.refresh();
              }
          }
          return true;
      }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/apply-plan.ts
  // ============================================================================

  /**
   * Ajeito — Plano de aplicação (montado no cliente, na hora do clique em "Ajeitar código")
   * Resume o `AjeitoPayload` enviado em até 6 itens legíveis: componente, escopo, arquivo:linha, as
   * mudanças ("padding 16→24px, fundo #fff→#111") e quantas instâncias iguais a tela tem. Mostrado no
   * overlay de "aplicando" sem esperar o agente (LLM) responder.
   */



   

  /** Máximo de itens exibidos no plano. */
  const APPLY_PLAN_MAX_ITEMS = 6;
  const MAX_CHANGES_PER_ITEM = 3;

  const PROP_LABELS = {
    backgroundColor: 'fundo',
    color: 'cor',
    borderColor: 'cor da borda',
    fontSize: 'fonte',
    fontWeight: 'peso',
    fontFamily: 'família',
    lineHeight: 'entrelinha',
    letterSpacing: 'espaço entre letras',
    borderRadius: 'raio',
    borderWidth: 'borda',
    opacity: 'opacidade',
    width: 'largura',
    height: 'altura',
    textAlign: 'alinhamento',
  };

  const STATE_LABELS = {
    hover: 'hover',
    focus: 'foco',
    active: 'ativo',
    open: 'aberto',
    disabled: 'desativado',
  };

  function kebab(prop) {
    return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  }

  function toHex(n) {
    return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  }

  /** Valor curto para leitura: `rgb(255, 0, 0)` -> `#ff0000`, espaços colapsados, no máximo 18 caracteres. */
  function compactCssValue(value) {
    let v = String(value ?? '').trim().replace(/\s+/g, ' ');
    const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(v);
    if (rgb) {
      const alpha = rgb[4];
      const a = alpha === undefined ? 1 : alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
      v = `#${toHex(+rgb[1])}${toHex(+rgb[2])}${toHex(+rgb[3])}${a < 1 ? toHex(a * 255) : ''}`;
    }
    if (!v) return '—';
    return v.length > 18 ? `${v.slice(0, 17)}…` : v;
  }

  function describeDiff(prop, diff, statePrefix = '') {
    if (!diff || diff.isPreloaded) return null;
    const before = String(diff.before ?? '');
    const after = String(diff.after ?? '');
    if (before === after) return null;
    const label = `${statePrefix}${PROP_LABELS[prop] || kebab(prop)}`;
    const px = /^(-?[\d.]+)px$/;
    const b = px.exec(before.trim());
    const a = px.exec(after.trim());
    if (b && a) return `${label} ${b[1]}→${a[1]}px`;
    return `${label} ${compactCssValue(before)}→${compactCssValue(after)}`;
  }

  /** Resumo curto das mudanças de um registro (no máximo 3, depois "+N"). */
  function summarizeRecordChanges(rec) {
    const parts = [];
    for (const [prop, diff] of Object.entries(rec.styleDiff || {})) {
      const d = describeDiff(prop, diff);
      if (d) parts.push(d);
    }
    for (const [state, branch] of Object.entries(rec.cascadeDiffs || {})) {
      if (state === 'default' || !branch) continue;
      for (const [prop, diff] of Object.entries(branch)) {
        const d = describeDiff(prop, diff, `${STATE_LABELS[state] || state}: `);
        if (d) parts.push(d);
      }
    }
    if (rec.textDiff?.changed) {
      const text = String(rec.textDiff.current || '').trim().replace(/\s+/g, ' ');
      parts.push(`texto "${text.length > 24 ? `${text.slice(0, 23)}…` : text}"`);
    }
    if (rec.layoutAction?.type === 'reorder-in-parent') parts.push('nova ordem');
    if (parts.length === 0) return 'ajustes visuais';
    const shown = parts.slice(0, MAX_CHANGES_PER_ITEM).join(', ');
    return parts.length > MAX_CHANGES_PER_ITEM ? `${shown} +${parts.length - MAX_CHANGES_PER_ITEM}` : shown;
  }

  function shortFile(rec) {
    const frame = rec.componentStack && rec.componentStack[0];
    if (!frame || !frame.fileName) return null;
    const base = String(frame.fileName).split(/[\\/]/).pop() || String(frame.fileName);
    return frame.lineNumber ? `${base}:${frame.lineNumber}` : base;
  }

  /** Monta o plano a partir do payload enviado (sem DOM, sem rede). */
  function buildApplyPlan(payload, expanded = false) {
    const mods = Array.isArray(payload?.modifications) ? payload.modifications : [];
    const items = (expanded ? mods : mods.slice(0, APPLY_PLAN_MAX_ITEMS)).map((rec) => {
      const frame = rec.componentStack && rec.componentStack[0];
      return {
        component: (frame && frame.componentName) || `<${rec.tagName || 'elemento'}>`,
        scope: resolveEffectiveScope(rec).label,
        file: shortFile(rec),
        changes: summarizeRecordChanges(rec),
        ...(expanded ? { details: describeReviewDetails(rec) } : {}),
      };
    });
    return { items, more: Math.max(0, mods.length - items.length) };
  }

  function describeReviewDetails(rec) {
    const details = [];
    const branches = { ...rec.cascadeDiffs, default: rec.styleDiff };
    for (const [state, diffs] of Object.entries(branches)) {
      for (const [prop, diff] of Object.entries(diffs || {})) {
        if (!diff || diff.isPreloaded || diff.before === diff.after) continue;
        details.push(`${STATE_LABELS[state] || (state === 'default' ? 'Padrão' : state)} · ${PROP_LABELS[prop] || kebab(prop)} · ${diff.before || '—'} → ${diff.after || '—'}`);
      }
    }
    if (rec.textDiff?.changed) details.push(`Padrão · texto · ${rec.textDiff.original} → ${rec.textDiff.current}`);
    if (rec.layoutAction) details.push(`Padrão · posição · ${rec.layoutAction.previousIndex + 1} → ${rec.layoutAction.newIndex + 1}`);
    if (rec.accessibilityCheck?.wcagLevel === 'FAIL') details.push(`Contraste abaixo de AA (${rec.accessibilityCheck.contrastRatio}:1)`);
    if (rec.boundaryContext?.warning) details.push(rec.boundaryContext.warning);
    for (const dimension of [rec.geometryDiff?.width, rec.geometryDiff?.height]) {
      const warning = dimension?.responsiveGuard?.warningNote;
      if (warning) details.push(warning);
    }
    return details;
  }

  /** HTML do plano (tudo escapado: nomes de componente e arquivos vêm da página do usuário). */
  function renderApplyPlanHtml(plan) {
    if (!plan.items.length) return '';
    const lis = plan.items
      .map((it) => {
        const meta = [it.scope, it.file].filter(Boolean).map((m) => escapeHtmlLabel(m)).join(' · ');
        return `<li class="ajeito-apply-plan-item"><div class="ajeito-apply-plan-head"><span class="ajeito-apply-plan-name">${escapeHtmlLabel(
          it.component
        )}</span><span class="ajeito-apply-plan-meta">${meta}</span></div><div class="ajeito-apply-plan-changes">${escapeHtmlLabel(
          it.changes
        )}</div>${it.details?.length ? `<details><summary>Ver mudanças</summary><ul>${it.details.map((detail) => `<li>${escapeHtmlLabel(detail)}</li>`).join('')}</ul></details>` : ''}</li>`;
      })
      .join('');
    const more = plan.more > 0 ? `<li class="ajeito-apply-plan-more">e mais ${plan.more}</li>` : '';
    return lis + more;
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/topbar-bridge.ts
  // ============================================================================

  const SELECT_ELEMENT_HINT = 'Clique em um elemento ou abra Camadas (Alt+L) para selecioná-lo.';
  class TopBarBridge {
      uiLayer;
      store;
      callbacks;
      barEl;
      statusEl;
      moreEl;
      dialog;
      dialogTrigger = '';
      editModeEnabled = true;
      layersOpen = false;
      multiSelectEnabled = false;
      sseConnected = false;
      agentListeners = null;
      agentMessage = '';
      hasSelection = false;
      submitting = false;
      checkingQueue = false;
      applyLocked = false;
      tracker;
      constructor(uiLayer, store, callbacks, serverUrl = 'http://localhost:4747') {
          this.uiLayer = uiLayer;
          this.store = store;
          this.callbacks = callbacks;
          this.statusEl = document.createElement('div');
          this.statusEl.className = 'ajeito-send-status';
          this.barEl = document.createElement('div');
          this.barEl.className = 'ajeito-topbar';
          this.barEl.setAttribute('role', 'toolbar');
          this.barEl.setAttribute('aria-label', 'Ajeito');
          this.moreEl = document.createElement('div');
          this.moreEl.className = 'ajeito-send-more';
          this.moreEl.id = 'ajeito-more-actions';
          this.moreEl.hidden = true;
          this.dialog = document.createElement('dialog');
          this.dialog.className = 'ajeito-send-dialog';
          this.dialog.setAttribute('aria-labelledby', 'ajeito-send-dialog-title');
          this.dialog.setAttribute('data-ajeito-scroll', 'true');
          this.dialog.addEventListener('close', ()=>this.focusControl(this.dialogTrigger));
          this.uiLayer.append(this.statusEl, this.barEl, this.moreEl, this.dialog);
          this.tracker = new ApplyAttempts(this.store, serverUrl, (attempt)=>{
              this.render();
              if (attempt && (!this.submitting || attempt.phase === 'done' || attempt.phase === 'failed')) {
                  this.callbacks.onApplyChange?.(attempt);
              }
          });
          this.store.onChange(()=>this.render());
          window.visualViewport?.addEventListener('resize', ()=>this.positionToolbar());
          window.visualViewport?.addEventListener('scroll', ()=>this.positionToolbar());
          this.positionToolbar();
          this.render();
      }
      positionToolbar() {
          const viewport = window.visualViewport;
          if (!viewport) return;
          const center = viewport.offsetLeft + viewport.width / 2;
          const offset = window.innerHeight - viewport.offsetTop - viewport.height;
          const touch = window.matchMedia?.('(any-pointer: coarse)').matches;
          const compact = viewport.width <= (touch ? 920 : 640);
          this.barEl.classList.toggle('ajeito-toolbar-compact', compact);
          this.moreEl.classList.toggle('ajeito-toolbar-compact', compact);
          for (const [el, bottom] of [
              [
                  this.barEl,
                  12
              ],
              [
                  this.statusEl,
                  62
              ],
              [
                  this.moreEl,
                  116
              ]
          ]){
              el.style.left = `${center}px`;
              el.style.bottom = `${bottom + Math.max(0, offset)}px`;
              el.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
          }
      }
      restoreAttempts() {
          this.tracker.restore();
          if (this.sseConnected) void this.tracker.refresh();
      }
      handleApplyStatus(event) {
          if (this.tracker.handleStatus(event)) return;
          if (!event?.attemptId && (event?.phase === 'done' || event?.phase === 'failed') && event.message) {
              this.setAgentStatus(event.message);
          }
      }
      ownsAttempt(id) {
          return this.tracker.attempts.some((attempt)=>attempt.id === id);
      }
      releaseApply(id) {
          this.tracker.release(id);
      }
      isEditMode() {
          return this.editModeEnabled;
      }
      isMultiSelectMode() {
          return this.editModeEnabled && this.multiSelectEnabled;
      }
      setLayersOpen(open) {
          this.layersOpen = open;
          this.barEl.querySelector('#ajeito-btn-layers')?.setAttribute('aria-pressed', String(open));
      }
      setHasSelection(selected) {
          if (selected === this.hasSelection) return;
          this.hasSelection = selected;
          this.renderStatus();
      }
      setSSEStatus(connected) {
          this.sseConnected = connected;
          if (!connected) this.agentListeners = null;
          else void this.tracker.refresh();
          this.syncConnection();
      }
      setAgentListeners(count) {
          this.agentListeners = count;
          this.syncConnection();
      }
      syncConnection() {
          const brand = this.barEl.querySelector('#ajeito-sse-status');
          brand?.classList.toggle('ajeito-sse-pill--connected', this.sseConnected);
          brand?.classList.toggle('ajeito-sse-pill--idle', this.agentListeners === 0);
          this.renderStatus();
      }
      setApplyLocked(locked) {
          this.applyLocked = locked;
      }
      isApplyLocked() {
          return this.applyLocked;
      }
      canShowApplyOverlay() {
          return !this.dialog.open && this.moreEl.hidden && !this.submitting && !this.checkingQueue;
      }
      setAgentStatus(msg) {
          this.agentMessage = msg || '';
          this.renderStatus();
      }
      dismissInner() {
          if (this.dialog.open) {
              this.dialog.close();
              return true;
          }
          if (!this.moreEl.hidden) {
              this.toggleMore(false);
              return true;
          }
          return false;
      }
      renderStatus() {
          const attempt = this.tracker.attempts[0];
          const connection = !this.sseConnected ? 'Servidor desconectado' : this.agentListeners === 0 ? 'Agente fora de escuta' : '';
          const empty = this.store.getModificationCount() === 0;
          const hint = this.editModeEnabled && empty && !attempt ? this.hasSelection ? 'Edite uma cor ou um texto para habilitar o envio.' : `${SELECT_ELEMENT_HINT} Faça um ajuste para enviar.` : '';
          const phase = attempt ? APPLY_PHASE_LABELS[attempt.phase] : '';
          const next = `<span role="status">${[
              phase,
              connection,
              this.agentMessage && !attempt ? this.agentMessage : '',
              hint
          ].filter(Boolean).map(escapeHtmlLabel).join(' · ')}</span>
        ${this.tracker.attempts.length ? '<button type="button" class="ajeito-btn" id="ajeito-apply-history">Envios</button>' : ''}`;
          if (this.statusEl.dataset.content === next) return;
          const hadFocus = this.getActive()?.id === 'ajeito-apply-history';
          this.statusEl.dataset.content = next;
          this.statusEl.innerHTML = next;
          this.statusEl.querySelector('#ajeito-apply-history')?.addEventListener('click', ()=>this.showHistory());
          if (hadFocus) this.focusControl('ajeito-apply-history');
      }
      render() {
          this.editModeEnabled = this.store.isEditMode();
          const count = this.store.getModificationCount();
          const active = this.getActive();
          const focusId = active && this.barEl.contains(active) ? active.id : '';
          const noteSelection = active instanceof HTMLInputElement ? [
              active.selectionStart,
              active.selectionEnd
          ] : null;
          this.barEl.innerHTML = `
        <span class="ajeito-topbar-brand" id="ajeito-sse-status" aria-hidden="true">${AjeitoIcons.sparkles(16)}<span class="ajeito-sse-dot"></span></span>
        <div class="ajeito-topbar-group" role="group" aria-label="Modo">
          <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode" aria-pressed="${this.editModeEnabled}">Editar</button>
          <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode-interact" aria-pressed="${!this.editModeEnabled}">Interagir</button>
        </div>
        ${this.iconButton('layers', 'Camadas', AjeitoIcons.layers(16), `aria-pressed="${this.layersOpen}"`)}
        ${this.editModeEnabled ? `<button type="button" class="ajeito-btn" id="ajeito-btn-multi-select" aria-label="Selecionar vários elementos"
            aria-pressed="${this.multiSelectEnabled}">Selecionar vários</button>` : ''}
        <div class="ajeito-topbar-group ajeito-topbar-secondary">${this.secondaryButtons()}</div>
        <input type="text" class="ajeito-notes-input ajeito-topbar-secondary" id="ajeito-input-notes" placeholder="Nota para o agente"
          aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
        <button type="button" class="ajeito-btn" id="ajeito-btn-more" aria-expanded="${!this.moreEl.hidden}" aria-controls="ajeito-more-actions">Mais</button>
        <button type="button" class="ajeito-btn ajeito-badge-counter" id="ajeito-btn-review" aria-label="Revisar alterações (${count})"
          title="Revisar alterações" aria-disabled="${count === 0}">${count}</button>
        <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-btn--primary ajeito-topbar-apply" id="ajeito-btn-apply"
          aria-disabled="${count === 0 || this.submitting}" aria-busy="${this.submitting}">Ajeitar código</button>`;
          this.bindSecondary(this.barEl);
          this.onClick('mode', ()=>this.setMode(true));
          this.onClick('mode-interact', ()=>this.setMode(false));
          this.onClick('layers', ()=>this.callbacks.onToggleLayers?.());
          this.onClick('multi-select', ()=>{
              this.multiSelectEnabled = !this.multiSelectEnabled;
              this.barEl.querySelector('#ajeito-btn-multi-select')?.setAttribute('aria-pressed', String(this.multiSelectEnabled));
          });
          this.onClick('more', ()=>this.toggleMore(this.moreEl.hidden));
          this.onClick('review', ()=>this.requestReview(true));
          this.onClick('apply', ()=>this.requestReview(false));
          this.syncConnection();
          const next = this.focusControl(focusId);
          if (next instanceof HTMLInputElement && noteSelection) next.setSelectionRange(noteSelection[0], noteSelection[1]);
      }
      iconButton(id, label, icon, attrs = '', prefix = '') {
          return `<button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-${prefix}${id}"
        aria-label="${label}" title="${label}" ${attrs}>${icon}</button>`;
      }
      secondaryButtons(prefix = '') {
          const snap = this.store.getDesignFidelity() === 'snap-to-system';
          const undo = this.store.canUndo();
          const redo = this.store.canRedo();
          const clear = undo || redo || this.store.getModificationCount() > 0;
          const rows = [
              [
                  'fidelity',
                  'Encaixar no grid 4/8 px',
                  AjeitoIcons.magnet(16),
                  `aria-pressed="${snap}"`
              ],
              [
                  'parent',
                  'Selecionar elemento pai',
                  AjeitoIcons.cornerLeftUp(16),
                  ''
              ],
              [
                  'undo',
                  'Desfazer',
                  AjeitoIcons.rotateCcw(16),
                  undo ? '' : 'disabled'
              ],
              [
                  'redo',
                  'Refazer',
                  AjeitoIcons.rotateCw(16),
                  redo ? '' : 'disabled'
              ],
              [
                  'clear',
                  'Descartar alterações',
                  AjeitoIcons.trash2(16),
                  `aria-disabled="${!clear}"`
              ]
          ];
          return rows.map(([id, label, icon, attrs])=>prefix ? `<button type="button" class="ajeito-btn" id="ajeito-btn-${prefix}${id}" ${attrs}>${label}</button>` : this.iconButton(id, label, icon, attrs)).join('');
      }
      onClick(id, listener, root = this.barEl) {
          root.querySelector(`#ajeito-btn-${id}`)?.addEventListener('click', listener);
      }
      bindSecondary(root, prefix = '') {
          const bind = (id, fn)=>this.onClick(prefix + id, fn, root);
          bind('fidelity', ()=>{
              const snap = this.store.getDesignFidelity() === 'snap-to-system';
              this.store.setDesignFidelity(snap ? 'exact-pixel' : 'snap-to-system');
              root.querySelector(`#ajeito-btn-${prefix}fidelity`)?.setAttribute('aria-pressed', String(!snap));
          });
          bind('parent', ()=>this.callbacks.onSelectParent());
          bind('undo', ()=>{
              this.callbacks.onUndo();
              if (prefix) this.toggleMore(false);
          });
          bind('redo', ()=>{
              this.callbacks.onRedo();
              if (prefix) this.toggleMore(false);
          });
          bind('clear', ()=>this.confirmDiscard(`ajeito-btn-${prefix}clear`));
          const notes = root.querySelector(`#ajeito-input-${prefix}notes`);
          notes?.addEventListener('input', ()=>this.store.setUserNotes(notes.value));
      }
      getActive() {
          return this.uiLayer.getRootNode().activeElement;
      }
      focusControl(id) {
          if (!id) return null;
          const control = this.uiLayer.querySelector(`#${id}`);
          if (!control || control instanceof HTMLButtonElement && control.disabled || !control.getClientRects().length) return null;
          control.focus({
              preventScroll: true
          });
          return control;
      }
      setMode(enabled) {
          if (this.editModeEnabled === enabled) return;
          if (!enabled) this.multiSelectEnabled = false;
          this.store.setEditMode(enabled);
          this.callbacks.onToggleEditMode(enabled);
      }
      toggleMore(open) {
          this.moreEl.hidden = !open;
          this.barEl.querySelector('#ajeito-btn-more')?.setAttribute('aria-expanded', String(open));
          if (!open) {
              this.render();
              this.focusControl('ajeito-btn-more');
              return;
          }
          this.moreEl.innerHTML = `
        <div class="ajeito-compact-actions">
          <input type="text" class="ajeito-notes-input" id="ajeito-input-more-notes" placeholder="Nota para o agente"
            aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
          ${this.secondaryButtons('more-')}
        </div>
        <button type="button" class="ajeito-btn" id="ajeito-btn-shortcuts">Ações e atalhos</button>
        <button type="button" class="ajeito-btn" id="ajeito-btn-more-close">Fechar</button>`;
          this.bindSecondary(this.moreEl, 'more-');
          this.onClick('more-close', ()=>this.toggleMore(false), this.moreEl);
          this.onClick('shortcuts', ()=>{
              this.toggleMore(false);
              this.showDialog('Ações e atalhos', `<ul>
          <li>Alt+L abre ou fecha Camadas. Use setas para navegar e Enter ou Espaço para selecionar.</li>
          <li>Selecionar vários permite adicionar ou remover itens no canvas e em Camadas. Shift+clique e Shift+Enter em Camadas também funcionam.</li>
          <li>Duplo clique edita texto. Enter confirma e Esc cancela.</li>
          <li>No canvas, Shift+Enter seleciona o pai, Enter seleciona o filho e as setas ajustam a posição.</li>
          <li>Ctrl+Z ou Cmd+Z desfaz. Adicione Shift para refazer.</li>
        </ul>`, 'ajeito-btn-more');
          }, this.moreEl);
          const first = this.moreEl.querySelector('#ajeito-input-more-notes');
          (first?.getClientRects().length ? first : this.moreEl.querySelector('#ajeito-btn-shortcuts'))?.focus();
      }
      showDialog(title, body, trigger) {
          this.dialogTrigger = trigger;
          this.dialog.innerHTML = `<h2 id="ajeito-send-dialog-title">${escapeHtmlLabel(title)}</h2>${body}
        <button type="button" class="ajeito-btn" data-close>Cancelar</button>`;
          this.dialog.querySelector('[data-close]')?.addEventListener('click', ()=>this.dialog.close());
          if (!this.dialog.open) this.dialog.showModal();
          this.dialog.querySelector('[data-close]')?.focus();
      }
      confirmDiscard(trigger) {
          const count = this.store.getModificationCount();
          if (!count && !this.store.canUndo() && !this.store.canRedo()) return;
          const pending = this.tracker.attempts.some((item)=>item.payload && item.phase !== 'failed');
          this.showDialog('Descartar alterações', `<p>Descartar o rascunho de ${count} ${count === 1 ? 'elemento' : 'elementos'}?</p>
        ${pending ? '<p>O envio em curso continua no agente.</p>' : ''}
        <button type="button" class="ajeito-btn" data-confirm>Descartar alterações</button>`, trigger);
          this.dialog.querySelector('[data-confirm]')?.addEventListener('click', ()=>{
              this.dialog.close();
              if (this.callbacks.onClearSession) this.callbacks.onClearSession();
              else this.store.clearSession(true);
          });
      }
      requestReview(explicit) {
          if (this.submitting || this.checkingQueue || this.applyLocked || !this.store.getModificationCount()) return;
          const payload = structuredClone(this.store.buildPayload());
          if (!payload.modifications.length) return;
          if (explicit || payload.modifications.some((mod)=>mod.targetScope !== 'instance-only')) {
              const queue = this.tracker.queue;
              this.review(payload, explicit ? 'ajeito-btn-review' : 'ajeito-btn-apply', queue && queue.expiresAt > Date.now() ? queue : undefined);
          } else {
              void this.confirmSend(payload, 'ajeito-btn-apply');
          }
      }
      fingerprint(payload) {
          const { timestamp: _timestamp, ...changes } = payload;
          return JSON.stringify(changes);
      }
      review(payload, trigger, queue, updated = false) {
          const plan = buildApplyPlan(payload, true);
          this.showDialog('Revisar alterações', `
        ${updated ? '<p role="status">O rascunho mudou. Confira a versão atual.</p>' : ''}
        ${queue ? '<p>Já existe um pedido na fila. Enviar este lote substitui o pedido que aguarda o agente.</p>' : ''}
        <p>${plan.items.length} ${plan.items.length === 1 ? 'elemento com alterações' : 'elementos com alterações'}</p>
        ${payload.userNotes ? `<p>Nota para o agente · ${escapeHtmlLabel(payload.userNotes)}</p>` : ''}
        ${plan.items.length > 1 ? '<button type="button" class="ajeito-btn" data-expand>Mostrar todos os detalhes</button>' : ''}
        <ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(plan)}</ul>
        <button type="button" class="ajeito-btn ajeito-btn--primary" data-confirm>${queue ? 'Substituir e enviar' : 'Confirmar envio'}</button>`, trigger);
          this.dialog.querySelector('[data-confirm]')?.addEventListener('click', ()=>void this.confirmSend(payload, trigger, queue));
          this.dialog.querySelector('[data-expand]')?.addEventListener('click', ()=>{
              for (const details of this.dialog.querySelectorAll('details'))details.open = true;
          });
      }
      async confirmSend(reviewed, trigger, replacement) {
          if (this.submitting || this.checkingQueue) return;
          this.checkingQueue = true;
          const dialogWasOpen = this.dialog.open;
          const queue = await this.tracker.refresh();
          this.checkingQueue = false;
          if (dialogWasOpen && !this.dialog.open) return;
          const current = structuredClone(this.store.buildPayload());
          if (!current.modifications.length) {
              if (this.dialog.open) this.dialog.close();
              return;
          }
          const changed = this.fingerprint(reviewed) !== this.fingerprint(current);
          if (changed || queue && queue.attemptId !== replacement?.attemptId) {
              this.review(current, trigger, queue ?? undefined, changed);
              return;
          }
          if (this.dialog.open) this.dialog.close();
          const alerts = this.store.countContrastAlerts(current);
          if (alerts) this.callbacks.onToast(`Contraste abaixo de AA em ${alerts} ${alerts === 1 ? 'elemento' : 'elementos'}.`, 'warning', 4000);
          this.submitting = true;
          this.render();
          try {
              if (!await this.tracker.submit(current, replacement?.attemptId)) {
                  this.callbacks.onToast('O navegador não conseguiu guardar uma cópia recuperável do pedido.', 'error');
                  this.showCopy(current, trigger);
              }
          } finally{
              this.submitting = false;
              this.render();
              const latest = this.tracker.attempts[0];
              if (latest) this.callbacks.onApplyChange?.(latest);
          }
      }
      submitPayloadToAgent() {
          this.requestReview(false);
      }
      showHistory() {
          const trigger = 'ajeito-apply-history';
          this.showDialog('Envios', this.tracker.attempts.map((item, i)=>`<section class="ajeito-send-entry">
        <h3>${APPLY_PHASE_LABELS[item.phase]} · ${escapeHtmlLabel(new Date(item.startedAt).toLocaleTimeString('pt-BR'))}</h3>
        ${item.message ? `<p>${escapeHtmlLabel(item.message)}</p>` : ''}
        ${item.expiresAt ? `<p>Fila até ${escapeHtmlLabel(new Date(item.expiresAt).toLocaleTimeString('pt-BR'))}</p>` : ''}
        ${item.payload ? `<button type="button" class="ajeito-btn" data-copy="${i}">Copiar alterações</button>
          ${[
                  'uncertain',
                  'failed'
              ].includes(item.phase) ? `<button type="button" class="ajeito-btn" data-recover="${i}">Recuperar alterações</button>` : ''}
          <details><summary>Ver alterações</summary><ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(buildApplyPlan(item.payload, true))}</ul></details>` : ''}
        </section>`).join(''), trigger);
          const snapshots = [
              ...this.tracker.attempts
          ];
          for (const button of this.dialog.querySelectorAll('[data-copy], [data-recover]')){
              const item = snapshots[Number(button.dataset.copy ?? button.dataset.recover)];
              button.addEventListener('click', ()=>{
                  if (!item.payload) return;
                  if (button.dataset.copy !== undefined) void this.copy(item.payload, trigger);
                  else {
                      const result = this.store.recoverApplyDraft(item.payload);
                      this.dialog.close();
                      this.callbacks.onToast(result.skipped ? 'Os ajustes mais recentes foram preservados. O lote original segue disponível em Envios.' : 'Alterações recuperadas no rascunho.', 'info', 5000);
                  }
              });
          }
      }
      copyText(payload) {
          return [
              'Aplique este payload do Ajeito no código-fonte.',
              '```json',
              JSON.stringify(payload, null, 2),
              '```'
          ].join('\n');
      }
      async copy(payload, trigger) {
          try {
              await navigator.clipboard.writeText(this.copyText(payload));
              this.callbacks.onToast('Alterações copiadas.', 'success');
          } catch  {
              this.showCopy(payload, trigger);
          }
      }
      showCopy(payload, trigger) {
          this.showDialog('Copiar alterações', '<p>Selecione o texto abaixo e use Ctrl+C ou Cmd+C.</p><textarea readonly aria-label="Alterações para copiar"></textarea>', trigger);
          const text = this.dialog.querySelector('textarea');
          if (!text) return;
          text.value = this.copyText(payload);
          text.focus();
          text.select();
      }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/gizmo-handles.ts
  // ============================================================================

  /**
   * Ajeito — Gizmo Handles Internos (Demanda 5 — Pós-MVP: Figma Canvas Pro)
   * Renderiza dentro da caixa do elemento selecionado:
   * 1. 4 Alças Circulares Internas de Border Radius (nos cantos internos, puxando na diagonal).
   * 2. 4 Barras Internas Violetas de Padding (top, right, bottom, left) com overlay sombreado
   *    mostrando a área real de respiro interno durante o arraste.
   */





  const CORNER_CONFIGS = {
    nw: { cssProp: 'borderTopLeftRadius', twPrefix: 'rounded-tl', label: 'sup. esq.' },
    ne: { cssProp: 'borderTopRightRadius', twPrefix: 'rounded-tr', label: 'sup. dir.' },
    se: { cssProp: 'borderBottomRightRadius', twPrefix: 'rounded-br', label: 'inf. dir.' },
    sw: { cssProp: 'borderBottomLeftRadius', twPrefix: 'rounded-bl', label: 'inf. esq.' },
  };

  /** Rótulos pt-BR dos lados de padding (tooltips e pílula de valor). */
  const PADDING_SIDE_LABELS = {
    top: 'superior',
    right: 'direita',
    bottom: 'inferior',
    left: 'esquerda',
  };

  const TAILWIND_RADIUS_MAP = {
    0: 'rounded-none',
    2: 'rounded-sm',
    4: 'rounded',
    6: 'rounded-md',
    8: 'rounded-lg',
    12: 'rounded-xl',
    16: 'rounded-2xl',
    24: 'rounded-3xl',
    9999: 'rounded-full',
  };

  function getCornerTailwindIntent(twPrefix, px) {
    const map = {
      0: `${twPrefix}-none`,
      2: `${twPrefix}-sm`,
      4: `${twPrefix}`,
      6: `${twPrefix}-md`,
      8: `${twPrefix}-lg`,
      12: `${twPrefix}-xl`,
      16: `${twPrefix}-2xl`,
      24: `${twPrefix}-3xl`,
    };
    if (px >= 48 || px >= 9990) return `${twPrefix}-full`;
    if (map[px]) return map[px];
    return `${twPrefix}-[${px}px]`;
  }

  /**
   * Lê um border-radius computado em px. O computed preserva porcentagem (`50%` em avatares/pílulas):
   * `parseFloat('50%')` daria 50px mesmo num elemento de 200px (raio real = 100px). Porcentagem é
   * resolvida contra o menor lado da caixa (o raio efetivo é limitado a metade dele de qualquer forma).
   */
  function parseRadiusPx(raw, rect) {
    const token = String(raw || '0').trim().split(/\s+/)[0];
    const n = parseFloat(token) || 0;
    if (token.endsWith('%')) return (n / 100) * Math.min(rect.width, rect.height);
    return n;
  }

  /** Degraus clássicos de radius do modo "Encaixar no grid" (acima de 32px, múltiplos de 8). */
  const RADIUS_SNAP_STEPS = [0, 2, 4, 6, 8, 12, 16, 24, 32];

  function snapRadiusToScale(px) {
    if (px > 32) return Math.round(px / 8) * 8;
    let best = RADIUS_SNAP_STEPS[0];
    for (const step of RADIUS_SNAP_STEPS) {
      if (Math.abs(step - px) < Math.abs(best - px)) best = step;
    }
    return best;
  }

  class GizmoHandles {
    overlayLayer;
    store;
    onAfterChange;

    containerEl;
    paddingShadeEl;
    tooltipPill;

    radiusDots;
    paddingBars;

    selectedElement = null;
    isDraggingGizmo = false;

    constructor(overlayLayer, store, onAfterChange) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onAfterChange = onAfterChange;

      this.containerEl = document.createElement('div');
      this.containerEl.className = 'ajeito-gizmo-layer';

      this.paddingShadeEl = document.createElement('div');
      this.paddingShadeEl.className = 'ajeito-padding-shade';
      this.containerEl.appendChild(this.paddingShadeEl);

      this.tooltipPill = document.createElement('div');
      this.tooltipPill.className = 'ajeito-gizmo-pill';
      this.containerEl.appendChild(this.tooltipPill);

      this.radiusDots = {
        nw: this.createRadiusDot('nw'),
        ne: this.createRadiusDot('ne'),
        se: this.createRadiusDot('se'),
        sw: this.createRadiusDot('sw'),
      };

      this.paddingBars = {
        top: this.createPaddingBar('top'),
        right: this.createPaddingBar('right'),
        bottom: this.createPaddingBar('bottom'),
        left: this.createPaddingBar('left'),
      };

      this.overlayLayer.appendChild(this.containerEl);

      let syncPending = false;
      const scheduleSync = () => {
        if (!this.selectedElement || syncPending) return;
        syncPending = true;
        requestAnimationFrame(() => {
          syncPending = false;
          this.syncPositions();
        });
      };
      // A captura inclui a rolagem de contêineres internos.
      window.addEventListener('scroll', scheduleSync, { capture: true, passive: true });
      window.addEventListener('resize', scheduleSync);
    }

    setSelectedElement(el) {
      this.selectedElement = el;
      this.syncPositions();
    }

    syncPositions() {
      const el = this.selectedElement;
      if (!el || !document.body.contains(el)) {
        this.containerEl.style.display = 'none';
        return;
      }

      const rect = el.getBoundingClientRect();
      // Só exibe alças internas de radius e padding se o elemento tiver tamanho suficiente (>= 44x32)
      if (rect.width < 44 || rect.height < 32) {
        this.containerEl.style.display = 'none';
        return;
      }

      // Guarda de overflow-hidden / clipping: se o elemento estiver totalmente fora de um container ancestral
      // com overflow: hidden / auto / scroll / clip, oculta o container de alças
      const clipParent = this.findClippingAncestor(el);
      let parentRect = null;
      if (clipParent) {
        parentRect = clipParent.getBoundingClientRect();
        if (
          rect.bottom <= parentRect.top ||
          rect.top >= parentRect.bottom ||
          rect.right <= parentRect.left ||
          rect.left >= parentRect.right
        ) {
          this.containerEl.style.display = 'none';
          return;
        }
      }

      this.containerEl.style.display = 'block';
      this.containerEl.style.top = `${rect.top}px`;
      this.containerEl.style.left = `${rect.left}px`;
      this.containerEl.style.width = `${rect.width}px`;
      this.containerEl.style.height = `${rect.height}px`;

      const computed = window.getComputedStyle(el);

      const maxRadius = Math.floor(Math.min(rect.width, rect.height) / 2);
      const getCornerRadius = (corner) => {
        const cfg = CORNER_CONFIGS[corner];
        const val = parseRadiusPx((computed)[cfg.cssProp] || computed.borderRadius, rect);
        return Math.min(Math.round(val), maxRadius);
      };

      const rNW = getCornerRadius('nw');
      const rNE = getCornerRadius('ne');
      const rSE = getCornerRadius('se');
      const rSW = getCornerRadius('sw');

      // Desacoplamento de cantos: calcula insets individuais para cada canto
      const maxInset = Math.max(8, Math.floor(Math.min(rect.width, rect.height) / 2) - 2);
      const insetNW = Math.max(8, Math.min(maxInset, rNW + 8));
      const insetNE = Math.max(8, Math.min(maxInset, rNE + 8));
      const insetSE = Math.max(8, Math.min(maxInset, rSE + 8));
      const insetSW = Math.max(8, Math.min(maxInset, rSW + 8));

      // Posiciona as 4 bolinhas internas de Border Radius
      this.positionDot(this.radiusDots.nw, insetNW, insetNW);
      this.positionDot(this.radiusDots.ne, rect.width - insetNE, insetNE);
      this.positionDot(this.radiusDots.se, rect.width - insetSE, rect.height - insetSE);
      this.positionDot(this.radiusDots.sw, insetSW, rect.height - insetSW);

      // Guarda de overflow-hidden das alças: oculta dots específicos que caírem fora do clipping do pai
      if (parentRect) {
        this.guardDotOverflow(this.radiusDots.nw, rect.left + insetNW, rect.top + insetNW, parentRect);
        this.guardDotOverflow(this.radiusDots.ne, rect.left + rect.width - insetNE, rect.top + insetNE, parentRect);
        this.guardDotOverflow(this.radiusDots.se, rect.left + rect.width - insetSE, rect.top + rect.height - insetSE, parentRect);
        this.guardDotOverflow(this.radiusDots.sw, rect.left + insetSW, rect.top + rect.height - insetSW, parentRect);
      } else {
        this.radiusDots.nw.style.display = 'block';
        this.radiusDots.ne.style.display = 'block';
        this.radiusDots.se.style.display = 'block';
        this.radiusDots.sw.style.display = 'block';
      }

      // Sinaliza visualmente se há cantos desacoplados
      const isDecoupled = !(rNW === rNE && rNE === rSE && rSE === rSW);
      this.radiusDots.nw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNW !== rNE);
      this.radiusDots.ne.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNE !== rSE);
      this.radiusDots.se.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSE !== rSW);
      this.radiusDots.sw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSW !== rNW);

      // Posiciona as 4 barras internas de Padding
      const pt = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingTop || '0') || 6));
      const pr = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingRight || '0') || 6));
      const pb = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingBottom || '0') || 6));
      const pl = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingLeft || '0') || 6));

      Object.assign(this.paddingBars.top.style, {
        top: `${Math.round(pt)}px`,
        left: '50%',
        transform: 'translateX(-50%)',
      });
      Object.assign(this.paddingBars.bottom.style, {
        bottom: `${Math.round(pb)}px`,
        left: '50%',
        transform: 'translateX(-50%)',
      });
      Object.assign(this.paddingBars.left.style, {
        left: `${Math.round(pl)}px`,
        top: '50%',
        transform: 'translateY(-50%)',
      });
      Object.assign(this.paddingBars.right.style, {
        right: `${Math.round(pr)}px`,
        top: '50%',
        transform: 'translateY(-50%)',
      });
    }

    findClippingAncestor(el) {
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          try {
            const style = window.getComputedStyle(parent);
            const overflow = (style.overflow || '') + (style.overflowX || '') + (style.overflowY || '');
            if (/(hidden|auto|scroll|clip)/.test(overflow)) {
              return parent;
            }
          } catch {}
        }
        parent = parent.parentElement;
      }
      return null;
    }

    guardDotOverflow(dot, dotAbsX, dotAbsY, parentRect) {
      if (
        dotAbsX < parentRect.left ||
        dotAbsX > parentRect.right ||
        dotAbsY < parentRect.top ||
        dotAbsY > parentRect.bottom
      ) {
        dot.style.display = 'none';
      } else {
        dot.style.display = 'block';
      }
    }

    positionDot(dot, x, y) {
      dot.style.left = `${Math.round(x - 4.5)}px`;
      dot.style.top = `${Math.round(y - 4.5)}px`;
    }

    createRadiusDot(corner) {
      const dot = document.createElement('div');
      dot.className = `ajeito-radius-dot ajeito-radius-dot--${corner}`;
      dot.dataset.corner = corner;
      dot.title = `Raio · arraste para ajustar (Alt: só o canto ${CORNER_CONFIGS[corner].label} · Shift: livre)`;
      bindDragStart(dot, (e) => this.startRadiusDrag(e, corner));
      this.containerEl.appendChild(dot);
      return dot;
    }

    createPaddingBar(side) {
      const bar = document.createElement('div');
      const isHorizontal = side === 'top' || side === 'bottom';
      bar.className = `ajeito-padding-bar ajeito-padding-bar--${isHorizontal ? 'h' : 'v'}`;
      bar.title = `Padding ${PADDING_SIDE_LABELS[side]} · arraste para ajustar (Alt: simétrico · Alt+Shift: 4 lados · Shift: livre)`;
      bindDragStart(bar, (e) => this.startPaddingDrag(e, side));
      this.containerEl.appendChild(bar);
      return bar;
    }

    startRadiusDrag(e, corner) {
      const el = this.selectedElement;
      if (!el || this.isDraggingGizmo) return;
      e.preventDefault();
      e.stopPropagation();

      this.isDraggingGizmo = true;
      const startX = e.clientX;
      const startY = e.clientY;
      const computed = window.getComputedStyle(el);
      const cornerCfg = CORNER_CONFIGS[corner];

      // Guarda de overflow-hidden: ao aplicar border-radius em container com filhos,
      // se overflow for visible, ativa overflow: hidden para evitar vazamento nos cantos
      // O overflow:hidden só é aplicado/registrado no primeiro movimento que de fato muda o raio:
      // um clique solto na alça não pode gravar modificação nenhuma (nem recortar sombras/dropdowns).
      const needsOverflowGuard =
        !!el.children && el.children.length > 0 && computed.overflow === 'visible';
      let overflowGuarded = false;

      const startRect = el.getBoundingClientRect();
      const startCornerRadius = parseRadiusPx((computed)[cornerCfg.cssProp], startRect);
      const startGlobalRadius = parseRadiusPx(computed.borderRadius, startRect);

      this.tooltipPill.style.display = 'block';

      const onMove = (moveEvt) => {
        const isAlt = moveEvt.altKey || e.altKey;
        const startRadius = isAlt
          ? (startCornerRadius || startGlobalRadius)
          : startGlobalRadius;

        const dx = (moveEvt.clientX - startX) * (corner.includes('w') ? 1 : -1);
        const dy = (moveEvt.clientY - startY) * (corner.includes('n') ? 1 : -1);
        const delta = Math.round((dx + dy) / 2);

        const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
        let nextRadius = Math.max(0, Math.round(startRadius + delta));
        if (!isExact) {
          // Snap nos degraus clássicos de radius (0, 2, 4, 6, 8, 12, 16, 24, 32)
          nextRadius = snapRadiusToScale(nextRadius);
        }

        // Guarda de overflow-hidden: só ao haver mudança efetiva de raio
        if (needsOverflowGuard && !overflowGuarded && nextRadius !== Math.round(startRadius)) {
          el.style.overflow = 'hidden';
          this.store.recordStyleChange(el, 'overflow', 'hidden', {
            actionType: 'style-changed',
            tailwindIntent: 'overflow-hidden',
          });
          overflowGuarded = true;
        }

        const guardBadge = overflowGuarded ? ' [overflow-hidden]' : '';

        // Desacoplamento de cantos individuais segurando Alt (nw, ne, se, sw)
        if (isAlt) {
          const twIntent = getCornerTailwindIntent(cornerCfg.twPrefix, nextRadius);

          this.store.recordStyleChange(el, cornerCfg.cssProp, `${nextRadius}px`, {
            actionType: 'corner-radius-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });

          this.tooltipPill.textContent = `Raio (${cornerCfg.label}): ${nextRadius}px (${twIntent})${guardBadge}`;
        } else {
          const twIntent =
            TAILWIND_RADIUS_MAP[nextRadius] ||
            (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);

          this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
            actionType: 'corner-radius-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });

          this.tooltipPill.textContent = `Raio: ${nextRadius}px (${twIntent})${guardBadge}`;
        }

        this.syncPositions();
        this.onAfterChange();
      };

      const onUp = () => {
        this.isDraggingGizmo = false;
        this.tooltipPill.style.display = 'none';
      };

      listenForDrag(e.pointerId, onMove, onUp);
    }

    startPaddingDrag(e, side) {
      const el = this.selectedElement;
      if (!el || this.isDraggingGizmo) return;
      e.preventDefault();
      e.stopPropagation();

      this.isDraggingGizmo = true;
      const startX = e.clientX;
      const startY = e.clientY;
      const initialComputed = window.getComputedStyle(el);

      const propMap = {
        top: 'paddingTop',
        right: 'paddingRight',
        bottom: 'paddingBottom',
        left: 'paddingLeft',
      };
      const startVal = parseFloat((initialComputed)[propMap[side]] || '0') || 0;
      // Valores iniciais de cada lado e lados já gravados no arraste: se o Alt/Shift mudar no meio do
      // gesto, os lados que saíram do escopo voltam ao valor inicial (intenção e CSS ficam coerentes).
      const startPads = {};
      for (const s of ['top', 'right', 'bottom', 'left']) {
        startPads[s] = parseFloat((initialComputed)[propMap[s]] || '0') || 0;
      }
      const touched = new Set();
      const SIDE_PREFIX = { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' };

      this.paddingShadeEl.style.display = 'block';
      this.tooltipPill.style.display = 'block';

      const onMove = (moveEvt) => {
        let delta = 0;
        if (side === 'top') delta = moveEvt.clientY - startY;
        else if (side === 'bottom') delta = startY - moveEvt.clientY;
        else if (side === 'left') delta = moveEvt.clientX - startX;
        else if (side === 'right') delta = startX - moveEvt.clientX;

        // Modificadores de teclado estilo Figma:
        // - Alt + Shift: Ajuste uniforme nos 4 lados simultâneos (p-*)
        // - Alt (sem Shift): Ajuste simétrico nos lados opostos (py-* ou px-*)
        // - Shift (sem Alt): Fidelidade exata de pixel no lado individual
        // - Padrão: Ajuste no lado individual com snap no grid de 4px
        //
        // Os modificadores valem pelo estado ATUAL a cada movimento (como no Figma), nunca pelo do
        // mousedown: assim modo, prefixo da intenção (py-*/pt-*) e lados realmente gravados coincidem.
        const isAlt = moveEvt.altKey;
        const isShift = moveEvt.shiftKey;
        const isUniform = isAlt && isShift;
        const isSymmetric = isAlt && !isShift;
        const isExact = this.store.getDesignFidelity() === 'exact-pixel' || (isShift && !isAlt);

        // GUARDA CONTRA COLAPSO DE CONTEÚDO (Content Collapse Guard):
        // Garante que o aumento de padding nunca estruture ou comprima o espaço interno
        // do conteúdo a zero ou abaixo do limiar seguro (filhos ou 16px mínimo).
        const rect = el.getBoundingClientRect();
        const currentComputed = window.getComputedStyle(el);

        const borderTop = parseFloat(currentComputed.borderTopWidth || '0') || 0;
        const borderBottom = parseFloat(currentComputed.borderBottomWidth || '0') || 0;
        const borderLeft = parseFloat(currentComputed.borderLeftWidth || '0') || 0;
        const borderRight = parseFloat(currentComputed.borderRightWidth || '0') || 0;

        const curPT = parseFloat(currentComputed.paddingTop || '0') || 0;
        const curPB = parseFloat(currentComputed.paddingBottom || '0') || 0;
        const curPL = parseFloat(currentComputed.paddingLeft || '0') || 0;
        const curPR = parseFloat(currentComputed.paddingRight || '0') || 0;

        let minChildW = 0;
        let minChildH = 0;
        if (el.children && el.children.length > 0) {
          for (let i = 0; i < el.children.length; i++) {
            const ch = el.children[i];
            if (ch && typeof ch.getBoundingClientRect === 'function') {
              const cRect = ch.getBoundingClientRect();
              if (cRect.width > minChildW) minChildW = cRect.width;
              if (cRect.height > minChildH) minChildH = cRect.height;
            }
          }
        }

        const MIN_CONTENT_SIZE = 16;
        const safeContentW = Math.max(minChildW, MIN_CONTENT_SIZE);
        const safeContentH = Math.max(minChildH, MIN_CONTENT_SIZE);

        const maxAvailH = Math.max(0, rect.width - borderLeft - borderRight - safeContentW);
        const maxAvailV = Math.max(0, rect.height - borderTop - borderBottom - safeContentH);

        let maxPad = Infinity;
        if (isUniform) {
          // Ajuste uniforme nos 4 lados: consome 2 * padding vertical e horizontal
          const maxPadV = Math.floor(maxAvailV / 2);
          const maxPadH = Math.floor(maxAvailH / 2);
          maxPad = Math.max(0, Math.min(maxPadV, maxPadH));
        } else if (isSymmetric) {
          if (side === 'top' || side === 'bottom') {
            maxPad = Math.max(0, Math.floor(maxAvailV / 2));
          } else {
            maxPad = Math.max(0, Math.floor(maxAvailH / 2));
          }
        } else {
          if (side === 'top') {
            maxPad = Math.max(0, maxAvailV - curPB);
          } else if (side === 'bottom') {
            maxPad = Math.max(0, maxAvailV - curPT);
          } else if (side === 'left') {
            maxPad = Math.max(0, maxAvailH - curPR);
          } else if (side === 'right') {
            maxPad = Math.max(0, maxAvailH - curPL);
          }
        }

        const rawPad = Math.max(0, Math.round(startVal + delta));
        const isGuarded = rawPad > maxPad;
        let nextPad = Math.min(rawPad, maxPad);

        if (!isExact) {
          nextPad = Math.round(nextPad / 4) * 4;
          if (nextPad > maxPad) {
            nextPad = Math.floor(maxPad / 4) * 4;
          }
          nextPad = Math.max(0, nextPad);
        }

        const scaleUnit = nextPad / 4;
        const prefix = isUniform
          ? 'p'
          : isSymmetric
          ? side === 'top' || side === 'bottom'
            ? 'py'
            : 'px'
          : { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];

        const twIntent = Number.isInteger(scaleUnit)
          ? `${prefix}-${scaleUnit}`
          : `${prefix}-[${nextPad}px]`;

        const opposite = {
          top: 'bottom',
          bottom: 'top',
          left: 'right',
          right: 'left',
        };
        const scope = isUniform
          ? ['top', 'right', 'bottom', 'left']
          : isSymmetric
          ? [side, opposite[side]]
          : [side];

        if (isUniform) {
          // Aplica e grava alteração nos 4 lados simultâneos (p-*)
          for (const s of scope) {
            this.store.recordStyleChange(el, propMap[s], `${nextPad}px`, {
              actionType: 'padding-dragged',
              exactValueRequested: isExact,
              tailwindIntent: twIntent,
            });
          }
        } else {
          this.store.recordStyleChange(el, propMap[side], `${nextPad}px`, {
            actionType: 'padding-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });

          // Se segurar Alt (estado atual, já sem Shift: ver isSymmetric), aplica simetricamente
          // no lado oposto (ex: py-* ou px-*)
          if (moveEvt.altKey) {
            this.store.recordStyleChange(el, propMap[opposite[side]], `${nextPad}px`, {
              actionType: 'padding-dragged',
              exactValueRequested: isExact,
              tailwindIntent: twIntent,
            });
          }
        }

        // Alt/Shift mudaram no meio do arraste: lados gravados antes que saíram do escopo voltam ao inicial
        for (const s of [...touched]) {
          if (scope.includes(s)) continue;
          const startPx = startPads[s];
          this.store.recordStyleChange(el, propMap[s], `${startPx}px`, {
            actionType: 'padding-dragged',
            exactValueRequested: isExact,
            tailwindIntent: Number.isInteger(startPx / 4)
              ? `${SIDE_PREFIX[s]}-${startPx / 4}`
              : `${SIDE_PREFIX[s]}-[${startPx}px]`,
          });
          touched.delete(s);
        }
        for (const s of scope) touched.add(s);

        const updatedComputed = window.getComputedStyle(el);
        this.paddingShadeEl.style.borderTopWidth = updatedComputed.paddingTop;
        this.paddingShadeEl.style.borderRightWidth = updatedComputed.paddingRight;
        this.paddingShadeEl.style.borderBottomWidth = updatedComputed.paddingBottom;
        this.paddingShadeEl.style.borderLeftWidth = updatedComputed.paddingLeft;

        const sideLabel = isUniform
          ? '4 lados'
          : isSymmetric
            ? (side === 'top' || side === 'bottom' ? 'vertical' : 'horizontal')
            : PADDING_SIDE_LABELS[side];
        const guardBadge = isGuarded ? ' [guarda contra colapso]' : '';
        this.tooltipPill.textContent = `Padding (${sideLabel}): ${nextPad}px (${twIntent})${guardBadge}`;
        this.tooltipPill.classList.toggle('ajeito-gizmo-pill--guarded', isGuarded);

        this.syncPositions();
        this.onAfterChange();
      };

      const onUp = () => {
        this.isDraggingGizmo = false;
        this.paddingShadeEl.style.display = 'none';
        this.tooltipPill.style.display = 'none';
        this.tooltipPill.classList.remove('ajeito-gizmo-pill--guarded');
      };

      listenForDrag(e.pointerId, onMove, onUp);
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/drag-engine.ts
  // ============================================================================

  /**
   * Ajeito — Smart Drag & Drop Engine & Réguas de Distância Estilo Figma (Demanda 6 — Pós-MVP)
   * Permite arrastar qualquer elemento selecionado para:
   * 1. Reordenar entre irmãos (Flex / Grid / Stack) com indicador luminoso de drop (Drop Line).
   * 2. Ajustar espaçamento/margem (Nudge Drag segurando Alt ou em containers livres) exibindo
   *    réguas vermelhas estilo Figma com a distância em pixels para os 4 lados do container e irmãos.
   * 3. Tradução semântica de Nudge para auto-margin (ml-auto, mt-auto) e gap (gap-*, gap-x-*, gap-y-*).
   */





  class DragEngine {
    static animateFlip = SessionStore.animateFlip;

    overlayLayer;
    store;
    onUpdateUI;
    onToast;

    dropIndicatorEl;
    dropBadgeEl;
    distanceGuideTop;
    distanceGuideBottom;
    distanceGuideLeft;
    distanceGuideRight;
    distanceLabelTop;
    distanceLabelBottom;
    distanceLabelLeft;
    distanceLabelRight;
    siblingHighlightEl;

    // Aliases para compatibilidade regressiva de testes
    distanceGuideH;
    distanceGuideV;
    distanceLabelH;
    distanceLabelV;

    selectedElement = null;
    enabled = false;
    isDragging = false;
    /** Remove os listeners do arraste em andamento (window); null quando não há arraste. */
    dragCleanup = null;
    /** Elemento que está sendo arrastado (para restaurar opacity ao cancelar). */
    draggedEl = null;
    /** Opacity inline original (valor + prioridade), guardada só quando o reorder a sobrescreve. */
    opacityBackup = null;
    /** Consulta externa: o HUD está em edição inline de texto? */
    isInlineEditingProbe = null;
    /**
     * Sessão de nudge (Alt+arraste / ajuste de margem) do gesto em andamento: ponto de partida do store
     * (profundidade da pilha undo) e dos estilos inline tocados. Permite REVERTER o gesto inteiro ao cancelar.
     */
    nudgeSession = null;

    boundMouseDown;
    boundKeyDown;
    boundKeyUp;

    constructor(overlayLayer, store, onUpdateUI, onToast) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onUpdateUI = onUpdateUI;
      this.onToast = onToast;

      // 1. Indicador Azul de Drop para Reordenação Flex/Grid
      this.dropIndicatorEl = document.createElement('div');
      this.dropIndicatorEl.className = 'ajeito-drop-line';
      this.dropBadgeEl = document.createElement('span');
      this.dropBadgeEl.className = 'ajeito-drop-badge';
      this.dropIndicatorEl.appendChild(this.dropBadgeEl);
      this.overlayLayer.appendChild(this.dropIndicatorEl);

      // 2. Caixinha de destaque do irmão medido
      this.siblingHighlightEl = document.createElement('div');
      this.siblingHighlightEl.className = 'ajeito-distance-sibling-box';
      this.overlayLayer.appendChild(this.siblingHighlightEl);

      // 3. Réguas Vermelhas de Distância Estilo Figma para os 4 lados (Top, Bottom, Left, Right)
      this.distanceGuideTop = document.createElement('div');
      this.distanceGuideTop.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--top';
      this.distanceLabelTop = document.createElement('span');
      this.distanceLabelTop.className = 'ajeito-distance-label';
      this.distanceGuideTop.appendChild(this.distanceLabelTop);
      this.overlayLayer.appendChild(this.distanceGuideTop);

      this.distanceGuideBottom = document.createElement('div');
      this.distanceGuideBottom.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--bottom';
      this.distanceLabelBottom = document.createElement('span');
      this.distanceLabelBottom.className = 'ajeito-distance-label';
      this.distanceGuideBottom.appendChild(this.distanceLabelBottom);
      this.overlayLayer.appendChild(this.distanceGuideBottom);

      this.distanceGuideLeft = document.createElement('div');
      this.distanceGuideLeft.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--left';
      this.distanceLabelLeft = document.createElement('span');
      this.distanceLabelLeft.className = 'ajeito-distance-label';
      this.distanceGuideLeft.appendChild(this.distanceLabelLeft);
      this.overlayLayer.appendChild(this.distanceGuideLeft);

      this.distanceGuideRight = document.createElement('div');
      this.distanceGuideRight.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--right';
      this.distanceLabelRight = document.createElement('span');
      this.distanceLabelRight.className = 'ajeito-distance-label';
      this.distanceGuideRight.appendChild(this.distanceLabelRight);
      this.overlayLayer.appendChild(this.distanceGuideRight);

      // Aliases
      this.distanceGuideH = this.distanceGuideLeft;
      this.distanceGuideV = this.distanceGuideTop;
      this.distanceLabelH = this.distanceLabelLeft;
      this.distanceLabelV = this.distanceLabelTop;

      this.boundMouseDown = this.handleMouseDown.bind(this);
      this.boundKeyDown = this.handleKeyDown.bind(this);
      this.boundKeyUp = this.handleKeyUp.bind(this);
    }

    enable() {
      if (this.enabled) return;
      this.enabled = true;
      // Com Pointer Events o arraste nasce do callback `onPointerDownOnSelection` do SelectionEngine
      // (via startDrag): ele cancela o pointerdown, e isso suprime o mousedown de compatibilidade.
      // O caminho mousedown só existe para navegadores sem PointerEvent (sem duplicar o gesto).
      if (typeof PointerEvent === 'undefined') {
        window.addEventListener('mousedown', this.boundMouseDown, true);
      }
      window.addEventListener('keydown', this.boundKeyDown, true);
      window.addEventListener('keyup', this.boundKeyUp, true);
    }

    disable() {
      if (!this.enabled) return;
      this.enabled = false;
      this.cancelDrag();
      window.removeEventListener('mousedown', this.boundMouseDown, true);
      window.removeEventListener('keydown', this.boundKeyDown, true);
      window.removeEventListener('keyup', this.boundKeyUp, true);
      this.hideGuides();
    }

    setInlineEditingProbe(probe) {
      this.isInlineEditingProbe = probe;
    }

    setSelectedElement(el) {
      // Trocar a seleção no meio do arraste invalida o gesto (o alvo deixou de ser o selecionado).
      if (this.draggedEl && el !== this.draggedEl) this.cancelDrag();
      this.selectedElement = el;
      if (!el) this.hideGuides();
    }

    showDistanceGuidesForElement(el) {
      const parent = el.parentElement;
      if (parent && parent !== document.body) {
        this.renderFigmaDistanceGuides(el, parent);
      }
    }

    hideGuides() {
      this.dropIndicatorEl.style.display = 'none';
      this.distanceGuideTop.style.display = 'none';
      this.distanceGuideBottom.style.display = 'none';
      this.distanceGuideLeft.style.display = 'none';
      this.distanceGuideRight.style.display = 'none';
      if (this.siblingHighlightEl) this.siblingHighlightEl.style.display = 'none';
    }

    handleKeyDown(e) {
      if (e.key === 'Escape' && this.dragCleanup) {
        this.cancelDrag();
        return;
      }
      if (!this.enabled || !this.selectedElement || e.repeat) return;
      if (e.key === 'Alt') {
        const parent = this.selectedElement.parentElement;
        if (parent && parent !== document.body) {
          this.renderFigmaDistanceGuides(this.selectedElement, parent);
        }
      }
    }

    handleKeyUp(e) {
      if (!this.enabled) return;
      if (e.key === 'Alt' && !this.isDragging) {
        this.hideGuides();
      }
    }

    /** Caminho legado (navegador sem PointerEvent): o mousedown chega normalmente. */
    handleMouseDown(e) {
      if (!this.enabled || e.button !== 0) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      this.startDrag(e.clientX, e.clientY, { shiftKey: e.shiftKey, altKey: e.altKey });
      // Evita seleção nativa de texto / drag nativo enquanto o arraste do Ajeito está ativo.
      if (this.dragCleanup) e.preventDefault();
    }

    /**
     * Inicia o gesto de arraste do elemento selecionado a partir de um press em (startX, startY).
     * Não faz hit-test (`elementFromPoint`): quem chama já resolveu a seleção, e algo da página
     * cobrindo o elemento não pode abortar o arraste. O movimento só vira arraste após 6px.
     */
    startDrag(startX, startY, mods = {}) {
      const el = this.selectedElement;
      if (!this.enabled || !el) return;
      if (el === document.body || el === document.documentElement) return;

      const parent = el.parentElement;
      const editable = Boolean(
        el.isContentEditable ||
          (typeof el.closest === 'function' && el.closest('[contenteditable="true"]')) ||
          (this.isInlineEditingProbe && this.isInlineEditingProbe())
      );
      if (
        !parent ||
        !shouldStartDrag({
          button: 0,
          hasSelected: true,
          insideUI: false,
          editable,
          shift: Boolean(mods.shiftKey),
          multi: false,
          hasParent: parent !== document.body,
        })
      ) {
        return;
      }

      // Um press novo sem soltar o anterior (pointerup perdido) nunca empilha listeners.
      this.cancelDrag();

      const computed = window.getComputedStyle(el);
      const startMarginTop = parseFloat(computed.marginTop || '0') || 0;
      const startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;

      const siblings = Array.from(parent.children).filter(
        (c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );
      const initialIndex = siblings.indexOf(el);
      let candidateTargetIndex = initialIndex;
      let hasMovedThreshold = false;

      const listCtx = SelectionEngine.detectListContext(el);
      const fiber = findReactFiberOnElement(el);
      const isMapList = listCtx.isLikelyListItem || (fiber && fiber.key != null);

      const onMove = (moveEvt) => {
        const dx = moveEvt.clientX - startX;
        const dy = moveEvt.clientY - startY;

        if (!hasMovedThreshold && Math.hypot(dx, dy) < 6) {
          return;
        }
        hasMovedThreshold = true;
        this.isDragging = true;

        // Modo A: Se o usuário segurar Alt (ou não tiver irmãos para reordenar), faz Nudge de espaçamento com réguas vermelhas estilo Figma
        if (moveEvt.altKey || siblings.length < 2) {
          this.dropIndicatorEl.style.display = 'none';
          // Em nudge não há reorder: descarta o candidato calculado antes do Alt e devolve o opacity.
          candidateTargetIndex = initialIndex;
          this.restoreDragOpacity();
          const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
          const snap = (v) => (isExact ? Math.round(v) : Math.round(v / 4) * 4);

          const nextMt = snap(startMarginTop + dy);
          const nextMl = snap(startMarginLeft + dx);

          // Ponto de partida do gesto: capturado ANTES da primeira escrita (store + estilos inline).
          this.beginNudgeSession(el, parent);

          this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isExact,
          });
          this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isExact,
          });

          const nudgeResult = this.store.recordNudgeOffset(
            el,
            nextMl - startMarginLeft,
            nextMt - startMarginTop,
            isExact
          );

          if (nudgeResult.layoutTranslation === 'auto-margin') {
            if (nudgeResult.autoMarginDirection === 'left') {
              el.style.marginLeft = 'auto';
              this.store.recordStyleChange(el, 'marginLeft', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isExact,
              });
            } else if (nudgeResult.autoMarginDirection === 'right') {
              el.style.marginRight = 'auto';
              this.store.recordStyleChange(el, 'marginRight', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isExact,
              });
            } else if (nudgeResult.autoMarginDirection === 'top') {
              el.style.marginTop = 'auto';
              this.store.recordStyleChange(el, 'marginTop', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isExact,
              });
            } else if (nudgeResult.autoMarginDirection === 'bottom') {
              el.style.marginBottom = 'auto';
              this.store.recordStyleChange(el, 'marginBottom', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isExact,
              });
            }
          } else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined) {
            const parentComp = window.getComputedStyle(parent);
            const isGrid = parentComp.display.includes('grid');
            const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
            const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
            parent.style[prop] = `${nudgeResult.gapValuePx}px`;
            this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
              actionType: 'drag-nudged',
              exactValueRequested: isExact,
            });
          }

          this.renderFigmaDistanceGuides(el, parent);
          this.onUpdateUI();
          return;
        }

        // Modo B: Smart Reorder entre irmãos em Flex/Grid/Stack
        this.hideGuides();
        this.applyDragOpacity(el);

        const parentComputed = window.getComputedStyle(parent);
        const isColumn =
          parentComputed.display.includes('flex') && parentComputed.flexDirection.startsWith('column');
        const isRow =
          parentComputed.display.includes('grid') ||
          (parentComputed.display.includes('flex') && !parentComputed.flexDirection.startsWith('column'));

        let indicatorRect = null;
        let placeAfter = false;

        if (isColumn) {
          let closestIdx = initialIndex;
          let minDistance = Infinity;

          siblings.forEach((sib, idx) => {
            const r = sib.getBoundingClientRect();
            const centerX = r.left + r.width / 2;
            const centerY = r.top + r.height / 2;
            const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
            if (dist < minDistance) {
              minDistance = dist;
              closestIdx = idx;
              indicatorRect = r;
              placeAfter = moveEvt.clientY > centerY;
            }
          });

          // column-reverse: "abaixo" na tela é ANTES no DOM.
          const reversedDom = parentComputed.flexDirection === 'column-reverse';
          const domAfter = reversedDom ? !placeAfter : placeAfter;
          const targetSlot = domAfter ? closestIdx + 1 : closestIdx;
          candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
          candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));

          if (indicatorRect) {
            const r = indicatorRect;
            this.dropIndicatorEl.style.display = 'block';
            this.dropIndicatorEl.style.height = '3px';
            this.dropIndicatorEl.style.width = `${r.width}px`;
            this.dropIndicatorEl.style.left = `${r.left}px`;
            this.dropIndicatorEl.style.top = `${placeAfter ? r.bottom + 2 : r.top - 4}px`;
          }
        } else {
          const rows = [];
          siblings.forEach((sib, idx) => {
            const r = sib.getBoundingClientRect();
            const existingRow = rows.find(
              (row) => Math.abs(r.top - row.top) < Math.max(12, r.height * 0.45)
            );
            if (existingRow) {
              existingRow.items.push({ element: sib, index: idx, rect: r });
              existingRow.bottom = Math.max(existingRow.bottom, r.bottom);
              existingRow.top = Math.min(existingRow.top, r.top);
            } else {
              rows.push({
                top: r.top,
                bottom: r.bottom,
                items: [{ element: sib, index: idx, rect: r }],
              });
            }
          });

          rows.sort((a, b) => a.top - b.top);
          for (const row of rows) {
            row.items.sort((a, b) => a.rect.left - b.rect.left);
          }

          let targetRow = rows[0] || { top: 0, bottom: 0, items: [] };
          if (rows.length > 1) {
            if (moveEvt.clientY <= rows[0].top) {
              targetRow = rows[0];
            } else if (moveEvt.clientY >= rows[rows.length - 1].bottom) {
              targetRow = rows[rows.length - 1];
            } else {
              let minRowDist = Infinity;
              for (const row of rows) {
                const rowCenterY = (row.top + row.bottom) / 2;
                const distY = Math.abs(moveEvt.clientY - rowCenterY);
                if (moveEvt.clientY >= row.top && moveEvt.clientY <= row.bottom) {
                  targetRow = row;
                  break;
                }
                if (distY < minRowDist) {
                  minRowDist = distY;
                  targetRow = row;
                }
              }
            }
          }

          const rowItems = targetRow.items;
          let targetSlot = initialIndex;

          if (rowItems.length > 0) {
            let closestItem = rowItems[0];
            let minItemDist = Infinity;

            for (const it of rowItems) {
              const centerX = it.rect.left + it.rect.width / 2;
              const centerY = it.rect.top + it.rect.height / 2;
              const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
              if (dist < minItemDist) {
                minItemDist = dist;
                closestItem = it;
              }
            }

            const centerX = closestItem.rect.left + closestItem.rect.width / 2;
            placeAfter = moveEvt.clientX > centerX;
            // row-reverse e direction: rtl (um dos dois, não ambos) invertem a ordem visual em
            // relação ao DOM: "à direita" na tela é ANTES no DOM.
            const reversedDom =
              (parentComputed.flexDirection === 'row-reverse') !== (parentComputed.direction === 'rtl');
            const domAfter = reversedDom ? !placeAfter : placeAfter;
            targetSlot = domAfter ? closestItem.index + 1 : closestItem.index;
            indicatorRect = closestItem.rect;
          }

          candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
          candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));

          if (indicatorRect) {
            const r = indicatorRect;
            this.dropIndicatorEl.style.display = 'block';
            this.dropIndicatorEl.style.width = '3px';
            this.dropIndicatorEl.style.height = `${r.height}px`;
            this.dropIndicatorEl.style.top = `${r.top}px`;
            this.dropIndicatorEl.style.left = `${placeAfter ? r.right + 2 : r.left - 4}px`;
          }
        }

        if (isMapList) {
          this.dropIndicatorEl.classList.add('ajeito-drop-line--map');
          this.dropBadgeEl.textContent = `.map() #${candidateTargetIndex + 1}`;
          this.dropBadgeEl.className = 'ajeito-drop-badge ajeito-drop-badge--map';
          this.dropBadgeEl.style.display = 'block';
        } else {
          this.dropIndicatorEl.classList.remove('ajeito-drop-line--map');
          this.dropBadgeEl.textContent = `#${candidateTargetIndex + 1}`;
          this.dropBadgeEl.className = 'ajeito-drop-badge';
          this.dropBadgeEl.style.display = 'block';
        }
      };

      const onEnd = (event) => {
        if (!event) {
          this.cancelDrag();
          return;
        }
        const wasDragging = this.isDragging;
        // Soltar confirma o ajuste já gravado durante o gesto.
        this.finishDrag();

        if (wasDragging && candidateTargetIndex !== initialIndex && candidateTargetIndex >= 0) {
          this.store.recordReorderInParent(el, parent, initialIndex, candidateTargetIndex);
          if (this.onToast) {
            const msg = isMapList
              ? `Reordenado no .map() · #${initialIndex + 1} → #${candidateTargetIndex + 1}`
              : `Reordenado · #${initialIndex + 1} → #${candidateTargetIndex + 1}`;
            this.onToast(msg, 'success');
          }
          this.onUpdateUI();
        }
      };

      const blockNativeSelection = (ev) => ev.preventDefault();
      const stopTracking = listenForDrag(mods.pointerId, onMove, onEnd);
      window.addEventListener('selectstart', blockNativeSelection, true);
      window.addEventListener('dragstart', blockNativeSelection, true);

      this.draggedEl = el;
      this.dragCleanup = () => {
        stopTracking();
        window.removeEventListener('selectstart', blockNativeSelection, true);
        window.removeEventListener('dragstart', blockNativeSelection, true);
      };
    }

    applyDragOpacity(el) {
      if (!this.opacityBackup) {
        const priority =
          typeof el.style.getPropertyPriority === 'function' ? el.style.getPropertyPriority('opacity') : '';
        this.opacityBackup = { el, value: el.style.opacity || '', priority };
      }
      el.style.opacity = '0.55';
    }

    /** Restaura o opacity inline original; sem reorder aplicado não toca no estilo. */
    restoreDragOpacity() {
      const b = this.opacityBackup;
      this.opacityBackup = null;
      if (!b) return;
      if (b.priority && typeof b.el.style.setProperty === 'function') {
        b.el.style.setProperty('opacity', b.value, b.priority);
      } else {
        b.el.style.opacity = b.value;
      }
    }

    /**
     * CANCELA o arraste em andamento (Esc, pointercancel, blur, disable(), troca de seleção ou um novo
     * press sem pointerup): encerra o gesto e REVERTE o nudge gravado durante ele (margens, gap e
     * registros do store voltam ao estado do início do gesto). O reorder só é confirmado em onUp.
     */
    cancelDrag() {
      this.rollbackNudgeSession();
      this.teardownDrag();
    }

    /** Soltar o ponteiro: encerra o gesto mantendo o que foi gravado (nada é revertido). */
    finishDrag() {
      this.nudgeSession = null;
      this.teardownDrag();
    }

    /** Remove listeners, restaura opacity, esconde guias e zera isDragging. */
    teardownDrag() {
      const cleanup = this.dragCleanup;
      this.dragCleanup = null;
      this.draggedEl = null;
      if (cleanup) cleanup();
      this.restoreDragOpacity();
      if (cleanup || this.isDragging) this.hideGuides();
      this.isDragging = false;
    }

    /** Propriedades inline que o nudge pode tocar (a margem, o display automático e o gap do pai). */
    static NUDGE_ELEMENT_PROPS = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom', 'display'];
    static NUDGE_PARENT_PROPS = ['gap', 'columnGap', 'rowGap'];

    static toKebab(prop) {
      return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    }

    /** Marca o início do nudge do gesto (idempotente): profundidade do undo + estilos inline originais. */
    beginNudgeSession(el, parent) {
      if (this.nudgeSession) return;
      const inline = [];
      const snapshot = (target, props) => {
        for (const prop of props) {
          const style = target.style;
          const priority =
            typeof style.getPropertyPriority === 'function' ? style.getPropertyPriority(DragEngine.toKebab(prop)) : '';
          inline.push({ target, prop, value: (style)[prop] || '', priority: priority || '' });
        }
      };
      snapshot(el, DragEngine.NUDGE_ELEMENT_PROPS);
      snapshot(parent, DragEngine.NUDGE_PARENT_PROPS);
      this.nudgeSession = {
        undoDepth: typeof this.store.getUndoCount === 'function' ? this.store.getUndoCount() : -1,
        inline,
      };
    }

    /**
     * Reverte o nudge do gesto: `store.rollbackToUndoDepth` desfaz e DESCARTA (sem poluir o redo) as
     * entradas gravadas desde o início do gesto; depois restaura os estilos inline capturados (cobre
     * escritas diretas no DOM feitas antes do store gravar).
     */
    rollbackNudgeSession() {
      const session = this.nudgeSession;
      this.nudgeSession = null;
      if (!session) return;

      if (session.undoDepth >= 0 && typeof this.store.rollbackToUndoDepth === 'function') {
        this.store.rollbackToUndoDepth(session.undoDepth);
      }

      for (const { target, prop, value, priority } of session.inline) {
        const style = target.style;
        if (priority && typeof style.setProperty === 'function') {
          style.setProperty(DragEngine.toKebab(prop), value, priority);
        } else {
          (style)[prop] = value;
        }
      }

      this.onUpdateUI();
    }

    /**
     * Calcula as distâncias em pixels para os 4 lados (Top, Bottom, Left, Right)
     * em relação aos irmãos mais próximos ou bordas do container pai.
     */
    calculateDistanceGuides(el, parent) {
      const elRect = el.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();

      // Fórmulas exatas de fallback para o container pai
      let distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
      let distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));
      let distBottom = Math.max(0, Math.round(parentRect.bottom - elRect.bottom));
      let distRight = Math.max(0, Math.round(parentRect.right - elRect.right));

      let topTarget = 'parent';
      let bottomTarget = 'parent';
      let leftTarget = 'parent';
      let rightTarget = 'parent';

      let topSibling;
      let bottomSibling;
      let leftSibling;
      let rightSibling;

      const siblings = Array.from(parent.children).filter(
        (c) =>
          c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root' && c.offsetParent !== null
      );

      // Só vale como "irmão" quem se sobrepõe na projeção do outro eixo; senão a medida é a do pai.
      // 1. Irmão superior mais próximo
      let minTopDist = Infinity;
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        if (sibRect.bottom <= elRect.top + 2) {
          const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
          const d = Math.max(0, Math.round(elRect.top - sibRect.bottom));
          if (overlapX > 0 && d < minTopDist) {
            minTopDist = d;
            distTop = d;
            topTarget = 'sibling';
            topSibling = sib;
          }
        }
      }

      // 2. Irmão inferior mais próximo
      let minBottomDist = Infinity;
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        if (sibRect.top >= elRect.bottom - 2) {
          const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
          const d = Math.max(0, Math.round(sibRect.top - elRect.bottom));
          if (overlapX > 0 && d < minBottomDist) {
            minBottomDist = d;
            distBottom = d;
            bottomTarget = 'sibling';
            bottomSibling = sib;
          }
        }
      }

      // 3. Irmão à esquerda mais próximo
      let minLeftDist = Infinity;
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        if (sibRect.right <= elRect.left + 2) {
          const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
          const d = Math.max(0, Math.round(elRect.left - sibRect.right));
          if (overlapY > 0 && d < minLeftDist) {
            minLeftDist = d;
            distLeft = d;
            leftTarget = 'sibling';
            leftSibling = sib;
          }
        }
      }

      // 4. Irmão à direita mais próximo
      let minRightDist = Infinity;
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        if (sibRect.left >= elRect.right - 2) {
          const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
          const d = Math.max(0, Math.round(sibRect.left - elRect.right));
          if (overlapY > 0 && d < minRightDist) {
            minRightDist = d;
            distRight = d;
            rightTarget = 'sibling';
            rightSibling = sib;
          }
        }
      }

      return {
        distTop,
        distBottom,
        distLeft,
        distRight,
        topTarget,
        bottomTarget,
        leftTarget,
        rightTarget,
        topSibling,
        bottomSibling,
        leftSibling,
        rightSibling,
      };
    }

    /**
     * Desenha as linhas vermelhas tracejadas estilo Figma mostrando a distância em pixels
     * para os 4 lados (Top, Bottom, Left, Right) em relação ao container pai ou irmãos adjacentes.
     */
    renderFigmaDistanceGuides(el, parent) {
      const elRect = el.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const meas = this.calculateDistanceGuides(el, parent);

      // 1. Top Guide
      if (meas.distTop > 0) {
        this.distanceGuideTop.style.display = 'block';
        const startY =
          meas.topTarget === 'sibling' && meas.topSibling
            ? meas.topSibling.getBoundingClientRect().bottom
            : parentRect.top;
        this.distanceGuideTop.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
        this.distanceGuideTop.style.top = `${Math.round(startY)}px`;
        this.distanceGuideTop.style.height = `${meas.distTop}px`;
        this.distanceLabelTop.textContent = `${meas.distTop}px`;
        this.distanceGuideTop.title =
          meas.topTarget === 'sibling'
            ? 'Distância para irmão acima'
            : 'Distância para container pai (topo)';
      } else {
        this.distanceGuideTop.style.display = 'none';
      }

      // 2. Bottom Guide
      if (meas.distBottom > 0) {
        this.distanceGuideBottom.style.display = 'block';
        this.distanceGuideBottom.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
        this.distanceGuideBottom.style.top = `${Math.round(elRect.bottom)}px`;
        this.distanceGuideBottom.style.height = `${meas.distBottom}px`;
        this.distanceLabelBottom.textContent = `${meas.distBottom}px`;
        this.distanceGuideBottom.title =
          meas.bottomTarget === 'sibling'
            ? 'Distância para irmão abaixo'
            : 'Distância para container pai (base)';
      } else {
        this.distanceGuideBottom.style.display = 'none';
      }

      // 3. Left Guide
      if (meas.distLeft > 0) {
        this.distanceGuideLeft.style.display = 'block';
        const startX =
          meas.leftTarget === 'sibling' && meas.leftSibling
            ? meas.leftSibling.getBoundingClientRect().right
            : parentRect.left;
        this.distanceGuideLeft.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
        this.distanceGuideLeft.style.left = `${Math.round(startX)}px`;
        this.distanceGuideLeft.style.width = `${meas.distLeft}px`;
        this.distanceLabelLeft.textContent = `${meas.distLeft}px`;
        this.distanceGuideLeft.title =
          meas.leftTarget === 'sibling'
            ? 'Distância para irmão à esquerda'
            : 'Distância para container pai (esquerda)';
      } else {
        this.distanceGuideLeft.style.display = 'none';
      }

      // 4. Right Guide
      if (meas.distRight > 0) {
        this.distanceGuideRight.style.display = 'block';
        this.distanceGuideRight.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
        this.distanceGuideRight.style.left = `${Math.round(elRect.right)}px`;
        this.distanceGuideRight.style.width = `${meas.distRight}px`;
        this.distanceLabelRight.textContent = `${meas.distRight}px`;
        this.distanceGuideRight.title =
          meas.rightTarget === 'sibling'
            ? 'Distância para irmão à direita'
            : 'Distância para container pai (direita)';
      } else {
        this.distanceGuideRight.style.display = 'none';
      }

      // 5. Highlight no irmão medido
      const primarySibling =
        meas.leftSibling || meas.rightSibling || meas.topSibling || meas.bottomSibling;
      if (primarySibling) {
        const sRect = primarySibling.getBoundingClientRect();
        this.siblingHighlightEl.style.display = 'block';
        this.siblingHighlightEl.style.top = `${Math.round(sRect.top)}px`;
        this.siblingHighlightEl.style.left = `${Math.round(sRect.left)}px`;
        this.siblingHighlightEl.style.width = `${Math.round(sRect.width)}px`;
        this.siblingHighlightEl.style.height = `${Math.round(sRect.height)}px`;
      } else {
        this.siblingHighlightEl.style.display = 'none';
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/layers-drawer.ts
  // ============================================================================

  /**
   * Ajeito — Gaveta de Árvore de Camadas (Layers Drawer estilo Figma UI3 / Linear Dark)
   * Exibe a hierarquia visual completa do DOM e Componentes React/Vue/HTML:
   * 1. Árvore de nós interativa com indentação proporcional, recolhimento/expansão (carets) e ícones semânticos.
   * 2. Seleção Direta e Multi-seleção (Shift+Click) integrada ao SelectionEngine.
   * 3. Destaque sincronizado bidirecional: clicar no canvas rola a camada em vista; passar o mouse na camada destaca no canvas.
   * 4. Ações rápidas por camada: ocultar/exibir (Eye Toggle) e travar/destravar seleção (Lock Toggle).
   * 5. Barra de busca/filtro instantâneo de camadas por tag, ID, classe ou nome de componente.
   */




  const LAYER_ROLE_LABELS = {
    atom: 'Átomo',
    molecule: 'Molécula',
    organism: 'Organismo',
    page: 'Página',
  };

  const IGNORED_LAYER_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'META',
    'LINK',
    'HEAD',
    'BR',
    'ASTRO-DEV-TOOLBAR',
  ]);

  class LayersDrawer {
    uiLayer;
    selectionEngine;
    store;
    callbacks;

    drawerEl;
    treeContainerEl;
    countEl;
    footerStatusEl;
    searchInput;
    emptyStateEl;

    isOpen = false;
    focusLayer = null;
    searchQuery = '';
    lastRevealedPrimary = null;
    collapsedNodes = new WeakSet();
    hiddenElements = new WeakMap();
    lockedElements = new WeakSet();

    // Mapeamento bidirecional elemento DOM -> nó da árvore na gaveta
    elementToItemMap = new Map();

    constructor(uiLayer, selectionEngine, store, callbacks = {}) {
      this.uiLayer = uiLayer;
      this.selectionEngine = selectionEngine;
      this.store = store;
      this.callbacks = callbacks;

      this.drawerEl = document.createElement('div');
      this.drawerEl.className = 'ajeito-layers-drawer';
      this.drawerEl.inert = true;
      this.drawerEl.setAttribute('data-ajeito-ignore', 'true');

      // Constrói HTML estrutural da Gaveta
      this.drawerEl.setAttribute('role', 'complementary');
      this.drawerEl.setAttribute('aria-label', 'Camadas');
      this.drawerEl.innerHTML = `
        <div class="ajeito-layers-header">
          <div class="ajeito-layers-title">
            <span>Camadas</span>
            <span class="ajeito-layers-count" id="ajeito-layers-count">0</span>
          </div>
          <div class="ajeito-layers-actions">
            <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-refresh" aria-label="Recarregar camadas" title="Recarregar camadas">
              ${AjeitoIcons.refreshCw(14)}
            </button>
            <button type="button" class="ajeito-icon-btn ajeito-layers-icon-btn" id="ajeito-layers-btn-close" aria-label="Fechar camadas" title="Fechar (Alt+L)">
              ${AjeitoIcons.x(14)}
            </button>
          </div>
        </div>

        <div class="ajeito-layers-search-bar">
          <label class="ajeito-layers-search-field">
            <span class="ajeito-layers-search-icon" aria-hidden="true">${AjeitoIcons.search(12)}</span>
            <input
              type="text"
              class="ajeito-layers-search-input"
              id="ajeito-layers-search"
              placeholder="Buscar camada"
              aria-label="Buscar camada"
              autocomplete="off"
              spellcheck="false"
            />
          </label>
        </div>

        <div class="ajeito-layers-tree" id="ajeito-layers-tree" role="tree" aria-label="Árvore de camadas"></div>
        <div class="ajeito-layers-empty" id="ajeito-layers-empty" hidden>Nenhuma camada encontrada.</div>

        <div class="ajeito-layers-footer">
          <span id="ajeito-layers-footer-status" title="Shift+Clique seleciona várias camadas">Nenhum selecionado</span>
          <button type="button" class="ajeito-btn" id="ajeito-layers-edit" hidden>Editar seleção</button>
        </div>
      `;

      this.uiLayer.appendChild(this.drawerEl);

      this.treeContainerEl = this.drawerEl.querySelector('#ajeito-layers-tree');
      this.treeContainerEl.setAttribute('aria-multiselectable', 'true');
      this.countEl = this.drawerEl.querySelector('#ajeito-layers-count');
      this.footerStatusEl = this.drawerEl.querySelector('#ajeito-layers-footer-status');
      this.searchInput = this.drawerEl.querySelector('#ajeito-layers-search');
      this.emptyStateEl = this.drawerEl.querySelector('#ajeito-layers-empty');

      this.bindHeaderEvents();
    }

    isDrawerOpen() {
      return this.isOpen;
    }

    hasFocus() {
      return this.drawerEl.contains((this.drawerEl.getRootNode()).activeElement);
    }

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.drawerEl.inert = false;
      this.drawerEl.classList.add('ajeito-layers-drawer--open');
      this.refreshTree();
      this.callbacks.onStateChange?.(true);
      this.searchInput.focus({ preventScroll: true });
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.drawerEl.inert = true;
      this.drawerEl.classList.remove('ajeito-layers-drawer--open');
      this.callbacks.onStateChange?.(false);
    }

    toggle(force) {
      const next = typeof force === 'boolean' ? force : !this.isOpen;
      if (next) {
        this.open();
      } else {
        this.close();
      }
      return this.isOpen;
    }

    /**
     * Recarrega e renderiza a árvore de nós a partir de document.body
     */
    refreshTree() {
      const active = (this.drawerEl.getRootNode()).activeElement;
      const restoreTreeFocus = this.treeContainerEl.contains(active);
      const action = active?.dataset.action;
      this.elementToItemMap.clear();
      this.treeContainerEl.innerHTML = '';

      if (!document.body) return;

      let totalCount = 0;
      const query = this.searchQuery.trim().toLowerCase();

      const buildNode = (el, depth) => {
        if (this.shouldIgnoreElement(el)) return null;

        totalCount++;
        const validChildren = Array.from(el.children).filter(
          (c) => c instanceof HTMLElement && !this.shouldIgnoreElement(c)
        );

        // Metadados semânticos e React Fiber
        const stack = extractComponentStack(el, 1);
        const componentName = stack[0]?.componentName || null;
        const atomicRole = stack[0]?.atomicRole || 'atom';
        const tagName = el.tagName.toLowerCase();
        const idStr = el.id ? `#${el.id}` : '';
        const classStr = Array.from(el.classList).slice(0, 2).map((c) => `.${c}`).join('');

        const directText = Array.from(el.childNodes).filter((node) => node.nodeType === 3).map((node) => node.nodeValue).join(' ');
        const accessibleName = (el.getAttribute('aria-labelledby') || '')
          .split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim()
          || el.getAttribute('aria-label') || el.getAttribute('alt')
          || Array.from((el).labels ?? [], (label) => label.textContent).join(' ');
        const matchesSearch =
          !query ||
          tagName.includes(query) ||
          (componentName && componentName.toLowerCase().includes(query)) ||
          idStr.toLowerCase().includes(query) ||
          classStr.toLowerCase().includes(query) ||
          directText.toLowerCase().includes(query) ||
          accessibleName.toLowerCase().includes(query);

        // Container da Linha
        const itemRow = document.createElement('div');
        itemRow.className = 'ajeito-layer-item';
        itemRow.style.paddingLeft = `${Math.min(depth * 12 + 4, 136)}px`;
        itemRow.setAttribute('role', 'treeitem');
        itemRow.setAttribute('aria-label', [componentName || tagName, idStr, (accessibleName || directText).trim().slice(0, 80)].filter(Boolean).join(' '));
        itemRow.setAttribute('aria-level', String(depth + 1));
        itemRow.tabIndex = -1;
        itemRow.dataset.tag = tagName;

        // Durante a busca o colapso é ignorado (a filtragem manda): senão descendentes de nós recolhidos nunca casam
        const isCollapsed = !query && this.collapsedNodes.has(el);
        const isSelected = this.selectionEngine.isElementSelected(el);
        const isPrimary = this.selectionEngine.getSelectedElement() === el;

        if (isSelected) itemRow.classList.add('ajeito-layer-item--selected');
        if (isPrimary) itemRow.classList.add('ajeito-layer-item--primary');

        // Caret de Expandir/Recolher
        const hasChildren = validChildren.length > 0;
        if (hasChildren && !query) itemRow.setAttribute('aria-expanded', String(!isCollapsed));
        const caretHtml = hasChildren
          ? `<span class="ajeito-layer-caret" data-action="toggle-collapse" role="button" aria-label="${isCollapsed ? 'Expandir' : 'Recolher'}" title="${isCollapsed ? 'Expandir' : 'Recolher'}">${
              isCollapsed ? AjeitoIcons.chevronRight(10) : AjeitoIcons.chevronDown(10)
            }</span>`
          : `<span class="ajeito-layer-caret ajeito-layer-caret--empty"></span>`;

        // Ícone Semântico
        let iconSvg = AjeitoIcons.box(12);
        if (componentName) {
          iconSvg = AjeitoIcons.component(12);
        } else if (['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside'].includes(tagName)) {
          iconSvg = AjeitoIcons.grid(12);
        } else if (['h1', 'h2', 'h3', 'h4', 'p', 'span', 'strong', 'em'].includes(tagName)) {
          iconSvg = AjeitoIcons.code(12);
        } else if (tagName === 'button' || tagName === 'a' || el.getAttribute('role') === 'button') {
          iconSvg = AjeitoIcons.cursorClick(12);
        }

        // Papel atômico como inicial discreta (A/M/O/P) se for componente identificado
        const roleBadge = componentName
          ? `<span class="ajeito-layer-role" title="${LAYER_ROLE_LABELS[atomicRole] || 'Componente'}">${atomicRole[0].toUpperCase()}</span>`
          : '';

        const isHidden = this.hiddenElements.has(el);
        const isLocked = this.lockedElements.has(el);

        const eyeIcon = isHidden ? AjeitoIcons.eyeOff(12) : AjeitoIcons.eye(12);
        const lockIcon = isLocked ? AjeitoIcons.lock(12) : AjeitoIcons.unlock(12);
        const eyeLabel = isHidden ? 'Mostrar na prévia' : 'Ocultar na prévia';
        const lockLabel = isLocked ? 'Desbloquear seleção' : 'Bloquear seleção';
        if (isHidden) itemRow.classList.add('ajeito-layer-item--hidden');
        if (isLocked) itemRow.classList.add('ajeito-layer-item--locked');
        itemRow.setAttribute('aria-selected', String(isSelected));

        itemRow.innerHTML = `
          ${caretHtml}
          <span class="ajeito-layer-icon">${iconSvg}</span>
          <div class="ajeito-layer-label" title="${escapeHtmlLabel(`${tagName}${idStr}${classStr}`)}">
            <span class="ajeito-layer-name">${escapeHtmlLabel(componentName || tagName)}</span>
            ${roleBadge}
            <span class="ajeito-layer-classes">${escapeHtmlLabel(`${idStr}${classStr}`)}</span>
          </div>
          <div class="ajeito-layer-tools">
            <button type="button" tabindex="-1" class="ajeito-layer-btn ${isHidden ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-visibility" aria-label="${eyeLabel}" title="${eyeLabel}" aria-pressed="${isHidden}">
              ${eyeIcon}
            </button>
            <button type="button" tabindex="-1" class="ajeito-layer-btn ${isLocked ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-lock" aria-label="${lockLabel}" title="${lockLabel}" aria-pressed="${isLocked}">
              ${lockIcon}
            </button>
          </div>
        `;

        itemRow.addEventListener('focusin', () => this.setFocusLayer(el));
        itemRow.addEventListener('keydown', (event) => this.handleTreeKey(event, el));
        // Eventos de clique, seleção e hover no item da árvore
        itemRow.addEventListener('click', (e) => {
          const target = e.target;
          const actionBtn = target.closest('[data-action]');
          if (actionBtn) {
            const action = actionBtn.dataset.action;
            if (action === 'toggle-collapse') {
              e.stopPropagation();
              if (this.collapsedNodes.has(el)) {
                this.collapsedNodes.delete(el);
              } else {
                this.collapsedNodes.add(el);
              }
              this.refreshTree();
              return;
            }
            if (action === 'toggle-visibility') {
              e.stopPropagation();
              this.toggleElementVisibility(el);
              this.refreshTree();
              return;
            }
            if (action === 'toggle-lock') {
              e.stopPropagation();
              this.toggleElementLock(el);
              this.refreshTree();
              return;
            }
          }

          e.stopPropagation();
          this.setFocusLayer(el, true);
          this.selectLayer(el, e.shiftKey);
        });

        itemRow.addEventListener('mouseenter', () => {
          itemRow.classList.add('ajeito-layer-item--hovered');
          this.callbacks.onHoverElement?.(el);
        });

        itemRow.addEventListener('mouseleave', () => {
          itemRow.classList.remove('ajeito-layer-item--hovered');
          this.callbacks.onHoverElement?.(null);
        });

        if (matchesSearch) this.elementToItemMap.set(el, itemRow);

        const wrapper = document.createElement('div');
        wrapper.className = 'ajeito-layer-node-wrapper';
        wrapper.appendChild(itemRow);

        // Renderiza filhos se não estiver recolhido
        let childMatchedAny = false;
        if (hasChildren && !isCollapsed) {
          const childrenGroup = document.createElement('div');
          childrenGroup.className = 'ajeito-layer-children';
          childrenGroup.setAttribute('role', 'group');
          if (!query) {
            childrenGroup.id = `ajeito-layer-group-${totalCount}`;
            itemRow.setAttribute('aria-owns', childrenGroup.id);
          }
          for (const child of validChildren) {
            const childRow = buildNode(child, depth + 1);
            if (childRow) {
              childrenGroup.appendChild(childRow);
              childMatchedAny = true;
            }
          }
          wrapper.appendChild(childrenGroup);
        }

        if (query && !matchesSearch && !childMatchedAny) {
          return null;
        }
        if (query && !matchesSearch) itemRow.remove();

        return wrapper;
      };

      // Renderiza a partir de document.body
      for (const child of Array.from(document.body.children)) {
        if (child instanceof HTMLElement && !this.shouldIgnoreElement(child)) {
          const nodeEl = buildNode(child, 0);
          if (nodeEl) {
            this.treeContainerEl.appendChild(nodeEl);
          }
        }
      }

      this.countEl.textContent = `${totalCount}`;
      this.countEl.title = `${totalCount} ${totalCount === 1 ? 'camada' : 'camadas'}`;
      const isEmpty = this.treeContainerEl.childElementCount === 0;
      this.emptyStateEl.hidden = !isEmpty;
      this.treeContainerEl.hidden = isEmpty;
      this.syncSelection(this.selectionEngine.getSelectedElements(), this.selectionEngine.getSelectedElement());
      const old = this.focusLayer;
      const fallback = this.selectionEngine.getSelectedElement();
      const first = this.visibleLayers()[0];
      this.focusLayer = null;
      const target = old && this.elementToItemMap.has(old) ? old : fallback && this.elementToItemMap.has(fallback) ? fallback : first;
      this.setFocusLayer(target);
      if (restoreTreeFocus) {
        const row = target && this.elementToItemMap.get(target);
        (action && row?.querySelector(`button[data-action="${action}"]`) || row || this.searchInput).focus();
      }
    }

    visibleLayers() {
      return Array.from(this.elementToItemMap.keys());
    }

    setFocusLayer(el, focus = false) {
      const row = el && this.elementToItemMap.get(el);
      if (!el || !row) return;
      if (this.focusLayer !== el) {
        const previous = this.focusLayer && this.elementToItemMap.get(this.focusLayer);
        if (previous) {
          previous.tabIndex = -1;
          for (const button of previous.querySelectorAll('button')) button.tabIndex = -1;
        }
        this.focusLayer = el;
        row.tabIndex = 0;
        for (const button of row.querySelectorAll('button')) button.tabIndex = 0;
      }
      if (focus) row.focus();
    }

    selectLayer(el, multiple) {
      if (this.lockedElements.has(el)) {
        this.callbacks.onToast?.('Camada bloqueada. Desbloqueie para selecionar.', 'warning');
        return;
      }
      this.selectionEngine.selectElementProgrammatically(el, multiple || this.selectionEngine.isMultiSelectMode());
    }

    handleTreeKey(e, el) {
      if (e.target !== this.elementToItemMap.get(el) || e.isComposing) return;
      const list = this.visibleLayers();
      const i = list.indexOf(el);
      let next;
      switch (e.key) {
        case 'ArrowUp': next = list[i - 1]; break;
        case 'ArrowDown': next = list[i + 1]; break;
        case 'Home': next = list[0]; break;
        case 'End': next = list[list.length - 1]; break;
        case 'ArrowRight':
          if (this.collapsedNodes.has(el) && !this.searchQuery) {
            this.collapsedNodes.delete(el);
            this.refreshTree();
          } else if (list[i + 1] && el.contains(list[i + 1])) next = list[i + 1];
          break;
        case 'ArrowLeft':
          if (!this.searchQuery && this.elementToItemMap.get(el)?.getAttribute('aria-expanded') === 'true') {
            this.collapsedNodes.add(el);
            this.refreshTree();
          } else {
            let parent = el.parentElement;
            while (parent && !this.elementToItemMap.has(parent)) parent = parent.parentElement;
            next = parent ?? undefined;
          }
          break;
        case 'Enter':
        case ' ':
          this.selectLayer(el, e.shiftKey);
          break;
        default: return;
      }
      e.preventDefault();
      if (next) this.setFocusLayer(next, true);
    }

    /**
     * Sincroniza classes visuais de seleção nos itens da árvore e faz scroll até o item ativo.
     */
    syncSelection(selectedElements, primary) {
      const edit = this.drawerEl.querySelector('#ajeito-layers-edit');
      if (edit) edit.hidden = !primary;
      for (const [el, itemRow] of this.elementToItemMap.entries()) {
        const isSelected = selectedElements.includes(el);
        const isPrimary = el === primary;
        itemRow.classList.toggle('ajeito-layer-item--selected', isSelected);
        itemRow.classList.toggle('ajeito-layer-item--primary', isPrimary);
        itemRow.setAttribute('aria-selected', String(isSelected));
      }

      if (!primary) this.lastRevealedPrimary = null;

      if (primary && this.isOpen) {
        // Expande ancestrais recolhidos só quando a seleção MUDA; refresh/toggle manual não pode
        // reabrir o galho que o usuário acabou de recolher.
        if (primary !== this.lastRevealedPrimary) {
          this.lastRevealedPrimary = primary;
          let curr = primary.parentElement;
          let needsRefresh = false;
          while (curr && curr !== document.body) {
            if (this.collapsedNodes.has(curr)) {
              this.collapsedNodes.delete(curr);
              needsRefresh = true;
            }
            curr = curr.parentElement;
          }
          if (needsRefresh) {
            this.refreshTree();
          }
        }

        const activeItem = this.elementToItemMap.get(primary);
        if (activeItem) {
          activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }

      // Atualiza status no rodapé da gaveta
      if (selectedElements.length === 0) {
        this.footerStatusEl.textContent = 'Nenhum selecionado';
      } else if (selectedElements.length === 1) {
        this.footerStatusEl.textContent = '1 selecionado';
      } else {
        this.footerStatusEl.textContent = `${selectedElements.length} selecionados`;
      }
    }

    toggleElementVisibility(el) {
      if (this.hiddenElements.has(el)) {
        const prevDisplay = this.hiddenElements.get(el) || '';
        el.style.display = prevDisplay;
        this.hiddenElements.delete(el);
      } else {
        this.hiddenElements.set(el, el.style.display);
        el.style.display = 'none';
      }
    }

    toggleElementLock(el) {
      if (this.lockedElements.has(el)) {
        this.lockedElements.delete(el);
        el.removeAttribute('data-ajeito-ignore');
      } else {
        this.lockedElements.add(el);
        el.setAttribute('data-ajeito-ignore', 'true');
      }
    }

    shouldIgnoreElement(el) {
      if (el.id === 'ajeito-root' || el.hasAttribute('data-ajeito-ignore-internal')) return true;
      if (IGNORED_LAYER_TAGS.has(el.tagName)) return true;
      if (el.tagName.startsWith('ASTRO-') || el.hasAttribute('data-astro-dev-toolbar')) return true;
      return false;
    }

    bindHeaderEvents() {
      this.drawerEl.querySelector('#ajeito-layers-edit')?.addEventListener('click', () => {
        this.close();
        this.callbacks.onEditSelection?.();
      });
      this.drawerEl.querySelector('#ajeito-layers-btn-refresh')?.addEventListener('click', () => {
        this.refreshTree();
      });

      this.drawerEl.querySelector('#ajeito-layers-btn-close')?.addEventListener('click', () => {
        this.close();
      });

      this.searchInput.addEventListener('input', () => {
        this.searchQuery = this.searchInput.value;
        this.refreshTree();
      });
      this.searchInput.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' || e.isComposing) return;
        e.preventDefault();
        this.setFocusLayer(this.visibleLayers()[0], true);
      });
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/sse-client.ts
  // ============================================================================

  /**
   * Ajeito — Canal SSE Bidirecional no Canvas (`src-canvas/core/sse-client.ts`)
   * Responsável por:
   * 1. Conectar via EventSource nativo em http://localhost:PORT/events?role=browser
   * 2. Receber mensagens do servidor/agente (agent-status, toast, reload, selection) em tempo real
   * 3. Enviar eventos upstream para o servidor via POST /events sem requisições pesadas ou websockets externos
   * 4. Manter reconexão resiliente e atualizar status visual na TopBar
   */



  class AjeitoSSEClient {
    eventSource = null;
    serverUrl;
    role;
    listeners = new Map();
    isConnected = false;
    reconnectTimer = null;
    reconnectAttempts = 0;
    clientId = null;
    onStatusChange;
    pageLifecycleBound = false;
    suspendedByPageHide = false;

    constructor(options = {}) {
      const port = options.serverPort || 4747;
      this.serverUrl = options.serverUrl || `http://localhost:${port}`;
      this.role = options.role || 'browser';
      this.onStatusChange = options.onStatusChange;
    }

    connect() {
      if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
        return;
      }

      if (this.eventSource) {
        this.disconnect();
      }

      this.bindPageLifecycle();

      try {
        const url = `${this.serverUrl}/events?role=${this.role}`;
        this.eventSource = new EventSource(url);

        this.eventSource.onopen = () => {
          this.isConnected = true;
          this.reconnectAttempts = 0;
          if (this.onStatusChange) {
            this.onStatusChange(true, this.clientId);
          }
        };

        this.eventSource.onerror = () => {
          const wasConnected = this.isConnected;
          this.isConnected = false;
          // O id do handshake pertence ao stream que caiu: não reaproveitar no onopen seguinte.
          this.clientId = null;
          if (wasConnected && this.onStatusChange) {
            this.onStatusChange(false, null);
          }
          if (this.eventSource && this.eventSource.readyState === EventSource.CLOSED) {
            this.scheduleReconnect();
          }
        };

        // Handshake inicial enviado pelo servidor
        this.registerNativeListener('handshake', (raw) => {
          const data = raw;
          if (data && data.clientId) {
            this.clientId = data.clientId;
            if (this.onStatusChange) {
              this.onStatusChange(true, this.clientId);
            }
          }
        });

        // Heartbeat periódico (ping)
        this.registerNativeListener('ping', () => {
          // Mantém canal ativo
        });

        // Re-anexa quaisquer listeners previamente registrados (inclui 'handshake'/'ping':
        // os internos acima são separados, então não há duplicação de efeito).
        for (const eventName of this.listeners.keys()) {
          this.attachNativeListener(eventName);
        }
      } catch (err) {
        this.scheduleReconnect();
      }
    }

    /**
     * bfcache: o Chrome pode congelar a página no back/forward cache com o
     * EventSource ainda aberto, e o servidor segue contando um cliente "fantasma".
     * Fecha o stream no `pagehide` e reabre no `pageshow` restaurado (persisted).
     */
    bindPageLifecycle() {
      if (this.pageLifecycleBound || typeof window.addEventListener !== 'function') return;
      this.pageLifecycleBound = true;

      window.addEventListener('pagehide', () => {
        if (!this.eventSource && !this.reconnectTimer) return;
        this.disconnect();
        this.suspendedByPageHide = true;
      });

      window.addEventListener('pageshow', (e) => {
        if (e && e.persisted && this.suspendedByPageHide) {
          this.suspendedByPageHide = false;
          this.connect();
        }
      });
    }

    registerNativeListener(eventName, handler) {
      if (!this.eventSource) return;
      this.eventSource.addEventListener(eventName, (e) => {
        let data = e.data;
        try {
          data = JSON.parse(e.data);
        } catch {}
        handler(data);
      });
    }

    attachNativeListener(eventName) {
      if (!this.eventSource) return;
      this.eventSource.addEventListener(eventName, (e) => {
        let data = e.data;
        try {
          data = JSON.parse(e.data);
        } catch {}
        const handlers = this.listeners.get(eventName);
        if (handlers) {
          for (const fn of handlers) {
            try {
              fn(data, e);
            } catch (err) {
              console.error(`[Ajeito SSE Listener Error on '${eventName}']`, err);
            }
          }
        }
      });
    }

    on(eventName, listener) {
      if (!this.listeners.has(eventName)) {
        this.listeners.set(eventName, new Set());
        if (this.eventSource) {
          this.attachNativeListener(eventName);
        }
      }
      this.listeners.get(eventName).add(listener);
      return () => this.off(eventName, listener);
    }

    off(eventName, listener) {
      const set = this.listeners.get(eventName);
      if (set) {
        set.delete(listener);
      }
    }

    /**
     * Envia evento upstream para o servidor via POST /events
     */
    async emit(eventName, data = {}) {
      try {
        const res = await fetch(`${this.serverUrl}/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: eventName,
            data,
            clientId: this.clientId,
            senderRole: this.role,
            timestamp: Date.now(),
          }),
        });
        return res.ok;
      } catch (err) {
        console.warn('[Ajeito SSE Upstream Error]:', err);
        return false;
      }
    }

    /** URL base do servidor local (ex.: http://localhost:4747), usada também para GET /tailwind-theme. */
    getServerUrl() {
      return this.serverUrl;
    }

    getConnected() {
      return this.isConnected;
    }

    getClientId() {
      return this.clientId;
    }

    scheduleReconnect() {
      if (this.reconnectTimer) return;
      const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
      this.reconnectAttempts++;
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.connect();
      }, delay);
    }

    disconnect() {
      this.suspendedByPageHide = false;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
      const wasConnected = this.isConnected;
      this.isConnected = false;
      this.clientId = null;
      if (wasConnected && this.onStatusChange) {
        this.onStatusChange(false, null);
      }
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/tailwind-theme.ts
  // ============================================================================

  /**
   * Ajeito — Tema do Tailwind do projeto-alvo (`src-canvas/core/tailwind-theme.ts`)
   * O canvas roda no navegador e não lê arquivos; as cores custom do projeto chegam por dois caminhos:
   * - Tailwind v4: variáveis `--color-*` declaradas em `@theme`/`:root`, lidas do CSS da própria página
   *   (`document.styleSheets` same-origin + `getComputedStyle(document.documentElement)`).
   * - Tailwind v3: `tailwind.config.{js,cjs,mjs,ts}`, lido pelo servidor local (`GET /tailwind-theme`).
   * Ambos alimentam o registro de `tailwind-colors.ts`; a falha de qualquer um é silenciosa e nunca
   * bloqueia a UI.
   */


  const THEME_COLOR_PREFIX = '--color-';
  const THEME_MAX_COLORS = 3000;
  const THEME_MAX_RULE_DEPTH = 8;

  /**
   * Lê as variáveis `--color-*` do tema v4: os NOMES vêm das regras `:root`/`:host`/`html` das folhas
   * same-origin (inclusive dentro de `@layer`/`@media`/`@supports`); os VALORES vêm do computed do
   * `<html>`, que já resolve `var()`/`calc()` (com a declaração crua como reserva). Folhas cross-origin
   * (CORS) são ignoradas. Devolve `{ 'brand-500': 'oklch(...)' }` (sem o prefixo `--color-`).
   */
  /** Regra CSS como o Ajeito a lê (estilo/seletor/aninhadas): `CSSRule` não tipa essas chaves por subtipo. */


  function readTailwindV4ThemeColors(doc, win) {
    const raw = {};
    if (!doc || !doc.documentElement) return {};

    const isRootSelector = (selectorText) =>
      selectorText.split(',').some((part) => /^(?::root|:host|html)$/.test(part.trim()));

    const visit = (rules, depth) => {
      if (!rules || depth > THEME_MAX_RULE_DEPTH) return;
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i];
        if (!rule) continue;
        if (rule.style && typeof rule.selectorText === 'string') {
          if (isRootSelector(rule.selectorText)) {
            for (let k = 0; k < rule.style.length; k++) {
              const prop = rule.style[k];
              if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX)) {
                raw[prop] = String(rule.style.getPropertyValue(prop) || '').trim();
              }
            }
          }
          if (rule.cssRules) visit(rule.cssRules, depth + 1); // CSS aninhado
        } else if (rule.cssRules) {
          visit(rule.cssRules, depth + 1); // @layer, @media, @supports
        }
      }
    };

    const sheets = doc.styleSheets;
    for (let i = 0; sheets && i < sheets.length; i++) {
      let rules = null;
      try {
        rules = sheets[i].cssRules; // lança SecurityError em folha cross-origin
      } catch {
        continue;
      }
      visit(rules, 0);
    }

    let computed = null;
    try {
      computed = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
    } catch {}

    // Navegadores que listam custom properties no computed (Firefox) revelam também as declaradas fora
    // das folhas legíveis (folha cross-origin, style inline do <html>)
    if (computed && typeof computed.length === 'number') {
      for (let i = 0; i < computed.length; i++) {
        const prop = computed[i];
        if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX) && !(prop in raw)) raw[prop] = '';
      }
    }

    const out = {};
    let count = 0;
    for (const prop of Object.keys(raw)) {
      if (++count > THEME_MAX_COLORS) break;
      let value = '';
      try {
        value = computed ? String(computed.getPropertyValue(prop) || '').trim() : '';
      } catch {}
      value = value || raw[prop];
      const name = prop.slice(THEME_COLOR_PREFIX.length);
      if (name && value) out[name] = value;
    }
    return out;
  }

  /** Lê o tema v4 da página e o registra como fonte `'css'`. True se o registro mudou. */
  function loadTailwindV4ThemeColors(doc, win) {
    try {
      return setCustomTailwindColors('css', readTailwindV4ThemeColors(doc, win));
    } catch {
      return false;
    }
  }

  /**
   * Busca `GET <serverUrl>/tailwind-theme` (cores do tailwind.config v3) e registra a fonte `'config'`.
   * Falha de rede, resposta inválida ou timeout: silêncio (devolve false). Não lança nunca.
   */
  async function loadServerTailwindTheme(serverUrl, fetchImpl, timeoutMs = 3000) {
    const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!doFetch || !serverUrl) return false;
    let timer = null;
    try {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      if (controller) timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await doFetch(`${serverUrl}/tailwind-theme`, controller ? { signal: controller.signal } : undefined);
      if (!res || !res.ok) return false;
      const data = await res.json();
      if (!data || typeof data.colors !== 'object' || data.colors === null) return false;
      return setCustomTailwindColors('config', data.colors);
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/runtime-guard.ts
  // ============================================================================

  /**
   * Ajeito — Guard de produção (`core/runtime-guard.ts`)
   * A tag `<script data-ajeito>` fica no arquivo do projeto enquanto a sessão dura. Se ela escapar para
   * um deploy (esqueceram o `ajeito clean`), o canvas NÃO pode montar no domínio público: nada de UI,
   * nada de SSE/fetch para o servidor local. Só monta em hosts de desenvolvimento ou quando a tag pede
   * explicitamente com `data-ajeito-allow-host` (ex.: túnel/host customizado de dev).
   * Módulo puro (sem DOM): testável com a tabela de hosts em tests/runtime-guard.test.mjs.
   */

  /** Atributo da tag que libera a montagem em qualquer host (opt-in explícito). */
  const AJEITO_ALLOW_HOST_ATTR = 'data-ajeito-allow-host';



  /** Hosts de desenvolvimento por nome. */
  const DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

  /** Faixas IPv4 privadas/loopback/link-local (RFC 1918, RFC 3927, 127/8). */
  function isPrivateIPv4(host) {
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    if (!m) return false;
    const [a, b, c, d] = m.slice(1).map(Number);
    if ([a, b, c, d].some((n) => n > 255)) return false;
    if (a === 127) return true; // loopback
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 169 && b === 254) return true; // link-local
    return false;
  }

  /** IPv6 loopback, ULA (fc00::/7) e link-local (fe80::/10). */
  function isPrivateIPv6(host) {
    if (!host.includes(':')) return false;
    const h = host.toLowerCase();
    if (h === '::1' || /^0*:0*:0*:0*:0*:0*:0*:0*1$/.test(h)) return true;
    if (/^f[cd][0-9a-f]{2}:/.test(h)) return true;
    if (/^fe[89ab][0-9a-f]:/.test(h)) return true;
    return false;
  }

  /** Normaliza o hostname: minúsculo, sem colchetes de IPv6 e sem ponto final de FQDN. */
  function normalizeHostname(hostname) {
    let h = String(hostname || '').trim().toLowerCase();
    if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
    if (h.endsWith('.')) h = h.slice(0, -1);
    return h;
  }

  /**
   * Decide se o canvas pode montar neste host.
   * Liberado: localhost, 127.0.0.0/8, [::1], 0.0.0.0, `*.localhost`, `*.local` (mDNS de LAN),
   * IPv4 privados (10/8, 172.16/12, 192.168/16, 169.254/16), IPv6 ULA/link-local, `file:` e host vazio
   * (página aberta do disco); ou qualquer host quando a tag tem `data-ajeito-allow-host`.
   */
  function evaluateRuntimeGuard(input) {
    if (input.allowHostAttr) return { allowed: true, reason: 'allow-host-attr' };
    if (input.protocol === 'file:') return { allowed: true, reason: 'file-protocol' };

    const host = normalizeHostname(input.hostname);
    if (host === '') return { allowed: true, reason: 'file-protocol' };
    if (DEV_HOSTNAMES.has(host)) return { allowed: true, reason: 'dev-host' };
    if (host.endsWith('.localhost')) return { allowed: true, reason: 'dev-host' };
    if (isPrivateIPv4(host) || isPrivateIPv6(host)) return { allowed: true, reason: 'private-network' };
    if (host.endsWith('.local')) return { allowed: true, reason: 'private-network' };
    return { allowed: false, reason: 'blocked-host' };
  }

  /** Mensagem única (pt-BR) do `console.warn` quando o guard bloqueia a montagem. */
  function buildRuntimeGuardWarning(hostname) {
    return (
      `[Ajeito] Canvas NÃO montado em "${normalizeHostname(hostname)}": não é um host de desenvolvimento. ` +
      'A tag <script data-ajeito> ficou no código do projeto. Remova-a com `npx ajeito clean` (ou ' +
      '`node scripts/ajeito-cli.mjs clean`) antes do deploy. Para usar o Ajeito num host de dev ' +
      `customizado (túnel, domínio interno), adicione o atributo ${AJEITO_ALLOW_HOST_ATTR} na tag.`
    );
  }

  /** Lê a tag do Ajeito no documento (a que está executando, ou a primeira `script[data-ajeito]`). */
  function findAjeitoScriptTag(doc, current) {
    if (current && typeof current.hasAttribute === 'function' && current.hasAttribute('data-ajeito')) return current;
    try {
      return doc?.querySelector?.('script[data-ajeito]') ?? null;
    } catch {
      return null;
    }
  }

  /** A CLI grava o endereço do servidor na tag. Cópias locais do bundle mantêm o padrão. */
  function resolveAjeitoServerUrl(scriptTag) {
    const src = scriptTag?.getAttribute?.('src');
    if (src) {
      try {
        const url = new URL(src);
        if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
      } catch {
        // Um caminho relativo não identifica o servidor Ajeito.
      }
    }
    return 'http://localhost:4747';
  }

  /**
   * Avalia o guard no ambiente real (window/document). Fora de navegador (testes, SSR) devolve
   * permitido, para não mudar o comportamento de quem instancia o app à mão.
   */
  function checkRuntimeEnvironment(win, scriptTag) {
    const loc = win?.location;
    if (!loc || typeof loc.hostname !== 'string') {
      return { allowed: true, reason: 'dev-host', hostname: '' };
    }
    const allowHostAttr = Boolean(scriptTag && typeof scriptTag.hasAttribute === 'function' && scriptTag.hasAttribute(AJEITO_ALLOW_HOST_ATTR));
    const decision = evaluateRuntimeGuard({ hostname: loc.hostname, protocol: loc.protocol, allowHostAttr });
    return { ...decision, hostname: loc.hostname };
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/interaction-lock.ts
  // ============================================================================

  /**
   * Ajeito — Trava global de interação ("tela travada" enquanto o agente aplica o payload)
   * Registra, UMA vez e ANTES de todos os outros módulos do canvas (EventShield, SelectionEngine,
   * DragEngine, HUD...), ouvintes na fase de captura do `window`. Com a trava ligada eles param
   * qualquer ponteiro, roda, toque e teclado fora da raiz permitida (o cartão do overlay), tanto na
   * página quanto no próprio canvas: como rodam primeiro, `stopImmediatePropagation` impede que
   * seleção, gizmos, HUD e atalhos (Ctrl+Z, Alt+L, setas, Esc) vejam o evento. Desligada, não faz nada.
   */

  const POINTER_EVENTS = [
    'pointerdown',
    'pointerup',
    'pointermove',
    'mousedown',
    'mouseup',
    'mousemove',
    'mouseover',
    'click',
    'dblclick',
    'auxclick',
    'contextmenu',
    'touchstart',
    'touchmove',
    'touchend',
    'dragstart',
    'drop',
    'selectstart',
    'submit',
  ];
  const KEY_EVENTS = ['keydown', 'keyup', 'keypress'];

  const FOCUSABLE_SELECTOR = 'button, [href], input, [tabindex]';

  class InteractionLock {
    locked = false;
    allowRoot = null;
    onEscape;
    win;
    onPointer = (e) => this.handlePointer(e);
    onWheel = (e) => this.handleWheel(e);
    onKey = (e) => this.handleKey(e);
    onFocusIn = (e) => this.handleFocusIn(e);

    constructor(win = typeof window !== 'undefined' ? window : null) {
      this.win = win;
      if (!win || typeof win.addEventListener !== 'function') return;
      const opts = { capture: true, passive: false };
      for (const name of POINTER_EVENTS) win.addEventListener(name, this.onPointer, opts);
      win.addEventListener('wheel', this.onWheel, opts);
      for (const name of KEY_EVENTS) win.addEventListener(name, this.onKey, true);
      win.addEventListener('focusin', this.onFocusIn, true);
    }

    /** Liga a trava. `allowRoot`: única subárvore que continua recebendo ponteiro e foco. */
    lock(allowRoot, onEscape) {
      this.locked = true;
      this.allowRoot = allowRoot;
      this.onEscape = onEscape;
    }

    unlock() {
      this.locked = false;
      this.allowRoot = null;
      this.onEscape = undefined;
    }

    isLocked() {
      return this.locked;
    }

    /** O evento nasceu dentro da raiz permitida? (composedPath enxerga através do Shadow DOM.) */
    isInsideAllowed(e) {
      const root = this.allowRoot;
      if (!root) return false;
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        if (path && path.length > 0) return path.includes(root);
      }
      const target = e.target;
      return Boolean(target && typeof root.contains === 'function' && root.contains(target));
    }

    block(e, preventDefault = true) {
      if (preventDefault && e.cancelable !== false) e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    handlePointer(e) {
      if (!this.locked || this.isInsideAllowed(e)) return;
      this.block(e);
    }

    /** A roda nunca rola a página; dentro do cartão rola só a lista marcada com `data-ajeito-scroll`. */
    handleWheel(e) {
      if (!this.locked) return;
      if (this.isInsideAllowed(e) && typeof e.composedPath === 'function') {
        const scroller = e.composedPath().find(
          (n) => (n)?.hasAttribute?.('data-ajeito-scroll')
        );
        if (scroller) scroller.scrollTop += Number(e.deltaY) || 0;
      }
      this.block(e);
    }

    focusables() {
      const root = this.allowRoot;
      if (!root || typeof root.querySelectorAll !== 'function') return [];
      return (Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR))).filter(
        (el) => !(el).disabled && el.getAttribute('tabindex') !== '-1' && !el.hasAttribute('disabled')
      );
    }

    /**
     * Teclado: ninguém além do overlay vê a tecla (stopImmediatePropagation sempre). O padrão do
     * navegador só passa para ativar o botão focado (Enter/Espaço) e para atalhos do próprio navegador
     * (F5, Ctrl+R, zoom, DevTools); rolagem por teclado e o resto ficam bloqueados. Tab circula no cartão.
     */
    handleKey(e) {
      if (!this.locked) return;
      const inside = this.isInsideAllowed(e);
      const key = typeof e.key === 'string' ? e.key : '';
      if (e.type === 'keydown' && key === 'Escape' && this.onEscape && !e.isComposing) {
        this.block(e);
        this.onEscape();
        return;
      }
      if (e.type === 'keydown' && key === 'Tab') {
        this.block(e);
        this.cycleFocus(e.shiftKey);
        return;
      }
      const activation = inside && (key === 'Enter' || key === ' ' || key === 'Spacebar');
      const browserShortcut =
        /^F\d{1,2}$/.test(key) || ((e.ctrlKey || e.metaKey) && !['z', 'y', 'a'].includes(key.toLowerCase()));
      this.block(e, !(activation || browserShortcut));
    }

    cycleFocus(backwards) {
      const list = this.focusables();
      const root = this.allowRoot;
      if (list.length === 0) {
        root?.focus?.({ preventScroll: true });
        return;
      }
      const active = this.activeInside();
      const idx = active ? list.indexOf(active) : -1;
      const next = backwards
        ? list[idx <= 0 ? list.length - 1 : idx - 1]
        : list[idx < 0 || idx >= list.length - 1 ? 0 : idx + 1];
      next.focus?.({ preventScroll: true });
    }

    activeInside() {
      const root = this.allowRoot;
      if (!root) return null;
      const rootNode = typeof root.getRootNode === 'function' ? (root.getRootNode()) : null;
      const active = (rootNode && (rootNode).activeElement);
      return active && typeof root.contains === 'function' && root.contains(active) ? active : null;
    }

    /** Foco que escapa do cartão (clique programático, autofocus da página) volta para ele. */
    handleFocusIn(e) {
      if (!this.locked || this.isInsideAllowed(e)) return;
      e.stopImmediatePropagation();
      this.allowRoot?.focus?.({ preventScroll: true });
    }

    /** Remove os ouvintes (testes / desmontagem). */
    destroy() {
      const win = this.win;
      this.unlock();
      if (!win || typeof win.removeEventListener !== 'function') return;
      for (const name of POINTER_EVENTS) win.removeEventListener(name, this.onPointer, true);
      win.removeEventListener('wheel', this.onWheel, true);
      for (const name of KEY_EVENTS) win.removeEventListener(name, this.onKey, true);
      win.removeEventListener('focusin', this.onFocusIn, true);
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/core/page-instances.ts
  // ============================================================================

  /**
   * Ajeito — Instâncias iguais na página
   * Regra de produto: "Esta tela" altera TODAS as instâncias iguais do elemento editado na página atual
   * (ex.: todos os itens de uma lista). Este módulo conta essas instâncias e devolve os elementos, para o
   * HUD mostrar o alcance ("Esta tela · 8"), a seleção contornar as outras e o payload levar
   * `pageInstances` ao agente.
   *
   * Estratégias:
   * - `component` (com React Fiber no elemento): mesma tag + mesmo componente dono (nome + arquivo, como o
   *   frame primário do `componentStack`) + mesmo local do JSX quando o Fiber o expõe (`_debugSource` no
   *   React <= 18, `_debugStack` no 19), para não somar elementos diferentes do mesmo componente.
   * - `classes` (sem Fiber): mesma tag + mesma lista de classes do atributo `class` original, ordenada.
   *   Elemento sem classe não tem assinatura confiável: conta só ele.
   */



  /** Teto de instâncias contadas (a contagem para aqui para não travar a página). */
  const PAGE_INSTANCES_MAX_MATCHES = 500;
  /** Teto de candidatos examinados (mesma tag) por varredura. */
  const PAGE_INSTANCES_MAX_SCAN = 6000;

    

  /** Fiber do PRÓPRIO elemento (não sobe para ancestrais como `findReactFiberOnElement`). */
  function ownFiber(el) {
    let keys;
    try {
      keys = Object.keys(el);
    } catch {
      return null;
    }
    for (const key of keys) {
      if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
        return (el)[key] || null;
      }
    }
    return null;
  }

  function sourceOf(fiber) {
    const src = fiber && fiber._debugSource;
    if (src && src.fileName) {
      return `${normalizeSourceFilePath(src.fileName) || ''}:${typeof src.lineNumber === 'number' ? src.lineNumber : ''}`;
    }
    const stack = fiber && fiber._debugStack;
    if (stack && typeof stack.stack === 'string') {
      const parsed = parseReact19DebugStack(stack.stack);
      if (parsed.fileName) return `${parsed.fileName}:${parsed.lineNumber ?? ''}`;
    }
    return '';
  }

  function componentFileOf(fiber) {
    const src = fiber._debugSource || fiber._debugOwner?._debugSource;
    if (src && src.fileName) return normalizeSourceFilePath(src.fileName) || '';
    const stack = fiber._debugStack;
    if (stack && typeof stack.stack === 'string') return parseReact19DebugStack(stack.stack).fileName || '';
    return '';
  }

  /** Classes do atributo `class`, sem as do próprio Ajeito, ordenadas e sem repetição. */
  function normalizeClassList(value) {
    const list = String(value || '')
      .split(/\s+/)
      .filter((c) => c && !c.startsWith('ajeito-'));
    return [...new Set(list)].sort().join(' ');
  }

  function classAttrOf(el) {
    if (typeof el.getAttribute === 'function') {
      const attr = el.getAttribute('class');
      if (attr !== null && attr !== undefined) return attr;
    }
    return typeof el.className === 'string' ? el.className : '';
  }

  function signatureOf(el, originalClasses) {
    const tag = String(el.tagName || '').toLowerCase();
    const host = ownFiber(el);
    if (host) {
      let curr = host.return;
      let guard = 0;
      while (curr && guard++ < 200) {
        const name = getFiberComponentName(curr);
        if (name && !isFrameworkInternalComponent(name)) {
          return { strategy: 'component', key: `${tag}|${name}|${componentFileOf(curr)}|${sourceOf(host)}` };
        }
        curr = curr.return;
      }
    }
    const classes = normalizeClassList(originalClasses ?? classAttrOf(el));
    return { strategy: 'classes', key: classes ? `${tag}|${classes}` : null };
  }

  /** Nó do próprio canvas (shadow host `#ajeito-root` ou marcado `data-ajeito-ignore`)? */
  function isCanvasNode(el) {
    try {
      return Boolean(typeof el.closest === 'function' && el.closest('#ajeito-root, [data-ajeito-ignore]'));
    } catch {
      return false;
    }
  }

  /**
   * Encontra as instâncias iguais de `el` no documento atual (inclui o próprio `el`).
   * `originalClasses`: classes do elemento antes de qualquer prévia (do registro do store), quando houver.
   */
  function findPageInstances(el, options = {}) {
    const self = { count: 1, matchStrategy: 'classes', elements: [el] };
    if (!el || !el.tagName) return self;
    const sig = signatureOf(el, options.originalClasses);
    self.matchStrategy = sig.strategy;
    if (!sig.key) return self;

    const doc = options.root ?? (typeof document !== 'undefined' ? document : null);
    if (!doc || typeof doc.querySelectorAll !== 'function') return self;

    let candidates;
    try {
      candidates = doc.querySelectorAll(String(el.tagName).toLowerCase());
    } catch {
      return self;
    }

    const elements = [];
    let sawSelf = false;
    const limit = Math.min(candidates.length, PAGE_INSTANCES_MAX_SCAN);
    for (let i = 0; i < limit && elements.length < PAGE_INSTANCES_MAX_MATCHES; i++) {
      const cand = candidates[i];
      if (cand === el) {
        sawSelf = true;
        elements.push(el);
        continue;
      }
      if (isCanvasNode(cand)) continue;
      const other = signatureOf(cand);
      if (other.strategy === sig.strategy && other.key === sig.key) elements.push(cand);
    }
    // O próprio elemento sempre conta (pode estar fora da janela varrida ou num Shadow DOM).
    if (!sawSelf) {
      if (elements.length >= PAGE_INSTANCES_MAX_MATCHES) elements.pop();
      elements.unshift(el);
    }
    return { count: elements.length, matchStrategy: sig.strategy, elements };
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/apply-lock.ts
  // ============================================================================

  const LOCK_PHASE_TITLES = {
      queued: 'Na fila',
      delivered: 'Agente recebeu · preparando',
      working: 'Aplicando no código'
  };
  const LOCK_STATUS = {
      queued: 'O pedido aguarda um agente.',
      delivered: 'O agente está lendo o pedido.',
      working: 'O agente está editando os arquivos.'
  };
  function formatElapsed(ms) {
      const seconds = Math.max(0, Math.floor(ms / 1000));
      return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }
  class ApplyLock {
      container;
      deps;
      state = null;
      root = null;
      tick;
      previousFocus = null;
      constructor(container, deps) {
          this.container = container;
          this.deps = deps;
      }
      isLocked() {
          return this.state !== null;
      }
      matches(id) {
          return this.state?.attemptId === id;
      }
      now() {
          return this.deps.now?.() ?? Date.now();
      }
      open(payload, delivered, startedAt = this.now()) {
          if (this.state) return;
          this.state = {
              attemptId: payload.attemptId,
              sessionId: payload.sessionId,
              startedAt,
              phase: delivered === 0 ? 'queued' : 'delivered'
          };
          this.previousFocus = this.container.activeElement || document.activeElement;
          const root = document.createElement('div');
          root.className = 'ajeito-apply-lock';
          root.setAttribute('data-ajeito-ignore', 'true');
          root.innerHTML = `
        <div class="ajeito-apply-lock-card" role="dialog" aria-modal="true" aria-labelledby="ajeito-apply-lock-title" aria-describedby="ajeito-apply-lock-status" tabindex="-1">
          <div class="ajeito-apply-lock-head">
            <span class="ajeito-apply-lock-spinner" aria-hidden="true"></span>
            <h2 class="ajeito-apply-lock-title" id="ajeito-apply-lock-title"></h2>
            <span class="ajeito-apply-lock-timer" role="timer" aria-label="Tempo decorrido"></span>
          </div>
          <p class="ajeito-apply-lock-status" id="ajeito-apply-lock-status" aria-live="polite"></p>
          <div class="ajeito-apply-lock-plan">
            <div class="ajeito-apply-lock-plan-label">Alterações enviadas</div>
            <ul class="ajeito-apply-plan-list" data-ajeito-scroll="true">${renderApplyPlanHtml(buildApplyPlan(payload))}</ul>
          </div>
          <p class="ajeito-apply-lock-help">Você pode liberar a tela enquanto o agente continua aplicando.</p>
          <div class="ajeito-apply-lock-actions">
            <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-apply-lock-release" id="ajeito-apply-lock-release">Liberar tela</button>
          </div>
        </div>`;
          this.container.appendChild(root);
          this.root = root;
          root.querySelector('#ajeito-apply-lock-release')?.addEventListener('click', ()=>this.release('user'));
          const card = root.querySelector('.ajeito-apply-lock-card');
          if (card) {
              this.deps.guard.lock(card, ()=>this.release('user'));
              card.focus({
                  preventScroll: true
              });
          }
          this.renderState();
          this.tick = setInterval(()=>this.renderTimer(), 1000);
          this.deps.onLockChange?.(true);
      }
      handleApplyStatus(event) {
          const current = this.state;
          if (!current || !event?.phase || event.attemptId !== current.attemptId) return;
          if (event.sessionId && event.sessionId !== current.sessionId) return;
          if (event.phase === 'failed' || event.phase === 'done') {
              this.release(event.phase, event.message);
              return;
          }
          if (current.phase === 'working' && event.phase !== 'working') return;
          current.phase = event.phase;
          this.renderState(event.message);
      }
      release(reason, message, toast = true) {
          if (!this.state) return;
          const id = this.state.attemptId;
          this.state = null;
          clearInterval(this.tick);
          this.deps.guard.unlock();
          this.root?.remove();
          this.root = null;
          if (this.previousFocus?.isConnected) this.previousFocus.focus({
              preventScroll: true
          });
          this.previousFocus = null;
          this.deps.onLockChange?.(false);
          if (id && reason === 'user') this.deps.onRelease?.(id);
          if (!toast) return;
          if (reason === 'done') this.deps.onToast(message || 'Código atualizado.', 'success', 4000);
          else if (reason === 'failed') this.deps.onToast(message || 'O agente não conseguiu aplicar.', 'error', 6000);
          else if (reason === 'user') this.deps.onToast('Tela liberada. O agente pode continuar aplicando.', 'info', 3500);
      }
      renderState(message) {
          if (!this.state || !this.root) return;
          const phase = this.state.phase;
          this.root.setAttribute('data-phase', phase);
          const title = this.root.querySelector('.ajeito-apply-lock-title');
          if (title) title.textContent = LOCK_PHASE_TITLES[phase];
          const status = this.root.querySelector('.ajeito-apply-lock-status');
          if (status) status.textContent = message || LOCK_STATUS[phase];
          this.renderTimer();
      }
      renderTimer() {
          const timer = this.root?.querySelector('.ajeito-apply-lock-timer');
          if (timer && this.state) timer.textContent = formatElapsed(this.now() - this.state.startedAt);
      }
  }

  // ============================================================================
  // MÓDULO: src-canvas/index.ts
  // ============================================================================

  /**
   * Ajeito — Bootstrapper Principal do Canvas Interativo (`src-canvas/index.ts`)
   * Orquestra a inicialização de todos os módulos no Main World da aplicação em `localhost`:
   * - `ShadowHost` (isolamento visual em `#ajeito-root` com tokens "Ajeito UI Pro")
   * - `SessionStore` (histórico Before/After, TargetScope, DesignFidelity e cálculo WCAG 2.1)
   * - `EventShield` (bloqueio de cliques nativos durante a prototipação + Shift+Enter + Ctrl+Z + Setas)
   * - `SelectionEngine` (hover/click sem DevTools, Alt+Scroll drill-down e navegação em containers)
   * - `SelectionOverlay` (caixa de seleção estilo Figma + pílula atômica + cor dinâmica + 8 alças)
   * - `FloatingHUD` (inspector contextual Figma UI3 com abas Design/Dev Mode, breadcrumbs e scrubbers)
   * - `TopBarBridge` (toolbar flutuante no rodapé e envio via `POST http://localhost:4747/apply`)
   * - `ApplyLock` + `InteractionLock` (overlay "aplicando no código" que trava a tela até o `apply-status` done)
   * - Supressão do Astro Dev Toolbar (`<astro-dev-toolbar>`)
   */





  // Tag `<script data-ajeito>` capturada na avaliação do script (depois, `document.currentScript` é null).
  const AJEITO_BOOT_SCRIPT =
    typeof document !== 'undefined' ? findAjeitoScriptTag(document, document.currentScript) : null;

  class AjeitoCanvasApp {
    shadowHost;
    store;
    shield;
    selectionEngine;
    overlay;
    gizmos;
    dragEngine;
    hud;
    topbar;
    layersDrawer;
    sseClient;
    interactionLock;
    applyLock;
    /** true quando o guard de produção bloqueou a montagem (instância inerte: sem UI, SSE ou fetch). */
    blockedByRuntimeGuard = false;

    constructor() {
      // Guard de produção: fora de host de desenvolvimento (e sem `data-ajeito-allow-host` na tag) o
      // canvas não monta nada, não abre SSE nem faz fetch ao servidor local; avisa UMA vez no console.
      const guard = checkRuntimeEnvironment(typeof window !== 'undefined' ? window : undefined, AJEITO_BOOT_SCRIPT);
      if (!guard.allowed) {
        this.blockedByRuntimeGuard = true;
        if (typeof window !== 'undefined' && !window.__AJEITO_GUARD_WARNED__) {
          window.__AJEITO_GUARD_WARNED__ = true;
          console.warn(buildRuntimeGuardWarning(guard.hostname));
        }
        return;
      }

      // Trava global de interação: registra os ouvintes de captura ANTES de todos os outros módulos,
      // para o overlay de "aplicando" barrar seleção, HUD, gizmos e atalhos (eles nem veem o evento).
      this.interactionLock = new InteractionLock(window);

      // 0. Supressão transparente do Astro Dev Toolbar para não interferir na interface do Ajeito
      AjeitoCanvasApp.suppressAstroDevToolbar();

      this.shadowHost = new ShadowHost();
      this.store = new SessionStore();
      this.store.isolateTabDraft();
      const serverUrl = resolveAjeitoServerUrl(AJEITO_BOOT_SCRIPT);

      this.shield = new EventShield({
        onUndoShortcut: () => this.handleUndo(),
        onRedoShortcut: () => this.handleRedo(),
        onEscapePressed: () => {
          if (this.topbar?.dismissInner()) return;
          if (this.hud.activeScrub) { this.hud.activeScrub.cancel(); return; }
          if (this.hud.openMenu) {
            const trigger = this.hud.openMenu.trigger;
            this.hud.closeFieldMenu();
            trigger.focus({ preventScroll: true });
            return;
          }
          if (this.layersDrawer?.isDrawerOpen() && this.layersDrawer.hasFocus()) { this.layersDrawer.close(); return; }
          const focused = this.shadowHost.getShadowRoot().activeElement;
          const details = focused?.closest('details[open]');
          if (details) {
            details.open = false;
            details.querySelector('summary')?.focus();
            return;
          }
          if (focused && this.hud.hudEl.contains(focused)) { this.hud.onClose?.(); return; }
          this.clearSelection();
        },
        onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
        onToggleLayersShortcut: () => this.toggleLayersDrawer(),
        onSelectParentShortcut: () => {
          const res = this.selectionEngine.selectParentComponentOrElement();
          if (res) {
            this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
          } else {
            this.shadowHost.showToast('Já está no topo da hierarquia.', 'info', 1500);
          }
        },
        onSelectChildShortcut: () => {
          const res = this.selectionEngine.selectChildComponentOrElement();
          if (res) {
            this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
          } else {
            this.shadowHost.showToast('Este elemento não tem filhos.', 'info', 1500);
          }
        },
      });

      this.overlay = new SelectionOverlay(
        this.shadowHost.getOverlayLayer(),
        this.store,
        (resizedEl) => {
          this.gizmos.syncPositions();
          if (this.hud.activeElement === resizedEl) this.hud.refresh();
        },
        (ancestorEl) => {
          this.selectionEngine.selectElementProgrammatically(ancestorEl);
        },
        (event) => {
          this.dragEngine.startDrag(event.clientX, event.clientY, {
            pointerId: event.pointerId,
            shiftKey: event.shiftKey,
            altKey: event.altKey,
          });
        }
      );

      this.gizmos = new GizmoHandles(
        this.shadowHost.getOverlayLayer(),
        this.store,
        () => {
          this.overlay.scheduleSync();
          this.hud.refresh();
        }
      );

      this.dragEngine = new DragEngine(
        this.shadowHost.getOverlayLayer(),
        this.store,
        () => {
          this.overlay.scheduleSync();
          this.gizmos.syncPositions();
          this.hud.refresh();
        },
        (msg, variant) => this.shadowHost.showToast(msg, variant)
      );

      this.hud = new FloatingHUD(
        this.shadowHost.getUILayer(),
        this.store,
        this.shield,
        () => {
          this.refreshInstanceOutlines();
          this.overlay.scheduleSync();
          this.gizmos.syncPositions();
        },
        (ancestorEl) => {
          this.selectionEngine.selectElementProgrammatically(ancestorEl);
        },
        () => {
          const res = this.selectionEngine.selectParentComponentOrElement();
          if (res) {
            this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
          }
        },
        () => {
          const res = this.selectionEngine.selectChildComponentOrElement();
          if (res) {
            this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
          }
        },
        (msg, variant) => this.shadowHost.showToast(msg, variant)
      );

      this.selectionEngine = new SelectionEngine({
        isMultiSelectMode: () => this.topbar.isMultiSelectMode(),
        onHoverChange: (el) => {
          this.overlay.setHoveredElement(el);
        },
        onSelectChange: (el, listCtx, allSelected) => {
          const selectionList = allSelected && allSelected.length > 0 ? allSelected : (el ? [el] : []);
          this.notifySelectionBoundary(el);
          this.syncPageInstances(el, listCtx);
          this.overlay.setSelectedElement(el, selectionList);
          this.gizmos.setSelectedElement(el);
          this.dragEngine.setSelectedElement(el);
          this.hud.showForElement(el, listCtx, selectionList);
          this.layersDrawer?.syncSelection(selectionList, el);
          this.topbar?.setHasSelection(Boolean(el));
        },
        onDoubleClickInlineEdit: (el) => {
          this.hud.enableInlineTextEdit(el);
          this.shadowHost.showToast('Editando texto · Enter confirma, Esc cancela', 'info');
        },
        // O pointerdown é cancelado pelo SelectionEngine (suprime o mousedown de compatibilidade),
        // então o arraste começa aqui e não por um listener de mousedown no DragEngine.
        onPointerDownOnSelection: (x, y, mods) => {
          this.dragEngine.startDrag(x, y, mods);
        },
      });
      this.dragEngine.setInlineEditingProbe(() => this.hud.isInlineEditing());

      this.layersDrawer = new LayersDrawer(
        this.shadowHost.getUILayer(),
        this.selectionEngine,
        this.store,
        {
          onHoverElement: (el) => this.overlay.setHoveredElement(el),
          onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
          onEditSelection: () => this.hud.hudEl.querySelector('[role="tab"][aria-selected="true"]')?.focus(),
          onStateChange: (isOpen) => {
            this.topbar.setLayersOpen(isOpen);
            if (!isOpen) this.topbar.focusControl('ajeito-btn-layers');
          },
        }
      );

      this.hud.onClose = () => {
        this.clearSelection();
        this.topbar.focusControl('ajeito-btn-layers');
      };
      this.hud.onResizeDimension = (el, dimension, value) => this.overlay.resizeDimension(el, dimension, value);

      this.topbar = new TopBarBridge(
        this.shadowHost.getUILayer(),
        this.store,
        {
          onToggleEditMode: (enabled) => this.setEditMode(enabled),
          onToggleLayers: () => this.toggleLayersDrawer(),
          onSelectParent: () => {
            const parent = this.selectionEngine.selectParentElement();
            if (!parent) {
              this.shadowHost.showToast('Já está no elemento raiz.', 'info');
            }
          },
          onUndo: () => this.handleUndo(),
          onRedo: () => this.handleRedo(),
          onClearSession: () => this.handleClearSession(),
          onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
          onApplyChange: (attempt) => {
            if (!attempt.released && this.topbar.canShowApplyOverlay() && !this.applyLock.isLocked() && attempt.payload &&
              this.store.getModificationCount() === 0 && !this.hud.isInlineEditing() &&
              (attempt.phase === 'delivered' || attempt.phase === 'working')) {
              this.applyLock.open(attempt.payload, 1, attempt.deliveryAt ?? attempt.startedAt);
            }
            if (!this.applyLock.matches(attempt.id)) return;
            if (attempt.phase === 'uncertain') this.applyLock.release('timeout', null, false);
            else if (attempt.phase !== 'sending') this.applyLock.handleApplyStatus({
              attemptId: attempt.id, sessionId: attempt.sessionId, phase: attempt.phase, message: attempt.message,
            });
          },
        },
        serverUrl
      );

      // Overlay de "aplicando no código": abre quando o /apply é aceito e fecha no apply-status done/failed
      this.applyLock = new ApplyLock(this.shadowHost.getShadowRoot(), {
        guard: this.interactionLock,
        onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
        onLockChange: (locked) => {
          this.topbar.setApplyLocked(locked);
          if (!locked && !this.shadowHost.getShadowRoot().activeElement) this.topbar.focusControl('ajeito-btn-apply');
        },
        onRelease: (id) => this.topbar.releaseApply(id),
      });

      // Instâncias iguais na página (pageInstances do payload): recontadas a cada envio
      this.store.setPageInstanceCounter((el, rec) => {
        const res = findPageInstances(el, { originalClasses: rec.originalClasses });
        return { count: res.count, matchStrategy: res.matchStrategy };
      });

      // Inicializa canal SSE bidirecional com o servidor local
      this.sseClient = new AjeitoSSEClient({
        serverUrl,
        onStatusChange: (connected) => {
          this.topbar.setSSEStatus(connected);
        },
      });

      // Quantos agentes estão em `ajeito wait`: distingue "servidor conectado" de "agente escutando"
      this.sseClient.on('agent-listening', (data) => {
        this.topbar.setAgentListeners(data && typeof data.listeners === 'number' ? data.listeners : null);
      });

      this.sseClient.on('agent-status', (data) => {
        if (data && data.message) {
          this.topbar.setAgentStatus(data.message);
        }
      });

      // Progresso da aplicação do payload (queued -> delivered -> working -> done/failed)
      this.sseClient.on('apply-status', (data) => {
        this.topbar.handleApplyStatus(data);
      });

      this.sseClient.on('toast', (data) => {
        if (data?.message && (!data.attemptId || this.topbar.ownsAttempt(data.attemptId))) {
          this.shadowHost.showToast(data.message, data.type || 'info', data.durationMs || 2500);
        }
      });

      this.sseClient.on('reload', () => {
        // O CSS pode ter mudado (HMR do tema v4); o pré-carregamento das classes se refaz sozinho
        loadTailwindV4ThemeColors(document, window);
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
      });

      this.sseClient.on('highlight', (data) => {
        if (data && typeof data.selector === 'string' && data.selector) {
          let target = null;
          try {
            target = document.querySelector(data.selector);
          } catch {
            this.shadowHost.showToast(`Seletor inválido recebido do agente: ${data.selector}`, 'warning');
            return;
          }
          if (target instanceof HTMLElement) {
            // `selectElement` não existe no SelectionEngine (TypeError ao receber o evento SSE).
            this.selectionEngine.selectElementProgrammatically(target);
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });

      this.sseClient.connect();

      // Cores custom do projeto: Tailwind v4 (`--color-*` do CSS da página) e Tailwind v3 (tailwind.config
      // lido pelo servidor). Falhas são silenciosas e nada aqui bloqueia a UI; ao chegar o tema, o HUD
      // redesenha e o pré-carregamento das classes dos elementos já selecionados é recalculado.
      this.loadProjectTheme();
      window.addEventListener('load', () => this.loadProjectTheme(false), { once: true });

      const restored = this.store.restoreFromLocalStorage();
      this.topbar.restoreAttempts();
      this.setEditMode(this.store.isEditMode());
      if (restored) {
        const restoredCount = this.store.getModificationCount();
        this.shadowHost.showToast(
          `Sessão restaurada · ${restoredCount} ${restoredCount === 1 ? 'elemento' : 'elementos'}`,
          'info',
          3000
        );
      } else {
        this.shadowHost.showToast(SELECT_ELEMENT_HINT, 'info');
      }
    }

    /**
     * Elemento selecionado num `<iframe>` (caixa opaca) ou dentro de Shadow DOM aberto: anota a fronteira
     * no registro (vai no payload como `boundaryContext`) e avisa no HUD (toast) e no console, uma vez
     * por elemento, o que NÃO é editável com segurança.
     */
    lastBoundaryNotified = null;
    /** Selecionado cujas instâncias iguais estão contornadas, e as outras instâncias (sem ele). */
    instanceOutlineOwner = null;
    instanceOutlineOthers = [];
    listOutlineOthers = [];

    notifySelectionBoundary(el) {
      if (!el) {
        this.lastBoundaryNotified = null;
        return;
      }
      let boundary = null;
      try {
        boundary = describeSelectionBoundary(el, (host) => buildDeterministicSelector(host));
      } catch {
        return;
      }
      if (!boundary) return;
      this.store.setBoundaryContext(el, boundary);
      if (this.lastBoundaryNotified === el) return;
      this.lastBoundaryNotified = el;
      this.shadowHost.showToast(boundary.warning, boundary.kind === 'iframe' ? 'warning' : 'info', 4500);
      console.info(`[Ajeito] ${boundary.warning}`);
    }

    /**
     * Conta as instâncias iguais do selecionado ("Esta tela" altera todas): grava no registro para o
     * HUD mostrar "Esta tela · N" e contorna as outras na página. Roda antes do HUD desenhar.
     */
    syncPageInstances(el, listCtx) {
      this.instanceOutlineOwner = el;
      this.instanceOutlineOthers = [];
      this.listOutlineOthers = [];
      if (!el) {
        this.overlay.setPageInstances([]);
        return;
      }
      try {
        const rec = this.store.ensureRecord(el, listCtx ?? null);
        const res = findPageInstances(el, { originalClasses: rec.originalClasses });
        rec.pageInstances = { count: res.count, matchStrategy: res.matchStrategy };
        this.instanceOutlineOthers = res.elements.filter((other) => other !== el);
        SelectionEngine.detectListContext(el, (item, peers) => {
          const path = [];
          for (let child = el; child !== item && child.parentElement; child = child.parentElement) {
            path.unshift(Array.from(child.parentElement.children).indexOf(child));
          }
          this.listOutlineOthers = peers.filter((peer) => peer !== item).flatMap((peer) => {
            const counterpart = path.reduce((node, index) => node?.children[index], peer);
            return counterpart instanceof HTMLElement ? [counterpart] : [];
          });
        });
      } catch {
        this.instanceOutlineOthers = [];
      }
      this.refreshInstanceOutlines();
    }

    /**
     * Contorna as outras instâncias iguais do selecionado, sem recontar. Com "Lista → Só este" em
     * Esta tela, a mudança vale só para o item escolhido: os contornos somem.
     */
    refreshInstanceOutlines() {
      const el = this.instanceOutlineOwner;
      const rec = el ? this.store.getRecord(el) : undefined;
      const scope = rec && resolveEffectiveScope(rec).kind;
      this.overlay.setPageInstances(scope === 'list' ? this.listOutlineOthers : scope === 'page' ? this.instanceOutlineOthers : []);
    }

    /** Carrega as cores do tema do projeto-alvo e atualiza o HUD se algo mudou. */
    loadProjectTheme(fetchServerConfig = true) {
      try {
        if (loadTailwindV4ThemeColors(document, window)) this.hud.refresh();
      } catch {}
      if (!fetchServerConfig) return;
      loadServerTailwindTheme(this.sseClient.getServerUrl())
        .then((changed) => {
          if (changed) this.hud.refresh();
        })
        .catch(() => {});
    }

    /**
     * Suprime o Astro Dev Toolbar injetando regra CSS global no Light DOM
     * para que ele nunca sobreponha nem capture ponteiros durante a sessão de design.
     */
    static suppressAstroDevToolbar() {
      if (typeof document === 'undefined') return;
      if (document.getElementById('ajeito-suppress-astro')) return;

      const style = document.createElement('style');
      style.id = 'ajeito-suppress-astro';
      style.textContent = `
        astro-dev-toolbar,
        [data-astro-dev-toolbar] {
          display: none !important;
          visibility: hidden !important;
          pointer-events: none !important;
          opacity: 0 !important;
          position: absolute !important;
          top: -99999px !important;
          left: -99999px !important;
          width: 0 !important;
          height: 0 !important;
          z-index: -99999 !important;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    setEditMode(enabled) {
      if (enabled) {
        // A seleção precisa registrar seus ouvintes ANTES do shield: o shield bloqueia `dblclick`
        // com stopImmediatePropagation na fase de captura e, se rodasse primeiro, a edição de texto
        // inline por duplo clique nunca chegaria ao SelectionEngine.
        this.selectionEngine.enable();
        this.shield.enable();
        this.dragEngine.enable();
      } else {
        this.shield.disable();
        this.selectionEngine.disable();
        this.dragEngine.disable();
        this.clearSelection();
      }
    }

    clearSelection() {
      this.selectionEngine.clearSelection();
    }

    toggleLayersDrawer() {
      const isOpen = this.layersDrawer.toggle();
      this.topbar.setLayersOpen(isOpen);
    }

    handleUndo() {
      const restoredEl = this.store.undoLastAction();
      if (restoredEl) {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
      } else {
        this.shadowHost.showToast('Nada para desfazer.', 'info');
      }
    }

    handleRedo() {
      const restoredEl = this.store.redoLastAction();
      if (restoredEl) {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
      } else {
        this.shadowHost.showToast('Nada para refazer.', 'info');
      }
    }

    handleClearSession() {
      this.store.clearSession(true);
      this.clearSelection();
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
      this.shadowHost.showToast('Alterações descartadas.', 'info');
    }

    handleKeyboardNudge(dx, dy, isShiftHeld) {
      const selectedList = this.selectionEngine.getSelectedElements();
      if (selectedList.length === 0) return;

      for (const el of selectedList) {
        const parent = el.parentElement;
        const computed = window.getComputedStyle(el);
        const startMt = parseFloat(computed.marginTop || '0') || 0;
        const startMl = parseFloat(computed.marginLeft || '0') || 0;
        const nextMt = startMt + dy;
        const nextMl = startMl + dx;

        // Só grava o eixo que mudou: antes, ← → também gravava marginTop "0px → 0px" (entrada de
        // undo e diff fantasma no payload).
        if (dy !== 0) {
          this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isShiftHeld,
          });
        }
        if (dx !== 0) {
          this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isShiftHeld,
          });
        }

        const nudgeResult = this.store.recordNudgeOffset(el, dx, dy, isShiftHeld);

        if (selectedList.length === 1) {
          if (nudgeResult.layoutTranslation === 'auto-margin') {
            if (nudgeResult.autoMarginDirection === 'left') {
              el.style.marginLeft = 'auto';
              this.store.recordStyleChange(el, 'marginLeft', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isShiftHeld,
              });
            } else if (nudgeResult.autoMarginDirection === 'right') {
              el.style.marginRight = 'auto';
              this.store.recordStyleChange(el, 'marginRight', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isShiftHeld,
              });
            } else if (nudgeResult.autoMarginDirection === 'top') {
              el.style.marginTop = 'auto';
              this.store.recordStyleChange(el, 'marginTop', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isShiftHeld,
              });
            } else if (nudgeResult.autoMarginDirection === 'bottom') {
              el.style.marginBottom = 'auto';
              this.store.recordStyleChange(el, 'marginBottom', 'auto', {
                actionType: 'drag-nudged',
                exactValueRequested: isShiftHeld,
              });
            }
          } else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined && parent) {
            const parentComp = window.getComputedStyle(parent);
            const isGrid = parentComp.display.includes('grid');
            const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
            const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
            parent.style[prop] = `${nudgeResult.gapValuePx}px`;
            this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
              actionType: 'drag-nudged',
              exactValueRequested: isShiftHeld,
            });
          }
        }
      }

      const primary = this.selectionEngine.getSelectedElement();
      if (primary?.parentElement && primary.parentElement !== document.body) {
        this.dragEngine.showDistanceGuidesForElement(primary);
      }

      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
    }

    getStore() {
      return this.store;
    }

    getSSEClient() {
      return this.sseClient;
    }

    getSelectionEngine() {
      return this.selectionEngine;
    }
  }

  // Inicialização automática caso carregado diretamente como módulo no navegador
  // (no bundle, este bloco é trocado pelo mount() do IIFE; o guard de produção fica no construtor).

  function mount() {
    if (!window.__AJEITO_INSTANCE__) {
      window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
