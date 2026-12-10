/**
 * Ajeito — Smart Drag & Drop Engine & Réguas de Distância Estilo Figma (Demanda 6 — Pós-MVP)
 * Permite arrastar qualquer elemento selecionado para:
 * 1. Reordenar entre irmãos (Flex / Grid / Stack) com indicador luminoso de drop (Drop Line).
 * 2. Ajustar espaçamento/margem (Nudge Drag segurando Alt ou em containers livres) exibindo
 *    réguas vermelhas estilo Figma com a distância em pixels para os 4 lados do container e irmãos.
 * 3. Tradução semântica de Nudge para auto-margin (ml-auto, mt-auto) e gap (gap-*, gap-x-*, gap-y-*).
 */

import type { CssPropertyBag } from '../types/schema';
import { listenForDrag } from '../core/drag-input';
import { findSiblingReorderIndices } from '../core/accessible-handle';
import { SessionStore } from '../core/session-store';
import { EventShield } from '../core/event-shield';
import { SelectionEngine } from '../core/selection-engine';
import { findReactFiberOnElement } from '../core/fiber-inspector';
import { shouldStartDrag } from '../core/pointer-gesture';
import { gridDrop, isGrid } from './grid-editor';

export interface DistanceGuideMeasurement {
  distTop: number;
  distBottom: number;
  distLeft: number;
  distRight: number;
  topTarget: 'parent' | 'sibling';
  bottomTarget: 'parent' | 'sibling';
  leftTarget: 'parent' | 'sibling';
  rightTarget: 'parent' | 'sibling';
  topSibling?: HTMLElement;
  bottomSibling?: HTMLElement;
  leftSibling?: HTMLElement;
  rightSibling?: HTMLElement;
}

export interface DragStartMods {
  shiftKey?: boolean;
  altKey?: boolean;
  pointerId?: number;
}

export class DragEngine {
  public static animateFlip = SessionStore.animateFlip;

  private overlayLayer: HTMLElement;
  private store: SessionStore;
  private onUpdateUI: () => void;
  private onToast?: (msg: string, type: 'info' | 'success' | 'warning' | 'warn' | 'error') => void;

  private dropIndicatorEl: HTMLElement;
  private dropBadgeEl: HTMLElement;
  private distanceGuideTop: HTMLElement;
  private distanceGuideBottom: HTMLElement;
  private distanceGuideLeft: HTMLElement;
  private distanceGuideRight: HTMLElement;
  private distanceLabelTop: HTMLElement;
  private distanceLabelBottom: HTMLElement;
  private distanceLabelLeft: HTMLElement;
  private distanceLabelRight: HTMLElement;
  private siblingHighlightEl: HTMLElement;

  // Aliases para compatibilidade regressiva de testes
  public distanceGuideH: HTMLElement;
  public distanceGuideV: HTMLElement;
  public distanceLabelH: HTMLElement;
  public distanceLabelV: HTMLElement;

  private selectedElement: HTMLElement | null = null;
  private enabled = false;
  private isDragging = false;
  /** Remove os listeners do arraste em andamento (window); null quando não há arraste. */
  private dragCleanup: (() => void) | null = null;
  /** Elemento que está sendo arrastado (para restaurar opacity ao cancelar). */
  private draggedEl: HTMLElement | null = null;
  /** Opacity inline original (valor + prioridade), guardada só quando o reorder a sobrescreve. */
  private opacityBackup: { el: HTMLElement; value: string; priority: string } | null = null;
  /** Consulta externa: o HUD está em edição inline de texto? */
  private isInlineEditingProbe: (() => boolean) | null = null;
  public editsGridPlacement?: (parent: HTMLElement) => boolean;
  /**
   * Sessão de nudge (Alt+arraste / ajuste de margem) do gesto em andamento: ponto de partida do store
   * (profundidade da pilha undo) e dos estilos inline tocados. Permite REVERTER o gesto inteiro ao cancelar.
   */
  private nudgeSession: {
    undoDepth: number;
    inline: Array<{ target: HTMLElement; prop: string; value: string; priority: string }>;
  } | null = null;

