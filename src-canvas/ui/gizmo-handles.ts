/**
 * Ajeito — Gizmo Handles Internos (Demanda 5 — Pós-MVP: Figma Canvas Pro)
 * Renderiza dentro da caixa do elemento selecionado:
 * 1. 4 Alças Circulares Internas de Border Radius (nos cantos internos, puxando na diagonal).
 * 2. 4 Barras Internas Violetas de Padding (top, right, bottom, left) com overlay sombreado
 *    mostrando a área real de respiro interno durante o arraste.
 */

import type { CssPropertyBag } from '../types/schema';
import { listenForDrag, type DragStartEvent } from '../core/drag-input';
import {
  bindAccessibleSliderHandle,
  createDebouncedAnnouncer,
  updateAccessibleSliderValue,
} from '../core/accessible-handle';
import { SessionStore } from '../core/session-store';

export type CornerPos = 'nw' | 'ne' | 'se' | 'sw';
export type PaddingSide = 'top' | 'right' | 'bottom' | 'left';

export type CornerCssProp =
  | 'borderTopLeftRadius'
  | 'borderTopRightRadius'
  | 'borderBottomRightRadius'
  | 'borderBottomLeftRadius';

export interface CornerConfig {
  cssProp: CornerCssProp;
  twPrefix: string;
  label: string;
}

export const CORNER_CONFIGS: Record<CornerPos, CornerConfig> = {
  nw: { cssProp: 'borderTopLeftRadius', twPrefix: 'rounded-tl', label: 'sup. esq.' },
  ne: { cssProp: 'borderTopRightRadius', twPrefix: 'rounded-tr', label: 'sup. dir.' },
  se: { cssProp: 'borderBottomRightRadius', twPrefix: 'rounded-br', label: 'inf. dir.' },
  sw: { cssProp: 'borderBottomLeftRadius', twPrefix: 'rounded-bl', label: 'inf. esq.' },
};

/** Rótulos pt-BR dos lados de padding (tooltips e pílula de valor). */
const PADDING_SIDE_LABELS: Record<'top' | 'right' | 'bottom' | 'left', string> = {
  top: 'superior',
  right: 'direita',
  bottom: 'inferior',
  left: 'esquerda',
};

