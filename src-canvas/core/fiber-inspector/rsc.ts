/**
 * Ajeito — Fiber Inspector: detecção de React Server Components (RSC) vs Client Components.
 */

import type { FrameworkInternal, RscDetectionResult } from '../../types/schema';
import { getFiberComponentName } from './fiber-nodes';
import { KNOWN_EVENT_HANDLERS } from './props';

/** Marcadores do stream RSC (Next.js Flight) que o framework pendura em `window`. */
interface FlightWindow {
  __next_f?: unknown;
  __flight_chunks__?: unknown;
}

/**
 * Um Server Component não gera Fiber no navegador: no React 19 (dev) ele só existe como
 * `ReactComponentInfo` ({ name, env: 'Server', owner, props?, stack? }) em `fiber._debugOwner`
 * dos elementos que ele renderizou. Diferente de um Fiber, esse objeto não possui `tag` numérico.
 */
export function isServerComponentInfo(o: FrameworkInternal): boolean {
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
export function collectServerOwners(fiber: FrameworkInternal, max = 6): FrameworkInternal[] {
  const owners: FrameworkInternal[] = [];
  const seenNames = new Set<string>();
  const seenObjs = new Set<object>();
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
  fiber: FrameworkInternal,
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
      const entries = debugInfo.filter((info: FrameworkInternal) => info && typeof info === 'object' && info.env);

      let matched: FrameworkInternal = null;
      if (ownName) {
        matched = entries.find((info: FrameworkInternal) => info.name === ownName) || null;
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
        (type as unknown as Record<symbol, unknown>)[Symbol.toStringTag] === 'AsyncFunction')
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
    ((window as unknown as FlightWindow).__next_f || (window as unknown as FlightWindow).__flight_chunks__)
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