  private boundMouseDown: (e: MouseEvent) => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor(
    overlayLayer: HTMLElement,
    store: SessionStore,
    onUpdateUI: () => void,
    onToast?: (msg: string, type: 'info' | 'success' | 'warning' | 'warn' | 'error') => void
  ) {
    this.overlayLayer = overlayLayer;
    this.store = store;
    this.onUpdateUI = onUpdateUI;
    this.onToast = onToast;

    // 1. Indicador Azul de Drop para Reordenação Flex/Grid
    this.dropIndicatorEl = document.createElement('div');
    this.dropIndicatorEl.className = 'ajeito-drop-line';
    this.dropBadgeEl = document.createElement('span');
    this.dropBadgeEl.className = 'ajeito-drop-badge';
    this.dropIndicatorEl.appendChild(this.dropBadgeEl);
    this.overlayLayer.appendChild(this.dropIndicatorEl);

    // 2. Caixinha de destaque do irmão medido
    this.siblingHighlightEl = document.createElement('div');
    this.siblingHighlightEl.className = 'ajeito-distance-sibling-box';
    this.overlayLayer.appendChild(this.siblingHighlightEl);

    // 3. Réguas Vermelhas de Distância Estilo Figma para os 4 lados (Top, Bottom, Left, Right)
    this.distanceGuideTop = document.createElement('div');
    this.distanceGuideTop.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--top';
    this.distanceLabelTop = document.createElement('span');
    this.distanceLabelTop.className = 'ajeito-distance-label';
    this.distanceGuideTop.appendChild(this.distanceLabelTop);
    this.overlayLayer.appendChild(this.distanceGuideTop);

    this.distanceGuideBottom = document.createElement('div');
    this.distanceGuideBottom.className = 'ajeito-distance-guide ajeito-distance-guide--v ajeito-distance-guide--bottom';
    this.distanceLabelBottom = document.createElement('span');
    this.distanceLabelBottom.className = 'ajeito-distance-label';
    this.distanceGuideBottom.appendChild(this.distanceLabelBottom);
    this.overlayLayer.appendChild(this.distanceGuideBottom);

    this.distanceGuideLeft = document.createElement('div');
    this.distanceGuideLeft.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--left';
    this.distanceLabelLeft = document.createElement('span');
    this.distanceLabelLeft.className = 'ajeito-distance-label';
    this.distanceGuideLeft.appendChild(this.distanceLabelLeft);
    this.overlayLayer.appendChild(this.distanceGuideLeft);

    this.distanceGuideRight = document.createElement('div');
    this.distanceGuideRight.className = 'ajeito-distance-guide ajeito-distance-guide--h ajeito-distance-guide--right';
    this.distanceLabelRight = document.createElement('span');
    this.distanceLabelRight.className = 'ajeito-distance-label';
    this.distanceGuideRight.appendChild(this.distanceLabelRight);
    this.overlayLayer.appendChild(this.distanceGuideRight);

    // Aliases
    this.distanceGuideH = this.distanceGuideLeft;
    this.distanceGuideV = this.distanceGuideTop;
    this.distanceLabelH = this.distanceLabelLeft;
    this.distanceLabelV = this.distanceLabelTop;

    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
  }

