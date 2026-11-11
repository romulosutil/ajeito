/**
 * Ajeito — Gizmo Handles Internos (Demanda 5 — Pós-MVP: Figma Canvas Pro)
 * Renderiza dentro da caixa do elemento selecionado:
 * 1. 4 Alças Circulares Internas de Border Radius (nos cantos internos, puxando na diagonal).
 * 2. 4 Barras Internas Violetas de Padding (top, right, bottom, left) com overlay sombreado
 *    mostrando a área real de respiro interno durante o arraste.
 */

import { SessionStore } from '../core/session-store';

type CornerPos = 'nw' | 'ne' | 'se' | 'sw';
type PaddingSide = 'top' | 'right' | 'bottom' | 'left';

const TAILWIND_RADIUS_MAP: Record<number, string> = {
  0: 'rounded-none',
  2: 'rounded-sm',
  4: 'rounded',
  6: 'rounded-md',
  8: 'rounded-lg',
  12: 'rounded-xl',
  16: 'rounded-2xl',
  24: 'rounded-3xl',
  9999: 'rounded-full',
};

export class GizmoHandles {
  private overlayLayer: HTMLElement;
  private store: SessionStore;
  private onAfterChange: () => void;

  private containerEl: HTMLElement;
  private paddingShadeEl: HTMLElement;
  private tooltipPill: HTMLElement;

  private radiusDots: Record<CornerPos, HTMLElement>;
  private paddingBars: Record<PaddingSide, HTMLElement>;

  private selectedElement: HTMLElement | null = null;
  private isDraggingGizmo = false;

  constructor(overlayLayer: HTMLElement, store: SessionStore, onAfterChange: () => void) {
    this.overlayLayer = overlayLayer;
    this.store = store;
    this.onAfterChange = onAfterChange;

    this.containerEl = document.createElement('div');
    this.containerEl.className = 'ajeito-gizmo-layer';

    this.paddingShadeEl = document.createElement('div');
    this.paddingShadeEl.className = 'ajeito-padding-shade';
    this.containerEl.appendChild(this.paddingShadeEl);

    this.tooltipPill = document.createElement('div');
    this.tooltipPill.className = 'ajeito-gizmo-pill';
    this.containerEl.appendChild(this.tooltipPill);

    this.radiusDots = {
      nw: this.createRadiusDot('nw'),
      ne: this.createRadiusDot('ne'),
      se: this.createRadiusDot('se'),
      sw: this.createRadiusDot('sw'),
    };

    this.paddingBars = {
      top: this.createPaddingBar('top'),
      right: this.createPaddingBar('right'),
      bottom: this.createPaddingBar('bottom'),
      left: this.createPaddingBar('left'),
    };

    this.overlayLayer.appendChild(this.containerEl);
  }

  public setSelectedElement(el: HTMLElement | null): void {
    this.selectedElement = el;
    this.syncPositions();
  }

