/**
 * Ajeito — Fronteiras do DOM da aplicação (`core/dom-boundaries.ts`): Shadow DOM aberto e `<iframe>`.
 *
 * Shadow DOM ABERTO (web components da própria app): `document.elementFromPoint` devolve o HOST
 * (retargeting). Descemos por `shadowRoot.elementFromPoint` até o nó real, como faria
 * `event.composedPath()[0]`. A navegação ao pai atravessa a fronteira (filho do topo do shadow -> host).
 * Limites: shadow root FECHADO é invisível (seleciona-se o host); o `selectorPath` do registro é
 * relativo à shadow root (o payload leva a cadeia de hosts em `boundaryContext.shadowHostSelectors`);
 * classes Tailwind globais podem não alcançar estilos encapsulados.
 *
 * `<iframe>`: o canvas NÃO injeta nada no frame (nem same-origin). O iframe é selecionado como caixa
 * opaca (tamanho, borda, raio, margem editáveis); o conteúdo interno não é editável e o payload/HUD
 * avisam isso. Em modo edição, `pointer-events: none` nos iframes deixa o hover/clique chegarem ao
 * documento pai (senão o frame engoliria os eventos); o alvo é resolvido por geometria.
 *
 * Sem dependências de módulo (só `import type`): testável com DOM falso / type-stripping do Node.
 */

import type { SelectionBoundaryContext } from '../types/schema';

/** Id do `<style>` que desliga o hit-testing dos iframes durante o modo edição. */
export const IFRAME_HIT_STYLE_ID = 'ajeito-iframe-hit-testing';

/** Shadow root (ou nó raiz duck-typed): tem `host` e é DocumentFragment (nodeType 11). */
function shadowRootOf(node: Node | null | undefined): ShadowRoot | null {
  if (!node || typeof (node as Node).getRootNode !== 'function') return null;
  const root = (node as Node).getRootNode() as ShadowRoot | Document;
  if (root && (root as ShadowRoot).host && (root as Node).nodeType === 11) return root as ShadowRoot;
  return null;
}

/** true se o elemento vive dentro de uma shadow root (aberta; uma fechada nunca nos dá o nó). */
export function isInsideShadowRoot(el: Element | null | undefined): boolean {
  return Boolean(shadowRootOf(el));
}

/** Pai "composto": `parentElement` ou, no topo de uma shadow root, o host dela. */
export function composedParentElement(el: Element | null | undefined): HTMLElement | null {
  if (!el) return null;
  if (el.parentElement) return el.parentElement as HTMLElement;
  const root = shadowRootOf(el);
  return root ? (root.host as HTMLElement) : null;
}

/** `closest` que atravessa fronteiras de shadow root (sobe pelos hosts). */
export function composedClosest(el: Element | null | undefined, selector: string): Element | null {
  let current: Element | null | undefined = el;
  let guard = 0;
  while (current && guard++ < 64) {
    const hit = typeof current.closest === 'function' ? current.closest(selector) : null;
    if (hit) return hit;
    const root = shadowRootOf(current);
    current = root ? root.host : null;
  }
  return null;
}

/** Hosts de shadow root acima do elemento, do mais externo para o mais interno. */
export function getShadowHostChain(el: Element | null | undefined): HTMLElement[] {
  const chain: HTMLElement[] = [];
  let root = shadowRootOf(el);
  let guard = 0;
  while (root && guard++ < 32) {
    chain.unshift(root.host as HTMLElement);
    root = shadowRootOf(root.host);
  }
  return chain;
}

/**
 * `elementFromPoint` que desce por shadow roots ABERTAS (equivale a `composedPath()[0]`).
 * `isOpaqueHost` impede descer em hosts que não são da app (ex.: o `#ajeito-root`, cuja shadow root
 * também é aberta).
 */
export function deepElementFromPoint(
  doc: Pick<Document, 'elementFromPoint'>,
  x: number,
  y: number,
  isOpaqueHost: (el: Element) => boolean = () => false
): Element | null {
  let el = doc.elementFromPoint(x, y);
  let guard = 0;
  while (el && guard++ < 32) {
    if (isOpaqueHost(el)) break;
    const root = (el as Element).shadowRoot as (ShadowRoot & { elementFromPoint?: (x: number, y: number) => Element | null }) | null;
    if (!root || typeof root.elementFromPoint !== 'function') break;
    const inner = root.elementFromPoint(x, y);
    if (!inner || inner === el) break;
    el = inner;
  }
  return el;
}

