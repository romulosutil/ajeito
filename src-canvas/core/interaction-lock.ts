/**
 * Ajeito — Trava global de interação ("tela travada" enquanto o agente aplica o payload)
 * Registra, UMA vez e ANTES de todos os outros módulos do canvas (EventShield, SelectionEngine,
 * DragEngine, HUD...), ouvintes na fase de captura do `window`. Com a trava ligada eles param
 * qualquer ponteiro, roda, toque e teclado fora da raiz permitida (o cartão do overlay), tanto na
 * página quanto no próprio canvas: como rodam primeiro, `stopImmediatePropagation` impede que
 * seleção, gizmos, HUD e atalhos (Ctrl+Z, Alt+L, setas, Esc) vejam o evento. Desligada, não faz nada.
 */

const POINTER_EVENTS = [
  'pointerdown',
  'pointerup',
  'pointermove',
  'mousedown',
  'mouseup',
  'mousemove',
  'mouseover',
  'click',
  'dblclick',
  'auxclick',
  'contextmenu',
  'touchstart',
  'touchmove',
  'touchend',
  'dragstart',
  'drop',
  'selectstart',
  'submit',
];
const KEY_EVENTS = ['keydown', 'keyup', 'keypress'];
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

const FOCUSABLE_SELECTOR = 'button, [href], input, [tabindex]';

export class InteractionLock {
  private locked = false;
  private allowRoot: HTMLElement | null = null;
  private onEscape?: () => void;
  private win: Window | null;
  private readonly onPointer = (e: Event) => this.handlePointer(e);
  private readonly onWheel = (e: Event) => this.handleWheel(e as WheelEvent);
  private readonly onKey = (e: Event) => this.handleKey(e as KeyboardEvent);
  private readonly onFocusIn = (e: Event) => this.handleFocusIn(e);

  constructor(win: Window | null = typeof window !== 'undefined' ? window : null) {
    this.win = win;
    if (!win || typeof win.addEventListener !== 'function') return;
    const opts = { capture: true, passive: false };
    for (const name of POINTER_EVENTS) win.addEventListener(name, this.onPointer, opts);
    win.addEventListener('wheel', this.onWheel, opts);
    for (const name of KEY_EVENTS) win.addEventListener(name, this.onKey, true);
    win.addEventListener('focusin', this.onFocusIn, true);
  }

  /** Liga a trava. `allowRoot`: única subárvore que continua recebendo ponteiro e foco. */
  public lock(allowRoot: HTMLElement, onEscape?: () => void): void {
    this.locked = true;
    this.allowRoot = allowRoot;
    this.onEscape = onEscape;
  }

  public unlock(): void {
    this.locked = false;
    this.allowRoot = null;
    this.onEscape = undefined;
  }

  public isLocked(): boolean {
    return this.locked;
  }

