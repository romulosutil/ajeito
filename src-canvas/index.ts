/**
 * Ajeito — Bootstrapper Principal do Canvas Interativo (`src-canvas/index.ts`)
 * Orquestra a inicialização de todos os módulos no Main World da aplicação em `localhost`:
 * - `ShadowHost` (isolamento visual em `#ajeito-root` com tokens "Ajeito UI Pro")
 * - `SessionStore` (histórico Before/After, TargetScope, DesignFidelity e cálculo WCAG 2.1)
 * - `EventShield` (bloqueio de cliques nativos durante a prototipação + Shift+Enter + Ctrl+Z + Setas)
 * - `SelectionEngine` (hover/click sem DevTools, Alt+Scroll drill-down e navegação em containers)
 * - `SelectionOverlay` (caixa de seleção estilo Figma + pílula atômica + cor dinâmica + 8 alças)
 * - `FloatingHUD` (inspector contextual Figma UI3 com abas Design/Dev Mode, breadcrumbs e scrubbers)
 * - `TopBarBridge` (barra superior flutuante e envio via `POST http://localhost:4747/apply`)
 * - Supressão do Astro Dev Toolbar (`<astro-dev-toolbar>`)
 */

import { EventShield } from './core/event-shield';
import { SelectionEngine } from './core/selection-engine';
import { SessionStore } from './core/session-store';
import { FloatingHUD } from './ui/floating-hud';
import { SelectionOverlay } from './ui/selection-overlay';
import { ShadowHost } from './ui/shadow-host';
import { TopBarBridge } from './ui/topbar-bridge';
import { GizmoHandles } from './ui/gizmo-handles';
import { DragEngine } from './ui/drag-engine';

declare global {
  interface Window {
    __AJEITO_INSTANCE__?: AjeitoCanvasApp;
  }
}

export class AjeitoCanvasApp {
  private shadowHost: ShadowHost;
  private store: SessionStore;
  private shield: EventShield;
  private selectionEngine: SelectionEngine;
  private overlay: SelectionOverlay;
  private gizmos: GizmoHandles;
  private dragEngine: DragEngine;
  private hud: FloatingHUD;
  private topbar: TopBarBridge;

  constructor() {
    // 0. Supressão transparente do Astro Dev Toolbar para não interferir na interface do Ajeito
    AjeitoCanvasApp.suppressAstroDevToolbar();

    this.shadowHost = new ShadowHost();
    this.store = new SessionStore();

    this.shield = new EventShield({
      onUndoShortcut: () => this.handleUndo(),
      onEscapePressed: () => this.clearSelection(),
      onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
      onSelectParentShortcut: () => {
        const parent = this.selectionEngine.selectParentElement();
        if (parent) {
          this.shadowHost.showToast(`Subiu para container <${parent.tagName.toLowerCase()}>`, 'info', 1800);
        }
      },
    });

    this.overlay = new SelectionOverlay(
      this.shadowHost.getOverlayLayer(),
      this.store,
      (resizedEl) => {
        this.gizmos.syncPositions();
        this.hud.showForElement(resizedEl);
      },
      (ancestorEl) => {
        this.selectionEngine.selectElementProgrammatically(ancestorEl);
      }
    );

    this.gizmos = new GizmoHandles(
      this.shadowHost.getOverlayLayer(),
      this.store,
      () => {
        this.overlay.scheduleSync();
        this.hud.refresh();
      }
    );

    this.dragEngine = new DragEngine(
      this.shadowHost.getOverlayLayer(),
      this.store,
      () => {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
        this.hud.refresh();
      }
    );

    this.hud = new FloatingHUD(
      this.shadowHost.getUILayer(),
      this.store,
      this.shield,
      () => {
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
      },
      (ancestorEl) => {
        this.selectionEngine.selectElementProgrammatically(ancestorEl);
      }
    );

    this.selectionEngine = new SelectionEngine({
      onHoverChange: (el) => {
        this.overlay.setHoveredElement(el);
      },
      onSelectChange: (el, listCtx) => {
        this.overlay.setSelectedElement(el);
        this.gizmos.setSelectedElement(el);
        this.dragEngine.setSelectedElement(el);
        this.hud.showForElement(el, listCtx);
      },
      onDoubleClickInlineEdit: (el) => {
        this.hud.enableInlineTextEdit(el);
        this.shadowHost.showToast('✍️ Editando texto (Enter para confirmar, Esc para cancelar)', 'info');
      },
    });

    this.topbar = new TopBarBridge(
      this.shadowHost.getUILayer(),
      this.store,
      {
        onToggleEditMode: (enabled) => this.setEditMode(enabled),
        onSelectParent: () => {
          const parent = this.selectionEngine.selectParentElement();
          if (!parent) {
            this.shadowHost.showToast('Já está no elemento raiz da página.', 'info');
          }
        },
        onUndo: () => this.handleUndo(),
        onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
      }
    );

    this.setEditMode(true);
    this.shadowHost.showToast(
      '✨ Bora ajeitar! Clique em qualquer elemento (Shift+Enter ou clique repetido sobe para o Card pai).',
      'info'
    );
  }