function rectContains(r: { left: number; top: number; right: number; bottom: number }, x: number, y: number): boolean {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/**
 * Com `pointer-events: none` nos iframes, o `elementFromPoint` devolve o que está ATRÁS do frame
 * (normalmente o container). Procura, no candidato e nos descendentes, o iframe mais interno cuja caixa
 * contém o ponto. Devolve null se não houver.
 */
export function findIframeAtPoint(candidate: Element | null | undefined, x: number, y: number): HTMLIFrameElement | null {
  if (!candidate) return null;
  if (candidate.tagName === 'IFRAME') return candidate as HTMLIFrameElement;
  if (typeof candidate.querySelectorAll !== 'function') return null;
  const frames = Array.from(candidate.querySelectorAll('iframe')) as HTMLIFrameElement[];
  let found: HTMLIFrameElement | null = null;
  for (const frame of frames) {
    if (typeof frame.getBoundingClientRect !== 'function') continue;
    const r = frame.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (rectContains(r, x, y)) found = frame; // ordem do documento: o último que contém é o mais à frente
  }
  return found;
}

/** Liga/desliga `pointer-events: none` em todos os iframes da página (só durante o modo edição). */
export function setIframeHitTesting(doc: Document | undefined, disabledForEdit: boolean): void {
  if (!doc || typeof doc.getElementById !== 'function') return;
  const existing = doc.getElementById(IFRAME_HIT_STYLE_ID);
  if (!disabledForEdit) {
    existing?.remove?.();
    return;
  }
  if (existing || typeof doc.createElement !== 'function') return;
  const style = doc.createElement('style');
  style.id = IFRAME_HIT_STYLE_ID;
  style.setAttribute('data-ajeito-ignore', '');
  style.textContent = 'iframe { pointer-events: none !important; }';
  (doc.head || doc.documentElement)?.appendChild(style);
}

/** Origem do iframe: same-origin se o documento interno é acessível (cross-origin dá null). */
function iframeIsSameOrigin(frame: HTMLIFrameElement): boolean {
  try {
    return Boolean(frame.contentDocument);
  } catch {
    return false;
  }
}

export const IFRAME_BOUNDARY_WARNING =
  'Iframe selecionado como caixa opaca: só o próprio <iframe> (tamanho, borda, raio, margem) é editável. ' +
  'O conteúdo interno não é editável pelo Ajeito; edite a página do frame diretamente.';

export const SHADOW_BOUNDARY_WARNING =
  'Elemento dentro de Shadow DOM aberto: o selectorPath é relativo à shadow root (veja shadowHostSelectors). ' +
  'Classes Tailwind globais podem não alcançar estilos encapsulados; edite o template/CSS do componente.';

/**
 * Descreve a fronteira do elemento selecionado (iframe ou shadow DOM), ou null para elemento comum.
 * `buildSelector` gera o seletor de cada host (injetado para manter o módulo sem dependências).
 */
export function describeSelectionBoundary(
  el: Element | null | undefined,
  buildSelector: (host: HTMLElement) => string = (host) => host.tagName.toLowerCase()
): SelectionBoundaryContext | null {
  if (!el) return null;
  const hosts = getShadowHostChain(el);
  const shadowHostSelectors = hosts.length > 0 ? hosts.map((h) => buildSelector(h)) : undefined;

  if (el.tagName === 'IFRAME') {
    const frame = el as HTMLIFrameElement;
    const src = typeof frame.getAttribute === 'function' ? frame.getAttribute('src') || undefined : undefined;
    return {
      kind: 'iframe',
      sameOrigin: iframeIsSameOrigin(frame),
      iframeSrc: src,
      contentEditable: false,
      ...(shadowHostSelectors ? { shadowHostSelectors } : {}),
      warning: IFRAME_BOUNDARY_WARNING,
    };
  }
  if (shadowHostSelectors) {
    return {
      kind: 'shadow-dom',
      contentEditable: true,
      shadowHostSelectors,
      warning: SHADOW_BOUNDARY_WARNING,
    };
  }
  return null;
}
