/**
 * Ajeito — Shadow DOM Host: CSS (GIZMOS, DRAG & DROP, MULTI-SELEÇÃO, CAMADAS e EDIÇÃO INLINE)
 * Gizmos, smart drag & drop, multi-seleção, gaveta de camadas e barra flutuante de edição inline de texto.
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const CANVAS_TOOLS_STYLES = `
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
        touch-action: none;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
        transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-radius-dot:hover {
        transform: scale(1.35);
      }
      .ajeito-radius-dot:focus-visible {
        transform: scale(1.45);
        outline: 2px solid #ffffff;
        outline-offset: 1px;
        box-shadow: 0 0 0 2px #0f172a, 0 0 0 4px #38bdf8;
      }
      .ajeito-radius-dot--decoupled {
        box-shadow: 0 0 0 1.5px var(--ajeito-accent), 0 1px 2px rgba(0, 0, 0, 0.35);
      }
      .ajeito-padding-bar {
        position: absolute;
        background: var(--ajeito-spacing-guide);
        border-radius: 999px;
        pointer-events: auto;
        touch-action: none;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        transition: transform var(--ajeito-duration-fast) var(--ajeito-ease);
      }
      .ajeito-padding-bar:hover {
        transform: scale(1.2);
      }
      .ajeito-padding-bar:focus-visible {
        outline: 2px solid #ffffff;
        outline-offset: 2px;
        box-shadow: 0 0 0 2px #0f172a, 0 0 0 4px #38bdf8;
      }
      .ajeito-move-popover {
        position: absolute;
        top: 4px;
        left: 0;
        z-index: 30;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 6px;
        background: var(--ajeito-bg-elevated);
        border: 1px solid var(--ajeito-border-subtle);
        border-radius: var(--ajeito-radius-md);
        box-shadow: var(--ajeito-shadow-elevation);
        pointer-events: auto;
      }
      .ajeito-move-popover[hidden] { display: none !important; }
      .ajeito-move-popover-row { display: flex; align-items: center; gap: 4px; }
      .ajeito-move-popover .ajeito-btn,
      .ajeito-move-popover .ajeito-icon-btn { min-width: 24px; min-height: 24px; }
      .ajeito-move-popover button:focus-visible {
        outline: 2px solid #ffffff;
        outline-offset: 1px;
        box-shadow: 0 0 0 3px #0f172a, 0 0 0 5px #38bdf8;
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
      @media (any-pointer: coarse) {
        .ajeito-radius-dot::before, .ajeito-padding-bar::before {
          content: '';
          position: absolute;
          inset: -7px;
        }
        .ajeito-layer-item { min-height: 44px; }
        .ajeito-inline-toolbar .ajeito-inline-action { min-width: 44px; min-height: 44px; }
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
