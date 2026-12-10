/**
 * Ajeito — Bootstrapper Principal do Canvas Interativo (`src-canvas/index.ts`)
 * Orquestra a inicialização de todos os módulos no Main World da aplicação em `localhost`:
 * - `ShadowHost` (isolamento visual em `#ajeito-root` com tokens "Ajeito UI Pro")
 * - `SessionStore` (histórico Before/After, TargetScope, DesignFidelity e cálculo WCAG 2.1)
 * - `EventShield` (bloqueio de cliques nativos durante a prototipação + Shift+Enter + Ctrl+Z + Setas)
 * - `SelectionEngine` (hover/click sem DevTools, Alt+Scroll drill-down e navegação em containers)
 * - `SelectionOverlay` (caixa de seleção estilo Figma + pílula atômica + cor dinâmica + 8 alças)
 * - `FloatingHUD` (inspector contextual Figma UI3 com abas Design/Dev Mode, breadcrumbs e scrubbers)
 * - `TopBarBridge` (toolbar flutuante no rodapé e envio via `POST http://localhost:4747/apply`)
 * - `ApplyLock` + `InteractionLock` (overlay "aplicando no código" que trava a tela até o `apply-status` done)
 * - Supressão do Astro Dev Toolbar (`<astro-dev-toolbar>`)
 */

import type { AgentStatusEvent, ApplyStatusEvent, ToastNotificationEvent } from './types/schema';
import { EventShield } from './core/event-shield';
import { SelectionEngine } from './core/selection-engine';
import { SessionStore } from './core/session-store';
import { FloatingHUD } from './ui/floating-hud';
import { SelectionOverlay } from './ui/selection-overlay';
import { ShadowHost } from './ui/shadow-host';
import { SELECT_ELEMENT_HINT, TopBarBridge } from './ui/topbar-bridge';
import { GizmoHandles } from './ui/gizmo-handles';
import { DragEngine } from './ui/drag-engine';
import { LayersDrawer } from './ui/layers-drawer';
import { AjeitoSSEClient } from './core/sse-client';
import { loadServerTailwindTheme, loadTailwindV4ThemeColors } from './core/tailwind-theme';
import { buildRuntimeGuardWarning, checkRuntimeEnvironment, findAjeitoScriptTag, resolveAjeitoServerUrl } from './core/runtime-guard';
import { describeSelectionBoundary } from './core/dom-boundaries';
import { buildDeterministicSelector } from './core/fiber-inspector';
import { InteractionLock } from './core/interaction-lock';
import { findPageInstances } from './core/page-instances';
import { resolveEffectiveScope } from './ui/floating-hud/hud-helpers';
import { ApplyLock } from './ui/apply-lock';
import { ReferenceGuides } from './ui/reference-guides';
import { GridTrackEditor } from './ui/grid-editor';
import { ContainerGuides } from './ui/container-guides';
import { isScreenPreviewFrame, screenPreviewDraftKey, ScreenPreview } from './ui/screen-preview';
import type { HudStructureEdit } from './ui/floating-hud/layout-actions';
import type { StructureEdit } from './core/session-store/structure';

declare global {
  interface Window {
    __AJEITO_INSTANCE__?: AjeitoCanvasApp;
    __AJEITO_GUARD_WARNED__?: boolean;
  }
}

// Tag `<script data-ajeito>` capturada na avaliação do script (depois, `document.currentScript` é null).
const AJEITO_BOOT_SCRIPT: Element | null =
  typeof document !== 'undefined' ? findAjeitoScriptTag(document, document.currentScript) : null;

export class AjeitoCanvasApp {
  private shadowHost!: ShadowHost;
  private store!: SessionStore;
  private shield!: EventShield;
  private selectionEngine!: SelectionEngine;
  private overlay!: SelectionOverlay;
  private gizmos!: GizmoHandles;
  private dragEngine!: DragEngine;
  private hud!: FloatingHUD;
  private topbar!: TopBarBridge;
  private layersDrawer!: LayersDrawer;
  private sseClient!: AjeitoSSEClient;
  private interactionLock!: InteractionLock;
  private applyLock!: ApplyLock;
  private referenceGuides!: ReferenceGuides;
  private screenPreview?: ScreenPreview;
  private pendingMove: HTMLElement[] | null = null;
  /** true quando o guard de produção bloqueou a montagem (instância inerte: sem UI, SSE ou fetch). */
  public readonly blockedByRuntimeGuard: boolean = false;

