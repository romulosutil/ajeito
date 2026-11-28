/**
 * Liga toque e caneta aos controles de arraste que já usam eventos de mouse.
 * O pointerdown cancelado suprime o mousedown de compatibilidade.
 */
export type DragStartEvent = MouseEvent & { pointerId?: number };

export function bindDragStart(element: HTMLElement, start: (event: DragStartEvent) => void): void {
  element.addEventListener('mousedown', (event) => {
    if (event.button === 0) start(event);
  });
  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' && event.isPrimary && event.button === 0) start(event);
  });
}

/** Observa somente o ponteiro que iniciou o gesto. Devolve o cleanup para cancelamentos externos. */
export function listenForDrag(
  pointerId: number | undefined,
  move: (event: MouseEvent) => void,
  end: (event: MouseEvent | null) => void,
): () => void {
  const moveType = pointerId === undefined ? 'mousemove' : 'pointermove';
  const upType = pointerId === undefined ? 'mouseup' : 'pointerup';
  const matches = (event: MouseEvent) => pointerId === undefined ||
    ('pointerId' in event && event.pointerId === pointerId);
  const cleanup = () => {
    window.removeEventListener(moveType, onMove, true);
    window.removeEventListener(upType, onUp, true);
    window.removeEventListener('pointercancel', onCancel, true);
    window.removeEventListener('blur', onBlur);
  };
  const finish = (event: MouseEvent | null) => {
    cleanup();
    end(event);
  };
  const onMove = (event: MouseEvent) => {
    if (!matches(event)) return;
    if (event.buttons === 0) finish(null);
    else move(event);
  };
  const onUp = (event: MouseEvent) => { if (matches(event)) finish(event); };
  const onCancel = (event: PointerEvent) => { if (matches(event)) finish(null); };
  const onBlur = () => finish(null);
  window.addEventListener(moveType, onMove, true);
  window.addEventListener(upType, onUp, true);
  if (pointerId !== undefined) window.addEventListener('pointercancel', onCancel, true);
  window.addEventListener('blur', onBlur);
  return cleanup;
}
