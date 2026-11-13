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
import { LayersDrawer } from './ui/layers-drawer';
import { AjeitoSSEClient } from './core/sse-client';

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
  private layersDrawer: LayersDrawer;
  private sseClient: AjeitoSSEClient;

  constructor() {
    // 0. Supressão transparente do Astro Dev Toolbar para não interferir na interface do Ajeito
    AjeitoCanvasApp.suppressAstroDevToolbar();

    this.shadowHost = new ShadowHost();
    this.store = new SessionStore();

    this.shield = new EventShield({
      onUndoShortcut: () => this.handleUndo(),
      onRedoShortcut: () => this.handleRedo(),
      onEscapePressed: () => this.clearSelection(),
      onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
      onToggleLayersShortcut: () => this.toggleLayersDrawer(),
      onSelectParentShortcut: () => {
        const res = this.selectionEngine.selectParentComponentOrElement();
        if (res) {
          const typeLabel = res.isComponent ? `componente <${res.name}>` : `container <${res.name}>`;
          this.shadowHost.showToast(`Subiu para ${typeLabel} (Shift+Enter)`, 'info', 1800);
        } else {
          this.shadowHost.showToast('Já está no nível superior da hierarquia.', 'info', 1500);
        }
      },
      onSelectChildShortcut: () => {
        const res = this.selectionEngine.selectChildComponentOrElement();
        if (res) {
          const typeLabel = res.isComponent ? `componente <${res.name}>` : `elemento <${res.name}>`;
          this.shadowHost.showToast(`Desceu para ${typeLabel} (Enter)`, 'info', 1800);
        } else {
          this.shadowHost.showToast('Nenhum elemento filho para selecionar.', 'info', 1500);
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
      },
      (msg, variant) => this.shadowHost.showToast(msg, variant)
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
      },
      () => {
        const res = this.selectionEngine.selectParentComponentOrElement();
        if (res) {
          const typeLabel = res.isComponent ? `componente <${res.name}>` : `container <${res.name}>`;
          this.shadowHost.showToast(`Subiu para ${typeLabel} (Shift+Enter)`, 'info', 1800);
        }
      },
      () => {
        const res = this.selectionEngine.selectChildComponentOrElement();
        if (res) {
          const typeLabel = res.isComponent ? `componente <${res.name}>` : `elemento <${res.name}>`;
          this.shadowHost.showToast(`Desceu para ${typeLabel} (Enter)`, 'info', 1800);
        }
      },
      (msg, variant) => this.shadowHost.showToast(msg, variant)
    );

    this.selectionEngine = new SelectionEngine({
      onHoverChange: (el) => {
        this.overlay.setHoveredElement(el);
      },
      onSelectChange: (el, listCtx, allSelected) => {
        const selectionList = allSelected && allSelected.length > 0 ? allSelected : (el ? [el] : []);
        this.overlay.setSelectedElement(el, selectionList);
        this.gizmos.setSelectedElement(el);
        this.dragEngine.setSelectedElement(el);
        this.hud.showForElement(el, listCtx, selectionList);
        this.layersDrawer?.syncSelection(selectionList, el);
      },
      onDoubleClickInlineEdit: (el) => {
        this.hud.enableInlineTextEdit(el);
        this.shadowHost.showToast('✍️ Editando texto (Enter para confirmar, Esc para cancelar)', 'info');
      },
    });

    this.layersDrawer = new LayersDrawer(
      this.shadowHost.getUILayer(),
      this.selectionEngine,
      this.store,
      {
        onHoverElement: (el) => this.overlay.setHoveredElement(el),
        onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
        onStateChange: (isOpen) => this.topbar.setLayersOpen(isOpen),
      }
    );

    this.topbar = new TopBarBridge(
      this.shadowHost.getUILayer(),
      this.store,
      {
        onToggleEditMode: (enabled) => this.setEditMode(enabled),
        onToggleLayers: () => this.toggleLayersDrawer(),
        onSelectParent: () => {
          const parent = this.selectionEngine.selectParentElement();
          if (!parent) {
            this.shadowHost.showToast('Já está no elemento raiz da página.', 'info');
          }
        },
        onUndo: () => this.handleUndo(),
        onRedo: () => this.handleRedo(),
        onClearSession: () => this.handleClearSession(),
        onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
      }
    );

    // Inicializa canal SSE bidirecional com o servidor local
    this.sseClient = new AjeitoSSEClient({
      onStatusChange: (connected) => {
        this.topbar.setSSEStatus(connected);
      },
    });

    this.sseClient.on('agent-status', (data: any) => {
      if (data && data.message) {
        this.topbar.setAgentStatus(data.message);
        this.shadowHost.showToast(`🤖 ${data.message}`, 'info', 3000);
      }
    });

    this.sseClient.on('toast', (data: any) => {
      if (data && data.message) {
        this.shadowHost.showToast(data.message, data.type || 'info', data.durationMs || 2500);
      }
    });

    this.sseClient.on('reload', () => {
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
      this.shadowHost.showToast('🔄 Canvas sincronizado via SSE.', 'info', 1500);
    });

    this.sseClient.on('highlight', (data: any) => {
      if (data && typeof data.selector === 'string' && data.selector) {
        let target: Element | null = null;
        try {
          target = document.querySelector(data.selector);
        } catch {
          this.shadowHost.showToast(`Seletor inválido recebido do agente: ${data.selector}`, 'warning');
          return;
        }
        if (target instanceof HTMLElement) {
          // `selectElement` não existe no SelectionEngine (TypeError ao receber o evento SSE).
          this.selectionEngine.selectElementProgrammatically(target);
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });

    this.sseClient.connect();

    const restored = this.store.restoreFromLocalStorage();
    this.setEditMode(this.store.isEditMode());
    if (restored) {
      this.shadowHost.showToast(
        `✨ Sessão restaurada do cache local (${this.store.getModificationCount()} elementos).`,
        'info',
        3000
      );
    } else {
      this.shadowHost.showToast(
        '✨ Bora ajeitar! Clique em qualquer elemento (Shift+Enter ou clique repetido sobe para o Card pai).',
        'info'
      );
    }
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
      // A seleção precisa registrar seus ouvintes ANTES do shield: o shield bloqueia `dblclick`
      // com stopImmediatePropagation na fase de captura e, se rodasse primeiro, a edição de texto
      // inline por duplo clique nunca chegaria ao SelectionEngine.
      this.selectionEngine.enable();
      this.shield.enable();
      this.dragEngine.enable();
    } else {
      this.shield.disable();
      this.selectionEngine.disable();
      this.dragEngine.disable();
      this.clearSelection();
    }
  }

  public clearSelection(): void {
    this.selectionEngine.clearSelection();
  }

  public toggleLayersDrawer(): void {
    const isOpen = this.layersDrawer.toggle();
    this.topbar.setLayersOpen(isOpen);
    this.shadowHost.showToast(
      isOpen ? '📂 Árvore de Camadas aberta.' : 'Árvore de Camadas fechada.',
      'info',
      1500
    );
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

  private handleRedo(): void {
    const restoredEl = this.store.redoLastAction();
    if (restoredEl) {
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
      this.shadowHost.showToast('🔁 Alteração refeita.', 'info');
    } else {
      this.shadowHost.showToast('Nada para refazer.', 'info');
    }
  }

  private handleClearSession(): void {
    this.store.clearSession(true);
    this.clearSelection();
    this.overlay.scheduleSync();
    this.gizmos.syncPositions();
    this.hud.refresh();
    this.shadowHost.showToast('Sessão reiniciada e modificações descartadas.', 'info');
  }

  private handleKeyboardNudge(dx: number, dy: number, isShiftHeld: boolean): void {
    const selectedList = this.selectionEngine.getSelectedElements();
    if (selectedList.length === 0) return;

    for (const el of selectedList) {
      const parent = el.parentElement;
      const computed = window.getComputedStyle(el);
      const startMt = parseFloat(computed.marginTop || '0') || 0;
      const startMl = parseFloat(computed.marginLeft || '0') || 0;
      const nextMt = startMt + dy;
      const nextMl = startMl + dx;

      // Só grava o eixo que mudou: antes, ← → também gravava marginTop "0px → 0px" (entrada de
      // undo e diff fantasma no payload).
      if (dy !== 0) {
        this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isShiftHeld,
        });
      }
      if (dx !== 0) {
        this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isShiftHeld,
        });
      }

      const nudgeResult = this.store.recordNudgeOffset(el, dx, dy, isShiftHeld);

      if (selectedList.length === 1) {
        if (nudgeResult.layoutTranslation === 'auto-margin') {
          if (nudgeResult.autoMarginDirection === 'left') {
            el.style.marginLeft = 'auto';
            this.store.recordStyleChange(el, 'marginLeft', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isShiftHeld,
            });
          } else if (nudgeResult.autoMarginDirection === 'right') {
            el.style.marginRight = 'auto';
            this.store.recordStyleChange(el, 'marginRight', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isShiftHeld,
            });
          } else if (nudgeResult.autoMarginDirection === 'top') {
            el.style.marginTop = 'auto';
            this.store.recordStyleChange(el, 'marginTop', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isShiftHeld,
            });
          } else if (nudgeResult.autoMarginDirection === 'bottom') {
            el.style.marginBottom = 'auto';
            this.store.recordStyleChange(el, 'marginBottom', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isShiftHeld,
            });
          }
        } else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined && parent) {
          const parentComp = window.getComputedStyle(parent);
          const isGrid = parentComp.display.includes('grid');
          const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
          const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
          parent.style[prop as any] = `${nudgeResult.gapValuePx}px`;
          this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isShiftHeld,
          });
        }
      }
    }

    const primary = this.selectionEngine.getSelectedElement();
    if (primary?.parentElement && primary.parentElement !== document.body) {
      this.dragEngine.showDistanceGuidesForElement(primary);
    }

    this.overlay.scheduleSync();
    this.gizmos.syncPositions();
    this.hud.refresh();
  }

  public getStore(): SessionStore {
    return this.store;
  }

  public getSSEClient(): AjeitoSSEClient {
    return this.sseClient;
  }

  public getSelectionEngine(): SelectionEngine {
    return this.selectionEngine;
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
