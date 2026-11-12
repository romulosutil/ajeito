/**
 * Ajeito — Shadow DOM Host (`#ajeito-root`)
 * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
 * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
 */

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

  private static getIsolatedStylesheet(): string {
    return `
      :host, * {
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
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
        border-radius: 3px;
        transition: all 0.04s cubic-bezier(0.16, 1, 0.3, 1);
        display: none;
      }

      .ajeito-hover-badge {
        position: absolute;
        top: -22px;
        left: -1.5px;
        background: #0f172a;
        color: #38bdf8;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        border: 1px solid rgba(56, 189, 248, 0.35);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
      }

      /* Caixa de Seleção Ativa (estilo Figma) */
      .ajeito-select-box {
        position: fixed;
        pointer-events: none;
        border: 2px solid #2563eb;
        background: rgba(37, 99, 235, 0.03);
        display: none;
      }

      .ajeito-select-badge {
        position: absolute;
        top: -26px;
        left: -2px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #1e293b;
        color: #f8fafc;
        font-size: 11px;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 5px;
        white-space: nowrap;
        border: 1px solid rgba(59, 130, 246, 0.5);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        pointer-events: auto;
      }

      .ajeito-role-pill {
        font-size: 9px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 1px 5px;
        border-radius: 3px;
        font-weight: 700;
      }
      .ajeito-role-pill--atom { background: #3b82f6; color: #fff; }
      .ajeito-role-pill--molecule { background: #8b5cf6; color: #fff; }
      .ajeito-role-pill--organism { background: #ec4899; color: #fff; }
      .ajeito-role-pill--page { background: #10b981; color: #fff; }

      .ajeito-behavior-pill {
        font-size: 9px;
        letter-spacing: 0.02em;
        padding: 1px 6px;
        border-radius: 3px;
        font-weight: 700;
        background: #f59e0b;
        color: #0f172a;
        box-shadow: 0 1px 3px rgba(245, 158, 11, 0.4);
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
      }

      /* HUD Flutuante (Inspector Visual) */
      .ajeito-hud {
        position: fixed;
        width: 320px;
        max-width: 320px;
        box-sizing: border-box;
        background: rgba(15, 23, 42, 0.96);
        backdrop-filter: blur(14px);
        color: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 12px;
        box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.55);
        padding: 12px;
        pointer-events: auto;
        display: none;
        flex-direction: column !important;
        gap: 10px;
        font-size: 12px;
        z-index: 10;
        max-height: calc(100vh - 40px);
        overflow-y: auto;
        overflow-x: hidden;
      }

      .ajeito-hud-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(148, 163, 184, 0.15);
        padding-bottom: 8px;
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
        background: #090d16;
        padding: 3px;
        border-radius: 7px;
        border: 1px solid rgba(148, 163, 184, 0.14);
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
      }
      .ajeito-seg-btn:hover {
        color: #f1f5f9;
        background: rgba(255, 255, 255, 0.05);
      }
      .ajeito-seg-btn--active {
        background: #2563eb;
        color: #ffffff;
        box-shadow: 0 1px 4px rgba(37, 99, 235, 0.4);
      }

      /* Seção de Comportamentos & Estados (Cascata CSS) */
      .ajeito-section--behaviors {
        background: rgba(30, 41, 59, 0.55);
        border: 1px solid rgba(59, 130, 246, 0.3);
        border-radius: 9px;
        padding: 9px;
        gap: 8px;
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
        background: rgba(15, 23, 42, 0.65);
        border: 1px solid rgba(148, 163, 184, 0.15);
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
        border-top: 1px solid rgba(148, 163, 184, 0.15);
        padding-top: 7px;
        margin-top: 3px;
        letter-spacing: 0.02em;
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
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid rgba(148, 163, 184, 0.2);
        color: #cbd5e1;
        white-space: nowrap;
      }
      .ajeito-behavior-chip--clickable { border-color: rgba(59, 130, 246, 0.4); color: #93c5fd; }
      .ajeito-behavior-chip--hoverable { border-color: rgba(236, 72, 153, 0.4); color: #f472b6; }
      .ajeito-behavior-chip--focusable { border-color: rgba(16, 185, 129, 0.4); color: #6ee7b7; }
      .ajeito-behavior-chip--collapsible { border-color: rgba(245, 158, 11, 0.4); color: #fcd34d; }
      .ajeito-behavior-chip--stateful { border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd; }
      .ajeito-behavior-chip--handler { border-color: rgba(100, 116, 139, 0.4); color: #94a3b8; font-family: monospace; font-size: 9px; }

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

      .ajeito-row {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-width: 0;
      }

      .ajeito-color-chip {
        display: flex;
        align-items: center;
        gap: 5px;
        background: #090d16;
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 6px;
        padding: 3px 6px;
        flex: 1;
        cursor: pointer;
      }

      .ajeito-color-input {
        width: 20px;
        height: 20px;
        border: none;
        padding: 0;
        background: transparent;
        cursor: pointer;
      }
      .ajeito-color-input::-webkit-color-swatch-wrapper {
        padding: 0;
      }
      .ajeito-color-input::-webkit-color-swatch {
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 4px;
      }

      .ajeito-wcag-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 999px;
        white-space: nowrap;
        flex-shrink: 0;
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

      .ajeito-preset-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        flex: 1;
        min-width: 0;
      }

      .ajeito-chip-btn {
        background: #1e293b;
        border: 1px solid rgba(148, 163, 184, 0.2);
        color: #cbd5e1;
        font-size: 10px;
        font-weight: 600;
        padding: 3px 6px;
        border-radius: 5px;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .ajeito-chip-btn:hover {
        background: #334155;
        color: #ffffff;
      }

      .ajeito-num-input {
        width: 58px;
        min-width: 58px;
        flex-shrink: 0;
        background: #090d16;
        border: 1px solid rgba(148, 163, 184, 0.28);
        color: #f8fafc;
        font-size: 11px;
        padding: 4px 6px;
        border-radius: 5px;
        text-align: right;
        user-select: text;
      }
      .ajeito-num-input:focus {
        outline: none;
        border-color: #38bdf8;
      }

      /* TopBar Principal */
      .ajeito-topbar {
        position: fixed;
        top: 12px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.95);
        backdrop-filter: blur(14px);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 999px;
        padding: 6px 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
        pointer-events: auto;
        z-index: 20;
        color: #f8fafc;
        font-size: 12px;
      }

      .ajeito-btn {
        background: #1e293b;
        color: #e2e8f0;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.12s ease;
      }
      .ajeito-btn:hover {
        background: #334155;
      }

      .ajeito-btn--primary {
        background: linear-gradient(135deg, #2563eb, #4f46e5);
        color: #ffffff;
        border: none;
        box-shadow: 0 2px 10px rgba(37, 99, 235, 0.45);
      }
      .ajeito-btn--primary:hover {
        filter: brightness(1.1);
      }

      .ajeito-notes-input {
        background: #090d16;
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #f8fafc;
        border-radius: 999px;
        padding: 5px 10px;
        font-size: 11px;
        width: 170px;
        user-select: text;
      }
      .ajeito-notes-input:focus {
        outline: none;
        border-color: #38bdf8;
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
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.25);
        padding: 8px 14px;
        border-radius: 8px;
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

      /* Pós-MVP: Gizmo Handles Internos (Border Radius & Padding) */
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
      }

      /* Pós-MVP: Smart Drag & Drop Line e Réguas Vermelhas estilo Figma */
      .ajeito-drop-line {
        position: fixed;
        background: #38bdf8;
        box-shadow: 0 0 10px #38bdf8;
        border-radius: 999px;
        pointer-events: none;
        display: none;
        z-index: 25;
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
      }
    `;
  }
}