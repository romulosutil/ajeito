/**
 * Ajeito — Event Shield (Bloqueador de Eventos Nativos da Página)
 * Quando o modo de edição do Ajeito está ativo ("Editar"), este módulo intercepta
 * cliques, submits de formulários e navegação de links `<a href>` na fase de captura
 * (`useCapture: true`), permitindo que o usuário clique em botões de Checkout/Login
 * para editá-los sem disparar as ações reais da aplicação.
 */

import { isAccessibleHandleTarget } from './accessible-handle';

export interface EventShieldCallbacks {
  onUndoShortcut?: () => void;
  onRedoShortcut?: () => void;
  onEscapePressed?: () => void;
  onArrowNudge?: (dx: number, dy: number, isShiftHeld: boolean) => void;
  onSelectParentShortcut?: () => void;
  onSelectChildShortcut?: () => void;
  onToggleLayersShortcut?: () => void;
}

/** Tipos de <input> sem entrada de texto (sem undo nativo): Ctrl+Z vai para o undo global. */
const NON_TEXT_INPUT_TYPES = new Set([
  'color', 'range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image', 'hidden',
]);

export class EventShield {
  private active = false;
  private isInlineEditingText = false;
  private callbacks: EventShieldCallbacks;

  private boundPointerInterceptor: (e: Event) => void;
  private boundKeydownInterceptor: (e: KeyboardEvent) => void;

  constructor(callbacks: EventShieldCallbacks = {}) {
    this.callbacks = callbacks;
    this.boundPointerInterceptor = this.handlePointerOrFormEvent.bind(this);
    this.boundKeydownInterceptor = this.handleKeydown.bind(this);
  }