  constructor() {
    // Guard de produção: fora de host de desenvolvimento (e sem `data-ajeito-allow-host` na tag) o
    // canvas não monta nada, não abre SSE nem faz fetch ao servidor local; avisa UMA vez no console.
    const guard = checkRuntimeEnvironment(typeof window !== 'undefined' ? window : undefined, AJEITO_BOOT_SCRIPT);
    if (!guard.allowed) {
      this.blockedByRuntimeGuard = true;
      if (typeof window !== 'undefined' && !window.__AJEITO_GUARD_WARNED__) {
        window.__AJEITO_GUARD_WARNED__ = true;
        console.warn(buildRuntimeGuardWarning(guard.hostname));
      }
      return;
    }

    // Trava global de interação: registra os ouvintes de captura ANTES de todos os outros módulos,
    // para o overlay de "aplicando" barrar seleção, HUD, gizmos e atalhos (eles nem veem o evento).
    this.interactionLock = new InteractionLock(window);

    // 0. Supressão transparente do Astro Dev Toolbar para não interferir na interface do Ajeito
    AjeitoCanvasApp.suppressAstroDevToolbar();

    this.shadowHost = new ShadowHost();
    this.referenceGuides = new ReferenceGuides(this.shadowHost.getOverlayLayer());
    this.store = new SessionStore();
    const sharedDraft = screenPreviewDraftKey();
    if (sharedDraft) this.store.setStorageKey(sharedDraft);
    else this.store.isolateTabDraft();
    const serverUrl = resolveAjeitoServerUrl(AJEITO_BOOT_SCRIPT);

    this.shield = new EventShield({
      onUndoShortcut: () => this.handleUndo(),
      onRedoShortcut: () => this.handleRedo(),
      onEscapePressed: () => {
        if (this.referenceGuides.cancelDrag() || this.hud.gridTrackEditor?.cancelDrag()) return;
        if (this.overlay?.cancelKeyboardMove()) return;
        if (this.pendingMove) {
          this.pendingMove = null;
          this.shadowHost.showToast('Movimentação cancelada.', 'info');
          return;
        }
        if (this.topbar?.dismissInner()) return;
        if (this.hud.activeScrub) { this.hud.activeScrub.cancel(); return; }
        if (this.hud.openMenu) {
          const trigger = this.hud.openMenu.trigger;
          this.hud.closeFieldMenu();
          trigger.focus({ preventScroll: true });
          return;
        }
        if (this.layersDrawer?.isDrawerOpen() && this.layersDrawer.hasFocus()) { this.layersDrawer.close(); return; }
        const focused = this.shadowHost.getShadowRoot().activeElement;
        const details = focused?.closest<HTMLDetailsElement>('details[open]');
        if (details) {
          details.open = false;
          details.querySelector('summary')?.focus();
          return;
        }
        if (focused && this.hud.hudEl.contains(focused)) { this.hud.onClose?.(); return; }
        this.clearSelection();
      },
      onArrowNudge: (dx, dy, isShiftHeld) => this.handleKeyboardNudge(dx, dy, isShiftHeld),
      onToggleLayersShortcut: () => this.toggleLayersDrawer(),
      onSelectParentShortcut: () => {
        const res = this.selectionEngine.selectParentComponentOrElement();
        if (res) {
          this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
        } else {
          this.shadowHost.showToast('Já está no topo da hierarquia.', 'info', 1500);
        }
      },
      onSelectChildShortcut: () => {
        const res = this.selectionEngine.selectChildComponentOrElement();
        if (res) {
          this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
        } else {
          this.shadowHost.showToast('Este elemento não tem filhos.', 'info', 1500);
        }
      },
    });

    this.overlay = new SelectionOverlay(
      this.shadowHost.getOverlayLayer(),
      this.store,
      (resizedEl) => {
        this.gizmos.syncPositions();
        if (this.hud.activeElement === resizedEl) this.hud.refresh();
      },
      (ancestorEl) => {
        this.selectionEngine.selectElementProgrammatically(ancestorEl);
      },
      (event) => {
        this.dragEngine.startDrag(event.clientX, event.clientY, {
          pointerId: event.pointerId,
          shiftKey: event.shiftKey,
          altKey: event.altKey,
        });
      },
      {
        onReorder: (delta) => this.dragEngine.reorderSelected(delta),
        onNudge: (dx, dy, shift) => this.handleKeyboardNudge(dx, dy, shift),
        onAnnounce: (msg) => this.shadowHost.showToast(msg, 'info', 1800),
      }
    );

    this.gizmos = new GizmoHandles(
      this.shadowHost.getOverlayLayer(),
      this.store,
      () => {
        this.overlay.scheduleSync();
        this.hud.refresh();
      },
      (msg) => this.shadowHost.showToast(msg, 'info', 1800)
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
        this.refreshInstanceOutlines();
        this.overlay.scheduleSync();
        this.gizmos.syncPositions();
      },
      (ancestorEl) => {
        this.selectionEngine.selectElementProgrammatically(ancestorEl);
      },
      () => {
        const res = this.selectionEngine.selectParentComponentOrElement();
        if (res) {
          this.shadowHost.showToast(`Pai: ${res.isComponent ? res.name : `<${res.name}>`} (Shift+Enter)`, 'info', 1800);
        }
      },
      () => {
        const res = this.selectionEngine.selectChildComponentOrElement();
        if (res) {
          this.shadowHost.showToast(`Filho: ${res.isComponent ? res.name : `<${res.name}>`} (Enter)`, 'info', 1800);
        }
      },
      (msg, variant) => this.shadowHost.showToast(msg, variant)
    );

