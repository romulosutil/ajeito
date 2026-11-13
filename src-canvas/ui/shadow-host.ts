/**
 * Ajeito — Shadow DOM Host (`#ajeito-root`)
 * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
 * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
 * Implementa os tokens do design system "Inspector UI3" (neutros opacos, um acento azul).
 */

import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

export type AjeitoToastVariant = 'info' | 'success' | 'warning' | 'warn' | 'error';

export class ShadowHost {
  private hostElement: HTMLElement;
  private shadowRoot: ShadowRoot;
  private overlayLayer: HTMLElement;
  private uiLayer: HTMLElement;
  private toastContainer: HTMLElement;

  constructor() {
    const existing = document.getElementById('ajeito-root');
    if (existing) {
      existing.remove();
    }

    this.hostElement = document.createElement('div');
    this.hostElement.id = 'ajeito-root';
    this.hostElement.setAttribute('data-ajeito-ignore', 'true');

    // Garante que o host ocupe a viewport sem bloquear cliques nas áreas vazias
    Object.assign(this.hostElement.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '2147483647',
      margin: '0',
      padding: '0',
      border: 'none',
      background: 'transparent',
    });

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = ShadowHost.getIsolatedStylesheet();
    this.shadowRoot.appendChild(styleEl);

    // Injeta o datalist com a paleta oficial do Tailwind CSS para os color pickers
    const datalistContainer = document.createElement('div');
    datalistContainer.innerHTML = SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette');
    if (datalistContainer.firstElementChild) {
      this.shadowRoot.appendChild(datalistContainer.firstElementChild);
    }

    this.overlayLayer = document.createElement('div');
    this.overlayLayer.className = 'ajeito-overlay-layer';

    this.uiLayer = document.createElement('div');
    this.uiLayer.className = 'ajeito-ui-layer';

    this.toastContainer = document.createElement('div');
    this.toastContainer.className = 'ajeito-toast-container';
    this.toastContainer.setAttribute('aria-live', 'polite');

    this.shadowRoot.appendChild(this.overlayLayer);
    this.shadowRoot.appendChild(this.uiLayer);
    this.shadowRoot.appendChild(this.toastContainer);

