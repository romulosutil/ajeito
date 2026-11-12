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
  PreservedChildNodeInfo,
  PreservedChildType,
  ReactComponentHierarchyItem,
  RichTextFormatTag,
  RscDetectionResult,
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
 * Verifica se um nó é um elemento DOM válido (suporta navegadores e mocks de teste).
 */
export function isDOMElement(node: any): node is HTMLElement {
  if (!node || typeof node !== 'object') return false;
  if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement) return true;
  return Boolean(node.nodeType === 1 && typeof node.tagName === 'string');
}

/**
 * Localiza o nó DOM raiz (HTMLElement) renderizado por um nó Fiber do React.
 * Percorre a subárvore `fiber.child` até encontrar o primeiro HostComponent válido.
 */
export function findDOMNodeForFiber(fiber: any): HTMLElement | null {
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
  return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.|LayoutRouterContext|TemplateContext|RedirectErrorBoundary|HTTPAccessFallback|InnerScrollAndFocusHandler|ClientPageRoot|ClientSegmentRoot|DevRootHTTPAccessFallbackBoundary|ReactDevOverlay|PathnameContextProviderAdapter)|[A-Za-z]Context$|^Router$/.test(
    name
  );
}

export const KNOWN_EVENT_HANDLERS = [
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
export function sanitizeComponentProps(
  rawProps: any,
  maxDepth = 2,
  maxKeys = 25,
  seen = new WeakSet<object>()
): Record<string, any> {
  if (!rawProps || typeof rawProps !== 'object') {
    return {};
  }

  seen.add(rawProps);

  const result: Record<string, any> = {};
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
        result[key] = `[DOM: <${(val as any).nodeName?.toLowerCase()}>]`;
        count++;
        continue;
      }
    }

    // Detecção de React Element ($$typeof)
    if (val && typeof val === 'object' && (val.$$typeof || (val as any)._isReactElement)) {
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
export function extractComponentProps(fiberOrComp: any): Record<string, any> {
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
function isServerComponentInfo(o: any): boolean {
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
export function collectServerOwners(fiber: any, max = 6): any[] {
  const owners: any[] = [];
  const seenNames = new Set<string>();
  const seenObjs = new Set<any>();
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
export function detectRSC(
  fiber: any,
  fileName?: string | null,
  el?: HTMLElement | null
): RscDetectionResult {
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
      const entries = debugInfo.filter((info: any) => info && typeof info === 'object' && info.env);

      let matched: any = null;
      if (ownName) {
        matched = entries.find((info: any) => info.name === ownName) || null;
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
        (type as any)[Symbol.toStringTag] === 'AsyncFunction')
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
    ((window as any).__next_f || (window as any).__flight_chunks__)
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

      let fileName: string | null = null;
      let lineNumber: number | null = null;
      let columnNumber: number | null = null;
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
export function getReactComponentHierarchy(
  el: HTMLElement,
  maxDepth = 6
): ReactComponentHierarchyItem[] {
  const items: ReactComponentHierarchyItem[] = [];
  const seenSignatures = new Set<string>();

  // 1. Resolução via React Fiber no elemento clicado ou em seus ancestrais
  const startFiber = findReactFiberOnElement(el);
  if (startFiber) {
    let curr = startFiber;
    while (curr && items.length < maxDepth) {
      const compName = getFiberComponentName(curr);
      if (compName && !isFrameworkInternalComponent(compName)) {
        const domEl = findDOMNodeForFiber(curr);
        if (domEl && domEl.id !== 'ajeito-root' && !domEl.hasAttribute('data-ajeito-ignore')) {
          let fileName: string | null = null;
          let lineNumber: number | null = null;
          let columnNumber: number | null = null;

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
    let domCursor: HTMLElement | null = el;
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
        let lineNumber: number | null = null;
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
export function findParentReactComponent(el: HTMLElement): ReactComponentHierarchyItem | null {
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
export function findChildReactComponent(el: HTMLElement): ReactComponentHierarchyItem | null {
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

  // 3. Inspeção do React Fiber (Props, Event Handlers, State Hooks e RSC)
  const fiber = startFiber || findReactFiberOnElement(el);
  let fiberFileName: string | null = null;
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
export function detectPreservedChildren(el: HTMLElement, startFiber?: any): PreservedChildNodeInfo[] {
  const preserved: PreservedChildNodeInfo[] = [];
  if (!el || !el.childNodes) return preserved;

  const fiber = startFiber || findReactFiberOnElement(el);
  const childNodes = Array.from(el.childNodes);

  childNodes.forEach((node, idx) => {
    if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
      const childEl = node as HTMLElement;
      const tag = childEl.tagName.toLowerCase();
      const cls = typeof childEl.className === 'string' ? childEl.className : '';

      // Tags de formatação pura de rich-text (b, strong, i, em, u, code, s) não são widgets isolados
      const isFormatOnly = ['strong', 'b', 'em', 'u', 'code', 's', 'del', 'br'].includes(tag);
      const isSvg = tag === 'svg' || (typeof SVGElement !== 'undefined' && childEl instanceof SVGElement);
      const isIconClass = /\b(icon|lucide|fa-|tabler|heroicon|feather|material-icons)\b/i.test(cls);
      const isIconAttr = childEl.getAttribute?.('role') === 'img' || childEl.getAttribute?.('aria-hidden') === 'true';
      const isIcon = isSvg || (tag === 'i' && !cls.includes('italic')) || isIconClass || isIconAttr;
      const isBadge = /\b(badge|chip|tag|pill|label|status)\b/i.test(cls);

      let fiberComponentName: string | undefined;
      let childType: PreservedChildType = 'element';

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
      props.children.forEach((c: any, i: number) => {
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
export function detectInterpolations(
  el: HTMLElement,
  startFiber?: any
): { hasInterpolations: boolean; interpolationHints: string[] } {
  const hints: string[] = [];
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
export function extractRichTextTags(el: HTMLElement): RichTextFormatTag[] {
  const tags: RichTextFormatTag[] = [];
  if (!el || !el.querySelectorAll) return tags;

  const formatEls = el.querySelectorAll('strong, b, em, i, u, code, s, del');
  formatEls.forEach((item) => {
    const rawTag = item.tagName.toLowerCase();
    let normTag: 'strong' | 'b' | 'em' | 'i' | 'u' | 'code' | 's' = 'b';
    let tailwindClass = '';

    if (rawTag === 'strong' || rawTag === 'b') {
      normTag = rawTag as any;
      tailwindClass = 'font-bold';
    } else if (rawTag === 'em' || rawTag === 'i') {
      normTag = rawTag as any;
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
function hasBlockLevelChildren(el: HTMLElement): boolean {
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
function hasDirectTextContent(el: HTMLElement): boolean {
  if (!el) return false;
  if (el.childNodes && el.childNodes.length > 0) {
    for (let i = 0; i < el.childNodes.length; i++) {
      const node = el.childNodes[i];
      if (node && (node.nodeType === 3 || (node as any).nodeType === 'text')) {
        const text = (node.textContent || (node as any).nodeValue || '').trim();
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
export function inferOptimalOpenSections(
  el: HTMLElement,
  role?: AtomicDesignRole,
  activeStateTarget?: InteractiveStateTarget
): Set<string> {
  const sections = new Set<string>();
  if (!el) {
    sections.add('colors');
    sections.add('typography');
    sections.add('borders');
    sections.add('spacing');
    return sections;
  }

  const rawTag = (el.tagName || '').toUpperCase();
  const ariaRole =
    typeof el.getAttribute === 'function' ? el.getAttribute('role') : (el as any).role || null;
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
    (el as any).disabled === true;

  if (activeStateTarget === 'disabled' || isDisabledAttr) {
    sections.add('disabled');
  }

  return sections;
}