  /**
   * Suprime o Astro Dev Toolbar injetando regra CSS global no Light DOM
   * para que ele nunca sobreponha nem capture ponteiros durante a sessão de design.
   */
  public static suppressAstroDevToolbar(): void {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ajeito-suppress-astro')) return;

    const style = document.createElement('style');
    style.id = 'ajeito-suppress-astro';
    style.textContent = `
      astro-dev-toolbar,
      [data-astro-dev-toolbar] {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
        opacity: 0 !important;
        position: absolute !important;
        top: -99999px !important;
        left: -99999px !important;
        width: 0 !important;
        height: 0 !important;
        z-index: -99999 !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  public setEditMode(enabled: boolean): void {
    if (enabled) {
      this.shield.enable();
      this.selectionEngine.enable();
      this.dragEngine.enable();
    } else {
      this.shield.disable();
      this.selectionEngine.disable();
      this.dragEngine.disable();
      this.clearSelection();
    }
  }

  public clearSelection(): void {
    this.selectionEngine.selectElementProgrammatically(null);
  }

  private handleUndo(): void {
    const restoredEl = this.store.undoLastAction();
    if (restoredEl) {
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
      this.shadowHost.showToast('↩️ Última alteração desfeita.', 'info');
    } else {
      this.shadowHost.showToast('Nada para desfazer.', 'info');
    }
  }

  private handleKeyboardNudge(dx: number, dy: number, isShiftHeld: boolean): void {
    const el = this.selectionEngine.getSelectedElement();
    if (!el) return;

    const computed = window.getComputedStyle(el);
    const parentDisplay = el.parentElement ? window.getComputedStyle(el.parentElement).display : '';

    if (parentDisplay.includes('flex')) {
      const currentPadding = parseFloat(computed.paddingLeft) || 0;
      const nextPadding = Math.max(0, currentPadding + dx);
      this.store.recordStyleChange(el, 'paddingLeft', `${nextPadding}px`, {
        actionType: 'nudged',
        exactValueRequested: isShiftHeld,
      });
    } else {
      const currentLeft = parseFloat(computed.left) || 0;
      const currentTop = parseFloat(computed.top) || 0;
      if (computed.position === 'static') {
        this.store.recordStyleChange(el, 'position', 'relative');
      }
      this.store.recordStyleChange(el, 'left', `${currentLeft + dx}px`, {
        actionType: 'nudged',
        exactValueRequested: isShiftHeld,
      });
      this.store.recordStyleChange(el, 'top', `${currentTop + dy}px`, {
        actionType: 'nudged',
        exactValueRequested: isShiftHeld,
      });
    }

    this.overlay.scheduleSync();
    this.gizmos.syncPositions();
    this.hud.refresh();
  }
}

// Inicialização automática caso carregado diretamente como módulo no navegador
if (typeof window !== 'undefined' && !window.__AJEITO_INSTANCE__) {
  const initApp = () => {
    if (!window.__AJEITO_INSTANCE__) {
      window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}
