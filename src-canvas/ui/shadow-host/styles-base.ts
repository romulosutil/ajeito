/**
 * Ajeito — Shadow DOM Host: CSS (TOKENS, BASE e PRIMITIVOS)
 * Tokens do design system "Inspector UI3", base/superfícies do navegador e primitivos reutilizados (botões, inputs, etc.).
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const BASE_STYLES = `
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
        --ajeito-bg-toggle-pressed: #1e3a8a;

        /* Bordas */
        --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
        --ajeito-border-default: rgba(255, 255, 255, 0.12);
        --ajeito-border-control: #767676;
        --ajeito-border-active: #94a3b8;
        --ajeito-border-focus: #3b82f6;

        /* Texto */
        --ajeito-text-primary: #f2f2f2;
        --ajeito-text-active: #f8fafc;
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
        --ajeito-z-lock: 28; /* overlay de "aplicando": acima de todo o canvas; só os toasts passam por cima */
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
        border: 1px solid var(--ajeito-border-control);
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
      .ajeito-btn[aria-pressed="true"] {
        background: var(--ajeito-bg-toggle-pressed);
        color: var(--ajeito-text-on-accent);
        border-color: var(--ajeito-accent-glow);
      }
      .ajeito-btn[aria-pressed="true"]:hover,
      .ajeito-btn[aria-pressed="true"]:active {
        background: var(--ajeito-bg-toggle-pressed);
        border-color: var(--ajeito-accent-glow);
      }
      .ajeito-btn:disabled,
      .ajeito-btn[disabled] {
        opacity: 0.45;
        border-style: dashed;
        color: var(--ajeito-text-disabled);
        cursor: not-allowed;
        pointer-events: none;
      }
      .ajeito-btn[aria-disabled="true"] {
        opacity: 0.45;
        border-style: dashed;
        border-color: var(--ajeito-border-control);
        color: var(--ajeito-text-disabled);
        cursor: not-allowed;
      }
      .ajeito-btn[aria-disabled="true"]:hover,
      .ajeito-btn[aria-disabled="true"]:active {
        background: transparent;
      }

      /* Segmented control: trilho bg-control, item ativo neutro (único estilo de "ativo") */
      .ajeito-segmented {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 2px;
        width: 100%;
        padding: 2px;
        background: var(--ajeito-bg-control);
        border: 1px solid var(--ajeito-border-control);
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
        border: 1px solid transparent;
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
        border: 1px solid var(--ajeito-border-control);
        border-radius: var(--ajeito-radius-xs);
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-field:hover,
      .ajeito-scrubber-field:hover {
        border-color: var(--ajeito-border-active);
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
        outline: none;
        color: var(--ajeito-text-primary);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        font-variant-numeric: tabular-nums;
        user-select: text;
      }
      .ajeito-field-input:not(.ajeito-field) {
        background: transparent;
        border: none;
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

      @media (forced-colors: active) {
        :host {
          --ajeito-bg-active: Highlight;
          --ajeito-bg-toggle-pressed: Highlight;
          --ajeito-border-control: ButtonBorder;
          --ajeito-border-active: Highlight;
          --ajeito-border-focus: Highlight;
          --ajeito-text-active: HighlightText;
          --ajeito-text-on-accent: HighlightText;
          --ajeito-text-disabled: GrayText;
          --ajeito-accent-glow: Highlight;
        }
        .ajeito-btn,
        .ajeito-field,
        .ajeito-scrubber-field,
        .ajeito-segmented,
        .ajeito-hud-tabs,
        .ajeito-devmode-tabs,
        .ajeito-palette-targets,
        .ajeito-color-chip,
        .ajeito-notes-input,
        .ajeito-layers-search-field {
          border-color: ButtonBorder;
        }
        .ajeito-btn[aria-pressed="true"],
        .ajeito-seg-btn--active,
        .ajeito-seg-btn[aria-pressed="true"],
        .ajeito-hud-tab--active,
        .ajeito-devmode-tab-btn--active,
        .ajeito-palette-target-btn--active,
        .ajeito-palette-family-btn--active,
        .ajeito-chip-btn--active {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
          border-color: Highlight;
        }
        .ajeito-btn:disabled,
        .ajeito-btn[disabled],
        .ajeito-btn[aria-disabled="true"],
        .ajeito-topbar-apply[aria-disabled="true"] {
          opacity: 1;
          color: GrayText;
          border-color: GrayText;
          border-style: dashed;
        }
      }

`;