    document.documentElement.appendChild(this.hostElement);
  }

  public getShadowRoot(): ShadowRoot {
    return this.shadowRoot;
  }

  public getOverlayLayer(): HTMLElement {
    return this.overlayLayer;
  }

  public getUILayer(): HTMLElement {
    return this.uiLayer;
  }

  /**
   * Exibe uma notificação Toast flutuante não-bloqueante dentro do Shadow DOM.
   * Variantes: info | success | warning (alias legado: warn) | error.
   */
  public showToast(message: string, variant: AjeitoToastVariant = 'info', durationMs = 3200): void {
    const kind = variant === 'warn' ? 'warning' : variant;

    const toast = document.createElement('div');
    toast.className = `ajeito-toast ajeito-toast--${kind}`;
    toast.setAttribute('role', kind === 'error' || kind === 'warning' ? 'alert' : 'status');

    const icon = document.createElement('span');
    icon.className = 'ajeito-toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = ShadowHost.getToastIcon(kind);

    const text = document.createElement('span');
    text.className = 'ajeito-toast-message';
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);
    this.toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('ajeito-toast--visible');
    });

    setTimeout(() => {
      toast.classList.remove('ajeito-toast--visible');
      setTimeout(() => toast.remove(), 220);
    }, durationMs);
  }

  private static getToastIcon(kind: 'info' | 'success' | 'warning' | 'error'): string {
    switch (kind) {
      case 'success':
        return AjeitoIcons.checkCircle2(14);
      case 'warning':
        return AjeitoIcons.alertTriangle(14);
      case 'error':
        return AjeitoIcons.alertCircle(14);
      default:
        return AjeitoIcons.info(14);
    }
  }

  public destroy(): void {
    this.hostElement.remove();
  }

  public static getIsolatedStylesheet(): string {
    return `
      /* =========================================================================
         TOKENS — Inspector UI3 (neutros opacos, um acento azul)
         ========================================================================= */
      :host {
        color-scheme: dark;

        /* Superfícies */
        --ajeito-bg-surface: #1e1e1e;
        --ajeito-bg-elevated: #2b2b2b;
        --ajeito-bg-control: #2a2a2a;
        --ajeito-bg-hover: rgba(255, 255, 255, 0.06);
        --ajeito-bg-pressed: rgba(255, 255, 255, 0.10);
        --ajeito-bg-active: #3a3a3a;

        /* Bordas */
        --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
        --ajeito-border-default: rgba(255, 255, 255, 0.12);
        --ajeito-border-focus: #3b82f6;

        /* Texto */
        --ajeito-text-primary: #f2f2f2;
        --ajeito-text-secondary: #b3b3b3;
        --ajeito-text-tertiary: #8c8c8c;
        --ajeito-text-disabled: #5c5c5c;
        --ajeito-text-on-accent: #ffffff;

        /* Acento */
        --ajeito-accent: #3b82f6;
        --ajeito-accent-hover: #2f6fe0;
        --ajeito-accent-soft: rgba(59, 130, 246, 0.16);
        --ajeito-accent-primary: var(--ajeito-accent);
        --ajeito-accent-glow: #60a5fa;
        --ajeito-selection: rgba(59, 130, 246, 0.4);

        /* Componente / escopo global */
        --ajeito-component: #a78bfa;
        --ajeito-component-soft: rgba(167, 139, 250, 0.16);
        --ajeito-component-solid: #7c3aed;

        /* Semânticos */
        --ajeito-success: #22c55e;
        --ajeito-success-soft: rgba(34, 197, 94, 0.14);
        --ajeito-warning: #f59e0b;
        --ajeito-warning-soft: rgba(245, 158, 11, 0.14);
        --ajeito-warning-solid: #b45309;
        --ajeito-danger: #ef4444;
        --ajeito-danger-soft: rgba(239, 68, 68, 0.14);
        --ajeito-danger-text: #f87171;

        /* Guias de medição do canvas (réguas, espaçamento) */
        --ajeito-measure: #f43f5e;
        --ajeito-measure-soft: rgba(244, 63, 94, 0.06);
        --ajeito-spacing-guide: #ec4899;
        --ajeito-spacing-guide-soft: rgba(236, 72, 153, 0.2);
        --ajeito-handle-fill: #ffffff;

        /* Papéis do Design Atômico (fg também usado em .ajeito-role-dot--*) */
        --ajeito-atom-bg: rgba(96, 165, 250, 0.16);
        --ajeito-atom-fg: #60a5fa;
        --ajeito-molecule-bg: rgba(167, 139, 250, 0.16);
        --ajeito-molecule-fg: #a78bfa;
        --ajeito-organism-bg: rgba(244, 114, 182, 0.16);
        --ajeito-organism-fg: #f472b6;
        --ajeito-page-bg: rgba(52, 211, 153, 0.16);
        --ajeito-page-fg: #34d399;

        /* Tipografia */
        --ajeito-font-sans: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        --ajeito-font-mono: 'JetBrains Mono', 'SF Mono', Consolas, ui-monospace, monospace;
        --ajeito-text-xs: 10px;
        --ajeito-text-sm: 11px;
        --ajeito-text-md: 12px;
        --ajeito-weight-regular: 400;
        --ajeito-weight-medium: 500;
        --ajeito-weight-strong: 600;

        /* Espaço (base 4) */
        --ajeito-space-1: 4px;
        --ajeito-space-2: 8px;
        --ajeito-space-3: 12px;
        --ajeito-space-4: 16px;

        /* Raios */
        --ajeito-radius-xs: 4px;
        --ajeito-radius-sm: 6px;
        --ajeito-radius-md: 8px;
        --ajeito-radius-lg: 12px;
        --ajeito-radius-pill: 9999px;

        /* Sombras */
        --ajeito-shadow-elevation: 0 8px 24px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.08);
        --ajeito-shadow-menu: 0 4px 12px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.08);
        --ajeito-shadow-segment: 0 1px 2px rgba(0, 0, 0, 0.3);

        /* Movimento */
        --ajeito-ease: cubic-bezier(0.16, 1, 0.3, 1);
        --ajeito-duration-fast: 120ms;
        --ajeito-duration: 180ms;

        /* Tamanhos de controle */
        --ajeito-control-h: 24px;
        --ajeito-toolbar-btn: 32px;

        /* Scrollbar */
        --ajeito-scrollbar-thumb: rgba(255, 255, 255, 0.16);
        --ajeito-scrollbar-thumb-hover: rgba(255, 255, 255, 0.3);

        /* Camadas */
        --ajeito-z-hud: 10;
        --ajeito-z-toolbar: 20;
        --ajeito-z-drawer: 22;
        --ajeito-z-overlay: 25;
        --ajeito-z-toast: 30;

        font-family: var(--ajeito-font-sans);
        font-size: var(--ajeito-text-sm);
        color: var(--ajeito-text-primary);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }

      /* =========================================================================
         BASE & SUPERFÍCIES DO NAVEGADOR
         ========================================================================= */
      :host, * {
        box-sizing: border-box;
        font-family: var(--ajeito-font-sans);
        -webkit-font-smoothing: antialiased;
        user-select: none;
      }

      button,
      input,
      select,
      textarea {
        font: inherit;
        color: inherit;
        letter-spacing: inherit;
      }

      input,
      textarea,
      [contenteditable] {
        caret-color: var(--ajeito-accent);
      }

      ::selection {
        background: var(--ajeito-selection);
        color: var(--ajeito-text-primary);
      }

      * {
        scrollbar-width: thin;
        scrollbar-color: var(--ajeito-scrollbar-thumb) transparent;
      }
      *::-webkit-scrollbar {
        width: 4px;
        height: 4px;
      }
      *::-webkit-scrollbar-track,
      *::-webkit-scrollbar-corner {
        background: transparent;
      }
      *::-webkit-scrollbar-thumb {
        background: var(--ajeito-scrollbar-thumb);
        border-radius: var(--ajeito-radius-pill);
      }
      *::-webkit-scrollbar-thumb:hover {
        background: var(--ajeito-scrollbar-thumb-hover);
      }

      /* Foco por teclado uniforme em todos os controles */
      button:focus-visible,
      input:focus-visible,
      select:focus-visible,
      textarea:focus-visible,
      a:focus-visible,
      [role="button"]:focus-visible,
      [tabindex]:focus-visible {
        outline: 2px solid var(--ajeito-border-focus);
        outline-offset: 1px;
      }
      :focus:not(:focus-visible) {
        outline: none;
      }
      /* Inputs dentro de um field: o próprio field mostra o foco (border-focus) */
      .ajeito-field input:focus-visible,
      .ajeito-scrubber-field input:focus-visible,
      .ajeito-field-input:focus-visible,
      .ajeito-num-input:focus-visible,
      .ajeito-notes-input:focus-visible,
      .ajeito-layers-search-input:focus-visible {
        outline: none;
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }

      .ajeito-overlay-layer,
      .ajeito-ui-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
      }

      /* =========================================================================
         PRIMITIVOS — vocabulário único reutilizado em toda a UI
         ========================================================================= */

      /* Icon button: 24×24 (painel) / 32×32 (--lg, toolbar). Sempre com aria-label + title. */
      .ajeito-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--ajeito-control-h);
        height: var(--ajeito-control-h);
        padding: 0;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-sm);
        color: var(--ajeito-text-secondary);
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-icon-btn:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }
      .ajeito-icon-btn:active {
        background: var(--ajeito-bg-pressed);
      }
      .ajeito-icon-btn--lg {
        width: var(--ajeito-toolbar-btn);
        height: var(--ajeito-toolbar-btn);
      }
      .ajeito-icon-btn--active,
      .ajeito-icon-btn[aria-pressed="true"] {
        background: var(--ajeito-bg-active);
        color: var(--ajeito-text-primary);
      }
      .ajeito-icon-btn:disabled,
      .ajeito-icon-btn[disabled],
      .ajeito-icon-btn[aria-disabled="true"] {
        background: transparent;
        color: var(--ajeito-text-disabled);
        cursor: default;
        pointer-events: none;
      }

      /* Botão de texto: 24px (painel) / 32px (--lg, toolbar) */
      .ajeito-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--ajeito-space-1);
        height: var(--ajeito-control-h);
        padding: 0 var(--ajeito-space-2);
        background: transparent;
        color: var(--ajeito-text-primary);
        border: 1px solid var(--ajeito-border-default);
        border-radius: var(--ajeito-radius-sm);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), border-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-btn:hover {
        background: var(--ajeito-bg-hover);
      }
      .ajeito-btn:active {
        background: var(--ajeito-bg-pressed);
      }
      .ajeito-btn--lg {
        height: var(--ajeito-toolbar-btn);
        padding: 0 var(--ajeito-space-3);
      }
      .ajeito-btn--primary {
        background: var(--ajeito-accent);
        color: var(--ajeito-text-on-accent);
        border-color: transparent;
      }
      .ajeito-btn--primary:hover,
      .ajeito-btn--primary:active {
        background: var(--ajeito-accent-hover);
      }
      .ajeito-btn--ghost {
        background: transparent;
        border-color: transparent;
        color: var(--ajeito-text-secondary);
      }
      .ajeito-btn--ghost:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }
      .ajeito-btn--active {
        background: var(--ajeito-bg-active) !important;
        color: var(--ajeito-text-primary) !important;
        border-color: transparent !important;
      }
      .ajeito-btn:disabled,
      .ajeito-btn[disabled] {
        opacity: 0.4;
        cursor: not-allowed;
        pointer-events: none;
      }

      /* Segmented control: trilho bg-control, item ativo neutro (único estilo de "ativo") */
      .ajeito-segmented {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 2px;
        width: 100%;
        padding: 2px;
        background: var(--ajeito-bg-control);
        border: none;
        border-radius: var(--ajeito-radius-sm);
      }
      .ajeito-seg-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--ajeito-space-1);
        min-width: 0;
        height: 20px;
        padding: 0 6px;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-seg-btn:hover {
        color: var(--ajeito-text-primary);
      }

      /* Field numérico estilo Figma: [prefixo/scrubber][input mono][sufixo][menu] */
      .ajeito-field,
      .ajeito-scrubber-field {
        display: inline-flex;
        align-items: center;
        min-width: 0;
        height: var(--ajeito-control-h);
        padding: 0 2px 0 0;
        background: var(--ajeito-bg-control);
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-xs);
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-field:hover,
      .ajeito-scrubber-field:hover {
        border-color: var(--ajeito-border-default);
      }
      .ajeito-field:focus-within,
      .ajeito-field.is-dragging,
      .ajeito-scrubber-field:focus-within,
      .ajeito-scrubber-field.is-dragging,
      .ajeito-scrubber-field--dragging {
        border-color: var(--ajeito-border-focus);
      }
      .ajeito-field--full {
        width: 100%;
      }
      .ajeito-field-prefix {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-width: 22px;
        height: 100%;
        padding: 0 2px;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        cursor: ew-resize;
        user-select: none;
        transition: color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-field-prefix:hover,
      .ajeito-field.is-dragging .ajeito-field-prefix {
        color: var(--ajeito-text-primary);
      }
      .ajeito-field-input {
        flex: 1;
        width: 100%;
        min-width: 0;
        height: 100%;
        padding: 0 2px;
        background: transparent;
        border: none;
        outline: none;
        color: var(--ajeito-text-primary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-variant-numeric: tabular-nums;
        user-select: text;
      }
      .ajeito-field-suffix {
        flex-shrink: 0;
        padding: 0 4px 0 2px;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-field-menu-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 16px;
        height: 18px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 3px;
        color: var(--ajeito-text-tertiary);
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-field-menu-btn:hover,
      .ajeito-field-menu-btn[aria-expanded="true"] {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }

      /* Menu / popover de presets (posicionado com position: fixed no ui-layer) */
      .ajeito-menu {
        position: fixed;
        z-index: var(--ajeito-z-overlay);
        display: flex;
        flex-direction: column;
        min-width: 120px;
        max-height: 280px;
        overflow-y: auto;
        padding: var(--ajeito-space-1);
        background: var(--ajeito-bg-elevated);
        border-radius: var(--ajeito-radius-md);
        box-shadow: var(--ajeito-shadow-menu);
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        pointer-events: auto;
      }
      .ajeito-menu[hidden] {
        display: none;
      }
      .ajeito-menu-item {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-2);
        width: 100%;
        height: var(--ajeito-control-h);
        padding: 0 var(--ajeito-space-2);
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        text-align: left;
        white-space: nowrap;
        cursor: pointer;
      }
      .ajeito-menu-item:hover,
      .ajeito-menu-item--focused {
        background: var(--ajeito-bg-hover);
      }
      .ajeito-menu-item:focus-visible {
        outline-offset: -2px;
      }
      .ajeito-menu-item-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 12px;
        color: var(--ajeito-text-primary);
        visibility: hidden;
      }
      .ajeito-menu-item--current .ajeito-menu-item-check {
        visibility: visible;
      }
      .ajeito-menu-item--current {
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-menu-item-hint {
        margin-left: auto;
        padding-left: var(--ajeito-space-3);
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-variant-numeric: tabular-nums;
      }
      .ajeito-menu-label {
        padding: var(--ajeito-space-1) var(--ajeito-space-2);
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-menu-separator {
        height: 1px;
        margin: var(--ajeito-space-1) calc(-1 * var(--ajeito-space-1));
        background: var(--ajeito-border-subtle);
      }

      /* Badge: 16px, 10px/500, fundo soft da cor semântica */
      .ajeito-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
        white-space: nowrap;
      }
      .ajeito-badge--neutral { background: var(--ajeito-bg-pressed); color: var(--ajeito-text-secondary); }
      .ajeito-badge--accent { background: var(--ajeito-accent-soft); color: var(--ajeito-accent-glow); }
      .ajeito-badge--component { background: var(--ajeito-component-soft); color: var(--ajeito-component); }
      .ajeito-badge--success { background: var(--ajeito-success-soft); color: var(--ajeito-success); }
      .ajeito-badge--warning { background: var(--ajeito-warning-soft); color: var(--ajeito-warning); }
      .ajeito-badge--danger { background: var(--ajeito-danger-soft); color: var(--ajeito-danger-text); }
      .ajeito-badge--mono {
        font-family: var(--ajeito-font-mono);
        font-variant-numeric: tabular-nums;
      }

      /* Divisor vertical 1px × 16px */
      .ajeito-divider {
        flex-shrink: 0;
        align-self: center;
        width: 1px;
        height: 16px;
        margin: 0 var(--ajeito-space-1);
        background: var(--ajeito-border-subtle);
      }

      /* Tecla de atalho */
      .ajeito-kbd,
      .ajeito-mini-kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        background: var(--ajeito-bg-pressed);
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }

      /* =========================================================================
         OVERLAYS DO CANVAS (hover, seleção, alças)
         ========================================================================= */

      /* Caixa de Hover: 1px sólido acento, sem preenchimento */
      .ajeito-hover-box {
        position: fixed;
        pointer-events: none;
        border: 1px solid var(--ajeito-accent);
        background: transparent;
        border-radius: 0;
        display: none;
      }

      .ajeito-hover-badge {
        position: absolute;
        top: -20px;
        left: -1px;
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        height: 18px;
        padding: 0 6px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        border-radius: var(--ajeito-radius-xs);
        box-shadow: var(--ajeito-shadow-menu);
        white-space: nowrap;
      }

      /* Caixa de Seleção Ativa (estilo Figma): 1.5px; azul = esta tela, violeta = componente/DS */
      .ajeito-select-box {
        --ajeito-select-color: var(--ajeito-accent);
        --ajeito-select-badge-bg: var(--ajeito-accent-hover);
        position: fixed;
        pointer-events: none;
        border: 1.5px solid var(--ajeito-select-color);
        background: transparent;
        display: none;
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-select-box--component {
        --ajeito-select-color: var(--ajeito-component);
        --ajeito-select-badge-bg: var(--ajeito-component-solid);
        border-color: var(--ajeito-component) !important;
        background: transparent !important;
      }
      .ajeito-select-box--instance {
        border-color: var(--ajeito-accent) !important;
        background: transparent !important;
      }

      /* Badge de seleção: uma linha 20px, fundo da cor do escopo, texto branco */
      .ajeito-select-badge {
        position: absolute;
        top: -24px;
        left: -1.5px;
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        max-width: 320px;
        height: 20px;
        padding: 0 2px 0 6px;
        background: var(--ajeito-select-badge-bg);
        color: var(--ajeito-text-on-accent);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
        border-radius: var(--ajeito-radius-xs);
        white-space: nowrap;
        pointer-events: auto;
      }
      .ajeito-select-badge:empty {
        display: none;
      }
      .ajeito-select-badge-name {
        min-width: 0;
        padding-right: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ajeito-select-badge .ajeito-behavior-pill {
        height: auto;
        padding: 0;
        background: transparent;
        color: inherit;
        opacity: 0.9;
      }
      .ajeito-select-badge .ajeito-rsc-pill {
        height: 14px;
        padding: 0 4px;
        background: rgba(255, 255, 255, 0.2);
        color: var(--ajeito-text-on-accent);
      }
      .ajeito-select-badge-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 3px;
        color: inherit;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-select-badge-btn:hover {
        background: rgba(255, 255, 255, 0.2);
      }

      .ajeito-role-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }
      .ajeito-role-pill--atom { background: var(--ajeito-atom-bg); color: var(--ajeito-atom-fg); }
      .ajeito-role-pill--molecule { background: var(--ajeito-molecule-bg); color: var(--ajeito-molecule-fg); }
      .ajeito-role-pill--organism { background: var(--ajeito-organism-bg); color: var(--ajeito-organism-fg); }
      .ajeito-role-pill--page { background: var(--ajeito-page-bg); color: var(--ajeito-page-fg); }

      .ajeito-behavior-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-warning-soft);
        color: var(--ajeito-warning);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }

      .ajeito-rsc-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }
      .ajeito-rsc-pill--server {
        background: var(--ajeito-accent-soft);
        color: var(--ajeito-accent-glow);
      }
      .ajeito-rsc-pill--client {
        background: var(--ajeito-component-soft);
        color: var(--ajeito-component);
      }

      /* 8 Alças de Redimensionamento (Handles): 7×7 brancas, borda 1px da cor do escopo */
      .ajeito-handle {
        position: absolute;
        width: 7px;
        height: 7px;
        background: var(--ajeito-handle-fill);
        border: 1px solid var(--ajeito-select-color, var(--ajeito-accent));
        border-radius: 1px;
        pointer-events: auto;
        transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-handle:hover {
        transform: scale(1.3);
      }
      .ajeito-handle--nw { top: -4.25px; left: -4.25px; cursor: nwse-resize; }
      .ajeito-handle--n  { top: -4.25px; left: calc(50% - 3.5px); cursor: ns-resize; }
      .ajeito-handle--ne { top: -4.25px; right: -4.25px; cursor: nesw-resize; }
      .ajeito-handle--e  { top: calc(50% - 3.5px); right: -4.25px; cursor: ew-resize; }
      .ajeito-handle--se { bottom: -4.25px; right: -4.25px; cursor: nwse-resize; }
      .ajeito-handle--s  { bottom: -4.25px; left: calc(50% - 3.5px); cursor: ns-resize; }
      .ajeito-handle--sw { bottom: -4.25px; left: -4.25px; cursor: nesw-resize; }
      .ajeito-handle--w  { top: calc(50% - 3.5px); left: -4.25px; cursor: ew-resize; }
      /* Área de toque maior que o desenho da alça */
      .ajeito-handle::after {
        content: '';
        position: absolute;
        inset: -4px;
      }

      /* Pílula de Dimensão: valor mono "W × H" na cor do escopo + badges extras neutros */
      .ajeito-dim-pill {
        --ajeito-dim-bg: var(--ajeito-accent-hover);
        position: absolute;
        bottom: -26px;
        left: 50%;
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        white-space: nowrap;
        pointer-events: auto;
        user-select: none;
      }
      .ajeito-dim-pill--component {
        --ajeito-dim-bg: var(--ajeito-component-solid);
      }
      .ajeito-dim-pill--warning {
        --ajeito-dim-bg: var(--ajeito-warning-solid);
      }
      .ajeito-dim-pill--grid {
        --ajeito-dim-bg: var(--ajeito-accent);
      }
      .ajeito-dim-value {
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        height: 20px;
        padding: 0 2px 0 6px;
        background: var(--ajeito-dim-bg);
        color: var(--ajeito-text-on-accent);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        border-radius: var(--ajeito-radius-xs);
      }
      .ajeito-ratio-lock-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: 3px;
        color: var(--ajeito-text-on-accent);
        opacity: 0.75;
        line-height: 1;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), opacity var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-ratio-lock-btn:hover {
        background: rgba(255, 255, 255, 0.2);
        opacity: 1;
      }
      .ajeito-ratio-lock-btn--active {
        background: rgba(255, 255, 255, 0.24);
        opacity: 1;
      }
      .ajeito-dim-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 20px;
        padding: 0 6px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-secondary);
        border-radius: var(--ajeito-radius-xs);
        box-shadow: var(--ajeito-shadow-menu);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-variant-numeric: tabular-nums;
      }
      .ajeito-dim-badge[data-tone="muted"] { color: var(--ajeito-text-tertiary); }
      .ajeito-dim-badge[data-tone="warning"] { color: var(--ajeito-warning); }
      .ajeito-dim-badge[data-tone="component"] { color: var(--ajeito-component); }
      .ajeito-dim-badge[data-tone="accent"] { color: var(--ajeito-accent-glow); }

      /* =========================================================================
         HUD FLUTUANTE (Inspector)
         ========================================================================= */
      .ajeito-hud {
        position: fixed;
        width: 320px;
        max-width: 320px;
        box-sizing: border-box;
        background: var(--ajeito-bg-surface);
        color: var(--ajeito-text-primary);
        border: none;
        border-radius: var(--ajeito-radius-lg);
        box-shadow: var(--ajeito-shadow-elevation);
        padding: 0;
        pointer-events: auto;
        display: none;
        flex-direction: column !important;
        gap: 0;
        font-size: var(--ajeito-text-sm);
        z-index: var(--ajeito-z-hud);
        max-height: calc(100vh - 40px);
        overflow-y: auto;
        overflow-x: hidden;
        transition: box-shadow var(--ajeito-duration) var(--ajeito-ease);
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
      }
      /* Com a toolbar no rodapé (44px + 12px), o HUD posicionado a partir de top: 64px não pode
         descer sobre ela: 64 (topo) + 56 (toolbar) + 16 (respiro) = 136px reservados. */
      .ajeito-ui-layer .ajeito-hud {
        max-height: calc(100vh - 136px);
      }
      /* Elementos com [hidden] somem mesmo quando a classe define display (icon-btn, btn, field) */
      .ajeito-hud [hidden] {
        display: none !important;
      }
      .ajeito-hud-sticky-header {
        position: sticky;
        top: 0;
        z-index: 10;
        background: var(--ajeito-bg-surface);
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-2);
        width: 100%;
        flex-shrink: 0;
        padding: var(--ajeito-space-2) var(--ajeito-space-3) var(--ajeito-space-2);
        border-bottom: 1px solid var(--ajeito-border-subtle);
        border-radius: var(--ajeito-radius-lg) var(--ajeito-radius-lg) 0 0;
      }
      /* Um único scroll: o corpo encolhe dentro do max-height do HUD (min-height: 0) */
      .ajeito-hud-body {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        gap: 0;
        width: 100%;
        max-height: calc(100vh - 84px);
        padding-bottom: var(--ajeito-space-1);
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
      }
      .ajeito-hud::-webkit-scrollbar,
      .ajeito-hud-body::-webkit-scrollbar {
        width: 4px;
      }
      .ajeito-hud::-webkit-scrollbar-track,
      .ajeito-hud-body::-webkit-scrollbar-track {
        background: transparent;
      }
      .ajeito-hud::-webkit-scrollbar-thumb,
      .ajeito-hud-body::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 9999px;
      }
      .ajeito-hud::-webkit-scrollbar-thumb:hover,
      .ajeito-hud-body::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.3);
      }
      /* Escopo global (Componente / Design system) marca o topo com hairline violeta */
      .ajeito-hud[data-scope="component-definition"],
      .ajeito-hud[data-scope="design-system-and-docs"] {
        box-shadow: inset 0 1px 0 var(--ajeito-component), var(--ajeito-shadow-elevation);
      }
      .ajeito-hud[data-scope="instance-only"] {
        box-shadow: var(--ajeito-shadow-elevation);
      }

      /* Linha de título: papel · nome · arquivo · fechar */
      .ajeito-hud-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        width: 100%;
        min-height: var(--ajeito-control-h);
        margin-right: -4px;
        cursor: grab;
        flex-shrink: 0;
      }
      .ajeito-hud-header:active {
        cursor: grabbing;
      }

      .ajeito-hud-title {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
      }
      .ajeito-hud-name {
        min-width: 0;
        flex: 0 1 auto;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ajeito-text-primary);
        font-size: 13px;
        font-weight: var(--ajeito-weight-strong);
      }
      .ajeito-hud-file {
        min-width: 0;
        flex: 0 1 auto;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
      }
      .ajeito-hud-role--atom { background: var(--ajeito-atom-bg); color: var(--ajeito-atom-fg); }
      .ajeito-hud-role--molecule { background: var(--ajeito-molecule-bg); color: var(--ajeito-molecule-fg); }
      .ajeito-hud-role--organism { background: var(--ajeito-organism-bg); color: var(--ajeito-organism-fg); }
      .ajeito-hud-role--page { background: var(--ajeito-page-bg); color: var(--ajeito-page-fg); }

      .ajeito-hud-multi-banner {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
      }

      /* Abas Design / Código, abas do Dev e alvos da paleta usam o trilho do segmented */
      .ajeito-hud-tabs,
      .ajeito-devmode-tabs,
      .ajeito-palette-targets {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        background: var(--ajeito-bg-control);
        border: none;
        border-radius: var(--ajeito-radius-sm);
      }
      .ajeito-hud-tabs {
        width: 100%;
        flex-shrink: 0;
      }
      .ajeito-hud-tab,
      .ajeito-devmode-tab-btn,
      .ajeito-palette-target-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 1;
        gap: var(--ajeito-space-1);
        height: 20px;
        padding: 0 6px;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-hud-tab:hover,
      .ajeito-devmode-tab-btn:hover,
      .ajeito-palette-target-btn:hover {
        color: var(--ajeito-text-primary);
      }

      /* Trilha única (uma linha, rolagem horizontal escondida) + saltos pai/filho */
      .ajeito-breadcrumbs-section {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        width: 100%;
        min-width: 0;
      }
      .ajeito-breadcrumbs-trail {
        display: flex;
        align-items: center;
        flex: 1;
        flex-wrap: nowrap;
        gap: 2px;
        min-width: 0;
        overflow-x: auto;
        overflow-y: hidden;
        white-space: nowrap;
        scrollbar-width: none;
      }
      .ajeito-breadcrumbs-trail::-webkit-scrollbar {
        display: none;
      }
      .ajeito-breadcrumbs-trail--react,
      .ajeito-breadcrumbs-trail--dom {
        padding: 0;
      }
      .ajeito-breadcrumbs-label {
        display: none;
      }
      .ajeito-crumb-pill {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        gap: var(--ajeito-space-1);
        height: 20px;
        padding: 0 4px;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-crumb-pill:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }
      .ajeito-crumb-pill--current {
        color: var(--ajeito-text-primary);
        font-weight: var(--ajeito-weight-medium);
        cursor: default;
      }
      .ajeito-crumb-pill--react {
        color: var(--ajeito-text-secondary);
      }
      .ajeito-crumb-pill--react:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }
      .ajeito-crumb-pill--react.ajeito-crumb-pill--current {
        color: var(--ajeito-text-primary);
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-crumb-sep {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-role-dot {
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .ajeito-role-dot--atom { background: var(--ajeito-atom-fg); }
      .ajeito-role-dot--molecule { background: var(--ajeito-molecule-fg); }
      .ajeito-role-dot--organism { background: var(--ajeito-organism-fg); }
      .ajeito-role-dot--page { background: var(--ajeito-page-fg); }

      .ajeito-breadcrumbs-actions {
        display: flex;
        align-items: center;
        flex-shrink: 0;
        gap: 2px;
        margin-right: -4px;
      }
      /* Legado: botões de salto com texto (o HUD atual usa .ajeito-icon-btn) */
      .ajeito-jump-btn {
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        height: 20px;
        padding: 0 6px;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        cursor: pointer;
      }
      .ajeito-jump-btn:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }

      /* =========================================================================
         SEÇÕES DO PAINEL
         ========================================================================= */
      .ajeito-section {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-2);
        width: 100%;
        min-width: 0;
        flex-shrink: 0;
      }

      .ajeito-section-label {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
      }

      /* Contexto (Aplicar em · Lista · Estado) — sem card, sem título grande */
      .ajeito-section--behaviors {
        padding: 0;
        background: transparent;
        border: none;
        box-shadow: none;
      }
      .ajeito-hud-context {
        padding: var(--ajeito-space-3) var(--ajeito-space-3) var(--ajeito-space-3);
        gap: 10px;
      }
      .ajeito-context-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
        min-width: 0;
      }
      .ajeito-context-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
      }
      .ajeito-context-label {
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-bp-chip {
        background: transparent;
        color: var(--ajeito-text-tertiary);
        padding: 0;
      }

      /* Segmented: variações do HUD */
      .ajeito-segmented--2 {
        grid-template-columns: repeat(2, 1fr);
      }
      .ajeito-segmented--states {
        display: flex;
      }
      .ajeito-segmented--states .ajeito-seg-btn {
        position: relative;
        flex: 1 1 auto;
        padding: 0 4px;
      }
      .ajeito-segmented--icons {
        display: inline-flex;
        width: auto;
      }
      .ajeito-segmented--icons .ajeito-seg-btn {
        width: 28px;
        padding: 0;
      }
      /* Escopo global ativo usa o violeta de "componente" */
      .ajeito-hud-scope .ajeito-seg-btn--active[data-scope="component-definition"],
      .ajeito-hud-scope .ajeito-seg-btn--active[data-scope="design-system-and-docs"] {
        color: var(--ajeito-component) !important;
      }
      /* Ponto 4px: o elemento já possui estilo nesse estado */
      .ajeito-state-dot {
        position: absolute;
        top: 3px;
        right: 3px;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: var(--ajeito-accent);
        pointer-events: none;
      }

      /* Estado Foco vazio: "Sem estilo de foco." + Adicionar anel */
      .ajeito-empty-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        min-height: var(--ajeito-control-h);
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-empty-row .ajeito-btn {
        margin-right: -8px;
      }

      /* Aviso de impacto: uma linha, ícone âmbar, nota completa no tooltip */
      .ajeito-behavior-warning {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        line-height: 16px;
      }
      .ajeito-behavior-warning-icon {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--ajeito-warning);
      }
      .ajeito-behavior-warning-text {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ajeito-behavior-warning-more {
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-variant-numeric: tabular-nums;
      }

      /* Legado (contratos de teste): cascata, herança e chips de comportamento */
      .ajeito-cascade-breadcrumb {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-cascade-context-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        width: 100%;
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-cascade-subhead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-strong);
      }
      .ajeito-inheritance-tag {
        display: inline-flex;
        align-items: center;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }
      .ajeito-inheritance-tag--inherited {
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-inheritance-tag--overridden {
        background: var(--ajeito-accent-soft);
        color: var(--ajeito-accent-glow);
      }
      .ajeito-behavior-chips {
        min-width: 0;
      }
      .ajeito-behavior-chip {
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        height: 20px;
        padding: 0 6px;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-bg-control);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-behavior-chip--rsc { background: var(--ajeito-accent-soft); color: var(--ajeito-accent-glow); }
      .ajeito-behavior-chip--handler { font-family: var(--ajeito-font-mono); }

      /* =========================================================================
         ACCORDIONS (seções Layout · Cor · Texto · Borda · Aparência · Transição)
         ========================================================================= */
      .ajeito-accordion-group {
        display: flex;
        flex-direction: column;
        width: 100%;
        border-top: 1px solid var(--ajeito-border-subtle);
      }

      .ajeito-accordion-item {
        display: flex;
        flex-direction: column;
        width: 100%;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }

      .ajeito-accordion-item:first-child {
        border-top: none;
      }

      .ajeito-accordion-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        min-height: 32px;
        margin: 2px 4px;
        padding: 6px 8px;
        cursor: pointer;
        border-radius: var(--ajeito-radius-sm);
        user-select: none;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }

      .ajeito-accordion-header:hover {
        background: rgba(255, 255, 255, 0.04);
      }

      .ajeito-accordion-header:focus-visible {
        outline-offset: -2px;
      }

      .ajeito-accordion-title {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        overflow: hidden;
      }

      .ajeito-accordion-chevron {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 12px;
        height: 12px;
        color: var(--ajeito-text-tertiary);
        transition: transform var(--ajeito-duration) var(--ajeito-ease);
        transform: rotate(0deg);
      }

      .ajeito-accordion-item--open .ajeito-accordion-chevron {
        transform: rotate(90deg);
      }

      .ajeito-accordion-heading {
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-md);
        font-weight: var(--ajeito-weight-strong);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-accordion-status {
        display: flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
        margin: -4px -4px -4px 0;
      }

      .ajeito-accordion-body {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-2);
        width: 100%;
        padding: var(--ajeito-space-1) var(--ajeito-space-3) var(--ajeito-space-3);
      }

      .ajeito-section-inherited {
        padding-right: 4px;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }

      /* Reverter (icon-btn no header; aria-label "Voltar ao valor base") */
      .ajeito-revert-btn {
        color: var(--ajeito-text-secondary);
      }

      /* Problema de contraste visível com a seção Cor recolhida */
      .ajeito-autofix-hint {
        color: var(--ajeito-warning);
      }
      .ajeito-accordion-item--open .ajeito-autofix-hint {
        display: none;
      }

      /* Grade de fields (2 colunas, 24px) */
      .ajeito-prop-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--ajeito-space-2);
        width: 100%;
      }
      .ajeito-prop {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-1);
        min-width: 0;
      }
      .ajeito-prop-caption {
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
        line-height: 14px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ajeito-prop-row {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
      }
      .ajeito-prop .ajeito-field,
      .ajeito-prop .ajeito-scrubber-field,
      .ajeito-prop .ajeito-color-chip {
        width: 100%;
      }
      .ajeito-field-input::-webkit-outer-spin-button,
      .ajeito-field-input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      .ajeito-field-input[type="number"] {
        -moz-appearance: textfield;
        appearance: textfield;
      }
      .ajeito-field-prefix--static {
        cursor: default;
      }
      .ajeito-field-prefix--static:hover {
        color: var(--ajeito-text-tertiary);
      }
      /* Field-dropdown (Peso, Cursor, Transição): o field inteiro abre o menu */
      .ajeito-field--select {
        justify-content: space-between;
        gap: var(--ajeito-space-1);
        padding: 0 4px 0 8px;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        text-align: left;
        cursor: pointer;
      }
      .ajeito-field--select[aria-expanded="true"] {
        border-color: var(--ajeito-border-focus);
      }
      .ajeito-field-value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ajeito-field-chevron {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-menu-item-label {
        flex: 1;
        min-width: 0;
      }

      /* Linhas de cor: rótulo · chip (swatch + hex) · ações */
      .ajeito-color-row {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        width: 100%;
        min-width: 0;
      }
      .ajeito-prop-label {
        flex-shrink: 0;
        width: 40px;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }
      .ajeito-row {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-width: 0;
      }

      /* Color chip (field de cor estilo Figma) */
      .ajeito-color-chip {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
        height: var(--ajeito-control-h);
        padding: 0 6px 0 4px;
        background: var(--ajeito-bg-control);
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-xs);
        cursor: pointer;
        overflow: hidden;
        white-space: nowrap;
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-color-chip:hover {
        border-color: var(--ajeito-border-default);
      }
      .ajeito-color-chip:focus-within,
      .ajeito-color-chip:focus-visible {
        border-color: var(--ajeito-border-focus);
        outline: none;
      }
      .ajeito-swatch-preview {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        border-radius: 3px;
        background: var(--swatch, transparent);
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
      }
      .ajeito-swatch-hex {
        flex-shrink: 0;
        color: var(--ajeito-text-primary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-variant-numeric: tabular-nums;
      }
      .ajeito-color-chip--inherited .ajeito-swatch-hex {
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-swatch-label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }

      .ajeito-color-input {
        position: absolute;
        opacity: 0;
        pointer-events: none;
        width: 0;
        height: 0;
      }
      .ajeito-color-input::-webkit-color-swatch-wrapper {
        padding: 0;
      }
      .ajeito-color-input::-webkit-color-swatch {
        border: 1px solid var(--ajeito-border-default);
        border-radius: var(--ajeito-radius-xs);
      }

      /* =========================================================================
         PALETA DE CORES OFICIAL DO TAILWIND.CONFIG
         ========================================================================= */
      .ajeito-token-pill {
        display: inline-flex;
        align-items: center;
        flex-shrink: 1;
        min-width: 0;
        height: 16px;
        padding: 0 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-secondary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
        white-space: nowrap;
      }
      /* Chip com token: mostra o nome do token no lugar do hex (hex vai para o tooltip) */
      .ajeito-color-chip--token .ajeito-swatch-hex {
        display: none;
      }
      .ajeito-color-chip .ajeito-token-pill {
        display: block;
        height: auto;
        padding: 0;
        background: none;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
      }
      .ajeito-color-chip--inherited .ajeito-token-pill {
        color: var(--ajeito-text-tertiary);
      }

      .ajeito-tailwind-palette-panel {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-2);
        width: 100%;
        padding: var(--ajeito-space-2);
        background: var(--ajeito-bg-control);
        border: none;
        border-radius: var(--ajeito-radius-sm);
      }

      .ajeito-palette-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        width: 100%;
      }
      .ajeito-palette-header .ajeito-palette-targets {
        flex: 1;
        background: var(--ajeito-bg-surface);
      }

      .ajeito-palette-scope-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        color: var(--ajeito-component);
        font-size: var(--ajeito-text-sm);
        white-space: nowrap;
      }
      .ajeito-palette-scope-badge--ds {
        color: var(--ajeito-component);
      }
      .ajeito-palette-scope-badge--inst {
        color: var(--ajeito-text-tertiary);
      }

      /* Famílias: grade de pontos (tom 500), nome no tooltip */
      .ajeito-palette-families-bar {
        display: grid;
        grid-template-columns: repeat(11, minmax(0, 1fr));
        gap: 2px;
        width: 100%;
      }
      .ajeito-palette-family-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 20px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-palette-family-btn:hover {
        background: var(--ajeito-bg-hover);
      }
      .ajeito-family-dot {
        display: inline-block;
        flex-shrink: 0;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--swatch, transparent);
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
      }

      /* Tons: uma faixa de quadrados (50…950 + branco + preto) */
      .ajeito-palette-shades-grid {
        display: grid;
        grid-template-columns: repeat(13, minmax(0, 1fr));
        gap: 2px;
        width: 100%;
      }
      .ajeito-palette-swatch-btn {
        position: relative;
        display: block;
        width: 100%;
        height: 18px;
        padding: 0;
        background: var(--swatch, transparent);
        border: none;
        border-radius: 3px;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        cursor: pointer;
      }
      .ajeito-palette-swatch-btn:hover {
        z-index: 2;
        box-shadow: 0 0 0 1px var(--ajeito-text-primary);
      }
      .ajeito-palette-swatch-btn--active {
        z-index: 3;
        box-shadow: 0 0 0 1px var(--ajeito-bg-control), 0 0 0 2px var(--ajeito-accent);
      }

      /* Contraste: "AA 4.8" / "Falha 3.1" */
      .ajeito-wcag-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        line-height: 1;
        white-space: nowrap;
      }
      .ajeito-wcag-badge--pass {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-wcag-badge--fail {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }
      .ajeito-autofix-btn {
        flex-shrink: 0;
        padding: 0 6px;
      }

      /* Legado (contratos de teste) */
      .ajeito-wcag-type-tag {
        display: inline-flex;
        align-items: center;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-btn-autofix {
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        color: var(--ajeito-text-secondary);
        cursor: pointer;
      }
      .ajeito-preset-chips {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ajeito-space-1);
        flex: 1;
        min-width: 0;
      }
      .ajeito-chip-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        height: 20px;
        padding: 0 6px;
        background: var(--ajeito-bg-control);
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        white-space: nowrap;
        cursor: pointer;
      }
      .ajeito-chip-btn:hover {
        border-color: var(--ajeito-border-default);
        color: var(--ajeito-text-primary);
      }
      .ajeito-chip-btn--autofix {
        color: var(--ajeito-text-secondary);
      }

      /* ESTADO ATIVO ÚNICO (neutro, igual ao segmented): abas do HUD, abas do Dev,
         segmentados, alvos da paleta, famílias da paleta e chips. */
      .ajeito-seg-btn--active,
      .ajeito-seg-btn[aria-pressed="true"],
      .ajeito-hud-tab--active,
      .ajeito-devmode-tab-btn--active,
      .ajeito-palette-target-btn--active,
      .ajeito-palette-family-btn--active,
      .ajeito-chip-btn--active {
        background: var(--ajeito-bg-active) !important;
        color: var(--ajeito-text-primary) !important;
        border-color: transparent !important;
        box-shadow: var(--ajeito-shadow-segment);
      }

      /* Scrubber (compõe com .ajeito-field: label = prefixo arrastável) */
      .ajeito-scrubber-label {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        min-width: 22px;
        height: 100%;
        padding: 0 2px;
        border-radius: 3px;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        cursor: ew-resize;
        user-select: none;
        transition: color var(--ajeito-duration-fast) var(--ajeito-ease), background-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-scrubber-label:hover,
      .ajeito-scrubber-label.is-dragging,
      .ajeito-scrubber-label--dragging {
        color: var(--ajeito-text-primary);
      }
      .ajeito-scrubber-label--accelerated {
        color: var(--ajeito-accent-glow) !important;
        background: var(--ajeito-accent-soft) !important;
      }
      .ajeito-scrubber-label--precision {
        color: var(--ajeito-text-primary) !important;
        background: var(--ajeito-bg-pressed) !important;
      }
      .ajeito-scrubber-unit {
        padding-right: 2px;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
      }

      .ajeito-num-input {
        flex-shrink: 0;
        width: 44px;
        min-width: 44px;
        padding: 0 4px;
        background: transparent;
        border: none;
        color: var(--ajeito-text-primary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-variant-numeric: tabular-nums;
        text-align: right;
        user-select: text;
      }
      .ajeito-num-input:focus {
        outline: none;
      }

      /* =========================================================================
         ABA CÓDIGO (Dev Mode)
         ========================================================================= */
      .ajeito-devmode-container {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-3);
        width: 100%;
        padding: var(--ajeito-space-3);
      }
      .ajeito-code-block {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .ajeito-code-block-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        min-height: var(--ajeito-control-h);
      }
      .ajeito-code-block-header .ajeito-copy-btn {
        margin-right: -4px;
      }
      .ajeito-code-block-title {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-md);
        font-weight: var(--ajeito-weight-strong);
        white-space: nowrap;
      }
      .ajeito-code-block-sub,
      .ajeito-code-block-count {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        font-variant-numeric: tabular-nums;
      }
      /* "ao vivo": ponto verde + texto discreto */
      .ajeito-live-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
      }
      .ajeito-live-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--ajeito-success);
      }
      /* Copiar: ícone vira "Copiado" por 1,5 s */
      .ajeito-copy-btn--done {
        width: auto;
        gap: 4px;
        padding: 0 6px;
        color: var(--ajeito-success);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-copy-btn--done:hover {
        color: var(--ajeito-success);
      }
      .ajeito-diff-badge {
        display: inline-flex;
        align-items: center;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }
      .ajeito-diff-badge--modified {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-diff-container {
        display: flex;
        flex-direction: column;
        max-height: 200px;
        white-space: pre;
        overflow: auto;
      }
      .ajeito-diff-line,
      .ajeito-diff-line * {
        font-family: var(--ajeito-font-mono);
      }
      .ajeito-diff-line {
        display: block;
        padding: 0 4px;
        border-radius: 2px;
      }
      .ajeito-diff-line--add {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-diff-line--del {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }
      .ajeito-diff-line--ctx {
        color: var(--ajeito-text-secondary);
      }
      .ajeito-diff-line--hint {
        color: var(--ajeito-text-tertiary);
        font-style: italic;
        white-space: pre-wrap;
      }
      .ajeito-code-snippet {
        padding: var(--ajeito-space-2);
        background: var(--ajeito-bg-control);
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-primary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        line-height: 1.5;
        word-break: break-all;
        user-select: text;
      }
      .ajeito-code-snippet--muted,
      .ajeito-code-snippet--empty {
        color: var(--ajeito-text-secondary);
      }
      .ajeito-code-snippet--scroll {
        max-height: 140px;
        overflow-y: auto;
        white-space: pre-wrap;
      }
      .ajeito-code-arrow {
        display: inline-flex;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-code-env {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ajeito-code-env-kind {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .ajeito-code-env-reason {
        color: var(--ajeito-text-tertiary);
      }

      /* =========================================================================
         TOOLBAR PRINCIPAL — cápsula no rodapé central (só ícones 32px)
         ========================================================================= */
      .ajeito-topbar {
        position: fixed;
        bottom: 12px;
        left: 50%;
        transform: translateX(-50%);
        height: 44px;
        background: var(--ajeito-bg-surface);
        backdrop-filter: blur(12px);
        border: none;
        border-radius: var(--ajeito-radius-lg);
        padding: 6px;
        display: flex;
        align-items: center;
        gap: 2px;
        box-shadow: var(--ajeito-shadow-elevation);
        pointer-events: auto;
        z-index: 20;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        /* Telas estreitas: a cápsula cabe na viewport e rola horizontalmente
           (antes "Ajeitar código" ficava inalcançável). */
        max-width: calc(100vw - 16px);
        box-sizing: border-box;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
      }

      .ajeito-topbar::-webkit-scrollbar {
        display: none;
      }

      .ajeito-topbar > * {
        flex-shrink: 0;
      }

      .ajeito-topbar-group {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      .ajeito-topbar .ajeito-icon-btn:focus-visible,
      .ajeito-topbar .ajeito-btn:focus-visible {
        outline-offset: -2px;
      }

      /* Marca + ponto de status do canal com o agente (substitui a pílula "SSE") */
      .ajeito-topbar-brand {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--ajeito-toolbar-btn);
        height: var(--ajeito-toolbar-btn);
        color: var(--ajeito-accent-glow);
        cursor: default;
      }
      .ajeito-topbar-brand .ajeito-sse-dot {
        position: absolute;
        right: 5px;
        bottom: 6px;
        box-shadow: 0 0 0 2px var(--ajeito-bg-surface);
      }

      .ajeito-led-dot {
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: var(--ajeito-success);
      }
      .ajeito-led-dot--inactive {
        background: var(--ajeito-text-disabled);
      }

      .ajeito-sse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--ajeito-text-disabled);
        transition: background-color var(--ajeito-duration) var(--ajeito-ease);
      }
      .ajeito-sse-pill--connected .ajeito-sse-dot {
        background: var(--ajeito-success);
      }

      /* Descartar: segundo clique confirma (estado armado em vermelho semântico) */
      .ajeito-topbar .ajeito-topbar-clear--armed,
      .ajeito-topbar .ajeito-topbar-clear--armed:hover {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }

      /* Primário "Ajeitar código" */
      .ajeito-topbar-apply {
        margin-left: 2px;
        gap: 6px;
      }
      .ajeito-topbar-apply[aria-disabled="true"] {
        background: var(--ajeito-bg-active);
        color: var(--ajeito-text-tertiary);
        cursor: default;
      }
      .ajeito-topbar-apply[aria-disabled="true"]:hover {
        background: var(--ajeito-bg-active);
      }
      .ajeito-topbar-apply:disabled,
      .ajeito-topbar-apply[disabled] {
        opacity: 0.7;
      }

      .ajeito-spin {
        display: inline-flex;
        animation: ajeito-spin 0.8s linear infinite;
      }
      @keyframes ajeito-spin {
        to { transform: rotate(360deg); }
      }

      /* Status do agente: linha discreta acima da cápsula */
      .ajeito-agent-status-badge {
        position: fixed;
        bottom: 62px;
        left: 50%;
        transform: translateX(-50%);
        display: none;
        align-items: center;
        gap: 6px;
        max-width: min(360px, calc(100vw - 32px));
        height: 22px;
        padding: 0 var(--ajeito-space-2);
        border-radius: var(--ajeito-radius-pill);
        background: var(--ajeito-bg-surface);
        box-shadow: var(--ajeito-shadow-menu);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        white-space: nowrap;
        pointer-events: auto;
        z-index: 20;
      }
      .ajeito-agent-status-badge--visible {
        display: inline-flex;
      }
      .ajeito-agent-status-icon {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-agent-status-text {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-badge-counter {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: var(--ajeito-radius-xs);
        background: var(--ajeito-bg-pressed);
        color: inherit;
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        line-height: 1;
      }
      .ajeito-btn--primary .ajeito-badge-counter {
        background: rgba(255, 255, 255, 0.2);
      }

      .ajeito-notes-input {
        width: 160px;
        height: var(--ajeito-toolbar-btn);
        margin-left: 2px;
        padding: 0 var(--ajeito-space-2);
        background: var(--ajeito-bg-control);
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-sm);
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        user-select: text;
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-notes-input::placeholder {
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-notes-input:hover {
        border-color: var(--ajeito-border-default);
      }
      .ajeito-notes-input:focus {
        outline: none;
        border-color: var(--ajeito-border-focus);
      }
      @media (max-width: 640px) {
        .ajeito-notes-input {
          width: 112px;
        }
        .ajeito-topbar .ajeito-icon-btn--lg,
        .ajeito-topbar-brand {
          width: 28px;
        }
        .ajeito-topbar .ajeito-divider {
          margin: 0 2px;
        }
      }

      /* =========================================================================
         TOASTS (info | success | warning | error) — rodapé central, acima da toolbar
         ========================================================================= */
      .ajeito-toast-container {
        position: fixed;
        bottom: 68px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ajeito-space-2);
        width: max-content;
        max-width: calc(100vw - 32px);
        pointer-events: none;
        z-index: var(--ajeito-z-toast);
      }
      /* Com o status do agente visível, os toasts sobem para não cobri-lo */
      .ajeito-ui-layer:has(.ajeito-agent-status-badge--visible) ~ .ajeito-toast-container {
        bottom: 94px;
      }
      .ajeito-toast {
        display: flex;
        align-items: flex-start;
        gap: var(--ajeito-space-2);
        max-width: 360px;
        padding: var(--ajeito-space-2) var(--ajeito-space-3);
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-primary);
        border: none;
        border-radius: var(--ajeito-radius-md);
        box-shadow: var(--ajeito-shadow-menu);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        line-height: 1.4;
        opacity: 0;
        transform: translateY(4px);
        transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease);
      }
      .ajeito-toast--visible {
        opacity: 1;
        transform: translateY(0);
      }
      .ajeito-toast-icon {
        display: inline-flex;
        flex-shrink: 0;
        width: 14px;
        height: 15px;
        align-items: center;
        color: var(--ajeito-text-secondary);
      }
      .ajeito-toast-message {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .ajeito-toast--info .ajeito-toast-icon { color: var(--ajeito-accent-glow); }
      .ajeito-toast--success .ajeito-toast-icon { color: var(--ajeito-success); }
      .ajeito-toast--warning .ajeito-toast-icon { color: var(--ajeito-warning); }
      .ajeito-toast--error .ajeito-toast-icon { color: var(--ajeito-danger-text); }

      /* =========================================================================
         GIZMOS (Border Radius & Padding)
         ========================================================================= */
      .ajeito-gizmo-layer {
        position: fixed;
        pointer-events: none;
        display: none;
      }
      .ajeito-radius-dot {
        position: absolute;
        width: 9px;
        height: 9px;
        border-radius: 999px;
        background: var(--ajeito-handle-fill);
        border: 1.5px solid var(--ajeito-accent);
        pointer-events: auto;
        cursor: pointer;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
        transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-radius-dot:hover {
        transform: scale(1.35);
      }
      .ajeito-radius-dot--decoupled {
        box-shadow: 0 0 0 1.5px var(--ajeito-accent), 0 1px 2px rgba(0, 0, 0, 0.35);
      }
      .ajeito-padding-bar {
        position: absolute;
        background: var(--ajeito-spacing-guide);
        border-radius: 999px;
        pointer-events: auto;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-padding-bar:hover {
        transform: scale(1.2);
      }
      .ajeito-padding-bar--h {
        width: 24px;
        height: 4px;
        cursor: ns-resize;
      }
      .ajeito-padding-bar--v {
        width: 4px;
        height: 24px;
        cursor: ew-resize;
      }
      .ajeito-padding-shade {
        position: absolute;
        inset: 0;
        border-style: solid;
        border-color: var(--ajeito-spacing-guide-soft);
        pointer-events: none;
        display: none;
      }
      .ajeito-gizmo-pill {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        display: none;
        padding: 2px 6px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-primary);
        border: none;
        border-radius: var(--ajeito-radius-xs);
        box-shadow: var(--ajeito-shadow-menu);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .ajeito-gizmo-pill--guarded {
        color: var(--ajeito-warning);
        box-shadow: inset 0 0 0 1px var(--ajeito-warning), var(--ajeito-shadow-menu);
      }

      /* =========================================================================
         SMART DRAG & DROP E RÉGUAS DE DISTÂNCIA
         ========================================================================= */
      .ajeito-drop-line {
        position: fixed;
        background: #38bdf8;
        border-radius: 999px;
        pointer-events: none;
        display: none;
        z-index: 25;
        transition: top 60ms ease, left 60ms ease, width 60ms ease, height 60ms ease;
      }
      .ajeito-drop-line--map {
        background: #a855f7;
      }
      .ajeito-drop-badge {
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%) translateY(-4px);
        padding: 2px 6px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-accent-glow);
        border: none;
        border-radius: var(--ajeito-radius-xs);
        box-shadow: var(--ajeito-shadow-menu);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        pointer-events: none;
      }
      .ajeito-drop-badge--map {
        color: #d8b4fe;
        background: var(--ajeito-bg-elevated);
      }
      .ajeito-distance-guide {
        position: fixed;
        pointer-events: none;
        display: none;
        z-index: 25;
      }
      .ajeito-distance-guide--h {
        border-top: 1px dashed var(--ajeito-measure);
        height: 0;
      }
      .ajeito-distance-guide--v {
        border-left: 1px dashed var(--ajeito-measure);
        width: 0;
      }
      .ajeito-distance-guide--top,
      .ajeito-distance-guide--bottom {
        border-left: 1px dashed var(--ajeito-measure);
        width: 0;
      }
      .ajeito-distance-guide--left,
      .ajeito-distance-guide--right {
        border-top: 1px dashed var(--ajeito-measure);
        height: 0;
      }
      .ajeito-distance-sibling-box {
        position: fixed;
        pointer-events: none;
        border: 1px dashed var(--ajeito-measure);
        background: var(--ajeito-measure-soft);
        border-radius: 2px;
        display: none;
        z-index: 24;
      }
      .ajeito-distance-label {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 1px 4px;
        background: var(--ajeito-measure);
        color: var(--ajeito-text-on-accent);
        border-radius: 3px;
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      /* =========================================================================
         MULTI-SELEÇÃO
         ========================================================================= */
      .ajeito-select-box--secondary {
        position: fixed;
        pointer-events: none;
        border: 1px solid rgba(59, 130, 246, 0.6) !important;
        background: transparent !important;
        display: none;
        z-index: 15;
      }
      .ajeito-select-box--secondary .ajeito-select-badge {
        top: -20px;
        left: -1px;
        height: 18px;
        padding: 0 6px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-secondary);
        font-family: var(--ajeito-font-mono);
        box-shadow: var(--ajeito-shadow-menu);
      }

      .ajeito-multi-badge {
        position: fixed;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 20px;
        padding: 0 var(--ajeito-space-2);
        background: var(--ajeito-accent-hover);
        color: var(--ajeito-text-on-accent);
        border: none;
        border-radius: var(--ajeito-radius-xs);
        box-shadow: var(--ajeito-shadow-menu);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-medium);
        white-space: nowrap;
        pointer-events: auto;
        z-index: 25;
      }

      /* =========================================================================
         GAVETA DE CAMADAS (Layers Drawer)
         ========================================================================= */
      .ajeito-layers-drawer {
        position: fixed;
        top: 12px;
        left: 12px;
        width: 260px;
        max-width: calc(100vw - 24px);
        max-height: calc(100vh - 80px);
        display: flex;
        flex-direction: column;
        background: var(--ajeito-bg-surface);
        border: none;
        border-radius: var(--ajeito-radius-lg);
        box-shadow: var(--ajeito-shadow-elevation);
        z-index: var(--ajeito-z-drawer);
        opacity: 0;
        visibility: hidden;
        transform: translateX(-8px);
        pointer-events: none;
        transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease), visibility 0s linear var(--ajeito-duration);
        overflow: hidden;
      }

      .ajeito-layers-drawer--open {
        opacity: 1;
        visibility: visible;
        transform: translateX(0);
        pointer-events: auto;
        transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease), visibility 0s;
      }

      .ajeito-layers-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-2);
        flex-shrink: 0;
        height: 36px;
        padding: 0 6px 0 var(--ajeito-space-3);
      }

      .ajeito-layers-title {
        display: flex;
        align-items: baseline;
        gap: 6px;
        min-width: 0;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-md);
        font-weight: var(--ajeito-weight-strong);
      }

      .ajeito-layers-count {
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-regular);
        font-variant-numeric: tabular-nums;
      }

      .ajeito-layers-actions {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      .ajeito-layers-search-bar {
        flex-shrink: 0;
        padding: 0 var(--ajeito-space-2) var(--ajeito-space-2);
        border-bottom: 1px solid var(--ajeito-border-subtle);
      }

      .ajeito-layers-search-field {
        display: flex;
        align-items: center;
        gap: 6px;
        height: var(--ajeito-control-h);
        padding: 0 var(--ajeito-space-2);
        background: var(--ajeito-bg-control);
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-xs);
        cursor: text;
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-layers-search-field:hover {
        border-color: var(--ajeito-border-default);
      }
      .ajeito-layers-search-field:focus-within {
        border-color: var(--ajeito-border-focus);
      }
      .ajeito-layers-search-icon {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
      }

      .ajeito-layers-search-input {
        flex: 1;
        width: 100%;
        min-width: 0;
        height: 100%;
        padding: 0;
        background: transparent;
        border: none;
        color: var(--ajeito-text-primary);
        font-size: var(--ajeito-text-sm);
        outline: none;
        user-select: text;
      }
      .ajeito-layers-search-input::placeholder {
        color: var(--ajeito-text-tertiary);
      }

      .ajeito-layers-tree {
        flex: 1;
        min-height: 0;
        padding: var(--ajeito-space-1);
        overflow-y: auto;
        overflow-x: hidden;
      }
      .ajeito-layers-tree[hidden],
      .ajeito-layers-empty[hidden] {
        display: none;
      }

      .ajeito-layers-empty {
        padding: var(--ajeito-space-4) var(--ajeito-space-3);
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
        text-align: center;
      }

      .ajeito-layer-item {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        height: var(--ajeito-control-h);
        padding-right: var(--ajeito-space-1);
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }

      .ajeito-layer-item:hover,
      .ajeito-layer-item--hovered {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }

      .ajeito-layer-item--selected,
      .ajeito-layer-item--selected:hover {
        background: var(--ajeito-accent-soft);
        color: var(--ajeito-text-primary);
      }

      .ajeito-layer-item--primary .ajeito-layer-name {
        font-weight: var(--ajeito-weight-medium);
      }

      .ajeito-layer-item--hidden .ajeito-layer-label,
      .ajeito-layer-item--hidden .ajeito-layer-icon {
        opacity: 0.5;
      }

      .ajeito-layer-caret {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-tertiary);
        cursor: pointer;
      }
      .ajeito-layer-caret:hover {
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-primary);
      }
      .ajeito-layer-caret--empty {
        visibility: hidden;
      }

      .ajeito-layer-icon {
        display: flex;
        align-items: center;
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
      }

      .ajeito-layer-label {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        min-width: 0;
        overflow: hidden;
      }

      .ajeito-layer-name {
        flex-shrink: 0;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-layer-role {
        flex-shrink: 0;
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
      }

      .ajeito-layer-classes {
        min-width: 0;
        color: var(--ajeito-text-tertiary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-layer-tools {
        display: flex;
        align-items: center;
        flex-shrink: 0;
        gap: 2px;
        margin-left: auto;
        opacity: 0;
        transition: opacity var(--ajeito-duration-fast) var(--ajeito-ease);
      }

      .ajeito-layer-item:hover .ajeito-layer-tools,
      .ajeito-layer-item--selected .ajeito-layer-tools,
      .ajeito-layer-item:focus-within .ajeito-layer-tools {
        opacity: 1;
      }
      /* Camada oculta/travada mantém o botão ativo sempre visível */
      .ajeito-layer-tools .ajeito-layer-btn--active {
        opacity: 1;
      }
      .ajeito-layer-item--hidden .ajeito-layer-tools,
      .ajeito-layer-item--locked .ajeito-layer-tools {
        opacity: 1;
      }
      .ajeito-layer-item--hidden:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active),
      .ajeito-layer-item--locked:not(:hover):not(.ajeito-layer-item--selected) .ajeito-layer-btn:not(.ajeito-layer-btn--active) {
        visibility: hidden;
      }

      .ajeito-layer-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        padding: 0;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-xs);
        color: var(--ajeito-text-tertiary);
        cursor: pointer;
      }
      .ajeito-layer-btn:hover {
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-primary);
      }
      .ajeito-layer-btn--active {
        color: var(--ajeito-text-primary);
      }

      .ajeito-layers-footer {
        display: flex;
        align-items: center;
        flex-shrink: 0;
        height: 28px;
        padding: 0 var(--ajeito-space-3);
        border-top: 1px solid var(--ajeito-border-subtle);
        color: var(--ajeito-text-tertiary);
        font-size: var(--ajeito-text-sm);
      }

      /* =========================================================================
         BARRA FLUTUANTE DE EDIÇÃO INLINE DE TEXTO (Rich-text & Preservação)
         ========================================================================= */
      .ajeito-inline-toolbar {
        position: fixed;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        padding: var(--ajeito-space-1);
        background: var(--ajeito-bg-elevated);
        border: none;
        border-radius: var(--ajeito-radius-md);
        box-shadow: var(--ajeito-shadow-menu);
        font-family: var(--ajeito-font-sans);
        pointer-events: auto;
        user-select: none;
        animation: ajeito-toolbar-fade-in var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      @keyframes ajeito-toolbar-fade-in {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .ajeito-inline-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 16px;
        padding: 0 5px;
        border-radius: var(--ajeito-radius-xs);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1;
      }
      .ajeito-inline-badge--preserved {
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-secondary);
        margin-left: 2px;
      }
      .ajeito-inline-badge--interp {
        background: var(--ajeito-bg-pressed);
        color: var(--ajeito-text-secondary);
      }
      .ajeito-inline-badge--preserved + .ajeito-inline-badge--interp {
        margin-left: 2px;
      }
      .ajeito-inline-group {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .ajeito-inline-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--ajeito-control-h);
        height: var(--ajeito-control-h);
        padding: 0;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-sm);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-strong);
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-inline-btn:hover {
        background: var(--ajeito-bg-hover);
        color: var(--ajeito-text-primary);
      }
      .ajeito-inline-btn--active {
        background: var(--ajeito-bg-active) !important;
        color: var(--ajeito-text-primary) !important;
      }
      .ajeito-inline-divider {
        flex-shrink: 0;
        width: 1px;
        height: 16px;
        margin: 0 2px;
        background: var(--ajeito-border-subtle);
      }
      .ajeito-inline-action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--ajeito-control-h);
        height: var(--ajeito-control-h);
        padding: 0;
        background: transparent;
        border: none;
        border-radius: var(--ajeito-radius-sm);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
        font-weight: var(--ajeito-weight-strong);
        cursor: pointer;
        transition: background-color var(--ajeito-duration-fast) var(--ajeito-ease), color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-inline-action--confirm:hover {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-inline-action--cancel:hover {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }
    `;
  }
}
