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

interface ParsedDebugStack {
  fileName: string | null;
  lineNumber: number | null;
  columnNumber: number | null;
}

interface ScanCaches {
  paths: Map<string, string>;
  stacks: Map<string, ParsedDebugStack>;
}

interface ComponentTarget {
  strategy: 'component';
  tag: string;
  fiberKey: string | null;
  componentName: string;
  componentFile: string;
  source: string;
}

interface ClassesTarget {
  strategy: 'classes';
  tag: string;
  fiberKey: string | null;
  classes: string;
}

type InstanceTarget = ComponentTarget | ClassesTarget;

/** Fiber do PRÓPRIO elemento (não sobe para ancestrais como `findReactFiberOnElement`) e sua chave. */
function ownFiberWithKey(el: HTMLElement): { fiber: FrameworkInternal; key: string } | null {
  let keys: string[];
  try {
    keys = Object.keys(el);
  } catch {
    return null;
  }
  for (const key of keys) {
    if (key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')) {
      const fiber = (el as unknown as Record<string, FrameworkInternal>)[key] || null;
      return fiber ? { fiber, key } : null;
    }
  }
  return null;
}

/** Fiber do PRÓPRIO elemento (fallback para páginas multi-root com sufixo distinto). */
function ownFiber(el: HTMLElement): FrameworkInternal | null {
  return ownFiberWithKey(el)?.fiber ?? null;
}

/** Lê `el[cachedKey]` direto para evitar `Object.keys` por nó; cai em `ownFiber` se ausente. */
function ownFiberFast(el: HTMLElement, cachedKey: string | null): FrameworkInternal | null {
  if (cachedKey) {
    const direct = (el as unknown as Record<string, FrameworkInternal | undefined>)[cachedKey];
    if (direct) return direct;
  }
  return ownFiber(el);
}

/** Primeiro componente React de usuário acima do fiber host. */
function findOwnerComponent(host: FrameworkInternal): { fiber: FrameworkInternal; name: string } | null {
  let curr = host.return;
  let guard = 0;
  while (curr && guard++ < 200) {
    const name = getFiberComponentName(curr);
    if (name && !isFrameworkInternalComponent(name)) {
      return { fiber: curr, name };
    }
    curr = curr.return;
  }
  return null;
}

function normalizePathCached(rawPath: string, caches: ScanCaches): string {
  let cached = caches.paths.get(rawPath);
  if (cached === undefined) {
    cached = normalizeSourceFilePath(rawPath) || '';
    caches.paths.set(rawPath, cached);
  }
  return cached;
}

function parseStackCached(stackString: string, caches: ScanCaches): ParsedDebugStack {
  let cached = caches.stacks.get(stackString);
  if (cached === undefined) {
    cached = parseReact19DebugStack(stackString);
    caches.stacks.set(stackString, cached);
  }
  return cached;
}

function sourceOf(fiber: FrameworkInternal, caches: ScanCaches): string {
  const src = fiber && fiber._debugSource;
  if (src && src.fileName) {
    return `${normalizePathCached(src.fileName, caches)}:${typeof src.lineNumber === 'number' ? src.lineNumber : ''}`;
  }
  const stack = fiber && fiber._debugStack;
  if (stack && typeof stack.stack === 'string') {
    const parsed = parseStackCached(stack.stack, caches);
    if (parsed.fileName) return `${parsed.fileName}:${parsed.lineNumber ?? ''}`;
  }
  return '';
}

function componentFileOf(fiber: FrameworkInternal, caches: ScanCaches): string {
  const src = fiber._debugSource || fiber._debugOwner?._debugSource;
  if (src && src.fileName) return normalizePathCached(src.fileName, caches);
  const stack = fiber._debugStack;
  if (stack && typeof stack.stack === 'string') return parseStackCached(stack.stack, caches).fileName || '';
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

function extractTarget(el: HTMLElement, caches: ScanCaches, originalClasses?: string): InstanceTarget {
  const tag = String(el.tagName || '').toLowerCase();
  const own = ownFiberWithKey(el);
  const fiberKey = own ? own.key : null;
  if (own) {
    const owner = findOwnerComponent(own.fiber);
    if (owner) {
      return {
        strategy: 'component',
        tag,
        fiberKey,
        componentName: owner.name,
        componentFile: componentFileOf(owner.fiber, caches),
        source: sourceOf(own.fiber, caches),
      };
    }
  }
  const classes = normalizeClassList(originalClasses ?? classAttrOf(el));
  return { strategy: 'classes', tag, fiberKey, classes };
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

  const caches: ScanCaches = { paths: new Map(), stacks: new Map() };
  const target = extractTarget(el, caches, options.originalClasses);
  self.matchStrategy = target.strategy;
  if (target.strategy === 'classes' && !target.classes) return self;

  const doc = options.root ?? (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.querySelectorAll !== 'function') return self;

  let candidates: ArrayLike<Element>;
  try {
    candidates = doc.querySelectorAll(target.tag);
  } catch {
    return self;
  }

  const elements: HTMLElement[] = [];
  let sawSelf = false;
  const limit = Math.min(candidates.length, PAGE_INSTANCES_MAX_SCAN);
  const targetTagName = el.tagName;

  if (target.strategy === 'component') {
    for (let i = 0; i < limit && elements.length < PAGE_INSTANCES_MAX_MATCHES; i++) {
      const cand = candidates[i] as HTMLElement;
      if (cand === el) {
        sawSelf = true;
        elements.push(el);
        continue;
      }
      if (cand.tagName !== targetTagName && String(cand.tagName || '').toLowerCase() !== target.tag) continue;
      const candHost = ownFiberFast(cand, target.fiberKey);
      if (!candHost) continue;
      const owner = findOwnerComponent(candHost);
      if (!owner || owner.name !== target.componentName) continue;
      if (componentFileOf(owner.fiber, caches) !== target.componentFile) continue;
      if (sourceOf(candHost, caches) !== target.source) continue;
      if (isCanvasNode(cand)) continue;
      elements.push(cand);
    }
  } else {
    const classMatchCache = new Map<string, boolean>();
    for (let i = 0; i < limit && elements.length < PAGE_INSTANCES_MAX_MATCHES; i++) {
      const cand = candidates[i] as HTMLElement;
      if (cand === el) {
        sawSelf = true;
        elements.push(el);
        continue;
      }
      if (cand.tagName !== targetTagName && String(cand.tagName || '').toLowerCase() !== target.tag) continue;
      const rawClass = classAttrOf(cand);
      if (!rawClass) continue;
      let matched = classMatchCache.get(rawClass);
      if (matched === undefined) {
        matched = normalizeClassList(rawClass) === target.classes;
        classMatchCache.set(rawClass, matched);
      }
      if (!matched) continue;
      const candHost = ownFiberFast(cand, target.fiberKey);
      if (candHost && findOwnerComponent(candHost)) continue;
      if (isCanvasNode(cand)) continue;
      elements.push(cand);
    }
  }

  // O próprio elemento sempre conta (pode estar fora da janela varrida ou num Shadow DOM).
  if (!sawSelf) {
    if (elements.length >= PAGE_INSTANCES_MAX_MATCHES) elements.pop();
    elements.unshift(el);
  }
  return { count: elements.length, matchStrategy: target.strategy, elements };
}
