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

      // Pós-MVP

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
                                                      

  /**
   * Eventos trafegados no Canal SSE Bidirecional entre Navegador, Servidor e Agente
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

      // Se o usuário está editando texto inline com contentEditable, permite posicionar o cursor
      if (this.isInlineEditingText) {
        const target = e.target;
        if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
          return;
        }
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    handleKeydown(e) {
      if (!this.active) return;

      // Se o foco está num input dentro do #ajeito-root ou em edição de texto inline, não intercepta digitação
      if (EventShield.isEventInsideAjeitoUI(e) || this.isInlineEditingText) {
        // Durante a edição inline o Esc pertence ao editor (cancelEdit). Se o shield fechasse o HUD
        // aqui, finishCurrentInlineEdit() confirmaria o texto antes do cancelamento.
        if (e.key === 'Escape' && !this.isInlineEditingText && this.callbacks.onEscapePressed) {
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

      // Atalho Global: Alt+L para alternar gaveta de árvore de camadas (Layers)
      if (e.altKey && e.key.toLowerCase() === 'l' && this.callbacks.onToggleLayersShortcut) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onToggleLayersShortcut();
        return;
      }

      // Atalho Global: Ctrl+Z / Cmd+Z para Desfazer última alteração no Ajeito
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onUndoShortcut?.();
        return;
      }

      // Atalho Global: Ctrl+Shift+Z / Cmd+Shift+Z ou Ctrl+Y / Cmd+Y para Refazer última alteração no Ajeito
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onRedoShortcut?.();
        return;
      }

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
  // MÓDULO: src-canvas/core/fiber-inspector.ts
  // ============================================================================

  /**
   * Ajeito — Fiber Inspector & Classificador de Design Atômico (Main World)
   * Como o script do Ajeito roda diretamente no Main World da página (100% Skill),
   * temos acesso nativo a `__reactFiber$`, `__vueParentComponent`, Svelte meta
   * e atributos de compiladores sem precisar de ponte de extensão.
   */



  const ATOM_NAME_PATTERNS =
    /^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;

  const MOLECULE_NAME_PATTERNS =
    /(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;

  const ORGANISM_NAME_PATTERNS =
    /(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;

  const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;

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
    return Boolean(node.nodeType === 1 && typeof node.tagName === 'string');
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
          result[key] = `[DOM: <${(val).nodeName?.toLowerCase()}>]`;
          count++;
          continue;
        }
      }

      // Detecção de React Element ($$typeof)
      if (val && typeof val === 'object' && (val.$$typeof || (val)._isReactElement)) {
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
          const text = (node.textContent || (node).nodeValue || '').trim();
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
  // MÓDULO: src-canvas/core/selection-engine.ts
  // ============================================================================

  /**
   * Ajeito — Selection Engine (Raycasting, Alt+Scroll Drill-down, Stretched Links e Detecção de `.map()`)
   * Permite selecionar qualquer elemento sem abrir o DevTools, navegar entre
   * Átomo <-> Molécula <-> Organismo girando a roda do mouse com `Alt` pressionado,
   * subir para containers pais (Cards, Listas, Sections) e detectar listas repetidas.
   */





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
    lastHandledPointerTime = 0;
    lastPointerDownTime = 0;
    lastPointerDownTarget = null;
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
      window.addEventListener('mousemove', this.boundMouseMove, true);
      window.addEventListener('pointerdown', this.boundPointerDown, true);
      window.addEventListener('mousedown', this.boundMouseDown, true);
      window.addEventListener('dblclick', this.boundDoubleClick, true);
      window.addEventListener('wheel', this.boundWheelDrilldown, { capture: true, passive: false });
    }

    disable() {
      if (!this.enabled) return;
      this.enabled = false;
      window.removeEventListener('mousemove', this.boundMouseMove, true);
      window.removeEventListener('pointerdown', this.boundPointerDown, true);
      window.removeEventListener('mousedown', this.boundMouseDown, true);
      window.removeEventListener('dblclick', this.boundDoubleClick, true);
      window.removeEventListener('wheel', this.boundWheelDrilldown, true);
      this.setHoveredElement(null);
    }

    getSelectedElement() {
      return this.selectedElement;
    }

    getSelectedElements() {
      return [...this.selectedElements];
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
      this.selectElementProgrammatically(null);
    }

    /**
     * Obtém a hierarquia de ancestrais visíveis de um elemento até o document.body
     * para exibição na barra de breadcrumbs.
     */
    static getElementHierarchy(el, maxDepth = 6) {
      const hierarchy = [el];
      let parent = el.parentElement;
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
        parent = parent.parentElement;
      }
      return hierarchy;
    }

    /**
     * Sobe um nível na árvore DOM (ex: do Átomo `<button>` ou link `<a>` para a Molécula `.card` pai).
     */
    selectParentElement() {
      const base = this.selectedElement || this.hoveredElement;
      if (!base) return null;

      let parent = base.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        if (parent.id === 'ajeito-root' || parent.hasAttribute('data-ajeito-ignore')) {
          parent = parent.parentElement;
          continue;
        }
        const rect = parent.getBoundingClientRect();
        // Pula wrappers invisíveis de 0px
        if (rect.width > 2 && rect.height > 2) {
          this.selectElementProgrammatically(parent);
          return parent;
        }
        parent = parent.parentElement;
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
    static detectListContext(el) {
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
          const targetFirstClass = candidate.classList[0] || '';

          const matchingSiblings = validChildren.filter((sib) => {
            if (sib.tagName !== targetTag) return false;
            if (targetFirstClass && sib.classList.contains(targetFirstClass)) return true;
            return candidate.classList.length === 0 && sib.classList.length === 0;
          });

          if (matchingSiblings.length >= 2 && matchingSiblings.length >= validChildren.length * 0.6) {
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
      const rawEl = document.elementFromPoint(clientX, clientY);
      if (!rawEl) return null;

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
      if (rawEl.id === 'ajeito-root' || rawEl.closest('#ajeito-root')) return null;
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
            return parent;
          }
        }
      }

      return rawEl;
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
      if (!this.enabled || e.button !== 0) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target) {
        if (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]'))) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        const now = Date.now();
        // Segundo pointerdown rápido no mesmo alvo = início de duplo clique: não sobe para o pai,
        // senão a edição inline (dblclick) abriria no container em vez do texto clicado.
        const isDoubleClickSequence =
          now - this.lastPointerDownTime < 450 && this.lastPointerDownTarget === target;
        this.lastPointerDownTime = now;
        this.lastPointerDownTarget = target;
        this.lastHandledPointerTime = now;

        // Multi-seleção com Shift+Click
        if (e.shiftKey) {
          this.selectElementProgrammatically(target, true);
          return;
        }

        // Se havia múltiplos elementos e o usuário clicou sem Shift, seleciona apenas este
        if (this.selectedElements.length > 1) {
          this.selectElementProgrammatically(target, false);
          return;
        }

        // Clique no elemento já selecionado: sobe para o container pai (Card / List / Div)
        if (
          !isDoubleClickSequence &&
          this.selectedElement &&
          (target === this.selectedElement || this.selectedElement.contains(target))
        ) {
          const parent = this.selectParentElement();
          if (parent) return;
        }

        this.selectElementProgrammatically(target, false);
      }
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

        if (e.shiftKey) {
          this.selectElementProgrammatically(target, true);
          return;
        }

        this.selectElementProgrammatically(target, false);
      }
    }

    handleDoubleClick(e) {
      if (!this.enabled) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      const target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      const isVoidOrExcluded =
        !target ||
        IGNORED_TAGS.has(target.tagName) ||
        ['IMG', 'VIDEO', 'CANVAS', 'HR', 'BR', 'IFRAME', 'AUDIO'].includes(target.tagName);
      const hasText = Boolean(target && (target.textContent || '').trim().length > 0);
      // Permite edição de texto em botões, títulos, spans, badges e cards com ícones filhos
      const isAcceptableTextContainer =
        target &&
        !isVoidOrExcluded &&
        hasText &&
        (target.children.length <= 6 || Array.from(target.children).every((c) => ['SVG', 'I', 'SPAN', 'STRONG', 'B', 'EM', 'U', 'CODE', 'SMALL', 'A'].includes(c.tagName)));

      if (target && isAcceptableTextContainer) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onDoubleClickInlineEdit(target);
      }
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
  // MÓDULO: src-canvas/core/session-store.ts
  // ============================================================================

  /**
   * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
   * Guarda todas as mutações feitas pelo usuário na sessão atual, calcula o contraste WCAG
   * em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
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
  
  function resolveTailwindColor(name) {
    if (name === 'white') return '#ffffff';
    if (name === 'black') return '#000000';
    if (name === 'transparent') return 'transparent';
    if (name.startsWith('[') && name.endsWith(']')) {
      const raw = name.slice(1, -1);
      return raw.startsWith('#') ? raw : `#${raw}`;
    }
    const parts = name.split('-');
    if (parts.length >= 2) {
      const col = parts[0];
      const shade = parts[1];
      if (TAILWIND_PALETTE[col]?.[shade]) {
        return TAILWIND_PALETTE[col][shade];
      }
    }
    return null;
  }
  
  
  
  class SessionStore {
    sessionId;
    records = new Map();
    undoStack = [];
    redoStack = [];
    designFidelity = 'snap-to-system';
    userNotes = '';
    changeListeners = new Set();
    counter = 0;
    isPerformingRedo = false;
    originalStyleAttrs = new WeakMap();
    autoPersistenceEnabled = true;
    customStorageKey;
    customStorageProvider;
    editModeEnabled = true;
  
    constructor() {
      this.sessionId = `ajeito-${Date.now().toString(36)}`;
    }
  
    onChange(listener) {
      this.changeListeners.add(listener);
      return () => this.changeListeners.delete(listener);
    }
  
    emitChange() {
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
  
    getModificationCount() {
      return this.records.size;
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
      if (existing) return existing;
  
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
        selectorPath: buildDeterministicSelector(el),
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
  
      SessionStore.preloadExistingClasses(el, record);
  
      this.records.set(el, record);
      return record;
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
      this.emitChange();
    }
  
    /**
     * Atualiza o escopo de lista (`all-items` vs `single-item`).
     */
    setElementListScope(el, listScope) {
      const record = this.ensureRecord(el);
      record.listContext.listScope = listScope;
      this.emitChange();
    }
  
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
  
      // 1. Aplica o nível base (default)
      for (const prop of propsToApply) {
        const baseDiff = record.cascadeDiffs?.default?.[prop];
        if (baseDiff) {
          el.style[prop] = SessionStore.toInlinePreviewValue(prop, baseDiff);
        } else {
          el.style[prop] = '';
        }
      }
  
      // 2. Se o estado selecionado for uma pseudo-classe (hover, focus, active, open, disabled), aplica seus overrides subordinados
      if (target !== 'default' && record.cascadeDiffs?.[target]) {
        for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
          el.style[prop] = SessionStore.toInlinePreviewValue(prop, diff);
        }
        if (record.cascadeDiffs[target]['backgroundColor']) {
          el.style.backgroundImage = 'none';
        }
      }
  
      // 3. Sincroniza a folha de estilo de simulação dinâmica para preservar :hover e :focus reais
      this.syncDynamicPreviewStylesheet(el, record);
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
  
    syncDynamicPreviewStylesheet(el, record) {
      if (typeof document === 'undefined') return;
      let sheet = document.getElementById('ajeito-preview-sheet');
      if (!sheet) {
        sheet = document.createElement('style');
        sheet.id = 'ajeito-preview-sheet';
        document.head?.appendChild(sheet);
      }
  
      const id = el.getAttribute ? el.getAttribute('data-ajeito-id') || record.id : record.id;
      const cssRules = [];
  
      if (record.cascadeDiffs?.hover && Object.keys(record.cascadeDiffs.hover).length > 0) {
        const hasBg = Boolean(record.cascadeDiffs.hover.backgroundColor);
        const bgImageRule = hasBg ? ' background-image: none !important;' : '';
        const hoverProps = Object.entries(record.cascadeDiffs.hover)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${SessionStore.toInlinePreviewValue(p, d)} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:not([data-ajeito-editing-base="true"]):hover { ${hoverProps}${bgImageRule} }`);
      }
  
      if (record.cascadeDiffs?.focus && Object.keys(record.cascadeDiffs.focus).length > 0) {
        const focusProps = Object.entries(record.cascadeDiffs.focus)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${SessionStore.toInlinePreviewValue(p, d)} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusProps} }`);
      }
  
      if (record.cascadeDiffs?.active && Object.keys(record.cascadeDiffs.active).length > 0) {
        const activeProps = Object.entries(record.cascadeDiffs.active)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${SessionStore.toInlinePreviewValue(p, d)} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:active { ${activeProps} }`);
      }
  
      if (record.cascadeDiffs?.disabled && Object.keys(record.cascadeDiffs.disabled).length > 0) {
        const disabledProps = Object.entries(record.cascadeDiffs.disabled)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${SessionStore.toInlinePreviewValue(p, d)} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:disabled, [data-ajeito-id="${id}"][disabled], [data-ajeito-id="${id}"][aria-disabled="true"], [data-ajeito-id="${id}"][data-disabled] { ${disabledProps} }`);
      }
  
      (this)._previewCssMap = (this)._previewCssMap || new Map();
      (this)._previewCssMap.set(id, cssRules.join('\n'));
  
      let fullCss = '';
      for (const r of (this)._previewCssMap.values()) {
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
  
      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
      this.emitChange();
    }
  
    /**
     * Obtém o estilo efetivo considerando a cascata CSS (Base -> Estado Ativo)
     * e indica se o valor exibido é herdado da base ou sobrescrito no estado.
     */
    getEffectiveStyle(el, cssProperty, target) {
      const record = this.records.get(el);
      const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';
  
      // 1. Se estiver em estado pseudo-classe e houver override específico para esse estado
      if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
        const diff = record.cascadeDiffs[activeTarget][cssProperty];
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
  
      // 3. Fallback do ComputedStyle original do navegador
      const computed = window.getComputedStyle(el);
      const val = (computed)[cssProperty] || el.style[cssProperty] || '';
      return {
        value: val,
        isInherited: activeTarget !== 'default',
      };
    }
  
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
      return TAILWIND_PALETTE;
    }
  
    /**
     * Resolve um token de cor do Tailwind (ex: "slate-900", "blue-500", "white") para seu valor hexadecimal.
     */
    static resolveTailwindColor(name) {
      return resolveTailwindColor(name);
    }
  
    /**
     * Identifica se uma cor hexadecimal corresponde a um token oficial do Tailwind CSS.
     */
    static findTailwindToken(hex) {
      if (!hex) return null;
      const lower = hex.toLowerCase().trim();
      if (lower === '#ffffff') return { family: 'base', shade: 'white', token: 'white', hex: '#ffffff' };
      if (lower === '#000000') return { family: 'base', shade: 'black', token: 'black', hex: '#000000' };
  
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
     * Pré-carrega classes utilitárias existentes no HTML/JSX do elemento para a estrutura de cascata,
     * indexando estilos da base e de modificadores (:hover, :focus, :active, :disabled, open).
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
  
      const tokens = rawClass.split(/\s+/).filter(Boolean);
  
      for (const token of tokens) {
        let stateTarget = 'default';
        let utility = token;
  
        if (token.startsWith('hover:')) {
          stateTarget = 'hover';
          utility = token.slice(6);
        } else if (token.startsWith('focus:') || token.startsWith('focus-visible:') || token.startsWith('focus-within:')) {
          stateTarget = 'focus';
          utility = token.replace(/^focus(-visible|-within)?:/, '');
        } else if (token.startsWith('active:')) {
          stateTarget = 'active';
          utility = token.slice(7);
        } else if (token.startsWith('disabled:')) {
          stateTarget = 'disabled';
          utility = token.slice(9);
        } else if (token.startsWith('data-[state=open]:') || token.startsWith('data-[state=active]:') || token.startsWith('aria-expanded:')) {
          stateTarget = 'open';
          utility = token.replace(/^(data-\[state=(open|active)\]:|aria-expanded:)/, '');
        } else if (token.includes(':')) {
          continue;
        }
  
        record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};
  
        const parsed = SessionStore.parseTailwindUtility(utility);
        if (parsed) {
          for (const [prop, val] of Object.entries(parsed)) {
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
  
    /**
     * Aplica e registra uma mutação de estilo CSS no elemento, calculando contraste WCAG
     * sempre que cores forem alteradas e preservando a flag `exactValueRequested`.
     */
    recordStyleChange(el, cssProperty, newValue, options = {}) {
      const computedBefore = window.getComputedStyle(el).getPropertyValue(
        cssProperty.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
      );
      const previousInline = el.style[cssProperty] || '';
  
      const record = this.ensureRecord(el);
      const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';
      const existingDiff =
        stateTarget === 'default'
          ? record.styleDiff[cssProperty]
          : record.cascadeDiffs?.[stateTarget]?.[cssProperty];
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
  
      const originalBefore = existingDiff ? existingDiff.before : computedBefore || previousInline;
  
      record.cascadeDiffs = record.cascadeDiffs || {};
      record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};
  
      const detectedToken =
        options.tokenName ||
        ((cssProperty === 'backgroundColor' || cssProperty === 'color' || cssProperty === 'borderColor') &&
        newValue.startsWith('#')
          ? SessionStore.findTailwindToken(newValue)?.token
          : undefined);
  
      const isExact =
        options.exactValueRequested ??
        (this.designFidelity === 'exact-pixel' || (detectedToken ? false : SessionStore.isNonGridPixelValue(newValue)));
  
      const primaryRole = record.componentStack[0]?.atomicRole || 'atom';
      let twIntent =
        options.tailwindIntent ||
        SessionStore.inferTailwindIntent(cssProperty, newValue, stateTarget, { atomicRole: primaryRole });
  
      if (twIntent && stateTarget !== 'default' && !twIntent.startsWith(`${stateTarget}:`)) {
        twIntent = `${stateTarget}:${twIntent}`;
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
      };
  
      // Salva no ramo correspondente da cascata CSS
      record.cascadeDiffs[stateTarget][cssProperty] = diffEntry;
  
      // Preserva compatibilidade e acessibilidade direta em styleDiff
      if (stateTarget === 'default') {
        record.styleDiff[cssProperty] = diffEntry;
      } else {
        record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
      }
  
      // Coordena transições no inline style para pré-visualização ao vivo
      if (['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'transition'].includes(cssProperty)) {
        try {
          const propDiff = record.cascadeDiffs?.[stateTarget]?.transitionProperty || record.cascadeDiffs?.default?.transitionProperty;
          const prop = propDiff ? SessionStore.toInlinePreviewValue('transitionProperty', propDiff) : 'all';
          const dur = record.cascadeDiffs?.[stateTarget]?.transitionDuration?.after || record.cascadeDiffs?.default?.transitionDuration?.after || '200ms';
          const ease = record.cascadeDiffs?.[stateTarget]?.transitionTimingFunction?.after || record.cascadeDiffs?.default?.transitionTimingFunction?.after || 'ease-in-out';
          el.style.transition = SessionStore.buildTransitionShorthand(prop, dur, ease);
        } catch {}
      }
  
      // Se o elemento for display: inline e estiver recebendo padding/margin/width/height/minHeight,
      // converte para inline-block para que a edição manual tenha impacto visual real imediato
      if (
        ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height', 'minHeight'].includes(cssProperty) &&
        typeof window !== 'undefined' &&
        typeof window.getComputedStyle === 'function'
      ) {
        try {
          const compDisplay = window.getComputedStyle(el).display;
          if (compDisplay === 'inline') {
            el.style.display = 'inline-block';
          }
        } catch {}
      }
  
      // Se estiver definindo borderWidth > 0, garante borderStyle: solid caso não haja
      if (cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
        if (!record.cascadeDiffs[stateTarget]?.borderStyle && !el.style.borderStyle) {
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
            el.style.overflow = 'hidden';
            if (!record.styleDiff.overflow) {
              record.styleDiff.overflow = {
                before: comp.overflow,
                after: 'hidden',
                tailwindIntent: 'overflow-hidden',
                stateTarget,
              };
            }
          }
        } catch {}
      }
  
      // Aplica o preview no DOM de acordo com o estado ativo
      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
  
      this.addActionFlag(record, options.actionType || 'style-changed');
  
      // Se mudou largura ou altura/minHeight, sincroniza também em geometryDiff
      if (cssProperty === 'width' || cssProperty === 'height' || cssProperty === 'minHeight') {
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
      record.accessibilityCheck = SessionStore.computeElementContrast(el);
  
      this.undoStack.push({
        element: el,
        selectorPath: buildDeterministicSelector(el),
        type: 'style',
        cssProperty,
        previousInlineValue: previousInline,
        newValue,
        previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
        styleOptions: { ...options, stateTarget },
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
  
    /**
     * Registra edição de texto inline (`dblclick`), com suporte à preservação cirúrgica de nós filhos
     * (ícones JSX, badges e slots), detecção de interpolações dinâmicas e formatação rich-text.
     */
    recordTextChange(el, originalText, newText, details) {
      if (originalText === newText && (!details?.originalHtml || details.originalHtml === details.currentHtml)) {
        return;
      }
      const record = this.ensureRecord(el);
      const existing = record.textDiff;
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
  
      record.textDiff = {
        changed: true,
        original: existing ? existing.original : originalText,
        current: newText,
        originalHtml: existing?.originalHtml || details?.originalHtml,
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
  
      this.undoStack.push({
        element: el,
        selectorPath: buildDeterministicSelector(el),
        type: 'text',
        previousText: originalText,
        newText,
        previousHtml: details?.originalHtml,
        newHtml: details?.currentHtml,
        textDetails: details,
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
  
    /**
     * Executa animação fluida FLIP (First, Last, Invert, Play) ao alterar elementos no DOM.
     * Transiciona os irmãos suavemente de sua posição inicial para a posição final com curva de interpolação bezier.
     */
    static animateFlip(container, mutateFn, duration = 260) {
      return new Promise((resolve) => {
        if (
          typeof window === 'undefined' ||
          typeof requestAnimationFrame === 'undefined' ||
          !container ||
          typeof container.getBoundingClientRect !== 'function'
        ) {
          mutateFn();
          resolve();
          return;
        }
  
        const children = Array.from(container.children).filter(
          (c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
        );
  
        // 1. FIRST: Coordenadas iniciais
        const firstRects = new Map();
        for (const child of children) {
          firstRects.set(child, child.getBoundingClientRect());
        }
  
        // 2. LAST: Mutação no DOM
        mutateFn();
  
        // 3. INVERT: Mede coordenadas finais e calcula delta
        const toAnimate = [];
        for (const child of children) {
          const first = firstRects.get(child);
          if (!first) continue;
          const last = child.getBoundingClientRect();
          const dx = first.left - last.left;
          const dy = first.top - last.top;
  
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            toAnimate.push({ el: child, dx, dy });
            child.style.transition = 'none';
            child.style.transform = `translate(${dx}px, ${dy}px)`;
            child.style.willChange = 'transform';
          }
        }
  
        if (toAnimate.length === 0) {
          resolve();
          return;
        }
  
        // 4. PLAY: No frame seguinte, remove o transform e aplica a transição suave
        requestAnimationFrame(() => {
          for (const item of toAnimate) {
            void item.el.offsetWidth; // Força reflow síncrono do layout
          }
  
          requestAnimationFrame(() => {
            let completed = 0;
            const total = toAnimate.length;
            const cleanup = (el) => {
              el.style.transition = '';
              el.style.transform = '';
              el.style.willChange = '';
              completed++;
              if (completed >= total) {
                resolve();
              }
            };
  
            for (const item of toAnimate) {
              item.el.style.transition = `transform ${duration}ms cubic-bezier(0.2, 0, 0, 1)`;
              item.el.style.transform = '';
  
              let cleaned = false;
              const handler = (evt) => {
                if (evt.target === item.el && (evt).propertyName === 'transform') {
                  if (cleaned) return;
                  cleaned = true;
                  item.el.removeEventListener('transitionend', handler);
                  cleanup(item.el);
                }
              };
  
              item.el.addEventListener('transitionend', handler);
  
              // Timeout de segurança caso o transitionend não seja disparado
              setTimeout(() => {
                if (cleaned) return;
                cleaned = true;
                item.el.removeEventListener('transitionend', handler);
                cleanup(item.el);
              }, duration + 60);
            }
          });
        });
      });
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
  
      // Mutação DOM sob Animação Fluida FLIP
      SessionStore.animateFlip(parent, () => {
        if (newIndex > previousIndex) {
          parent.insertBefore(el, targetSibling.nextSibling);
        } else {
          parent.insertBefore(el, targetSibling);
        }
      });
  
      const record = this.ensureRecord(el);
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
        selectorPath: buildDeterministicSelector(el),
        type: 'reorder',
        parent,
        parentSelector: buildDeterministicSelector(parent),
        previousIndex,
        newIndex,
        previousSibling,
        targetSibling: newIndex > previousIndex ? targetSibling.nextSibling : targetSibling,
      });
  
      if (!this.isPerformingRedo) {
        this.redoStack = [];
      }
  
      this.persistToLocalStorage();
      this.emitChange();
    }
  
    /**
     * Desfaz a última alteração realizada na sessão (`Ctrl+Z`).
     */
    undoLastAction() {
      const last = this.undoStack.pop();
      if (!last) return null;
  
      if (last.type === 'style' && last.cssProperty) {
        const prop = last.cssProperty;
        (last.element.style)[prop] = last.previousInlineValue || '';
        const rec = this.records.get(last.element);
        if (rec) {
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
          rec.accessibilityCheck = SessionStore.computeElementContrast(last.element);
          this.cleanupEmptyRecord(last.element);
        }
      } else if (last.type === 'text') {
        if (typeof last.previousHtml === 'string') {
          last.element.innerHTML = last.previousHtml;
        } else if (typeof last.previousText === 'string') {
          last.element.textContent = last.previousText;
        }
        const rec = this.records.get(last.element);
        if (rec) {
          delete rec.textDiff;
          this.cleanupEmptyRecord(last.element);
        }
      } else if (last.type === 'reorder' && last.parent) {
        const parent = last.parent;
        const element = last.element;
        const prevSibling = last.previousSibling || null;
        SessionStore.animateFlip(parent, () => {
          parent.insertBefore(element, prevSibling);
        });
        const rec = this.records.get(element);
        if (rec) {
          delete rec.layoutAction;
          this.cleanupEmptyRecord(element);
        }
      }
  
      this.redoStack.push(last);
      this.persistToLocalStorage();
      this.emitChange();
      return last.element;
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
      const map = (this)._previewCssMap;
      if (map?.delete(id)) {
        const sheet = document.getElementById('ajeito-preview-sheet');
        if (sheet) sheet.textContent = Array.from(map.values()).join('\n');
      }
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
              selectorPath: rec.selectorPath || buildDeterministicSelector(el),
              tagName: rec.tagName,
              targetScope: rec.targetScope,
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
  
        if (
          activeRecords.length === 0 &&
          this.undoStack.length === 0 &&
          this.redoStack.length === 0 &&
          !this.userNotes
        ) {
          storage.removeItem(key);
          return true;
        }
  
        const serializedUndo = this.undoStack.map((entry) => ({
          selectorPath: entry.selectorPath || (entry.element ? buildDeterministicSelector(entry.element) : ''),
          type: entry.type,
          cssProperty: entry.cssProperty,
          previousInlineValue: entry.previousInlineValue,
          newValue: entry.newValue,
          styleOptions: entry.styleOptions,
          previousText: entry.previousText,
          newText: entry.newText,
          previousHtml: entry.previousHtml,
          newHtml: entry.newHtml,
          previousDiffEntry: entry.previousDiffEntry,
          parentSelector: entry.parent ? (entry.parentSelector || buildDeterministicSelector(entry.parent)) : undefined,
          previousIndex: entry.previousIndex,
          newIndex: entry.newIndex,
        }));
  
        const serializedRedo = this.redoStack.map((entry) => ({
          selectorPath: entry.selectorPath || (entry.element ? buildDeterministicSelector(entry.element) : ''),
          type: entry.type,
          cssProperty: entry.cssProperty,
          previousInlineValue: entry.previousInlineValue,
          newValue: entry.newValue,
          styleOptions: entry.styleOptions,
          previousText: entry.previousText,
          newText: entry.newText,
          previousHtml: entry.previousHtml,
          newHtml: entry.newHtml,
          previousDiffEntry: entry.previousDiffEntry,
          parentSelector: entry.parent ? (entry.parentSelector || buildDeterministicSelector(entry.parent)) : undefined,
          previousIndex: entry.previousIndex,
          newIndex: entry.newIndex,
        }));
  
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
        };
  
        storage.setItem(key, JSON.stringify(state));
        return true;
      } catch {
        return false;
      }
    }
  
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
  
        let restoredCount = 0;
  
        if (Array.isArray(state.records) && typeof document !== 'undefined') {
          for (const item of state.records) {
            if (!item.selectorPath) continue;
            let el = null;
            try {
              el = document.querySelector(item.selectorPath);
            } catch {}
            if (!el) continue;
  
            const rec = this.ensureRecord(el);
            rec.targetScope = item.targetScope || 'instance-only';
            if (item.canvasActions) rec.canvasActions = item.canvasActions;
            if (item.geometryDiff) rec.geometryDiff = item.geometryDiff;
            if (item.layoutAction) rec.layoutAction = item.layoutAction;
            if (item.cascadeDiffs) rec.cascadeDiffs = item.cascadeDiffs;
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
              if (item.textDiff.currentHtml) {
                el.innerHTML = item.textDiff.currentHtml;
              } else if (item.textDiff.current) {
                el.textContent = item.textDiff.current;
              }
            }
  
            // Re-aplica a cascata UMA vez, no estado ativo do elemento (normalmente "default").
            // Antes, iterava todos os estados e o último (disabled) ficava "preso" no preview.
            if (item.cascadeDiffs) {
              this.applyStatePreview(el, rec.behaviorContext?.activeStateTarget || 'default');
            }
  
            rec.accessibilityCheck = SessionStore.computeElementContrast(el);
            restoredCount++;
          }
        }
  
        // Restaura pilhas de Undo e Redo conectando aos elementos reais
        if (Array.isArray(state.undoStack) && typeof document !== 'undefined') {
          this.undoStack = [];
          for (const item of state.undoStack) {
            let el = null;
            try {
              el = document.querySelector(item.selectorPath);
            } catch {}
            if (!el) continue;
            let parent;
            if (item.parentSelector) {
              try {
                parent = (document.querySelector(item.parentSelector)) || undefined;
              } catch {}
            }
  
            this.undoStack.push({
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
              previousDiffEntry: item.previousDiffEntry,
              parent,
              parentSelector: item.parentSelector,
              previousIndex: item.previousIndex,
              newIndex: item.newIndex,
            });
          }
        }
  
        if (Array.isArray(state.redoStack) && typeof document !== 'undefined') {
          this.redoStack = [];
          for (const item of state.redoStack) {
            let el = null;
            try {
              el = document.querySelector(item.selectorPath);
            } catch {}
            if (!el) continue;
            let parent;
            if (item.parentSelector) {
              try {
                parent = (document.querySelector(item.parentSelector)) || undefined;
              } catch {}
            }
  
            this.redoStack.push({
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
              previousDiffEntry: item.previousDiffEntry,
              parent,
              parentSelector: item.parentSelector,
              previousIndex: item.previousIndex,
              newIndex: item.newIndex,
            });
          }
        }
  
        this.emitChange();
        return restoredCount > 0 || this.undoStack.length > 0;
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
      try {
        storage.removeItem(customKey || this.getStorageKey());
      } catch {}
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
          if (rec.textDiff?.originalHtml) {
            el.innerHTML = rec.textDiff.originalHtml;
          } else if (rec.textDiff?.original) {
            el.textContent = rec.textDiff.original;
          }
        }
      }
      this.records.clear();
      this.undoStack = [];
      this.redoStack = [];
      this.userNotes = '';
      this.clearLocalStorage();
      this.emitChange();
    }
  
    /**
     * Calcula a taxa de contraste WCAG 2.1 entre a cor do texto (`color`)
     * e a cor de fundo efetiva (`backgroundColor`) do elemento ou de seus ancestrais.
     * Suporta amostragem de gradientes (linear/radial) e imagens, identificando o pior caso
     * de contraste (WCAG SC 1.4.3) e oferecendo sugestão matemática de auto-correção para 4.5:1.
     */
    static computeElementContrast(el, customFgHex, customBgHex) {
      const computed = window.getComputedStyle(el);
      const fgRgb =
        (customFgHex ? SessionStore.parseCssColorToRgb(customFgHex) : null) ||
        SessionStore.parseCssColorToRgb(computed.color) || [15, 23, 42];
      const fgHex = SessionStore.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);
  
      const sampling = SessionStore.resolveBackgroundSampling(el, customBgHex);
      const lumFg = SessionStore.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
  
      let minRatio = Infinity;
      let maxRatio = -Infinity;
      let worstBgHex = sampling.primaryHex;
  
      for (const bgHex of sampling.sampledBackgrounds) {
        const bgRgb = SessionStore.parseCssColorToRgb(bgHex) || [255, 255, 255];
        const lumBg = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
        const brightest = Math.max(lumFg, lumBg);
        const darkest = Math.min(lumFg, lumBg);
        const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;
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
  
      const autoFixResult = SessionStore.calculateAutoFixColor(
        fgHex,
        sampling.sampledBackgrounds,
        4.5,
        isLargeText
      );
  
      return {
        foregroundHex: fgHex,
        backgroundHex: worstBgHex,
        contrastRatio: minRatio,
        wcagLevel,
        isLargeText,
        backgroundType: sampling.backgroundType,
        sampledBackgrounds: sampling.sampledBackgrounds,
        minContrastRatio: minRatio,
        maxContrastRatio: maxRatio,
        worstBackgroundHex: worstBgHex,
        autoFixHex: autoFixResult.autoFixHex,
        canAutoFix: minRatio < 4.5,
      };
    }
  
    /**
     * Resolve a amostragem de fundo do elemento analisando hierarquia DOM,
     * CSS gradients (linear, radial, conic), URLs de imagem de fundo e tags <img> sobrepostas.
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
            const parsed = SessionStore.parseCssColorToRgb(comp.backgroundColor, true);
            if (parsed) foundSolidRgb = parsed;
          }
  
          if (foundGradientStr || foundImageUrl || foundImageEl) {
            break;
          }
        }
        curr = curr.parentElement;
      }
  
      // 1. Caso Fundo com Gradiente
      if (foundGradientStr) {
        // Fundo sob o gradiente = background-color do próprio elemento + ancestrais (alpha blending)
        const backdrop = foundGradientEl
          ? SessionStore.compositeSolidBackground(foundGradientEl) || [255, 255, 255]
          : null;
        const extractedRgb = SessionStore.extractColorsFromCssString(foundGradientStr, backdrop);
        if (extractedRgb.length > 0) {
          const hexList = Array.from(
            new Set(extractedRgb.map((c) => SessionStore.rgbToHex(c[0], c[1], c[2])))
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
        const sampledRgb = SessionStore.sampleImageBackground(foundImageEl || el);
        const hexList = sampledRgb.map((c) => SessionStore.rgbToHex(c[0], c[1], c[2]));
        if (hexList.length === 0) {
          const fallbackHex = foundSolidRgb
            ? SessionStore.rgbToHex(foundSolidRgb[0], foundSolidRgb[1], foundSolidRgb[2])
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
      const composited = SessionStore.compositeSolidBackground(el);
      const solidRgb = composited || foundSolidRgb;
      const solidHex = solidRgb
        ? SessionStore.rgbToHex(solidRgb[0], solidRgb[1], solidRgb[2])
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
    static compositeSolidBackground(el) {
      if (typeof window === 'undefined' || !window.getComputedStyle) return null;
      const layers = [];
      let curr = el;
      while (curr) {
        const bg = window.getComputedStyle(curr).backgroundColor || '';
        const m = bg
          .trim()
          .toLowerCase()
          .match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/);
        if (m) {
          let a = 1;
          if (m[4] !== undefined) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
          if (a > 0) {
            layers.push([parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10), Math.min(1, a)]);
            if (a >= 1) break;
          }
        } else if (bg && bg !== 'transparent') {
          const rgb = SessionStore.parseCssColorToRgb(bg, true);
          if (rgb) {
            layers.push([rgb[0], rgb[1], rgb[2], 1]);
            break;
          }
        }
        curr = curr.parentElement;
      }
      if (layers.length === 0) return null;
      let out = [255, 255, 255];
      for (let i = layers.length - 1; i >= 0; i--) {
        const [r, g, b, a] = layers[i];
        out = [
          Math.round(r * a + out[0] * (1 - a)),
          Math.round(g * a + out[1] * (1 - a)),
          Math.round(b * a + out[2] * (1 - a)),
        ];
      }
      return out;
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
        const parsed = SessionStore.parseCssColorToRgb(rgbMatch[0]);
        if (parsed) colors.push(parsed);
      }
  
      // 2. Cores Hex (#fff, #ffffff, #ffffffff)
      const hexRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
      let hexM;
      while ((hexM = hexRegex.exec(cssStr)) !== null) {
        const parsed = SessionStore.parseCssColorToRgb(hexM[0]);
        if (parsed) colors.push(parsed);
      }
  
      // 3. Cores HSL
      const hslRegex = /hsla?\(\s*[\d.]+\s*(?:deg)?[,\s]+[\d.]+%[,\s]+[\d.]+(?:%|\s*[,/\s]+[\d.]+%?)?\)/gi;
      let hslM;
      while ((hslM = hslRegex.exec(cssStr)) !== null) {
        const parsed = SessionStore.parseCssColorToRgb(hslM[0]);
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
        return SessionStore.parseCssColorToRgb(bg) || [255, 255, 255];
      });
  
      const fgRgb = SessionStore.parseCssColorToRgb(fgHex) || [15, 23, 42];
      const [h, s, origL] = SessionStore.rgbToHsl(fgRgb[0], fgRgb[1], fgRgb[2]);
  
      const evalContrastAgainstAll = (testRgb) => {
        const lumFg = SessionStore.relativeLuminance(testRgb[0], testRgb[1], testRgb[2]);
        let minRatio = Infinity;
        let worstHex = safeBgList[0];
        for (let i = 0; i < bgRgbList.length; i++) {
          const bgRgb = bgRgbList[i];
          const lumBg = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
          const brightest = Math.max(lumFg, lumBg);
          const darkest = Math.min(lumFg, lumBg);
          const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;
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
        bgRgbList.reduce((acc, c) => acc + SessionStore.relativeLuminance(c[0], c[1], c[2]), 0) /
        bgRgbList.length;
  
      // 1. Busca por Escurecimento (diminuir Lightness mantendo Tom/Saturação)
      let bestDarkenL = null;
      let bestDarkenRatio = 0;
      for (let l = origL; l >= 0; l--) {
        const rgb = SessionStore.hslToRgb(h, s, l);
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
        const rgb = SessionStore.hslToRgb(h, s, l);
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
          chosenRgb = SessionStore.hslToRgb(h, s, bestDarkenL);
        } else if (bestLightenL !== null) {
          chosenRgb = SessionStore.hslToRgb(h, s, bestLightenL);
        }
      } else {
        // Fundo predominantemente escuro: prioriza clarear
        if (bestLightenL !== null) {
          chosenRgb = SessionStore.hslToRgb(h, s, bestLightenL);
        } else if (bestDarkenL !== null) {
          chosenRgb = SessionStore.hslToRgb(h, s, bestDarkenL);
        }
      }
  
      // Se mantendo a saturação ainda não alcança (ex: amarelo muito vivo ou fundo misto), desatura para preto ou branco
      if (!chosenRgb) {
        const blackEval = evalContrastAgainstAll([0, 0, 0]);
        const whiteEval = evalContrastAgainstAll([255, 255, 255]);
        chosenRgb = blackEval.minRatio >= whiteEval.minRatio ? [0, 0, 0] : [255, 255, 255];
      }
  
      const finalEval = evalContrastAgainstAll(chosenRgb);
      const autoFixHex = SessionStore.rgbToHex(chosenRgb[0], chosenRgb[1], chosenRgb[2]);
  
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
        const parsed = SessionStore.parseCssColorToRgb(bg, true);
        if (parsed) return parsed;
        curr = curr.parentElement;
      }
      return [255, 255, 255];
    }
  
    static parseCssColorToRgb(cssColor, ignoreTransparent = false) {
      if (!cssColor) return null;
      const trimmed = cssColor.trim().toLowerCase();
      if (trimmed === 'transparent') return ignoreTransparent ? null : [255, 255, 255];
  
      const NAMED_COLORS = {
        black: [0, 0, 0],
        white: [255, 255, 255],
        red: [239, 68, 68],
        blue: [59, 130, 246],
        green: [34, 197, 94],
        yellow: [234, 179, 8],
        gray: [100, 116, 139],
        slate: [15, 23, 42],
      };
      if (NAMED_COLORS[trimmed]) {
        return NAMED_COLORS[trimmed];
      }
  
      const rgbaMatch = trimmed.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/);
      if (rgbaMatch) {
        let alpha = 1;
        if (rgbaMatch[4] !== undefined) {
          alpha = rgbaMatch[4].endsWith('%')
            ? parseFloat(rgbaMatch[4]) / 100
            : parseFloat(rgbaMatch[4]);
        }
        if (ignoreTransparent && alpha < 0.1) return null;
        const r = parseInt(rgbaMatch[1], 10);
        const g = parseInt(rgbaMatch[2], 10);
        const b = parseInt(rgbaMatch[3], 10);
        if (alpha < 1 && !ignoreTransparent) {
          return [
            Math.round(r * alpha + 255 * (1 - alpha)),
            Math.round(g * alpha + 255 * (1 - alpha)),
            Math.round(b * alpha + 255 * (1 - alpha)),
          ];
        }
        return [r, g, b];
      }
  
      const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
      if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3) {
          return [
            parseInt(hex[0] + hex[0], 16),
            parseInt(hex[1] + hex[1], 16),
            parseInt(hex[2] + hex[2], 16),
          ];
        }
        if (hex.length === 4) {
          return [
            parseInt(hex[0] + hex[0], 16),
            parseInt(hex[1] + hex[1], 16),
            parseInt(hex[2] + hex[2], 16),
          ];
        }
        if (hex.length === 6 || hex.length === 8) {
          return [
            parseInt(hex.slice(0, 2), 16),
            parseInt(hex.slice(2, 4), 16),
            parseInt(hex.slice(4, 6), 16),
          ];
        }
      }
  
      const hslMatch = trimmed.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?(?:[\s,/]+[\d.]+%?)?\s*\)$/i);
      if (hslMatch) {
        return SessionStore.hslToRgb(
          parseFloat(hslMatch[1]),
          parseFloat(hslMatch[2]),
          parseFloat(hslMatch[3])
        );
      }
  
      return null;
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
  
    /**
     * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
     */
    buildPayload() {
      const activeModifications = Array.from(this.records.values()).filter(
        (rec) =>
          Object.keys(rec.styleDiff).length > 0 ||
          Boolean(rec.textDiff?.changed) ||
          Boolean(rec.geometryDiff) ||
          Boolean(rec.layoutAction)
      );
  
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
        modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
      };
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
  };

  // ============================================================================
  // MÓDULO: src-canvas/ui/floating-hud.ts
  // ============================================================================

  /**
   * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
   * Exibe os controles contextuais ao lado do elemento selecionado:
   * 1. Abas de Modo: `Design` vs `Dev Mode`
   * 2. Trilha de Navegação Hierárquica (Breadcrumbs DOM: `ul > li > div.card > a`)
   * 3. Seletor de Escopo de Aplicação (`Só na Tela`, `Comp. Base`, `DS + Docs`)
   * 4. Seletor de Escopo de Lista (`Todos os itens` vs `Só este item`)
   * 5. CASCATA CSS: Estados e Comportamentos (`Padrão`, `Hover`, `Foco`, `Aberto`)
   *    + Ação explícita `+ Adicionar Foco (Borda / Ring)` para novos comportamentos
   * 6. Swatches de Cor Profissionais com Hex em fonte monoespaçada + EyeDropper + WCAG 2.1 ao vivo
   * 7. Scrubber Inputs Estilo Figma com Pointer Lock API (arraste infinito e aceleração com teclas modificadoras Shift/Alt/Ctrl)
   * 8. Edição de texto inline ao dar duplo clique
   */
  
  
  
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  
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
    const geomW = record.geometryDiff?.width;
    const geomH = record.geometryDiff?.height;
  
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
        diffLines.push(`+  width: ${geomW.value}px;`);
        cleanLines.push(`  width: ${geomW.value}px;`);
      }
      if (geomH) {
        diffLines.push(`+  height: ${geomH.value}px;`);
        cleanLines.push(`  height: ${geomH.value}px;`);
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
  
  class FloatingHUD {
    uiLayer;
    store;
    shield;
    onUpdateOverlay;
    onSelectElement;
    onJumpParent;
    onJumpChild;
    onToast;
  
    hudEl;
    activeElement = null;
    allSelectedElements = [];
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
  
    renderAccordionSection(sectionId, title, iconSvg, statusHtml, bodyHtml) {
      const isOpen = this.openSections.has(sectionId);
      return `
        <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
          <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" data-accordion-header="${sectionId}" title="${escapeHtml(title)} (Clique ou Enter/Espaço para alternar)">
            <div class="ajeito-accordion-title">
              <span class="ajeito-accordion-chevron">${AjeitoIcons.chevronRight(12)}</span>
              <span class="ajeito-accordion-icon">${iconSvg}</span>
              <span class="ajeito-accordion-heading">${title}</span>
            </div>
            <div class="ajeito-accordion-status">
              ${statusHtml}
            </div>
          </div>
          <div class="ajeito-accordion-body" style="display:${isOpen ? 'flex' : 'none'};">
            ${bodyHtml}
          </div>
        </div>
      `;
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
      if (this.activeElement && this.activeElement !== el) {
        if (typeof this.activeElement.removeAttribute === 'function') {
          this.activeElement.removeAttribute('data-ajeito-editing-base');
          this.activeElement.removeAttribute('data-ajeito-state-target');
        }
      }
      this.activeElement = el;
      this.allSelectedElements = allSelected && allSelected.length > 0 ? [...allSelected] : (el ? [el] : []);
      if (!el && this.allSelectedElements.length === 0) {
        this.hudEl.style.display = 'none';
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
      this.positionNearElement(primary);
    }
  
    applyStyleToSelection(prop, val, options) {
      const targets =
        this.allSelectedElements.length > 0 ? this.allSelectedElements : (this.activeElement ? [this.activeElement] : []);
      for (const target of targets) {
        this.store.recordStyleChange(target, prop, val, options);
      }
    }
  
    refresh() {
      if (!this.activeElement) return;
      this.renderContent();
    }
  
    /**
     * Localiza o primeiro nó de texto editável direto dentro do elemento ou de seus filhos,
     * ignorando elementos marcados como protegidos (ilhas void de ícones/badges).
     */
    findFirstEditableTextNode(node) {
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
  
    toggleInlineCodeFormat(containerEl) {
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
  
    removeInlineToolbar() {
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
    enableInlineTextEdit(el) {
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
  
      this.shield.setInlineEditingText(true);
      el.contentEditable = 'true';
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
          const label = count === 1 ? '1 Ícone preservado' : `${count} Ícones preservados`;
          badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Nós filhos JSX e ícones protegidos contra deleção acidental">🛡️ ${label}</span>`;
        }
        if (hasInterp) {
          badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">⚡ Interpolação JSX</span>`;
        }
  
        toolbar.innerHTML = `
          ${badgesHtml}
          <div class="ajeito-inline-group">
            <button type="button" class="ajeito-inline-btn" data-cmd="bold" title="Negrito (Ctrl+B)"><b>B</b></button>
            <button type="button" class="ajeito-inline-btn" data-cmd="italic" title="Itálico (Ctrl+I)"><i>I</i></button>
            <button type="button" class="ajeito-inline-btn" data-cmd="underline" title="Sublinhado (Ctrl+U)"><u>U</u></button>
            <button type="button" class="ajeito-inline-btn" data-cmd="code" title="Código Inline (&lt;/&gt;)">&lt;/&gt;</button>
          </div>
          <div class="ajeito-inline-divider"></div>
          <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" title="Confirmar edição (Enter)">✓</button>
          <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" title="Cancelar edição e restaurar original (Esc)">✕</button>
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
          toolbar.querySelector('[data-cmd="bold"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isBold));
          toolbar.querySelector('[data-cmd="italic"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isItalic));
          toolbar.querySelector('[data-cmd="underline"]')?.classList.toggle('ajeito-inline-btn--active', Boolean(isUnderline));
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
        protectedElements.forEach(({ el: child, prevContentEditable, prevUserSelect, prevPointerEvents }) => {
          if (prevContentEditable !== null) {
            child.setAttribute('contenteditable', prevContentEditable);
          } else {
            child.removeAttribute('contenteditable');
          }
          child.removeAttribute('data-ajeito-preserved');
          child.style.userSelect = prevUserSelect;
          child.style.pointerEvents = prevPointerEvents;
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
        el.contentEditable = 'false';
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
        el.contentEditable = 'false';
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
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancelEdit();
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
  
    positionNearElement(el) {
      if (this.userDraggedPosition) {
        this.hudEl.style.left = `${this.userDraggedPosition.x}px`;
        this.hudEl.style.top = `${this.userDraggedPosition.y}px`;
        return;
      }
  
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const hudWidth = 320;
      const hudMargin = 12;
      const safetyMargin = 16;
  
      const hudRect = this.hudEl.getBoundingClientRect();
      const hudHeight = hudRect.height || this.hudEl.offsetHeight || 380;
  
      // Eixo Horizontal (X):
      // 1. Prioridade 1: posicionar à direita do elemento
      let left = rect.right + hudMargin;
      if (left + hudWidth > vw - safetyMargin || left < safetyMargin) {
        // 2. Se transbordar a borda direita (ou estiver fora à esquerda), tentar à esquerda
        left = rect.left - hudWidth - hudMargin;
        if (left < safetyMargin || left + hudWidth > vw - safetyMargin) {
          // 3. Se ambos colidirem (ex: elemento 100% da largura), alinhar à borda interna direita com margem de 16px
          left = Math.max(safetyMargin, vw - hudWidth - safetyMargin);
        }
      }
  
      // Eixo Vertical (Y): alinhar topo do HUD com topo do elemento e aplicar clamp rigoroso
      let top = rect.top;
      top = Math.max(64, Math.min(top, vh - hudHeight - 16));
  
      this.hudEl.style.left = `${Math.round(left)}px`;
      this.hudEl.style.top = `${Math.round(top)}px`;
    }
  
    renderContent() {
      const el = this.activeElement;
      if (!el) return;
  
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
      // Fundo próprio translúcido (ex.: bg-slate-800/60): exibe/avalia a cor composta sobre os ancestrais.
      const ownBgIsTranslucent = Boolean(ownBgRgb) && /rgba?\([^)]*[,/]\s*0?\.\d+\s*\)/.test(String(bgStyle.value));
      const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el) : null;
      const bgHex = compositedOwnBg
        ? SessionStore.rgbToHex(...compositedOwnBg)
        : ownBgRgb
          ? SessionStore.rgbToHex(...ownBgRgb)
          : SessionStore.resolveBackgroundSampling(el).primaryHex;
      const fgHex = SessionStore.rgbToHex(
        ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
      );
      const borderHex = SessionStore.rgbToHex(
        ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
      );
  
      // Reconhecimento de Tokens Oficiais da Paleta Tailwind CSS (tailwind.config)
      const bgToken = SessionStore.findTailwindToken(bgHex);
      const fgToken = SessionStore.findTailwindToken(fgHex);
      const borderToken = SessionStore.findTailwindToken(borderHex);
  
      const palette = SessionStore.getTailwindPalette();
      const currentFamily = this.selectedPaletteFamily || 'blue';
      const shadesObj = palette[currentFamily] || palette['blue'] || {};
  
      const paletteFamiliesHtml = Object.keys(palette)
        .map((family) => {
          const familyDotColor = palette[family]['500'] || '#3b82f6';
          const isActive = family === currentFamily;
          return `<button class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${family}" title="Família ${family}">
            <span class="ajeito-family-dot" style="background:${familyDotColor};"></span>${family}
          </button>`;
        })
        .join('');
  
      const paletteShadesHtml = Object.entries(shadesObj)
        .map(([shade, hex]) => {
          const shadeNum = parseInt(shade, 10);
          const textColor = !Number.isNaN(shadeNum) && shadeNum >= 500 ? '#ffffff' : '#0f172a';
          const isCurrentVal =
            (this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === hex.toLowerCase()) ||
            (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === hex.toLowerCase()) ||
            (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === hex.toLowerCase());
          const tokenName = `${currentFamily}-${shade}`;
          const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';
  
          return `<button class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="background:${hex};color:${textColor};" title="${tokenName} (${hex.toUpperCase()})">
            ${shade}
          </button>`;
        })
        .join('') +
        `<button class="ajeito-palette-swatch-btn ${(this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === '#ffffff') || (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === '#ffffff') || (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === '#ffffff') ? 'ajeito-palette-swatch-btn--active' : ''}" data-palette-hex="#ffffff" data-palette-token="white" style="background:#ffffff;color:#000000;" title="white (#FFFFFF)">Wht</button>` +
        `<button class="ajeito-palette-swatch-btn ${(this.activePaletteTarget === 'bg' && bgHex.toLowerCase() === '#000000') || (this.activePaletteTarget === 'fg' && fgHex.toLowerCase() === '#000000') || (this.activePaletteTarget === 'border' && borderHex.toLowerCase() === '#000000') ? 'ajeito-palette-swatch-btn--active' : ''}" data-palette-hex="#000000" data-palette-token="black" style="background:#000000;color:#ffffff;" title="black (#000000)">Blk</button>`;
  
      const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
      const wcagPass = contrast.wcagLevel !== 'FAIL';
      const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
      const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
      const contrastTooltip =
        contrast.backgroundType && contrast.backgroundType !== 'solid'
          ? `Contraste WCAG 2.1 em ${contrast.backgroundType}: min ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos amostrados`
          : `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex}) no estado ${activeTarget}`;
  
      const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
      const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
      const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
      const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
      const currentFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
      const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
      const currentOpacity = opacityStyle.value || '1';
      const currentCursor = cursorStyle.value || 'default';
      const currentTransProp = transPropStyle.value || 'none';
      const currentTransDur = transDurStyle.value || '200ms';
      const currentTransEase = transEaseStyle.value || 'ease-in-out';
  
      // Detecção de Breakpoint para responsividade na cascata
      const winW = window.innerWidth;
      const bpName =
        winW < 640
          ? 'Mobile (xs)'
          : winW < 768
            ? 'sm (<768px)'
            : winW < 1024
              ? 'md (Tablet)'
              : winW < 1280
                ? 'lg (Desktop)'
                : 'xl (Wide)';
  
      // Helpers de status de herança vs sobrescrita para a cascata
      const renderInheritanceBadge = (isOverridden, revertKey) => {
        if (activeTarget === 'default') {
          return '<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited">Base</span>';
        }
        if (isOverridden) {
          return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--overridden">Sobrescrito em :${activeTarget}</span> <button class="ajeito-revert-btn" data-revert="${revertKey}" title="Voltar a herdar o valor da base">↩ Herdar</button>`;
        }
        return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited" title="Herdado do estado padrão (Base)">Herdado da Base</span>`;
      };
  
      const colorsStatusHtml = renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors');
      const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited, 'typography');
      const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
      const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited, 'spacing');
      const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
      const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');
  
      // Trilha hierárquica (Breadcrumbs DOM)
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
          return `<button class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;">${escapeHtml(name)}</button>`;
        })
        .join('<span style="color:#64748b;font-size:10px;">›</span>');
  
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
              const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}"></span>`;
              const fileInfo = item.fileName
                ? ` (${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''})`
                : '';
              return `<button class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Saltar para componente React &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}">${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
            })
            .join('<span style="color:#64748b;font-size:10px;">›</span>')
        : '';
  
      // Verifica se elemento possui estado de foco
      const hasFocusState =
        record.behaviorContext.detectedStates.includes('focus') ||
        record.behaviorContext.detectedStates.includes('focus-visible') ||
        (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);
  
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
  
      this.hudEl.innerHTML = `
        <div class="ajeito-hud-sticky-header">
          <!-- Cabeçalho Arrastável com Ícones SVG -->
          <div class="ajeito-hud-header" id="ajeito-hud-drag">
            <div class="ajeito-hud-title">
              <span class="ajeito-role-pill ajeito-role-pill--${primaryFrame.atomicRole}">${primaryFrame.atomicRole}</span>
              ${primaryFrame.isServerComponent ? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
              <span style="font-weight:700;">${escapeHtml(primaryFrame.componentName)}</span>
              <span style="color:#64748b;font-weight:400;font-size:11px;">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
            </div>
            <button class="ajeito-chip-btn" id="ajeito-hud-close" title="Fechar (Esc)">${AjeitoIcons.x(13)}</button>
          </div>
  
          ${
            this.allSelectedElements.length > 1
              ? `<div class="ajeito-hud-multi-banner">${AjeitoIcons.layers(12)} Multi-seleção ativa: <strong>${this.allSelectedElements.length} itens</strong></div>`
              : ''
          }
  
          <!-- Abas de Modo: Design vs Dev Mode -->
          <div class="ajeito-hud-tabs">
            <button class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="design">
              ${AjeitoIcons.sliders(12)} Design
            </button>
            <button class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="dev">
              ${AjeitoIcons.code(12)} Dev Mode
            </button>
          </div>
  
          <!-- Trilha de Navegação Hierárquica (Breadcrumbs & Salto React) -->
          <div class="ajeito-breadcrumbs-section">
            ${
              hasReactHierarchy
                ? `
            <div class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react">
              <span class="ajeito-breadcrumbs-label" title="Salto entre componentes React">${AjeitoIcons.component(11)} React:</span>
              ${reactBreadcrumbsHtml}
            </div>`
                : ''
            }
            <div class="ajeito-breadcrumbs-trail">
              <span class="ajeito-breadcrumbs-label" title="Hierarquia DOM nativa">${AjeitoIcons.code(10)} DOM:</span>
              ${breadcrumbsHtml}
            </div>
            <div class="ajeito-breadcrumbs-toolbar">
              <span class="ajeito-breadcrumbs-hint">Navegação Hierárquica:</span>
              <div class="ajeito-breadcrumbs-actions">
                <button class="ajeito-jump-btn" id="ajeito-jump-parent" title="Subir para Container / Componente Pai (Shift+Enter)">
                  ${AjeitoIcons.arrowUp(10)} <span>Subir</span> <kbd class="ajeito-mini-kbd">⇧↵</kbd>
                </button>
                <button class="ajeito-jump-btn" id="ajeito-jump-child" title="Descer para Filho / Componente Filho (Enter)">
                  ${AjeitoIcons.arrowDown(10)} <span>Descer</span> <kbd class="ajeito-mini-kbd">↵</kbd>
                </button>
              </div>
            </div>
          </div>
        </div>
  
        <div class="ajeito-hud-body">
        ${
          this.currentTab === 'dev'
            ? `
        <!-- ================= DEV MODE ================= -->
        <div class="ajeito-devmode-container">
          <!-- 1. Seletor de Formato: Tailwind CSS vs CSS Modules -->
          <div class="ajeito-devmode-tabs">
            <button class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" data-dev-format="tailwind">
              ${AjeitoIcons.code(12)} Tailwind CSS
            </button>
            <button class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" data-dev-format="css-modules">
              ${AjeitoIcons.layers(12)} CSS Modules
            </button>
          </div>
  
          <!-- 2. Snippet com Diff de Código JSX ao Vivo -->
          <div class="ajeito-section-label">
            <span style="display:flex;align-items:center;gap:5px;">
              Diff JSX ao Vivo
              <span class="ajeito-live-badge">LIVE</span>
              <span class="ajeito-diff-badge ${jsxDiffResult.hasChanges ? 'ajeito-diff-badge--modified' : ''}">
                ${jsxDiffResult.hasChanges ? 'Modificado' : 'Base'}
              </span>
            </span>
            <button class="ajeito-chip-btn" id="ajeito-copy-jsx" title="Copiar Snippet JSX com Diff">${AjeitoIcons.copy(11)} Copiar JSX</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-jsx-diff-preview">
            ${jsxDiffResult.formattedHtml}
          </div>
  
          <!-- 3. Snippet de Estilos (Tailwind ou CSS Module) -->
          ${
            this.devModeFormat === 'tailwind'
              ? `
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Classes Tailwind Geradas</span>
            <button class="ajeito-chip-btn" id="ajeito-copy-tw" title="Copiar classes">${AjeitoIcons.copy(11)} Copiar</button>
          </div>
          <div class="ajeito-code-snippet" id="ajeito-tw-classes-preview">
            ${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe utilitária alterada ainda */'}
          </div>
          `
              : `
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span style="display:flex;flex-direction:column;gap:2px;min-width:0;">
              <span>Regra CSS Module</span>
              <code style="text-transform:none;letter-spacing:0;color:#a78bfa;font-size:9px;word-break:break-all;" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code>
            </span>
            <button class="ajeito-chip-btn" id="ajeito-copy-cssmodule" title="Copiar regras CSS">${AjeitoIcons.copy(11)} Copiar CSS</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container" id="ajeito-cssmodule-preview">
            ${cssModHtml}
          </div>
          <!-- Compatibilidade com seletores Tailwind existentes -->
          <div id="ajeito-tw-classes-preview" style="display:none;">${compiledTailwindClasses.join(' ')}</div>
          <button id="ajeito-copy-tw" style="display:none;"></button>
          `
          }
  
          <!-- 4. Arquivo de Origem -->
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Arquivo de Origem</span>
          </div>
          <div class="ajeito-code-snippet" style="color:#a78bfa;">
            ${
              this.devModeFormat === 'css-modules'
                ? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} ➔ ${escapeHtml(cssModFileName)}`
                : (primaryFrame.fileName || 'Layout / HTML Estático')
            }
          </div>
  
          <!-- 5. Seletor Determinístico -->
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Seletor Determinístico</span>
          </div>
          <div class="ajeito-code-snippet" style="color:#94a3b8;font-size:9px;">
            ${escapeHtml(record.selectorPath || '')}
          </div>
  
          <!-- 6. Ambiente & Renderização -->
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Ambiente & Renderização</span>
          </div>
          <div class="ajeito-code-snippet" style="color:${primaryFrame.isServerComponent ? '#38bdf8' : '#c084fc'};">
            <span style="display:inline-flex;align-items:center;gap:4px;">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(11)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(11)} Client Component (RCC)`}</span>
            ${primaryFrame.rscReason ? `<span style="display:block;font-size:10px;color:#94a3b8;margin-top:2px;">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
          </div>
  
          <!-- 7. Props do Componente -->
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Props do Componente (${primaryFrame.props ? Object.keys(primaryFrame.props).length : 0})</span>
            ${primaryFrame.props && Object.keys(primaryFrame.props).length > 0 ? `<button class="ajeito-chip-btn" id="ajeito-copy-props" title="Copiar props em JSON">${AjeitoIcons.copy(11)} Copiar Props</button>` : ''}
          </div>
          <div class="ajeito-code-snippet" id="ajeito-props-snippet" style="color:#e2e8f0;font-size:10px;max-height:140px;overflow-y:auto;white-space:pre-wrap;">${primaryFrame.props && Object.keys(primaryFrame.props).length > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop explícita capturada no Fiber */'}</div>
  
          <!-- 8. Reordenação (se houver) -->
          ${
            record.layoutAction
              ? `
          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Reordenação (${record.layoutAction.isMapList ? '.map() de Coleção' : 'Posição no Pai'})</span>
          </div>
          <div class="ajeito-code-snippet" style="color:#38bdf8;font-size:10px;">
            ${
              record.layoutAction.isMapList
                ? `// Item #${record.layoutAction.previousIndex + 1} ➔ #${record.layoutAction.newIndex + 1} no array de dados do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`
                : `// Nó JSX: posição #${record.layoutAction.previousIndex + 1} ➔ #${record.layoutAction.newIndex + 1}`
            }
          </div>
          `
              : ''
          }
        </div>
        `
            : `
        <!-- ================= DESIGN MODE ================= -->
  
        <!-- 1. Seletor de Escopo de Aplicação (Tela vs Componente Base vs DESIGN.md) -->
        <div class="ajeito-section">
          <div class="ajeito-section-label">
            <span>Onde aplicar a mudança?</span>
          </div>
          <div class="ajeito-segmented">
            <button class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" data-scope="instance-only" title="Aplica override apenas nesta tela/página">
              ${AjeitoIcons.mapPin(11)} Só na Tela
            </button>
            <button class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" data-scope="component-definition" title="Edita o arquivo base do Átomo/Molécula para todo o app">
              ${AjeitoIcons.component(11)} Comp. Base
            </button>
            <button class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" data-scope="design-system-and-docs" title="Atualiza Componente, Tokens CSS e documenta no DESIGN.md">
              ${AjeitoIcons.bookOpen(11)} DS + Docs
            </button>
          </div>
        </div>
  
        <!-- 2. Seletor de Lista (.map) se detectado -->
        ${
          record.listContext.isLikelyListItem
            ? `
        <div class="ajeito-section">
          <div class="ajeito-section-label">
            <span>Item de Lista (${record.listContext.siblingCount} irmãos)</span>
          </div>
          <div class="ajeito-segmented" style="grid-template-columns: 1fr 1fr;">
            <button class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="all-items">
              ${AjeitoIcons.layers(11)} Todos (${record.listContext.siblingCount})
            </button>
            <button class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="single-item">
              1️⃣ Só item #${record.listContext.itemIndex + 1}
            </button>
          </div>
        </div>
        `
            : ''
        }
  
        <!-- 3. CASCATA CSS: Comportamentos & Estados -->
        <div class="ajeito-section ajeito-section--behaviors">
          <div class="ajeito-section-label">
            <div class="ajeito-cascade-breadcrumb">
              <span>Cascata: ${activeTarget === 'default' ? 'Base (Padrão)' : `Base ➔ :${activeTarget}`}</span>
            </div>
            <span class="ajeito-behavior-status-badge">
              ${
                record.behaviorContext.detectedStates.length > 0
                  ? record.behaviorContext.detectedStates[0]
                  : record.behaviorContext.isInteractive
                    ? 'Interativo'
                    : 'CSS Cascade'
              }
            </span>
          </div>
  
          ${
            record.behaviorContext.types.length > 0 ||
            record.behaviorContext.eventHandlers.length > 0 ||
            record.behaviorContext.isRSC
              ? `
          <div class="ajeito-behavior-chips">
            ${
              record.behaviorContext.isRSC
                ? `<span class="ajeito-behavior-chip ajeito-behavior-chip--rsc" title="${escapeHtml(record.behaviorContext.rscReason || 'React Server Component')}">${AjeitoIcons.zap(10)} RSC</span>`
                : ''
            }
            ${record.behaviorContext.types
              .map((t) => {
                const iconsMap = {
                  clickable: `${AjeitoIcons.mousePointer(10)} Click`,
                  hoverable: `${AjeitoIcons.sparkles(10)} Hover`,
                  focusable: `${AjeitoIcons.focus(10)} Foco`,
                  toggleable: `${AjeitoIcons.rotateCcw(10)} Toggle`,
                  collapsible: `${AjeitoIcons.layers(10)} Expansível`,
                  stateful: `${AjeitoIcons.activity(10)} State`,
                  'form-control': `${AjeitoIcons.sliders(10)} Form`,
                  animated: `${AjeitoIcons.zap(10)} Motion`,
                };
                return `<span class="ajeito-behavior-chip ajeito-behavior-chip--${t}">${iconsMap[t] || t}</span>`;
              })
              .join('')}
            ${record.behaviorContext.eventHandlers
              .slice(0, 3)
              .map((h) => `<span class="ajeito-behavior-chip ajeito-behavior-chip--handler">${h}</span>`)
              .join('')}
          </div>
          `
              : ''
          }
  
          <!-- Seletor de Nível da Cascata (Modificar Estado Alvo) -->
          <div class="ajeito-state-selector-label">
            <span>Modificar Estado:</span>
            ${
              activeTarget !== 'default'
                ? `<span style="color:#60a5fa;font-weight:700;">:${activeTarget.toUpperCase()}</span>`
                : '<span style="color:#94a3b8;">BASE</span>'
            }
          </div>
          <div class="ajeito-segmented ajeito-segmented--states">
            <button class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" data-state-target="default" title="Edita classes base/padrão">
              Padrão
            </button>
            <button class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" data-state-target="hover" title="Edita variante hover:*">
              Hover
            </button>
            <button class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" data-state-target="focus" title="Edita variante focus:* / focus-visible:*">
              Foco
            </button>
            <button class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" data-state-target="disabled" title="Edita variante disabled:* (desabilitado)">
              Disabled
            </button>
            <button class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado ativo/aberto (data-[state=open] / active:*)">
              Aberto
            </button>
          </div>
  
          <!-- Se o componente não possui foco configurado, oferece adicionar comportamento -->
          ${
            !hasFocusState
              ? `
          <button class="ajeito-btn-add-focus" id="ajeito-action-add-focus" title="Adiciona estado de foco acessível (:focus / :focus-visible) com anel/borda">
            ${AjeitoIcons.plus(12)} Adicionar Estado de Foco (Borda / Ring)
          </button>
          `
              : ''
          }
  
          <!-- Barra de Contexto: Responsividade & Usabilidade subordinadas ao estado -->
          <div class="ajeito-cascade-context-bar">
            <span title="Breakpoint de tela ativo na cascata">${bpName} (${winW}px)</span>
            <span class="ajeito-wcag-badge ${wcagClass}" title="${contrastTooltip}">
              ${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}
            </span>
            ${
              contrast.backgroundType && contrast.backgroundType !== 'solid'
                ? `
            <span class="ajeito-wcag-type-tag" title="Fundo com ${contrast.backgroundType === 'gradient' ? 'Gradiente' : 'Imagem'}: amostragem de ${contrast.sampledBackgrounds?.length || 0} pontos">
              ${contrast.backgroundType === 'gradient' ? AjeitoIcons.palette(10) : AjeitoIcons.image(10)} ${contrast.backgroundType === 'gradient' ? 'Gradiente' : 'Imagem'}
            </span>
            `
                : ''
            }
            ${
              contrast.canAutoFix && contrast.autoFixHex
                ? `
            <button class="ajeito-btn-autofix" id="ajeito-action-autofix-contrast" title="Auto-corrigir texto para 4.5:1 WCAG AA (${contrast.autoFixHex})">
              ${AjeitoIcons.wand2(11)} Auto 4.5:1
            </button>
            `
                : ''
            }
          </div>
  
          ${
            record.behaviorContext.cssImpactNotes.length > 0
              ? `
          <div class="ajeito-behavior-warning" title="${record.behaviorContext.cssImpactNotes.join('\n')}">
            💡 <strong>Impacto CSS:</strong> ${record.behaviorContext.cssImpactNotes[0]}
          </div>
          `
              : ''
          }
  
          <!-- PROPRIEDADES SUBORDINADAS À CASCATA (ACCORDIONS FIGMA UI3) -->
          <div class="ajeito-accordion-group">
            <!-- 1. CORES & PALETA TAILWIND -->
            ${this.renderAccordionSection(
              'colors',
              `Cores (${activeTarget === 'default' ? 'Base' : `:${activeTarget}`})`,
              AjeitoIcons.palette(12),
              colorsStatusHtml,
              `
              <div class="ajeito-row">
                <div class="ajeito-color-chip" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" title="${bgIsInherited ? `Fundo transparente — herdado do container (${bgHex})` : `Cor de Fundo (${bgToken ? `Token: ${bgToken.token}` : bgHex})`}">
                  <div class="ajeito-swatch-preview" style="background:${bgHex};"></div>
                  <span class="ajeito-swatch-hex">${bgHex.toUpperCase()}${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}</span>` : ''}</span>
                  <span class="ajeito-swatch-label">${bgIsInherited ? 'Fundo (herdado)' : 'Fundo'}</span>
                  <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgHex}" list="ajeito-tailwind-palette" />
                </div>
                <div class="ajeito-color-chip" id="ajeito-chip-fg" title="Cor do Texto (${fgToken ? `Token: ${fgToken.token}` : fgHex})">
                  <div class="ajeito-swatch-preview" style="background:${fgHex};"></div>
                  <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}</span>
                  <span class="ajeito-swatch-label">Texto</span>
                  <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" />
                </div>
                ${
                  'EyeDropper' in window
                    ? `<button class="ajeito-chip-btn" id="ajeito-eyedropper" title="Capturar cor da tela (EyeDropper)">${AjeitoIcons.pipette(13)}</button>`
                    : ''
                }
                ${
                  contrast.canAutoFix && contrast.autoFixHex
                    ? `<button class="ajeito-chip-btn ajeito-chip-btn--autofix" id="ajeito-btn-autofix-color" title="Auto-corrigir texto para 4.5:1 (${contrast.autoFixHex})">${AjeitoIcons.wand2(12)} Auto 4.5:1</button>`
                    : ''
                }
                <button class="ajeito-chip-btn ${this.isPaletteOpen ? 'ajeito-chip-btn--active' : ''}" id="ajeito-btn-toggle-palette" title="Paleta Oficial Tailwind CSS (tailwind.config) & Tokens">
                  ${AjeitoIcons.palette(12)} Paleta
                </button>
              </div>
  
              <!-- Painel Expansível da Paleta Oficial Tailwind CSS -->
              <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel" style="display:${this.isPaletteOpen ? 'flex' : 'none'};">
                <div class="ajeito-palette-header">
                  <div class="ajeito-palette-targets">
                    <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="bg" title="Aplicar cor ao Fundo">
                      Fundo
                    </button>
                    <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="fg" title="Aplicar cor ao Texto">
                      Texto
                    </button>
                    <button class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" data-palette-target="border" title="Aplicar cor à Borda">
                      Borda
                    </button>
                  </div>
                  <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo: ${record.targetScope}">
                    ${record.targetScope === 'design-system-and-docs' ? '🎨 Tokens DS' : record.targetScope === 'component-definition' ? '🧩 Comp. Base' : '📍 Só na Tela'}
                  </span>
                </div>
  
                <div class="ajeito-palette-families-bar">
                  ${paletteFamiliesHtml}
                </div>
  
                <div class="ajeito-palette-shades-grid">
                  ${paletteShadesHtml}
                </div>
              </div>
              `
            )}
  
            <!-- 2. TIPOGRAFIA: PESO & TAMANHO -->
            ${this.renderAccordionSection(
              'typography',
              'Tipografia',
              AjeitoIcons.type(12),
              typoStatusHtml,
              `
              <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                <!-- Peso da Fonte -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Peso:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: '400', label: 'Regular' },
                      { val: '500', label: 'Médio' },
                      { val: '600', label: 'Semi' },
                      { val: '700', label: 'Bold' },
                    ]
                      .map(
                        (w) =>
                          `<button class="ajeito-chip-btn ${currentFontWeight === w.val ? 'ajeito-chip-btn--active' : ''}" data-prop="fontWeight" data-val="${w.val}" title="Font Weight ${w.label}">${w.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <!-- Tamanho da Fonte com Scrubber -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Tam:</span>
                  <div class="ajeito-preset-chips">
                    ${[12, 14, 16, 18, 20, 24]
                      .map(
                        (s) =>
                          `<button class="ajeito-chip-btn ${currentFontSize === s ? 'ajeito-chip-btn--active' : ''}" data-prop="fontSize" data-val="${s}px" title="${s}px">${s}</button>`
                      )
                      .join('')}
                  </div>
                  <div class="ajeito-scrubber-field" id="ajeito-scrubber-font-size">
                    <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">S</span>
                    <input type="number" class="ajeito-num-input" id="ajeito-input-font-size" value="${currentFontSize}" title="Tamanho da fonte em px" />
                    <span class="ajeito-scrubber-unit">px</span>
                  </div>
                </div>
              </div>
              `
            )}
  
            <!-- 3. BORDAS & RAIO DE ARREDONDAMENTO -->
            ${this.renderAccordionSection(
              'borders',
              'Bordas & Raio',
              AjeitoIcons.box(12),
              borderStatusHtml,
              `
              <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                <!-- Espessura da Borda e Cor -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Borda:</span>
                  <div class="ajeito-preset-chips">
                    ${[0, 1, 2, 4]
                      .map(
                        (bw) =>
                          `<button class="ajeito-chip-btn ${currentBorderWidth === bw ? 'ajeito-chip-btn--active' : ''}" data-prop="borderWidth" data-val="${bw}px" title="Borda ${bw}px">${bw === 0 ? '0' : bw + 'px'}</button>`
                      )
                      .join('')}
                  </div>
                  <div class="ajeito-color-chip" id="ajeito-chip-border" style="flex:0 0 auto;padding:2px 6px;" title="Cor da Borda (${borderToken ? `Token: ${borderToken.token}` : borderHex})">
                    <div class="ajeito-swatch-preview" style="background:${borderHex};width:14px;height:14px;"></div>
                    <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" />
                  </div>
                </div>
                <!-- Raio (Border Radius) com Scrubber -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Raio:</span>
                  <div class="ajeito-preset-chips">
                    ${[0, 4, 8, 12, 16, 9999]
                      .map(
                        (v) =>
                          `<button class="ajeito-chip-btn ${currentRadius === (v === 9999 ? 9999 : v) ? 'ajeito-chip-btn--active' : ''}" data-prop="borderRadius" data-val="${v}px">${v === 9999 ? 'Full' : v}</button>`
                      )
                      .join('')}
                  </div>
                  <div class="ajeito-scrubber-field" id="ajeito-scrubber-radius">
                    <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">R</span>
                    <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Raio em px" />
                    <span class="ajeito-scrubber-unit">px</span>
                  </div>
                </div>
              </div>
              `
            )}
  
            <!-- 4. ESPAÇAMENTO & LAYOUT (Padding, Gap, Flexbox) -->
            ${this.renderAccordionSection(
              'spacing',
              'Espaçamento & Layout',
              AjeitoIcons.grid(12),
              spacingStatusHtml,
              `
              <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                <!-- Padding com Scrubber -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Pad:</span>
                  <div class="ajeito-preset-chips">
                    ${[0, 8, 12, 16, 24, 32]
                      .map(
                        (v) =>
                          `<button class="ajeito-chip-btn ${currentPadding === v ? 'ajeito-chip-btn--active' : ''}" data-prop="padding" data-val="${v}px">${v}</button>`
                      )
                      .join('')}
                  </div>
                  <div class="ajeito-scrubber-field" id="ajeito-scrubber-padding">
                    <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">P</span>
                    <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Padding em px" />
                    <span class="ajeito-scrubber-unit">px</span>
                  </div>
                </div>
                <!-- Flex & Gap com Scrubber -->
                <div class="ajeito-row" style="justify-content:space-between;">
                  <div class="ajeito-preset-chips">
                    <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">${AjeitoIcons.arrowRight(11)} Row</button>
                    <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">${AjeitoIcons.arrowDown(11)} Col</button>
                    <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">${AjeitoIcons.alignCenter(11)} Center</button>
                  </div>
                  <div class="ajeito-scrubber-field" id="ajeito-scrubber-gap">
                    <span class="ajeito-scrubber-label" title="Arraste horizontal infinito (Shift: 10x turbo, Alt: precisão)">G</span>
                    <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
                    <span class="ajeito-scrubber-unit">px</span>
                  </div>
                </div>
              </div>
              `
            )}
  
            <!-- 5. ESTADO DISABLED (Opacidade & Cursor) -->
            ${this.renderAccordionSection(
              'disabled',
              `Estado Disabled (Opacidade & Cursor)`,
              AjeitoIcons.eyeOff(12),
              opacityStatusHtml,
              `
              <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Opac:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: '1', label: '100%' },
                      { val: '0.75', label: '75%' },
                      { val: '0.6', label: '60%' },
                      { val: '0.5', label: '50%' },
                      { val: '0.25', label: '25%' },
                    ]
                      .map(
                        (op) =>
                          `<button class="ajeito-chip-btn ${currentOpacity === op.val ? 'ajeito-chip-btn--active' : ''}" data-prop="opacity" data-val="${op.val}" title="Opacidade ${op.label}">${op.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Cursor:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: 'default', label: 'Default' },
                      { val: 'pointer', label: 'Pointer' },
                      { val: 'not-allowed', label: 'Disabled' },
                    ]
                      .map(
                        (c) =>
                          `<button class="ajeito-chip-btn ${currentCursor === c.val ? 'ajeito-chip-btn--active' : ''}" data-prop="cursor" data-val="${c.val}" title="Cursor ${c.label}">${c.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
              </div>
              `
            )}
  
            <!-- 6. TRANSIÇÕES & MOVIMENTO (Cascata CSS) -->
            ${this.renderAccordionSection(
              'motion',
              'Transições & Movimento',
              AjeitoIcons.zap(12),
              transitionStatusHtml,
              `
              <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Alvo:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: 'none', label: 'None' },
                      { val: 'colors', label: 'Cores' },
                      { val: 'all', label: 'Tudo' },
                      { val: 'opacity', label: 'Opac' },
                      { val: 'transform', label: 'Transf' },
                    ]
                      .map(
                        (p) =>
                          `<button class="ajeito-chip-btn ${currentTransProp === p.val ? 'ajeito-chip-btn--active' : ''}" data-transition-prop="${p.val}" title="Transição em ${p.label}">${p.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Tempo:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: '150ms', label: '150ms' },
                      { val: '200ms', label: '200ms' },
                      { val: '300ms', label: '300ms' },
                      { val: '500ms', label: '500ms' },
                    ]
                      .map(
                        (d) =>
                          `<button class="ajeito-chip-btn ${currentTransDur === d.val ? 'ajeito-chip-btn--active' : ''}" data-transition-duration="${d.val}" title="Duração ${d.label}">${d.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="ajeito-row" style="justify-content:space-between;">
                  <span style="font-size:10px;color:#94a3b8;width:34px;">Ease:</span>
                  <div class="ajeito-preset-chips">
                    ${[
                      { val: 'linear', label: 'Linear' },
                      { val: 'ease-in', label: 'In' },
                      { val: 'ease-out', label: 'Out' },
                      { val: 'ease-in-out', label: 'In-Out' },
                    ]
                      .map(
                        (e) =>
                          `<button class="ajeito-chip-btn ${currentTransEase === e.val ? 'ajeito-chip-btn--active' : ''}" data-transition-ease="${e.val}" title="Curva ${e.label}">${e.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
              </div>
              `
            )}
          </div>
        </div>
        `
        }
        </div>
        ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
      `;
  
      this.bindHUDListeners(el);
    }
  
    bindHUDListeners(el) {
      const record = this.store.ensureRecord(el);
  
      // Fechar HUD
      this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
        this.showForElement(null);
      });
  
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
            if (body) body.style.display = 'flex';
          } else {
            this.openSections.delete(sectionId);
            item?.classList.remove('ajeito-accordion-item--open');
            header.setAttribute('aria-expanded', 'false');
            if (body) body.style.display = 'none';
          }
  
          this.recordUserSectionOverride(el, sectionId, willBeOpen);
        };
  
        header.addEventListener('click', (e) => {
          if ((e.target).closest('.ajeito-revert-btn')) {
            return;
          }
          toggle();
        });
  
        header.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            if ((e.target).closest('.ajeito-revert-btn')) {
              return;
            }
            e.preventDefault();
            toggle();
          }
        });
      });
  
      // Alternar Abas (Design vs Dev Mode)
      this.hudEl.querySelectorAll('[data-hud-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.currentTab = (btn.dataset.hudTab) || 'design';
          this.renderContent();
        });
      });
  
      // Alternar Formato no Dev Mode (Tailwind vs CSS Modules)
      this.hudEl.querySelectorAll('[data-dev-format]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.devModeFormat = (btn.dataset.devFormat) || 'tailwind';
          this.renderContent();
        });
      });
  
      const primaryFrame = record.componentStack[0] || {
        componentName: 'Unknown',
        atomicRole: 'atom',
        fileName: null,
      };
  
      // Copiar Diff JSX ao Vivo no Dev Mode
      this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', async () => {
        const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
        const btn = this.hudEl.querySelector('#ajeito-copy-jsx');
        try {
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(jsxDiff.rawDiff);
            if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
            setTimeout(() => {
              if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar JSX`;
            }, 1500);
          }
        } catch {}
      });
  
      // Copiar Regra CSS Module no Dev Mode
      this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', async () => {
        const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
        const rule = generateCssModuleRule(record, cssMod.className);
        const btn = this.hudEl.querySelector('#ajeito-copy-cssmodule');
        try {
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(rule.cleanCss);
            if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
            setTimeout(() => {
              if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar CSS`;
            }, 1500);
          }
        } catch {}
      });
  
      // Copiar classes Tailwind no Dev Mode
      this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', async () => {
        const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
        const btn = this.hudEl.querySelector('#ajeito-copy-tw');
        try {
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(snippet);
            if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
            setTimeout(() => {
              if (btn) btn.innerHTML = `${AjeitoIcons.copy(11)} Copiar`;
            }, 1500);
          }
        } catch {}
      });
  
      // Copiar Props do Componente no Dev Mode
      this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', async () => {
        const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
        try {
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(snippet);
            const btn = this.hudEl.querySelector('#ajeito-copy-props');
            if (btn) btn.innerHTML = `${AjeitoIcons.check(11)} Copiado!`;
          }
        } catch {}
      });
  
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
        this.applyStyleToSelection('borderWidth', '2px', { stateTarget: 'focus' });
        this.applyStyleToSelection('borderColor', '#38bdf8', { stateTarget: 'focus' });
        this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: 'focus' });
        this.renderContent();
        this.onUpdateOverlay();
      });
  
      // Arrastar HUD pela barra de título
      const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag');
      dragHeader?.addEventListener('mousedown', (e) => {
        if ((e.target).closest('#ajeito-hud-close')) return;
        e.preventDefault();
        const rect = this.hudEl.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
  
        const onMove = (moveEvt) => {
          const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, moveEvt.clientX - offsetX));
          const y = Math.max(8, Math.min(window.innerHeight - rect.height - 8, moveEvt.clientY - offsetY));
          this.userDraggedPosition = { x, y };
          this.hudEl.style.left = `${x}px`;
          this.hudEl.style.top = `${y}px`;
        };
        const onUp = () => {
          window.removeEventListener('mousemove', onMove, true);
          window.removeEventListener('mouseup', onUp, true);
        };
        window.addEventListener('mousemove', onMove, true);
        window.addEventListener('mouseup', onUp, true);
      });
  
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
          const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
          badge.className = `ajeito-wcag-badge ${wcagClass}`;
          let tooltip = `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
          if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
            tooltip += ` [Fundo ${contrast.backgroundType}: min ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos amostrados]`;
          }
          badge.title = tooltip;
          badge.innerHTML = `${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}`;
        }
  
        // Atualiza botões de auto-correção
        const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast');
        const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color');
        const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);
  
        if (autofixBtn1) {
          autofixBtn1.style.display = shouldShow ? 'inline-flex' : 'none';
          if (contrast.autoFixHex) {
            autofixBtn1.title = `Auto-corrigir texto para 4.5:1 WCAG AA (${contrast.autoFixHex})`;
          }
        }
        if (autofixBtn2) {
          autofixBtn2.style.display = shouldShow ? 'inline-flex' : 'none';
          if (contrast.autoFixHex) {
            autofixBtn2.title = `Auto-corrigir texto para 4.5:1 (${contrast.autoFixHex})`;
          }
        }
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
        const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
        const preview = fgChip?.querySelector('.ajeito-swatch-preview');
        const hexSpan = fgChip?.querySelector('.ajeito-swatch-hex');
        if (preview) preview.style.background = targetHex;
        if (hexSpan) hexSpan.textContent = targetHex.toUpperCase();
  
        updateWCAGBadge();
        this.onUpdateOverlay();
        this.onToast?.(`Contraste auto-corrigido para 4.5:1 (${targetHex.toUpperCase()}) com sucesso!`, 'success');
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
  
      const handleBgColorChange = () => {
        if (!bgInput) return;
        bgPicked = true;
        const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
        const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
        this.applyStyleToSelection('backgroundColor', bgInput.value, { stateTarget: activeTarget });
        this.applyStyleToSelection('backgroundImage', 'none', { stateTarget: activeTarget });
        const preview = bgChip?.querySelector('.ajeito-swatch-preview');
        const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
        if (preview) preview.style.background = bgInput.value;
        if (hexSpan) hexSpan.textContent = bgInput.value.toUpperCase();
        updateWCAGBadge();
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
        const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
        const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
        this.applyStyleToSelection('color', fgInput.value, { stateTarget: activeTarget });
        const preview = fgChip?.querySelector('.ajeito-swatch-preview');
        const hexSpan = fgChip?.querySelector('.ajeito-swatch-hex');
        if (preview) preview.style.background = fgInput.value;
        if (hexSpan) hexSpan.textContent = fgInput.value.toUpperCase();
        updateWCAGBadge();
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
        const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
        const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
        this.applyStyleToSelection('borderColor', borderInput.value, { stateTarget: activeTarget });
        this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: activeTarget });
        const preview = borderChip?.querySelector('.ajeito-swatch-preview');
        if (preview) preview.style.background = borderInput.value;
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
  
          const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
          const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
          const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
          const fullTwClass = `${statePrefix}${twPrefix}-${token}`;
  
          this.applyStyleToSelection(prop, hex, {
            tailwindIntent: fullTwClass,
            tokenName: token,
            exactValueRequested: false,
            stateTarget: activeTarget,
          });
  
          if (target === 'bg') {
            // Garante que gradiente/background-image não cubra a cor sólida selecionada
            this.applyStyleToSelection('backgroundImage', 'none', {
              stateTarget: activeTarget,
            });
          }
  
          if (target === 'border') {
            this.applyStyleToSelection('borderStyle', 'solid', { stateTarget: activeTarget });
          }
  
          if (target === 'bg' && bgInput) bgInput.value = hex;
          if (target === 'fg' && fgInput) fgInput.value = hex;
          if (target === 'border' && borderInput) borderInput.value = hex;
  
          this.renderContent();
          this.onUpdateOverlay();
          this.onToast?.(`Token Tailwind aplicado: ${fullTwClass} (${hex.toUpperCase()})`, 'success');
        });
      });
  
      // EyeDropper nativo do navegador
      this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
        try {
          const dropper = new (window).EyeDropper();
          const result = await dropper.open();
          if (result?.sRGBHex) {
            const record = this.activeElement ? (this.store.getRecordForElement(this.activeElement) || this.store.ensureRecord(this.activeElement)) : null;
            const activeTarget = record?.behaviorContext?.activeStateTarget || 'default';
            this.applyStyleToSelection('backgroundColor', result.sRGBHex, {
              exactValueRequested: true,
              stateTarget: activeTarget,
            });
            bgPicked = true;
            if (bgInput) bgInput.value = result.sRGBHex;
            const preview = bgChip?.querySelector('.ajeito-swatch-preview');
            const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
            if (preview) preview.style.background = result.sRGBHex;
            if (hexSpan) hexSpan.textContent = result.sRGBHex.toUpperCase();
            updateWCAGBadge();
            this.onUpdateOverlay();
          }
        } catch {
          // Cancelado pelo usuário
        }
      });
  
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
  
      // Botões de Transição (Propriedade, Duração, Ease)
      this.hudEl.querySelectorAll('[data-transition-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.recordStyleChange(el, 'transitionProperty', btn.dataset.transitionProp || 'none');
          this.renderContent();
          this.onUpdateOverlay();
        });
      });
  
      this.hudEl.querySelectorAll('[data-transition-duration]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.recordStyleChange(el, 'transitionDuration', btn.dataset.transitionDuration || '200ms');
          this.renderContent();
          this.onUpdateOverlay();
        });
      });
  
      this.hudEl.querySelectorAll('[data-transition-ease]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.recordStyleChange(el, 'transitionTimingFunction', btn.dataset.transitionEase || 'ease-in-out');
          this.renderContent();
          this.onUpdateOverlay();
        });
      });
  
      // Botões de Preset (Grid 4pt/8pt -> exactValueRequested: false)
      this.hudEl.querySelectorAll('[data-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prop = btn.dataset.prop;
          const val = btn.dataset.val;
          this.applyStyleToSelection(prop, val, {
            exactValueRequested: false,
          });
          if (prop === 'borderWidth' && val !== '0px') {
            this.applyStyleToSelection('borderStyle', 'solid');
          }
          this.renderContent();
          this.onUpdateOverlay();
        });
      });
  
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
  
        // Evento de digitação direta (atualiza instantaneamente em 'input' e em 'change')
        const handleInputOrChange = (evt) => {
          const num = parseFloat(input.value);
          if (Number.isNaN(num) || num < minValue) {
            // Valor intermediário/inválido: não grava. No blur/Enter ('change'), restaura o valor real.
            if (evt.type === 'change' && this.activeElement) {
              const current = parseFloat(window.getComputedStyle(this.activeElement)[cssProp]);
              input.value = String(Number.isNaN(current) ? minValue : Math.max(minValue, current));
            }
            return;
          }
          this.applyStyleToSelection(cssProp, `${num}px`, {
            exactValueRequested: true,
          });
          this.onUpdateOverlay();
        };
        input.addEventListener('input', handleInputOrChange);
        input.addEventListener('change', handleInputOrChange);
  
        // Micro-interação de Arraste Infinito com Pointer Lock API e Teclas Modificadoras
        label.addEventListener('mousedown', (e) => {
          // Apenas botão principal (esquerdo)
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
  
          const initialVal = parseFloat(input.value) || 0;
          let virtualVal = initialVal;
          let lastApplied = initialVal;
          let lastClientX = e.clientX;
          let isDragging = true;
  
          // Solicita Pointer Lock API para arraste infinito além dos limites da tela
          try {
            const lockPromise = label.requestPointerLock?.();
            if (lockPromise && typeof lockPromise.catch === 'function') {
              lockPromise.catch(() => {
                // Silencioso se negado pelo navegador (ex: permissões de iframe ou restrição de foco)
              });
            }
          } catch {
            // Fallback gracioso caso Pointer Lock não seja suportado no ambiente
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
  
            // Arraste Infinito: prioriza movementX nativo do Pointer Lock API; fallback para clientX delta
            let dx = 0;
            if (typeof moveEvt.movementX === 'number' && !Number.isNaN(moveEvt.movementX) && moveEvt.movementX !== 0) {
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
              this.applyStyleToSelection(cssProp, `${nextVal}px`, {
                exactValueRequested: isExact,
              });
              this.onUpdateOverlay();
            }
          };
  
          const cleanupDrag = () => {
            if (!isDragging) return;
            isDragging = false;
  
            window.removeEventListener('mousemove', onMove, true);
            window.removeEventListener('mouseup', onUp, true);
            document.removeEventListener('pointerlockchange', onLockChange);
            document.removeEventListener('pointerlockerror', onLockChange);
            window.removeEventListener('keydown', onKeyDown, true);
  
            const rootNode = label.getRootNode();
            const isLocked = document.pointerLockElement === label ||
              (rootNode && rootNode.pointerLockElement === label) ||
              Boolean(document.pointerLockElement);
  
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
  
            this.renderContent();
          };
  
          const onUp = () => {
            cleanupDrag();
          };
  
          const onLockChange = () => {
            const rootNode = label.getRootNode();
            const currentLock = (rootNode && rootNode.pointerLockElement) || document.pointerLockElement;
            if (!currentLock && isDragging) {
              cleanupDrag();
            }
          };
  
          const onKeyDown = (keyEvt) => {
            if (keyEvt.key === 'Escape') {
              cleanupDrag();
            }
          };
  
          window.addEventListener('mousemove', onMove, true);
          window.addEventListener('mouseup', onUp, true);
          document.addEventListener('pointerlockchange', onLockChange);
          document.addEventListener('pointerlockerror', onLockChange);
          window.addEventListener('keydown', onKeyDown, true);
        });
      };
  
      bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
      bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
      bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
      bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);
  
      // Botões rápidos de Flexbox
      this.hudEl.querySelectorAll('[data-flex-dir]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = btn.dataset.flexDir;
          this.applyStyleToSelection('display', 'flex');
          this.applyStyleToSelection('flexDirection', dir);
          this.onUpdateOverlay();
        });
      });
  
      this.hudEl.querySelector('[data-flex-center]')?.addEventListener('click', () => {
        this.applyStyleToSelection('display', 'flex');
        this.applyStyleToSelection('alignItems', 'center');
        this.applyStyleToSelection('justifyContent', 'center');
        this.onUpdateOverlay();
      });
    }
  }
  
  /** Valor mínimo aceito pelos campos numéricos/scrubbers do HUD (fontSize >= 1px; demais >= 0px). */
  function getScrubberMinValue(cssProp) {
    return cssProp === 'fontSize' ? 1 : 0;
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
    dimPill;
    multiBadge;
    secondarySelectBoxes = [];
  
    currentHovered = null;
    currentSelected = null;
    currentSelectedList = [];
    rafId = null;
  
    // Estado de arraste de redimensionamento
    isResizing = false;
    resizeDir = null;
    startX = 0;
    startY = 0;
    startWidth = 0;
    startHeight = 0;
  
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
  
    constructor(overlayLayer, store, onAfterResize, onSelectAncestor) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onAfterResize = onAfterResize;
      this.onSelectAncestor = onSelectAncestor;
  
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
      this.selectBox.appendChild(this.selectBadge);
  
      this.dimPill = document.createElement('div');
      this.dimPill.className = 'ajeito-dim-pill';
      this.selectBox.appendChild(this.dimPill);
  
      const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      for (const dir of directions) {
        const handle = document.createElement('div');
        handle.className = `ajeito-handle ajeito-handle--${dir}`;
        handle.dataset.dir = dir;
        handle.addEventListener('mousedown', (e) => this.startResizeDrag(e, dir));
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
  
        const scopeIcon =
          rec?.targetScope === 'component-definition'
            ? `${AjeitoIcons.component(12)} Global`
            : rec?.targetScope === 'design-system-and-docs'
              ? `${AjeitoIcons.bookOpen(12)} DS+Docs`
              : `${AjeitoIcons.mapPin(12)} Tela`;
  
        const behaviorInfo = rec?.behaviorContext;
        const behaviorPill = behaviorInfo?.hasBehaviors
          ? `<span class="ajeito-behavior-pill" title="Comportamentos detectados: ${behaviorInfo.types.join(', ')}${
              behaviorInfo.detectedStates.length > 0 ? ` (${behaviorInfo.detectedStates.join(', ')})` : ''
            }">${AjeitoIcons.zap(10)} ${
              behaviorInfo.activeStateTarget !== 'default'
                ? behaviorInfo.activeStateTarget.toUpperCase()
                : behaviorInfo.types.includes('clickable')
                  ? 'Interativo'
                  : 'Comportamento'
            }</span>`
          : '';
  
        // Botão rápido para subir para o Pai direto na Badge
        const parentEl = this.currentSelected.parentElement;
        const parentBtnHtml =
          parentEl && parentEl !== document.body && parentEl !== document.documentElement
            ? `<button class="ajeito-crumb-pill" id="ajeito-badge-parent" title="Subir para container Pai (${parentEl.tagName.toLowerCase()})">${AjeitoIcons.cornerLeftUp(11)} ${parentEl.tagName.toLowerCase()}</button>`
            : '';
  
        const rscPill = primary.isServerComponent
          ? `<span class="ajeito-rsc-pill ajeito-rsc-pill--server" title="${String(primary.rscReason || 'React Server Component (RSC)').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}">RSC</span>`
          : '';
  
        this.selectBadge.innerHTML = `
          <span class="ajeito-role-pill ajeito-role-pill--${primary.atomicRole}">${roleText}</span>
          ${rscPill}
          <span style="font-weight:700;">${escapeHtmlLabel(primary.componentName)}</span>
          ${behaviorPill}
          <span style="opacity:0.75;font-weight:500;display:inline-flex;align-items:center;gap:3px;">${scopeIcon}</span>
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
        this.selectBadge.style.top = rect.top < 32 ? '4px' : '-26px';
  
        const widthPx = Math.round(rect.width);
        const heightPx = Math.round(rect.height);
  
        let gridBadge = '';
        if (this.isGridParent && this.gridColCount > 1) {
          const spanText = this.activeColSpan >= this.gridColCount ? 'full' : `${this.activeColSpan}`;
          gridBadge = `<span class="ajeito-dim-badge" title="CSS Grid: ${this.gridColCount} colunas">${AjeitoIcons.grid(10)} col-${spanText}/${this.gridColCount}</span>`;
        }
  
        let guardBadge = '';
        if (this.activeResponsiveWarning) {
          guardBadge = `<span class="ajeito-dim-badge" style="color:#fde047;" title="Guard Responsivo: largura > 340px adaptada">${this.activeResponsiveWarning}</span>`;
        } else if (primary.atomicRole !== 'atom' && (this.isResizing || rec?.geometryDiff?.height?.responsiveGuard)) {
          guardBadge = `<span class="ajeito-dim-badge" title="Guard de Altura: min-height seguro">min-h</span>`;
        }
  
        let anchorBadge = '';
        if (this.isResizing && (this.activeAnchorCompX !== 0 || this.activeAnchorCompY !== 0)) {
          const axes =
            this.activeAnchorCompX !== 0 && this.activeAnchorCompY !== 0
              ? 'ON'
              : this.activeAnchorCompX !== 0
                ? 'O'
                : 'N';
          anchorBadge = `<span class="ajeito-dim-badge" style="color:#93c5fd;" title="Compensação de âncora ativa">⚓ ${axes}</span>`;
        }
  
        let nudgeBadge = '';
        const nudge = rec?.geometryDiff?.nudgeOffset;
        if (nudge) {
          if (nudge.layoutTranslation === 'auto-margin') {
            nudgeBadge = `<span class="ajeito-dim-badge" style="color:#c084fc;" title="Nudge traduzido para Auto-Margin: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          } else if (nudge.layoutTranslation === 'gap') {
            nudgeBadge = `<span class="ajeito-dim-badge" style="color:#38bdf8;" title="Nudge traduzido para Gap no container pai: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          } else if (nudge.suggestedCss) {
            nudgeBadge = `<span class="ajeito-dim-badge" title="Nudge de margem: ${nudge.suggestedCss}">${nudge.suggestedCss}</span>`;
          }
        }
  
        const lockIcon = this.isAspectRatioLocked ? AjeitoIcons.lock(10) : AjeitoIcons.unlock(10);
        const lockTitle = this.isAspectRatioLocked
          ? 'Trava de proporção ativa (Clique para destravar)'
          : 'Travar proporção de redimensionamento';
        const lockBtnClass = `ajeito-ratio-lock-btn ${
          this.isAspectRatioLocked ? 'ajeito-ratio-lock-btn--active' : ''
        }`;
        const lockButtonHtml = `<button class="${lockBtnClass}" id="ajeito-btn-ratio-lock" title="${lockTitle}">${lockIcon}</button>`;
  
        this.dimPill.innerHTML = `<span>${widthPx} × ${heightPx} px</span> ${lockButtonHtml} ${gridBadge} ${guardBadge} ${anchorBadge} ${nudgeBadge}`;
  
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
      if (!this.currentSelected) return;
      e.preventDefault();
      e.stopPropagation();
  
      this.isResizing = true;
      this.resizeDir = dir;
      this.startX = e.clientX;
      this.startY = e.clientY;
  
      const el = this.currentSelected;
      const rect = el.getBoundingClientRect();
      this.startWidth = rect.width;
      this.startHeight = rect.height;
      this.initialAspectRatio =
        rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;
  
      // 1. Inspeciona CSS Computed para compensação de âncora nos eixos O/N
      const computed = window.getComputedStyle(el);
      this.startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;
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
  
      const onMove = (moveEvt) => this.handleResizeMove(moveEvt);
      const onUp = () => {
        this.isResizing = false;
        this.resizeDir = null;
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
        if (this.currentSelected && this.onAfterResize) {
          this.onAfterResize(this.currentSelected);
        }
      };
  
      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
    }
  
    handleResizeMove(e) {
      if (!this.isResizing || !this.currentSelected || !this.resizeDir) return;
  
      const el = this.currentSelected;
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;
  
      // Modos de fidelidade e proporção
      const isShiftHeld = e.shiftKey;
      const isAltHeld = e.altKey;
      const isExactFidelity = this.store.getDesignFidelity() === 'exact-pixel';
      const isExactMode = isAltHeld || isExactFidelity;
  
      // Trava de proporção: ativada pelo botão toggle do HUD/dimPill OU pela tecla Shift
      const isProportional = this.isAspectRatioLocked || isShiftHeld;
  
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
      if (isProportional) {
        this.store.recordAspectRatioLocked(el, true);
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
      targetW = Math.min(targetW, maxSafeViewportW);
      targetH = Math.max(16, targetH);
  
      const stack = extractComponentStack(el, 1);
      const primaryRole = stack[0]?.atomicRole || 'atom';
  
      this.activeResponsiveWarning = null;
      if (targetW > 340 && primaryRole !== 'atom') {
        this.activeResponsiveWarning = 'max-w guard';
      }
  
      // 3. SUPORTE A CSS GRID (col-span-* e row-span-*)
      if (this.isGridParent && this.gridColCount > 1 && !isExactMode && affectsWidth) {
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
          } else {
            // Altura convencional com minHeight guard em moléculas/organismos
            const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
            this.store.recordStyleChange(el, heightProp, `${targetH}px`, {
              actionType: 'resized',
              exactValueRequested: isExactMode,
            });
          }
        }
      } else {
        // Redimensionamento convencional (Flexbox, Block, ou Grid com fidelidade exata)
        if (affectsWidth || isProportional) {
          this.store.recordStyleChange(el, 'width', `${targetW}px`, {
            actionType: 'resized',
            exactValueRequested: isExactMode,
          });
        }
  
        if (affectsHeight || isProportional) {
          // Regra de Ouro: Moléculas, Organismos e Páginas usam minHeight para prevenir corte de conteúdo
          const heightProp = primaryRole === 'atom' ? 'height' : 'minHeight';
          this.store.recordStyleChange(el, heightProp, `${targetH}px`, {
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
  
      // Eixo Oeste (W): o lado Leste (East) deve permanecer ancorado
      if (this.resizeDir.includes('w')) {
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
      if (this.resizeDir.includes('n')) {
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
  // MÓDULO: src-canvas/ui/shadow-host.ts
  // ============================================================================

  /**
   * Ajeito — Shadow DOM Host (`#ajeito-root`)
   * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
   * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
   * Implementa os tokens de Design System "Ajeito UI Pro" (Linear / Figma UI3 Dark).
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
     */
    showToast(message, variant = 'info', durationMs = 3200) {
      const toast = document.createElement('div');
      toast.className = `ajeito-toast ajeito-toast--${variant}`;
      toast.textContent = message;
      this.toastContainer.appendChild(toast);
  
      requestAnimationFrame(() => {
        toast.classList.add('ajeito-toast--visible');
      });
  
      setTimeout(() => {
        toast.classList.remove('ajeito-toast--visible');
        setTimeout(() => toast.remove(), 220);
      }, durationMs);
    }
  
    destroy() {
      this.hostElement.remove();
    }
  
    static getIsolatedStylesheet() {
      return `
        :host {
          /* Surfaces (Dark Glassmorphism estilo Linear / Figma UI3) */
          --ajeito-bg-surface: rgba(13, 17, 23, 0.92);
          --ajeito-bg-elevated: rgba(22, 27, 34, 0.95);
          --ajeito-bg-control: #090d11;
          --ajeito-bg-hover: rgba(255, 255, 255, 0.06);
          --ajeito-bg-active: rgba(56, 189, 248, 0.14);
  
          /* Borders & Hairlines (Bordas internas sutis de 1px) */
          --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
          --ajeito-border-default: rgba(255, 255, 255, 0.14);
          --ajeito-border-focus: #38bdf8;
          --ajeito-shadow-elevation: 0 20px 45px -10px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08);
  
          /* Brand & Accents */
          --ajeito-accent-primary: #2563eb;
          --ajeito-accent-glow: #38bdf8;
          --ajeito-accent-gradient: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
  
          /* Papéis do Design Atômico (Atomic Roles) */
          --ajeito-atom-bg: rgba(59, 130, 246, 0.2);
          --ajeito-atom-fg: #60a5fa;
          --ajeito-molecule-bg: rgba(139, 92, 246, 0.2);
          --ajeito-molecule-fg: #a78bfa;
          --ajeito-organism-bg: rgba(236, 72, 153, 0.2);
          --ajeito-organism-fg: #f472b6;
          --ajeito-page-bg: rgba(16, 185, 129, 0.2);
          --ajeito-page-fg: #34d399;
  
          /* Tipografia */
          --ajeito-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          --ajeito-font-mono: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Consolas, ui-monospace, monospace;
  
          /* Raios e Transições */
          --ajeito-radius-sm: 6px;
          --ajeito-radius-md: 8px;
          --ajeito-radius-lg: 12px;
          --ajeito-radius-pill: 9999px;
          --ajeito-ease: cubic-bezier(0.16, 1, 0.3, 1);
        }
  
        :host, * {
          box-sizing: border-box;
          font-family: var(--ajeito-font-sans, -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif);
          -webkit-font-smoothing: antialiased;
          user-select: none;
        }
  
        .ajeito-overlay-layer,
        .ajeito-ui-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
        }
  
        /* Caixa de Hover (tracejada azul-claro) */
        .ajeito-hover-box {
          position: fixed;
          pointer-events: none;
          border: 1.5px dashed #38bdf8;
          background: rgba(56, 189, 248, 0.04);
          border-radius: 4px;
          transition: all 0.04s var(--ajeito-ease, cubic-bezier(0.16, 1, 0.3, 1));
          display: none;
        }
  
        .ajeito-hover-badge {
          position: absolute;
          top: -22px;
          left: -1.5px;
          background: var(--ajeito-bg-surface, #0f172a);
          color: var(--ajeito-accent-glow, #38bdf8);
          font-size: 10px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
          white-space: nowrap;
          border: 1px solid rgba(56, 189, 248, 0.35);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
  
        /* Caixa de Seleção Ativa (estilo Figma) */
        .ajeito-select-box {
          position: fixed;
          pointer-events: none;
          border: 2px solid #2563eb;
          background: rgba(37, 99, 235, 0.03);
          display: none;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }
        .ajeito-select-box--component {
          border-color: #8b5cf6 !important;
          background: rgba(139, 92, 246, 0.04) !important;
        }
        .ajeito-select-box--instance {
          border-color: #2563eb !important;
          background: rgba(37, 99, 235, 0.03) !important;
        }
  
        .ajeito-select-badge {
          position: absolute;
          top: -26px;
          left: -2px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--ajeito-bg-surface, #1e293b);
          backdrop-filter: blur(8px);
          color: #f8fafc;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 5px;
          white-space: nowrap;
          border: 1px solid rgba(59, 130, 246, 0.5);
          box-shadow: var(--ajeito-shadow-elevation, 0 4px 12px rgba(0, 0, 0, 0.3));
          pointer-events: auto;
        }
  
        .ajeito-role-pill {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 1px 5px;
          border-radius: 3px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ajeito-role-pill--atom { background: var(--ajeito-atom-bg, rgba(59, 130, 246, 0.2)); color: var(--ajeito-atom-fg, #60a5fa); border: 1px solid rgba(59, 130, 246, 0.4); }
        .ajeito-role-pill--molecule { background: var(--ajeito-molecule-bg, rgba(139, 92, 246, 0.2)); color: var(--ajeito-molecule-fg, #a78bfa); border: 1px solid rgba(139, 92, 246, 0.4); }
        .ajeito-role-pill--organism { background: var(--ajeito-organism-bg, rgba(236, 72, 153, 0.2)); color: var(--ajeito-organism-fg, #f472b6); border: 1px solid rgba(236, 72, 153, 0.4); }
        .ajeito-role-pill--page { background: var(--ajeito-page-bg, rgba(16, 185, 129, 0.2)); color: var(--ajeito-page-fg, #34d399); border: 1px solid rgba(16, 185, 129, 0.4); }
  
        .ajeito-behavior-pill {
          font-size: 9px;
          letter-spacing: 0.02em;
          padding: 1px 6px;
          border-radius: 3px;
          font-weight: 700;
          background: #f59e0b;
          color: #0f172a;
          box-shadow: 0 1px 3px rgba(245, 158, 11, 0.4);
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
  
        .ajeito-rsc-pill {
          font-size: 9px;
          letter-spacing: 0.04em;
          padding: 1px 5px;
          border-radius: 3px;
          font-weight: 700;
          text-transform: uppercase;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ajeito-rsc-pill--server {
          background: rgba(56, 189, 248, 0.2);
          color: #38bdf8;
          border: 1px solid rgba(56, 189, 248, 0.4);
        }
        .ajeito-rsc-pill--client {
          background: rgba(168, 85, 247, 0.2);
          color: #c084fc;
          border: 1px solid rgba(168, 85, 247, 0.4);
        }
  
        /* 8 Alças de Redimensionamento (Handles) */
        .ajeito-handle {
          position: absolute;
          width: 9px;
          height: 9px;
          background: #ffffff;
          border: 2px solid #2563eb;
          border-radius: 2px;
          pointer-events: auto;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
          transition: transform 0.1s ease, background 0.1s ease;
        }
        .ajeito-handle:hover {
          transform: scale(1.25);
          background: #dbeafe;
        }
        .ajeito-handle--nw { top: -5px; left: -5px; cursor: nwse-resize; }
        .ajeito-handle--n  { top: -5px; left: calc(50% - 4.5px); cursor: ns-resize; }
        .ajeito-handle--ne { top: -5px; right: -5px; cursor: nesw-resize; }
        .ajeito-handle--e  { top: calc(50% - 4.5px); right: -5px; cursor: ew-resize; }
        .ajeito-handle--se { bottom: -5px; right: -5px; cursor: nwse-resize; }
        .ajeito-handle--s  { bottom: -5px; left: calc(50% - 4.5px); cursor: ns-resize; }
        .ajeito-handle--sw { bottom: -5px; left: -5px; cursor: nesw-resize; }
        .ajeito-handle--w  { top: calc(50% - 4.5px); left: -5px; cursor: ew-resize; }
  
        /* Pílula de Dimensão ao Vivo durante o Resize */
        .ajeito-dim-pill {
          position: absolute;
          bottom: -24px;
          left: 50%;
          transform: translateX(-50%);
          background: #2563eb;
          color: #ffffff;
          font-size: 10px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.25);
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
          display: inline-flex;
          align-items: center;
          gap: 5px;
          pointer-events: auto;
          user-select: none;
        }
        .ajeito-dim-pill--component {
          background: #7c3aed;
        }
        .ajeito-dim-pill--warning {
          background: #b45309;
        }
        .ajeito-dim-pill--grid {
          background: #0284c7;
        }
        .ajeito-ratio-lock-btn {
          background: rgba(255, 255, 255, 0.16);
          border: none;
          border-radius: 3px;
          color: #ffffff;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 1px 3px;
          line-height: 1;
          transition: background 0.15s ease, transform 0.1s ease;
        }
        .ajeito-ratio-lock-btn:hover {
          background: rgba(255, 255, 255, 0.32);
          transform: scale(1.08);
        }
        .ajeito-ratio-lock-btn--active {
          background: #ffffff;
          color: #1e293b;
        }
        .ajeito-dim-badge {
          background: rgba(0, 0, 0, 0.28);
          padding: 1px 4px;
          border-radius: 3px;
          font-size: 9px;
          letter-spacing: 0.02em;
        }
  
        /* HUD Flutuante (Inspector Visual) */
        .ajeito-hud {
          position: fixed;
          width: 320px;
          max-width: 320px;
          box-sizing: border-box;
          background: rgba(13, 17, 23, 0.94);
          backdrop-filter: blur(16px);
          color: #f8fafc;
          border: 1px solid var(--ajeito-border-default, rgba(148, 163, 184, 0.22));
          border-radius: var(--ajeito-radius-lg, 12px);
          box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
          padding: 10px 12px;
          pointer-events: auto;
          display: none;
          flex-direction: column !important;
          gap: 8px;
          font-size: 12px;
          z-index: 10;
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          overflow-x: hidden;
          transition: border-top-color 0.2s ease;
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
        }
        .ajeito-hud-sticky-header {
          position: sticky;
          top: 0;
          z-index: 10;
          background: var(--ajeito-bg-surface);
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          flex-shrink: 0;
        }
        .ajeito-hud-body {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          max-height: calc(100vh - 84px);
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
        .ajeito-hud[data-scope="component-definition"] {
          border-top: 2.5px solid #8b5cf6;
        }
        .ajeito-hud[data-scope="design-system-and-docs"] {
          border-top: 2.5px solid #10b981;
        }
        .ajeito-hud[data-scope="instance-only"] {
          border-top: 2.5px solid #38bdf8;
        }
  
        .ajeito-hud-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          padding-bottom: 6px;
          cursor: grab;
          width: 100%;
          flex-shrink: 0;
        }
  
        .ajeito-hud-title {
          font-weight: 600;
          font-size: 12px;
          color: #e2e8f0;
          display: flex;
          align-items: center;
          gap: 6px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }
  
        /* Inspector Tabs (Design vs Dev Mode) */
        .ajeito-hud-tabs {
          display: flex;
          align-items: center;
          gap: 2px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          border-radius: var(--ajeito-radius-md, 8px);
          padding: 2px;
          width: 100%;
          flex-shrink: 0;
        }
        .ajeito-hud-tab {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          background: transparent;
          border: none;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 600;
          padding: 4px 6px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.12s ease;
        }
        .ajeito-hud-tab:hover {
          color: #e2e8f0;
        }
        .ajeito-hud-tab--active {
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
        }
  
        /* Trilha Hierárquica de Breadcrumbs (Navegação Ancestral & Salto React) */
        .ajeito-breadcrumbs-section {
          display: flex;
          flex-direction: column;
          gap: 4px;
          width: 100%;
          padding: 4px 0;
          border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          margin-bottom: 4px;
        }
        .ajeito-breadcrumbs-trail {
          display: flex;
          align-items: center;
          gap: 3px;
          flex-wrap: wrap;
          width: 100%;
          padding: 3px 0;
        }
        .ajeito-breadcrumbs-trail--react {
          background: rgba(139, 92, 246, 0.06);
          border: 1px solid rgba(139, 92, 246, 0.18);
          border-radius: 6px;
          padding: 3px 6px;
        }
        .ajeito-breadcrumbs-trail--dom {
          padding: 2px 4px;
        }
        .ajeito-breadcrumbs-label {
          font-size: 10px;
          font-weight: 600;
          color: #64748b;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          margin-right: 2px;
        }
        .ajeito-breadcrumbs-trail--react .ajeito-breadcrumbs-label {
          color: #a78bfa;
        }
        .ajeito-crumb-pill {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          border-radius: 4px;
          padding: 2px 6px;
          font-size: 10px;
          font-family: var(--ajeito-font-mono, monospace);
          color: #94a3b8;
          cursor: pointer;
          transition: all 0.1s ease;
        }
        .ajeito-crumb-pill:hover {
          background: rgba(56, 189, 248, 0.16);
          border-color: #38bdf8;
          color: #ffffff;
        }
        .ajeito-crumb-pill--current {
          background: rgba(37, 99, 235, 0.25);
          border-color: #38bdf8;
          color: #ffffff;
          font-weight: 700;
        }
        .ajeito-crumb-pill--react {
          color: #c4b5fd;
          border-color: rgba(139, 92, 246, 0.25);
        }
        .ajeito-crumb-pill--react:hover {
          background: rgba(139, 92, 246, 0.2);
          border-color: #a78bfa;
          color: #ffffff;
        }
        .ajeito-crumb-pill--react.ajeito-crumb-pill--current {
          background: rgba(139, 92, 246, 0.3);
          border-color: #a78bfa;
          color: #ffffff;
          font-weight: 700;
        }
        .ajeito-role-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          display: inline-block;
        }
        .ajeito-role-dot--atom { background: #38bdf8; }
        .ajeito-role-dot--molecule { background: #a855f7; }
        .ajeito-role-dot--organism { background: #34d399; }
        .ajeito-role-dot--page { background: #f59e0b; }
  
        .ajeito-breadcrumbs-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          padding: 2px 2px 0 2px;
        }
        .ajeito-breadcrumbs-hint {
          font-size: 9px;
          color: #64748b;
          font-family: var(--ajeito-font-mono, monospace);
        }
        .ajeito-breadcrumbs-actions {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .ajeito-jump-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
          border-radius: 4px;
          padding: 2px 6px;
          font-size: 9px;
          font-weight: 600;
          color: #94a3b8;
          cursor: pointer;
          transition: all 0.12s ease;
        }
        .ajeito-jump-btn:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }
        .ajeito-mini-kbd {
          font-size: 8px;
          font-family: var(--ajeito-font-mono, monospace);
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 3px;
          padding: 0 3px;
          color: #cbd5e1;
        }
  
        .ajeito-section {
          display: flex;
          flex-direction: column;
          gap: 5px;
          width: 100%;
          min-width: 0;
          flex-shrink: 0;
        }
  
        .ajeito-section-label {
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
        }
  
        .ajeito-segmented {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          background: var(--ajeito-bg-control, #090d11);
          padding: 3px;
          border-radius: 7px;
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          width: 100%;
          box-sizing: border-box;
        }
  
        .ajeito-seg-btn {
          background: transparent;
          border: none;
          color: #94a3b8;
          font-size: 10px;
          font-weight: 600;
          padding: 5px 4px;
          border-radius: 5px;
          cursor: pointer;
          text-align: center;
          transition: all 0.12s ease;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
        }
        .ajeito-seg-btn:hover {
          color: #f1f5f9;
          background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.06));
        }
        .ajeito-seg-btn--active {
          background: var(--ajeito-accent-primary, #2563eb);
          color: #ffffff;
          box-shadow: 0 1px 4px rgba(37, 99, 235, 0.4);
        }
  
        /* Seção de Comportamentos & Estados (Cascata CSS) */
        .ajeito-section--behaviors {
          background: rgba(22, 27, 34, 0.7);
          border: 1px solid rgba(59, 130, 246, 0.25);
          border-radius: var(--ajeito-radius-md, 8px);
          padding: 8px;
          gap: 7px;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
        }
  
        .ajeito-cascade-breadcrumb {
          font-size: 10px;
          font-weight: 700;
          color: #60a5fa;
          display: flex;
          align-items: center;
          gap: 4px;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }
  
        .ajeito-cascade-context-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 10px;
          color: #94a3b8;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          border-radius: 6px;
          padding: 4px 6px;
          width: 100%;
          box-sizing: border-box;
        }
  
        .ajeito-cascade-subhead {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 10px;
          font-weight: 700;
          color: #e2e8f0;
          border-top: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          padding-top: 6px;
          margin-top: 2px;
          letter-spacing: 0.02em;
        }
  
        /* =========================================================================
           ACCORDIONS COLAPSÁVEIS (FIGMA UI3 / LINEAR DARK)
           ========================================================================= */
  
        .ajeito-accordion-group {
          display: flex;
          flex-direction: column;
          width: 100%;
          gap: 1px;
        }
  
        .ajeito-accordion-item {
          display: flex;
          flex-direction: column;
          width: 100%;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: var(--ajeito-radius-sm, 6px);
          transition: background-color 0.15s ease;
        }
  
        .ajeito-accordion-item:first-child {
          border-top: none;
        }
  
        .ajeito-accordion-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 8px;
          cursor: pointer;
          border-radius: var(--ajeito-radius-sm, 6px);
          user-select: none;
          outline: none;
          transition: background-color 0.12s ease, color 0.12s ease;
        }
  
        .ajeito-accordion-header:hover {
          background: rgba(255, 255, 255, 0.04);
        }
  
        .ajeito-accordion-header:focus-visible {
          box-shadow: 0 0 0 1.5px var(--ajeito-border-focus, #38bdf8);
          background: rgba(255, 255, 255, 0.06);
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
          width: 14px;
          height: 14px;
          color: #64748b;
          flex-shrink: 0;
          transition: transform 0.2s var(--ajeito-ease, cubic-bezier(0.16, 1, 0.3, 1)), color 0.15s ease;
          transform: rotate(0deg);
        }
  
        .ajeito-accordion-item--open .ajeito-accordion-chevron {
          transform: rotate(90deg);
          color: #cbd5e1;
        }
  
        .ajeito-accordion-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          flex-shrink: 0;
        }
  
        .ajeito-accordion-heading {
          font-size: 11px;
          font-weight: 600;
          color: #e2e8f0;
          letter-spacing: 0.01em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
  
        .ajeito-accordion-status {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
  
        .ajeito-accordion-body {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 4px 6px 8px 6px;
          width: 100%;
          box-sizing: border-box;
          animation: ajeito-accordion-slide 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
  
        @keyframes ajeito-accordion-slide {
          from {
            opacity: 0;
            transform: translateY(-2px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
  
        .ajeito-inheritance-tag {
          font-size: 9px;
          font-weight: 600;
          padding: 1px 5px;
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ajeito-inheritance-tag--inherited {
          background: rgba(148, 163, 184, 0.12);
          color: #94a3b8;
          border: 1px dashed rgba(148, 163, 184, 0.35);
        }
        .ajeito-inheritance-tag--overridden {
          background: rgba(59, 130, 246, 0.2);
          color: #93c5fd;
          border: 1px solid rgba(59, 130, 246, 0.45);
        }
  
        .ajeito-revert-btn {
          background: transparent;
          border: none;
          color: #fb7185;
          font-size: 9px;
          font-weight: 600;
          cursor: pointer;
          padding: 0 4px;
          text-decoration: underline;
          opacity: 0.85;
        }
        .ajeito-revert-btn:hover {
          opacity: 1;
          color: #f43f5e;
        }
  
        .ajeito-chip-btn--active {
          background: #2563eb !important;
          color: #ffffff !important;
          border-color: #60a5fa !important;
          box-shadow: 0 1px 3px rgba(37, 99, 235, 0.4);
        }
  
        .ajeito-behavior-status-badge {
          font-size: 9px;
          font-weight: 700;
          padding: 1px 5px;
          border-radius: 999px;
          background: rgba(245, 158, 11, 0.15);
          color: #fbbf24;
          border: 1px solid rgba(245, 158, 11, 0.35);
          text-transform: none;
        }
  
        .ajeito-behavior-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          width: 100%;
        }
  
        .ajeito-behavior-chip {
          font-size: 10px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          color: #cbd5e1;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .ajeito-behavior-chip--clickable { border-color: rgba(59, 130, 246, 0.4); color: #93c5fd; }
        .ajeito-behavior-chip--hoverable { border-color: rgba(236, 72, 153, 0.4); color: #f472b6; }
        .ajeito-behavior-chip--focusable { border-color: rgba(16, 185, 129, 0.4); color: #6ee7b7; }
        .ajeito-behavior-chip--disabled { border-color: rgba(148, 163, 184, 0.4); color: #94a3b8; }
        .ajeito-behavior-chip--animated { border-color: rgba(234, 179, 8, 0.4); color: #fde047; }
        .ajeito-behavior-chip--collapsible { border-color: rgba(245, 158, 11, 0.4); color: #fcd34d; }
        .ajeito-behavior-chip--stateful { border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd; }
        .ajeito-behavior-chip--rsc { border-color: rgba(56, 189, 248, 0.4); color: #38bdf8; background: rgba(56, 189, 248, 0.1); }
        .ajeito-behavior-chip--handler { border-color: rgba(100, 116, 139, 0.4); color: #94a3b8; font-family: var(--ajeito-font-mono, monospace); font-size: 9px; }
  
        .ajeito-state-selector-label {
          font-size: 10px;
          font-weight: 600;
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 2px;
        }
  
        .ajeito-segmented--states {
          grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
        }
  
        .ajeito-behavior-warning {
          font-size: 10px;
          line-height: 1.35;
          color: #cbd5e1;
          background: rgba(245, 158, 11, 0.08);
          border-left: 2px solid #f59e0b;
          padding: 4px 6px;
          border-radius: 0 4px 4px 0;
        }
  
        /* Botão para Adicionar Comportamento de Foco */
        .ajeito-btn-add-focus {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
          background: rgba(14, 165, 233, 0.1);
          border: 1px dashed rgba(56, 189, 248, 0.45);
          color: #38bdf8;
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 5px 8px;
          font-size: 10px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.12s ease;
        }
        .ajeito-btn-add-focus:hover {
          background: rgba(14, 165, 233, 0.22);
          border-color: #38bdf8;
          color: #ffffff;
        }
  
        .ajeito-row {
          display: flex;
          align-items: center;
          gap: 6px;
          width: 100%;
          min-width: 0;
        }
  
        /* Color Swatches Profissionais estilo Figma */
        .ajeito-color-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 3px 6px;
          flex: 1;
          cursor: pointer;
          position: relative;
          overflow: hidden;
        }
        .ajeito-swatch-preview {
          width: 18px;
          height: 18px;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          flex-shrink: 0;
          box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
          transition: transform 0.1s ease;
        }
        .ajeito-swatch-preview:hover {
          transform: scale(1.1);
        }
        .ajeito-swatch-hex {
          font-size: 11px;
          color: #e2e8f0;
          font-weight: 500;
          letter-spacing: 0.02em;
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
        }
        .ajeito-swatch-label {
          font-size: 9px;
          color: #94a3b8;
          text-transform: uppercase;
          font-weight: 600;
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
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: 4px;
        }
  
        /* =========================================================================
           PALETA DE CORES OFICIAL DO TAILWIND.CONFIG & COLOR PICKER
           ========================================================================= */
  
        .ajeito-token-pill {
          font-size: 8px;
          font-family: var(--ajeito-font-mono, monospace);
          font-weight: 700;
          padding: 1px 4px;
          border-radius: 3px;
          background: rgba(56, 189, 248, 0.18);
          color: #38bdf8;
          border: 1px solid rgba(56, 189, 248, 0.35);
          margin-left: 3px;
          white-space: nowrap;
          text-transform: lowercase;
          vertical-align: middle;
        }
  
        .ajeito-tailwind-palette-panel {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: 100%;
          background: rgba(11, 15, 25, 0.96);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 7px;
          box-sizing: border-box;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
        }
  
        .ajeito-palette-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          width: 100%;
        }
  
        .ajeito-palette-targets {
          display: flex;
          align-items: center;
          gap: 2px;
          background: var(--ajeito-bg-control, #090d11);
          padding: 2px;
          border-radius: 4px;
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        }
  
        .ajeito-palette-target-btn {
          background: transparent;
          border: none;
          color: #94a3b8;
          font-size: 9px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 3px;
          cursor: pointer;
          transition: all 0.12s ease;
        }
  
        .ajeito-palette-target-btn:hover {
          color: #f8fafc;
        }
  
        .ajeito-palette-target-btn--active {
          background: #2563eb;
          color: #ffffff;
        }
  
        .ajeito-palette-scope-badge {
          font-size: 9px;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(139, 92, 246, 0.15);
          color: #c4b5fd;
          border: 1px solid rgba(139, 92, 246, 0.3);
          white-space: nowrap;
        }
  
        .ajeito-palette-scope-badge--ds {
          background: rgba(16, 185, 129, 0.15);
          color: #6ee7b7;
          border-color: rgba(16, 185, 129, 0.35);
        }
  
        .ajeito-palette-scope-badge--inst {
          background: rgba(56, 189, 248, 0.15);
          color: #7dd3fc;
          border-color: rgba(56, 189, 248, 0.35);
        }
  
        .ajeito-palette-families-bar {
          display: flex;
          align-items: center;
          gap: 3px;
          overflow-x: auto;
          padding-bottom: 3px;
          width: 100%;
          scrollbar-width: thin;
        }
  
        .ajeito-palette-families-bar::-webkit-scrollbar {
          height: 3px;
        }
        .ajeito-palette-families-bar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 2px;
        }
  
        .ajeito-palette-family-btn {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          color: #94a3b8;
          font-size: 9px;
          font-weight: 600;
          padding: 2px 5px;
          border-radius: 4px;
          cursor: pointer;
          white-space: nowrap;
          text-transform: capitalize;
          transition: all 0.1s ease;
          flex-shrink: 0;
        }
  
        .ajeito-palette-family-btn:hover {
          color: #f8fafc;
          border-color: rgba(255, 255, 255, 0.2);
        }
  
        .ajeito-palette-family-btn--active {
          background: rgba(56, 189, 248, 0.16);
          color: #38bdf8;
          border-color: #38bdf8;
        }
  
        .ajeito-family-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
        }
  
        .ajeito-palette-shades-grid {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 3px;
          width: 100%;
          box-sizing: border-box;
        }
  
        .ajeito-palette-swatch-btn {
          width: 100%;
          height: 22px;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          font-size: 8px;
          font-weight: 700;
          font-family: var(--ajeito-font-mono, monospace);
          box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2);
          transition: transform 0.1s ease, border-color 0.1s ease, box-shadow 0.1s ease;
        }
  
        .ajeito-palette-swatch-btn:hover {
          transform: scale(1.08);
          z-index: 2;
          border-color: #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
        }
  
        .ajeito-palette-swatch-btn--active {
          outline: 2px solid #38bdf8;
          outline-offset: 1px;
          z-index: 3;
        }
  
        .ajeito-wcag-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 999px;
          white-space: nowrap;
          flex-shrink: 0;
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ajeito-wcag-badge--pass {
          background: rgba(16, 185, 129, 0.18);
          color: #34d399;
          border: 1px solid rgba(16, 185, 129, 0.35);
        }
        .ajeito-wcag-badge--fail {
          background: rgba(244, 63, 94, 0.18);
          color: #fb7185;
          border: 1px solid rgba(244, 63, 94, 0.4);
        }
  
        .ajeito-wcag-type-tag {
          font-size: 9px;
          font-weight: 600;
          padding: 2px 5px;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.07);
          color: #94a3b8;
          border: 1px solid rgba(255, 255, 255, 0.1);
          display: inline-flex;
          align-items: center;
          gap: 3px;
          white-space: nowrap;
        }
  
        .ajeito-btn-autofix {
          background: rgba(139, 92, 246, 0.18);
          border: 1px solid rgba(139, 92, 246, 0.4);
          color: #c4b5fd;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 999px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          white-space: nowrap;
          transition: all 0.12s ease;
          font-family: var(--ajeito-font-mono, monospace);
          font-variant-numeric: tabular-nums;
          line-height: 1.2;
        }
        .ajeito-btn-autofix:hover {
          background: rgba(139, 92, 246, 0.32);
          border-color: rgba(167, 139, 250, 0.7);
          color: #ffffff;
          transform: scale(1.02);
        }
  
        .ajeito-chip-btn--autofix {
          background: rgba(139, 92, 246, 0.15);
          border-color: rgba(139, 92, 246, 0.35);
          color: #c4b5fd;
        }
        .ajeito-chip-btn--autofix:hover {
          background: rgba(139, 92, 246, 0.28);
          border-color: rgba(167, 139, 250, 0.6);
          color: #ffffff;
        }
  
        .ajeito-preset-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 3px;
          flex: 1;
          min-width: 0;
        }
  
        .ajeito-chip-btn {
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          color: #cbd5e1;
          font-size: 10px;
          font-weight: 600;
          padding: 3px 6px;
          border-radius: var(--ajeito-radius-sm, 6px);
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          transition: all 0.1s ease;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .ajeito-chip-btn:hover {
          background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
          color: #ffffff;
          border-color: rgba(255, 255, 255, 0.25);
        }
  
        /* Scrubber Inputs estilo Figma */
        .ajeito-scrubber-field {
          display: inline-flex;
          align-items: center;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 0 4px;
          height: 24px;
          box-sizing: border-box;
          transition: border-color 0.12s ease, box-shadow 0.12s ease;
        }
        .ajeito-scrubber-field:focus-within,
        .ajeito-scrubber-field.is-dragging,
        .ajeito-scrubber-field--dragging {
          border-color: var(--ajeito-border-focus, #38bdf8);
          box-shadow: 0 0 0 1px var(--ajeito-accent-glow, rgba(56, 189, 248, 0.2));
        }
        .ajeito-scrubber-label {
          font-size: 10px;
          font-weight: 700;
          color: #94a3b8;
          cursor: ew-resize;
          padding: 2px 4px;
          user-select: none;
          border-radius: 3px;
          transition: color 0.1s ease, background 0.1s ease;
        }
        .ajeito-scrubber-label:hover,
        .ajeito-scrubber-label.is-dragging,
        .ajeito-scrubber-label--dragging {
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.15);
        }
        .ajeito-scrubber-label--accelerated {
          color: #a855f7 !important;
          background: rgba(168, 85, 247, 0.2) !important;
        }
        .ajeito-scrubber-label--precision {
          color: #10b981 !important;
          background: rgba(16, 185, 129, 0.2) !important;
        }
        .ajeito-scrubber-unit {
          font-size: 10px;
          color: #64748b;
          font-family: var(--ajeito-font-mono, monospace);
          padding-right: 2px;
        }
  
        .ajeito-num-input {
          width: 44px;
          min-width: 44px;
          flex-shrink: 0;
          background: transparent;
          border: none;
          color: #f8fafc;
          font-size: 11px;
          padding: 2px 4px;
          text-align: right;
          user-select: text;
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
        }
        .ajeito-num-input:focus {
          outline: none;
        }
  
        /* Dev Mode Code Block */
        .ajeito-devmode-container {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: 100%;
        }
        .ajeito-devmode-tabs {
          display: flex;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 2px;
          gap: 2px;
          margin-bottom: 2px;
        }
        .ajeito-devmode-tab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-size: 10px;
          font-weight: 500;
          padding: 4px 6px;
          border-radius: 4px;
          border: none;
          background: transparent;
          color: #94a3b8;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .ajeito-devmode-tab-btn:hover {
          color: #f8fafc;
          background: rgba(255, 255, 255, 0.06);
        }
        .ajeito-devmode-tab-btn--active {
          background: var(--ajeito-accent-primary, #6366f1);
          color: #ffffff;
        }
        .ajeito-live-badge {
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.12);
          border: 1px solid rgba(56, 189, 248, 0.28);
          border-radius: 4px;
          padding: 1px 4px;
        }
        .ajeito-diff-badge {
          font-size: 8px;
          font-weight: 600;
          letter-spacing: 0.3px;
          text-transform: uppercase;
          color: #64748b;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 3px;
          padding: 1px 4px;
        }
        .ajeito-diff-badge--modified {
          color: #4ade80;
          background: rgba(34, 197, 94, 0.12);
          border: 1px solid rgba(34, 197, 94, 0.25);
        }
        .ajeito-diff-container {
          display: flex;
          flex-direction: column;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 6px 8px;
          font-family: var(--ajeito-font-mono, monospace);
          font-size: 10px;
          line-height: 1.45;
          max-height: 200px;
          overflow-y: auto;
          overflow-x: auto;
          white-space: pre;
        }
        .ajeito-diff-line {
          display: block;
          padding: 1px 4px;
          border-radius: 2px;
        }
        .ajeito-diff-line--add {
          color: #4ade80;
          background: rgba(34, 197, 94, 0.12);
        }
        .ajeito-diff-line--del {
          color: #f87171;
          background: rgba(239, 68, 68, 0.12);
        }
        .ajeito-diff-line--ctx {
          color: #94a3b8;
        }
        .ajeito-diff-line--hint {
          color: #64748b;
          font-style: italic;
          white-space: pre-wrap;
        }
        .ajeito-code-snippet {
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-sm, 6px);
          padding: 6px 8px;
          font-family: var(--ajeito-font-mono, monospace);
          font-size: 10px;
          color: #38bdf8;
          word-break: break-all;
          user-select: text;
        }
  
        /* TopBar Principal */
        .ajeito-topbar {
          position: fixed;
          top: 12px;
          left: 50%;
          transform: translateX(-50%);
          background: var(--ajeito-bg-surface, rgba(13, 17, 23, 0.94));
          backdrop-filter: blur(16px);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-pill, 9999px);
          padding: 5px 10px;
          display: flex;
          align-items: center;
          gap: 6px;
          box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
          pointer-events: auto;
          z-index: 20;
          color: #f8fafc;
          font-size: 12px;
          /* Telas estreitas: antes a barra (~1064px) transbordava dos dois lados e "Ajeitar Código"
             ficava inalcançável. Agora cabe na viewport e rola horizontalmente. */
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
  
        .ajeito-divider {
          width: 1px;
          height: 18px;
          background: var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          margin: 0 2px;
          flex-shrink: 0;
        }
  
        .ajeito-led-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          display: inline-block;
          background: #10b981;
          box-shadow: 0 0 6px #10b981;
          margin-right: 2px;
        }
        .ajeito-led-dot--inactive {
          background: #64748b;
          box-shadow: none;
        }
  
        /* Pílula e status do Canal SSE Bidirecional */
        .ajeito-sse-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 8px;
          border-radius: 9999px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          color: #64748b;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          transition: all 0.2s ease;
        }
        .ajeito-sse-pill--connected {
          color: #34d399;
          background: rgba(16, 185, 129, 0.12);
          border-color: rgba(16, 185, 129, 0.3);
        }
        .ajeito-sse-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #64748b;
          transition: all 0.2s ease;
        }
        .ajeito-sse-pill--connected .ajeito-sse-dot {
          background: #10b981;
          box-shadow: 0 0 6px #10b981;
        }
        .ajeito-agent-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 9px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 600;
          color: #c084fc;
          background: rgba(192, 132, 252, 0.12);
          border: 1px solid rgba(192, 132, 252, 0.28);
          max-width: 200px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          animation: ajeito-pulse 2s infinite ease-in-out;
        }
  
        .ajeito-btn {
          background: var(--ajeito-bg-control, #090d11);
          color: #e2e8f0;
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
          border-radius: var(--ajeito-radius-pill, 9999px);
          padding: 4px 9px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          transition: all 0.12s ease;
          white-space: nowrap;
        }
        .ajeito-btn:hover {
          background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
          border-color: rgba(255, 255, 255, 0.25);
        }
        .ajeito-btn:disabled,
        .ajeito-btn[disabled] {
          opacity: 0.38;
          cursor: not-allowed;
          pointer-events: none;
          filter: grayscale(0.6);
        }
  
        .ajeito-btn--primary {
          background: var(--ajeito-accent-gradient, linear-gradient(135deg, #2563eb, #4f46e5));
          color: #ffffff;
          border: none;
          box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45);
        }
        .ajeito-btn--primary:hover {
          filter: brightness(1.12);
        }
        .ajeito-btn--pulse {
          animation: ajeito-pulse 2s infinite ease-in-out;
        }
        @keyframes ajeito-pulse {
          0%, 100% { box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45); }
          50% { box-shadow: 0 0 16px rgba(56, 189, 248, 0.65); }
        }
  
        .ajeito-badge-counter {
          background: rgba(255, 255, 255, 0.18);
          color: #ffffff;
          padding: 1px 6px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
          margin-left: 2px;
        }
  
        .ajeito-notes-input {
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
          color: #f8fafc;
          border-radius: var(--ajeito-radius-pill, 9999px);
          padding: 4px 10px;
          font-size: 11px;
          width: 160px;
          user-select: text;
          transition: border-color 0.12s ease;
        }
        .ajeito-notes-input:focus {
          outline: none;
          border-color: var(--ajeito-border-focus, #38bdf8);
        }
  
        /* Toasts */
        .ajeito-toast-container {
          position: fixed;
          bottom: 20px;
          right: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          pointer-events: none;
          z-index: 30;
        }
        .ajeito-toast {
          background: var(--ajeito-bg-surface, #0f172a);
          color: #f8fafc;
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          padding: 8px 14px;
          border-radius: var(--ajeito-radius-md, 8px);
          font-size: 12px;
          font-weight: 500;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
          opacity: 0;
          transform: translateY(8px);
          transition: all 0.2s ease;
        }
        .ajeito-toast--visible {
          opacity: 1;
          transform: translateY(0);
        }
        .ajeito-toast--success { border-left: 4px solid #10b981; }
        .ajeito-toast--warning { border-left: 4px solid #f59e0b; }
        .ajeito-toast--info    { border-left: 4px solid #38bdf8; }
  
        /* Gizmo Handles Internos (Border Radius & Padding) */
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
          background: #ffffff;
          border: 2px solid #0ea5e9;
          pointer-events: auto;
          cursor: pointer;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
          transition: transform 0.12s ease, background 0.12s ease;
        }
        .ajeito-radius-dot:hover {
          transform: scale(1.35);
          background: #e0f2fe;
        }
        .ajeito-radius-dot--decoupled {
          box-shadow: 0 0 0 1.5px #38bdf8, 0 1px 4px rgba(0, 0, 0, 0.4);
        }
        .ajeito-padding-bar {
          position: absolute;
          background: rgba(168, 85, 247, 0.85);
          border-radius: 999px;
          pointer-events: auto;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
          transition: transform 0.1s ease, background 0.1s ease;
        }
        .ajeito-padding-bar:hover {
          background: #c084fc;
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
        .ajeito-padding-shade {
          position: absolute;
          inset: 0;
          border-style: solid;
          border-color: rgba(168, 85, 247, 0.22);
          pointer-events: none;
          display: none;
        }
        .ajeito-gizmo-pill {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: #0f172a;
          color: #f8fafc;
          border: 1px solid rgba(56, 189, 248, 0.45);
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 999px;
          white-space: nowrap;
          display: none;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
        }
        .ajeito-gizmo-pill--guarded {
          border-color: rgba(234, 179, 8, 0.75);
          color: #fef08a;
        }
  
        /* Smart Drag & Drop Line e Réguas Vermelhas estilo Figma */
        .ajeito-drop-line {
          position: fixed;
          background: #38bdf8;
          box-shadow: 0 0 10px #38bdf8;
          border-radius: 999px;
          pointer-events: none;
          display: none;
          z-index: 25;
          transition: top 60ms ease, left 60ms ease, width 60ms ease, height 60ms ease;
        }
        .ajeito-drop-line--map {
          background: #a855f7;
          box-shadow: 0 0 12px #a855f7, 0 0 4px #c084fc;
        }
        .ajeito-drop-badge {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%) translateY(-4px);
          background: #090d16;
          color: #38bdf8;
          border: 1px solid rgba(56, 189, 248, 0.4);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          pointer-events: none;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
          font-family: var(--ajeito-font-mono, monospace);
          font-variant-numeric: tabular-nums;
        }
        .ajeito-drop-badge--map {
          color: #d8b4fe;
          border-color: rgba(168, 85, 247, 0.5);
          background: #190b28;
        }
        .ajeito-distance-guide {
          position: fixed;
          pointer-events: none;
          display: none;
          z-index: 25;
        }
        .ajeito-distance-guide--h {
          border-top: 1.5px dashed #f43f5e;
          height: 0;
        }
        .ajeito-distance-guide--v {
          border-left: 1.5px dashed #f43f5e;
          width: 0;
        }
        .ajeito-distance-guide--top,
        .ajeito-distance-guide--bottom {
          border-left: 1.5px dashed #f43f5e;
          width: 0;
        }
        .ajeito-distance-guide--left,
        .ajeito-distance-guide--right {
          border-top: 1.5px dashed #f43f5e;
          height: 0;
        }
        .ajeito-distance-sibling-box {
          position: fixed;
          pointer-events: none;
          border: 1px dashed #f43f5e;
          background: rgba(244, 63, 94, 0.06);
          border-radius: 2px;
          display: none;
          z-index: 24;
        }
        .ajeito-distance-label {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: #f43f5e;
          color: #ffffff;
          font-size: 9px;
          font-weight: 700;
          padding: 1px 5px;
          border-radius: 4px;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          font-family: var(--ajeito-font-mono, monospace);
        }
  
        /* Multi-seleção Boxes & Badges */
        .ajeito-select-box--secondary {
          position: fixed;
          pointer-events: none;
          border: 1.5px solid #38bdf8 !important;
          background: rgba(56, 189, 248, 0.05) !important;
          border-radius: 3px;
          display: none;
          z-index: 15;
        }
        .ajeito-select-box--secondary .ajeito-select-badge {
          top: -22px;
          font-size: 10px;
          padding: 1px 6px;
          background: rgba(15, 23, 42, 0.95);
          border-color: rgba(56, 189, 248, 0.4);
          color: #38bdf8;
        }
  
        .ajeito-multi-badge {
          position: fixed;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
          color: #a5b4fc;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: var(--ajeito-radius-pill, 9999px);
          border: 1px solid rgba(129, 140, 248, 0.5);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
          white-space: nowrap;
          pointer-events: auto;
          z-index: 25;
        }
  
        .ajeito-hud-multi-banner {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: rgba(99, 102, 241, 0.15);
          border-bottom: 1px solid rgba(99, 102, 241, 0.25);
          color: #a5b4fc;
          font-size: 11px;
          font-weight: 500;
        }
  
        /* Gaveta de Árvore de Camadas (Layers Drawer) */
        .ajeito-layers-drawer {
          position: fixed;
          top: 56px;
          left: 16px;
          width: 300px;
          max-height: calc(100vh - 80px);
          background: var(--ajeito-bg-surface, rgba(13, 17, 23, 0.95));
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-md, 8px);
          box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
          display: flex;
          flex-direction: column;
          z-index: 22;
          pointer-events: auto;
          opacity: 0;
          transform: translateX(-20px) scale(0.98);
          pointer-events: none;
          transition: opacity 0.18s ease, transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
          overflow: hidden;
        }
  
        .ajeito-layers-drawer--open {
          opacity: 1;
          transform: translateX(0) scale(1);
          pointer-events: auto;
        }
  
        .ajeito-layers-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 12px;
          border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          background: rgba(255, 255, 255, 0.02);
          gap: 8px;
        }
  
        .ajeito-layers-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          color: #f8fafc;
          letter-spacing: -0.01em;
        }
  
        .ajeito-layers-count {
          font-size: 10px;
          color: #94a3b8;
          background: rgba(255, 255, 255, 0.06);
          padding: 1px 6px;
          border-radius: var(--ajeito-radius-pill, 9999px);
          font-family: var(--ajeito-font-mono, monospace);
        }
  
        .ajeito-layers-actions {
          display: flex;
          align-items: center;
          gap: 4px;
        }
  
        .ajeito-layers-icon-btn {
          background: transparent;
          border: none;
          color: #94a3b8;
          padding: 4px;
          border-radius: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.12s ease, background 0.12s ease;
        }
  
        .ajeito-layers-icon-btn:hover {
          color: #f8fafc;
          background: rgba(255, 255, 255, 0.08);
        }
  
        .ajeito-layers-search-bar {
          padding: 6px 10px;
          border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        }
  
        .ajeito-layers-search-input {
          width: 100%;
          background: var(--ajeito-bg-control, #090d11);
          border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.1));
          border-radius: 5px;
          color: #f8fafc;
          font-size: 11px;
          padding: 4px 8px;
          user-select: text;
          outline: none;
          transition: border-color 0.12s ease;
        }
  
        .ajeito-layers-search-input:focus {
          border-color: var(--ajeito-border-focus, #38bdf8);
        }
  
        .ajeito-layers-tree {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 4px 0;
          max-height: 480px;
        }
  
        .ajeito-layers-tree::-webkit-scrollbar {
          width: 5px;
        }
        .ajeito-layers-tree::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 4px;
        }
  
        .ajeito-layer-item {
          display: flex;
          align-items: center;
          padding: 3px 8px;
          font-size: 11px;
          color: #cbd5e1;
          cursor: pointer;
          gap: 5px;
          border-left: 2px solid transparent;
          transition: background 0.08s ease, color 0.08s ease;
          white-space: nowrap;
          user-select: none;
        }
  
        .ajeito-layer-item:hover {
          background: rgba(255, 255, 255, 0.05);
          color: #f8fafc;
        }
  
        .ajeito-layer-item--hovered {
          background: rgba(56, 189, 248, 0.08) !important;
          color: #38bdf8 !important;
        }
  
        .ajeito-layer-item--selected {
          background: rgba(37, 99, 235, 0.2) !important;
          color: #60a5fa !important;
          border-left-color: #38bdf8 !important;
          font-weight: 600;
        }
  
        .ajeito-layer-item--primary {
          background: rgba(37, 99, 235, 0.3) !important;
        }
  
        .ajeito-layer-caret {
          width: 14px;
          height: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          cursor: pointer;
          border-radius: 2px;
          flex-shrink: 0;
        }
        .ajeito-layer-caret:hover {
          color: #f8fafc;
          background: rgba(255, 255, 255, 0.1);
        }
        .ajeito-layer-caret--empty {
          visibility: hidden;
        }
  
        .ajeito-layer-icon {
          color: #94a3b8;
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }
  
        .ajeito-layer-label {
          display: flex;
          align-items: center;
          gap: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }
  
        .ajeito-layer-name {
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
        }
  
        .ajeito-layer-classes {
          font-size: 10px;
          color: #64748b;
          font-family: var(--ajeito-font-mono, monospace);
          overflow: hidden;
          text-overflow: ellipsis;
        }
  
        .ajeito-layer-tools {
          display: flex;
          align-items: center;
          gap: 2px;
          opacity: 0;
          transition: opacity 0.12s ease;
          margin-left: auto;
        }
  
        .ajeito-layer-item:hover .ajeito-layer-tools,
        .ajeito-layer-item--selected .ajeito-layer-tools {
          opacity: 1;
        }
  
        .ajeito-layer-btn {
          background: transparent;
          border: none;
          color: #64748b;
          padding: 2px;
          border-radius: 3px;
          cursor: pointer;
          display: flex;
          align-items: center;
        }
        .ajeito-layer-btn:hover {
          color: #f8fafc;
          background: rgba(255, 255, 255, 0.1);
        }
        .ajeito-layer-btn--active {
          color: #f43f5e !important;
        }
  
        .ajeito-layers-footer {
          padding: 6px 12px;
          font-size: 10px;
          color: #64748b;
          border-top: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
          background: rgba(0, 0, 0, 0.2);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
  
        .ajeito-btn--active {
          background: rgba(56, 189, 248, 0.16) !important;
          color: #38bdf8 !important;
          border-color: rgba(56, 189, 248, 0.4) !important;
        }
  
        /* Barra de Ferramentas Flutuante de Edição Inline de Texto (Rich-text & Preservação) */
        .ajeito-inline-toolbar {
          position: fixed;
          z-index: 2147483647;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 6px;
          background: var(--ajeito-bg-surface, #0d1117);
          border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
          border-radius: var(--ajeito-radius-pill, 9999px);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.08);
          font-family: var(--ajeito-font-sans, sans-serif);
          pointer-events: auto;
          user-select: none;
          animation: ajeito-toolbar-fade-in 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes ajeito-toolbar-fade-in {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .ajeito-inline-badge {
          font-size: 10px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: var(--ajeito-radius-pill, 9999px);
          display: inline-flex;
          align-items: center;
          gap: 3px;
          letter-spacing: 0.02em;
        }
        .ajeito-inline-badge--preserved {
          background: rgba(16, 185, 129, 0.15);
          color: #34d399;
          border: 1px solid rgba(16, 185, 129, 0.3);
        }
        .ajeito-inline-badge--interp {
          background: rgba(168, 85, 247, 0.15);
          color: #c084fc;
          border: 1px solid rgba(168, 85, 247, 0.3);
        }
        .ajeito-inline-group {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .ajeito-inline-btn {
          background: transparent;
          border: 1px solid transparent;
          color: #cbd5e1;
          width: 24px;
          height: 24px;
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 11px;
          font-weight: 600;
          transition: all 0.1s ease;
          padding: 0;
        }
        .ajeito-inline-btn:hover {
          background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
          color: #ffffff;
        }
        .ajeito-inline-btn--active {
          background: var(--ajeito-accent-primary, #2563eb) !important;
          color: #ffffff !important;
          border-color: var(--ajeito-accent-glow, #38bdf8) !important;
        }
        .ajeito-inline-divider {
          width: 1px;
          height: 14px;
          background: var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
          margin: 0 2px;
        }
        .ajeito-inline-action {
          background: transparent;
          border: none;
          color: #94a3b8;
          width: 22px;
          height: 22px;
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 11px;
          font-weight: 700;
          transition: all 0.1s ease;
        }
        .ajeito-inline-action--confirm:hover {
          background: rgba(16, 185, 129, 0.2);
          color: #34d399;
        }
        .ajeito-inline-action--cancel:hover {
          background: rgba(239, 68, 68, 0.2);
          color: #f87171;
        }
      `;
    }
  }

  // ============================================================================
  // MÓDULO: src-canvas/ui/topbar-bridge.ts
  // ============================================================================

  /**
   * Ajeito — TopBar & Ponte HTTP (`POST http://localhost:4747/apply`)
   * Barra superior flutuante que controla:
   * 1. Alternância entre Modo de Edição (`Editar`) e Modo de Navegação Normal (`Interagir`).
   * 2. Alternância de Fidelidade (`Grid 8pt / DS` vs `Pixel Exato`).
   * 3. Subir nível na árvore DOM (`Pai`) e Desfazer (`Undo`).
   * 4. Campo de observação rápida (`userNotes`) para orientar o Agente.
   * 5. Botão principal `Ajeitar Código` que envia o `AjeitoPayload` para a IA
   *    via `POST /apply` (com fallback automático para a área de transferência).
   */





  class TopBarBridge {
    uiLayer;
    store;
    callbacks;
    serverPort;

    barEl;
    editModeEnabled = true;
    layersDrawerOpen = false;
    isSubmitting = false;
    sseConnected = false;
    agentStatusMsg = null;

    constructor(uiLayer, store, callbacks, serverPort = 4747) {
      this.uiLayer = uiLayer;
      this.store = store;
      this.callbacks = callbacks;
      this.serverPort = serverPort;

      this.barEl = document.createElement('div');
      this.barEl.className = 'ajeito-topbar';
      this.uiLayer.appendChild(this.barEl);

      this.editModeEnabled = this.store.isEditMode();

      this.store.onChange(() => this.render());
      this.render();
    }

    isEditMode() {
      return this.editModeEnabled;
    }

    setLayersOpen(open) {
      this.layersDrawerOpen = open;
      const btn = this.barEl.querySelector('#ajeito-btn-layers');
      if (btn) {
        btn.classList.toggle('ajeito-btn--active', open);
      }
    }

    setSSEStatus(connected) {
      this.sseConnected = connected;
      const pill = this.barEl.querySelector('#ajeito-sse-status');
      if (pill) {
        pill.classList.toggle('ajeito-sse-pill--connected', connected);
        pill.setAttribute(
          'title',
          connected
            ? 'Canal SSE Bidirecional Ativo (sincronização em tempo real com a IA)'
            : 'Canal SSE Desconectado'
        );
      }
    }

    setAgentStatus(msg) {
      this.agentStatusMsg = msg;
      const badge = this.barEl.querySelector('#ajeito-agent-status-badge');
      if (badge) {
        if (msg) {
          badge.style.display = 'inline-flex';
          badge.textContent = `🤖 ${msg}`;
        } else {
          badge.style.display = 'none';
        }
      }
    }

    render() {
      // A fonte da verdade é o store: o modo pode ter sido restaurado do localStorage depois
      // do construtor (antes, após reload em "Interagindo" a topbar mostrava "Editando").
      this.editModeEnabled = this.store.isEditMode();
      const modCount = this.store.getModificationCount();
      const fidelity = this.store.getDesignFidelity();

      const modeIcon = this.editModeEnabled ? AjeitoIcons.cursorClick(13) : AjeitoIcons.hand(13);
      const modeText = this.editModeEnabled ? 'Editando' : 'Interagindo';
      const ledClass = this.editModeEnabled ? 'ajeito-led-dot' : 'ajeito-led-dot ajeito-led-dot--inactive';

      const fidelityIcon =
        fidelity === 'snap-to-system' ? AjeitoIcons.magnet(13) : AjeitoIcons.crosshair(13);
      const fidelityText =
        fidelity === 'snap-to-system' ? 'Grid 8pt / DS' : 'Pixel Exato';

      const pulseClass = modCount > 0 ? 'ajeito-btn--pulse' : '';

      this.barEl.innerHTML = `
        <span style="font-weight:800;color:#38bdf8;letter-spacing:-0.02em;padding:0 4px;display:inline-flex;align-items:center;gap:5px;">
          ${AjeitoIcons.sparkles(15)} Ajeito
        </span>

        <span class="ajeito-sse-pill ${this.sseConnected ? 'ajeito-sse-pill--connected' : ''}" id="ajeito-sse-status" title="${this.sseConnected ? 'Canal SSE Bidirecional Ativo' : 'Canal SSE Desconectado'}">
          <span class="ajeito-sse-dot"></span> SSE
        </span>

        <span class="ajeito-agent-status-badge" id="ajeito-agent-status-badge" style="${this.agentStatusMsg ? 'display:inline-flex;' : 'display:none;'}">
          ${this.agentStatusMsg ? `🤖 ${this.escapeAttr(this.agentStatusMsg)}` : ''}
        </span>

        <div class="ajeito-divider"></div>

        <button class="ajeito-btn" id="ajeito-btn-mode" title="Alternar entre editar o canvas ou clicar normalmente na página">
          <span class="${ledClass}"></span>${modeIcon} ${modeText}
        </button>

        <button class="ajeito-btn" id="ajeito-btn-fidelity" title="Alternar entre Snap no Grid 4pt/8pt do Design System ou forçar valores arbitrários exatos">
          ${fidelityIcon} ${fidelityText}
        </button>

        <div class="ajeito-divider"></div>

        <button class="ajeito-btn ${this.layersDrawerOpen ? 'ajeito-btn--active' : ''}" id="ajeito-btn-layers" title="Árvore de Camadas (Layers) — Alt+L">
          ${AjeitoIcons.layers(13)} Camadas
        </button>

        <button class="ajeito-btn" id="ajeito-btn-parent" title="Selecionar componente/container Pai (ou use Shift+Enter / Esc)">
          ${AjeitoIcons.cornerLeftUp(13)} Pai
        </button>

        <button class="ajeito-btn" id="ajeito-btn-undo" title="Desfazer última alteração (Ctrl+Z)" ${!this.store.canUndo() ? 'disabled' : ''}>
          ${AjeitoIcons.rotateCcw(13)} Undo
        </button>

        <button class="ajeito-btn" id="ajeito-btn-redo" title="Refazer alteração (Ctrl+Shift+Z / Ctrl+Y)" ${!this.store.canRedo() ? 'disabled' : ''}>
          ${AjeitoIcons.rotateCw(13)} Redo
        </button>

        <button class="ajeito-btn" id="ajeito-btn-clear" title="Limpar todas as alterações e resetar sessão" ${modCount === 0 && !this.store.canUndo() && !this.store.canRedo() ? 'disabled' : ''}>
          ${AjeitoIcons.trash2(13)} Limpar
        </button>

        <div class="ajeito-divider"></div>

        <input
          type="text"
          class="ajeito-notes-input"
          id="ajeito-input-notes"
          placeholder="Nota p/ IA (opcional)..."
          value="${this.escapeAttr(this.store.getUserNotes())}"
        />

        <button
          class="ajeito-btn ajeito-btn--primary ${pulseClass}"
          id="ajeito-btn-apply"
          ${this.isSubmitting ? 'disabled' : ''}
          title="Enviar alterações para a IA aplicar nos arquivos de código"
        >
          ${
            this.isSubmitting
              ? '<span>⏳ Enviando...</span>'
              : `${AjeitoIcons.wand2(14)} Ajeitar Código <span class="ajeito-badge-counter">(${modCount})</span>`
          }
        </button>
      `;

      this.bindEvents();
    }

    bindEvents() {
      // 1. Toggle Modo Editar vs Interagir
      this.barEl.querySelector('#ajeito-btn-mode')?.addEventListener('click', () => {
        this.editModeEnabled = !this.editModeEnabled;
        this.store.setEditMode(this.editModeEnabled);
        this.callbacks.onToggleEditMode(this.editModeEnabled);
        this.render();
        this.callbacks.onToast(
          this.editModeEnabled
            ? 'Modo de Edição ativo (cliques nativos bloqueados).'
            : 'Modo de Interação ativo (navegue livremente pela página).',
          'info'
        );
      });

      // 2. Toggle Fidelidade (Grid 8pt vs Pixel Exato)
      this.barEl.querySelector('#ajeito-btn-fidelity')?.addEventListener('click', () => {
        const next =
          this.store.getDesignFidelity() === 'snap-to-system'
            ? 'exact-pixel'
            : 'snap-to-system';
        this.store.setDesignFidelity(next);
        this.callbacks.onToast(
          next === 'snap-to-system'
            ? 'Fidelidade: Seguindo Grid 4pt/8pt e Tokens do Design System.'
            : 'Fidelidade: Pixel Exato ativado (valores arbitrários livres).',
          'info'
        );
      });

      // 2.5 Alternar Gaveta de Camadas (Layers)
      this.barEl.querySelector('#ajeito-btn-layers')?.addEventListener('click', () => {
        this.callbacks.onToggleLayers?.();
      });

      // 3. Subir para elemento Pai
      this.barEl.querySelector('#ajeito-btn-parent')?.addEventListener('click', () => {
        this.callbacks.onSelectParent();
      });

      // 4. Desfazer (Undo)
      this.barEl.querySelector('#ajeito-btn-undo')?.addEventListener('click', () => {
        this.callbacks.onUndo();
      });

      // 4.5 Refazer (Redo)
      this.barEl.querySelector('#ajeito-btn-redo')?.addEventListener('click', () => {
        this.callbacks.onRedo();
      });

      // 4.8 Limpar Sessão (localStorage)
      this.barEl.querySelector('#ajeito-btn-clear')?.addEventListener('click', () => {
        if (this.callbacks.onClearSession) {
          this.callbacks.onClearSession();
        } else {
          this.store.clearSession(true);
          this.callbacks.onToast('Sessão reiniciada e modificações descartadas.', 'info');
        }
      });

      // 5. Notas do usuário
      const notesInput = this.barEl.querySelector('#ajeito-input-notes');
      notesInput?.addEventListener('input', () => {
        this.store.setUserNotes(notesInput.value);
      });

      // 6. Enviar para o Agente (`POST /apply`)
      this.barEl.querySelector('#ajeito-btn-apply')?.addEventListener('click', () => {
        void this.submitPayloadToAgent();
      });
    }

    /**
     * Constrói e envia o payload para o servidor Ajeito local em `POST /apply`.
     * Se o servidor não responder, copia automaticamente em formato Markdown para a área de transferência.
     */
    async submitPayloadToAgent() {
      const payload = this.store.buildPayload();

      if (payload.modifications.length === 0) {
        this.callbacks.onToast(
          'Faça pelo menos 1 ajuste visual antes de ajeitar o código.',
          'warning'
        );
        return;
      }

      const hasAccessibilityWarnings = payload.modifications.some(
        (m) => m.accessibilityCheck && m.accessibilityCheck.wcagLevel === 'FAIL'
      );
      if (hasAccessibilityWarnings) {
        this.callbacks.onToast(
          'Aviso: Algumas alterações violam critérios WCAG 2.1 (contraste insuficiente). O payload foi enviado com alerta.',
          'warning',
          4000
        );
      }

      this.isSubmitting = true;
      this.render();

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);

        const response = await fetch(`http://localhost:${this.serverPort}/apply`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          this.callbacks.onToast(
            `Payload enviado para a IA com sucesso (${payload.modifications.length} elementos)!`,
            'success'
          );
          this.store.clearLocalStorage();
        } else {
          throw new Error(`Servidor respondeu com status ${response.status}`);
        }
      } catch {
        // Fallback: copia para a área de transferência do usuário em bloco Markdown
        await this.copyPayloadToClipboard(payload);
      } finally {
        this.isSubmitting = false;
        this.render();
      }
    }

    async copyPayloadToClipboard(payload) {
      const markdown = [
        '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
        '```json',
        JSON.stringify(payload, null, 2),
        '```',
      ].join('\n');

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(markdown);
          this.callbacks.onToast(
            'Servidor local ausente. Payload copiado para a Área de Transferência (Ctrl+V no chat)!',
            'info',
            4500
          );
          return;
        }
      } catch {
        // fallback abaixo se permissão negada
      }

      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        this.callbacks.onToast(
          'Payload copiado para a Área de Transferência (Ctrl+V no chat)!',
          'info',
          4500
        );
      } catch {
        this.callbacks.onToast('Não foi possível copiar automaticamente.', 'warning');
      } finally {
        textarea.remove();
      }
    }

    escapeAttr(str) {
      return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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
    nw: { cssProp: 'borderTopLeftRadius', twPrefix: 'rounded-tl', label: 'Top-Left' },
    ne: { cssProp: 'borderTopRightRadius', twPrefix: 'rounded-tr', label: 'Top-Right' },
    se: { cssProp: 'borderBottomRightRadius', twPrefix: 'rounded-br', label: 'Bottom-Right' },
    sw: { cssProp: 'borderBottomLeftRadius', twPrefix: 'rounded-bl', label: 'Bottom-Left' },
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
        const val = parseFloat((computed)[cfg.cssProp] || computed.borderRadius || '0') || 0;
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
      dot.title = `Arraste para ajustar Border Radius (Alt = canto individual ${CORNER_CONFIGS[corner].label}, Shift = livre)`;
      dot.addEventListener('mousedown', (e) => this.startRadiusDrag(e, corner));
      this.containerEl.appendChild(dot);
      return dot;
    }

    createPaddingBar(side) {
      const bar = document.createElement('div');
      const isHorizontal = side === 'top' || side === 'bottom';
      bar.className = `ajeito-padding-bar ajeito-padding-bar--${isHorizontal ? 'h' : 'v'}`;
      bar.title = `Arraste para ajustar padding-${side} (Alt = simétrico, Alt+Shift = 4 lados uniforme, Shift = livre)`;
      bar.addEventListener('mousedown', (e) => this.startPaddingDrag(e, side));
      this.containerEl.appendChild(bar);
      return bar;
    }

    startRadiusDrag(e, corner) {
      const el = this.selectedElement;
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();

      this.isDraggingGizmo = true;
      const startX = e.clientX;
      const startY = e.clientY;
      const computed = window.getComputedStyle(el);
      const cornerCfg = CORNER_CONFIGS[corner];

      // Guarda de overflow-hidden: ao aplicar border-radius em container com filhos,
      // se overflow for visible, ativa overflow: hidden para evitar vazamento nos cantos
      let overflowGuarded = false;
      if (el.children && el.children.length > 0 && computed.overflow === 'visible') {
        el.style.overflow = 'hidden';
        this.store.recordStyleChange(el, 'overflow', 'hidden', {
          actionType: 'style-changed',
          tailwindIntent: 'overflow-hidden',
        });
        overflowGuarded = true;
      }

      const startCornerRadius = parseFloat((computed)[cornerCfg.cssProp] || '0') || 0;
      const startGlobalRadius = parseFloat(computed.borderRadius || '0') || 0;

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
          nextRadius = Math.round(nextRadius / 2) * 2;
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

          this.tooltipPill.textContent = `Radius (${cornerCfg.label}): ${nextRadius}px (${twIntent})${guardBadge}`;
        } else {
          const twIntent =
            TAILWIND_RADIUS_MAP[nextRadius] ||
            (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);

          this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
            actionType: 'corner-radius-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });

          this.tooltipPill.textContent = `Radius: ${nextRadius}px (${twIntent})${guardBadge}`;
        }

        this.syncPositions();
        this.onAfterChange();
      };

      const onUp = () => {
        this.isDraggingGizmo = false;
        this.tooltipPill.style.display = 'none';
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
      };

      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
    }

    startPaddingDrag(e, side) {
      const el = this.selectedElement;
      if (!el) return;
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
        const isAlt = moveEvt.altKey || e.altKey;
        const isShift = moveEvt.shiftKey || e.shiftKey;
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

        if (isUniform) {
          // Aplica e grava alteração nos 4 lados simultâneos (p-*)
          const allSides = ['top', 'right', 'bottom', 'left'];
          for (const s of allSides) {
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

          // Se segurar Alt, aplica simetricamente no lado oposto (ex: py-* ou px-*)
          if (moveEvt.altKey) {
            const opposite = {
              top: 'bottom',
              bottom: 'top',
              left: 'right',
              right: 'left',
            };
            this.store.recordStyleChange(el, propMap[opposite[side]], `${nextPad}px`, {
              actionType: 'padding-dragged',
              exactValueRequested: isExact,
              tailwindIntent: twIntent,
            });
          }
        }

        const updatedComputed = window.getComputedStyle(el);
        this.paddingShadeEl.style.borderTopWidth = updatedComputed.paddingTop;
        this.paddingShadeEl.style.borderRightWidth = updatedComputed.paddingRight;
        this.paddingShadeEl.style.borderBottomWidth = updatedComputed.paddingBottom;
        this.paddingShadeEl.style.borderLeftWidth = updatedComputed.paddingLeft;

        const sideLabel = isUniform ? '4 lados' : isSymmetric ? (side === 'top' || side === 'bottom' ? 'py' : 'px') : side;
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
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
      };

      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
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
      window.addEventListener('mousedown', this.boundMouseDown, true);
      window.addEventListener('keydown', this.boundKeyDown, true);
      window.addEventListener('keyup', this.boundKeyUp, true);
    }

    disable() {
      if (!this.enabled) return;
      this.enabled = false;
      window.removeEventListener('mousedown', this.boundMouseDown, true);
      window.removeEventListener('keydown', this.boundKeyDown, true);
      window.removeEventListener('keyup', this.boundKeyUp, true);
      this.hideGuides();
    }

    setSelectedElement(el) {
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

    handleMouseDown(e) {
      if (!this.enabled || e.button !== 0 || !this.selectedElement) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || (!this.selectedElement.contains(target) && target !== this.selectedElement)) {
        return;
      }

      const el = this.selectedElement;
      const parent = el.parentElement;
      if (!parent || parent === document.body) return;

      const startX = e.clientX;
      const startY = e.clientY;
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
          const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
          const snap = (v) => (isExact ? Math.round(v) : Math.round(v / 4) * 4);

          const nextMt = snap(startMarginTop + dy);
          const nextMl = snap(startMarginLeft + dx);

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
        el.style.opacity = '0.55';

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

          const targetSlot = placeAfter ? closestIdx + 1 : closestIdx;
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
            targetSlot = placeAfter ? closestItem.index + 1 : closestItem.index;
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

      const onUp = () => {
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);

        if (this.isDragging) {
          el.style.opacity = '';
          this.hideGuides();

          if (candidateTargetIndex !== initialIndex && candidateTargetIndex >= 0) {
            this.store.recordReorderInParent(el, parent, initialIndex, candidateTargetIndex);
            if (this.onToast) {
              const msg = isMapList
                ? `📋 Reordenado no .map() (#${initialIndex + 1} ➔ #${candidateTargetIndex + 1})`
                : `↕️ Reordenado (#${initialIndex + 1} ➔ #${candidateTargetIndex + 1})`;
              this.onToast(msg, 'success');
            }
            this.onUpdateUI();
          }
          this.isDragging = false;
        }
      };

      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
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

      // 1. Irmão superior mais próximo
      let minTopDist = Infinity;
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        if (sibRect.bottom <= elRect.top + 2) {
          const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
          const d = Math.max(0, Math.round(elRect.top - sibRect.bottom));
          const effectiveD = overlapX > 0 ? d : d + 10000;
          if (effectiveD < minTopDist) {
            minTopDist = effectiveD;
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
          const effectiveD = overlapX > 0 ? d : d + 10000;
          if (effectiveD < minBottomDist) {
            minBottomDist = effectiveD;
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
          const effectiveD = overlapY > 0 ? d : d + 10000;
          if (effectiveD < minLeftDist) {
            minLeftDist = effectiveD;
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
          const effectiveD = overlapY > 0 ? d : d + 10000;
          if (effectiveD < minRightDist) {
            minRightDist = effectiveD;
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
  
    isOpen = false;
    searchQuery = '';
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
      this.drawerEl.setAttribute('data-ajeito-ignore', 'true');
  
      // Constrói HTML estrutural da Gaveta
      this.drawerEl.innerHTML = `
        <div class="ajeito-layers-header">
          <div class="ajeito-layers-title">
            ${AjeitoIcons.layers(14)}
            <span>Camadas</span>
            <span class="ajeito-layers-count" id="ajeito-layers-count">0</span>
          </div>
          <div class="ajeito-layers-actions">
            <button class="ajeito-layers-icon-btn" id="ajeito-layers-btn-refresh" title="Recarregar árvore de camadas">
              ${AjeitoIcons.rotateCcw(12)}
            </button>
            <button class="ajeito-layers-icon-btn" id="ajeito-layers-btn-close" title="Fechar gaveta (Alt+L)">
              ${AjeitoIcons.x(13)}
            </button>
          </div>
        </div>
  
        <div class="ajeito-layers-search-bar">
          <input
            type="text"
            class="ajeito-layers-search-input"
            id="ajeito-layers-search"
            placeholder="Filtrar camadas (tag, id, classe)..."
          />
        </div>
  
        <div class="ajeito-layers-tree" id="ajeito-layers-tree"></div>
  
        <div class="ajeito-layers-footer">
          <span id="ajeito-layers-footer-status">Nenhum selecionado</span>
          <span style="opacity:0.6;">Shift+Clique multi-seleciona</span>
        </div>
      `;
  
      this.uiLayer.appendChild(this.drawerEl);
  
      this.treeContainerEl = this.drawerEl.querySelector('#ajeito-layers-tree');
      this.countEl = this.drawerEl.querySelector('#ajeito-layers-count');
      this.footerStatusEl = this.drawerEl.querySelector('#ajeito-layers-footer-status');
      this.searchInput = this.drawerEl.querySelector('#ajeito-layers-search');
  
      this.bindHeaderEvents();
    }
  
    isDrawerOpen() {
      return this.isOpen;
    }
  
    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.drawerEl.classList.add('ajeito-layers-drawer--open');
      this.refreshTree();
      this.callbacks.onStateChange?.(true);
    }
  
    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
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
  
        const matchesSearch =
          !query ||
          tagName.includes(query) ||
          (componentName && componentName.toLowerCase().includes(query)) ||
          idStr.toLowerCase().includes(query) ||
          classStr.toLowerCase().includes(query);
  
        // Container da Linha
        const itemRow = document.createElement('div');
        itemRow.className = 'ajeito-layer-item';
        itemRow.style.paddingLeft = `${Math.min(depth * 14 + 8, 140)}px`;
        itemRow.dataset.tag = tagName;
  
        const isCollapsed = this.collapsedNodes.has(el);
        const isSelected = this.selectionEngine.isElementSelected(el);
        const isPrimary = this.selectionEngine.getSelectedElement() === el;
  
        if (isSelected) itemRow.classList.add('ajeito-layer-item--selected');
        if (isPrimary) itemRow.classList.add('ajeito-layer-item--primary');
  
        // Caret de Expandir/Recolher
        const hasChildren = validChildren.length > 0;
        const caretHtml = hasChildren
          ? `<span class="ajeito-layer-caret" data-action="toggle-collapse">${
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
  
        // Role Pill se for componente identificado
        const roleBadge = componentName
          ? `<span class="ajeito-role-pill ajeito-role-pill--${atomicRole}" style="font-size:8px;padding:0 3px;">${atomicRole[0].toUpperCase()}</span>`
          : '';
  
        const isHidden = this.hiddenElements.has(el);
        const isLocked = this.lockedElements.has(el);
  
        const eyeIcon = isHidden ? AjeitoIcons.eyeOff(12) : AjeitoIcons.eye(12);
        const lockIcon = isLocked ? AjeitoIcons.lock(12) : AjeitoIcons.unlock(12);
  
        itemRow.innerHTML = `
          ${caretHtml}
          <span class="ajeito-layer-icon">${iconSvg}</span>
          <div class="ajeito-layer-label" title="${escapeHtmlLabel(`${tagName}${idStr}${classStr}`)}">
            <span class="ajeito-layer-name">${escapeHtmlLabel(componentName || tagName)}</span>
            ${roleBadge}
            <span class="ajeito-layer-classes">${escapeHtmlLabel(`${idStr}${classStr}`)}</span>
          </div>
          <div class="ajeito-layer-tools">
            <button class="ajeito-layer-btn ${isHidden ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-visibility" title="Ocultar/Exibir">
              ${eyeIcon}
            </button>
            <button class="ajeito-layer-btn ${isLocked ? 'ajeito-layer-btn--active' : ''}" data-action="toggle-lock" title="Travar seleção">
              ${lockIcon}
            </button>
          </div>
        `;
  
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
          if (this.lockedElements.has(el)) {
            this.callbacks.onToast?.(`Elemento <${tagName}> está travado.`, 'warning');
            return;
          }
  
          // Multi-seleção com Shift+Click ou Seleção Única
          const isShift = e.shiftKey;
          this.selectionEngine.selectElementProgrammatically(el, isShift);
        });
  
        itemRow.addEventListener('mouseenter', () => {
          itemRow.classList.add('ajeito-layer-item--hovered');
          this.callbacks.onHoverElement?.(el);
        });
  
        itemRow.addEventListener('mouseleave', () => {
          itemRow.classList.remove('ajeito-layer-item--hovered');
          this.callbacks.onHoverElement?.(null);
        });
  
        this.elementToItemMap.set(el, itemRow);
  
        const wrapper = document.createElement('div');
        wrapper.className = 'ajeito-layer-node-wrapper';
        wrapper.appendChild(itemRow);
  
        // Renderiza filhos se não estiver recolhido
        let childMatchedAny = false;
        if (hasChildren && !isCollapsed) {
          const childrenGroup = document.createElement('div');
          childrenGroup.className = 'ajeito-layer-children';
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
  
      this.countEl.textContent = `${totalCount} nós`;
      this.syncSelection(this.selectionEngine.getSelectedElements(), this.selectionEngine.getSelectedElement());
    }
  
    /**
     * Sincroniza classes visuais de seleção nos itens da árvore e faz scroll até o item ativo.
     */
    syncSelection(selectedElements, primary) {
      for (const [el, itemRow] of this.elementToItemMap.entries()) {
        const isSelected = selectedElements.includes(el);
        const isPrimary = el === primary;
        itemRow.classList.toggle('ajeito-layer-item--selected', isSelected);
        itemRow.classList.toggle('ajeito-layer-item--primary', isPrimary);
      }
  
      if (primary && this.isOpen) {
        // Expande ancestrais se estiverem recolhidos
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
  
        const activeItem = this.elementToItemMap.get(primary);
        if (activeItem) {
          activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
  
      // Atualiza status no rodapé da gaveta
      if (selectedElements.length === 0) {
        this.footerStatusEl.textContent = 'Nenhum selecionado';
      } else if (selectedElements.length === 1) {
        const tag = selectedElements[0].tagName.toLowerCase();
        this.footerStatusEl.textContent = `1 elemento (<${tag}>)`;
      } else {
        this.footerStatusEl.textContent = `Multi-seleção (${selectedElements.length} elementos)`;
      }
    }
  
    toggleElementVisibility(el) {
      if (this.hiddenElements.has(el)) {
        const prevDisplay = this.hiddenElements.get(el) || '';
        el.style.display = prevDisplay;
        this.hiddenElements.delete(el);
        this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> exibido.`, 'info');
      } else {
        this.hiddenElements.set(el, el.style.display);
        el.style.display = 'none';
        this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> ocultado.`, 'info');
      }
    }
  
    toggleElementLock(el) {
      if (this.lockedElements.has(el)) {
        this.lockedElements.delete(el);
        el.removeAttribute('data-ajeito-ignore');
        this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> destravado.`, 'info');
      } else {
        this.lockedElements.add(el);
        el.setAttribute('data-ajeito-ignore', 'true');
        this.callbacks.onToast?.(`Elemento <${el.tagName.toLowerCase()}> travado para edição.`, 'warning');
      }
    }
  
    shouldIgnoreElement(el) {
      if (el.id === 'ajeito-root' || el.hasAttribute('data-ajeito-ignore-internal')) return true;
      if (IGNORED_LAYER_TAGS.has(el.tagName)) return true;
      if (el.tagName.startsWith('ASTRO-') || el.hasAttribute('data-astro-dev-toolbar')) return true;
      return false;
    }
  
    bindHeaderEvents() {
      this.drawerEl.querySelector('#ajeito-layers-btn-refresh')?.addEventListener('click', () => {
        this.refreshTree();
        this.callbacks.onToast?.('Árvore de camadas atualizada.', 'info');
      });
  
      this.drawerEl.querySelector('#ajeito-layers-btn-close')?.addEventListener('click', () => {
        this.close();
      });
  
      this.searchInput.addEventListener('input', () => {
        this.searchQuery = this.searchInput.value;
        this.refreshTree();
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
          if (wasConnected && this.onStatusChange) {
            this.onStatusChange(false, null);
          }
          if (this.eventSource && this.eventSource.readyState === EventSource.CLOSED) {
            this.scheduleReconnect();
          }
        };

        // Handshake inicial enviado pelo servidor
        this.registerNativeListener('handshake', (data) => {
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

        // Re-anexa quaisquer listeners previamente registrados
        for (const eventName of this.listeners.keys()) {
          if (eventName !== 'handshake' && eventName !== 'ping') {
            this.attachNativeListener(eventName);
          }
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
      this.isConnected = false;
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
   * - `TopBarBridge` (barra superior flutuante e envio via `POST http://localhost:4747/apply`)
   * - Supressão do Astro Dev Toolbar (`<astro-dev-toolbar>`)
   */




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

    constructor() {
      // 0. Supressão transparente do Astro Dev Toolbar para não interferir na interface do Ajeito
      AjeitoCanvasApp.suppressAstroDevToolbar();

      this.shadowHost = new ShadowHost();
      this.store = new SessionStore();

      this.shield = new EventShield({
        onUndoShortcut: () => this.handleUndo(),
        onRedoShortcut: () => this.handleRedo(),
        onEscapePressed: () => this.clearSelection(),
        onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
        onToggleLayersShortcut: () => this.toggleLayersDrawer(),
        onSelectParentShortcut: () => {
          const res = this.selectionEngine.selectParentComponentOrElement();
          if (res) {
            const typeLabel = res.isComponent ? `componente <${res.name}>` : `container <${res.name}>`;
            this.shadowHost.showToast(`Subiu para ${typeLabel} (Shift+Enter)`, 'info', 1800);
          } else {
            this.shadowHost.showToast('Já está no nível superior da hierarquia.', 'info', 1500);
          }
        },
        onSelectChildShortcut: () => {
          const res = this.selectionEngine.selectChildComponentOrElement();
          if (res) {
            const typeLabel = res.isComponent ? `componente <${res.name}>` : `elemento <${res.name}>`;
            this.shadowHost.showToast(`Desceu para ${typeLabel} (Enter)`, 'info', 1800);
          } else {
            this.shadowHost.showToast('Nenhum elemento filho para selecionar.', 'info', 1500);
          }
        },
      });

      this.overlay = new SelectionOverlay(
        this.shadowHost.getOverlayLayer(),
        this.store,
        (resizedEl) => {
          this.gizmos.syncPositions();
          this.hud.showForElement(resizedEl);
        },
        (ancestorEl) => {
          this.selectionEngine.selectElementProgrammatically(ancestorEl);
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
          this.overlay.scheduleSync();
          this.gizmos.syncPositions();
        },
        (ancestorEl) => {
          this.selectionEngine.selectElementProgrammatically(ancestorEl);
        },
        () => {
          const res = this.selectionEngine.selectParentComponentOrElement();
          if (res) {
            const typeLabel = res.isComponent ? `componente <${res.name}>` : `container <${res.name}>`;
            this.shadowHost.showToast(`Subiu para ${typeLabel} (Shift+Enter)`, 'info', 1800);
          }
        },
        () => {
          const res = this.selectionEngine.selectChildComponentOrElement();
          if (res) {
            const typeLabel = res.isComponent ? `componente <${res.name}>` : `elemento <${res.name}>`;
            this.shadowHost.showToast(`Desceu para ${typeLabel} (Enter)`, 'info', 1800);
          }
        },
        (msg, variant) => this.shadowHost.showToast(msg, variant)
      );

      this.selectionEngine = new SelectionEngine({
        onHoverChange: (el) => {
          this.overlay.setHoveredElement(el);
        },
        onSelectChange: (el, listCtx, allSelected) => {
          const selectionList = allSelected && allSelected.length > 0 ? allSelected : (el ? [el] : []);
          this.overlay.setSelectedElement(el, selectionList);
          this.gizmos.setSelectedElement(el);
          this.dragEngine.setSelectedElement(el);
          this.hud.showForElement(el, listCtx, selectionList);
          this.layersDrawer?.syncSelection(selectionList, el);
        },
        onDoubleClickInlineEdit: (el) => {
          this.hud.enableInlineTextEdit(el);
          this.shadowHost.showToast('✍️ Editando texto (Enter para confirmar, Esc para cancelar)', 'info');
        },
      });

      this.layersDrawer = new LayersDrawer(
        this.shadowHost.getUILayer(),
        this.selectionEngine,
        this.store,
        {
          onHoverElement: (el) => this.overlay.setHoveredElement(el),
          onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
          onStateChange: (isOpen) => this.topbar.setLayersOpen(isOpen),
        }
      );

      this.topbar = new TopBarBridge(
        this.shadowHost.getUILayer(),
        this.store,
        {
          onToggleEditMode: (enabled) => this.setEditMode(enabled),
          onToggleLayers: () => this.toggleLayersDrawer(),
          onSelectParent: () => {
            const parent = this.selectionEngine.selectParentElement();
            if (!parent) {
              this.shadowHost.showToast('Já está no elemento raiz da página.', 'info');
            }
          },
          onUndo: () => this.handleUndo(),
          onRedo: () => this.handleRedo(),
          onClearSession: () => this.handleClearSession(),
          onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
        }
      );

      // Inicializa canal SSE bidirecional com o servidor local
      this.sseClient = new AjeitoSSEClient({
        onStatusChange: (connected) => {
          this.topbar.setSSEStatus(connected);
        },
      });

      this.sseClient.on('agent-status', (data) => {
        if (data && data.message) {
          this.topbar.setAgentStatus(data.message);
          this.shadowHost.showToast(`🤖 ${data.message}`, 'info', 3000);
        }
      });

      this.sseClient.on('toast', (data) => {
        if (data && data.message) {
          this.shadowHost.showToast(data.message, data.type || 'info', data.durationMs || 2500);
        }
      });

      this.sseClient.on('reload', () => {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
        this.shadowHost.showToast('🔄 Canvas sincronizado via SSE.', 'info', 1500);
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

      const restored = this.store.restoreFromLocalStorage();
      this.setEditMode(this.store.isEditMode());
      if (restored) {
        this.shadowHost.showToast(
          `✨ Sessão restaurada do cache local (${this.store.getModificationCount()} elementos).`,
          'info',
          3000
        );
      } else {
        this.shadowHost.showToast(
          '✨ Bora ajeitar! Clique em qualquer elemento (Shift+Enter ou clique repetido sobe para o Card pai).',
          'info'
        );
      }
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
      this.shadowHost.showToast(
        isOpen ? '📂 Árvore de Camadas aberta.' : 'Árvore de Camadas fechada.',
        'info',
        1500
      );
    }

    handleUndo() {
      const restoredEl = this.store.undoLastAction();
      if (restoredEl) {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
        this.shadowHost.showToast('↩️ Última alteração desfeita.', 'info');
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
        this.shadowHost.showToast('🔁 Alteração refeita.', 'info');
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
      this.shadowHost.showToast('Sessão reiniciada e modificações descartadas.', 'info');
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