    this.selectionEngine = new SelectionEngine({
      isMultiSelectMode: () => this.topbar.isMultiSelectMode(),
      onHoverChange: (el) => {
        this.overlay.setHoveredElement(el);
      },
      onSelectChange: (el, listCtx, allSelected) => {
        if (el && this.pendingMove && !this.pendingMove.includes(el)) {
          const targets = this.pendingMove;
          this.pendingMove = null;
          if (this.commitStructure({ type: 'move', targets, parent: el })) return;
          this.pendingMove = targets;
        }
        const selectionList = allSelected && allSelected.length > 0 ? allSelected : (el ? [el] : []);
        this.hud.gridTrackEditor?.keepForSelection(el);
        this.notifySelectionBoundary(el);
        this.syncPageInstances(el, listCtx);
        this.overlay.setSelectedElement(el, selectionList);
        this.gizmos.setSelectedElement(el);
        this.dragEngine.setSelectedElement(el);
        this.hud.showForElement(el, listCtx, selectionList);
        this.layersDrawer?.syncSelection(selectionList, el);
        this.topbar?.setHasSelection(Boolean(el));
      },
      onDoubleClickInlineEdit: (el) => {
        this.hud.enableInlineTextEdit(el);
        this.shadowHost.showToast('Editando texto · Enter confirma, Esc cancela', 'info');
      },
      // O pointerdown é cancelado pelo SelectionEngine (suprime o mousedown de compatibilidade),
      // então o arraste começa aqui e não por um listener de mousedown no DragEngine.
      onPointerDownOnSelection: (x, y, mods) => {
        this.dragEngine.startDrag(x, y, mods);
      },
    });
    this.dragEngine.setInlineEditingProbe(() => this.hud.isInlineEditing());

    this.layersDrawer = new LayersDrawer(
      this.shadowHost.getUILayer(),
      this.selectionEngine,
      this.store,
      {
        onHoverElement: (el) => this.overlay.setHoveredElement(el),
        onToast: (msg, variant) => this.shadowHost.showToast(msg, variant),
        onEditSelection: () => this.hud.hudEl.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(),
        onStateChange: (isOpen) => {
          this.topbar.setLayersOpen(isOpen);
          if (!isOpen) this.topbar.focusControl('ajeito-btn-layers');
        },
      }
    );