  public syncPositions(): void {
    const el = this.selectedElement;
    if (!el || !document.body.contains(el)) {
      this.containerEl.style.display = 'none';
      return;
    }

    const rect = el.getBoundingClientRect();
    // Só exibe alças internas de radius e padding se o elemento tiver tamanho suficiente (>= 44x32)
    if (rect.width < 44 || rect.height < 32) {
      this.containerEl.style.display = 'none';
      return;
    }

    this.containerEl.style.display = 'block';
    this.containerEl.style.top = `${rect.top}px`;
    this.containerEl.style.left = `${rect.left}px`;
    this.containerEl.style.width = `${rect.width}px`;
    this.containerEl.style.height = `${rect.height}px`;

    const computed = window.getComputedStyle(el);
    const radiusPx = Math.min(
      Math.round(parseFloat(computed.borderRadius || '0') || 0),
      Math.floor(Math.min(rect.width, rect.height) / 2)
    );
    const inset = Math.max(8, Math.min(24, radiusPx + 8));

    // Posiciona as 4 bolinhas internas de Border Radius
    this.positionDot(this.radiusDots.nw, inset, inset);
    this.positionDot(this.radiusDots.ne, rect.width - inset, inset);
    this.positionDot(this.radiusDots.se, rect.width - inset, rect.height - inset);
    this.positionDot(this.radiusDots.sw, inset, rect.height - inset);

    // Posiciona as 4 barras internas de Padding
    const pt = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingTop || '0') || 6));
    const pr = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingRight || '0') || 6));
    const pb = Math.max(4, Math.min(rect.height / 2 - 4, parseFloat(computed.paddingBottom || '0') || 6));
    const pl = Math.max(4, Math.min(rect.width / 2 - 4, parseFloat(computed.paddingLeft || '0') || 6));

    Object.assign(this.paddingBars.top.style, {
      top: `${Math.round(pt)}px`,
      left: '50%',
      transform: 'translateX(-50%)',
    });
    Object.assign(this.paddingBars.bottom.style, {
      bottom: `${Math.round(pb)}px`,
      left: '50%',
      transform: 'translateX(-50%)',
    });
    Object.assign(this.paddingBars.left.style, {
      left: `${Math.round(pl)}px`,
      top: '50%',
      transform: 'translateY(-50%)',
    });
    Object.assign(this.paddingBars.right.style, {
      right: `${Math.round(pr)}px`,
      top: '50%',
      transform: 'translateY(-50%)',
    });
  }

  private positionDot(dot: HTMLElement, x: number, y: number): void {
    dot.style.left = `${Math.round(x - 4.5)}px`;
    dot.style.top = `${Math.round(y - 4.5)}px`;
  }

  private createRadiusDot(corner: CornerPos): HTMLElement {
    const dot = document.createElement('div');
    dot.className = `ajeito-radius-dot ajeito-radius-dot--${corner}`;
    dot.title = 'Arraste para ajustar o Border Radius (Shift = valor exato)';
    dot.addEventListener('mousedown', (e) => this.startRadiusDrag(e, corner));
    this.containerEl.appendChild(dot);
    return dot;
  }

  private createPaddingBar(side: PaddingSide): HTMLElement {
    const bar = document.createElement('div');
    const isHorizontal = side === 'top' || side === 'bottom';
    bar.className = `ajeito-padding-bar ajeito-padding-bar--${isHorizontal ? 'h' : 'v'}`;
    bar.title = `Arraste para ajustar padding-${side} (Alt = simétrico, Shift = livre)`;
    bar.addEventListener('mousedown', (e) => this.startPaddingDrag(e, side));
    this.containerEl.appendChild(bar);
    return bar;
  }

  private startRadiusDrag(e: MouseEvent, corner: CornerPos): void {
    const el = this.selectedElement;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();

    this.isDraggingGizmo = true;
    const startX = e.clientX;
    const startY = e.clientY;
    const computed = window.getComputedStyle(el);
    const startRadius = parseFloat(computed.borderRadius || '0') || 0;

    this.tooltipPill.style.display = 'block';

    const onMove = (moveEvt: MouseEvent) => {
      const dx = (moveEvt.clientX - startX) * (corner.includes('w') ? 1 : -1);
      const dy = (moveEvt.clientY - startY) * (corner.includes('n') ? 1 : -1);
      const delta = Math.round((dx + dy) / 2);

      const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
      let nextRadius = Math.max(0, Math.round(startRadius + delta));
      if (!isExact) {
        // Snap nos degraus clássicos de radius (0, 2, 4, 6, 8, 12, 16, 24, 32)
        nextRadius = Math.round(nextRadius / 2) * 2;
      }

      const twIntent =
        TAILWIND_RADIUS_MAP[nextRadius] ||
        (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);

      this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
        actionType: 'corner-radius-dragged',
        exactValueRequested: isExact,
        tailwindIntent: twIntent,
      });

      this.tooltipPill.textContent = `Radius: ${nextRadius}px (${twIntent})`;
      this.syncPositions();
      this.onAfterChange();
    };

    const onUp = () => {
      this.isDraggingGizmo = false;
      this.tooltipPill.style.display = 'none';
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  private startPaddingDrag(e: MouseEvent, side: PaddingSide): void {
    const el = this.selectedElement;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();

    this.isDraggingGizmo = true;
    const startX = e.clientX;
    const startY = e.clientY;
    const computed = window.getComputedStyle(el);

    const propMap: Record<PaddingSide, string> = {
      top: 'paddingTop',
      right: 'paddingRight',
      bottom: 'paddingBottom',
      left: 'paddingLeft',
    };
    const startVal = parseFloat((computed as any)[propMap[side]] || '0') || 0;

    this.paddingShadeEl.style.display = 'block';
    this.tooltipPill.style.display = 'block';

    const onMove = (moveEvt: MouseEvent) => {
      let delta = 0;
      if (side === 'top') delta = moveEvt.clientY - startY;
      else if (side === 'bottom') delta = startY - moveEvt.clientY;
      else if (side === 'left') delta = moveEvt.clientX - startX;
      else if (side === 'right') delta = startX - moveEvt.clientX;

      const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
      let nextPad = Math.max(0, Math.round(startVal + delta));
      if (!isExact) {
        nextPad = Math.round(nextPad / 4) * 4;
      }

      const scaleUnit = nextPad / 4;
      const prefix =
        moveEvt.altKey
          ? side === 'top' || side === 'bottom'
            ? 'py'
            : 'px'
          : { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];

      const twIntent = Number.isInteger(scaleUnit)
        ? `${prefix}-${scaleUnit}`
        : `${prefix}-[${nextPad}px]`;

      this.store.recordStyleChange(el, propMap[side], `${nextPad}px`, {
        actionType: 'padding-dragged',
        exactValueRequested: isExact,
        tailwindIntent: twIntent,
      });

      // Se segurar Alt, aplica simetricamente no lado oposto (ex: py-* ou px-*)
      if (moveEvt.altKey) {
        const opposite: Record<PaddingSide, PaddingSide> = {
          top: 'bottom',
          bottom: 'top',
          left: 'right',
          right: 'left',
        };
        this.store.recordStyleChange(el, propMap[opposite[side]], `${nextPad}px`, {
          actionType: 'padding-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });
      }

      const updatedComputed = window.getComputedStyle(el);
      this.paddingShadeEl.style.borderTopWidth = updatedComputed.paddingTop;
      this.paddingShadeEl.style.borderRightWidth = updatedComputed.paddingRight;
      this.paddingShadeEl.style.borderBottomWidth = updatedComputed.paddingBottom;
      this.paddingShadeEl.style.borderLeftWidth = updatedComputed.paddingLeft;

      this.tooltipPill.textContent = `Padding (${side}): ${nextPad}px (${twIntent})`;
      this.syncPositions();
      this.onAfterChange();
    };

    const onUp = () => {
      this.isDraggingGizmo = false;
      this.paddingShadeEl.style.display = 'none';
      this.tooltipPill.style.display = 'none';
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }
}