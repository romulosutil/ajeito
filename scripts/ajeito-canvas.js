/**
 * Ajeito — Bundle Executável IIFE (`scripts/ajeito-canvas.js`)
 * Arquivo pronto para execução direta no navegador servido por `ajeito-server.mjs`
 * em `http://localhost:4747/ajeito-canvas.js`.
 * Consolida todos os módulos da Fase 1 (MVP) sem depender de bundlers externos.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || window.__AJEITO_INSTANCE__) {
    return;
  }

  // ============================================================================
  // 1. FIBER INSPECTOR & CLASSIFICADOR DE DESIGN ATÔMICO
  // ============================================================================

  const ATOM_NAME_PATTERNS =
    /^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;

  const MOLECULE_NAME_PATTERNS =
    /(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;

  const ORGANISM_NAME_PATTERNS =
    /(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;

  const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;

  function normalizeSourceFilePath(rawPath) {
    if (!rawPath || typeof rawPath !== 'string') return null;
    let cleaned = rawPath
      .trim()
      .replace(/^webpack-internal:\/\/\/(\([^)]+\)\/)?/, '')
      .replace(/^file:\/\/\//, '')
      .replace(/^https?:\/\/[^/]+\//, '')
      .replace(/\?.*$/, '')
      .replace(/\\/g, '/');

    const withLeadingSlash = cleaned.startsWith('/') ? cleaned : '/' + cleaned.replace(/^\.\//, '');
    const projectMarkers = ['/src/', '/app/', '/pages/', '/components/', '/packages/', '/apps/'];
    for (const marker of projectMarkers) {
      const idx = withLeadingSlash.indexOf(marker);
      if (idx !== -1) {
        return withLeadingSlash.slice(idx + 1);
      }
    }
    return cleaned.replace(/^\/+/, '') || null;
  }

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

  function classifyAtomicRole(fileName, componentName, stackDepthIndex) {
    const lowerFile = (fileName || '').toLowerCase();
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
    if (lowerFile.includes('/molecules/')) return 'molecule';
    if (lowerFile.includes('/organisms/') || lowerFile.includes('/sections/') || lowerFile.includes('/blocks/')) {
      return 'organism';
    }
    if (PAGE_NAME_PATTERNS.test(componentName)) return 'page';
    if (ATOM_NAME_PATTERNS.test(componentName)) return 'atom';
    if (MOLECULE_NAME_PATTERNS.test(componentName)) return 'molecule';
    if (ORGANISM_NAME_PATTERNS.test(componentName)) return 'organism';

    if (stackDepthIndex === 0) return 'atom';
    if (stackDepthIndex === 1) return 'molecule';
    if (stackDepthIndex === 2) return 'organism';
    return 'page';
  }

  function parseReact19DebugStack(stackString) {
    const lines = stackString.split('\n');
    for (const line of lines) {
      if (line.includes('node_modules') || line.includes('react-dom') || line.includes('ajeito-canvas')) {
        continue;
      }
      const match = line.match(
        /(?:\(|at\s+)(https?:\/\/[^\s)]+|webpack-internal:\/\/\/[^\s)]+|file:\/\/\/[^\s)]+|[a-zA-Z]:[\\/][^\s)]+|\/[^\s)]+):(\d+):(\d+)\)?/
      );
      if (match) {
        const lineNum = parseInt(match[2], 10);
        const colNum = parseInt(match[3], 10);
        return {
          fileName: normalizeSourceFilePath(match[1]),
          lineNumber: Number.isNaN(lineNum) ? null : lineNum,
          columnNumber: Number.isNaN(colNum) ? null : colNum,
        };
      }
    }
    return { fileName: null, lineNumber: null, columnNumber: null };
  }

  function findReactFiberOnElement(el) {
    let current = el;
    while (current) {
      const keys = Object.keys(current);
      for (const key of keys) {
        if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
          return current[key];
        }
      }
      current = current.parentElement;
    }
    return null;
  }

  function getFiberComponentName(fiber) {
    if (!fiber || !fiber.type) return null;
    const type = fiber.type;
    if (typeof type === 'string') return null;
    if (typeof type === 'function') return type.displayName || type.name || null;
    if (typeof type === 'object') {
      return (
        type.displayName ||
        (type.render && (type.render.displayName || type.render.name)) ||
        (type.type && (type.type.displayName || type.type.name)) ||
        null
      );
    }
    return null;
  }

  function isFrameworkInternalComponent(name) {
    return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.)/.test(
      name
    );
  }

  function extractComponentStack(el, maxFrames = 4) {
    const stack = [];
    const seenSignatures = new Set();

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
        if (fileName && /:\d+(:\d+)?$/.test(fileName)) {
          const parts = fileName.split(':');
          fileName = parts[0];
          lineNumber = parseInt(parts[1], 10) || null;
        }
        const compName =
          dataCompName ||
          (fileName ? fileName.split('/').pop().replace(/\.[a-z]+$/i, '') || 'Component' : 'Component');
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

    const startFiber = findReactFiberOnElement(el);
    if (startFiber) {
      let curr = startFiber;
      while (curr && stack.length < maxFrames) {
        const compName = getFiberComponentName(curr);
        if (compName && !isFrameworkInternalComponent(compName)) {
          let fileName = null;
          let lineNumber = null;
          let columnNumber = null;

          const debugSource = curr._debugSource || (curr._debugOwner && curr._debugOwner._debugSource);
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

    if (stack.length === 0) {
      let vueEl = el;
      while (vueEl && !vueEl.__vueParentComponent) {
        vueEl = vueEl.parentElement;
      }
      let vueComp = vueEl && vueEl.__vueParentComponent;
      while (vueComp && stack.length < maxFrames) {
        const rawFile = (vueComp.type && vueComp.type.__file) || null;
        const fileName = normalizeSourceFilePath(rawFile);
        const compName =
          (vueComp.type && (vueComp.type.name || vueComp.type.__name)) ||
          (fileName ? fileName.split('/').pop().replace(/\.vue$/i, '') : null);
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

    if (stack.length === 0) {
      const tagLower = el.tagName.toLowerCase();
      const fallbackName = el.id ? `#${el.id}` : tagLower === 'button' ? 'Button' : tagLower;
      stack.push({
        componentName: fallbackName,
        fileName: null,
        lineNumber: null,
        columnNumber: null,
        isDesignSystemPrimitive: tagLower === 'button' || tagLower === 'input',
        atomicRole: tagLower === 'button' || tagLower === 'input' ? 'atom' : 'molecule',
      });
    }

    return stack;
  }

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

  function detectComponentBehaviors(el, startFiber) {
    const tagName = el && el.tagName ? el.tagName.toLowerCase() : '';
    const role = el && typeof el.getAttribute === 'function' ? el.getAttribute('role')?.toLowerCase() || null : null;

    const eventHandlers = [];
    const stateAttributes = {};
    const detectedStates = [];
    const typesSet = new Set();
    let hasStateHooks = false;

    // 1. Semântica Nativa e Roles ARIA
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

    // 2. Leitura de Atributos de Estado (Radix, ARIA, Headless)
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

    if (el && typeof el.getAttribute === 'function') {
      for (const attr of stateAttrNames) {
        const val = el.getAttribute(attr);
        if (val !== null && val !== '') {
          stateAttributes[attr] = val;
        }
      }
    }

    if (stateAttributes['data-state']) {
      detectedStates.push(`data-state=${stateAttributes['data-state']}`);
      const ds = String(stateAttributes['data-state']).toLowerCase();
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
      (el && typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))
    ) {
      detectedStates.push('disabled');
    }

    // 3. Inspeção React Fiber
    const fiber = startFiber || (el ? findReactFiberOnElement(el) : null);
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

    // 4. Detecção de Classes Utilitárias Comportamentais
    const rawClassString = el && typeof el.className === 'string' ? el.className : '';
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

    // 5. Cursor e TabIndex
    const computedCursor =
      el && typeof el.style?.cursor === 'string' && el.style.cursor
        ? el.style.cursor
        : typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' && el
          ? window.getComputedStyle(el)?.cursor
          : '';

    if (computedCursor === 'pointer' || behavioralClasses.includes('cursor-pointer')) {
      typesSet.add('clickable');
    }
    if (el && el.tabIndex !== undefined && el.tabIndex >= 0) {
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

    // 6. Avisos de Impacto no CSS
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

  // ============================================================================
  // 2. EVENT SHIELD
  // ============================================================================

  class EventShield {
    constructor(callbacks = {}) {
      this.active = false;
      this.isInlineEditingText = false;
      this.callbacks = callbacks;
      this.boundPointerInterceptor = this.handlePointerOrFormEvent.bind(this);
      this.boundKeydownInterceptor = this.handleKeydown.bind(this);
    }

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
      ['click', 'dblclick', 'submit', 'auxclick'].forEach((evt) =>
        window.addEventListener(evt, this.boundPointerInterceptor, true)
      );
      window.addEventListener('keydown', this.boundKeydownInterceptor, true);
    }

    disable() {
      if (!this.active) return;
      this.active = false;
      ['click', 'dblclick', 'submit', 'auxclick'].forEach((evt) =>
        window.removeEventListener(evt, this.boundPointerInterceptor, true)
      );
      window.removeEventListener('keydown', this.boundKeydownInterceptor, true);
    }

    setInlineEditingText(editing) {
      this.isInlineEditingText = editing;
    }

    handlePointerOrFormEvent(e) {
      if (!this.active || EventShield.isEventInsideAjeitoUI(e)) return;
      if (this.isInlineEditingText && e.target && e.target.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }

    handleKeydown(e) {
      if (!this.active) return;
      if (EventShield.isEventInsideAjeitoUI(e) || this.isInlineEditingText) {
        if (e.key === 'Escape' && this.callbacks.onEscapePressed) {
          this.callbacks.onEscapePressed();
        }
        return;
      }
      // Atalho: Shift+Enter para subir na hierarquia para o container Pai (estilo Figma)
      if (e.key === 'Enter' && e.shiftKey && this.callbacks.onSelectParentShortcut) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onSelectParentShortcut();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (this.callbacks.onUndoShortcut) this.callbacks.onUndoShortcut();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (this.callbacks.onEscapePressed) this.callbacks.onEscapePressed();
        return;
      }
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
  // 3. SELECTION ENGINE
  // ============================================================================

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
    constructor(callbacks) {
      this.enabled = false;
      this.hoveredElement = null;
      this.selectedElement = null;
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

    selectElementProgrammatically(el) {
      this.selectedElement = el;
      const listCtx = el ? SelectionEngine.detectListContext(el) : null;
      this.callbacks.onSelectChange(el, listCtx);
    }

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
        if (rect.width > 2 && rect.height > 2) {
          this.selectElementProgrammatically(parent);
          return parent;
        }
        parent = parent.parentElement;
      }
      return null;
    }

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

    static detectListContext(el) {
      const defaultCtx = {
        isLikelyListItem: false,
        siblingCount: 1,
        itemIndex: 0,
        listScope: 'all-items',
      };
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
      if (rawEl instanceof SVGElement) {
        const closestClickable = rawEl.closest('button, a, [role="button"]');
        if (closestClickable instanceof HTMLElement) return closestClickable;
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

      // Stretched link (card clicável Tailwind <a class="absolute inset-0">)
      if (rawEl.tagName === 'A' && rawEl.parentElement) {
        const parent = rawEl.parentElement;
        if (parent !== document.body && parent !== document.documentElement) {
          const aRect = rawEl.getBoundingClientRect();
          const pRect = parent.getBoundingClientRect();
          const isStretched =
            pRect.width > 24 &&
            pRect.height > 24 &&
            Math.abs(aRect.width - pRect.width) <= 8 &&
            Math.abs(aRect.height - pRect.height) <= 8;
          if (isStretched && this.selectedElement !== parent) {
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
      this.setHoveredElement(this.resolveTargetElementAtPoint(e.clientX, e.clientY));
    }

    handlePointerDown(e) {
      if (!this.enabled || e.button !== 0 || EventShield.isEventInsideAjeitoUI(e)) return;
      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target) {
        e.preventDefault();
        e.stopPropagation();

        // Clique no elemento já selecionado: sobe para o container pai (Card / List / Div)
        if (this.selectedElement && (target === this.selectedElement || this.selectedElement.contains(target))) {
          const parent = this.selectParentElement();
          if (parent) return;
        }

        this.selectElementProgrammatically(target);
      }
    }

    handleMouseDown(e) {
      if (!this.enabled || e.button !== 0 || EventShield.isEventInsideAjeitoUI(e)) return;
      const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        this.selectElementProgrammatically(target);
      }
    }

    handleDoubleClick(e) {
      if (!this.enabled || EventShield.isEventInsideAjeitoUI(e)) return;
      const target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
      if (target && target.children.length <= 2 && (target.textContent || '').trim().length > 0) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onDoubleClickInlineEdit(target);
      }
    }

    handleWheelDrilldown(e) {
      if (!this.enabled || !e.altKey || EventShield.isEventInsideAjeitoUI(e)) return;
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
  // 4. SESSION STORE & CONTRASTE WCAG 2.1
  // ============================================================================

  class SessionStore {
    constructor() {
      this.sessionId = `ajeito-${Date.now().toString(36)}`;
      this.records = new Map();
      this.undoStack = [];
      this.designFidelity = 'snap-to-system';
      this.userNotes = '';
      this.changeListeners = new Set();
      this.counter = 0;
    }

    onChange(listener) {
      this.changeListeners.add(listener);
      return () => this.changeListeners.delete(listener);
    }

    emitChange() {
      for (const listener of this.changeListeners) listener();
    }

    getDesignFidelity() {
      return this.designFidelity;
    }

    setDesignFidelity(mode) {
      this.designFidelity = mode;
      this.emitChange();
    }

    getUserNotes() {
      return this.userNotes;
    }

    setUserNotes(notes) {
      this.userNotes = notes;
    }

    getModificationCount() {
      return this.records.size;
    }

    getRecordForElement(el) {
      return this.records.get(el);
    }

    ensureRecord(el, listContextOverride = null) {
      let existing = this.records.get(el);
      if (existing) return existing;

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
          parentDisplay: (parentComputed && parentComputed.display) || 'block',
          parentFlexDirection: (parentComputed && parentComputed.flexDirection) || undefined,
          parentAlignItems: (parentComputed && parentComputed.alignItems) || undefined,
          parentJustifyContent: (parentComputed && parentComputed.justifyContent) || undefined,
          parentGap: (parentComputed && parentComputed.gap) || undefined,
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
        },
      };

      this.records.set(el, record);
      return record;
    }

    addActionFlag(record, action) {
      if (!record.canvasActions.includes(action)) {
        record.canvasActions.push(action);
      }
    }

    setElementTargetScope(el, scope) {
      const record = this.ensureRecord(el);
      record.targetScope = scope;
      this.emitChange();
    }

    setElementListScope(el, listScope) {
      const record = this.ensureRecord(el);
      record.listContext.listScope = listScope;
      this.emitChange();
    }

    setElementStateTarget(el, target) {
      const record = this.ensureRecord(el);
      record.behaviorContext.activeStateTarget = target;
      this.applyStatePreview(el, target);
      this.emitChange();
    }

    applyStatePreview(el, target) {
      const record = this.records.get(el);
      if (!record) return;

      if (typeof el.setAttribute === 'function' && !el.getAttribute('data-ajeito-id')) {
        el.setAttribute('data-ajeito-id', record.id);
      }

      const propsToApply = new Set();
      if (record.cascadeDiffs) {
        for (const st of ['default', 'hover', 'focus', 'active', 'open']) {
          const branch = record.cascadeDiffs[st];
          if (branch) {
            for (const k of Object.keys(branch)) {
              propsToApply.add(k);
            }
          }
        }
      }

      for (const prop of propsToApply) {
        const baseDiff = record.cascadeDiffs && record.cascadeDiffs.default && record.cascadeDiffs.default[prop];
        if (baseDiff) {
          el.style[prop] = baseDiff.after;
        } else {
          el.style[prop] = '';
        }
      }

      if (target !== 'default' && record.cascadeDiffs && record.cascadeDiffs[target]) {
        for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
          el.style[prop] = diff.after;
        }
      }

      this.syncDynamicPreviewStylesheet(el, record);
    }

    syncDynamicPreviewStylesheet(el, record) {
      if (typeof document === 'undefined') return;
      let sheet = document.getElementById('ajeito-preview-sheet');
      if (!sheet) {
        sheet = document.createElement('style');
        sheet.id = 'ajeito-preview-sheet';
        (document.head || document.documentElement).appendChild(sheet);
      }

      const id = (el.getAttribute && el.getAttribute('data-ajeito-id')) || record.id;
      const cssRules = [];

      if (record.cascadeDiffs && record.cascadeDiffs.hover && Object.keys(record.cascadeDiffs.hover).length > 0) {
        const hoverProps = Object.entries(record.cascadeDiffs.hover)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:hover { ${hoverProps} }`);
      }

      if (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0) {
        const focusProps = Object.entries(record.cascadeDiffs.focus)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusProps} }`);
      }

      if (record.cascadeDiffs && record.cascadeDiffs.active && Object.keys(record.cascadeDiffs.active).length > 0) {
        const activeProps = Object.entries(record.cascadeDiffs.active)
          .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
          .join(' ');
        cssRules.push(`[data-ajeito-id="${id}"]:active { ${activeProps} }`);
      }

      this._previewCssMap = this._previewCssMap || new Map();
      this._previewCssMap.set(id, cssRules.join('\n'));

      let fullCss = '';
      for (const r of this._previewCssMap.values()) {
        fullCss += r + '\n';
      }
      sheet.textContent = fullCss;
    }

    removeStateStyleOverride(el, cssProperty, target) {
      const record = this.records.get(el);
      if (!record || !record.cascadeDiffs || !record.cascadeDiffs[target]) return;

      delete record.cascadeDiffs[target][cssProperty];
      delete record.styleDiff[`${target}:${cssProperty}`];

      // Se o elemento for display: inline e estiver recebendo padding/margin/width/height,
      // converte para inline-block para que a edição manual tenha impacto visual real imediato
      if (
        ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height'].includes(cssProperty) &&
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

      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
      this.emitChange();
    }

    getEffectiveStyle(el, cssProperty, target) {
      const record = this.records.get(el);
      const activeTarget = target || (record && record.behaviorContext && record.behaviorContext.activeStateTarget) || 'default';

      if (activeTarget !== 'default' && record && record.cascadeDiffs && record.cascadeDiffs[activeTarget] && record.cascadeDiffs[activeTarget][cssProperty]) {
        const diff = record.cascadeDiffs[activeTarget][cssProperty];
        return { value: diff.after, isInherited: false, tailwindIntent: diff.tailwindIntent };
      }

      if (record && record.cascadeDiffs && record.cascadeDiffs.default && record.cascadeDiffs.default[cssProperty]) {
        const diff = record.cascadeDiffs.default[cssProperty];
        return {
          value: diff.after,
          isInherited: activeTarget !== 'default',
          tailwindIntent: diff.tailwindIntent,
        };
      }

      const computed = window.getComputedStyle(el);
      const val = computed[cssProperty] || el.style[cssProperty] || '';
      return {
        value: val,
        isInherited: activeTarget !== 'default',
      };
    }

    static inferTailwindIntent(cssProperty, value, stateTarget = 'default') {
      let baseIntent;
      const numMatch = String(value).trim().match(/^(\d+(?:\.\d+)?)px$/);
      if (numMatch) {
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
          width: 'w',
          height: 'h',
        };

        if (cssProperty === 'borderRadius') {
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
        baseIntent = weightMap[String(value).toLowerCase()] || `font-[${value}]`;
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
        baseIntent = borderMap[String(value).toLowerCase()] || `border-[${value}]`;
      } else if (cssProperty === 'borderStyle') {
        const styleMap = {
          solid: 'border-solid',
          dashed: 'border-dashed',
          dotted: 'border-dotted',
          double: 'border-double',
          none: 'border-none',
        };
        baseIntent = styleMap[String(value).toLowerCase()] || `border-${value}`;
      } else if (cssProperty === 'borderColor' && String(value).startsWith('#')) {
        if (String(value).toLowerCase() === '#ffffff') baseIntent = 'border-white';
        else if (String(value).toLowerCase() === '#000000') baseIntent = 'border-black';
        else baseIntent = `border-[${value}]`;
      } else if (cssProperty === 'backgroundColor' && String(value).startsWith('#')) {
        if (String(value).toLowerCase() === '#ffffff') baseIntent = 'bg-white';
        else if (String(value).toLowerCase() === '#000000') baseIntent = 'bg-black';
        else baseIntent = `bg-[${value}]`;
      } else if (cssProperty === 'color' && String(value).startsWith('#')) {
        if (String(value).toLowerCase() === '#ffffff') baseIntent = 'text-white';
        else if (String(value).toLowerCase() === '#000000') baseIntent = 'text-black';
        else baseIntent = `text-[${value}]`;
      }

      if (!baseIntent) return undefined;

      if (stateTarget === 'hover') return `hover:${baseIntent}`;
      if (stateTarget === 'focus') return `focus:${baseIntent}`;
      if (stateTarget === 'active') return `active:${baseIntent}`;
      if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;

      return baseIntent;
    }

    static isNonGridPixelValue(val) {
      const match = String(val).trim().match(/^(-?\d+(?:\.\d+)?)px$/);
      if (!match) return false;
      const num = parseFloat(match[1]);
      if (num === 0 || num === 1 || num === 2) return false;
      return num % 4 !== 0;
    }

    recordStyleChange(el, cssProperty, newValue, options = {}) {
      const computedBefore = window
        .getComputedStyle(el)
        .getPropertyValue(cssProperty.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
      const previousInline = el.style[cssProperty] || '';

      const record = this.ensureRecord(el);
      const stateTarget = options.stateTarget || (record.behaviorContext && record.behaviorContext.activeStateTarget) || 'default';

      record.cascadeDiffs = record.cascadeDiffs || {};
      record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

      const existingDiff = record.cascadeDiffs[stateTarget][cssProperty] || record.styleDiff[cssProperty];
      const originalBefore = existingDiff ? existingDiff.before : computedBefore || previousInline;

      const isExact =
        options.exactValueRequested !== undefined
          ? options.exactValueRequested
          : this.designFidelity === 'exact-pixel' || SessionStore.isNonGridPixelValue(newValue);

      const twIntent =
        options.tailwindIntent || SessionStore.inferTailwindIntent(cssProperty, newValue, stateTarget);

      const diffEntry = {
        before: originalBefore,
        after: newValue,
        tailwindIntent: twIntent,
        exactValueRequested: isExact,
        stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
        inheritedFromBase: false,
      };

      record.cascadeDiffs[stateTarget][cssProperty] = diffEntry;

      if (stateTarget === 'default') {
        record.styleDiff[cssProperty] = diffEntry;
      } else {
        record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
        if (!record.styleDiff[cssProperty]) {
          record.styleDiff[cssProperty] = diffEntry;
        }
      }

      // Se o elemento for display: inline e estiver recebendo padding/margin/width/height,
      // converte para inline-block para que a edição manual tenha impacto visual real imediato
      if (
        ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height'].includes(cssProperty) &&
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

      this.applyStatePreview(el, record.behaviorContext.activeStateTarget);

      this.addActionFlag(record, options.actionType || 'style-changed');

      if (cssProperty === 'width' || cssProperty === 'height') {
        record.geometryDiff = record.geometryDiff || {};
        if (cssProperty === 'width') {
          const parentW = (el.parentElement && el.parentElement.getBoundingClientRect().width) || 0;
          const elW = el.getBoundingClientRect().width;
          record.geometryDiff.width = {
            before: originalBefore,
            after: newValue,
            matchesParentWidth: parentW > 0 && Math.abs(parentW - elW) <= 4,
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          };
        } else {
          record.geometryDiff.height = {
            before: originalBefore,
            after: newValue,
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          };
        }
        this.addActionFlag(record, 'resized');
      }

      record.accessibilityCheck = SessionStore.computeElementContrast(el);

      this.undoStack.push({
        element: el,
        type: 'style',
        cssProperty,
        previousInlineValue: previousInline,
      });

      this.emitChange();
    }

    recordTextChange(el, originalText, newText) {
      if (originalText === newText) return;
      const record = this.ensureRecord(el);
      record.textDiff = {
        changed: true,
        original: record.textDiff ? record.textDiff.original : originalText,
        current: newText,
      };
      if (record.listContext.isLikelyListItem) {
        record.listContext.listScope = 'single-item';
      }
      this.addActionFlag(record, 'text-edited');
      this.undoStack.push({
        element: el,
        type: 'text',
        previousText: originalText,
      });
      this.emitChange();
    }

    recordNudgeOffset(el, deltaX, deltaY, exactValueRequested) {
      const record = this.ensureRecord(el);
      record.geometryDiff = record.geometryDiff || {};
      const toTw = (prefix, px) => {
        if (px === 0) return '';
        const unit = px / 4;
        return Number.isInteger(unit) && unit > 0 ? `${prefix}-${unit}` : `${prefix}-[${px}px]`;
      };
      const suggested = [toTw('mt', Math.round(deltaY)), toTw('ml', Math.round(deltaX))]
        .filter(Boolean)
        .join(' ');
      record.geometryDiff.nudgeOffset = {
        deltaX: Math.round(deltaX),
        deltaY: Math.round(deltaY),
        suggestedCss: suggested || 'mt-0',
        exactValueRequested,
      };
      this.addActionFlag(record, 'drag-nudged');
      this.emitChange();
    }

    recordReorderInParent(el, parent, previousIndex, newIndex) {
      if (previousIndex === newIndex) return;
      const previousSibling = el.nextSibling;
      const siblings = Array.from(parent.children).filter(
        (c) => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );
      const targetSibling = siblings[newIndex];
      if (!targetSibling) return;

      if (newIndex > previousIndex) {
        parent.insertBefore(el, targetSibling.nextSibling);
      } else {
        parent.insertBefore(el, targetSibling);
      }

      const record = this.ensureRecord(el);
      record.layoutAction = {
        type: 'reorder-in-parent',
        previousIndex,
        newIndex,
        parentSelector: buildDeterministicSelector(parent),
      };
      this.addActionFlag(record, 'reordered');

      this.undoStack.push({
        element: el,
        type: 'reorder',
        parent,
        previousSibling,
      });
      this.emitChange();
    }

    undoLastAction() {
      const last = this.undoStack.pop();
      if (!last) return null;
      if (last.type === 'style' && last.cssProperty) {
        last.element.style[last.cssProperty] = last.previousInlineValue || '';
        const rec = this.records.get(last.element);
        if (rec) {
          delete rec.styleDiff[last.cssProperty];
          rec.accessibilityCheck = SessionStore.computeElementContrast(last.element);
        }
      } else if (last.type === 'text' && typeof last.previousText === 'string') {
        last.element.textContent = last.previousText;
        const rec = this.records.get(last.element);
        if (rec) delete rec.textDiff;
      } else if (last.type === 'reorder' && last.parent) {
        last.parent.insertBefore(last.element, last.previousSibling || null);
      }
      this.emitChange();
      return last.element;
    }

    static computeElementContrast(el, customFgHex, customBgHex) {
      const computed = window.getComputedStyle(el);
      const fgRgb =
        (customFgHex ? SessionStore.parseCssColorToRgb(customFgHex) : null) ||
        SessionStore.parseCssColorToRgb(computed.color) || [15, 23, 42];
      const bgRgb =
        (customBgHex ? SessionStore.parseCssColorToRgb(customBgHex) : null) ||
        SessionStore.resolveEffectiveBackgroundRgb(el);

      const fgHex = SessionStore.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);
      const bgHex = SessionStore.rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);

      const lum1 = SessionStore.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
      const lum2 = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);
      const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;

      const fontSizePx = parseFloat(computed.fontSize || '16');
      const fontWeight = parseInt(computed.fontWeight || '400', 10);
      const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);

      let wcagLevel = 'FAIL';
      if (ratio >= 7.0) wcagLevel = 'AAA';
      else if (ratio >= 4.5) wcagLevel = 'AA';
      else if (ratio >= 3.0 && isLargeText) wcagLevel = 'AA-Large';

      return {
        foregroundHex: fgHex,
        backgroundHex: bgHex,
        contrastRatio: ratio,
        wcagLevel,
        isLargeText,
      };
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
      const rgbaMatch = trimmed.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+))?\s*\)/);
      if (rgbaMatch) {
        const alpha = rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1;
        if (ignoreTransparent && alpha < 0.1) return null;
        return [parseInt(rgbaMatch[1], 10), parseInt(rgbaMatch[2], 10), parseInt(rgbaMatch[3], 10)];
      }
      const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3) {
          return [
            parseInt(hex[0] + hex[0], 16),
            parseInt(hex[1] + hex[1], 16),
            parseInt(hex[2] + hex[2], 16),
          ];
        }
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        ];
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

    buildPayload() {
      const activeModifications = Array.from(this.records.values()).filter(
        (rec) =>
          Object.keys(rec.styleDiff).length > 0 ||
          Boolean(rec.textDiff && rec.textDiff.changed) ||
          Boolean(rec.geometryDiff) ||
          Boolean(rec.layoutAction)
      );
      return {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        designFidelity: this.designFidelity,
        userNotes: this.userNotes.trim() || undefined,
        modifications: activeModifications,
      };
    }
  }

  // ============================================================================
  
  // ============================================================================
  // 4.5 ÍCONES SVG VETORIAIS INLINE (FIGMA UI3 / LINEAR DARK)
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
};


  // ============================================================================
  // 5. SHADOW DOM HOST
  // ============================================================================

  class ShadowHost {
    constructor() {
      const existing = document.getElementById('ajeito-root');
      if (existing) existing.remove();

      this.hostElement = document.createElement('div');
      this.hostElement.id = 'ajeito-root';
      this.hostElement.setAttribute('data-ajeito-ignore', 'true');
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

    showToast(message, variant = 'info', durationMs = 3200) {
      const toast = document.createElement('div');
      toast.className = `ajeito-toast ajeito-toast--${variant}`;
      toast.textContent = message;
      this.toastContainer.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('ajeito-toast--visible'));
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

      /* Trilha Hierárquica de Breadcrumbs (Navegação Ancestral) */
      .ajeito-breadcrumbs-trail {
        display: flex;
        align-items: center;
        gap: 3px;
        flex-wrap: wrap;
        width: 100%;
        padding: 3px 0;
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
      .ajeito-behavior-chip--collapsible { border-color: rgba(245, 158, 11, 0.4); color: #fcd34d; }
      .ajeito-behavior-chip--stateful { border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd; }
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
        transition: border-color 0.12s ease;
      }
      .ajeito-scrubber-field:focus-within {
        border-color: var(--ajeito-border-focus, #38bdf8);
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
      .ajeito-scrubber-label:hover {
        color: #38bdf8;
        background: rgba(56, 189, 248, 0.15);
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

      /* Smart Drag & Drop Line e Réguas Vermelhas estilo Figma */
      .ajeito-drop-line {
        position: fixed;
        background: #38bdf8;
        box-shadow: 0 0 10px #38bdf8;
        border-radius: 999px;
        pointer-events: none;
        display: none;
        z-index: 25;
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
    `;
    }
  }

  // ============================================================================
  // 6. SELECTION OVERLAY & 8 HANDLES
  // ============================================================================

  class SelectionOverlay {
    constructor(overlayLayer, store, onAfterResize, onSelectAncestor) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onAfterResize = onAfterResize;
      this.onSelectAncestor = onSelectAncestor;

      this.hoverBox = document.createElement('div');
      this.hoverBox.className = 'ajeito-hover-box';
      this.hoverBadge = document.createElement('div');
      this.hoverBadge.className = 'ajeito-hover-badge';
      this.hoverBox.appendChild(this.hoverBadge);
      this.overlayLayer.appendChild(this.hoverBox);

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

      this.currentHovered = null;
      this.currentSelected = null;
      this.rafId = null;

      this.isResizing = false;
      this.resizeDir = null;
      this.startX = 0;
      this.startY = 0;
      this.startWidth = 0;
      this.startHeight = 0;

      const syncBound = () => this.scheduleSync();
      window.addEventListener('scroll', syncBound, true);
      window.addEventListener('resize', syncBound, true);
    }

    setHoveredElement(el) {
      if (this.isResizing) return;
      this.currentHovered = el && el !== this.currentSelected ? el : null;
      this.scheduleSync();
    }

    setSelectedElement(el) {
      this.currentSelected = el;
      if (this.currentHovered === el) this.currentHovered = null;
      this.scheduleSync();
    }

    scheduleSync() {
      if (this.rafId !== null) return;
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        this.renderBoxes();
      });
    }

    renderBoxes() {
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
          ? `${topFrame.componentName} <${this.currentHovered.tagName.toLowerCase()}>${hoverBehaviorIcon}`
          : `<${this.currentHovered.tagName.toLowerCase()}>${hoverBehaviorIcon}`;
        this.hoverBadge.innerHTML = label;
      } else {
        this.hoverBox.style.display = 'none';
      }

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

        const parentEl = this.currentSelected.parentElement;
        const parentBtnHtml =
          parentEl && parentEl !== document.body && parentEl !== document.documentElement
            ? `<button class="ajeito-crumb-pill" id="ajeito-badge-parent" title="Subir para container Pai (${parentEl.tagName.toLowerCase()})">${AjeitoIcons.cornerLeftUp(11)} ${parentEl.tagName.toLowerCase()}</button>`
            : '';

        this.selectBadge.innerHTML = `
          <span class="ajeito-role-pill ajeito-role-pill--${primary.atomicRole}">${roleText}</span>
          <span style="font-weight:700;">${primary.componentName}</span>
          ${behaviorPill}
          <span style="opacity:0.75;font-weight:500;display:inline-flex;align-items:center;gap:3px;">${scopeIcon}</span>
          ${parentBtnHtml}
        `;

        if (parentBtnHtml) {
          this.selectBadge.querySelector('#ajeito-badge-parent')?.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (parentEl && this.onSelectAncestor) {
              this.onSelectAncestor(parentEl);
            }
          });
        }

        this.selectBadge.style.top = rect.top < 32 ? '4px' : '-26px';
        this.dimPill.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)} px`;
      } else {
        this.selectBox.style.display = 'none';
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

      const rect = this.currentSelected.getBoundingClientRect();
      this.startWidth = rect.width;
      this.startHeight = rect.height;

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

      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      const isExactMode = e.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
      const snapValue = (raw) => {
        const clamped = Math.max(8, Math.round(raw));
        if (isExactMode) return clamped;
        return Math.max(8, Math.round(clamped / 4) * 4);
      };

      const affectsWidth = ['e', 'ne', 'se', 'w', 'nw', 'sw'].includes(this.resizeDir);
      const affectsHeight = ['s', 'se', 'sw', 'n', 'ne', 'nw'].includes(this.resizeDir);

      if (affectsWidth) {
        const signX = this.resizeDir.includes('w') ? -1 : 1;
        const newW = snapValue(this.startWidth + dx * signX);
        this.store.recordStyleChange(this.currentSelected, 'width', `${newW}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
        });
      }

      if (affectsHeight) {
        const signY = this.resizeDir.includes('n') ? -1 : 1;
        const newH = snapValue(this.startHeight + dy * signY);
        this.store.recordStyleChange(this.currentSelected, 'height', `${newH}px`, {
          actionType: 'resized',
          exactValueRequested: isExactMode,
        });
      }

      this.scheduleSync();
    }
  }

  // ============================================================================
  // 7. FLOATING HUD (INSPECTOR VISUAL ESTILO FIGMA UI3 / LINEAR DARK)
  // ============================================================================

  class FloatingHUD {
    constructor(uiLayer, store, shield, onUpdateOverlay, onSelectElement) {
      this.uiLayer = uiLayer;
      this.store = store;
      this.shield = shield;
      this.onUpdateOverlay = onUpdateOverlay;
      this.onSelectElement = onSelectElement;
      this.activeElement = null;
      this.userDraggedPosition = null;
      this.currentTab = 'design';

      this.hudEl = document.createElement('div');
      this.hudEl.className = 'ajeito-hud';
      this.hudEl.style.display = 'none';
      this.hudEl.style.flexDirection = 'column';
      this.uiLayer.appendChild(this.hudEl);
    }

    showForElement(el, listContext = null) {
      this.activeElement = el;
      if (!el) {
        this.hudEl.style.display = 'none';
        return;
      }
      this.store.ensureRecord(el, listContext);
      this.hudEl.style.display = 'flex';
      this.hudEl.style.flexDirection = 'column';
      this.renderContent();
      this.positionNearElement(el);
    }

    refresh() {
      if (this.activeElement) this.renderContent();
    }

    enableInlineTextEdit(el) {
      const originalText = el.textContent || '';
      this.shield.setInlineEditingText(true);
      el.contentEditable = 'true';
      el.focus();

      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
      }

      const finishEdit = () => {
        el.contentEditable = 'false';
        this.shield.setInlineEditingText(false);
        const updatedText = el.textContent || '';
        this.store.recordTextChange(el, originalText, updatedText);
        this.onUpdateOverlay();
        el.removeEventListener('blur', finishEdit);
        el.removeEventListener('keydown', onKey);
      };

      const onKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          el.blur();
        } else if (e.key === 'Escape') {
          el.textContent = originalText;
          el.blur();
        }
      };

      el.addEventListener('blur', finishEdit);
      el.addEventListener('keydown', onKey);
    }

    positionNearElement(el) {
      if (this.userDraggedPosition) {
        this.hudEl.style.left = `${this.userDraggedPosition.x}px`;
        this.hudEl.style.top = `${this.userDraggedPosition.y}px`;
        return;
      }

      const rect = el.getBoundingClientRect();
      const hudWidth = 320;
      const hudHeight = 380;
      const margin = 14;

      let left = rect.right + margin;
      if (left + hudWidth > window.innerWidth - 12) {
        left = rect.left - hudWidth - margin;
      }
      if (left < 12) {
        left = Math.min(window.innerWidth - hudWidth - 12, Math.max(12, rect.left));
      }

      let top = Math.max(64, Math.min(rect.top, window.innerHeight - hudHeight - 16));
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

      this.hudEl.dataset.scope = record.targetScope;

      const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
      const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
      const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
      const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
      const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
      const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
      const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
      const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
      const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);

      const bgHex = SessionStore.rgbToHex(
        ...(SessionStore.parseCssColorToRgb(bgStyle.value, true) || [255, 255, 255])
      );
      const fgHex = SessionStore.rgbToHex(
        ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
      );
      const borderHex = SessionStore.rgbToHex(
        ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
      );

      const contrast = SessionStore.computeElementContrast(el, fgHex, bgHex);
      const wcagPass = contrast.wcagLevel !== 'FAIL';
      const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
      const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);

      const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
      const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
      const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
      const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
      const currentFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
      const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));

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
          return `<button class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar <${tag}>">${name}</button>`;
        })
        .join('<span style="color:#64748b;font-size:10px;">›</span>');

      const hasFocusState =
        record.behaviorContext.detectedStates.includes('focus') ||
        record.behaviorContext.detectedStates.includes('focus-visible') ||
        (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

      const compiledTailwindClasses = [];
      if (record.cascadeDiffs) {
        for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
          if (!branch) continue;
          for (const diff of Object.values(branch)) {
            if (diff?.tailwindIntent) {
              compiledTailwindClasses.push(diff.tailwindIntent);
            }
          }
        }
      }

      this.hudEl.innerHTML = `
        <div class="ajeito-hud-header" id="ajeito-hud-drag">
          <div class="ajeito-hud-title">
            <span class="ajeito-role-pill ajeito-role-pill--${primaryFrame.atomicRole}">${primaryFrame.atomicRole}</span>
            <span style="font-weight:700;">${primaryFrame.componentName}</span>
            <span style="color:#64748b;font-weight:400;font-size:11px;">${primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() : `<${record.tagName}>`}</span>
          </div>
          <button class="ajeito-chip-btn" id="ajeito-hud-close" title="Fechar (Esc)">${AjeitoIcons.x(13)}</button>
        </div>

        <div class="ajeito-hud-tabs">
          <button class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="design">
            ${AjeitoIcons.sliders(12)} Design
          </button>
          <button class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="dev">
            ${AjeitoIcons.code(12)} Dev Mode
          </button>
        </div>

        <div class="ajeito-breadcrumbs-trail">
          <span style="font-size:10px;color:#64748b;margin-right:2px;">DOM:</span>
          ${breadcrumbsHtml}
        </div>

        ${
          this.currentTab === 'dev'
            ? `
        <div class="ajeito-devmode-container">
          <div class="ajeito-section-label">
            <span>Classes Tailwind Geradas</span>
            <button class="ajeito-chip-btn" id="ajeito-copy-tw" title="Copiar classes">${AjeitoIcons.copy(11)} Copiar</button>
          </div>
          <div class="ajeito-code-snippet" id="ajeito-tw-classes-preview">
            ${compiledTailwindClasses.length > 0 ? compiledTailwindClasses.join(' ') : '/* Nenhuma classe utilitária alterada ainda */'}
          </div>

          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Arquivo de Origem</span>
          </div>
          <div class="ajeito-code-snippet" style="color:#a78bfa;">
            ${primaryFrame.fileName || 'Layout / HTML Estático'}
          </div>

          <div class="ajeito-section-label" style="margin-top:6px;">
            <span>Seletor Determinístico</span>
          </div>
          <div class="ajeito-code-snippet" style="color:#94a3b8;font-size:9px;">
            ${record.selectorPath}
          </div>
        </div>
        `
            : `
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
            record.behaviorContext.types.length > 0 || record.behaviorContext.eventHandlers.length > 0
              ? `
          <div class="ajeito-behavior-chips">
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
            <button class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado ativo/aberto (data-[state=open] / active:*)">
              Aberto
            </button>
          </div>

          ${
            !hasFocusState
              ? `
          <button class="ajeito-btn-add-focus" id="ajeito-action-add-focus" title="Adiciona estado de foco acessível (:focus / :focus-visible) com anel/borda">
            ${AjeitoIcons.plus(12)} Adicionar Estado de Foco (Borda / Ring)
          </button>
          `
              : ''
          }

          <div class="ajeito-cascade-context-bar">
            <span title="Breakpoint de tela ativo na cascata">${bpName} (${winW}px)</span>
            <span class="ajeito-wcag-badge ${wcagClass}" title="Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex}) no estado ${activeTarget}">
              ${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}
            </span>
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

          <div class="ajeito-cascade-subhead">
            <span>${AjeitoIcons.palette(12)} Cores (${activeTarget === 'default' ? 'Base' : `:${activeTarget}`})</span>
            <div>${colorsStatusHtml}</div>
          </div>
          <div class="ajeito-row">
            <div class="ajeito-color-chip" id="ajeito-chip-bg" title="Cor de Fundo (backgroundColor)">
              <div class="ajeito-swatch-preview" style="background:${bgHex};"></div>
              <span class="ajeito-swatch-hex">${bgHex.toUpperCase()}</span>
              <span class="ajeito-swatch-label">Fundo</span>
              <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgHex}" />
            </div>
            <div class="ajeito-color-chip" id="ajeito-chip-fg" title="Cor do Texto (color)">
              <div class="ajeito-swatch-preview" style="background:${fgHex};"></div>
              <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
              <span class="ajeito-swatch-label">Texto</span>
              <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" />
            </div>
            ${
              'EyeDropper' in window
                ? `<button class="ajeito-chip-btn" id="ajeito-eyedropper" title="Capturar cor da tela (EyeDropper)">${AjeitoIcons.pipette(13)}</button>`
                : ''
            }
          </div>

          <div class="ajeito-cascade-subhead">
            <span>Tipografia</span>
            <div>${typoStatusHtml}</div>
          </div>
          <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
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
                <span class="ajeito-scrubber-label" title="Arraste para ajustar tamanho">S</span>
                <input type="number" class="ajeito-num-input" id="ajeito-input-font-size" value="${currentFontSize}" title="Tamanho da fonte em px" />
                <span class="ajeito-scrubber-unit">px</span>
              </div>
            </div>
          </div>

          <div class="ajeito-cascade-subhead">
            <span>Bordas & Raio</span>
            <div>${borderStatusHtml}</div>
          </div>
          <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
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
              <div class="ajeito-color-chip" id="ajeito-chip-border" style="flex:0 0 auto;padding:2px 6px;" title="Cor da Borda">
                <div class="ajeito-swatch-preview" style="background:${borderHex};width:14px;height:14px;"></div>
                <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" />
              </div>
            </div>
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
                <span class="ajeito-scrubber-label" title="Arraste para ajustar radius">R</span>
                <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Raio em px" />
                <span class="ajeito-scrubber-unit">px</span>
              </div>
            </div>
          </div>

          <div class="ajeito-cascade-subhead">
            <span>Espaçamento & Layout</span>
            <div>${spacingStatusHtml}</div>
          </div>
          <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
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
                <span class="ajeito-scrubber-label" title="Arraste para ajustar padding">P</span>
                <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Padding em px" />
                <span class="ajeito-scrubber-unit">px</span>
              </div>
            </div>
            <div class="ajeito-row" style="justify-content:space-between;">
              <div class="ajeito-preset-chips">
                <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">${AjeitoIcons.arrowRight(11)} Row</button>
                <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">${AjeitoIcons.arrowDown(11)} Col</button>
                <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">${AjeitoIcons.alignCenter(11)} Center</button>
              </div>
              <div class="ajeito-scrubber-field" id="ajeito-scrubber-gap">
                <span class="ajeito-scrubber-label" title="Arraste para ajustar gap">G</span>
                <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
                <span class="ajeito-scrubber-unit">px</span>
              </div>
            </div>
          </div>
        </div>
        `
        }
      `;

      this.bindHUDListeners(el);
    }

    bindHUDListeners(el) {
      const record = this.store.ensureRecord(el);

      this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
        this.showForElement(null);
      });

      this.hudEl.querySelectorAll('[data-hud-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.currentTab = btn.dataset.hudTab || 'design';
          this.renderContent();
        });
      });

      this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', async () => {
        const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
        try {
          if (navigator.clipboard) await navigator.clipboard.writeText(snippet);
        } catch {}
      });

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

      this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
        this.store.setElementStateTarget(el, 'focus');
        this.store.recordStyleChange(el, 'borderWidth', '2px', { stateTarget: 'focus' });
        this.store.recordStyleChange(el, 'borderColor', '#38bdf8', { stateTarget: 'focus' });
        this.store.recordStyleChange(el, 'borderStyle', 'solid', { stateTarget: 'focus' });
        this.renderContent();
        this.onUpdateOverlay();
      });

      const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag');
      if (dragHeader) {
        dragHeader.addEventListener('mousedown', (e) => {
          if (e.target.closest('#ajeito-hud-close')) return;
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
      }

      this.hudEl.querySelectorAll('[data-scope]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.setElementTargetScope(el, btn.dataset.scope);
          this.renderContent();
          this.onUpdateOverlay();
        });
      });

      this.hudEl.querySelectorAll('[data-list-scope]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.setElementListScope(el, btn.dataset.listScope);
          this.renderContent();
        });
      });

      this.hudEl.querySelectorAll('[data-state-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.setElementStateTarget(el, btn.dataset.stateTarget);
          this.renderContent();
          this.onUpdateOverlay();
        });
      });

      const updateWCAGBadge = () => {
        const bgVal = bgInput ? bgInput.value : undefined;
        const fgVal = fgInput ? fgInput.value : undefined;
        const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
        const badge = this.hudEl.querySelector('.ajeito-wcag-badge');
        if (badge) {
          const wcagPass = contrast.wcagLevel !== 'FAIL';
          const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
          const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
          badge.className = `ajeito-wcag-badge ${wcagClass}`;
          badge.title = `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
          badge.innerHTML = `${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}`;
        }
      };

      const bgInput = this.hudEl.querySelector('#ajeito-color-bg');
      const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
      if (bgChip) {
        bgChip.addEventListener('click', (e) => {
          if (e.target !== bgInput && bgInput) bgInput.click();
        });
      }

      const handleBgColorChange = () => {
        if (!bgInput) return;
        this.store.recordStyleChange(el, 'backgroundColor', bgInput.value);
        const preview = bgChip ? bgChip.querySelector('.ajeito-swatch-preview') : null;
        const hexSpan = bgChip ? bgChip.querySelector('.ajeito-swatch-hex') : null;
        if (preview) preview.style.background = bgInput.value;
        if (hexSpan) hexSpan.textContent = bgInput.value.toUpperCase();
        updateWCAGBadge();
        this.onUpdateOverlay();
      };
      if (bgInput) {
        bgInput.addEventListener('input', handleBgColorChange);
        bgInput.addEventListener('change', handleBgColorChange);
      }

      const fgInput = this.hudEl.querySelector('#ajeito-color-fg');
      const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
      if (fgChip) {
        fgChip.addEventListener('click', (e) => {
          if (e.target !== fgInput && fgInput) fgInput.click();
        });
      }

      const handleFgColorChange = () => {
        if (!fgInput) return;
        this.store.recordStyleChange(el, 'color', fgInput.value);
        const preview = fgChip ? fgChip.querySelector('.ajeito-swatch-preview') : null;
        const hexSpan = fgChip ? fgChip.querySelector('.ajeito-swatch-hex') : null;
        if (preview) preview.style.background = fgInput.value;
        if (hexSpan) hexSpan.textContent = fgInput.value.toUpperCase();
        updateWCAGBadge();
        this.onUpdateOverlay();
      };
      if (fgInput) {
        fgInput.addEventListener('input', handleFgColorChange);
        fgInput.addEventListener('change', handleFgColorChange);
      }

      const borderInput = this.hudEl.querySelector('#ajeito-color-border');
      const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
      if (borderChip) {
        borderChip.addEventListener('click', (e) => {
          if (e.target !== borderInput && borderInput) borderInput.click();
        });
      }

      const handleBorderColorChange = () => {
        if (!borderInput) return;
        this.store.recordStyleChange(el, 'borderColor', borderInput.value);
        this.store.recordStyleChange(el, 'borderStyle', 'solid');
        const preview = borderChip ? borderChip.querySelector('.ajeito-swatch-preview') : null;
        if (preview) preview.style.background = borderInput.value;
        this.onUpdateOverlay();
      };
      if (borderInput) {
        borderInput.addEventListener('input', handleBorderColorChange);
        borderInput.addEventListener('change', handleBorderColorChange);
      }

      const eyeBtn = this.hudEl.querySelector('#ajeito-eyedropper');
      if (eyeBtn) {
        eyeBtn.addEventListener('click', async () => {
          try {
            const dropper = new window.EyeDropper();
            const result = await dropper.open();
            if (result && result.sRGBHex) {
              this.store.recordStyleChange(el, 'backgroundColor', result.sRGBHex, { exactValueRequested: true });
              if (bgInput) bgInput.value = result.sRGBHex;
              const preview = bgChip ? bgChip.querySelector('.ajeito-swatch-preview') : null;
              const hexSpan = bgChip ? bgChip.querySelector('.ajeito-swatch-hex') : null;
              if (preview) preview.style.background = result.sRGBHex;
              if (hexSpan) hexSpan.textContent = result.sRGBHex.toUpperCase();
              updateWCAGBadge();
              this.onUpdateOverlay();
            }
          } catch {}
        });
      }

      this.hudEl.querySelectorAll('[data-revert]').forEach((btn) => {
        btn.addEventListener('click', () => {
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
          }

          this.renderContent();
          this.onUpdateOverlay();
        });
      });

      this.hudEl.querySelectorAll('[data-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prop = btn.dataset.prop;
          const val = btn.dataset.val;
          this.store.recordStyleChange(el, prop, val, { exactValueRequested: false });
          if (prop === 'borderWidth' && val !== '0px') {
            this.store.recordStyleChange(el, 'borderStyle', 'solid');
          }
          this.renderContent();
          this.onUpdateOverlay();
        });
      });

      const bindScrubberField = (containerSelector, inputSelector, cssProp, gridStep) => {
        const container = this.hudEl.querySelector(containerSelector);
        const input = this.hudEl.querySelector(inputSelector);
        const label = container ? container.querySelector('.ajeito-scrubber-label') : null;
        if (!input) return;

        const handleInputOrChange = () => {
          const num = parseFloat(input.value);
          if (!Number.isNaN(num)) {
            this.store.recordStyleChange(el, cssProp, `${num}px`, { exactValueRequested: true });
            this.onUpdateOverlay();
          }
        };
        input.addEventListener('input', handleInputOrChange);
        input.addEventListener('change', handleInputOrChange);

        if (label) {
          label.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const startX = e.clientX;
            const initialVal = parseFloat(input.value) || 0;
            let lastApplied = initialVal;

            const onMove = (moveEvt) => {
              const dx = moveEvt.clientX - startX;
              const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
              const step = isExact ? 1 : gridStep;
              const rawNext = initialVal + Math.round(dx / 3) * step;
              const nextVal = Math.max(0, rawNext);

              if (nextVal !== lastApplied) {
                lastApplied = nextVal;
                input.value = String(nextVal);
                this.store.recordStyleChange(el, cssProp, `${nextVal}px`, { exactValueRequested: isExact });
                this.onUpdateOverlay();
              }
            };

            const onUp = () => {
              window.removeEventListener('mousemove', onMove, true);
              window.removeEventListener('mouseup', onUp, true);
              this.renderContent();
            };

            window.addEventListener('mousemove', onMove, true);
            window.addEventListener('mouseup', onUp, true);
          });
        }
      };

      bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
      bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
      bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
      bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);

      this.hudEl.querySelectorAll('[data-flex-dir]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.store.recordStyleChange(el, 'display', 'flex');
          this.store.recordStyleChange(el, 'flexDirection', btn.dataset.flexDir);
          this.onUpdateOverlay();
        });
      });

      const centerBtn = this.hudEl.querySelector('[data-flex-center]');
      if (centerBtn) {
        centerBtn.addEventListener('click', () => {
          this.store.recordStyleChange(el, 'display', 'flex');
          this.store.recordStyleChange(el, 'alignItems', 'center');
          this.store.recordStyleChange(el, 'justifyContent', 'center');
          this.onUpdateOverlay();
        });
      }
    }
  }

  // ============================================================================
  // 8. TOPBAR BRIDGE & HTTP COMMUNICATION
  // ============================================================================

  class TopBarBridge {
    constructor(uiLayer, store, callbacks, serverPort = 4747) {
      this.uiLayer = uiLayer;
      this.store = store;
      this.callbacks = callbacks;
      this.serverPort = serverPort;
      this.editModeEnabled = true;
      this.isSubmitting = false;

      this.barEl = document.createElement('div');
      this.barEl.className = 'ajeito-topbar';
      this.uiLayer.appendChild(this.barEl);

      this.store.onChange(() => this.render());
      this.render();
    }

    render() {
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

        <div class="ajeito-divider"></div>

        <button class="ajeito-btn" id="ajeito-btn-mode" title="Alternar entre editar o canvas ou clicar normalmente na página">
          <span class="${ledClass}"></span>${modeIcon} ${modeText}
        </button>

        <button class="ajeito-btn" id="ajeito-btn-fidelity" title="Alternar entre Snap no Grid 4pt/8pt do Design System ou forçar valores arbitrários exatos">
          ${fidelityIcon} ${fidelityText}
        </button>

        <div class="ajeito-divider"></div>

        <button class="ajeito-btn" id="ajeito-btn-parent" title="Selecionar componente/container Pai (ou use Shift+Enter / Esc)">
          ${AjeitoIcons.cornerLeftUp(13)} Pai
        </button>

        <button class="ajeito-btn" id="ajeito-btn-undo" title="Desfazer última alteração (Ctrl+Z)">
          ${AjeitoIcons.rotateCcw(13)} Undo
        </button>

        <div class="ajeito-divider"></div>

        <input
          type="text"
          class="ajeito-notes-input"
          id="ajeito-input-notes"
          placeholder="Nota p/ IA (opcional)..."
          value="${String(this.store.getUserNotes()).replace(/"/g, '&quot;')}"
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
      const modeBtn = this.barEl.querySelector('#ajeito-btn-mode');
      if (modeBtn) {
        modeBtn.addEventListener('click', () => {
          this.editModeEnabled = !this.editModeEnabled;
          this.callbacks.onToggleEditMode(this.editModeEnabled);
          this.render();
          this.callbacks.onToast(
            this.editModeEnabled
              ? 'Modo de Edição ativo (cliques nativos bloqueados).'
              : 'Modo de Interação ativo (navegue livremente pela página).',
            'info'
          );
        });
      }

      const fidBtn = this.barEl.querySelector('#ajeito-btn-fidelity');
      if (fidBtn) {
        fidBtn.addEventListener('click', () => {
          const next = this.store.getDesignFidelity() === 'snap-to-system' ? 'exact-pixel' : 'snap-to-system';
          this.store.setDesignFidelity(next);
          this.callbacks.onToast(
            next === 'snap-to-system'
              ? 'Fidelidade: Seguindo Grid 4pt/8pt e Tokens do Design System.'
              : 'Fidelidade: Pixel Exato ativado (valores arbitrários livres).',
            'info'
          );
        });
      }

      const parentBtn = this.barEl.querySelector('#ajeito-btn-parent');
      if (parentBtn) parentBtn.addEventListener('click', () => this.callbacks.onSelectParent());

      const undoBtn = this.barEl.querySelector('#ajeito-btn-undo');
      if (undoBtn) undoBtn.addEventListener('click', () => this.callbacks.onUndo());

      const notesInput = this.barEl.querySelector('#ajeito-input-notes');
      if (notesInput) {
        notesInput.addEventListener('input', () => this.store.setUserNotes(notesInput.value));
      }

      const applyBtn = this.barEl.querySelector('#ajeito-btn-apply');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => this.submitPayloadToAgent());
      }
    }

    async submitPayloadToAgent() {
      const payload = this.store.buildPayload();
      if (payload.modifications.length === 0) {
        this.callbacks.onToast('⚠️ Faça pelo menos 1 ajuste visual antes de clicar em Pronto!', 'warning');
        return;
      }

      const failingContrast = payload.modifications.find(
        (m) => m.accessibilityCheck && m.accessibilityCheck.wcagLevel === 'FAIL'
      );
      if (failingContrast) {
        this.callbacks.onToast(
          `⚠️ Aviso WCAG: Contraste ${failingContrast.accessibilityCheck.contrastRatio}:1 abaixo do ideal. O Claude vai revisar!`,
          'warning'
        );
      }

      this.isSubmitting = true;
      this.render();

      const clipboardText = [
        '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
        String.fromCharCode(96, 96, 96) + 'json',
        JSON.stringify(payload, null, 2),
        String.fromCharCode(96, 96, 96),
      ].join('\n');

      try {
        await navigator.clipboard.writeText(clipboardText);
      } catch {}

      try {
        const res = await fetch(`http://localhost:${this.serverPort}/apply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        this.callbacks.onToast(
          `✅ Enviado para a IA! (${payload.modifications.length} componente(s) sendo ajeitados)`,
          'success'
        );
      } catch {
        this.callbacks.onToast('📋 Servidor offline — Payload copiado! Dê Ctrl+V no Agente.', 'warning');
      } finally {
        this.isSubmitting = false;
        this.render();
      }
    }
  }
// 8.5 GIZMO HANDLES INTERNOS (RADIUS DOTS & PADDING BARS) E SMART DRAG ENGINE
  // ============================================================================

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

  class GizmoHandles {
    constructor(overlayLayer, store, onAfterChange) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onAfterChange = onAfterChange;
      this.selectedElement = null;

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
      window.addEventListener('scroll', () => this.syncPositions(), true);
      window.addEventListener('resize', () => this.syncPositions(), true);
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
      if (rect.width < 44 || rect.height < 32) {
        this.containerEl.style.display = 'none';
        return;
      }

      this.containerEl.style.display = 'block';
      this.containerEl.style.top = `${rect.top}px`;
      this.containerEl.style.left = `${rect.left}px`;
      this.containerEl.style.width = `${rect.width}px`;
      this.containerEl.style.height = `${rect.height}px`;

      const computed = window.getComputedStyle(el);
      const radiusPx = Math.min(
        Math.round(parseFloat(computed.borderRadius || '0') || 0),
        Math.floor(Math.min(rect.width, rect.height) / 2)
      );
      const inset = Math.max(8, Math.min(24, radiusPx + 8));

      this.positionDot(this.radiusDots.nw, inset, inset);
      this.positionDot(this.radiusDots.ne, rect.width - inset, inset);
      this.positionDot(this.radiusDots.se, rect.width - inset, rect.height - inset);
      this.positionDot(this.radiusDots.sw, inset, rect.height - inset);

      const pt = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingTop || '0') || 6));
      const pr = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingRight || '0') || 6));
      const pb = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingBottom || '0') || 6));
      const pl = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingLeft || '0') || 6));

      Object.assign(this.paddingBars.top.style, { top: `${Math.round(pt)}px`, left: '50%', transform: 'translateX(-50%)' });
      Object.assign(this.paddingBars.bottom.style, { bottom: `${Math.round(pb)}px`, left: '50%', transform: 'translateX(-50%)' });
      Object.assign(this.paddingBars.left.style, { left: `${Math.round(pl)}px`, top: '50%', transform: 'translateY(-50%)' });
      Object.assign(this.paddingBars.right.style, { right: `${Math.round(pr)}px`, top: '50%', transform: 'translateY(-50%)' });
    }

    positionDot(dot, x, y) {
      dot.style.left = `${Math.round(x - 4.5)}px`;
      dot.style.top = `${Math.round(y - 4.5)}px`;
    }

    createRadiusDot(corner) {
      const dot = document.createElement('div');
      dot.className = `ajeito-radius-dot ajeito-radius-dot--${corner}`;
      dot.title = 'Arraste para ajustar Border Radius (Shift = livre)';
      dot.addEventListener('mousedown', (e) => this.startRadiusDrag(e, corner));
      this.containerEl.appendChild(dot);
      return dot;
    }

    createPaddingBar(side) {
      const bar = document.createElement('div');
      const isH = side === 'top' || side === 'bottom';
      bar.className = `ajeito-padding-bar ajeito-padding-bar--${isH ? 'h' : 'v'}`;
      bar.title = `Arraste para ajustar padding-${side} (Alt = simétrico, Shift = livre)`;
      bar.addEventListener('mousedown', (e) => this.startPaddingDrag(e, side));
      this.containerEl.appendChild(bar);
      return bar;
    }

    startRadiusDrag(e, corner) {
      const el = this.selectedElement;
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const startY = e.clientY;
      const startRadius = parseFloat(window.getComputedStyle(el).borderRadius || '0') || 0;
      this.tooltipPill.style.display = 'block';

      const onMove = (moveEvt) => {
        const dx = (moveEvt.clientX - startX) * (corner.includes('w') ? 1 : -1);
        const dy = (moveEvt.clientY - startY) * (corner.includes('n') ? 1 : -1);
        const delta = Math.round((dx + dy) / 2);
        const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
        let nextRadius = Math.max(0, Math.round(startRadius + delta));
        if (!isExact) nextRadius = Math.round(nextRadius / 2) * 2;

        const twIntent = TAILWIND_RADIUS_MAP[nextRadius] || (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);
        this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
          actionType: 'corner-radius-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });
        this.tooltipPill.textContent = `Radius: ${nextRadius}px (${twIntent})`;
        this.syncPositions();
        this.onAfterChange();
      };

      const onUp = () => {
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

      const startX = e.clientX;
      const startY = e.clientY;
      const propMap = { top: 'paddingTop', right: 'paddingRight', bottom: 'paddingBottom', left: 'paddingLeft' };
      const startVal = parseFloat(window.getComputedStyle(el)[propMap[side]] || '0') || 0;

      this.paddingShadeEl.style.display = 'block';
      this.tooltipPill.style.display = 'block';

      const onMove = (moveEvt) => {
        let delta = 0;
        if (side === 'top') delta = moveEvt.clientY - startY;
        else if (side === 'bottom') delta = startY - moveEvt.clientY;
        else if (side === 'left') delta = moveEvt.clientX - startX;
        else if (side === 'right') delta = startX - moveEvt.clientX;

        const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
        let nextPad = Math.max(0, Math.round(startVal + delta));
        if (!isExact) nextPad = Math.round(nextPad / 4) * 4;

        const scaleUnit = nextPad / 4;
        const prefix = moveEvt.altKey
          ? side === 'top' || side === 'bottom' ? 'py' : 'px'
          : { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];
        const twIntent = Number.isInteger(scaleUnit) ? `${prefix}-${scaleUnit}` : `${prefix}-[${nextPad}px]`;

        this.store.recordStyleChange(el, propMap[side], `${nextPad}px`, {
          actionType: 'padding-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });

        if (moveEvt.altKey) {
          const opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side];
          this.store.recordStyleChange(el, propMap[opp], `${nextPad}px`, {
            actionType: 'padding-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });
        }

        const c = window.getComputedStyle(el);
        this.paddingShadeEl.style.borderTopWidth = c.paddingTop;
        this.paddingShadeEl.style.borderRightWidth = c.paddingRight;
        this.paddingShadeEl.style.borderBottomWidth = c.paddingBottom;
        this.paddingShadeEl.style.borderLeftWidth = c.paddingLeft;
        this.tooltipPill.textContent = `Padding (${side}): ${nextPad}px (${twIntent})`;
        this.syncPositions();
        this.onAfterChange();
      };

      const onUp = () => {
        this.paddingShadeEl.style.display = 'none';
        this.tooltipPill.style.display = 'none';
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
      };
      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
    }
  }

  class DragEngine {
    constructor(overlayLayer, store, onUpdateUI) {
      this.overlayLayer = overlayLayer;
      this.store = store;
      this.onUpdateUI = onUpdateUI;
      this.selectedElement = null;
      this.enabled = false;
      this.isDragging = false;

      this.dropIndicatorEl = document.createElement('div');
      this.dropIndicatorEl.className = 'ajeito-drop-line';
      this.overlayLayer.appendChild(this.dropIndicatorEl);

      this.distanceGuideH = document.createElement('div');
      this.distanceGuideH.className = 'ajeito-distance-guide ajeito-distance-guide--h';
      this.distanceLabelH = document.createElement('span');
      this.distanceLabelH.className = 'ajeito-distance-label';
      this.distanceGuideH.appendChild(this.distanceLabelH);
      this.overlayLayer.appendChild(this.distanceGuideH);

      this.distanceGuideV = document.createElement('div');
      this.distanceGuideV.className = 'ajeito-distance-guide ajeito-distance-guide--v';
      this.distanceLabelV = document.createElement('span');
      this.distanceLabelV.className = 'ajeito-distance-label';
      this.distanceGuideV.appendChild(this.distanceLabelV);
      this.overlayLayer.appendChild(this.distanceGuideV);

      this.boundMouseDown = this.handleMouseDown.bind(this);
    }

    enable() {
      if (this.enabled) return;
      this.enabled = true;
      window.addEventListener('mousedown', this.boundMouseDown, true);
    }

    disable() {
      if (!this.enabled) return;
      this.enabled = false;
      window.removeEventListener('mousedown', this.boundMouseDown, true);
      this.hideGuides();
    }

    setSelectedElement(el) {
      this.selectedElement = el;
      if (!el) this.hideGuides();
    }

    hideGuides() {
      this.dropIndicatorEl.style.display = 'none';
      this.distanceGuideH.style.display = 'none';
      this.distanceGuideV.style.display = 'none';
    }

    handleMouseDown(e) {
      if (!this.enabled || e.button !== 0 || !this.selectedElement) return;
      if (EventShield.isEventInsideAjeitoUI(e)) return;

      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || (!this.selectedElement.contains(target) && target !== this.selectedElement)) return;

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

      const onMove = (moveEvt) => {
        const dx = moveEvt.clientX - startX;
        const dy = moveEvt.clientY - startY;
        if (!hasMovedThreshold && Math.hypot(dx, dy) < 6) return;
        hasMovedThreshold = true;
        this.isDragging = true;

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
          this.store.recordNudgeOffset(el, nextMl - startMarginLeft, nextMt - startMarginTop, isExact);

          const elRect = el.getBoundingClientRect();
          const parentRect = parent.getBoundingClientRect();
          const distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
          const distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));

          if (distTop > 0) {
            this.distanceGuideV.style.display = 'block';
            this.distanceGuideV.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
            this.distanceGuideV.style.top = `${Math.round(parentRect.top)}px`;
            this.distanceGuideV.style.height = `${distTop}px`;
            this.distanceLabelV.textContent = `${distTop}px`;
          } else {
            this.distanceGuideV.style.display = 'none';
          }

          if (distLeft > 0) {
            this.distanceGuideH.style.display = 'block';
            this.distanceGuideH.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
            this.distanceGuideH.style.left = `${Math.round(parentRect.left)}px`;
            this.distanceGuideH.style.width = `${distLeft}px`;
            this.distanceLabelH.textContent = `${distLeft}px`;
          } else {
            this.distanceGuideH.style.display = 'none';
          }

          this.onUpdateUI();
          return;
        }

        this.distanceGuideH.style.display = 'none';
        this.distanceGuideV.style.display = 'none';
        el.style.opacity = '0.55';

        const parentComputed = window.getComputedStyle(parent);
        const isRow =
          parentComputed.display.includes('grid') ||
          (parentComputed.display.includes('flex') && !parentComputed.flexDirection.startsWith('column'));

        let closestIdx = initialIndex;
        let minDistance = Infinity;
        let indicatorRect = null;
        let placeAfter = false;

        siblings.forEach((sib, idx) => {
          const r = sib.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const dist = Math.hypot(moveEvt.clientX - cx, moveEvt.clientY - cy);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = idx;
            indicatorRect = r;
            placeAfter = isRow ? moveEvt.clientX > cx : moveEvt.clientY > cy;
          }
        });

        candidateTargetIndex = closestIdx;
        if (indicatorRect) {
          this.dropIndicatorEl.style.display = 'block';
          if (isRow) {
            this.dropIndicatorEl.style.width = '3px';
            this.dropIndicatorEl.style.height = `${indicatorRect.height}px`;
            this.dropIndicatorEl.style.top = `${indicatorRect.top}px`;
            this.dropIndicatorEl.style.left = `${placeAfter ? indicatorRect.right + 2 : indicatorRect.left - 4}px`;
          } else {
            this.dropIndicatorEl.style.height = '3px';
            this.dropIndicatorEl.style.width = `${indicatorRect.width}px`;
            this.dropIndicatorEl.style.left = `${indicatorRect.left}px`;
            this.dropIndicatorEl.style.top = `${placeAfter ? indicatorRect.bottom + 2 : indicatorRect.top - 4}px`;
          }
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
            this.onUpdateUI();
          }
          this.isDragging = false;
        }
      };

      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
    }
  }

  // ============================================================================
  
  // ============================================================================
  // 10. AJEITO CANVAS APP (BOOTSTRAPPER PRINCIPAL)
  // ============================================================================

  class AjeitoCanvasApp {
    constructor() {
      AjeitoCanvasApp.suppressAstroDevToolbar();

      this.shadowHost = new ShadowHost();
      this.store = new SessionStore();

      this.shield = new EventShield({
        onUndoShortcut: () => this.handleUndo(),
        onEscapePressed: () => this.selectionEngine.selectElementProgrammatically(null),
        onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
        onSelectParentShortcut: () => {
          const parent = this.selectionEngine.selectParentElement();
          if (parent) {
            this.shadowHost.showToast(`Subiu para container <${parent.tagName.toLowerCase()}>`, 'info', 1800);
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

      this.gizmos = new GizmoHandles(this.shadowHost.getOverlayLayer(), this.store, () => {
        this.overlay.scheduleSync();
        this.hud.refresh();
      });

      this.dragEngine = new DragEngine(this.shadowHost.getOverlayLayer(), this.store, () => {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
      });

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
        }
      );

      this.selectionEngine = new SelectionEngine({
        onHoverChange: (el) => this.overlay.setHoveredElement(el),
        onSelectChange: (el, listCtx) => {
          this.overlay.setSelectedElement(el);
          this.gizmos.setSelectedElement(el);
          this.dragEngine.setSelectedElement(el);
          this.hud.showForElement(el, listCtx);
        },
        onDoubleClickInlineEdit: (el) => {
          this.hud.enableInlineTextEdit(el);
          this.shadowHost.showToast('✍️ Editando texto (Enter confirma, Esc cancela)', 'info');
        },
      });

      this.topbar = new TopBarBridge(this.shadowHost.getUILayer(), this.store, {
        onToggleEditMode: (enabled) => this.setEditMode(enabled),
        onSelectParent: () => {
          const parent = this.selectionEngine.selectParentElement();
          if (!parent) {
            this.shadowHost.showToast('Já está no elemento raiz da página.', 'info');
          }
        },
        onUndo: () => this.handleUndo(),
        onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
      });

      this.setEditMode(true);
      this.shadowHost.showToast(
        '✨ Bora ajeitar! Clique em qualquer elemento (Shift+Enter ou clique repetido sobe para o Card pai).',
        'info'
      );
    }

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
        this.shield.enable();
        this.selectionEngine.enable();
        this.dragEngine.enable();
      } else {
        this.shield.disable();
        this.selectionEngine.disable();
        this.dragEngine.disable();
        this.selectionEngine.selectElementProgrammatically(null);
      }
    }

    handleUndo() {
      const restored = this.store.undoLastAction();
      if (restored) {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
        this.shadowHost.showToast('↩️ Última alteração desfeita.', 'info');
      } else {
        this.shadowHost.showToast('Nada para desfazer.', 'info');
      }
    }

    handleKeyboardNudge(dx, dy, isShiftHeld) {
      const el = this.selectionEngine.getSelectedElement();
      if (!el) return;
      const computed = window.getComputedStyle(el);
      if (dx !== 0) {
        const nextMl = Math.round((parseFloat(computed.marginLeft || '0') || 0) + dx);
        this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: !isShiftHeld,
        });
      }
      if (dy !== 0) {
        const nextMt = Math.round((parseFloat(computed.marginTop || '0') || 0) + dy);
        this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: !isShiftHeld,
        });
      }
      this.overlay.scheduleSync();
      this.hud.refresh();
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
