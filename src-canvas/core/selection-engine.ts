/**
 * Ajeito — Selection Engine (Raycasting, Alt+Scroll Drill-down, Stretched Links e Detecção de `.map()`)
 * Permite selecionar qualquer elemento sem abrir o DevTools, navegar entre
 * Átomo <-> Molécula <-> Organismo girando a roda do mouse com `Alt` pressionado,
 * subir para containers pais (Cards, Listas, Sections) e detectar listas repetidas.
 */

import type { ListContextInfo, ReactComponentHierarchyItem } from '../types/schema';
import { EventShield } from './event-shield';
import {
  PRESS_DRAG_THRESHOLD_PX,
  isDoublePress,
  resolvePressOutcome,
} from './pointer-gesture';
import {
  findParentReactComponent,
  findChildReactComponent,
  getReactComponentHierarchy,
} from './fiber-inspector';
import {
  composedClosest,
  composedParentElement,
  deepElementFromPoint,
  findIframeAtPoint,
  setIframeHitTesting,
} from './dom-boundaries';

export interface SelectionEngineCallbacks {
  onHoverChange: (el: HTMLElement | null) => void;
  onSelectChange: (
    el: HTMLElement | null,
    listContext: ListContextInfo | null,
    allSelected?: HTMLElement[]
  ) => void;
  onDoubleClickInlineEdit: (el: HTMLElement) => void;
  onMultiSelectChange?: (selectedElements: HTMLElement[], primary: HTMLElement | null) => void;
  /**
   * Disparado no pointerdown, depois de resolver a seleção, quando um arraste pode começar
   * (botão primário, sem Shift, sem multi-seleção, fora de contenteditable). O index.ts liga isto
   * ao `DragEngine.startDrag`: o motor de seleção cancela o pointerdown (e com ele os eventos de
   * mouse de compatibilidade), então o arraste não pode depender de `mousedown`.
   */
  onPointerDownOnSelection?: (x: number, y: number, mods: { shiftKey: boolean; altKey: boolean }) => void;
}

/** Press sobre o selecionado (ou filho) cuja promoção ao pai só é decidida ao soltar. */
interface PendingPromote {
  x: number;
  y: number;
  target: HTMLElement;
  selected: HTMLElement;
  dragged: boolean;
  cleanup: () => void;
}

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

export class SelectionEngine {
  private enabled = false;
  private hoveredElement: HTMLElement | null = null;
  private selectedElement: HTMLElement | null = null;
  private selectedElements: HTMLElement[] = [];
  private lastHandledPointerTime = 0;
  private lastPointerDownTime = 0;
  private lastPointerDownTarget: HTMLElement | null = null;
  private pendingPromote: PendingPromote | null = null;
  private callbacks: SelectionEngineCallbacks;

  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundDoubleClick: (e: MouseEvent) => void;
  private boundWheelDrilldown: (e: WheelEvent) => void;

  constructor(callbacks: SelectionEngineCallbacks) {
    this.callbacks = callbacks;
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundDoubleClick = this.handleDoubleClick.bind(this);
    this.boundWheelDrilldown = this.handleWheelDrilldown.bind(this);
  }

