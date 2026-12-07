/**
 * Ajeito — Fiber Inspector: pilha hierárquica de componentes (`[Átomo, Molécula, Organismo, Página]`) de um elemento clicado.
 */

import type { ComponentStackFrame, FrameworkInternal } from '../../types/schema';
import { classifyAtomicRole, isPrimitivePathOrName } from './atomic-design';
import { findReactFiberOnElement, getFiberComponentName, isFrameworkInternalComponent } from './fiber-nodes';
import { extractComponentProps, sanitizeComponentProps } from './props';
import { collectServerOwners, detectRSC, isServerComponentInfo } from './rsc';
import { normalizeSourceFilePath, parseReact19DebugStack } from './source-paths';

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

  // 3. Inspeção direta via Vue 3
  if (stack.length === 0) {
    let vueComp: FrameworkInternal;
    for (let cursor: HTMLElement | null = el; cursor && !vueComp; cursor = cursor.parentElement) {
      const vueEl = cursor as HTMLElement & {
        __vnode?: { ctx?: FrameworkInternal };
        __vueParentComponent?: FrameworkInternal;
      };
      // Em slots, o dono do VNode declara o nó e o componente pai apenas o renderiza.
      vueComp = vueEl.__vnode?.ctx ?? vueEl.__vueParentComponent;
    }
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
