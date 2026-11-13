/**
 * Ajeito — Fiber Inspector: handlers conhecidos e higienização das props (`memoizedProps` / Vue `props`) para JSON seguro.
 */


import type { FrameworkInternal, PropBag } from '../../types/schema';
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
  rawProps: FrameworkInternal,
  maxDepth = 2,
  maxKeys = 25,
  seen = new WeakSet<object>()
): PropBag {
  if (!rawProps || typeof rawProps !== 'object') {
    return {};
  }

  seen.add(rawProps);

  const result: PropBag = {};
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
export function extractComponentProps(fiberOrComp: FrameworkInternal): PropBag {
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