    this.hud.onClose = () => {
      this.clearSelection();
      this.topbar.focusControl('ajeito-btn-layers');
    };
    this.hud.onResizeDimension = (el, dimension, value) => this.overlay.resizeDimension(el, dimension, value);
    this.hud.onReorderSelected = (delta) => this.dragEngine.reorderSelected(delta);
    this.hud.onNudgeSelected = (dx, dy, shift) => this.handleKeyboardNudge(dx, dy, shift);
    this.hud.gridTrackEditor = new GridTrackEditor(this.shadowHost.getOverlayLayer(), this.store, () => {
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
    });
    this.dragEngine.editsGridPlacement = (parent) => Boolean(this.hud.gridTrackEditor?.editsItemsIn(parent));
    this.hud.containerGuides = new ContainerGuides(this.shadowHost.getOverlayLayer());
    this.store.onChange(() => this.hud.containerGuides?.schedule());
    this.hud.onStructureEdit = (edit) => this.handleStructureEdit(edit);
    if (!isScreenPreviewFrame()) {
      this.screenPreview = new ScreenPreview(this.shadowHost.getUILayer(), AJEITO_BOOT_SCRIPT,
        () => {
          if (this.applyLock.isLocked() || !this.topbar.canShowApplyOverlay()) return null;
          this.clearSelection();
          if (!this.store.persistToLocalStorage()) {
            this.shadowHost.showToast('Ative o armazenamento local para levar o rascunho à prévia.', 'warning');
            return null;
          }
          this.store.enableAutoPersistence(false);
          this.sseClient.disconnect();
          this.setEditMode(false);
          return this.store.getStorageKey();
        },
        (hadEditor) => {
          this.store.enableAutoPersistence();
          if (hadEditor) {
            this.store.clearSession(true, true);
            // Se o rascunho foi descartado na prévia, o armazenamento pode estar vazio.
            this.store.restoreFromLocalStorage();
            this.referenceGuides.reload();
            this.hud.containerGuides?.reload();
          }
          this.topbar.render();
          this.setEditMode(this.store.isEditMode());
          this.sseClient.connect();
          this.topbar.restoreAttempts();
          this.topbar.focusControl('ajeito-btn-more');
        },
        (message) => this.shadowHost.showToast(message, 'warning'));
    }

    this.topbar = new TopBarBridge(
      this.shadowHost.getUILayer(),
      this.store,
      {
        onToggleEditMode: (enabled) => this.setEditMode(enabled),
        onToggleLayers: () => this.toggleLayersDrawer(),
        onToggleReferenceGuides: () => this.referenceGuides.toggle(),
        areReferenceGuidesEnabled: () => this.referenceGuides.isEnabled(),
        onScreenPreview: this.screenPreview ? () => this.screenPreview?.open() : undefined,
        onSelectParent: () => {
          const parent = this.selectionEngine.selectParentElement();
          if (!parent) {
            this.shadowHost.showToast('Já está no elemento raiz.', 'info');
          }
        },
        onUndo: () => this.handleUndo(),
        onRedo: () => this.handleRedo(),
        onClearSession: () => this.handleClearSession(),
        onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
        onApplyChange: (attempt) => {
          if (!attempt.released && this.topbar.canShowApplyOverlay() && !this.applyLock.isLocked() && attempt.payload &&
            this.store.getModificationCount() === 0 && !this.hud.isInlineEditing() &&
            attempt.phase === 'working') {
            this.applyLock.open(attempt.payload, attempt.workingAt ?? attempt.startedAt);
          }
          if (!this.applyLock.matches(attempt.id)) return;
          if (attempt.phase === 'uncertain') this.applyLock.release('timeout', null, false);
          else if (attempt.phase !== 'sending') this.applyLock.handleApplyStatus({
            attemptId: attempt.id, sessionId: attempt.sessionId, phase: attempt.phase, message: attempt.message,
          });
        },
      },
      serverUrl
    );

    // O overlay abre quando o agente confirma o início e fecha quando o acompanhamento termina.
    this.applyLock = new ApplyLock(this.shadowHost.getShadowRoot(), {
      guard: this.interactionLock,
      onToast: (msg, variant, durationMs) => this.shadowHost.showToast(msg, variant, durationMs),
      onLockChange: (locked) => {
        this.topbar.setApplyLocked(locked);
        if (locked) this.referenceGuides.cancelDrag();
        if (!locked && !this.shadowHost.getShadowRoot().activeElement) this.topbar.focusControl('ajeito-btn-apply');
      },
      onRelease: (id) => this.topbar.releaseApply(id),
    });

    // Instâncias iguais na página (pageInstances do payload): recontadas a cada envio
    this.store.setPageInstanceCounter((el, rec) => {
      const res = findPageInstances(el, { originalClasses: rec.originalClasses });
      return { count: res.count, matchStrategy: res.matchStrategy };
    });

    // Inicializa canal SSE bidirecional com o servidor local
    this.sseClient = new AjeitoSSEClient({
      serverUrl,
      onStatusChange: (connected) => {
        this.topbar.setSSEStatus(connected);
      },
    });

    this.sseClient.on('agent-listening', (data: { listeners?: unknown; automatic?: boolean }) => {
      this.topbar.setAgentListeners(data && typeof data.listeners === 'number' ? data.listeners : null, data?.automatic === true);
    });