  /** O evento nasceu dentro da raiz permitida? (composedPath enxerga através do Shadow DOM.) */
  public isInsideAllowed(e: Event): boolean {
    const root = this.allowRoot;
    if (!root) return false;
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      if (path && path.length > 0) return path.includes(root);
    }
    const target = e.target as Node | null;
    return Boolean(target && typeof root.contains === 'function' && root.contains(target));
  }

  private block(e: Event, preventDefault = true): void {
    if (preventDefault && e.cancelable !== false) e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  private handlePointer(e: Event): void {
    if (!this.locked || this.isInsideAllowed(e)) return;
    this.block(e);
  }

  /** A roda nunca rola a página; dentro do cartão rola só a lista marcada com `data-ajeito-scroll`. */
  private handleWheel(e: WheelEvent): void {
    if (!this.locked) return;
    if (this.isInsideAllowed(e) && typeof e.composedPath === 'function') {
      const scroller = e.composedPath().find(
        (n) => (n as HTMLElement)?.hasAttribute?.('data-ajeito-scroll')
      ) as HTMLElement | undefined;
      if (scroller) scroller.scrollTop += Number(e.deltaY) || 0;
    }
    this.block(e);
  }

  private focusables(): HTMLElement[] {
    const root = this.allowRoot;
    if (!root || typeof root.querySelectorAll !== 'function') return [];
    return (Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)) as HTMLElement[]).filter(
      (el) => !(el as HTMLButtonElement).disabled && el.getAttribute('tabindex') !== '-1' && !el.hasAttribute('disabled')
    );
  }

  /** O evento/foco está dentro de uma região rolável (`[data-ajeito-scroll]`) contida em `allowRoot`? */
  private isInsideScrollRegion(e: Event): boolean {
    const root = this.allowRoot;
    if (!root || !this.isInsideAllowed(e)) return false;
    if (typeof e.composedPath === 'function') {
      for (const node of e.composedPath()) {
        if ((node as HTMLElement)?.hasAttribute?.('data-ajeito-scroll')) return true;
        if (node === root) break;
      }
    }
    const target = (e.target as HTMLElement | null) ?? this.activeInside();
    const scroller = typeof target?.closest === 'function' ? target.closest('[data-ajeito-scroll]') : null;
    return Boolean(scroller && typeof root.contains === 'function' && root.contains(scroller));
  }

  /**
   * Teclado: ninguém além do overlay vê a tecla (stopImmediatePropagation sempre). O padrão do
   * navegador só passa para ativar o botão focado (Enter/Espaço), rolar regiões `[data-ajeito-scroll]`
   * focadas dentro do cartão e atalhos do próprio navegador (F5, Ctrl+R, zoom, DevTools). Tab circula no cartão.
   */
  private handleKey(e: KeyboardEvent): void {
    if (!this.locked) return;
    const inside = this.isInsideAllowed(e);
    const key = typeof e.key === 'string' ? e.key : '';
    if (e.type === 'keydown' && key === 'Escape' && this.onEscape && !e.isComposing) {
      this.block(e);
      this.onEscape();
      return;
    }
    if (e.type === 'keydown' && key === 'Tab') {
      this.block(e);
      this.cycleFocus(e.shiftKey);
      return;
    }
    const activation = inside && (key === 'Enter' || key === ' ' || key === 'Spacebar');
    const scrollInAllowed = SCROLL_KEYS.has(key) && this.isInsideScrollRegion(e);
    const browserShortcut =
      /^F\d{1,2}$/.test(key) || ((e.ctrlKey || e.metaKey) && !['z', 'y', 'a'].includes(key.toLowerCase()));
    this.block(e, !(activation || scrollInAllowed || browserShortcut));
  }

  private cycleFocus(backwards: boolean): void {
    const list = this.focusables();
    const root = this.allowRoot;
    if (list.length === 0) {
      root?.focus?.({ preventScroll: true });
      return;
    }
    const active = this.activeInside();
    const idx = active ? list.indexOf(active) : -1;
    const next = backwards
      ? list[idx <= 0 ? list.length - 1 : idx - 1]
      : list[idx < 0 || idx >= list.length - 1 ? 0 : idx + 1];
    next.focus?.({ preventScroll: true });
  }

  private activeInside(): HTMLElement | null {
    const root = this.allowRoot;
    if (!root) return null;
    const rootNode = typeof root.getRootNode === 'function' ? (root.getRootNode() as Document | ShadowRoot) : null;
    const active = (rootNode && (rootNode as ShadowRoot).activeElement) as HTMLElement | null;
    return active && typeof root.contains === 'function' && root.contains(active) ? active : null;
  }

  /** Foco que escapa do cartão (clique programático, autofocus da página) volta para ele. */
  private handleFocusIn(e: Event): void {
    if (!this.locked || this.isInsideAllowed(e)) return;
    e.stopImmediatePropagation();
    this.allowRoot?.focus?.({ preventScroll: true });
  }

  /** Remove os ouvintes (testes / desmontagem). */
  public destroy(): void {
    const win = this.win;
    this.unlock();
    if (!win || typeof win.removeEventListener !== 'function') return;
    for (const name of POINTER_EVENTS) win.removeEventListener(name, this.onPointer, true);
    win.removeEventListener('wheel', this.onWheel, true);
    for (const name of KEY_EVENTS) win.removeEventListener(name, this.onKey, true);
    win.removeEventListener('focusin', this.onFocusIn, true);
  }
}
