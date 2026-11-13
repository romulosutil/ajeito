/**
 * Ajeito — Fiber Inspector: hierarquia de componentes React ligada ao DOM (breadcrumbs / salto) e seletor CSS determinístico.
 */

import type { ReactComponentHierarchyItem } from '../../types/schema';
import { classifyAtomicRole, isPrimitivePathOrName } from './atomic-design';
import {
  findDOMNodeForFiber,
  findReactFiberOnElement,
  getFiberComponentName,
  isDOMElement,
  isFrameworkInternalComponent,
} from './fiber-nodes';
import { normalizeSourceFilePath, parseReact19DebugStack } from './source-paths';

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

    const parent: HTMLElement | null = current.parentElement;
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
