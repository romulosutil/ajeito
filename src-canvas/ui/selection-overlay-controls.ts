/**
 * Ajeito — Selection Overlay: controles acessíveis (botão Mover + popover + alças de resize)
 * Mantém `selection-overlay.ts` dentro do orçamento de 900 linhas.
 */

import { ACCESSIBLE_HANDLE_ATTR } from '../core/accessible-handle';
import { AjeitoIcons } from './icons';

export type ResizeDirKey = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface SelectionOverlayAccessibleCallbacks {
  onReorder?: (delta: -1 | 1) => boolean;
  onNudge?: (dx: number, dy: number, isShiftHeld: boolean) => void;
  onAnnounce?: (message: string) => void;
}

export const RESIZE_DIR_LABELS: Record<ResizeDirKey, string> = {
  nw: 'Redimensionar canto superior esquerdo',
  n: 'Redimensionar borda superior',
  ne: 'Redimensionar canto superior direito',
  e: 'Redimensionar borda direita',
  se: 'Redimensionar canto inferior direito',
  s: 'Redimensionar borda inferior',
  sw: 'Redimensionar canto inferior esquerdo',
  w: 'Redimensionar borda esquerda',
};

export function createAccessibleMoveGrip(
  onMoveStart: ((event: PointerEvent) => void) | undefined,
  onTogglePopover: () => void,
  onKeyboardArrow: (delta: -1 | 1) => void,
  onKeyboardEscape: () => void,
  isKeyboardMoveActive: () => boolean,
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ajeito-select-badge-btn ajeito-move-grip';
  btn.title = 'Arraste ou clique para mover com setas ou botões';
  btn.setAttribute('aria-label', 'Mover elemento');
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute(ACCESSIBLE_HANDLE_ATTR, 'button');
  btn.innerHTML = `${AjeitoIcons.hand(14)}<span>Mover</span>`;

  let moveDidDrag = false;
  if (onMoveStart) {
    btn.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      moveDidDrag = false;
      const startX = event.clientX;
      const startY = event.clientY;
      const onMoveCheck = (mv: PointerEvent) => {
        if (Math.hypot(mv.clientX - startX, mv.clientY - startY) >= 5) moveDidDrag = true;
      };
      const stopCheck = () => {
        window.removeEventListener('pointermove', onMoveCheck, true);
        window.removeEventListener('pointerup', stopCheck, true);
        window.removeEventListener('pointercancel', stopCheck, true);
      };
      window.addEventListener('pointermove', onMoveCheck, true);
      window.addEventListener('pointerup', stopCheck, true);
      window.addEventListener('pointercancel', stopCheck, true);
      event.preventDefault();
      event.stopPropagation();
      onMoveStart(event);
    });
  }
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (moveDidDrag) { moveDidDrag = false; return; }
    onTogglePopover();
  });
  btn.addEventListener('keydown', (event: KeyboardEvent) => {
    if (!isKeyboardMoveActive()) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      onKeyboardArrow(-1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      onKeyboardArrow(1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onKeyboardEscape();
    }
  });
  return btn;
}

export function createMoveActionPopover(
  callbacks: SelectionOverlayAccessibleCallbacks | undefined,
  onSyncState: () => void,
): HTMLElement {
  const pop = document.createElement('div');
  pop.className = 'ajeito-move-popover';
  pop.setAttribute('role', 'group');
  pop.setAttribute('aria-label', 'Mover e reordenar elemento');
  pop.hidden = true;
  pop.innerHTML = `
    <div class="ajeito-move-popover-row">
      <button type="button" class="ajeito-btn" data-move-action="prev">Mover antes</button>
      <button type="button" class="ajeito-btn" data-move-action="next">Mover depois</button>
    </div>
    <div class="ajeito-move-popover-row" role="group" aria-label="Ajustar posição">
      <button type="button" class="ajeito-icon-btn" data-move-nudge="up" aria-label="Mover para cima">${AjeitoIcons.arrowUp(12)}</button>
      <button type="button" class="ajeito-icon-btn" data-move-nudge="down" aria-label="Mover para baixo">${AjeitoIcons.arrowDown(12)}</button>
      <button type="button" class="ajeito-icon-btn" data-move-nudge="left" aria-label="Mover para a esquerda">${AjeitoIcons.arrowLeft(12)}</button>
      <button type="button" class="ajeito-icon-btn" data-move-nudge="right" aria-label="Mover para a direita">${AjeitoIcons.arrowRight(12)}</button>
    </div>`;
  pop.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = (e.target as HTMLElement | null)?.closest('button') as HTMLButtonElement | null;
    if (!btn || btn.disabled) return;
    if (btn.dataset.moveAction === 'prev') { callbacks?.onReorder?.(-1); onSyncState(); }
    else if (btn.dataset.moveAction === 'next') { callbacks?.onReorder?.(1); onSyncState(); }
    else if (btn.dataset.moveNudge) {
      const step = (e as MouseEvent).shiftKey ? 8 : 1;
      const dir = btn.dataset.moveNudge;
      const dx = dir === 'right' ? step : dir === 'left' ? -step : 0;
      const dy = dir === 'down' ? step : dir === 'up' ? -step : 0;
      callbacks?.onNudge?.(dx, dy, Boolean((e as MouseEvent).shiftKey));
    }
  });
  return pop;
}

export function syncMovePopoverButtons(popover: HTMLElement, el: HTMLElement | null): void {
  const parent = el?.parentElement;
  const siblings = parent ? Array.from(parent.children).filter((c): c is HTMLElement => c instanceof HTMLElement) : [];
  const idx = el ? siblings.indexOf(el) : -1;
  const prevBtn = popover.querySelector<HTMLButtonElement>('[data-move-action="prev"]');
  const nextBtn = popover.querySelector<HTMLButtonElement>('[data-move-action="next"]');
  if (prevBtn) prevBtn.disabled = idx <= 0;
  if (nextBtn) nextBtn.disabled = idx < 0 || idx >= siblings.length - 1;
}

export function computeKeyboardResizeDelta(
  dir: ResizeDirKey,
  dx: -1 | 0 | 1,
  dy: -1 | 0 | 1,
  shiftKey: boolean,
): { deltaX: number; deltaY: number } {
  const step = shiftKey ? 1 : 4;
  if (dir === 'e' || dir === 'w') {
    return { deltaX: (dx !== 0 ? dx : -dy) * step * (dir === 'w' ? -1 : 1), deltaY: 0 };
  }
  if (dir === 'n' || dir === 's') {
    return { deltaX: 0, deltaY: (dy !== 0 ? dy : -dx) * step * (dir === 'n' ? -1 : 1) };
  }
  return { deltaX: dx * step, deltaY: dy * step };
}