export const TAILWIND_RADIUS_MAP: Record<number, string> = {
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

export function getCornerTailwindIntent(twPrefix: string, px: number): string {
  const map: Record<number, string> = {
    0: `${twPrefix}-none`,
    2: `${twPrefix}-sm`,
    4: `${twPrefix}`,
    6: `${twPrefix}-md`,
    8: `${twPrefix}-lg`,
    12: `${twPrefix}-xl`,
    16: `${twPrefix}-2xl`,
    24: `${twPrefix}-3xl`,
  };
  if (px >= 48 || px >= 9990) return `${twPrefix}-full`;
  if (map[px]) return map[px];
  return `${twPrefix}-[${px}px]`;
}

/**
 * Lê um border-radius computado em px. O computed preserva porcentagem (`50%` em avatares/pílulas):
 * `parseFloat('50%')` daria 50px mesmo num elemento de 200px (raio real = 100px). Porcentagem é
 * resolvida contra o menor lado da caixa (o raio efetivo é limitado a metade dele de qualquer forma).
 */
function parseRadiusPx(raw: string | null | undefined, rect: { width: number; height: number }): number {
  const token = String(raw || '0').trim().split(/\s+/)[0];
  const n = parseFloat(token) || 0;
  if (token.endsWith('%')) return (n / 100) * Math.min(rect.width, rect.height);
  return n;
}

/** Degraus clássicos de radius do modo "Encaixar no grid" (acima de 32px, múltiplos de 8). */
const RADIUS_SNAP_STEPS = [0, 2, 4, 6, 8, 12, 16, 24, 32];

function snapRadiusToScale(px: number): number {
  if (px > 32) return Math.round(px / 8) * 8;
  let best = RADIUS_SNAP_STEPS[0];
  for (const step of RADIUS_SNAP_STEPS) {
    if (Math.abs(step - px) < Math.abs(best - px)) best = step;
  }
  return best;
}

export class GizmoHandles {
  private overlayLayer: HTMLElement;
  private store: SessionStore;
  private onAfterChange: () => void;
  private announce: (message: string) => void;
  private tooltipTimer: ReturnType<typeof setTimeout> | null = null;

  private containerEl: HTMLElement;
  private paddingShadeEl: HTMLElement;
  private tooltipPill: HTMLElement;

  private radiusDots: Record<CornerPos, HTMLElement>;
  private paddingBars: Record<PaddingSide, HTMLElement>;

  private selectedElement: HTMLElement | null = null;
  private isDraggingGizmo = false;

  constructor(
    overlayLayer: HTMLElement,
    store: SessionStore,
    onAfterChange: () => void,
    onAnnounce?: (message: string) => void,
  ) {
    this.overlayLayer = overlayLayer;
    this.store = store;
    this.onAfterChange = onAfterChange;
    this.announce = createDebouncedAnnouncer(onAnnounce);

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

    let syncPending = false;
    const scheduleSync = () => {
      if (!this.selectedElement || syncPending) return;
      syncPending = true;
      requestAnimationFrame(() => {
        syncPending = false;
        this.syncPositions();
      });
    };
    // A captura inclui a rolagem de contêineres internos.
    window.addEventListener('scroll', scheduleSync, { capture: true, passive: true });
    window.addEventListener('resize', scheduleSync);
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

    // Guarda de overflow-hidden / clipping: se o elemento estiver totalmente fora de um container ancestral
    // com overflow: hidden / auto / scroll / clip, oculta o container de alças
    const clipParent = this.findClippingAncestor(el);
    let parentRect: DOMRect | null = null;
    if (clipParent) {
      parentRect = clipParent.getBoundingClientRect();
      if (
        rect.bottom <= parentRect.top ||
        rect.top >= parentRect.bottom ||
        rect.right <= parentRect.left ||
        rect.left >= parentRect.right
      ) {
        this.containerEl.style.display = 'none';
        return;
      }
    }

    this.containerEl.style.display = 'block';
    this.containerEl.style.top = `${rect.top}px`;
    this.containerEl.style.left = `${rect.left}px`;
    this.containerEl.style.width = `${rect.width}px`;
    this.containerEl.style.height = `${rect.height}px`;

    const computed = window.getComputedStyle(el);

    const maxRadius = Math.floor(Math.min(rect.width, rect.height) / 2);
    const getCornerRadius = (corner: CornerPos) => {
      const cfg = CORNER_CONFIGS[corner];
      const val = parseRadiusPx((computed as unknown as CssPropertyBag)[cfg.cssProp] || computed.borderRadius, rect);
      return Math.min(Math.round(val), maxRadius);
    };

    const rNW = getCornerRadius('nw');
    const rNE = getCornerRadius('ne');
    const rSE = getCornerRadius('se');
    const rSW = getCornerRadius('sw');

    // Desacoplamento de cantos: calcula insets individuais para cada canto
    const maxInset = Math.max(8, Math.floor(Math.min(rect.width, rect.height) / 2) - 2);
    const insetNW = Math.max(8, Math.min(maxInset, rNW + 8));
    const insetNE = Math.max(8, Math.min(maxInset, rNE + 8));
    const insetSE = Math.max(8, Math.min(maxInset, rSE + 8));
    const insetSW = Math.max(8, Math.min(maxInset, rSW + 8));

    // Posiciona as 4 bolinhas internas de Border Radius
    this.positionDot(this.radiusDots.nw, insetNW, insetNW);
    this.positionDot(this.radiusDots.ne, rect.width - insetNE, insetNE);
    this.positionDot(this.radiusDots.se, rect.width - insetSE, rect.height - insetSE);
    this.positionDot(this.radiusDots.sw, insetSW, rect.height - insetSW);

    // Guarda de overflow-hidden das alças: oculta dots específicos que caírem fora do clipping do pai
    if (parentRect) {
      this.guardDotOverflow(this.radiusDots.nw, rect.left + insetNW, rect.top + insetNW, parentRect);
      this.guardDotOverflow(this.radiusDots.ne, rect.left + rect.width - insetNE, rect.top + insetNE, parentRect);
      this.guardDotOverflow(this.radiusDots.se, rect.left + rect.width - insetSE, rect.top + rect.height - insetSE, parentRect);
      this.guardDotOverflow(this.radiusDots.sw, rect.left + insetSW, rect.top + rect.height - insetSW, parentRect);
    } else {
      this.radiusDots.nw.style.display = 'block';
      this.radiusDots.ne.style.display = 'block';
      this.radiusDots.se.style.display = 'block';
      this.radiusDots.sw.style.display = 'block';
    }

    // Sinaliza visualmente se há cantos desacoplados
    const isDecoupled = !(rNW === rNE && rNE === rSE && rSE === rSW);
    this.radiusDots.nw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNW !== rNE);
    this.radiusDots.ne.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rNE !== rSE);
    this.radiusDots.se.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSE !== rSW);
    this.radiusDots.sw.classList.toggle('ajeito-radius-dot--decoupled', isDecoupled && rSW !== rNW);

    // Atualiza valores ARIA dos 4 dots de raio sem recriar os nós DOM
    updateAccessibleSliderValue(this.radiusDots.nw, rNW, `${rNW}px`, maxRadius, 0);
    updateAccessibleSliderValue(this.radiusDots.ne, rNE, `${rNE}px`, maxRadius, 0);
    updateAccessibleSliderValue(this.radiusDots.se, rSE, `${rSE}px`, maxRadius, 0);
    updateAccessibleSliderValue(this.radiusDots.sw, rSW, `${rSW}px`, maxRadius, 0);

    // Posiciona as 4 barras internas de Padding
    const rawPt = Math.round(parseFloat(computed.paddingTop || '0') || 0);
    const rawPr = Math.round(parseFloat(computed.paddingRight || '0') || 0);
    const rawPb = Math.round(parseFloat(computed.paddingBottom || '0') || 0);
    const rawPl = Math.round(parseFloat(computed.paddingLeft || '0') || 0);
    const pt = Math.max(4, Math.min(rect.height / 2 - 4, rawPt || 6));
    const pr = Math.max(4, Math.min(rect.width / 2 - 4, rawPr || 6));
    const pb = Math.max(4, Math.min(rect.height / 2 - 4, rawPb || 6));
    const pl = Math.max(4, Math.min(rect.width / 2 - 4, rawPl || 6));

    updateAccessibleSliderValue(this.paddingBars.top, rawPt, `${rawPt}px`, Math.max(0, Math.round(rect.height)), 0);
    updateAccessibleSliderValue(this.paddingBars.right, rawPr, `${rawPr}px`, Math.max(0, Math.round(rect.width)), 0);
    updateAccessibleSliderValue(this.paddingBars.bottom, rawPb, `${rawPb}px`, Math.max(0, Math.round(rect.height)), 0);
    updateAccessibleSliderValue(this.paddingBars.left, rawPl, `${rawPl}px`, Math.max(0, Math.round(rect.width)), 0);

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

  private findClippingAncestor(el: HTMLElement): HTMLElement | null {
    let parent = el.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        try {
          const style = window.getComputedStyle(parent);
          const overflow = (style.overflow || '') + (style.overflowX || '') + (style.overflowY || '');
          if (/(hidden|auto|scroll|clip)/.test(overflow)) {
            return parent;
          }
        } catch {}
      }
      parent = parent.parentElement;
    }
    return null;
  }

  private guardDotOverflow(dot: HTMLElement, dotAbsX: number, dotAbsY: number, parentRect: DOMRect): void {
    if (
      dotAbsX < parentRect.left ||
      dotAbsX > parentRect.right ||
      dotAbsY < parentRect.top ||
      dotAbsY > parentRect.bottom
    ) {
      dot.style.display = 'none';
    } else {
      dot.style.display = 'block';
    }
  }

  private positionDot(dot: HTMLElement, x: number, y: number): void {
    dot.style.left = `${Math.round(x - 4.5)}px`;
    dot.style.top = `${Math.round(y - 4.5)}px`;
  }

  private createRadiusDot(corner: CornerPos): HTMLElement {
    const dot = document.createElement('div');
    dot.className = `ajeito-radius-dot ajeito-radius-dot--${corner}`;
    dot.dataset.corner = corner;
    const cfg = CORNER_CONFIGS[corner];
    dot.title = `Raio ${cfg.label} · arraste ou use as setas (Alt: só este canto · Shift: 1px)`;
    bindAccessibleSliderHandle(dot, {
      label: `Raio do canto ${cfg.label}`,
      min: 0,
      max: 9999,
      value: 0,
      valueText: '0px',
      onDragStart: (e) => this.startRadiusDrag(e, corner),
      onStep: (delta, event) => this.handleRadiusKeyStep(corner, delta, event),
    });
    this.containerEl.appendChild(dot);
    return dot;
  }

  private createPaddingBar(side: PaddingSide): HTMLElement {
    const bar = document.createElement('div');
    const isHorizontal = side === 'top' || side === 'bottom';
    bar.className = `ajeito-padding-bar ajeito-padding-bar--${isHorizontal ? 'h' : 'v'}`;
    bar.dataset.side = side;
    bar.title = `Padding ${PADDING_SIDE_LABELS[side]} · arraste ou use as setas (Alt: simétrico · Alt+Shift: 4 lados · Shift: 1px)`;
    bindAccessibleSliderHandle(bar, {
      label: `Padding ${PADDING_SIDE_LABELS[side]}`,
      min: 0,
      max: 9999,
      value: 0,
      valueText: '0px',
      orientation: isHorizontal ? 'vertical' : 'horizontal',
      onDragStart: (e) => this.startPaddingDrag(e, side),
      onStep: (delta, event) => this.handlePaddingKeyStep(side, delta, event),
    });
    this.containerEl.appendChild(bar);
    return bar;
  }

  private showTransientTooltip(text: string, guarded = false): void {
    this.tooltipPill.textContent = text;
    this.tooltipPill.classList.toggle('ajeito-gizmo-pill--guarded', guarded);
    this.tooltipPill.style.display = 'block';
    if (this.tooltipTimer !== null) clearTimeout(this.tooltipTimer);
    this.tooltipTimer = setTimeout(() => {
      this.tooltipTimer = null;
      if (!this.isDraggingGizmo) {
        this.tooltipPill.style.display = 'none';
        this.tooltipPill.classList.remove('ajeito-gizmo-pill--guarded');
      }
    }, 1400);
  }

  private stepRadiusOnScale(current: number, delta: -1 | 1): number {
    if (delta > 0) {
      for (const step of RADIUS_SNAP_STEPS) {
        if (step > current) return step;
      }
      return Math.ceil((current + 1) / 8) * 8;
    }
    if (current > 32) {
      return Math.max(32, Math.floor((current - 1) / 8) * 8);
    }
    for (let i = RADIUS_SNAP_STEPS.length - 1; i >= 0; i--) {
      if (RADIUS_SNAP_STEPS[i] < current) return RADIUS_SNAP_STEPS[i];
    }
    return 0;
  }

  private handleRadiusKeyStep(corner: CornerPos, delta: -1 | 1, event: KeyboardEvent): void {
    const el = this.selectedElement;
    if (!el || this.isDraggingGizmo) return;
    const computed = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const maxRadius = Math.max(0, Math.floor(Math.min(rect.width, rect.height) / 2));
    const cornerCfg = CORNER_CONFIGS[corner];
    const isAlt = event.altKey;
    const isExact = event.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';

    const rawCurrent = isAlt
      ? parseRadiusPx((computed as unknown as CssPropertyBag)[cornerCfg.cssProp] || computed.borderRadius, rect)
      : parseRadiusPx(computed.borderRadius, rect);
    const current = Math.min(Math.round(rawCurrent), maxRadius);
    const nextRadius = isExact
      ? Math.max(0, Math.min(maxRadius, current + delta))
      : Math.max(0, Math.min(maxRadius, this.stepRadiusOnScale(current, delta)));

    if (nextRadius === current) return;

    if (el.children && el.children.length > 0 && computed.overflow === 'visible') {
      el.style.overflow = 'hidden';
      this.store.recordStyleChange(el, 'overflow', 'hidden', {
        actionType: 'style-changed',
        tailwindIntent: 'overflow-hidden',
      });
    }

    if (isAlt) {
      const twIntent = getCornerTailwindIntent(cornerCfg.twPrefix, nextRadius);
      this.store.recordStyleChange(el, cornerCfg.cssProp, `${nextRadius}px`, {
        actionType: 'corner-radius-dragged',
        exactValueRequested: isExact,
        tailwindIntent: twIntent,
      });
      const label = `Raio ${cornerCfg.label}: ${nextRadius}px`;
      this.showTransientTooltip(`${label} (${twIntent})`);
      this.announce(label);
    } else {
      const twIntent =
        TAILWIND_RADIUS_MAP[nextRadius] ||
        (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);
      this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
        actionType: 'corner-radius-dragged',
        exactValueRequested: isExact,
        tailwindIntent: twIntent,
      });
      const label = `Raio: ${nextRadius}px`;
      this.showTransientTooltip(`${label} (${twIntent})`);
      this.announce(label);
    }

    this.syncPositions();
    this.onAfterChange();
  }

  private handlePaddingKeyStep(side: PaddingSide, delta: -1 | 1, event: KeyboardEvent): void {
    const el = this.selectedElement;
    if (!el || this.isDraggingGizmo) return;
    const propMap: Record<PaddingSide, string> = {
      top: 'paddingTop',
      right: 'paddingRight',
      bottom: 'paddingBottom',
      left: 'paddingLeft',
    };
    const opposite: Record<PaddingSide, PaddingSide> = {
      top: 'bottom',
      bottom: 'top',
      left: 'right',
      right: 'left',
    };

    const computed = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const isAlt = event.altKey;
    const isShift = event.shiftKey;
    const isUniform = isAlt && isShift;
    const isSymmetric = isAlt && !isShift;
    const isExact = this.store.getDesignFidelity() === 'exact-pixel' || (isShift && !isAlt);

    const curPT = parseFloat(computed.paddingTop || '0') || 0;
    const curPB = parseFloat(computed.paddingBottom || '0') || 0;
    const curPL = parseFloat(computed.paddingLeft || '0') || 0;
    const curPR = parseFloat(computed.paddingRight || '0') || 0;
    const current = Math.round(parseFloat((computed as unknown as CssPropertyBag)[propMap[side]] || '0') || 0);

    const borderH = (parseFloat(computed.borderLeftWidth || '0') || 0) + (parseFloat(computed.borderRightWidth || '0') || 0);
    const borderV = (parseFloat(computed.borderTopWidth || '0') || 0) + (parseFloat(computed.borderBottomWidth || '0') || 0);
    let minChildW = 0;
    let minChildH = 0;
    if (el.children && el.children.length > 0) {
      for (let i = 0; i < el.children.length; i++) {
        const ch = el.children[i] as HTMLElement;
        if (ch && typeof ch.getBoundingClientRect === 'function') {
          const cRect = ch.getBoundingClientRect();
          if (cRect.width > minChildW) minChildW = cRect.width;
          if (cRect.height > minChildH) minChildH = cRect.height;
        }
      }
    }
    const maxAvailH = Math.max(0, rect.width - borderH - Math.max(minChildW, 16));
    const maxAvailV = Math.max(0, rect.height - borderV - Math.max(minChildH, 16));
    let maxPad = Infinity;
    if (isUniform) maxPad = Math.max(0, Math.min(Math.floor(maxAvailV / 2), Math.floor(maxAvailH / 2)));
    else if (isSymmetric) maxPad = Math.max(0, Math.floor((side === 'top' || side === 'bottom' ? maxAvailV : maxAvailH) / 2));
    else if (side === 'top') maxPad = Math.max(0, maxAvailV - curPB);
    else if (side === 'bottom') maxPad = Math.max(0, maxAvailV - curPT);
    else if (side === 'left') maxPad = Math.max(0, maxAvailH - curPR);
    else maxPad = Math.max(0, maxAvailH - curPL);

    const step = isExact ? 1 : 4;
    const rawNext = Math.max(0, current + delta * step);
    const isGuarded = rawNext > maxPad;
    let nextPad = Math.min(rawNext, maxPad);
    if (!isExact) {
      nextPad = Math.max(0, Math.round(nextPad / 4) * 4);
      if (nextPad > maxPad) nextPad = Math.floor(maxPad / 4) * 4;
    }

    const prefix = isUniform
      ? 'p'
      : isSymmetric
        ? side === 'top' || side === 'bottom' ? 'py' : 'px'
        : { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];
    const scaleUnit = nextPad / 4;
    const twIntent = Number.isInteger(scaleUnit) ? `${prefix}-${scaleUnit}` : `${prefix}-[${nextPad}px]`;
    const scope: PaddingSide[] = isUniform
      ? ['top', 'right', 'bottom', 'left']
      : isSymmetric
        ? [side, opposite[side]]
        : [side];

    for (const s of scope) {
      this.store.recordStyleChange(el, propMap[s], `${nextPad}px`, {
        actionType: 'padding-dragged',
        exactValueRequested: isExact,
        tailwindIntent: twIntent,
      });
    }

    const sideLabel = isUniform
      ? '4 lados'
      : isSymmetric
        ? side === 'top' || side === 'bottom' ? 'vertical' : 'horizontal'
        : PADDING_SIDE_LABELS[side];
    const msg = `Padding ${sideLabel}: ${nextPad}px`;
    this.showTransientTooltip(`${msg} (${twIntent})${isGuarded ? ' [guarda contra colapso]' : ''}`, isGuarded);
    this.announce(msg);
    this.syncPositions();
    this.onAfterChange();
  }

  private startRadiusDrag(e: DragStartEvent, corner: CornerPos): void {
    const el = this.selectedElement;
    if (!el || this.isDraggingGizmo) return;
    e.preventDefault();
    e.stopPropagation();

    this.isDraggingGizmo = true;
    const startX = e.clientX;
    const startY = e.clientY;
    const computed = window.getComputedStyle(el);
    const cornerCfg = CORNER_CONFIGS[corner];

    // Guarda de overflow-hidden: ao aplicar border-radius em container com filhos,
    // se overflow for visible, ativa overflow: hidden para evitar vazamento nos cantos
    // O overflow:hidden só é aplicado/registrado no primeiro movimento que de fato muda o raio:
    // um clique solto na alça não pode gravar modificação nenhuma (nem recortar sombras/dropdowns).
    const needsOverflowGuard =
      !!el.children && el.children.length > 0 && computed.overflow === 'visible';
    let overflowGuarded = false;

    const startRect = el.getBoundingClientRect();
    const startCornerRadius = parseRadiusPx((computed as unknown as CssPropertyBag)[cornerCfg.cssProp], startRect);
    const startGlobalRadius = parseRadiusPx(computed.borderRadius, startRect);

    this.tooltipPill.style.display = 'block';

    const onMove = (moveEvt: MouseEvent) => {
      const isAlt = moveEvt.altKey || e.altKey;
      const startRadius = isAlt
        ? (startCornerRadius || startGlobalRadius)
        : startGlobalRadius;

      const dx = (moveEvt.clientX - startX) * (corner.includes('w') ? 1 : -1);
      const dy = (moveEvt.clientY - startY) * (corner.includes('n') ? 1 : -1);
      const delta = Math.round((dx + dy) / 2);

      const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
      let nextRadius = Math.max(0, Math.round(startRadius + delta));
      if (!isExact) {
        // Snap nos degraus clássicos de radius (0, 2, 4, 6, 8, 12, 16, 24, 32)
        nextRadius = snapRadiusToScale(nextRadius);
      }

      // Guarda de overflow-hidden: só ao haver mudança efetiva de raio
      if (needsOverflowGuard && !overflowGuarded && nextRadius !== Math.round(startRadius)) {
        el.style.overflow = 'hidden';
        this.store.recordStyleChange(el, 'overflow', 'hidden', {
          actionType: 'style-changed',
          tailwindIntent: 'overflow-hidden',
        });
        overflowGuarded = true;
      }

      const guardBadge = overflowGuarded ? ' [overflow-hidden]' : '';

      // Desacoplamento de cantos individuais segurando Alt (nw, ne, se, sw)
      if (isAlt) {
        const twIntent = getCornerTailwindIntent(cornerCfg.twPrefix, nextRadius);

        this.store.recordStyleChange(el, cornerCfg.cssProp, `${nextRadius}px`, {
          actionType: 'corner-radius-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });

        this.tooltipPill.textContent = `Raio (${cornerCfg.label}): ${nextRadius}px (${twIntent})${guardBadge}`;
      } else {
        const twIntent =
          TAILWIND_RADIUS_MAP[nextRadius] ||
          (nextRadius >= 48 ? 'rounded-full' : `rounded-[${nextRadius}px]`);

        this.store.recordStyleChange(el, 'borderRadius', `${nextRadius}px`, {
          actionType: 'corner-radius-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });

        this.tooltipPill.textContent = `Raio: ${nextRadius}px (${twIntent})${guardBadge}`;
      }

      this.syncPositions();
      this.onAfterChange();
    };

    const onUp = () => {
      this.isDraggingGizmo = false;
      this.tooltipPill.style.display = 'none';
    };

    listenForDrag(e.pointerId, onMove, onUp);
  }

  private startPaddingDrag(e: DragStartEvent, side: PaddingSide): void {
    const el = this.selectedElement;
    if (!el || this.isDraggingGizmo) return;
    e.preventDefault();
    e.stopPropagation();

    this.isDraggingGizmo = true;
    const startX = e.clientX;
    const startY = e.clientY;
    const initialComputed = window.getComputedStyle(el);

    const propMap: Record<PaddingSide, string> = {
      top: 'paddingTop',
      right: 'paddingRight',
      bottom: 'paddingBottom',
      left: 'paddingLeft',
    };
    const startVal = parseFloat((initialComputed as unknown as CssPropertyBag)[propMap[side]] || '0') || 0;
    // Valores iniciais de cada lado e lados já gravados no arraste: se o Alt/Shift mudar no meio do
    // gesto, os lados que saíram do escopo voltam ao valor inicial (intenção e CSS ficam coerentes).
    const startPads = {} as Record<PaddingSide, number>;
    for (const s of ['top', 'right', 'bottom', 'left'] as PaddingSide[]) {
      startPads[s] = parseFloat((initialComputed as unknown as CssPropertyBag)[propMap[s]] || '0') || 0;
    }
    const touched = new Set<PaddingSide>();
    const SIDE_PREFIX: Record<PaddingSide, string> = { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' };

    this.paddingShadeEl.style.display = 'block';
    this.tooltipPill.style.display = 'block';

    const onMove = (moveEvt: MouseEvent) => {
      let delta = 0;
      if (side === 'top') delta = moveEvt.clientY - startY;
      else if (side === 'bottom') delta = startY - moveEvt.clientY;
      else if (side === 'left') delta = moveEvt.clientX - startX;
      else if (side === 'right') delta = startX - moveEvt.clientX;

      // Modificadores de teclado estilo Figma:
      // - Alt + Shift: Ajuste uniforme nos 4 lados simultâneos (p-*)
      // - Alt (sem Shift): Ajuste simétrico nos lados opostos (py-* ou px-*)
      // - Shift (sem Alt): Fidelidade exata de pixel no lado individual
      // - Padrão: Ajuste no lado individual com snap no grid de 4px
      //
      // Os modificadores valem pelo estado ATUAL a cada movimento (como no Figma), nunca pelo do
      // mousedown: assim modo, prefixo da intenção (py-*/pt-*) e lados realmente gravados coincidem.
      const isAlt = moveEvt.altKey;
      const isShift = moveEvt.shiftKey;
      const isUniform = isAlt && isShift;
      const isSymmetric = isAlt && !isShift;
      const isExact = this.store.getDesignFidelity() === 'exact-pixel' || (isShift && !isAlt);

      // GUARDA CONTRA COLAPSO DE CONTEÚDO (Content Collapse Guard):
      // Garante que o aumento de padding nunca estruture ou comprima o espaço interno
      // do conteúdo a zero ou abaixo do limiar seguro (filhos ou 16px mínimo).
      const rect = el.getBoundingClientRect();
      const currentComputed = window.getComputedStyle(el);

      const borderTop = parseFloat(currentComputed.borderTopWidth || '0') || 0;
      const borderBottom = parseFloat(currentComputed.borderBottomWidth || '0') || 0;
      const borderLeft = parseFloat(currentComputed.borderLeftWidth || '0') || 0;
      const borderRight = parseFloat(currentComputed.borderRightWidth || '0') || 0;

      const curPT = parseFloat(currentComputed.paddingTop || '0') || 0;
      const curPB = parseFloat(currentComputed.paddingBottom || '0') || 0;
      const curPL = parseFloat(currentComputed.paddingLeft || '0') || 0;
      const curPR = parseFloat(currentComputed.paddingRight || '0') || 0;

      let minChildW = 0;
      let minChildH = 0;
      if (el.children && el.children.length > 0) {
        for (let i = 0; i < el.children.length; i++) {
          const ch = el.children[i] as HTMLElement;
          if (ch && typeof ch.getBoundingClientRect === 'function') {
            const cRect = ch.getBoundingClientRect();
            if (cRect.width > minChildW) minChildW = cRect.width;
            if (cRect.height > minChildH) minChildH = cRect.height;
          }
        }
      }

      const MIN_CONTENT_SIZE = 16;
      const safeContentW = Math.max(minChildW, MIN_CONTENT_SIZE);
      const safeContentH = Math.max(minChildH, MIN_CONTENT_SIZE);

      const maxAvailH = Math.max(0, rect.width - borderLeft - borderRight - safeContentW);
      const maxAvailV = Math.max(0, rect.height - borderTop - borderBottom - safeContentH);

      let maxPad = Infinity;
      if (isUniform) {
        // Ajuste uniforme nos 4 lados: consome 2 * padding vertical e horizontal
        const maxPadV = Math.floor(maxAvailV / 2);
        const maxPadH = Math.floor(maxAvailH / 2);
        maxPad = Math.max(0, Math.min(maxPadV, maxPadH));
      } else if (isSymmetric) {
        if (side === 'top' || side === 'bottom') {
          maxPad = Math.max(0, Math.floor(maxAvailV / 2));
        } else {
          maxPad = Math.max(0, Math.floor(maxAvailH / 2));
        }
      } else {
        if (side === 'top') {
          maxPad = Math.max(0, maxAvailV - curPB);
        } else if (side === 'bottom') {
          maxPad = Math.max(0, maxAvailV - curPT);
        } else if (side === 'left') {
          maxPad = Math.max(0, maxAvailH - curPR);
        } else if (side === 'right') {
          maxPad = Math.max(0, maxAvailH - curPL);
        }
      }

      const rawPad = Math.max(0, Math.round(startVal + delta));
      const isGuarded = rawPad > maxPad;
      let nextPad = Math.min(rawPad, maxPad);

      if (!isExact) {
        nextPad = Math.round(nextPad / 4) * 4;
        if (nextPad > maxPad) {
          nextPad = Math.floor(maxPad / 4) * 4;
        }
        nextPad = Math.max(0, nextPad);
      }

      const scaleUnit = nextPad / 4;
      const prefix = isUniform
        ? 'p'
        : isSymmetric
        ? side === 'top' || side === 'bottom'
          ? 'py'
          : 'px'
        : { top: 'pt', right: 'pr', bottom: 'pb', left: 'pl' }[side];

      const twIntent = Number.isInteger(scaleUnit)
        ? `${prefix}-${scaleUnit}`
        : `${prefix}-[${nextPad}px]`;

      const opposite: Record<PaddingSide, PaddingSide> = {
        top: 'bottom',
        bottom: 'top',
        left: 'right',
        right: 'left',
      };
      const scope: PaddingSide[] = isUniform
        ? ['top', 'right', 'bottom', 'left']
        : isSymmetric
        ? [side, opposite[side]]
        : [side];

      if (isUniform) {
        // Aplica e grava alteração nos 4 lados simultâneos (p-*)
        for (const s of scope) {
          this.store.recordStyleChange(el, propMap[s], `${nextPad}px`, {
            actionType: 'padding-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });
        }
      } else {
        this.store.recordStyleChange(el, propMap[side], `${nextPad}px`, {
          actionType: 'padding-dragged',
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        });

        // Se segurar Alt (estado atual, já sem Shift: ver isSymmetric), aplica simetricamente
        // no lado oposto (ex: py-* ou px-*)
        if (moveEvt.altKey) {
          this.store.recordStyleChange(el, propMap[opposite[side]], `${nextPad}px`, {
            actionType: 'padding-dragged',
            exactValueRequested: isExact,
            tailwindIntent: twIntent,
          });
        }
      }

      // Alt/Shift mudaram no meio do arraste: lados gravados antes que saíram do escopo voltam ao inicial
      for (const s of [...touched]) {
        if (scope.includes(s)) continue;
        const startPx = startPads[s];
        this.store.recordStyleChange(el, propMap[s], `${startPx}px`, {
          actionType: 'padding-dragged',
          exactValueRequested: isExact,
          tailwindIntent: Number.isInteger(startPx / 4)
            ? `${SIDE_PREFIX[s]}-${startPx / 4}`
            : `${SIDE_PREFIX[s]}-[${startPx}px]`,
        });
        touched.delete(s);
      }
      for (const s of scope) touched.add(s);

      const updatedComputed = window.getComputedStyle(el);
      this.paddingShadeEl.style.borderTopWidth = updatedComputed.paddingTop;
      this.paddingShadeEl.style.borderRightWidth = updatedComputed.paddingRight;
      this.paddingShadeEl.style.borderBottomWidth = updatedComputed.paddingBottom;
      this.paddingShadeEl.style.borderLeftWidth = updatedComputed.paddingLeft;

      const sideLabel = isUniform
        ? '4 lados'
        : isSymmetric
          ? (side === 'top' || side === 'bottom' ? 'vertical' : 'horizontal')
          : PADDING_SIDE_LABELS[side];
      const guardBadge = isGuarded ? ' [guarda contra colapso]' : '';
      this.tooltipPill.textContent = `Padding (${sideLabel}): ${nextPad}px (${twIntent})${guardBadge}`;
      this.tooltipPill.classList.toggle('ajeito-gizmo-pill--guarded', isGuarded);

      this.syncPositions();
      this.onAfterChange();
    };

    const onUp = () => {
      this.isDraggingGizmo = false;
      this.paddingShadeEl.style.display = 'none';
      this.tooltipPill.style.display = 'none';
      this.tooltipPill.classList.remove('ajeito-gizmo-pill--guarded');
    };

    listenForDrag(e.pointerId, onMove, onUp);
  }
}