    this.sseClient.on('agent-status', (data: Partial<AgentStatusEvent>) => {
      if (data && data.message) {
        this.topbar.setAgentStatus(data.message);
      }
    });

    // Progresso da aplicação do payload (queued -> delivered -> working -> done/failed)
    this.sseClient.on('apply-status', (data: Partial<ApplyStatusEvent>) => {
      this.topbar.handleApplyStatus(data);
    });

    this.sseClient.on('toast', (data: Partial<ToastNotificationEvent>) => {
      if (data?.message && (!data.attemptId || this.topbar.ownsAttempt(data.attemptId))) {
        this.shadowHost.showToast(data.message, data.type || 'info', data.durationMs || 2500);
      }
    });

    this.sseClient.on('reload', () => {
      // O CSS pode ter mudado (HMR do tema v4); o pré-carregamento das classes se refaz sozinho
      loadTailwindV4ThemeColors(document, window);
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
    });

    this.sseClient.on('highlight', (data: { selector?: unknown }) => {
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

    // Cores custom do projeto: Tailwind v4 (`--color-*` do CSS da página) e Tailwind v3 (tailwind.config
    // lido pelo servidor). Falhas são silenciosas e nada aqui bloqueia a UI; ao chegar o tema, o HUD
    // redesenha e o pré-carregamento das classes dos elementos já selecionados é recalculado.
    this.loadProjectTheme();
    window.addEventListener('load', () => this.loadProjectTheme(false), { once: true });

    const restored = this.store.restoreFromLocalStorage();
    this.topbar.restoreAttempts();
    this.setEditMode(this.store.isEditMode());
    if (restored) {
      const restoredCount = this.store.getModificationCount();
      this.shadowHost.showToast(
        `Sessão restaurada · ${restoredCount} ${restoredCount === 1 ? 'elemento' : 'elementos'}`,
        'info',
        3000
      );
    } else {
      this.shadowHost.showToast(SELECT_ELEMENT_HINT, 'info');
    }
  }

  /**
   * Elemento selecionado num `<iframe>` (caixa opaca) ou dentro de Shadow DOM aberto: anota a fronteira
   * no registro (vai no payload como `boundaryContext`) e avisa no HUD (toast) e no console, uma vez
   * por elemento, o que NÃO é editável com segurança.
   */
  private lastBoundaryNotified: HTMLElement | null = null;
  /** Selecionado cujas instâncias iguais estão contornadas, e as outras instâncias (sem ele). */
  private instanceOutlineOwner: HTMLElement | null = null;
  private instanceOutlineOthers: HTMLElement[] = [];
  private listOutlineOthers: HTMLElement[] = [];

  private notifySelectionBoundary(el: HTMLElement | null): void {
    if (!el) {
      this.lastBoundaryNotified = null;
      return;
    }
    let boundary = null;
    try {
      boundary = describeSelectionBoundary(el, (host) => buildDeterministicSelector(host));
    } catch {
      return;
    }
    if (!boundary) return;
    this.store.setBoundaryContext(el, boundary);
    if (this.lastBoundaryNotified === el) return;
    this.lastBoundaryNotified = el;
    this.shadowHost.showToast(boundary.warning, boundary.kind === 'iframe' ? 'warning' : 'info', 4500);
    console.info(`[Ajeito] ${boundary.warning}`);
  }

  /**
   * Conta as instâncias iguais do selecionado ("Esta tela" altera todas): grava no registro para o
   * HUD mostrar "Esta tela · N" e contorna as outras na página. Roda antes do HUD desenhar.
   */
  private syncPageInstances(el: HTMLElement | null, listCtx?: Parameters<FloatingHUD['showForElement']>[1]): void {
    this.instanceOutlineOwner = el;
    this.instanceOutlineOthers = [];
    this.listOutlineOthers = [];
    if (!el) {
      this.overlay.setPageInstances([]);
      return;
    }
    try {
      const rec = this.store.ensureRecord(el, listCtx ?? null);
      const res = findPageInstances(el, { originalClasses: rec.originalClasses });
      rec.pageInstances = { count: res.count, matchStrategy: res.matchStrategy };
      this.instanceOutlineOthers = res.elements.filter((other) => other !== el);
      SelectionEngine.detectListContext(el, (item, peers) => {
        const path: number[] = [];
        for (let child = el; child !== item && child.parentElement; child = child.parentElement) {
          path.unshift(Array.from(child.parentElement.children).indexOf(child));
        }
        this.listOutlineOthers = peers.filter((peer) => peer !== item).flatMap((peer) => {
          const counterpart = path.reduce<Element | undefined>((node, index) => node?.children[index], peer);
          return counterpart instanceof HTMLElement ? [counterpart] : [];
        });
      });
    } catch {
      this.instanceOutlineOthers = [];
    }
    this.refreshInstanceOutlines();
  }

  /**
   * Contorna as outras instâncias iguais do selecionado, sem recontar. Com "Lista → Só este" em
   * Esta tela, a mudança vale só para o item escolhido: os contornos somem.
   */
  private refreshInstanceOutlines(): void {
    const el = this.instanceOutlineOwner;
    const rec = el ? this.store.getRecord(el) : undefined;
    const scope = rec && resolveEffectiveScope(rec).kind;
    this.overlay.setPageInstances(scope === 'list' ? this.listOutlineOthers : scope === 'page' ? this.instanceOutlineOthers : []);
  }

  /** Carrega as cores do tema do projeto-alvo e atualiza o HUD se algo mudou. */
  private loadProjectTheme(fetchServerConfig = true): void {
    try {
      if (loadTailwindV4ThemeColors(document, window)) this.hud.refresh();
    } catch {}
    if (!fetchServerConfig) return;
    loadServerTailwindTheme(this.sseClient.getServerUrl())
      .then((changed) => {
        if (changed) this.hud.refresh();
      })
      .catch(() => {});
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
    this.referenceGuides.setEditMode(enabled);
    this.hud.containerGuides?.setEditMode(enabled);
    if (enabled) {
      // A seleção precisa registrar seus ouvintes ANTES do shield: o shield bloqueia `dblclick`
      // com stopImmediatePropagation na fase de captura e, se rodasse primeiro, a edição de texto
      // inline por duplo clique nunca chegaria ao SelectionEngine.
      this.selectionEngine.enable();
      this.shield.enable();
      this.dragEngine.enable();
    } else {
      this.pendingMove = null;
      this.shield.disable();
      this.selectionEngine.disable();
      this.dragEngine.disable();
      this.clearSelection();
    }
  }

  public clearSelection(): void {
    this.selectionEngine.clearSelection();
  }

  private handleStructureEdit(edit: HudStructureEdit): void {
    if (edit.type === 'move') {
      this.pendingMove = edit.targets;
      this.shadowHost.showToast('Selecione o container de destino no canvas ou em Camadas. Esc cancela.', 'info', 4800);
      return;
    }
    this.pendingMove = null;
    if (edit.type === 'insert') this.commitStructure(edit);
    else this.commitStructure({ type: edit.type, targets: edit.targets });
  }

  private commitStructure(edit: StructureEdit): boolean {
    const selection = this.store.recordStructureEdit(edit);
    if (!selection) {
      this.shadowHost.showToast(edit.type === 'wrap' ? 'Selecione irmãos consecutivos que possam compartilhar um container.'
        : 'Esta operação precisa de elementos e containers compatíveis.', 'warning');
      return false;
    }
    this.selectionEngine.selectElementProgrammatically(selection);
    this.hud.hudEl.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    return true;
  }

  public toggleLayersDrawer(): void {
    const isOpen = this.layersDrawer.toggle();
    this.topbar.setLayersOpen(isOpen);
  }

  private handleUndo(): void {
    const restoredEl = this.store.undoLayoutEdit();
    if (restoredEl) {
      if (this.selectionEngine.getSelectedElements().some((el) => !el.isConnected)) {
        this.selectionEngine.selectElementProgrammatically(restoredEl.isConnected ? restoredEl : null);
      }
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
    } else {
      this.shadowHost.showToast('Nada para desfazer.', 'info');
    }
  }

  private handleRedo(): void {
    const restoredEl = this.store.redoLayoutEdit();
    if (restoredEl) {
      if (this.selectionEngine.getSelectedElements().some((el) => !el.isConnected)) {
        this.selectionEngine.selectElementProgrammatically(restoredEl.isConnected ? restoredEl : null);
      }
      this.overlay.scheduleSync();
      this.gizmos.syncPositions();
      this.hud.refresh();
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
    this.shadowHost.showToast('Alterações descartadas.', 'info');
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
          parent.style[prop] = `${nudgeResult.gapValuePx}px`;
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
// (no bundle, este bloco é trocado pelo mount() do IIFE; o guard de produção fica no construtor).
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
