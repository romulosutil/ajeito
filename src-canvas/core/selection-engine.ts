/**
 * Ajeito — Selection Engine (Raycasting, Alt+Scroll Drill-down, Stretched Links e Detecção de `.map()`)
 * Permite selecionar qualquer elemento sem abrir o DevTools, navegar entre
 * Átomo <-> Molécula <-> Organismo girando a roda do mouse com `Alt` pressionado,
 * subir para containers pais (Cards, Listas, Sections) e detectar listas repetidas.
 */

import type { ListContextInfo } from '../types/schema';
import { EventShield } from './event-shield';

export interface SelectionEngineCallbacks {
  onHoverChange: (el: HTMLElement | null) => void;
  onSelectChange: (el: HTMLElement | null, listContext: ListContextInfo | null) => void;
  onDoubleClickInlineEdit: (el: HTMLElement) => void;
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
    window.addEventListener('mousemove', this.boundMouseMove, true);
    window.addEventListener('pointerdown', this.boundPointerDown, true);
    window.addEventListener('mousedown', this.boundMouseDown, true);
    window.addEventListener('dblclick', this.boundDoubleClick, true);
    window.addEventListener('wheel', this.boundWheelDrilldown, { capture: true, passive: false });
  }

  public disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    window.removeEventListener('mousemove', this.boundMouseMove, true);
    window.removeEventListener('pointerdown', this.boundPointerDown, true);
    window.removeEventListener('mousedown', this.boundMouseDown, true);
    window.removeEventListener('dblclick', this.boundDoubleClick, true);
    window.removeEventListener('wheel', this.boundWheelDrilldown, true);
    this.setHoveredElement(null);
  }

  public getSelectedElement(): HTMLElement | null {
    return this.selectedElement;
  }

  public getHoveredElement(): HTMLElement | null {
    return this.hoveredElement;
  }

  public selectElementProgrammatically(el: HTMLElement | null): void {
    this.selectedElement = el;
    const listCtx = el ? SelectionEngine.detectListContext(el) : null;
    this.callbacks.onSelectChange(el, listCtx);
  }

  /**
   * Obtém a hierarquia de ancestrais visíveis de um elemento até o document.body
   * para exibição na barra de breadcrumbs.
   */
  public static getElementHierarchy(el: HTMLElement, maxDepth = 6): HTMLElement[] {
    const hierarchy: HTMLElement[] = [el];
    let parent = el.parentElement;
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
      parent = parent.parentElement;
    }
    return hierarchy;
  }

  /**
   * Sobe um nível na árvore DOM (ex: do Átomo `<button>` ou link `<a>` para a Molécula `.card` pai).
   */
  public selectParentElement(): HTMLElement | null {
    const base = this.selectedElement || this.hoveredElement;
    if (!base) return null;

    let parent = base.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      if (parent.id === 'ajeito-root' || parent.hasAttribute('data-ajeito-ignore')) {
        parent = parent.parentElement;
        continue;
      }
      const rect = parent.getBoundingClientRect();
      // Pula wrappers invisíveis de 0px
      if (rect.width > 2 && rect.height > 2) {
        this.selectElementProgrammatically(parent);
        return parent;
      }
      parent = parent.parentElement;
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
   * Detecta se um elemento faz parte de uma lista renderizada via `.map()` / `v-for`
   * analisando os elementos irmãos dentro do mesmo container pai.
   */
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
      const parent = candidate.parentElement;
      if (!parent) break;

      const validChildren = Array.from(parent.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );

      if (validChildren.length >= 2) {
        const targetTag = candidate.tagName;
        const targetFirstClass = candidate.classList[0] || '';

        const matchingSiblings = validChildren.filter((sib) => {
          if (sib.tagName !== targetTag) return false;
          if (targetFirstClass && sib.classList.contains(targetFirstClass)) return true;
          return candidate!.classList.length === 0 && sib.classList.length === 0;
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
    const rawEl = document.elementFromPoint(clientX, clientY);
    if (!rawEl) return null;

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
    if (rawEl.id === 'ajeito-root' || rawEl.closest('#ajeito-root')) return null;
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
          return parent;
        }
      }
    }

    return rawEl;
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
    this.setHoveredElement(target);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.enabled || e.button !== 0) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target) {
      e.preventDefault();
      e.stopPropagation();

      // Clique no elemento já selecionado: sobe para o container pai (Card / List / Div)
      if (this.selectedElement && (target === this.selectedElement || this.selectedElement.contains(target))) {
        const parent = this.selectParentElement();
        if (parent) return;
      }

      this.selectElementProgrammatically(target);
    }
  }

  private handleMouseDown(e: MouseEvent): void {
    if (!this.enabled || e.button !== 0) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    const target = this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target) {
      e.preventDefault();
      e.stopPropagation();
      this.selectElementProgrammatically(target);
    }
  }

  private handleDoubleClick(e: MouseEvent): void {
    if (!this.enabled) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    const target = this.selectedElement || this.resolveTargetElementAtPoint(e.clientX, e.clientY);
    if (target && target.children.length <= 2 && (target.textContent || '').trim().length > 0) {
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