  public enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    // Com Pointer Events o arraste nasce do callback `onPointerDownOnSelection` do SelectionEngine
    // (via startDrag): ele cancela o pointerdown, e isso suprime o mousedown de compatibilidade.
    // O caminho mousedown só existe para navegadores sem PointerEvent (sem duplicar o gesto).
    if (typeof PointerEvent === 'undefined') {
      window.addEventListener('mousedown', this.boundMouseDown, true);
    }
    window.addEventListener('keydown', this.boundKeyDown, true);
    window.addEventListener('keyup', this.boundKeyUp, true);
  }

  public disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.cancelDrag();
    window.removeEventListener('mousedown', this.boundMouseDown, true);
    window.removeEventListener('keydown', this.boundKeyDown, true);
    window.removeEventListener('keyup', this.boundKeyUp, true);
    this.hideGuides();
  }

  public setInlineEditingProbe(probe: (() => boolean) | null): void {
    this.isInlineEditingProbe = probe;
  }

  public setSelectedElement(el: HTMLElement | null): void {
    // Trocar a seleção no meio do arraste invalida o gesto (o alvo deixou de ser o selecionado).
    if (this.draggedEl && el !== this.draggedEl) this.cancelDrag();
    this.selectedElement = el;
    if (!el) this.hideGuides();
  }

  public showDistanceGuidesForElement(el: HTMLElement): void {
    const parent = el.parentElement;
    if (parent && parent !== document.body) {
      this.renderFigmaDistanceGuides(el, parent);
    }
  }

  public hideGuides(): void {
    this.dropIndicatorEl.style.display = 'none';
    this.distanceGuideTop.style.display = 'none';
    this.distanceGuideBottom.style.display = 'none';
    this.distanceGuideLeft.style.display = 'none';
    this.distanceGuideRight.style.display = 'none';
    if (this.siblingHighlightEl) this.siblingHighlightEl.style.display = 'none';
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.dragCleanup) {
      this.cancelDrag();
      return;
    }
    if (!this.enabled || !this.selectedElement || e.repeat) return;
    if (e.key === 'Alt') {
      const parent = this.selectedElement.parentElement;
      if (parent && parent !== document.body) {
        this.renderFigmaDistanceGuides(this.selectedElement, parent);
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (!this.enabled) return;
    if (e.key === 'Alt' && !this.isDragging) {
      this.hideGuides();
    }
  }

  /** Caminho legado (navegador sem PointerEvent): o mousedown chega normalmente. */
  private handleMouseDown(e: MouseEvent): void {
    if (!this.enabled || e.button !== 0) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    this.startDrag(e.clientX, e.clientY, { shiftKey: e.shiftKey, altKey: e.altKey });
    // Evita seleção nativa de texto / drag nativo enquanto o arraste do Ajeito está ativo.
    if (this.dragCleanup) e.preventDefault();
  }

  /**
   * Inicia o gesto de arraste do elemento selecionado a partir de um press em (startX, startY).
   * Não faz hit-test (`elementFromPoint`): quem chama já resolveu a seleção, e algo da página
   * cobrindo o elemento não pode abortar o arraste. O movimento só vira arraste após 6px.
   */
  public startDrag(startX: number, startY: number, mods: DragStartMods = {}): void {
    const el = this.selectedElement;
    if (!this.enabled || !el) return;
    if (el === document.body || el === document.documentElement) return;

    const parent = el.parentElement;
    const editable = Boolean(
      el.isContentEditable ||
        (typeof el.closest === 'function' && el.closest('[contenteditable="true"]')) ||
        (this.isInlineEditingProbe && this.isInlineEditingProbe())
    );
    if (
      !parent ||
      !shouldStartDrag({
        button: 0,
        hasSelected: true,
        insideUI: false,
        editable,
        shift: Boolean(mods.shiftKey),
        multi: false,
        hasParent: parent !== document.body,
      })
    ) {
      return;
    }

    // Um press novo sem soltar o anterior (pointerup perdido) nunca empilha listeners.
    this.cancelDrag();

    const computed = window.getComputedStyle(el);
    const startMarginTop = parseFloat(computed.marginTop || '0') || 0;
    const startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;

    const siblings = Array.from(parent.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
    );
    const initialIndex = siblings.indexOf(el);
    let candidateTargetIndex = initialIndex;
    const gridItem = this.editsGridPlacement?.(parent) && isGrid(getComputedStyle(parent).display)
      && !['absolute', 'fixed'].includes(computed.position);
    let gridCandidate: ReturnType<typeof gridDrop> = null;
    let hasMovedThreshold = false;

    const listCtx = SelectionEngine.detectListContext(el);
    const fiber = findReactFiberOnElement(el);
    const isMapList = listCtx.isLikelyListItem || (fiber && fiber.key != null);

    const onMove = (moveEvt: MouseEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      if (!hasMovedThreshold && Math.hypot(dx, dy) < 6) {
        return;
      }
      hasMovedThreshold = true;
      this.isDragging = true;

      gridCandidate = null;
      if (gridItem && !moveEvt.altKey) {
        this.hideGuides();
        this.restoreDragOpacity();
        candidateTargetIndex = initialIndex;
        gridCandidate = gridDrop(el, startX, startY, moveEvt.clientX, moveEvt.clientY);
        const indicator = this.dropIndicatorEl;
        indicator.classList.toggle('ajeito-drop-line--cell', Boolean(gridCandidate));
        this.dropBadgeEl.style.display = 'none';
        if (gridCandidate) {
          const { col, row } = gridCandidate;
          Object.assign(indicator.style, {
            display: 'block', left: `${col.start}px`, top: `${row.start}px`,
            width: `${col.end - col.start}px`, height: `${row.end - row.start}px`,
          });
        } else indicator.style.display = 'none';
        return;
      }
      this.dropIndicatorEl.classList.remove('ajeito-drop-line--cell');

      // Modo A: Se o usuário segurar Alt (ou não tiver irmãos para reordenar), faz Nudge de espaçamento com réguas vermelhas estilo Figma
      if (moveEvt.altKey || siblings.length < 2) {
        this.dropIndicatorEl.style.display = 'none';
        // Em nudge não há reorder: descarta o candidato calculado antes do Alt e devolve o opacity.
        candidateTargetIndex = initialIndex;
        this.restoreDragOpacity();
        const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
        const snap = (v: number) => (isExact ? Math.round(v) : Math.round(v / 4) * 4);

        const nextMt = snap(startMarginTop + dy);
        const nextMl = snap(startMarginLeft + dx);

        // Ponto de partida do gesto: capturado ANTES da primeira escrita (store + estilos inline).
        this.beginNudgeSession(el, parent);

        this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isExact,
        });
        this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isExact,
        });

        const nudgeResult = this.store.recordNudgeOffset(
          el,
          nextMl - startMarginLeft,
          nextMt - startMarginTop,
          isExact
        );

        if (nudgeResult.layoutTranslation === 'auto-margin') {
          if (nudgeResult.autoMarginDirection === 'left') {
            el.style.marginLeft = 'auto';
            this.store.recordStyleChange(el, 'marginLeft', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isExact,
            });
          } else if (nudgeResult.autoMarginDirection === 'right') {
            el.style.marginRight = 'auto';
            this.store.recordStyleChange(el, 'marginRight', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isExact,
            });
          } else if (nudgeResult.autoMarginDirection === 'top') {
            el.style.marginTop = 'auto';
            this.store.recordStyleChange(el, 'marginTop', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isExact,
            });
          } else if (nudgeResult.autoMarginDirection === 'bottom') {
            el.style.marginBottom = 'auto';
            this.store.recordStyleChange(el, 'marginBottom', 'auto', {
              actionType: 'drag-nudged',
              exactValueRequested: isExact,
            });
          }
        } else if (nudgeResult.layoutTranslation === 'gap' && nudgeResult.gapValuePx !== undefined) {
          const parentComp = window.getComputedStyle(parent);
          const isGrid = parentComp.display.includes('grid');
          const isRow = isGrid || (parentComp.display.includes('flex') && !parentComp.flexDirection.startsWith('column'));
          const prop = isGrid ? 'gap' : (isRow ? 'columnGap' : 'rowGap');
          parent.style[prop] = `${nudgeResult.gapValuePx}px`;
          this.store.recordStyleChange(parent, prop, `${nudgeResult.gapValuePx}px`, {
            actionType: 'drag-nudged',
            exactValueRequested: isExact,
          });
        }

        this.renderFigmaDistanceGuides(el, parent);
        this.onUpdateUI();
        return;
      }

      // Modo B: Smart Reorder entre irmãos em Flex/Grid/Stack
      this.hideGuides();
      this.applyDragOpacity(el);

      const parentComputed = window.getComputedStyle(parent);
      const isColumn =
        parentComputed.display.includes('flex') && parentComputed.flexDirection.startsWith('column');
      const isRow =
        parentComputed.display.includes('grid') ||
        (parentComputed.display.includes('flex') && !parentComputed.flexDirection.startsWith('column'));

      let indicatorRect: DOMRect | null = null;
      let placeAfter = false;

      if (isColumn) {
        let closestIdx = initialIndex;
        let minDistance = Infinity;

        siblings.forEach((sib, idx) => {
          const r = sib.getBoundingClientRect();
          const centerX = r.left + r.width / 2;
          const centerY = r.top + r.height / 2;
          const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = idx;
            indicatorRect = r;
            placeAfter = moveEvt.clientY > centerY;
          }
        });

        // column-reverse: "abaixo" na tela é ANTES no DOM.
        const reversedDom = parentComputed.flexDirection === 'column-reverse';
        const domAfter = reversedDom ? !placeAfter : placeAfter;
        const targetSlot = domAfter ? closestIdx + 1 : closestIdx;
        candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
        candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));

        if (indicatorRect) {
          const r = indicatorRect as DOMRect;
          this.dropIndicatorEl.style.display = 'block';
          this.dropIndicatorEl.style.height = '3px';
          this.dropIndicatorEl.style.width = `${r.width}px`;
          this.dropIndicatorEl.style.left = `${r.left}px`;
          this.dropIndicatorEl.style.top = `${placeAfter ? r.bottom + 2 : r.top - 4}px`;
        }
      } else {
        const rows: { top: number; bottom: number; items: { element: HTMLElement; index: number; rect: DOMRect }[] }[] = [];
        siblings.forEach((sib, idx) => {
          const r = sib.getBoundingClientRect();
          const existingRow = rows.find(
            (row) => Math.abs(r.top - row.top) < Math.max(12, r.height * 0.45)
          );
          if (existingRow) {
            existingRow.items.push({ element: sib, index: idx, rect: r });
            existingRow.bottom = Math.max(existingRow.bottom, r.bottom);
            existingRow.top = Math.min(existingRow.top, r.top);
          } else {
            rows.push({
              top: r.top,
              bottom: r.bottom,
              items: [{ element: sib, index: idx, rect: r }],
            });
          }
        });

        rows.sort((a, b) => a.top - b.top);
        for (const row of rows) {
          row.items.sort((a, b) => a.rect.left - b.rect.left);
        }

        let targetRow = rows[0] || { top: 0, bottom: 0, items: [] };
        if (rows.length > 1) {
          if (moveEvt.clientY <= rows[0].top) {
            targetRow = rows[0];
          } else if (moveEvt.clientY >= rows[rows.length - 1].bottom) {
            targetRow = rows[rows.length - 1];
          } else {
            let minRowDist = Infinity;
            for (const row of rows) {
              const rowCenterY = (row.top + row.bottom) / 2;
              const distY = Math.abs(moveEvt.clientY - rowCenterY);
              if (moveEvt.clientY >= row.top && moveEvt.clientY <= row.bottom) {
                targetRow = row;
                break;
              }
              if (distY < minRowDist) {
                minRowDist = distY;
                targetRow = row;
              }
            }
          }
        }

        const rowItems = targetRow.items;
        let targetSlot = initialIndex;

        if (rowItems.length > 0) {
          let closestItem = rowItems[0];
          let minItemDist = Infinity;

          for (const it of rowItems) {
            const centerX = it.rect.left + it.rect.width / 2;
            const centerY = it.rect.top + it.rect.height / 2;
            const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
            if (dist < minItemDist) {
              minItemDist = dist;
              closestItem = it;
            }
          }

          const centerX = closestItem.rect.left + closestItem.rect.width / 2;
          placeAfter = moveEvt.clientX > centerX;
          // row-reverse e direction: rtl (um dos dois, não ambos) invertem a ordem visual em
          // relação ao DOM: "à direita" na tela é ANTES no DOM.
          const reversedDom =
            (parentComputed.flexDirection === 'row-reverse') !== (parentComputed.direction === 'rtl');
          const domAfter = reversedDom ? !placeAfter : placeAfter;
          targetSlot = domAfter ? closestItem.index + 1 : closestItem.index;
          indicatorRect = closestItem.rect;
        }

        candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot;
        candidateTargetIndex = Math.max(0, Math.min(siblings.length - 1, candidateTargetIndex));

        if (indicatorRect) {
          const r = indicatorRect as DOMRect;
          this.dropIndicatorEl.style.display = 'block';
          this.dropIndicatorEl.style.width = '3px';
          this.dropIndicatorEl.style.height = `${r.height}px`;
          this.dropIndicatorEl.style.top = `${r.top}px`;
          this.dropIndicatorEl.style.left = `${placeAfter ? r.right + 2 : r.left - 4}px`;
        }
      }

      if (isMapList) {
        this.dropIndicatorEl.classList.add('ajeito-drop-line--map');
        this.dropBadgeEl.textContent = `.map() #${candidateTargetIndex + 1}`;
        this.dropBadgeEl.className = 'ajeito-drop-badge ajeito-drop-badge--map';
        this.dropBadgeEl.style.display = 'block';
      } else {
        this.dropIndicatorEl.classList.remove('ajeito-drop-line--map');
        this.dropBadgeEl.textContent = `#${candidateTargetIndex + 1}`;
        this.dropBadgeEl.className = 'ajeito-drop-badge';
        this.dropBadgeEl.style.display = 'block';
      }
    };

    const onEnd = (event: MouseEvent | null) => {
      if (!event) {
        this.cancelDrag();
        return;
      }
      const wasDragging = this.isDragging;
      // Soltar confirma o ajuste já gravado durante o gesto.
      this.finishDrag();

      if (wasDragging && gridCandidate && el.parentElement === parent && !event.altKey) {
        const { col, row } = gridCandidate;
        const options = { stateTarget: 'default', exactValueRequested: true } as const;
        this.store.batchLayoutEdit(() => {
          this.store.recordStyleChange(el, 'gridColumn', col.value, options);
          this.store.recordStyleChange(el, 'gridRow', row.value, options);
        });
        this.onUpdateUI();
        return;
      }

      if (wasDragging && candidateTargetIndex !== initialIndex && candidateTargetIndex >= 0) {
        this.store.recordReorderInParent(el, parent, initialIndex, candidateTargetIndex);
        if (this.onToast) {
          const msg = isMapList
            ? `Reordenado no .map() · #${initialIndex + 1} → #${candidateTargetIndex + 1}`
            : `Reordenado · #${initialIndex + 1} → #${candidateTargetIndex + 1}`;
          this.onToast(msg, 'success');
        }
        this.onUpdateUI();
      }
    };

    const blockNativeSelection = (ev: Event) => ev.preventDefault();
    const stopTracking = listenForDrag(mods.pointerId, onMove, onEnd);
    window.addEventListener('selectstart', blockNativeSelection, true);
    window.addEventListener('dragstart', blockNativeSelection, true);

    this.draggedEl = el;
    this.dragCleanup = () => {
      stopTracking();
      window.removeEventListener('selectstart', blockNativeSelection, true);
      window.removeEventListener('dragstart', blockNativeSelection, true);
    };
  }

  /** Reordena o elemento selecionado entre irmãos no pai (-1 = antes, +1 = depois). */
  public reorderSelected(delta: -1 | 1): boolean {
    const res = findSiblingReorderIndices(this.selectedElement, delta);
    if (!res || !this.selectedElement) return false;
    this.store.recordReorderInParent(this.selectedElement, res.parent, res.from, res.to);
    const isMap = Boolean(this.store.getRecordForElement(this.selectedElement)?.listContext?.isLikelyListItem);
    this.onToast?.(`${isMap ? 'Reordenado no .map()' : 'Reordenado'} · #${res.from + 1} → #${res.to + 1}`, 'success');
    this.onUpdateUI();
    return true;
  }

  private applyDragOpacity(el: HTMLElement): void {
    if (!this.opacityBackup) {
      const priority =
        typeof el.style.getPropertyPriority === 'function' ? el.style.getPropertyPriority('opacity') : '';
      this.opacityBackup = { el, value: el.style.opacity || '', priority };
    }
    el.style.opacity = '0.55';
  }

  /** Restaura o opacity inline original; sem reorder aplicado não toca no estilo. */
  private restoreDragOpacity(): void {
    const b = this.opacityBackup;
    this.opacityBackup = null;
    if (!b) return;
    if (b.priority && typeof b.el.style.setProperty === 'function') {
      b.el.style.setProperty('opacity', b.value, b.priority);
    } else {
      b.el.style.opacity = b.value;
    }
  }

  /**
   * CANCELA o arraste em andamento (Esc, pointercancel, blur, disable(), troca de seleção ou um novo
   * press sem pointerup): encerra o gesto e REVERTE o nudge gravado durante ele (margens, gap e
   * registros do store voltam ao estado do início do gesto). O reorder só é confirmado em onUp.
   */
  private cancelDrag(): void {
    this.rollbackNudgeSession();
    this.teardownDrag();
  }

  /** Soltar o ponteiro: encerra o gesto mantendo o que foi gravado (nada é revertido). */
  private finishDrag(): void {
    this.nudgeSession = null;
    this.teardownDrag();
  }

  /** Remove listeners, restaura opacity, esconde guias e zera isDragging. */
  private teardownDrag(): void {
    const cleanup = this.dragCleanup;
    this.dragCleanup = null;
    this.draggedEl = null;
    if (cleanup) cleanup();
    this.restoreDragOpacity();
    if (cleanup || this.isDragging) this.hideGuides();
    this.isDragging = false;
  }

  /** Propriedades inline que o nudge pode tocar (a margem, o display automático e o gap do pai). */
  private static readonly NUDGE_ELEMENT_PROPS = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom', 'display'];
  private static readonly NUDGE_PARENT_PROPS = ['gap', 'columnGap', 'rowGap'];

  private static toKebab(prop: string): string {
    return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  }

  /** Marca o início do nudge do gesto (idempotente): profundidade do undo + estilos inline originais. */
  private beginNudgeSession(el: HTMLElement, parent: HTMLElement): void {
    if (this.nudgeSession) return;
    const inline: Array<{ target: HTMLElement; prop: string; value: string; priority: string }> = [];
    const snapshot = (target: HTMLElement, props: string[]) => {
      for (const prop of props) {
        const style = target.style;
        const priority =
          typeof style.getPropertyPriority === 'function' ? style.getPropertyPriority(DragEngine.toKebab(prop)) : '';
        inline.push({ target, prop, value: (style as unknown as CssPropertyBag)[prop] || '', priority: priority || '' });
      }
    };
    snapshot(el, DragEngine.NUDGE_ELEMENT_PROPS);
    snapshot(parent, DragEngine.NUDGE_PARENT_PROPS);
    this.nudgeSession = {
      undoDepth: typeof this.store.getUndoCount === 'function' ? this.store.getUndoCount() : -1,
      inline,
    };
  }

  /**
   * Reverte o nudge do gesto: `store.rollbackToUndoDepth` desfaz e DESCARTA (sem poluir o redo) as
   * entradas gravadas desde o início do gesto; depois restaura os estilos inline capturados (cobre
   * escritas diretas no DOM feitas antes do store gravar).
   */
  private rollbackNudgeSession(): void {
    const session = this.nudgeSession;
    this.nudgeSession = null;
    if (!session) return;

    if (session.undoDepth >= 0 && typeof this.store.rollbackToUndoDepth === 'function') {
      this.store.rollbackToUndoDepth(session.undoDepth);
    }

    for (const { target, prop, value, priority } of session.inline) {
      const style = target.style;
      if (priority && typeof style.setProperty === 'function') {
        style.setProperty(DragEngine.toKebab(prop), value, priority);
      } else {
        (style as unknown as CssPropertyBag)[prop] = value;
      }
    }

    this.onUpdateUI();
  }

  /**
   * Calcula as distâncias em pixels para os 4 lados (Top, Bottom, Left, Right)
   * em relação aos irmãos mais próximos ou bordas do container pai.
   */
  public calculateDistanceGuides(el: HTMLElement, parent: HTMLElement): DistanceGuideMeasurement {
    const elRect = el.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();

    // Fórmulas exatas de fallback para o container pai
    let distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
    let distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));
    let distBottom = Math.max(0, Math.round(parentRect.bottom - elRect.bottom));
    let distRight = Math.max(0, Math.round(parentRect.right - elRect.right));

    let topTarget: 'parent' | 'sibling' = 'parent';
    let bottomTarget: 'parent' | 'sibling' = 'parent';
    let leftTarget: 'parent' | 'sibling' = 'parent';
    let rightTarget: 'parent' | 'sibling' = 'parent';

    let topSibling: HTMLElement | undefined;
    let bottomSibling: HTMLElement | undefined;
    let leftSibling: HTMLElement | undefined;
    let rightSibling: HTMLElement | undefined;

    const siblings = Array.from(parent.children).filter(
      (c): c is HTMLElement =>
        c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root' && c.offsetParent !== null
    );

    // Só vale como "irmão" quem se sobrepõe na projeção do outro eixo; senão a medida é a do pai.
    // 1. Irmão superior mais próximo
    let minTopDist = Infinity;
    for (const sib of siblings) {
      const sibRect = sib.getBoundingClientRect();
      if (sibRect.bottom <= elRect.top + 2) {
        const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
        const d = Math.max(0, Math.round(elRect.top - sibRect.bottom));
        if (overlapX > 0 && d < minTopDist) {
          minTopDist = d;
          distTop = d;
          topTarget = 'sibling';
          topSibling = sib;
        }
      }
    }

    // 2. Irmão inferior mais próximo
    let minBottomDist = Infinity;
    for (const sib of siblings) {
      const sibRect = sib.getBoundingClientRect();
      if (sibRect.top >= elRect.bottom - 2) {
        const overlapX = Math.min(elRect.right, sibRect.right) - Math.max(elRect.left, sibRect.left);
        const d = Math.max(0, Math.round(sibRect.top - elRect.bottom));
        if (overlapX > 0 && d < minBottomDist) {
          minBottomDist = d;
          distBottom = d;
          bottomTarget = 'sibling';
          bottomSibling = sib;
        }
      }
    }

    // 3. Irmão à esquerda mais próximo
    let minLeftDist = Infinity;
    for (const sib of siblings) {
      const sibRect = sib.getBoundingClientRect();
      if (sibRect.right <= elRect.left + 2) {
        const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
        const d = Math.max(0, Math.round(elRect.left - sibRect.right));
        if (overlapY > 0 && d < minLeftDist) {
          minLeftDist = d;
          distLeft = d;
          leftTarget = 'sibling';
          leftSibling = sib;
        }
      }
    }

    // 4. Irmão à direita mais próximo
    let minRightDist = Infinity;
    for (const sib of siblings) {
      const sibRect = sib.getBoundingClientRect();
      if (sibRect.left >= elRect.right - 2) {
        const overlapY = Math.min(elRect.bottom, sibRect.bottom) - Math.max(elRect.top, sibRect.top);
        const d = Math.max(0, Math.round(sibRect.left - elRect.right));
        if (overlapY > 0 && d < minRightDist) {
          minRightDist = d;
          distRight = d;
          rightTarget = 'sibling';
          rightSibling = sib;
        }
      }
    }

    return {
      distTop,
      distBottom,
      distLeft,
      distRight,
      topTarget,
      bottomTarget,
      leftTarget,
      rightTarget,
      topSibling,
      bottomSibling,
      leftSibling,
      rightSibling,
    };
  }

  /**
   * Desenha as linhas vermelhas tracejadas estilo Figma mostrando a distância em pixels
   * para os 4 lados (Top, Bottom, Left, Right) em relação ao container pai ou irmãos adjacentes.
   */
  public renderFigmaDistanceGuides(el: HTMLElement, parent: HTMLElement): void {
    const elRect = el.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    const meas = this.calculateDistanceGuides(el, parent);

    // 1. Top Guide
    if (meas.distTop > 0) {
      this.distanceGuideTop.style.display = 'block';
      const startY =
        meas.topTarget === 'sibling' && meas.topSibling
          ? meas.topSibling.getBoundingClientRect().bottom
          : parentRect.top;
      this.distanceGuideTop.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
      this.distanceGuideTop.style.top = `${Math.round(startY)}px`;
      this.distanceGuideTop.style.height = `${meas.distTop}px`;
      this.distanceLabelTop.textContent = `${meas.distTop}px`;
      this.distanceGuideTop.title =
        meas.topTarget === 'sibling'
          ? 'Distância para irmão acima'
          : 'Distância para container pai (topo)';
    } else {
      this.distanceGuideTop.style.display = 'none';
    }

    // 2. Bottom Guide
    if (meas.distBottom > 0) {
      this.distanceGuideBottom.style.display = 'block';
      this.distanceGuideBottom.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
      this.distanceGuideBottom.style.top = `${Math.round(elRect.bottom)}px`;
      this.distanceGuideBottom.style.height = `${meas.distBottom}px`;
      this.distanceLabelBottom.textContent = `${meas.distBottom}px`;
      this.distanceGuideBottom.title =
        meas.bottomTarget === 'sibling'
          ? 'Distância para irmão abaixo'
          : 'Distância para container pai (base)';
    } else {
      this.distanceGuideBottom.style.display = 'none';
    }

    // 3. Left Guide
    if (meas.distLeft > 0) {
      this.distanceGuideLeft.style.display = 'block';
      const startX =
        meas.leftTarget === 'sibling' && meas.leftSibling
          ? meas.leftSibling.getBoundingClientRect().right
          : parentRect.left;
      this.distanceGuideLeft.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
      this.distanceGuideLeft.style.left = `${Math.round(startX)}px`;
      this.distanceGuideLeft.style.width = `${meas.distLeft}px`;
      this.distanceLabelLeft.textContent = `${meas.distLeft}px`;
      this.distanceGuideLeft.title =
        meas.leftTarget === 'sibling'
          ? 'Distância para irmão à esquerda'
          : 'Distância para container pai (esquerda)';
    } else {
      this.distanceGuideLeft.style.display = 'none';
    }

    // 4. Right Guide
    if (meas.distRight > 0) {
      this.distanceGuideRight.style.display = 'block';
      this.distanceGuideRight.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
      this.distanceGuideRight.style.left = `${Math.round(elRect.right)}px`;
      this.distanceGuideRight.style.width = `${meas.distRight}px`;
      this.distanceLabelRight.textContent = `${meas.distRight}px`;
      this.distanceGuideRight.title =
        meas.rightTarget === 'sibling'
          ? 'Distância para irmão à direita'
          : 'Distância para container pai (direita)';
    } else {
      this.distanceGuideRight.style.display = 'none';
    }

    // 5. Highlight no irmão medido
    const primarySibling =
      meas.leftSibling || meas.rightSibling || meas.topSibling || meas.bottomSibling;
    if (primarySibling) {
      const sRect = primarySibling.getBoundingClientRect();
      this.siblingHighlightEl.style.display = 'block';
      this.siblingHighlightEl.style.top = `${Math.round(sRect.top)}px`;
      this.siblingHighlightEl.style.left = `${Math.round(sRect.left)}px`;
      this.siblingHighlightEl.style.width = `${Math.round(sRect.width)}px`;
      this.siblingHighlightEl.style.height = `${Math.round(sRect.height)}px`;
    } else {
      this.siblingHighlightEl.style.display = 'none';
    }
  }
}
