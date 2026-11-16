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
      /* Servidor conectado, mas nenhum agente em "ajeito wait": o clique só enfileira */
      .ajeito-sse-pill--connected.ajeito-sse-pill--idle .ajeito-sse-dot {
        background: var(--ajeito-warning);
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

`;
