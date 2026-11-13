/**
 * Ajeito — Shadow DOM Host (`#ajeito-root`)
 * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
 * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
 * Implementa os tokens de Design System "Ajeito UI Pro" (Linear / Figma UI3 Dark).
 */

import { SessionStore } from '../core/session-store';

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
   */
  public showToast(message: string, variant: 'info' | 'success' | 'warning' = 'info', durationMs = 3200): void {
    const toast = document.createElement('div');
    toast.className = `ajeito-toast ajeito-toast--${variant}`;
    toast.textContent = message;
    this.toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('ajeito-toast--visible');
    });

    setTimeout(() => {
      toast.classList.remove('ajeito-toast--visible');
      setTimeout(() => toast.remove(), 220);
    }, durationMs);
  }

  public destroy(): void {
    this.hostElement.remove();
  }

  public static getIsolatedStylesheet(): string {
    return `
      :host {
        /* Surfaces (Dark Glassmorphism estilo Linear / Figma UI3) */
        --ajeito-bg-surface: rgba(13, 17, 23, 0.92);
        --ajeito-bg-elevated: rgba(22, 27, 34, 0.95);
        --ajeito-bg-control: #090d11;
        --ajeito-bg-hover: rgba(255, 255, 255, 0.06);
        --ajeito-bg-active: rgba(56, 189, 248, 0.14);

        /* Borders & Hairlines (Bordas internas sutis de 1px) */
        --ajeito-border-subtle: rgba(255, 255, 255, 0.08);
        --ajeito-border-default: rgba(255, 255, 255, 0.14);
        --ajeito-border-focus: #38bdf8;
        --ajeito-shadow-elevation: 0 20px 45px -10px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08);

        /* Brand & Accents */
        --ajeito-accent-primary: #2563eb;
        --ajeito-accent-glow: #38bdf8;
        --ajeito-accent-gradient: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);

        /* Papéis do Design Atômico (Atomic Roles) */
        --ajeito-atom-bg: rgba(59, 130, 246, 0.2);
        --ajeito-atom-fg: #60a5fa;
        --ajeito-molecule-bg: rgba(139, 92, 246, 0.2);
        --ajeito-molecule-fg: #a78bfa;
        --ajeito-organism-bg: rgba(236, 72, 153, 0.2);
        --ajeito-organism-fg: #f472b6;
        --ajeito-page-bg: rgba(16, 185, 129, 0.2);
        --ajeito-page-fg: #34d399;

        /* Tipografia */
        --ajeito-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        --ajeito-font-mono: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Consolas, ui-monospace, monospace;

        /* Raios e Transições */
        --ajeito-radius-sm: 6px;
        --ajeito-radius-md: 8px;
        --ajeito-radius-lg: 12px;
        --ajeito-radius-pill: 9999px;
        --ajeito-ease: cubic-bezier(0.16, 1, 0.3, 1);
      }

      :host, * {
        box-sizing: border-box;
        font-family: var(--ajeito-font-sans, -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif);
        -webkit-font-smoothing: antialiased;
        user-select: none;
      }

      .ajeito-overlay-layer,
      .ajeito-ui-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
      }

      /* Caixa de Hover (tracejada azul-claro) */
      .ajeito-hover-box {
        position: fixed;
        pointer-events: none;
        border: 1.5px dashed #38bdf8;
        background: rgba(56, 189, 248, 0.04);
        border-radius: 4px;
        transition: all 0.04s var(--ajeito-ease, cubic-bezier(0.16, 1, 0.3, 1));
        display: none;
      }

      .ajeito-hover-badge {
        position: absolute;
        top: -22px;
        left: -1.5px;
        background: var(--ajeito-bg-surface, #0f172a);
        color: var(--ajeito-accent-glow, #38bdf8);
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        border: 1px solid rgba(56, 189, 248, 0.35);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      /* Caixa de Seleção Ativa (estilo Figma) */
      .ajeito-select-box {
        position: fixed;
        pointer-events: none;
        border: 2px solid #2563eb;
        background: rgba(37, 99, 235, 0.03);
        display: none;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .ajeito-select-box--component {
        border-color: #8b5cf6 !important;
        background: rgba(139, 92, 246, 0.04) !important;
      }
      .ajeito-select-box--instance {
        border-color: #2563eb !important;
        background: rgba(37, 99, 235, 0.03) !important;
      }

      .ajeito-select-badge {
        position: absolute;
        top: -26px;
        left: -2px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: var(--ajeito-bg-surface, #1e293b);
        backdrop-filter: blur(8px);
        color: #f8fafc;
        font-size: 11px;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 5px;
        white-space: nowrap;
        border: 1px solid rgba(59, 130, 246, 0.5);
        box-shadow: var(--ajeito-shadow-elevation, 0 4px 12px rgba(0, 0, 0, 0.3));
        pointer-events: auto;
      }

      .ajeito-role-pill {
        font-size: 9px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 1px 5px;
        border-radius: 3px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .ajeito-role-pill--atom { background: var(--ajeito-atom-bg, rgba(59, 130, 246, 0.2)); color: var(--ajeito-atom-fg, #60a5fa); border: 1px solid rgba(59, 130, 246, 0.4); }
      .ajeito-role-pill--molecule { background: var(--ajeito-molecule-bg, rgba(139, 92, 246, 0.2)); color: var(--ajeito-molecule-fg, #a78bfa); border: 1px solid rgba(139, 92, 246, 0.4); }
      .ajeito-role-pill--organism { background: var(--ajeito-organism-bg, rgba(236, 72, 153, 0.2)); color: var(--ajeito-organism-fg, #f472b6); border: 1px solid rgba(236, 72, 153, 0.4); }
      .ajeito-role-pill--page { background: var(--ajeito-page-bg, rgba(16, 185, 129, 0.2)); color: var(--ajeito-page-fg, #34d399); border: 1px solid rgba(16, 185, 129, 0.4); }

      .ajeito-behavior-pill {
        font-size: 9px;
        letter-spacing: 0.02em;
        padding: 1px 6px;
        border-radius: 3px;
        font-weight: 700;
        background: #f59e0b;
        color: #0f172a;
        box-shadow: 0 1px 3px rgba(245, 158, 11, 0.4);
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }

      .ajeito-rsc-pill {
        font-size: 9px;
        letter-spacing: 0.04em;
        padding: 1px 5px;
        border-radius: 3px;
        font-weight: 700;
        text-transform: uppercase;
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .ajeito-rsc-pill--server {
        background: rgba(56, 189, 248, 0.2);
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.4);
      }
      .ajeito-rsc-pill--client {
        background: rgba(168, 85, 247, 0.2);
        color: #c084fc;
        border: 1px solid rgba(168, 85, 247, 0.4);
      }

      /* 8 Alças de Redimensionamento (Handles) */
      .ajeito-handle {
        position: absolute;
        width: 9px;
        height: 9px;
        background: #ffffff;
        border: 2px solid #2563eb;
        border-radius: 2px;
        pointer-events: auto;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
        transition: transform 0.1s ease, background 0.1s ease;
      }
      .ajeito-handle:hover {
        transform: scale(1.25);
        background: #dbeafe;
      }
      .ajeito-handle--nw { top: -5px; left: -5px; cursor: nwse-resize; }
      .ajeito-handle--n  { top: -5px; left: calc(50% - 4.5px); cursor: ns-resize; }
      .ajeito-handle--ne { top: -5px; right: -5px; cursor: nesw-resize; }
      .ajeito-handle--e  { top: calc(50% - 4.5px); right: -5px; cursor: ew-resize; }
      .ajeito-handle--se { bottom: -5px; right: -5px; cursor: nwse-resize; }
      .ajeito-handle--s  { bottom: -5px; left: calc(50% - 4.5px); cursor: ns-resize; }
      .ajeito-handle--sw { bottom: -5px; left: -5px; cursor: nesw-resize; }
      .ajeito-handle--w  { top: calc(50% - 4.5px); left: -5px; cursor: ew-resize; }

      /* Pílula de Dimensão ao Vivo durante o Resize */
      .ajeito-dim-pill {
        position: absolute;
        bottom: -24px;
        left: 50%;
        transform: translateX(-50%);
        background: #2563eb;
        color: #ffffff;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.25);
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
        display: inline-flex;
        align-items: center;
        gap: 5px;
        pointer-events: auto;
        user-select: none;
      }
      .ajeito-dim-pill--component {
        background: #7c3aed;
      }
      .ajeito-dim-pill--warning {
        background: #b45309;
      }
      .ajeito-dim-pill--grid {
        background: #0284c7;
      }
      .ajeito-ratio-lock-btn {
        background: rgba(255, 255, 255, 0.16);
        border: none;
        border-radius: 3px;
        color: #ffffff;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 1px 3px;
        line-height: 1;
        transition: background 0.15s ease, transform 0.1s ease;
      }
      .ajeito-ratio-lock-btn:hover {
        background: rgba(255, 255, 255, 0.32);
        transform: scale(1.08);
      }
      .ajeito-ratio-lock-btn--active {
        background: #ffffff;
        color: #1e293b;
      }
      .ajeito-dim-badge {
        background: rgba(0, 0, 0, 0.28);
        padding: 1px 4px;
        border-radius: 3px;
        font-size: 9px;
        letter-spacing: 0.02em;
      }

      /* HUD Flutuante (Inspector Visual) */
      .ajeito-hud {
        position: fixed;
        width: 320px;
        max-width: 320px;
        box-sizing: border-box;
        background: rgba(13, 17, 23, 0.94);
        backdrop-filter: blur(16px);
        color: #f8fafc;
        border: 1px solid var(--ajeito-border-default, rgba(148, 163, 184, 0.22));
        border-radius: var(--ajeito-radius-lg, 12px);
        box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
        padding: 10px 12px;
        pointer-events: auto;
        display: none;
        flex-direction: column !important;
        gap: 8px;
        font-size: 12px;
        z-index: 10;
        max-height: calc(100vh - 40px);
        overflow-y: auto;
        overflow-x: hidden;
        transition: border-top-color 0.2s ease;
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
      }
      .ajeito-hud-sticky-header {
        position: sticky;
        top: 0;
        z-index: 10;
        background: var(--ajeito-bg-surface);
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        flex-shrink: 0;
      }
      .ajeito-hud-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        max-height: calc(100vh - 84px);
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
      .ajeito-hud[data-scope="component-definition"] {
        border-top: 2.5px solid #8b5cf6;
      }
      .ajeito-hud[data-scope="design-system-and-docs"] {
        border-top: 2.5px solid #10b981;
      }
      .ajeito-hud[data-scope="instance-only"] {
        border-top: 2.5px solid #38bdf8;
      }

      .ajeito-hud-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        padding-bottom: 6px;
        cursor: grab;
        width: 100%;
        flex-shrink: 0;
      }

      .ajeito-hud-title {
        font-weight: 600;
        font-size: 12px;
        color: #e2e8f0;
        display: flex;
        align-items: center;
        gap: 6px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        min-width: 0;
      }

      /* Inspector Tabs (Design vs Dev Mode) */
      .ajeito-hud-tabs {
        display: flex;
        align-items: center;
        gap: 2px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        border-radius: var(--ajeito-radius-md, 8px);
        padding: 2px;
        width: 100%;
        flex-shrink: 0;
      }
      .ajeito-hud-tab {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        background: transparent;
        border: none;
        color: #94a3b8;
        font-size: 11px;
        font-weight: 600;
        padding: 4px 6px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      .ajeito-hud-tab:hover {
        color: #e2e8f0;
      }
      .ajeito-hud-tab--active {
        background: rgba(255, 255, 255, 0.08);
        color: #ffffff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
      }

      /* Trilha Hierárquica de Breadcrumbs (Navegação Ancestral & Salto React) */
      .ajeito-breadcrumbs-section {
        display: flex;
        flex-direction: column;
        gap: 4px;
        width: 100%;
        padding: 4px 0;
        border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        margin-bottom: 4px;
      }
      .ajeito-breadcrumbs-trail {
        display: flex;
        align-items: center;
        gap: 3px;
        flex-wrap: wrap;
        width: 100%;
        padding: 3px 0;
      }
      .ajeito-breadcrumbs-trail--react {
        background: rgba(139, 92, 246, 0.06);
        border: 1px solid rgba(139, 92, 246, 0.18);
        border-radius: 6px;
        padding: 3px 6px;
      }
      .ajeito-breadcrumbs-trail--dom {
        padding: 2px 4px;
      }
      .ajeito-breadcrumbs-label {
        font-size: 10px;
        font-weight: 600;
        color: #64748b;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        margin-right: 2px;
      }
      .ajeito-breadcrumbs-trail--react .ajeito-breadcrumbs-label {
        color: #a78bfa;
      }
      .ajeito-crumb-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        border-radius: 4px;
        padding: 2px 6px;
        font-size: 10px;
        font-family: var(--ajeito-font-mono, monospace);
        color: #94a3b8;
        cursor: pointer;
        transition: all 0.1s ease;
      }
      .ajeito-crumb-pill:hover {
        background: rgba(56, 189, 248, 0.16);
        border-color: #38bdf8;
        color: #ffffff;
      }
      .ajeito-crumb-pill--current {
        background: rgba(37, 99, 235, 0.25);
        border-color: #38bdf8;
        color: #ffffff;
        font-weight: 700;
      }
      .ajeito-crumb-pill--react {
        color: #c4b5fd;
        border-color: rgba(139, 92, 246, 0.25);
      }
      .ajeito-crumb-pill--react:hover {
        background: rgba(139, 92, 246, 0.2);
        border-color: #a78bfa;
        color: #ffffff;
      }
      .ajeito-crumb-pill--react.ajeito-crumb-pill--current {
        background: rgba(139, 92, 246, 0.3);
        border-color: #a78bfa;
        color: #ffffff;
        font-weight: 700;
      }
      .ajeito-role-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        display: inline-block;
      }
      .ajeito-role-dot--atom { background: #38bdf8; }
      .ajeito-role-dot--molecule { background: #a855f7; }
      .ajeito-role-dot--organism { background: #34d399; }
      .ajeito-role-dot--page { background: #f59e0b; }

      .ajeito-breadcrumbs-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 2px 2px 0 2px;
      }
      .ajeito-breadcrumbs-hint {
        font-size: 9px;
        color: #64748b;
        font-family: var(--ajeito-font-mono, monospace);
      }
      .ajeito-breadcrumbs-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .ajeito-jump-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
        border-radius: 4px;
        padding: 2px 6px;
        font-size: 9px;
        font-weight: 600;
        color: #94a3b8;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      .ajeito-jump-btn:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.25);
        color: #ffffff;
      }
      .ajeito-mini-kbd {
        font-size: 8px;
        font-family: var(--ajeito-font-mono, monospace);
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 3px;
        padding: 0 3px;
        color: #cbd5e1;
      }

      .ajeito-section {
        display: flex;
        flex-direction: column;
        gap: 5px;
        width: 100%;
        min-width: 0;
        flex-shrink: 0;
      }

      .ajeito-section-label {
        font-size: 10px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #94a3b8;
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
      }

      .ajeito-segmented {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 4px;
        background: var(--ajeito-bg-control, #090d11);
        padding: 3px;
        border-radius: 7px;
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        width: 100%;
        box-sizing: border-box;
      }

      .ajeito-seg-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        font-size: 10px;
        font-weight: 600;
        padding: 5px 4px;
        border-radius: 5px;
        cursor: pointer;
        text-align: center;
        transition: all 0.12s ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .ajeito-seg-btn:hover {
        color: #f1f5f9;
        background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.06));
      }
      .ajeito-seg-btn--active {
        background: var(--ajeito-accent-primary, #2563eb);
        color: #ffffff;
        box-shadow: 0 1px 4px rgba(37, 99, 235, 0.4);
      }

      /* Seção de Comportamentos & Estados (Cascata CSS) */
      .ajeito-section--behaviors {
        background: rgba(22, 27, 34, 0.7);
        border: 1px solid rgba(59, 130, 246, 0.25);
        border-radius: var(--ajeito-radius-md, 8px);
        padding: 8px;
        gap: 7px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
      }

      .ajeito-cascade-breadcrumb {
        font-size: 10px;
        font-weight: 700;
        color: #60a5fa;
        display: flex;
        align-items: center;
        gap: 4px;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }

      .ajeito-cascade-context-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 10px;
        color: #94a3b8;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        border-radius: 6px;
        padding: 4px 6px;
        width: 100%;
        box-sizing: border-box;
      }

      .ajeito-cascade-subhead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 700;
        color: #e2e8f0;
        border-top: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        padding-top: 6px;
        margin-top: 2px;
        letter-spacing: 0.02em;
      }

      /* =========================================================================
         ACCORDIONS COLAPSÁVEIS (FIGMA UI3 / LINEAR DARK)
         ========================================================================= */

      .ajeito-accordion-group {
        display: flex;
        flex-direction: column;
        width: 100%;
        gap: 1px;
      }

      .ajeito-accordion-item {
        display: flex;
        flex-direction: column;
        width: 100%;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: var(--ajeito-radius-sm, 6px);
        transition: background-color 0.15s ease;
      }

      .ajeito-accordion-item:first-child {
        border-top: none;
      }

      .ajeito-accordion-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 8px;
        cursor: pointer;
        border-radius: var(--ajeito-radius-sm, 6px);
        user-select: none;
        outline: none;
        transition: background-color 0.12s ease, color 0.12s ease;
      }

      .ajeito-accordion-header:hover {
        background: rgba(255, 255, 255, 0.04);
      }

      .ajeito-accordion-header:focus-visible {
        box-shadow: 0 0 0 1.5px var(--ajeito-border-focus, #38bdf8);
        background: rgba(255, 255, 255, 0.06);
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
        width: 14px;
        height: 14px;
        color: #64748b;
        flex-shrink: 0;
        transition: transform 0.2s var(--ajeito-ease, cubic-bezier(0.16, 1, 0.3, 1)), color 0.15s ease;
        transform: rotate(0deg);
      }

      .ajeito-accordion-item--open .ajeito-accordion-chevron {
        transform: rotate(90deg);
        color: #cbd5e1;
      }

      .ajeito-accordion-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #94a3b8;
        flex-shrink: 0;
      }

      .ajeito-accordion-heading {
        font-size: 11px;
        font-weight: 600;
        color: #e2e8f0;
        letter-spacing: 0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-accordion-status {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }

      .ajeito-accordion-body {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 4px 6px 8px 6px;
        width: 100%;
        box-sizing: border-box;
        animation: ajeito-accordion-slide 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      @keyframes ajeito-accordion-slide {
        from {
          opacity: 0;
          transform: translateY(-2px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .ajeito-inheritance-tag {
        font-size: 9px;
        font-weight: 600;
        padding: 1px 5px;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .ajeito-inheritance-tag--inherited {
        background: rgba(148, 163, 184, 0.12);
        color: #94a3b8;
        border: 1px dashed rgba(148, 163, 184, 0.35);
      }
      .ajeito-inheritance-tag--overridden {
        background: rgba(59, 130, 246, 0.2);
        color: #93c5fd;
        border: 1px solid rgba(59, 130, 246, 0.45);
      }

      .ajeito-revert-btn {
        background: transparent;
        border: none;
        color: #fb7185;
        font-size: 9px;
        font-weight: 600;
        cursor: pointer;
        padding: 0 4px;
        text-decoration: underline;
        opacity: 0.85;
      }
      .ajeito-revert-btn:hover {
        opacity: 1;
        color: #f43f5e;
      }

      .ajeito-chip-btn--active {
        background: #2563eb !important;
        color: #ffffff !important;
        border-color: #60a5fa !important;
        box-shadow: 0 1px 3px rgba(37, 99, 235, 0.4);
      }

      .ajeito-behavior-status-badge {
        font-size: 9px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.15);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.35);
        text-transform: none;
      }

      .ajeito-behavior-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        width: 100%;
      }

      .ajeito-behavior-chip {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        color: #cbd5e1;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .ajeito-behavior-chip--clickable { border-color: rgba(59, 130, 246, 0.4); color: #93c5fd; }
      .ajeito-behavior-chip--hoverable { border-color: rgba(236, 72, 153, 0.4); color: #f472b6; }
      .ajeito-behavior-chip--focusable { border-color: rgba(16, 185, 129, 0.4); color: #6ee7b7; }
      .ajeito-behavior-chip--disabled { border-color: rgba(148, 163, 184, 0.4); color: #94a3b8; }
      .ajeito-behavior-chip--animated { border-color: rgba(234, 179, 8, 0.4); color: #fde047; }
      .ajeito-behavior-chip--collapsible { border-color: rgba(245, 158, 11, 0.4); color: #fcd34d; }
      .ajeito-behavior-chip--stateful { border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd; }
      .ajeito-behavior-chip--rsc { border-color: rgba(56, 189, 248, 0.4); color: #38bdf8; background: rgba(56, 189, 248, 0.1); }
      .ajeito-behavior-chip--handler { border-color: rgba(100, 116, 139, 0.4); color: #94a3b8; font-family: var(--ajeito-font-mono, monospace); font-size: 9px; }

      .ajeito-state-selector-label {
        font-size: 10px;
        font-weight: 600;
        color: #94a3b8;
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 2px;
      }

      .ajeito-segmented--states {
        grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
      }

      .ajeito-behavior-warning {
        font-size: 10px;
        line-height: 1.35;
        color: #cbd5e1;
        background: rgba(245, 158, 11, 0.08);
        border-left: 2px solid #f59e0b;
        padding: 4px 6px;
        border-radius: 0 4px 4px 0;
      }

      /* Botão para Adicionar Comportamento de Foco */
      .ajeito-btn-add-focus {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        background: rgba(14, 165, 233, 0.1);
        border: 1px dashed rgba(56, 189, 248, 0.45);
        color: #38bdf8;
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 5px 8px;
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      .ajeito-btn-add-focus:hover {
        background: rgba(14, 165, 233, 0.22);
        border-color: #38bdf8;
        color: #ffffff;
      }

      .ajeito-row {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-width: 0;
      }

      /* Color Swatches Profissionais estilo Figma */
      .ajeito-color-chip {
        display: flex;
        align-items: center;
        gap: 6px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 3px 6px;
        flex: 1;
        cursor: pointer;
        position: relative;
        overflow: hidden;
      }
      .ajeito-swatch-preview {
        width: 18px;
        height: 18px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        flex-shrink: 0;
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
        transition: transform 0.1s ease;
      }
      .ajeito-swatch-preview:hover {
        transform: scale(1.1);
      }
      .ajeito-swatch-hex {
        font-size: 11px;
        color: #e2e8f0;
        font-weight: 500;
        letter-spacing: 0.02em;
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
      }
      .ajeito-swatch-label {
        font-size: 9px;
        color: #94a3b8;
        text-transform: uppercase;
        font-weight: 600;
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
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 4px;
      }

      /* =========================================================================
         PALETA DE CORES OFICIAL DO TAILWIND.CONFIG & COLOR PICKER
         ========================================================================= */

      .ajeito-token-pill {
        font-size: 8px;
        font-family: var(--ajeito-font-mono, monospace);
        font-weight: 700;
        padding: 1px 4px;
        border-radius: 3px;
        background: rgba(56, 189, 248, 0.18);
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.35);
        margin-left: 3px;
        white-space: nowrap;
        text-transform: lowercase;
        vertical-align: middle;
      }

      .ajeito-tailwind-palette-panel {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
        background: rgba(11, 15, 25, 0.96);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 7px;
        box-sizing: border-box;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
      }

      .ajeito-palette-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        width: 100%;
      }

      .ajeito-palette-targets {
        display: flex;
        align-items: center;
        gap: 2px;
        background: var(--ajeito-bg-control, #090d11);
        padding: 2px;
        border-radius: 4px;
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
      }

      .ajeito-palette-target-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        font-size: 9px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 3px;
        cursor: pointer;
        transition: all 0.12s ease;
      }

      .ajeito-palette-target-btn:hover {
        color: #f8fafc;
      }

      .ajeito-palette-target-btn--active {
        background: #2563eb;
        color: #ffffff;
      }

      .ajeito-palette-scope-badge {
        font-size: 9px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(139, 92, 246, 0.15);
        color: #c4b5fd;
        border: 1px solid rgba(139, 92, 246, 0.3);
        white-space: nowrap;
      }

      .ajeito-palette-scope-badge--ds {
        background: rgba(16, 185, 129, 0.15);
        color: #6ee7b7;
        border-color: rgba(16, 185, 129, 0.35);
      }

      .ajeito-palette-scope-badge--inst {
        background: rgba(56, 189, 248, 0.15);
        color: #7dd3fc;
        border-color: rgba(56, 189, 248, 0.35);
      }

      .ajeito-palette-families-bar {
        display: flex;
        align-items: center;
        gap: 3px;
        overflow-x: auto;
        padding-bottom: 3px;
        width: 100%;
        scrollbar-width: thin;
      }

      .ajeito-palette-families-bar::-webkit-scrollbar {
        height: 3px;
      }
      .ajeito-palette-families-bar::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.15);
        border-radius: 2px;
      }

      .ajeito-palette-family-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        color: #94a3b8;
        font-size: 9px;
        font-weight: 600;
        padding: 2px 5px;
        border-radius: 4px;
        cursor: pointer;
        white-space: nowrap;
        text-transform: capitalize;
        transition: all 0.1s ease;
        flex-shrink: 0;
      }

      .ajeito-palette-family-btn:hover {
        color: #f8fafc;
        border-color: rgba(255, 255, 255, 0.2);
      }

      .ajeito-palette-family-btn--active {
        background: rgba(56, 189, 248, 0.16);
        color: #38bdf8;
        border-color: #38bdf8;
      }

      .ajeito-family-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        display: inline-block;
        flex-shrink: 0;
      }

      .ajeito-palette-shades-grid {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 3px;
        width: 100%;
        box-sizing: border-box;
      }

      .ajeito-palette-swatch-btn {
        width: 100%;
        height: 22px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        font-size: 8px;
        font-weight: 700;
        font-family: var(--ajeito-font-mono, monospace);
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2);
        transition: transform 0.1s ease, border-color 0.1s ease, box-shadow 0.1s ease;
      }

      .ajeito-palette-swatch-btn:hover {
        transform: scale(1.08);
        z-index: 2;
        border-color: #ffffff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
      }

      .ajeito-palette-swatch-btn--active {
        outline: 2px solid #38bdf8;
        outline-offset: 1px;
        z-index: 3;
      }

      .ajeito-wcag-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 999px;
        white-space: nowrap;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .ajeito-wcag-badge--pass {
        background: rgba(16, 185, 129, 0.18);
        color: #34d399;
        border: 1px solid rgba(16, 185, 129, 0.35);
      }
      .ajeito-wcag-badge--fail {
        background: rgba(244, 63, 94, 0.18);
        color: #fb7185;
        border: 1px solid rgba(244, 63, 94, 0.4);
      }

      .ajeito-wcag-type-tag {
        font-size: 9px;
        font-weight: 600;
        padding: 2px 5px;
        border-radius: 4px;
        background: rgba(255, 255, 255, 0.07);
        color: #94a3b8;
        border: 1px solid rgba(255, 255, 255, 0.1);
        display: inline-flex;
        align-items: center;
        gap: 3px;
        white-space: nowrap;
      }

      .ajeito-btn-autofix {
        background: rgba(139, 92, 246, 0.18);
        border: 1px solid rgba(139, 92, 246, 0.4);
        color: #c4b5fd;
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        white-space: nowrap;
        transition: all 0.12s ease;
        font-family: var(--ajeito-font-mono, monospace);
        font-variant-numeric: tabular-nums;
        line-height: 1.2;
      }
      .ajeito-btn-autofix:hover {
        background: rgba(139, 92, 246, 0.32);
        border-color: rgba(167, 139, 250, 0.7);
        color: #ffffff;
        transform: scale(1.02);
      }

      .ajeito-chip-btn--autofix {
        background: rgba(139, 92, 246, 0.15);
        border-color: rgba(139, 92, 246, 0.35);
        color: #c4b5fd;
      }
      .ajeito-chip-btn--autofix:hover {
        background: rgba(139, 92, 246, 0.28);
        border-color: rgba(167, 139, 250, 0.6);
        color: #ffffff;
      }

      .ajeito-preset-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
        flex: 1;
        min-width: 0;
      }

      .ajeito-chip-btn {
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        color: #cbd5e1;
        font-size: 10px;
        font-weight: 600;
        padding: 3px 6px;
        border-radius: var(--ajeito-radius-sm, 6px);
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: all 0.1s ease;
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .ajeito-chip-btn:hover {
        background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
        color: #ffffff;
        border-color: rgba(255, 255, 255, 0.25);
      }

      /* Scrubber Inputs estilo Figma */
      .ajeito-scrubber-field {
        display: inline-flex;
        align-items: center;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 0 4px;
        height: 24px;
        box-sizing: border-box;
        transition: border-color 0.12s ease, box-shadow 0.12s ease;
      }
      .ajeito-scrubber-field:focus-within,
      .ajeito-scrubber-field.is-dragging,
      .ajeito-scrubber-field--dragging {
        border-color: var(--ajeito-border-focus, #38bdf8);
        box-shadow: 0 0 0 1px var(--ajeito-accent-glow, rgba(56, 189, 248, 0.2));
      }
      .ajeito-scrubber-label {
        font-size: 10px;
        font-weight: 700;
        color: #94a3b8;
        cursor: ew-resize;
        padding: 2px 4px;
        user-select: none;
        border-radius: 3px;
        transition: color 0.1s ease, background 0.1s ease;
      }
      .ajeito-scrubber-label:hover,
      .ajeito-scrubber-label.is-dragging,
      .ajeito-scrubber-label--dragging {
        color: #38bdf8;
        background: rgba(56, 189, 248, 0.15);
      }
      .ajeito-scrubber-label--accelerated {
        color: #a855f7 !important;
        background: rgba(168, 85, 247, 0.2) !important;
      }
      .ajeito-scrubber-label--precision {
        color: #10b981 !important;
        background: rgba(16, 185, 129, 0.2) !important;
      }
      .ajeito-scrubber-unit {
        font-size: 10px;
        color: #64748b;
        font-family: var(--ajeito-font-mono, monospace);
        padding-right: 2px;
      }

      .ajeito-num-input {
        width: 44px;
        min-width: 44px;
        flex-shrink: 0;
        background: transparent;
        border: none;
        color: #f8fafc;
        font-size: 11px;
        padding: 2px 4px;
        text-align: right;
        user-select: text;
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
      }
      .ajeito-num-input:focus {
        outline: none;
      }

      /* Dev Mode Code Block */
      .ajeito-devmode-container {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
      }
      .ajeito-devmode-tabs {
        display: flex;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 2px;
        gap: 2px;
        margin-bottom: 2px;
      }
      .ajeito-devmode-tab-btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 10px;
        font-weight: 500;
        padding: 4px 6px;
        border-radius: 4px;
        border: none;
        background: transparent;
        color: #94a3b8;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .ajeito-devmode-tab-btn:hover {
        color: #f8fafc;
        background: rgba(255, 255, 255, 0.06);
      }
      .ajeito-devmode-tab-btn--active {
        background: var(--ajeito-accent-primary, #6366f1);
        color: #ffffff;
      }
      .ajeito-live-badge {
        font-size: 8px;
        font-weight: 700;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        color: #38bdf8;
        background: rgba(56, 189, 248, 0.12);
        border: 1px solid rgba(56, 189, 248, 0.28);
        border-radius: 4px;
        padding: 1px 4px;
      }
      .ajeito-diff-badge {
        font-size: 8px;
        font-weight: 600;
        letter-spacing: 0.3px;
        text-transform: uppercase;
        color: #64748b;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 3px;
        padding: 1px 4px;
      }
      .ajeito-diff-badge--modified {
        color: #4ade80;
        background: rgba(34, 197, 94, 0.12);
        border: 1px solid rgba(34, 197, 94, 0.25);
      }
      .ajeito-diff-container {
        display: flex;
        flex-direction: column;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 6px 8px;
        font-family: var(--ajeito-font-mono, monospace);
        font-size: 10px;
        line-height: 1.45;
        max-height: 200px;
        overflow-y: auto;
        overflow-x: auto;
        white-space: pre;
      }
      .ajeito-diff-line {
        display: block;
        padding: 1px 4px;
        border-radius: 2px;
      }
      .ajeito-diff-line--add {
        color: #4ade80;
        background: rgba(34, 197, 94, 0.12);
      }
      .ajeito-diff-line--del {
        color: #f87171;
        background: rgba(239, 68, 68, 0.12);
      }
      .ajeito-diff-line--ctx {
        color: #94a3b8;
      }
      .ajeito-diff-line--hint {
        color: #64748b;
        font-style: italic;
        white-space: pre-wrap;
      }
      .ajeito-code-snippet {
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-sm, 6px);
        padding: 6px 8px;
        font-family: var(--ajeito-font-mono, monospace);
        font-size: 10px;
        color: #38bdf8;
        word-break: break-all;
        user-select: text;
      }

      /* TopBar Principal */
      .ajeito-topbar {
        position: fixed;
        top: 12px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--ajeito-bg-surface, rgba(13, 17, 23, 0.94));
        backdrop-filter: blur(16px);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-pill, 9999px);
        padding: 5px 10px;
        display: flex;
        align-items: center;
        gap: 6px;
        box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
        pointer-events: auto;
        z-index: 20;
        color: #f8fafc;
        font-size: 12px;
        /* Telas estreitas: antes a barra (~1064px) transbordava dos dois lados e "Ajeitar Código"
           ficava inalcançável. Agora cabe na viewport e rola horizontalmente. */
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

      .ajeito-divider {
        width: 1px;
        height: 18px;
        background: var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        margin: 0 2px;
        flex-shrink: 0;
      }

      .ajeito-led-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        display: inline-block;
        background: #10b981;
        box-shadow: 0 0 6px #10b981;
        margin-right: 2px;
      }
      .ajeito-led-dot--inactive {
        background: #64748b;
        box-shadow: none;
      }

      /* Pílula e status do Canal SSE Bidirecional */
      .ajeito-sse-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 9999px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.03em;
        text-transform: uppercase;
        color: #64748b;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        transition: all 0.2s ease;
      }
      .ajeito-sse-pill--connected {
        color: #34d399;
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(16, 185, 129, 0.3);
      }
      .ajeito-sse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #64748b;
        transition: all 0.2s ease;
      }
      .ajeito-sse-pill--connected .ajeito-sse-dot {
        background: #10b981;
        box-shadow: 0 0 6px #10b981;
      }
      .ajeito-agent-status-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 9px;
        border-radius: 9999px;
        font-size: 11px;
        font-weight: 600;
        color: #c084fc;
        background: rgba(192, 132, 252, 0.12);
        border: 1px solid rgba(192, 132, 252, 0.28);
        max-width: 200px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: ajeito-pulse 2s infinite ease-in-out;
      }

      .ajeito-btn {
        background: var(--ajeito-bg-control, #090d11);
        color: #e2e8f0;
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
        border-radius: var(--ajeito-radius-pill, 9999px);
        padding: 4px 9px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.12s ease;
        white-space: nowrap;
      }
      .ajeito-btn:hover {
        background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
        border-color: rgba(255, 255, 255, 0.25);
      }
      .ajeito-btn:disabled,
      .ajeito-btn[disabled] {
        opacity: 0.38;
        cursor: not-allowed;
        pointer-events: none;
        filter: grayscale(0.6);
      }

      .ajeito-btn--primary {
        background: var(--ajeito-accent-gradient, linear-gradient(135deg, #2563eb, #4f46e5));
        color: #ffffff;
        border: none;
        box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45);
      }
      .ajeito-btn--primary:hover {
        filter: brightness(1.12);
      }
      .ajeito-btn--pulse {
        animation: ajeito-pulse 2s infinite ease-in-out;
      }
      @keyframes ajeito-pulse {
        0%, 100% { box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45); }
        50% { box-shadow: 0 0 16px rgba(56, 189, 248, 0.65); }
      }

      .ajeito-badge-counter {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
        padding: 1px 6px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
        margin-left: 2px;
      }

      .ajeito-notes-input {
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
        color: #f8fafc;
        border-radius: var(--ajeito-radius-pill, 9999px);
        padding: 4px 10px;
        font-size: 11px;
        width: 160px;
        user-select: text;
        transition: border-color 0.12s ease;
      }
      .ajeito-notes-input:focus {
        outline: none;
        border-color: var(--ajeito-border-focus, #38bdf8);
      }

      /* Toasts */
      .ajeito-toast-container {
        position: fixed;
        bottom: 20px;
        right: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
        z-index: 30;
      }
      .ajeito-toast {
        background: var(--ajeito-bg-surface, #0f172a);
        color: #f8fafc;
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        padding: 8px 14px;
        border-radius: var(--ajeito-radius-md, 8px);
        font-size: 12px;
        font-weight: 500;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
        opacity: 0;
        transform: translateY(8px);
        transition: all 0.2s ease;
      }
      .ajeito-toast--visible {
        opacity: 1;
        transform: translateY(0);
      }
      .ajeito-toast--success { border-left: 4px solid #10b981; }
      .ajeito-toast--warning { border-left: 4px solid #f59e0b; }
      .ajeito-toast--info    { border-left: 4px solid #38bdf8; }

      /* Gizmo Handles Internos (Border Radius & Padding) */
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
        background: #ffffff;
        border: 2px solid #0ea5e9;
        pointer-events: auto;
        cursor: pointer;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
        transition: transform 0.12s ease, background 0.12s ease;
      }
      .ajeito-radius-dot:hover {
        transform: scale(1.35);
        background: #e0f2fe;
      }
      .ajeito-radius-dot--decoupled {
        box-shadow: 0 0 0 1.5px #38bdf8, 0 1px 4px rgba(0, 0, 0, 0.4);
      }
      .ajeito-padding-bar {
        position: absolute;
        background: rgba(168, 85, 247, 0.85);
        border-radius: 999px;
        pointer-events: auto;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
        transition: transform 0.1s ease, background 0.1s ease;
      }
      .ajeito-padding-bar:hover {
        background: #c084fc;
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
        border-color: rgba(168, 85, 247, 0.22);
        pointer-events: none;
        display: none;
      }
      .ajeito-gizmo-pill {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.45);
        font-size: 10px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 999px;
        white-space: nowrap;
        display: none;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
      }
      .ajeito-gizmo-pill--guarded {
        border-color: rgba(234, 179, 8, 0.75);
        color: #fef08a;
      }

      /* Smart Drag & Drop Line e Réguas Vermelhas estilo Figma */
      .ajeito-drop-line {
        position: fixed;
        background: #38bdf8;
        box-shadow: 0 0 10px #38bdf8;
        border-radius: 999px;
        pointer-events: none;
        display: none;
        z-index: 25;
        transition: top 60ms ease, left 60ms ease, width 60ms ease, height 60ms ease;
      }
      .ajeito-drop-line--map {
        background: #a855f7;
        box-shadow: 0 0 12px #a855f7, 0 0 4px #c084fc;
      }
      .ajeito-drop-badge {
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%) translateY(-4px);
        background: #090d16;
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.4);
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 700;
        white-space: nowrap;
        pointer-events: none;
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
        font-family: var(--ajeito-font-mono, monospace);
        font-variant-numeric: tabular-nums;
      }
      .ajeito-drop-badge--map {
        color: #d8b4fe;
        border-color: rgba(168, 85, 247, 0.5);
        background: #190b28;
      }
      .ajeito-distance-guide {
        position: fixed;
        pointer-events: none;
        display: none;
        z-index: 25;
      }
      .ajeito-distance-guide--h {
        border-top: 1.5px dashed #f43f5e;
        height: 0;
      }
      .ajeito-distance-guide--v {
        border-left: 1.5px dashed #f43f5e;
        width: 0;
      }
      .ajeito-distance-guide--top,
      .ajeito-distance-guide--bottom {
        border-left: 1.5px dashed #f43f5e;
        width: 0;
      }
      .ajeito-distance-guide--left,
      .ajeito-distance-guide--right {
        border-top: 1.5px dashed #f43f5e;
        height: 0;
      }
      .ajeito-distance-sibling-box {
        position: fixed;
        pointer-events: none;
        border: 1px dashed #f43f5e;
        background: rgba(244, 63, 94, 0.06);
        border-radius: 2px;
        display: none;
        z-index: 24;
      }
      .ajeito-distance-label {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #f43f5e;
        color: #ffffff;
        font-size: 9px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 4px;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        font-family: var(--ajeito-font-mono, monospace);
      }

      /* Multi-seleção Boxes & Badges */
      .ajeito-select-box--secondary {
        position: fixed;
        pointer-events: none;
        border: 1.5px solid #38bdf8 !important;
        background: rgba(56, 189, 248, 0.05) !important;
        border-radius: 3px;
        display: none;
        z-index: 15;
      }
      .ajeito-select-box--secondary .ajeito-select-badge {
        top: -22px;
        font-size: 10px;
        padding: 1px 6px;
        background: rgba(15, 23, 42, 0.95);
        border-color: rgba(56, 189, 248, 0.4);
        color: #38bdf8;
      }

      .ajeito-multi-badge {
        position: fixed;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
        color: #a5b4fc;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: var(--ajeito-radius-pill, 9999px);
        border: 1px solid rgba(129, 140, 248, 0.5);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
        white-space: nowrap;
        pointer-events: auto;
        z-index: 25;
      }

      .ajeito-hud-multi-banner {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        background: rgba(99, 102, 241, 0.15);
        border-bottom: 1px solid rgba(99, 102, 241, 0.25);
        color: #a5b4fc;
        font-size: 11px;
        font-weight: 500;
      }

      /* Gaveta de Árvore de Camadas (Layers Drawer) */
      .ajeito-layers-drawer {
        position: fixed;
        top: 56px;
        left: 16px;
        width: 300px;
        max-height: calc(100vh - 80px);
        background: var(--ajeito-bg-surface, rgba(13, 17, 23, 0.95));
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-md, 8px);
        box-shadow: var(--ajeito-shadow-elevation, 0 20px 45px -10px rgba(0, 0, 0, 0.65));
        display: flex;
        flex-direction: column;
        z-index: 22;
        pointer-events: auto;
        opacity: 0;
        transform: translateX(-20px) scale(0.98);
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        overflow: hidden;
      }

      .ajeito-layers-drawer--open {
        opacity: 1;
        transform: translateX(0) scale(1);
        pointer-events: auto;
      }

      .ajeito-layers-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        background: rgba(255, 255, 255, 0.02);
        gap: 8px;
      }

      .ajeito-layers-title {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 700;
        color: #f8fafc;
        letter-spacing: -0.01em;
      }

      .ajeito-layers-count {
        font-size: 10px;
        color: #94a3b8;
        background: rgba(255, 255, 255, 0.06);
        padding: 1px 6px;
        border-radius: var(--ajeito-radius-pill, 9999px);
        font-family: var(--ajeito-font-mono, monospace);
      }

      .ajeito-layers-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .ajeito-layers-icon-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        padding: 4px;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.12s ease, background 0.12s ease;
      }

      .ajeito-layers-icon-btn:hover {
        color: #f8fafc;
        background: rgba(255, 255, 255, 0.08);
      }

      .ajeito-layers-search-bar {
        padding: 6px 10px;
        border-bottom: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
      }

      .ajeito-layers-search-input {
        width: 100%;
        background: var(--ajeito-bg-control, #090d11);
        border: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.1));
        border-radius: 5px;
        color: #f8fafc;
        font-size: 11px;
        padding: 4px 8px;
        user-select: text;
        outline: none;
        transition: border-color 0.12s ease;
      }

      .ajeito-layers-search-input:focus {
        border-color: var(--ajeito-border-focus, #38bdf8);
      }

      .ajeito-layers-tree {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 4px 0;
        max-height: 480px;
      }

      .ajeito-layers-tree::-webkit-scrollbar {
        width: 5px;
      }
      .ajeito-layers-tree::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.15);
        border-radius: 4px;
      }

      .ajeito-layer-item {
        display: flex;
        align-items: center;
        padding: 3px 8px;
        font-size: 11px;
        color: #cbd5e1;
        cursor: pointer;
        gap: 5px;
        border-left: 2px solid transparent;
        transition: background 0.08s ease, color 0.08s ease;
        white-space: nowrap;
        user-select: none;
      }

      .ajeito-layer-item:hover {
        background: rgba(255, 255, 255, 0.05);
        color: #f8fafc;
      }

      .ajeito-layer-item--hovered {
        background: rgba(56, 189, 248, 0.08) !important;
        color: #38bdf8 !important;
      }

      .ajeito-layer-item--selected {
        background: rgba(37, 99, 235, 0.2) !important;
        color: #60a5fa !important;
        border-left-color: #38bdf8 !important;
        font-weight: 600;
      }

      .ajeito-layer-item--primary {
        background: rgba(37, 99, 235, 0.3) !important;
      }

      .ajeito-layer-caret {
        width: 14px;
        height: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #64748b;
        cursor: pointer;
        border-radius: 2px;
        flex-shrink: 0;
      }
      .ajeito-layer-caret:hover {
        color: #f8fafc;
        background: rgba(255, 255, 255, 0.1);
      }
      .ajeito-layer-caret--empty {
        visibility: hidden;
      }

      .ajeito-layer-icon {
        color: #94a3b8;
        display: flex;
        align-items: center;
        flex-shrink: 0;
      }

      .ajeito-layer-label {
        display: flex;
        align-items: center;
        gap: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
      }

      .ajeito-layer-name {
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-layer-classes {
        font-size: 10px;
        color: #64748b;
        font-family: var(--ajeito-font-mono, monospace);
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ajeito-layer-tools {
        display: flex;
        align-items: center;
        gap: 2px;
        opacity: 0;
        transition: opacity 0.12s ease;
        margin-left: auto;
      }

      .ajeito-layer-item:hover .ajeito-layer-tools,
      .ajeito-layer-item--selected .ajeito-layer-tools {
        opacity: 1;
      }

      .ajeito-layer-btn {
        background: transparent;
        border: none;
        color: #64748b;
        padding: 2px;
        border-radius: 3px;
        cursor: pointer;
        display: flex;
        align-items: center;
      }
      .ajeito-layer-btn:hover {
        color: #f8fafc;
        background: rgba(255, 255, 255, 0.1);
      }
      .ajeito-layer-btn--active {
        color: #f43f5e !important;
      }

      .ajeito-layers-footer {
        padding: 6px 12px;
        font-size: 10px;
        color: #64748b;
        border-top: 1px solid var(--ajeito-border-subtle, rgba(255, 255, 255, 0.08));
        background: rgba(0, 0, 0, 0.2);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .ajeito-btn--active {
        background: rgba(56, 189, 248, 0.16) !important;
        color: #38bdf8 !important;
        border-color: rgba(56, 189, 248, 0.4) !important;
      }

      /* Barra de Ferramentas Flutuante de Edição Inline de Texto (Rich-text & Preservação) */
      .ajeito-inline-toolbar {
        position: fixed;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 6px;
        background: var(--ajeito-bg-surface, #0d1117);
        border: 1px solid var(--ajeito-border-default, rgba(255, 255, 255, 0.14));
        border-radius: var(--ajeito-radius-pill, 9999px);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.08);
        font-family: var(--ajeito-font-sans, sans-serif);
        pointer-events: auto;
        user-select: none;
        animation: ajeito-toolbar-fade-in 0.15s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes ajeito-toolbar-fade-in {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .ajeito-inline-badge {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: var(--ajeito-radius-pill, 9999px);
        display: inline-flex;
        align-items: center;
        gap: 3px;
        letter-spacing: 0.02em;
      }
      .ajeito-inline-badge--preserved {
        background: rgba(16, 185, 129, 0.15);
        color: #34d399;
        border: 1px solid rgba(16, 185, 129, 0.3);
      }
      .ajeito-inline-badge--interp {
        background: rgba(168, 85, 247, 0.15);
        color: #c084fc;
        border: 1px solid rgba(168, 85, 247, 0.3);
      }
      .ajeito-inline-group {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .ajeito-inline-btn {
        background: transparent;
        border: 1px solid transparent;
        color: #cbd5e1;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 11px;
        font-weight: 600;
        transition: all 0.1s ease;
        padding: 0;
      }
      .ajeito-inline-btn:hover {
        background: var(--ajeito-bg-hover, rgba(255, 255, 255, 0.08));
        color: #ffffff;
      }
      .ajeito-inline-btn--active {
        background: var(--ajeito-accent-primary, #2563eb) !important;
        color: #ffffff !important;
        border-color: var(--ajeito-accent-glow, #38bdf8) !important;
      }
      .ajeito-inline-divider {
        width: 1px;
        height: 14px;
        background: var(--ajeito-border-subtle, rgba(255, 255, 255, 0.12));
        margin: 0 2px;
      }
      .ajeito-inline-action {
        background: transparent;
        border: none;
        color: #94a3b8;
        width: 22px;
        height: 22px;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 11px;
        font-weight: 700;
        transition: all 0.1s ease;
      }
      .ajeito-inline-action--confirm:hover {
        background: rgba(16, 185, 129, 0.2);
        color: #34d399;
      }
      .ajeito-inline-action--cancel:hover {
        background: rgba(239, 68, 68, 0.2);
        color: #f87171;
      }
    `;
  }
}
