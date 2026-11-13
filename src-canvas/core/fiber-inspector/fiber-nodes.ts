/**
 * Ajeito — Fiber Inspector: acesso ao Fiber a partir do DOM (e vice-versa) e nome legível de componentes.
 */


import type { FrameworkInternal } from '../../types/schema';
/**
 * Localiza a referência interna do React Fiber diretamente no elemento DOM.
 */
export function findReactFiberOnElement(el: HTMLElement): FrameworkInternal | null {
  let current: HTMLElement | null = el;
  while (current) {
    const keys = Object.keys(current);
    for (const key of keys) {
      if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
        return (current as unknown as Record<string, FrameworkInternal>)[key];
      }
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Verifica se um nó é um elemento DOM válido (suporta navegadores e mocks de teste).
 */
export function isDOMElement(node: unknown): node is HTMLElement {
  if (!node || typeof node !== 'object') return false;
  if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement) return true;
  const maybe = node as { nodeType?: unknown; tagName?: unknown };
  return Boolean(maybe.nodeType === 1 && typeof maybe.tagName === 'string');
}

/**
 * Localiza o nó DOM raiz (HTMLElement) renderizado por um nó Fiber do React.
 * Percorre a subárvore `fiber.child` até encontrar o primeiro HostComponent válido.
 */
export function findDOMNodeForFiber(fiber: FrameworkInternal): HTMLElement | null {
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
export function getFiberComponentName(fiber: FrameworkInternal): string | null {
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
export function isFrameworkInternalComponent(name: string): boolean {
  return /^(Fragment|Suspense|StrictMode|ErrorBoundary|InnerLayoutRouter|OuterLayoutRouter|RedirectBoundary|NotFoundBoundary|LoadingBoundary|RenderFromTemplateContext|ScrollAndFocusHandler|HotReload|AppRouter|ServerRoot|Root|Primitive\.|LayoutRouterContext|TemplateContext|RedirectErrorBoundary|HTTPAccessFallback|InnerScrollAndFocusHandler|ClientPageRoot|ClientSegmentRoot|DevRootHTTPAccessFallbackBoundary|ReactDevOverlay|PathnameContextProviderAdapter)|[A-Za-z]Context$|^Router$/.test(
    name
  );
}