  /**
   * Verifica se o evento originou dentro da UI isolada do próprio Ajeito (`#ajeito-root`).
   */
  public static isEventInsideAjeitoUI(e: Event): boolean {
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      for (const node of path) {
        if (node instanceof HTMLElement && node.id === 'ajeito-root') {
          return true;
        }
      }
    }
    const target = e.target as HTMLElement | null;
    return Boolean(target && target.closest && target.closest('#ajeito-root'));
  }

  /**
   * Alvo do teclado é um campo editável da PÁGINA (input/textarea/select/contenteditable)?
   * Usa o primeiro nó de composedPath() para enxergar dentro de Shadow DOM aberto.
   */
  public static isEditableKeyTarget(e: Event): boolean {
    let node: unknown = e.target;
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      if (path && path.length > 0) node = path[0];
    }
    const el = node as HTMLElement | null;
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  /**
   * O alvo do teclado aceita digitação de texto (input textual/number editável, textarea, contenteditable)?
   * Nesses campos Ctrl+Z / Ctrl+Y pertencem ao undo NATIVO do campo. Controles não textuais do HUD
   * (input color/range/checkbox, botões, select, campos readonly/disabled) não têm undo nativo: ali o
   * Ctrl+Z deve acionar o undo global do Ajeito.
   */
  public static isTextEntryTarget(e: Event): boolean {
    let node: unknown = e.target;
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      if (path && path.length > 0) node = path[0];
    }
    const el = node as HTMLElement | null;
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    if (tag === 'TEXTAREA') return !(el as HTMLTextAreaElement).readOnly && !(el as HTMLTextAreaElement).disabled;
    if (tag === 'INPUT') {
      const input = el as HTMLInputElement;
      if (input.readOnly || input.disabled) return false;
      const type = String(input.type || input.getAttribute?.('type') || 'text').toLowerCase();
      return !NON_TEXT_INPUT_TYPES.has(type);
    }
    return false;
  }

  public enable(): void {
    if (this.active) return;
    this.active = true;

    const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
    for (const evtName of blockedEvents) {
      window.addEventListener(evtName, this.boundPointerInterceptor, true);
    }
    window.addEventListener('keydown', this.boundKeydownInterceptor, true);
  }

  public disable(): void {
    if (!this.active) return;
    this.active = false;

    const blockedEvents = ['click', 'dblclick', 'submit', 'auxclick'];
    for (const evtName of blockedEvents) {
      window.removeEventListener(evtName, this.boundPointerInterceptor, true);
    }
    window.removeEventListener('keydown', this.boundKeydownInterceptor, true);
  }

  public isActive(): boolean {
    return this.active;
  }

  public setInlineEditingText(editing: boolean): void {
    this.isInlineEditingText = editing;
  }

  private handlePointerOrFormEvent(e: Event): void {
    if (!this.active) return;

    // Nunca bloqueia interações dentro do HUD ou da TopBar do Ajeito
    if (EventShield.isEventInsideAjeitoUI(e)) {
      return;
    }

    // O cursor é posicionado por mousedown. No duplo clique, preserve a seleção nativa de palavras,
    // sempre bloqueando a propagação para os handlers da página.
    if (this.isInlineEditingText && e.type === 'dblclick') {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')))) {
        e.stopImmediatePropagation();
        return;
      }
    }

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  /** Trata Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z e Ctrl/Cmd+Y. Retorna true se o evento foi consumido. */
  private dispatchUndoRedo(e: KeyboardEvent): boolean {
    if (!(e.ctrlKey || e.metaKey) || typeof e.key !== 'string') return false;
    if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onUndoShortcut?.();
      return true;
    }
    if ((e.key.toLowerCase() === 'z' && e.shiftKey) || (e.key.toLowerCase() === 'y' && !e.shiftKey)) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onRedoShortcut?.();
      return true;
    }
    return false;
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (!this.active) return;
    if (e.isComposing || e.keyCode === 229) return;
    const insideUi = EventShield.isEventInsideAjeitoUI(e);
    const dialogOpen = insideUi && e.composedPath?.().some((node) =>
      (node as HTMLDialogElement).nodeName === 'DIALOG' && (node as HTMLDialogElement).open);
    const layersShortcut = e.altKey && (e.key.toLowerCase() === 'l' || e.code === 'KeyL');
    if (layersShortcut && !dialogOpen && !this.isInlineEditingText && this.callbacks.onToggleLayersShortcut &&
      !(insideUi ? EventShield.isTextEntryTarget(e) : EventShield.isEditableKeyTarget(e))) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onToggleLayersShortcut();
      return;
    }
    if (dialogOpen) return;

    // Se o foco está num input dentro do #ajeito-root ou em edição de texto inline, não intercepta digitação
    if (insideUi || this.isInlineEditingText) {
      // Foco em controle NÃO textual do HUD (color, range, botões, scrubber em exibição): o undo/redo
      // global funciona. Em campo de texto/number digitável, durante edição inline ou com menu aberto,
      // o Ctrl+Z segue nativo.
      if (!this.isInlineEditingText && insideUi && !EventShield.isTextEntryTarget(e)) {
        if (this.dispatchUndoRedo(e)) return;
      }
      // Durante a edição inline o Esc pertence ao editor (cancelEdit). Se o shield fechasse o HUD
      // aqui, finishCurrentInlineEdit() confirmaria o texto antes do cancelamento.
      if (e.key === 'Escape' && !this.isInlineEditingText && this.callbacks.onEscapePressed) {
        this.callbacks.onEscapePressed();
      }
      return;
    }

    // Campo editável da página: Enter, setas e Ctrl+Z pertencem ao campo (só Esc segue global).
    if (EventShield.isEditableKeyTarget(e)) {
      if (e.key === 'Escape' && this.callbacks.onEscapePressed) {
        e.preventDefault();
        e.stopPropagation();
        this.callbacks.onEscapePressed();
      }
      return;
    }

    // Atalho Global: Shift+Enter para subir na hierarquia para o container/componente Pai (estilo Figma)
    if (e.key === 'Enter' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectParentShortcut) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onSelectParentShortcut();
      return;
    }

    // Atalho Global: Enter para descer na hierarquia para o elemento/componente Filho (estilo Figma drill-down)
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && this.callbacks.onSelectChildShortcut) {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onSelectChildShortcut();
      return;
    }

    // Atalho Global: Ctrl+Z / Cmd+Z (Desfazer) e Ctrl+Shift+Z / Cmd+Shift+Z / Ctrl+Y (Refazer)
    if (this.dispatchUndoRedo(e)) return;

    // Atalho Global: Escape para limpar seleção atual
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onEscapePressed?.();
      return;
    }

    // Atalho: Setas do teclado para Nudge de espaçamento (1px normal, 8px com Shift)
    // Alças acessíveis de canvas consomem as próprias setas sem acionar o nudge global.
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      if (isAccessibleHandleTarget(e)) return;
      if (this.callbacks.onArrowNudge) {
        e.preventDefault();
        e.stopPropagation();
        const step = e.shiftKey ? 8 : 1;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        this.callbacks.onArrowNudge(dx, dy, e.shiftKey);
      }
    }
  }
}
