/**
 * Ajeito — Shadow DOM Host: CSS do overlay "aplicando no código" e dos contornos de instâncias iguais.
 * Fragmento verbatim da folha de estilos isolada; a ordem de composição está em ./styles.ts.
 */

export const APPLY_LOCK_STYLES = `
      /* =========================================================================
         OVERLAY "APLICANDO NO CÓDIGO" (ApplyLock) — trava a tela até o agente terminar
         ========================================================================= */
      .ajeito-apply-lock {
        position: fixed;
        inset: 0;
        z-index: var(--ajeito-z-lock);
        width: min(400px, calc(100vw - 32px));
        max-width: none;
        max-height: calc(100vh - 32px);
        margin: auto;
        padding: 0;
        border: none;
        background: transparent;
        color: inherit;
        overflow: visible;
        pointer-events: auto;
        overscroll-behavior: contain;
        touch-action: none;
        outline: none;
      }
      .ajeito-apply-lock::backdrop {
        background: rgba(10, 10, 10, 0.55);
        cursor: progress;
      }
      .ajeito-apply-lock-card {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-3);
        width: 100%;
        max-height: calc(100vh - 32px);
        padding: var(--ajeito-space-4);
        background: var(--ajeito-bg-surface);
        color: var(--ajeito-text-primary);
        border-radius: var(--ajeito-radius-lg);
        box-shadow: var(--ajeito-shadow-elevation);
        cursor: default;
        outline: none;
      }
      .ajeito-apply-lock:focus-visible .ajeito-apply-lock-card,
      .ajeito-apply-lock-card:focus-visible {
        box-shadow: var(--ajeito-shadow-elevation), 0 0 0 2px var(--ajeito-border-focus);
      }
      .ajeito-apply-lock-head {
        display: flex;
        align-items: center;
        gap: var(--ajeito-space-2);
      }
      .ajeito-apply-lock-spinner {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        border: 2px solid var(--ajeito-border-default);
        border-top-color: var(--ajeito-accent-glow);
        border-radius: 50%;
        animation: ajeito-spin 0.8s linear infinite;
      }
      .ajeito-apply-lock-title {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: var(--ajeito-text-md);
        font-weight: var(--ajeito-weight-strong);
        line-height: 1.3;
      }
      .ajeito-apply-lock-timer {
        flex-shrink: 0;
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-sm);
        color: var(--ajeito-text-tertiary);
        font-variant-numeric: tabular-nums;
      }
      .ajeito-apply-lock-status {
        margin: 0;
        font-size: var(--ajeito-text-sm);
        line-height: 1.45;
        color: var(--ajeito-text-secondary);
        overflow-wrap: anywhere;
      }
      .ajeito-apply-lock-plan {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-1);
        min-height: 0;
      }
      .ajeito-apply-lock-plan-label {
        font-size: var(--ajeito-text-xs);
        font-weight: var(--ajeito-weight-medium);
        color: var(--ajeito-text-tertiary);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .ajeito-apply-plan-list {
        display: flex;
        flex-direction: column;
        gap: var(--ajeito-space-1);
        margin: 0;
        padding: 0;
        list-style: none;
        max-height: 240px;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .ajeito-apply-plan-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: var(--ajeito-space-2);
        background: var(--ajeito-bg-control);
        border-radius: var(--ajeito-radius-sm);
      }
      .ajeito-apply-plan-head {
        display: flex;
        align-items: baseline;
        gap: var(--ajeito-space-2);
        min-width: 0;
      }
      .ajeito-apply-plan-name {
        flex-shrink: 0;
        max-width: 50%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: var(--ajeito-weight-medium);
      }
      .ajeito-apply-plan-meta {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: var(--ajeito-text-xs);
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-apply-plan-changes {
        font-family: var(--ajeito-font-mono);
        font-size: var(--ajeito-text-xs);
        color: var(--ajeito-text-secondary);
        overflow-wrap: anywhere;
      }
      .ajeito-apply-plan-more {
        padding: 0 var(--ajeito-space-2);
        font-size: var(--ajeito-text-xs);
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-apply-lock-help {
        margin: 0;
        font-size: var(--ajeito-text-xs);
        line-height: 1.45;
        color: var(--ajeito-text-tertiary);
      }
      .ajeito-apply-lock-actions {
        display: flex;
        justify-content: flex-end;
      }
      @media (prefers-reduced-motion: reduce) {
        .ajeito-apply-lock-spinner {
          animation: none;
          border-color: var(--ajeito-accent-glow);
          opacity: 0.7;
        }
      }

      /* Contorno tracejado das outras instâncias iguais do selecionado (alcance de "Esta tela") */
      .ajeito-instance-outline {
        position: fixed;
        display: none;
        pointer-events: none;
        border: 1px dashed rgba(96, 165, 250, 0.55);
        border-radius: 2px;
        z-index: 14;
      }
`;