  public enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    // Iframes engoliriam hover/clique (eventos do frame não chegam ao documento pai): durante o modo
    // edição ficam sem hit-testing e são resolvidos por geometria como caixa opaca.
    setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, true);
    window.addEventListener('mousemove', this.boundMouseMove, true);
    window.addEventListener('pointerdown', this.boundPointerDown, true);
    window.addEventListener('mousedown', this.boundMouseDown, true);
    window.addEventListener('dblclick', this.boundDoubleClick, true);
    window.addEventListener('wheel', this.boundWheelDrilldown, { capture: true, passive: false });
  }

  public disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    setIframeHitTesting(typeof document !== 'undefined' ? document : undefined, false);
    window.removeEventListener('mousemove', this.boundMouseMove, true);
    window.removeEventListener('pointerdown', this.boundPointerDown, true);
    window.removeEventListener('mousedown', this.boundMouseDown, true);
    window.removeEventListener('dblclick', this.boundDoubleClick, true);
    window.removeEventListener('wheel', this.boundWheelDrilldown, true);
    this.cancelPendingPromote();
    this.setHoveredElement(null);
  }

  public getSelectedElement(): HTMLElement | null {
    return this.selectedElement;
  }

  public getSelectedElements(): HTMLElement[] {
    return [...this.selectedElements];
  }

  public isElementSelected(el: HTMLElement): boolean {
    return this.selectedElements.includes(el);
  }

  public getHoveredElement(): HTMLElement | null {
    return this.hoveredElement;
  }

  public selectElementProgrammatically(el: HTMLElement | null, isMulti = false): void {
    if (!el) {
      if (typeof document !== 'undefined') {
        document.querySelectorAll?.('[data-ajeito-editing-base]').forEach((node) => {
          node.removeAttribute('data-ajeito-editing-base');
        });
      }
      this.selectedElement = null;
      this.selectedElements = [];
      this.callbacks.onSelectChange(null, null, []);
      this.callbacks.onMultiSelectChange?.([], null);
      return;
    }

    if (isMulti) {
      const idx = this.selectedElements.indexOf(el);
      if (idx !== -1) {
        // Toggle off (remove da multi-seleção)
        this.selectedElements.splice(idx, 1);
        this.selectedElement = this.selectedElements[this.selectedElements.length - 1] || null;
      } else {
        // Adiciona à multi-seleção
        this.selectedElements.push(el);
        this.selectedElement = el;
      }
    } else {
      // Seleção única
      this.selectedElements = [el];
      this.selectedElement = el;
    }

    const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
    this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
    this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
  }

  public toggleElementSelection(el: HTMLElement): void {
    this.selectElementProgrammatically(el, true);
  }

  public selectMultipleElements(els: HTMLElement[]): void {
    this.selectedElements = [...els];
    this.selectedElement = els[els.length - 1] || null;
    const listCtx = this.selectedElement ? SelectionEngine.detectListContext(this.selectedElement) : null;
    this.callbacks.onSelectChange(this.selectedElement, listCtx, [...this.selectedElements]);
    this.callbacks.onMultiSelectChange?.([...this.selectedElements], this.selectedElement);
  }

  public clearSelection(): void {
    this.selectElementProgrammatically(null);
  }

  /**
   * Obtém a hierarquia de ancestrais visíveis de um elemento até o document.body
   * para exibição na barra de breadcrumbs.
   */
  public static getElementHierarchy(el: HTMLElement, maxDepth = 6): HTMLElement[] {
    const hierarchy: HTMLElement[] = [el];
    let parent = composedParentElement(el);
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
      parent = composedParentElement(parent);
    }
    return hierarchy;
  }

  /**
   * Sobe um nível na árvore DOM (ex: do Átomo `<button>` ou link `<a>` para a Molécula `.card` pai).
   */
  public selectParentElement(): HTMLElement | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    // Pai composto: no topo de uma shadow root ABERTA sobe para o host (web component da app).
    let parent = composedParentElement(base);
    while (parent && parent !== document.body && parent !== document.documentElement) {
      if (parent.id === 'ajeito-root' || parent.hasAttribute('data-ajeito-ignore')) {
        parent = composedParentElement(parent);
        continue;
      }
      const rect = parent.getBoundingClientRect();
      // Pula wrappers invisíveis de 0px
      if (rect.width > 2 && rect.height > 2) {
        this.selectElementProgrammatically(parent);
        return parent;
      }
      parent = composedParentElement(parent);
    }
    return null;
  }

  /**
   * Desce um nível na árvore DOM para o primeiro filho visível.
   */
  public selectFirstChildElement(): HTMLElement | null {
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

  /**
   * Salto entre componentes React: sobe diretamente para o nó DOM do componente React pai,
   * saltando wrappers intermediários não-semânticos (divs, spans).
   */
  public selectParentComponent(): HTMLElement | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    const parentComp = findParentReactComponent(base);
    if (parentComp && parentComp.domElement) {
      this.selectElementProgrammatically(parentComp.domElement);
      return parentComp.domElement;
    }

    return this.selectParentElement();
  }

  /**
   * Salto entre componentes React: desce diretamente para o nó DOM do primeiro componente React filho.
   */
  public selectChildComponent(): HTMLElement | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    const childComp = findChildReactComponent(base);
    if (childComp && childComp.domElement) {
      this.selectElementProgrammatically(childComp.domElement);
      return childComp.domElement;
    }

    return this.selectFirstChildElement();
  }

  /**
   * Navegação hierárquica ascendente combinada (Shift+Enter):
   * Tenta primeiro o salto para o componente React pai; se não houver componente distinto,
   * sobe para o próximo container DOM visível.
   */
  public selectParentComponentOrElement(): {
    element: HTMLElement;
    name: string;
    isComponent: boolean;
  } | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    const parentComp = findParentReactComponent(base);
    if (parentComp && parentComp.domElement && parentComp.domElement !== base) {
      this.selectElementProgrammatically(parentComp.domElement);
      return {
        element: parentComp.domElement,
        name: parentComp.componentName,
        isComponent: true,
      };
    }

    const parent = this.selectParentElement();
    if (parent) {
      return {
        element: parent,
        name: parent.tagName.toLowerCase(),
        isComponent: false,
      };
    }

    return null;
  }

  /**
   * Navegação hierárquica descendente combinada (Enter):
   * Tenta primeiro o salto para o primeiro componente React filho; se não houver componente,
   * desce para o primeiro nó DOM filho visível.
   */
  public selectChildComponentOrElement(): {
    element: HTMLElement;
    name: string;
    isComponent: boolean;
  } | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    const childComp = findChildReactComponent(base);
    if (childComp && childComp.domElement && childComp.domElement !== base) {
      this.selectElementProgrammatically(childComp.domElement);
      return {
        element: childComp.domElement,
        name: childComp.componentName,
        isComponent: true,
      };
    }

    const child = this.selectFirstChildElement();
    if (child) {
      return {
        element: child,
        name: child.tagName.toLowerCase(),
        isComponent: false,
      };
    }

    return null;
  }

  /**
   * Obtém a hierarquia de componentes React para exibição nos Breadcrumbs.
   */
  public static getReactComponentHierarchy(el: HTMLElement, maxDepth = 6): ReactComponentHierarchyItem[] {
    return getReactComponentHierarchy(el, maxDepth);
  }

  /**
   * Detecta se um elemento faz parte de uma lista renderizada via `.map()` / `v-for`
   * analisando os elementos irmãos dentro do mesmo container pai.
   */
  private static readonly GENERIC_CLASSES = new Set([
    // utilitárias de layout/display genéricas (Tailwind): não identificam "o tipo" do item
    'flex', 'grid', 'block', 'inline', 'inline-block', 'inline-flex', 'inline-grid', 'hidden', 'contents',
    'flow-root', 'table', 'relative', 'absolute', 'fixed', 'sticky', 'static', 'container',
    // classes de estado: variam entre itens da mesma lista
    'active', 'selected', 'current', 'open', 'opened', 'disabled', 'checked', 'expanded', 'collapsed',
    'show', 'shown', 'visible', 'hover', 'focus', 'focused', 'highlight', 'highlighted',
  ]);

  private static meaningfulClasses(el: HTMLElement): string[] {
    return Array.from(el.classList).filter(
      (c) =>
        !SelectionEngine.GENERIC_CLASSES.has(c) &&
        !c.includes(':') &&
        !c.startsWith('is-') &&
        !c.startsWith('has-')
    );
  }

  private static sameClassSet(a: HTMLElement, b: HTMLElement): boolean {
    const ac = Array.from(a.classList);
    return ac.length === b.classList.length && ac.every((c) => b.classList.contains(c));
  }

  public static detectListContext(el: HTMLElement): ListContextInfo {
    const defaultCtx: ListContextInfo = {
      isLikelyListItem: false,
      siblingCount: 1,
      itemIndex: 0,
      listScope: 'all-items',
    };

    // Verifica o próprio elemento ou o container imediato caso o usuário tenha clicado dentro de um card
    let candidate: HTMLElement | null = el;
    for (let depth = 0; depth < 3 && candidate && candidate !== document.body; depth++) {
      const parent: HTMLElement | null = candidate.parentElement;
      if (!parent) break;

      const validChildren = Array.from(parent.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );

      if (validChildren.length >= 2) {
        const targetTag = candidate.tagName;
        const targetClasses = SelectionEngine.meaningfulClasses(candidate);

        const matchingSiblings = validChildren.filter((sib) => {
          if (sib.tagName !== targetTag) return false;
          if (sib === candidate) return true;
          if (targetClasses.length > 0) {
            // Simétrico: basta compartilhar alguma classe significativa (ignora estado/utilitárias genéricas)
            return targetClasses.some((c) => sib.classList.contains(c));
          }
          // Sem classe significativa: só casa com irmão de conjunto de classes idêntico (inclui "sem classe")
          return SelectionEngine.sameClassSet(candidate!, sib);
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

  private resolveTargetElementAtPoint(clientX: number, clientY: number): HTMLElement | null {
    // Desce por shadow roots ABERTAS da app (equivale a composedPath()[0]); nunca na do #ajeito-root.
    const rawEl = deepElementFromPoint(document, clientX, clientY, SelectionEngine.isOpaqueShadowHost);
    if (!rawEl) return null;

    // Camada travada no painel de camadas (e UI interna) usa data-ajeito-ignore: nem hover nem seleção
    // pelo canvas, para o elemento e todos os seus descendentes (atravessando hosts de shadow root).
    if (typeof rawEl.closest === 'function' && composedClosest(rawEl, '[data-ajeito-ignore]')) return null;

    // Iframe sem hit-testing (modo edição): o ponto caiu no que está atrás do frame. Seleciona o próprio
    // <iframe> como caixa opaca; o conteúdo interno nunca é tocado.
    const frame = SelectionEngine.documentHasIframe() ? findIframeAtPoint(rawEl, clientX, clientY) : null;
    if (frame) {
      return composedClosest(frame, '[data-ajeito-ignore], #ajeito-root') ? null : frame;
    }

    // Se for um elemento interno de um <svg> (<path>, <circle>, <rect>, <svg>), localiza o elemento clicável ou container HTML
    if (rawEl instanceof SVGElement) {
      const closestClickable = rawEl.closest('button, a, [role="button"]');
      if (closestClickable instanceof HTMLElement) {
        return closestClickable;
      }
      let curr: Element | null = rawEl;
      while (curr && !(curr instanceof HTMLElement)) {
        curr = curr.parentElement;
      }
      if (curr instanceof HTMLElement && curr !== document.body && curr.id !== 'ajeito-root') {
        return curr;
      }
    }

    if (!(rawEl instanceof HTMLElement)) return null;
    if (rawEl.id === 'ajeito-root' || composedClosest(rawEl, '#ajeito-root')) return null;
    if (rawEl.closest('astro-dev-toolbar')) return null;
    if (rawEl.tagName.startsWith('ASTRO-')) return null;
    if (IGNORED_TAGS.has(rawEl.tagName)) return null;

    // Tratamento de Stretched Link (Tailwind card pattern: <a class="absolute inset-0">)
    // Se o elemento clicado for um link <a> cujo tamanho cobre quase 100% do pai, o usuário clicou no card!
    if (rawEl.tagName === 'A' && rawEl.parentElement) {
      const parent = rawEl.parentElement;
      if (parent !== document.body && parent !== document.documentElement) {
        const aRect = rawEl.getBoundingClientRect();
        const pRect = parent.getBoundingClientRect();
        const isStretchedOverlay =
          pRect.width > 24 &&
          pRect.height > 24 &&
          Math.abs(aRect.width - pRect.width) <= 8 &&
          Math.abs(aRect.height - pRect.height) <= 8;

        if (isStretchedOverlay && this.selectedElement !== parent) {
          return parent.closest('[data-ajeito-ignore]') ? null : parent;
        }
      }
    }

    return rawEl;
  }

  /** Host cuja shadow root não pertence à app (UI do Ajeito / camada travada): não descer nele. */
  private static isOpaqueShadowHost(el: Element): boolean {
    return el.id === 'ajeito-root' || (typeof el.hasAttribute === 'function' && el.hasAttribute('data-ajeito-ignore'));
  }

  /** Atalho barato: só procura iframe por geometria se a página tiver algum. */
  private static documentHasIframe(): boolean {
    try {
      return typeof document.querySelector === 'function' && document.querySelector('iframe') !== null;
    } catch {
      return false;
    }
  }

  private setHoveredElement(el: HTMLElement | null): void {
    if (this.hoveredElement === el) return;
    this.hoveredElement = el;
    this.callbacks.onHoverChange(el);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.enabled) return;
    if (EventShield.isEventInsideAjeitoUI(e)) {
      this.setHoveredElement(null);
      return;
    }

    const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
      this.setHoveredElement(null);
      return;
    }
    this.setHoveredElement(target);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.enabled || e.button !== 0) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    // Um novo press descarta qualquer promoção pendente de um press anterior que nunca foi solto.
    this.cancelPendingPromote();

    const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target) {
      if (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]'))) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      // Segundo pointerdown rápido no mesmo alvo = início de duplo clique: não sobe para o pai,
      // senão a edição inline (dblclick) abriria no container em vez do texto clicado.
      const isDoubleClickSequence = isDoublePress(
        { time: this.lastPointerDownTime, target: this.lastPointerDownTarget },
        now,
        target
      );
      this.lastPointerDownTime = now;
      this.lastPointerDownTarget = target;
      this.lastHandledPointerTime = now;

      // Multi-seleção com Shift+Click (sem arraste)
      if (e.shiftKey) {
        this.selectElementProgrammatically(target, true);
        return;
      }

      // Se havia múltiplos elementos e o usuário clicou sem Shift, seleciona apenas este
      if (this.selectedElements.length > 1) {
        this.selectElementProgrammatically(target, false);
        return;
      }

      const mods = { shiftKey: e.shiftKey, altKey: e.altKey };

      // Press no elemento já selecionado (ou num filho): NÃO sobe para o pai agora. Se o usuário
      // arrastar (>= 6px) o selecionado é movido sem perder a seleção; só um clique (soltar sem
      // mover) promove ao container pai (Card / List / Div), resolvido em resolvePendingPromote.
      if (
        !isDoubleClickSequence &&
        this.selectedElement &&
        (target === this.selectedElement || this.selectedElement.contains(target))
      ) {
        this.beginPendingPromote(e.clientX, e.clientY, target, this.selectedElement);
        this.callbacks.onPointerDownOnSelection?.(e.clientX, e.clientY, mods);
        return;
      }

      this.selectElementProgrammatically(target, false);
      this.callbacks.onPointerDownOnSelection?.(e.clientX, e.clientY, mods);
    }
  }

  /**
   * Registra a promoção pendente e os ouvintes (window, captura) que a resolvem:
   * pointermove marca "arrastou" ao passar do limiar; pointerup decide; pointercancel descarta.
   */
  private beginPendingPromote(x: number, y: number, target: HTMLElement, selected: HTMLElement): void {
    this.cancelPendingPromote();

    const onMove = (ev: PointerEvent) => {
      const pending = this.pendingPromote;
      if (!pending || pending.dragged) return;
      if (
        resolvePressOutcome({
          startX: pending.x,
          startY: pending.y,
          endX: ev.clientX,
          endY: ev.clientY,
          threshold: PRESS_DRAG_THRESHOLD_PX,
        }) === 'drag'
      ) {
        pending.dragged = true;
      }
    };
    const onUp = (ev: PointerEvent) => this.resolvePendingPromote(ev.clientX, ev.clientY);
    const onCancel = () => this.cancelPendingPromote();

    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);

    this.pendingPromote = {
      x,
      y,
      target,
      selected,
      dragged: false,
      cleanup: () => {
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onCancel, true);
      },
    };
  }

  private resolvePendingPromote(endX: number, endY: number): void {
    const pending = this.pendingPromote;
    if (!pending) return;
    this.cancelPendingPromote();
    if (!this.enabled) return;

    const outcome = resolvePressOutcome({
      startX: pending.x,
      startY: pending.y,
      endX,
      endY,
    });
    // Arraste (mesmo que o ponteiro tenha voltado ao ponto inicial) nunca promove.
    if (pending.dragged || outcome === 'drag') return;
    // A seleção mudou no meio do gesto (Esc, camadas, atalho): nada a promover.
    if (this.selectedElement !== pending.selected) return;

    if (!this.selectParentElement()) {
      this.selectElementProgrammatically(pending.target, false);
    }
  }

  private cancelPendingPromote(): void {
    const pending = this.pendingPromote;
    this.pendingPromote = null;
    if (pending) pending.cleanup();
  }

  private handleMouseDown(e: MouseEvent): void {
    if (!this.enabled || e.button !== 0) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    // Se o pointerdown acabou de processar este clique, ignora o mousedown sintético
    if (Date.now() - this.lastHandledPointerTime < 250) {
      return;
    }

    const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target) {
      if (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]'))) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (e.shiftKey) {
        this.selectElementProgrammatically(target, true);
        return;
      }

      this.selectElementProgrammatically(target, false);
    }
  }

  private handleDoubleClick(e: MouseEvent): void {
    if (!this.enabled) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    const target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    const isVoidOrExcluded =
      !target ||
      IGNORED_TAGS.has(target.tagName) ||
      ['IMG', 'VIDEO', 'CANVAS', 'HR', 'BR', 'IFRAME', 'AUDIO'].includes(target.tagName);
    const hasText = Boolean(target && (target.textContent || '').trim().length > 0);
    // Permite edição de texto em botões, títulos, spans, badges e cards com ícones filhos
    const isAcceptableTextContainer =
      target &&
      !isVoidOrExcluded &&
      hasText &&
      (target.children.length <= 6 || Array.from(target.children).every((c) => ['SVG', 'I', 'SPAN', 'STRONG', 'B', 'EM', 'U', 'CODE', 'SMALL', 'A'].includes(c.tagName.toUpperCase())));

    if (target && isAcceptableTextContainer) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onDoubleClickInlineEdit(target);
    }
  }

  /**
   * Scroll-Wheel Drill-down: Segurar `Alt` + Rolar o mouse navega pela hierarquia
   * (Rolar para cima = sobe para a Molécula/Organismo pai; Rolar para baixo = desce para o Átomo filho).
   */
  private handleWheelDrilldown(e: WheelEvent): void {
    if (!this.enabled || !e.altKey) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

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
