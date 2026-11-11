/**
 * Ajeito — Bootstrapper Principal do Canvas Interativo (`src-canvas/index.ts`)
 * Orquestra a inicialização de todos os módulos no Main World da aplicação em `localhost`:
 * - `ShadowHost` (isolamento visual em `#ajeito-root`)
 * - `SessionStore` (histórico Before/After, TargetScope, DesignFidelity e cálculo WCAG 2.1)
 * - `EventShield` (bloqueio de cliques nativos durante a prototipação + Ctrl+Z + Setas)
 * - `SelectionEngine` (hover/click sem DevTools, Alt+Scroll drill-down e detecção de listas)
 * - `SelectionOverlay` (caixa de seleção estilo Figma + pílula atômica + 8 alças de resize)
 * - `FloatingHUD` (inspector contextual com escopo, cores + WCAG, presets 8pt e input livre)
 * - `TopBarBridge` (barra superior e envio via `POST http://localhost:4747/apply`)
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
    this.shadowHost = new ShadowHost();
    this.store = new SessionStore();

    this.shield = new EventShield({
      onUndoShortcut: () => this.handleUndo(),
      onEscapePressed: () => this.clearSelection(),
      onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
    });

    this.overlay = new SelectionOverlay(
      this.shadowHost.getOverlayLayer(),
      this.store,
      (resizedEl) => {
        this.gizmos.syncPositions();
        this.hud.showForElement(resizedEl);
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
      '✨ Bora ajeitar! Clique em qualquer elemento (Alt + Scroll navega entre Átomo e Molécula).',
      'info'
    );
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
    if (dx !== 0) {
      const currentMl = parseFloat(computed.marginLeft || '0') || 0;
      const nextMl = Math.round(currentMl + dx);
      this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
        actionType: 'drag-nudged',
        exactValueRequested: !isShiftHeld,
      });
    }
    if (dy !== 0) {
      const currentMt = parseFloat(computed.marginTop || '0') || 0;
      const nextMt = Math.round(currentMt + dy);
      this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
        actionType: 'drag-nudged',
        exactValueRequested: !isShiftHeld,
      });
    }

    this.overlay.scheduleSync();
    this.hud.refresh();
  }
}

export function bootstrapAjeitoCanvas(): void {
  if (typeof window === 'undefined') return;
  if (window.__AJEITO_INSTANCE__) return;

  const mount = () => {
    if (!window.__AJEITO_INSTANCE__) {
      window.__AJEITO_INSTANCE__ = new AjeitoCanvasApp();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
}

bootstrapAjeitoCanvas();