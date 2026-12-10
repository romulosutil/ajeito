/**
 * Ajeito — Shadow DOM Host: CSS (OVERLAYS DO CANVAS, HUD FLUTUANTE e SEÇÕES DO PAINEL)
 * Overlays do canvas (hover, seleção, alças), HUD flutuante (Inspector) e seções do painel.
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const OVERLAYS_HUD_STYLES = `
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
      .ajeito-select-box--moving { z-index: 35; }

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
      .ajeito-move-grip { display: none; touch-action: none; user-select: none; }
      .ajeito-move-grip:not([hidden]) {
        display: inline-flex;
        width: auto;
        gap: 3px;
        padding-inline: 5px;
        font-size: var(--ajeito-text-xs);
        cursor: grab;
      }
      .ajeito-move-grip--active { background: rgba(255, 255, 255, 0.25); }
      .ajeito-select-badge-btn:focus-visible,
      .ajeito-hud .ajeito-icon-btn:focus-visible,
      .ajeito-hud .ajeito-btn:focus-visible,
      .ajeito-hud summary:focus-visible {
        outline: 2px solid #ffffff;
        outline-offset: 1px;
        box-shadow: 0 0 0 3px #0f172a, 0 0 0 5px #38bdf8;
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
        --ajeito-hit-x: 50%;
        --ajeito-hit-y: 50%;
        width: min(var(--ajeito-handle-size, 20px), var(--ajeito-handle-hit-x, 20px));
        height: min(var(--ajeito-handle-size, 20px), var(--ajeito-handle-hit-y, 20px));
        transform: translate(calc(-1 * var(--ajeito-hit-x)), calc(-1 * var(--ajeito-hit-y)));
        pointer-events: auto;
        touch-action: none;
      }
      .ajeito-handle::after {
        content: '';
        position: absolute;
        top: var(--ajeito-hit-y);
        left: var(--ajeito-hit-x);
        width: min(7px, 100%);
        height: min(7px, 100%);
        background: var(--ajeito-handle-fill);
        border: 1px solid var(--ajeito-select-color, var(--ajeito-accent));
        border-radius: 1px;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }
      .ajeito-handle:hover::after { transform: translate(-50%, -50%) scale(1.2); }
      .ajeito-handle:focus-visible { outline: none; }
      .ajeito-handle:focus-visible::after {
        transform: translate(-50%, -50%) scale(1.35);
        outline: 2px solid #ffffff;
        outline-offset: 1px;
        box-shadow: 0 0 0 2px #0f172a, 0 0 0 4px #38bdf8;
      }
      .ajeito-handle--nw, .ajeito-handle--n, .ajeito-handle--ne { --ajeito-hit-y: 72%; }
      .ajeito-handle--sw, .ajeito-handle--s, .ajeito-handle--se { --ajeito-hit-y: 28%; }
      .ajeito-handle--nw, .ajeito-handle--w, .ajeito-handle--sw { --ajeito-hit-x: 72%; }
      .ajeito-handle--ne, .ajeito-handle--e, .ajeito-handle--se { --ajeito-hit-x: 28%; }
      .ajeito-handle--nw { top: 0; left: 0; cursor: nwse-resize; }
      .ajeito-handle--n  { top: 0; left: 50%; cursor: ns-resize; }
      .ajeito-handle--ne { top: 0; left: 100%; cursor: nesw-resize; }
      .ajeito-handle--e  { top: 50%; left: 100%; cursor: ew-resize; }
      .ajeito-handle--se { top: 100%; left: 100%; cursor: nwse-resize; }
      .ajeito-handle--s  { top: 100%; left: 50%; cursor: ns-resize; }
      .ajeito-handle--sw { top: 100%; left: 0; cursor: nesw-resize; }
      .ajeito-handle--w  { top: 50%; left: 0; cursor: ew-resize; }

      @media (any-pointer: coarse) {
        .ajeito-select-badge { height: 44px; z-index: 1; }
        .ajeito-select-badge--above { transform: translateY(-28px); }
        .ajeito-select-badge-btn { width: 44px; height: 44px; }
        .ajeito-move-grip:not([hidden]) {
          display: inline-flex;
          width: auto;
          min-width: 44px;
          gap: 4px;
          padding-inline: 6px;
          cursor: grab;
        }
        .ajeito-handle { --ajeito-handle-size: 44px; }
        .ajeito-handle--nw, .ajeito-handle--n, .ajeito-handle--ne { --ajeito-hit-y: 86%; }
        .ajeito-handle--sw, .ajeito-handle--s, .ajeito-handle--se { --ajeito-hit-y: 14%; }
        .ajeito-handle--nw, .ajeito-handle--w, .ajeito-handle--sw { --ajeito-hit-x: 86%; }
        .ajeito-handle--ne, .ajeito-handle--e, .ajeito-handle--se { --ajeito-hit-x: 14%; }
        #ajeito-hud-drag, #ajeito-hud-edit-text { min-height: 44px; }
        #ajeito-hud-close, #ajeito-hud-position { min-width: 44px; min-height: 44px; }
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
      .ajeito-hud-context details { padding: 4px 0; }
      .ajeito-hud-context summary {
        cursor: pointer;
        min-height: 24px;
        color: #f8fafc;
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-hud-context details ul, .ajeito-scope-explanation { margin: 4px 0; }
      .ajeito-hud .ajeito-hud-multi-banner { white-space: normal; height: auto; }
      .ajeito-hud-tab--active, .ajeito-seg-btn--active { color: #f8fafc; }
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
        touch-action: none;
        flex-shrink: 0;
      }
      .ajeito-hud-header:active {
        cursor: grabbing;
      }
      .ajeito-hud-header-actions {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }
      .ajeito-nudge-pad {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .ajeito-nudge-pad .ajeito-icon-btn,
      #ajeito-hud-position {
        min-width: 24px;
        min-height: 24px;
      }
      .ajeito-subdetails { margin-top: 4px; }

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

`;
