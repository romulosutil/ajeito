/**
 * Ajeito — Smart Drag & Drop Engine & Réguas de Distância Estilo Figma (Demanda 6 — Pós-MVP)
 * Permite arrastar qualquer elemento selecionado para:
 * 1. Reordenar entre irmãos (Flex / Grid / Stack) com indicador luminoso de drop (Drop Line).
 * 2. Ajustar espaçamento/margem (Nudge Drag segurando Alt ou em containers livres) exibindo
 *    réguas vermelhas estilo Figma com a distância em pixels para o container pai / irmão.
 */

import { SessionStore } from '../core/session-store';
import { EventShield } from '../core/event-shield';

export class DragEngine {
  private overlayLayer: HTMLElement;
  private store: SessionStore;
  private onUpdateUI: () => void;

  private dropIndicatorEl: HTMLElement;
  private distanceGuideH: HTMLElement;
  private distanceGuideV: HTMLElement;
  private distanceLabelH: HTMLElement;
  private distanceLabelV: HTMLElement;

  private selectedElement: HTMLElement | null = null;
  private enabled = false;
  private isDragging = false;

  private boundMouseDown: (e: MouseEvent) => void;

  constructor(overlayLayer: HTMLElement, store: SessionStore, onUpdateUI: () => void) {
    this.overlayLayer = overlayLayer;
    this.store = store;
    this.onUpdateUI = onUpdateUI;

    // 1. Indicador Azul de Drop para Reordenação Flex/Grid
    this.dropIndicatorEl = document.createElement('div');
    this.dropIndicatorEl.className = 'ajeito-drop-line';
    this.overlayLayer.appendChild(this.dropIndicatorEl);

    // 2. Réguas Vermelhas de Distância Estilo Figma (Horizontal e Vertical)
    this.distanceGuideH = document.createElement('div');
    this.distanceGuideH.className = 'ajeito-distance-guide ajeito-distance-guide--h';
    this.distanceLabelH = document.createElement('span');
    this.distanceLabelH.className = 'ajeito-distance-label';
    this.distanceGuideH.appendChild(this.distanceLabelH);
    this.overlayLayer.appendChild(this.distanceGuideH);

    this.distanceGuideV = document.createElement('div');
    this.distanceGuideV.className = 'ajeito-distance-guide ajeito-distance-guide--v';
    this.distanceLabelV = document.createElement('span');
    this.distanceLabelV.className = 'ajeito-distance-label';
    this.distanceGuideV.appendChild(this.distanceLabelV);
    this.overlayLayer.appendChild(this.distanceGuideV);

    this.boundMouseDown = this.handleMouseDown.bind(this);
  }

