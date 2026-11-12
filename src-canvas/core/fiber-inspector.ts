/**
 * Ajeito — Fiber Inspector & Classificador de Design Atômico (Main World)
 * Como o script do Ajeito roda diretamente no Main World da página (100% Skill),
 * temos acesso nativo a `__reactFiber$`, `__vueParentComponent`, Svelte meta
 * e atributos de compiladores sem precisar de ponte de extensão.
 */

import type {
  AtomicDesignRole,
  ComponentBehaviorInfo,
  ComponentBehaviorType,
  ComponentStackFrame,
  InteractiveStateTarget,
} from '../types/schema';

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
export function normalizeSourceFilePath(rawPath: string | null | undefined): string | null {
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
export function isPrimitivePathOrName(fileName: string | null, componentName: string): boolean {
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
export function classifyAtomicRole(
  fileName: string | null,
  componentName: string,
  stackDepthIndex: number
): AtomicDesignRole {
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
function parseReact19DebugStack(stackString: string): {
  fileName: string | null;
  lineNumber: number | null;
  columnNumber: number | null;
} {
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
export function findReactFiberOnElement(el: HTMLElement): any | null {
  let current: HTMLElement | null = el;
  while (current) {
    const keys = Object.keys(current);
    for (const key of keys) {
      if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
        return (current as any)[key];
      }
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Obtém o nome legível de um nó Fiber do React, ignorando wrappers internos irrelevantes.
 */
function getFiberComponentName(fiber: any): string | null {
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
function isFrameworkInternalComponent(name: string): boolean {
  return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.)/.test(
    name
  );
}

/**
 * Extrai a pilha hierárquica de componentes (até 4 níveis: `[Átomo, Molécula, Organismo, Página]`)
 * a partir de qualquer elemento HTML clicado na página.
 */
export function extractComponentStack(el: HTMLElement, maxFrames = 4): ComponentStackFrame[] {
  const stack: ComponentStackFrame[] = [];
  const seenSignatures = new Set<string>();

  // 1. Tentativa via atributos de instrumentação no DOM (Sentry, Vite Inspector, Vue Inspector, Astro)
  let domCursor: HTMLElement | null = el;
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
      let lineNumber: number | null = null;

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
        stack.push({
          componentName: compName,
          fileName,
          lineNumber,
          columnNumber: null,
          isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
          atomicRole: classifyAtomicRole(fileName, compName, depth),
        });
      }
    }
    domCursor = domCursor.parentElement;
  }

  // 2. Inspeção direta via React Fiber (React 16, 17, 18 e 19)
  const startFiber = findReactFiberOnElement(el);
  if (startFiber) {
    let curr = startFiber;
    while (curr && stack.length < maxFrames) {
      const compName = getFiberComponentName(curr);
      if (compName && !isFrameworkInternalComponent(compName)) {
        let fileName: string | null = null;
        let lineNumber: number | null = null;
        let columnNumber: number | null = null;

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
          stack.push({
            componentName: compName,
            fileName,
            lineNumber,
            columnNumber,
            isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
            atomicRole: classifyAtomicRole(fileName, compName, depth),
          });
        }
      }
      curr = curr.return;
    }
  }

  // 3. Inspeção direta via Vue 3 (`__vueParentComponent`)
  if (stack.length === 0) {
    let vueEl: any = el;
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
          stack.push({
            componentName: compName,
            fileName,
            lineNumber: null,
            columnNumber: null,
            isDesignSystemPrimitive: isPrimitivePathOrName(fileName, compName),
            atomicRole: classifyAtomicRole(fileName, compName, depth),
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
    });
  }

  return stack;
}

/**
 * Gera um seletor CSS determinístico e legível para localizar o elemento no DOM.
 */
export function buildDeterministicSelector(el: HTMLElement): string {
  if (el.id && !el.id.startsWith('radix-') && !el.id.startsWith('headlessui-')) {
    return `#${CSS.escape(el.id)}`;
  }

  const segments: string[] = [];
  let current: HTMLElement | null = el;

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
        (child) => child.tagName === current!.tagName && child.id !== 'ajeito-root'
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
 * Reconhece e classifica comportamentos, eventos e estados interativos de um componente
 * através da combinação de semântica DOM, atributos de estado (Radix / ARIA),
 * React Fiber (props, handlers, useState) e classes utilitárias ativas de CSS.
 */
export function detectComponentBehaviors(
  el: HTMLElement,
  startFiber?: any
): ComponentBehaviorInfo {
  const tagName = el.tagName ? el.tagName.toLowerCase() : '';
  const role = el.getAttribute ? el.getAttribute('role')?.toLowerCase() || null : null;

  const eventHandlers: string[] = [];
  const stateAttributes: Record<string, string> = {};
  const detectedStates: string[] = [];
  const typesSet = new Set<ComponentBehaviorType>();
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

  // 3. Inspeção do React Fiber (Props, Event Handlers e State Hooks)
  const fiber = startFiber || findReactFiberOnElement(el);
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
  const cssImpactNotes: string[] = [];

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
  };
}