/**
 * Ajeito — Shadow DOM Host: CSS (ABA CÓDIGO (Dev Mode), TOOLBAR e TOASTS)
 * Aba Código (Dev Mode), toolbar principal (cápsula no rodapé) e toasts.
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const DEVMODE_TOOLBAR_TOASTS_STYLES = `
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

      #ajeito-btn-multi-select { display: none; }
      @media (any-pointer: coarse) {
        #ajeito-btn-multi-select { display: inline-flex; }
        .ajeito-topbar {
          height: 56px;
          --ajeito-toolbar-btn: 44px;
        }
        .ajeito-topbar button { min-width: 44px; min-height: 44px; }
        .ajeito-send-more, .ajeito-send-status { margin-bottom: 12px; }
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
      .ajeito-topbar .ajeito-btn[aria-pressed="true"] {
        background: #334155;
        color: #f8fafc;
      }
      .ajeito-topbar .ajeito-btn--primary,
      .ajeito-send-dialog .ajeito-btn--primary {
        background: #1d4ed8;
        color: #fff;
      }
      .ajeito-topbar .ajeito-btn--primary:hover,
      .ajeito-send-dialog .ajeito-btn--primary:hover {
        background: #1e40af;
      }
      .ajeito-topbar .ajeito-badge-counter {
        min-width: 24px;
        height: 28px;
        background: #334155;
        color: #f8fafc;
      }
      .ajeito-send-status {
        position: fixed;
        bottom: 62px;
        left: 50%;
        transform: translateX(-50%);
        width: max-content;
        max-width: min(530px, calc(100vw - 16px));
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: var(--ajeito-radius-md);
        color: #e2e8f0;
        background: var(--ajeito-bg-surface);
        box-shadow: var(--ajeito-shadow-menu);
        font-size: var(--ajeito-text-sm);
        z-index: var(--ajeito-z-toolbar);
      }
      .ajeito-send-status:has(span:empty):not(:has(button:not([hidden]))) { display: none; }
      .ajeito-send-status [hidden] { display: none; }
      .ajeito-send-status button { pointer-events: auto; }
      .ajeito-send-more {
        position: fixed;
        bottom: 116px;
        left: 50%;
        transform: translateX(-50%);
        display: grid;
        gap: 4px;
        padding: 8px;
        max-height: calc(100dvh - 130px);
        overflow: auto;
        pointer-events: auto;
        background: var(--ajeito-bg-surface);
        border-radius: var(--ajeito-radius-md);
        box-shadow: var(--ajeito-shadow-menu);
        z-index: var(--ajeito-z-drawer);
      }
      .ajeito-send-more[hidden], .ajeito-compact-actions { display: none; }
      .ajeito-toolbar-compact .ajeito-topbar-secondary, .ajeito-toolbar-compact .ajeito-topbar-brand { display: none; }
      .ajeito-toolbar-compact .ajeito-compact-actions { display: grid; gap: 4px; }
      .ajeito-send-dialog {
        position: fixed;
        inset: 0;
        margin: auto;
        box-sizing: border-box;
        width: min(580px, calc(100vw - 24px));
        max-height: calc(100dvh - 24px);
        padding: 16px;
        border: 1px solid #475569;
        border-radius: var(--ajeito-radius-lg);
        background: var(--ajeito-bg-surface);
        color: #f8fafc;
        font-size: var(--ajeito-text-md);
        pointer-events: auto;
        overflow: auto;
        overflow-wrap: anywhere;
        user-select: text;
      }
      .ajeito-send-dialog::backdrop { background: #0008; }
      .ajeito-send-dialog h2, .ajeito-send-dialog h3 { margin: 0 0 8px; }
      .ajeito-send-dialog p, .ajeito-send-dialog ul { margin: 0 0 10px; }
      .ajeito-send-dialog .ajeito-apply-plan-list { max-height: none; }
      .ajeito-send-dialog button { margin: 4px 4px 4px 0; }
      .ajeito-send-dialog textarea {
        display: block;
        width: 100%;
        min-height: 150px;
        color: #f8fafc;
        background: var(--ajeito-bg-control);
        user-select: text;
      }
      .ajeito-send-entry { padding: 8px 0; border-bottom: 1px solid #475569; }
      .ajeito-send-dialog :focus-visible, .ajeito-send-more :focus-visible,
      .ajeito-send-status :focus-visible, .ajeito-topbar :focus-visible,
      .ajeito-hud summary:focus-visible, .ajeito-layer-item:focus-visible {
        outline: 2px solid #93c5fd;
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
      /* Servidor conectado, mas nenhum agente em "ajeito wait": o clique só enfileira */
      .ajeito-sse-pill--connected.ajeito-sse-pill--idle .ajeito-sse-dot {
        background: var(--ajeito-warning);
      }

      /* Primário "Ajeitar código" */
      .ajeito-topbar-apply {
        margin-left: 2px;
        gap: 6px;
      }
      .ajeito-topbar-apply[aria-disabled="true"] {
        background: var(--ajeito-bg-active);
        color: #cbd5e1;
        cursor: default;
      }
      .ajeito-topbar-apply[aria-disabled="true"]:hover {
        background: var(--ajeito-bg-active);
      }
      .ajeito-topbar-apply:disabled,
      .ajeito-topbar-apply[disabled] {
        opacity: 0.7;
      }

      @keyframes ajeito-spin {
        to { transform: rotate(360deg); }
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
        color: #a9b6c7;
      }
      .ajeito-notes-input:hover {
        border-color: var(--ajeito-border-default);
      }
      .ajeito-notes-input:focus {
        outline: none;
        border-color: var(--ajeito-border-focus);
      }
      @media (max-width: 640px) {
        .ajeito-topbar { gap: 1px; padding: 4px; }
        .ajeito-topbar .ajeito-topbar-secondary, .ajeito-topbar-brand { display: none; }
        .ajeito-topbar > .ajeito-btn, .ajeito-topbar .ajeito-mode-btn { padding-inline: 6px; }
        .ajeito-compact-actions { display: grid; gap: 4px; }
        .ajeito-send-more { width: min(280px, calc(100vw - 24px)); }
        .ajeito-notes-input {
          width: 100%;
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
         TOASTS (info | success | warning | error) — rodapé central, acima do status
         ========================================================================= */
      .ajeito-toast-container {
        position: fixed;
        bottom: var(--ajeito-toast-bottom, 68px);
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
      /* Fallback quando ResizeObserver não definiu --ajeito-toast-bottom */
      .ajeito-ui-layer:has(.ajeito-send-status:not(:has(span:empty))) ~ .ajeito-toast-container {
        bottom: var(--ajeito-toast-bottom, 98px);
      }
      .ajeito-toast {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--ajeito-space-3);
        max-width: min(560px, calc(100vw - 32px));
        padding: 8px 10px 8px 12px;
        background: var(--ajeito-bg-elevated);
        color: var(--ajeito-text-primary);
        border: 1px solid var(--ajeito-border-default);
        border-radius: var(--ajeito-radius-lg);
        box-shadow: var(--ajeito-shadow-elevation);
        font-size: var(--ajeito-text-md);
        font-weight: var(--ajeito-weight-medium);
        line-height: 1.4;
        pointer-events: auto;
        opacity: 0;
        transform: translateY(4px);
        transition: opacity var(--ajeito-duration) var(--ajeito-ease), transform var(--ajeito-duration) var(--ajeito-ease);
      }
      .ajeito-toast--visible {
        opacity: 1;
        transform: translateY(0);
      }
      .ajeito-toast-body {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-2);
        min-width: 0;
      }
      .ajeito-toast-icon {
        display: inline-flex;
        flex-shrink: 0;
        width: 20px;
        height: 20px;
        align-items: center;
        justify-content: center;
        border-radius: var(--ajeito-radius-pill);
        background: rgba(255, 255, 255, 0.06);
        color: var(--ajeito-text-secondary);
      }
      .ajeito-toast-message {
        min-width: 0;
        overflow-wrap: anywhere;
        user-select: text;
      }
      .ajeito-toast-actions {
        display: inline-flex;
        align-items: center;
        gap: var(--ajeito-space-1);
        flex-shrink: 0;
      }
      .ajeito-toast-pin,
      .ajeito-toast-close {
        min-width: 24px;
        min-height: 24px;
      }
      .ajeito-toast-pin[aria-pressed="true"] {
        background: var(--ajeito-accent-soft);
        color: var(--ajeito-accent-glow);
      }
      .ajeito-toast-progress {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 2px;
        background: rgba(255, 255, 255, 0.06);
        pointer-events: none;
      }
      .ajeito-toast-progress-bar {
        width: 100%;
        height: 100%;
        background: var(--ajeito-accent-glow);
        transform-origin: left center;
        animation: ajeito-toast-countdown var(--ajeito-toast-duration, 3200ms) linear forwards;
      }
      .ajeito-toast--success .ajeito-toast-progress-bar {
        background: var(--ajeito-success);
      }
      .ajeito-toast--paused .ajeito-toast-progress-bar,
      .ajeito-toast--pinned .ajeito-toast-progress-bar {
        animation-play-state: paused;
      }
      .ajeito-toast--pinned .ajeito-toast-progress {
        opacity: 0.35;
      }
      @keyframes ajeito-toast-countdown {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
      .ajeito-toast--info .ajeito-toast-icon {
        background: var(--ajeito-accent-soft);
        color: var(--ajeito-accent-glow);
      }
      .ajeito-toast--success .ajeito-toast-icon {
        background: var(--ajeito-success-soft);
        color: var(--ajeito-success);
      }
      .ajeito-toast--warning .ajeito-toast-icon {
        background: var(--ajeito-warning-soft);
        color: var(--ajeito-warning);
      }
      .ajeito-toast--error .ajeito-toast-icon {
        background: var(--ajeito-danger-soft);
        color: var(--ajeito-danger-text);
      }

`;