  public enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    window.addEventListener('mousedown', this.boundMouseDown, true);
  }

  public disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    window.removeEventListener('mousedown', this.boundMouseDown, true);
    this.hideGuides();
  }

  public setSelectedElement(el: HTMLElement | null): void {
    this.selectedElement = el;
    if (!el) this.hideGuides();
  }

  private hideGuides(): void {
    this.dropIndicatorEl.style.display = 'none';
    this.distanceGuideH.style.display = 'none';
    this.distanceGuideV.style.display = 'none';
  }

  private handleMouseDown(e: MouseEvent): void {
    if (!this.enabled || e.button !== 0 || !this.selectedElement) return;
    if (EventShield.isEventInsideAjeitoUI(e)) return;

    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || (!this.selectedElement.contains(target) && target !== this.selectedElement)) {
      return;
    }

    const el = this.selectedElement;
    const parent = el.parentElement;
    if (!parent || parent === document.body) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const computed = window.getComputedStyle(el);
    const startMarginTop = parseFloat(computed.marginTop || '0') || 0;
    const startMarginLeft = parseFloat(computed.marginLeft || '0') || 0;

    const siblings = Array.from(parent.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
    );
    const initialIndex = siblings.indexOf(el);
    let candidateTargetIndex = initialIndex;
    let hasMovedThreshold = false;

    const onMove = (moveEvt: MouseEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      if (!hasMovedThreshold && Math.hypot(dx, dy) < 6) {
        return;
      }
      hasMovedThreshold = true;
      this.isDragging = true;

      // Modo A: Se o usuário segurar Alt (ou não tiver irmãos para reordenar), faz Nudge de espaçamento com réguas vermelhas estilo Figma
      if (moveEvt.altKey || siblings.length < 2) {
        this.dropIndicatorEl.style.display = 'none';
        const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
        const snap = (v: number) => (isExact ? Math.round(v) : Math.round(v / 4) * 4);

        const nextMt = snap(startMarginTop + dy);
        const nextMl = snap(startMarginLeft + dx);

        this.store.recordStyleChange(el, 'marginTop', `${nextMt}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isExact,
        });
        this.store.recordStyleChange(el, 'marginLeft', `${nextMl}px`, {
          actionType: 'drag-nudged',
          exactValueRequested: isExact,
        });
        this.store.recordNudgeOffset(el, nextMl - startMarginLeft, nextMt - startMarginTop, isExact);

        this.renderFigmaDistanceGuides(el, parent);
        this.onUpdateUI();
        return;
      }

      // Modo B: Smart Reorder entre irmãos em Flex/Grid/Stack
      this.distanceGuideH.style.display = 'none';
      this.distanceGuideV.style.display = 'none';
      el.style.opacity = '0.55';

      const parentComputed = window.getComputedStyle(parent);
      const isRow =
        parentComputed.display.includes(' grid') ||
        (parentComputed.display.includes('flex') && !parentComputed.flexDirection.startsWith('column'));

      let closestIdx = initialIndex;
      let minDistance = Infinity;
      let indicatorRect: DOMRect | null = null;
      let placeAfter = false;

      siblings.forEach((sib, idx) => {
        const r = sib.getBoundingClientRect();
        const centerX = r.left + r.width / 2;
        const centerY = r.top + r.height / 2;
        const dist = Math.hypot(moveEvt.clientX - centerX, moveEvt.clientY - centerY);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
          indicatorRect = r;
          placeAfter = isRow ? moveEvt.clientX > centerX : moveEvt.clientY > centerY;
        }
      });

      candidateTargetIndex = closestIdx;
      if (indicatorRect) {
        const r = indicatorRect as DOMRect;
        this.dropIndicatorEl.style.display = 'block';
        if (isRow) {
          this.dropIndicatorEl.style.width = '3px';
          this.dropIndicatorEl.style.height = `${r.height}px`;
          this.dropIndicatorEl.style.top = `${r.top}px`;
          this.dropIndicatorEl.style.left = `${placeAfter ? r.right + 2 : r.left - 4}px`;
        } else {
          this.dropIndicatorEl.style.height = '3px';
          this.dropIndicatorEl.style.width = `${r.width}px`;
          this.dropIndicatorEl.style.left = `${r.left}px`;
          this.dropIndicatorEl.style.top = `${placeAfter ? r.bottom + 2 : r.top - 4}px`;
        }
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);

      if (this.isDragging) {
        el.style.opacity = '';
        this.hideGuides();

        if (candidateTargetIndex !== initialIndex && candidateTargetIndex >= 0) {
          this.store.recordReorderInParent(el, parent, initialIndex, candidateTargetIndex);
          this.onUpdateUI();
        }
        this.isDragging = false;
      }
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  /**
   * Desenha as linhas vermelhas tracejadas estilo Figma mostrando a distância em pixels
   * entre o elemento sendo movido e as bordas do container pai.
   */
  private renderFigmaDistanceGuides(el: HTMLElement, parent: HTMLElement): void {
    const elRect = el.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();

    const distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
    const distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));

    if (distTop > 0) {
      this.distanceGuideV.style.display = 'block';
      this.distanceGuideV.style.left = `${Math.round(elRect.left + elRect.width / 2)}px`;
      this.distanceGuideV.style.top = `${Math.round(parentRect.top)}px`;
      this.distanceGuideV.style.height = `${distTop}px`;
      this.distanceLabelV.textContent = `${distTop}px`;
    } else {
      this.distanceGuideV.style.display = 'none';
    }

    if (distLeft > 0) {
      this.distanceGuideH.style.display = 'block';
      this.distanceGuideH.style.top = `${Math.round(elRect.top + elRect.height / 2)}px`;
      this.distanceGuideH.style.left = `${Math.round(parentRect.left)}px`;
      this.distanceGuideH.style.width = `${distLeft}px`;
      this.distanceLabelH.textContent = `${distLeft}px`;
    } else {
      this.distanceGuideH.style.display = 'none';
    }
  }
}