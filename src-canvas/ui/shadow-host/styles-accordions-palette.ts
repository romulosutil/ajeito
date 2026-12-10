/**
 * Ajeito — Shadow DOM Host: CSS (ACCORDIONS e PALETA DE CORES)
 * Accordions das seções (Layout, Cor, Texto, Borda, Aparência, Transição) e paleta oficial do Tailwind.
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const ACCORDIONS_PALETTE_STYLES = `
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
      /* Field de largura total na grade de 2 colunas (Família) */
      .ajeito-prop--wide {
        grid-column: 1 / -1;
      }
      #ajeito-dimension-limits > summary {
        cursor: pointer;
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-sm);
      }
      #ajeito-dimension-limits[open] > .ajeito-prop-grid {
        margin-top: var(--ajeito-space-2);
      }
      .ajeito-field--text {
        padding: 0 4px 0 6px;
      }
      .ajeito-field-input--text {
        text-overflow: ellipsis;
      }
      .ajeito-field-input--text::placeholder {
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-field:has(.ajeito-field-input[aria-invalid="true"]) {
        border-color: var(--ajeito-danger);
      }
      .ajeito-field-hint {
        color: var(--ajeito-danger-text);
        font-size: var(--ajeito-text-sm);
        line-height: 14px;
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
      .ajeito-field--native-select {
        padding: 0 4px;
        color: var(--ajeito-text-primary);
        color-scheme: dark;
        font-family: inherit;
        font-size: var(--ajeito-text-sm);
        text-overflow: ellipsis;
        cursor: pointer;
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

      /* Contraste: "AA 4.8" / "Falha 3.1" (botão que abre o diagnóstico inline) */
      .ajeito-wcag-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        height: 18px;
        padding: 0 6px;
        border: 1px solid transparent;
        border-radius: var(--ajeito-radius-xs);
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        font-variant-numeric: tabular-nums;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        transition: border-color var(--ajeito-duration-fast) var(--ajeito-ease), filter var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-wcag-badge:hover {
        filter: brightness(1.12);
      }
      .ajeito-wcag-badge[aria-expanded="true"] {
        border-color: currentColor;
      }
      .ajeito-wcag-badge--pass {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-wcag-badge--fail {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }
      .ajeito-wcag-details {
        display: flex;
        flex-direction: column;
        gap: 3px;
        width: 100%;
        padding: 6px 8px;
        background: var(--ajeito-bg-control);
        border: 1px solid var(--ajeito-border-subtle);
        border-radius: var(--ajeito-radius-sm);
        color: var(--ajeito-text-secondary);
        font-size: var(--ajeito-text-xs);
        line-height: 1.4;
        user-select: text;
      }
      .ajeito-wcag-details[hidden] {
        display: none;
      }
      .ajeito-wcag-details-ratio {
        color: var(--ajeito-text-primary);
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-wcag-details-colors,
      .ajeito-wcag-details-samples {
        font-family: var(--ajeito-font-mono);
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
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
        touch-action: pan-y;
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

`;
