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

import type { FrameworkInternal, PageInstanceMatchStrategy } from '../types/schema';
import { getFiberComponentName, isFrameworkInternalComponent } from './fiber-inspector/fiber-nodes';
import { normalizeSourceFilePath, parseReact19DebugStack } from './fiber-inspector/source-paths';

/** Teto de instâncias contadas (a contagem para aqui para não travar a página). */
export const PAGE_INSTANCES_MAX_MATCHES = 500;
/** Teto de candidatos examinados (mesma tag) por varredura. */
export const PAGE_INSTANCES_MAX_SCAN = 6000;

export interface PageInstancesResult {
  count: number;
  matchStrategy: PageInstanceMatchStrategy;
  /** Elementos iguais encontrados, incluindo o próprio (no máximo `PAGE_INSTANCES_MAX_MATCHES`). */
  elements: HTMLElement[];
}

interface InstanceSignature {
  strategy: PageInstanceMatchStrategy;
  key: string | null;
}

/** Fiber do PRÓPRIO elemento (não sobe para ancestrais como `findReactFiberOnElement`). */
function ownFiber(el: HTMLElement): FrameworkInternal | null {
  let keys: string[];
  try {
    keys = Object.keys(el);
  } catch {
    return null;
  }
  for (const key of keys) {
    if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
      return (el as unknown as Record<string, FrameworkInternal>)[key] || null;
    }
  }
  return null;
}

function sourceOf(fiber: FrameworkInternal): string {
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

function componentFileOf(fiber: FrameworkInternal): string {
  const src = fiber._debugSource || fiber._debugOwner?._debugSource;
  if (src && src.fileName) return normalizeSourceFilePath(src.fileName) || '';
  const stack = fiber._debugStack;
  if (stack && typeof stack.stack === 'string') return parseReact19DebugStack(stack.stack).fileName || '';
  return '';
}

/** Classes do atributo `class`, sem as do próprio Ajeito, ordenadas e sem repetição. */
export function normalizeClassList(value: string | null | undefined): string {
  const list = String(value || '')
    .split(/\s+/)
    .filter((c) => c && !c.startsWith('ajeito-'));
  return [...new Set(list)].sort().join(' ');
}

function classAttrOf(el: HTMLElement): string {
  if (typeof el.getAttribute === 'function') {
    const attr = el.getAttribute('class');
    if (attr !== null && attr !== undefined) return attr;
  }
  return typeof el.className === 'string' ? el.className : '';
}

function signatureOf(el: HTMLElement, originalClasses?: string): InstanceSignature {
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
function isCanvasNode(el: HTMLElement): boolean {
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
export function findPageInstances(
  el: HTMLElement,
  options: { originalClasses?: string; root?: Document | null } = {}
): PageInstancesResult {
  const self: PageInstancesResult = { count: 1, matchStrategy: 'classes', elements: [el] };
  if (!el || !el.tagName) return self;
  const sig = signatureOf(el, options.originalClasses);
  self.matchStrategy = sig.strategy;
  if (!sig.key) return self;

  const doc = options.root ?? (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.querySelectorAll !== 'function') return self;

  let candidates: ArrayLike<Element>;
  try {
    candidates = doc.querySelectorAll(String(el.tagName).toLowerCase());
  } catch {
    return self;
  }

  const elements: HTMLElement[] = [];
  let sawSelf = false;
  const limit = Math.min(candidates.length, PAGE_INSTANCES_MAX_SCAN);
  for (let i = 0; i < limit && elements.length < PAGE_INSTANCES_MAX_MATCHES; i++) {
    const cand = candidates[i] as HTMLElement;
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
