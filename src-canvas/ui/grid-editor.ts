import { listenForDrag } from '../core/drag-input';
import type { SessionStore } from '../core/session-store';

type GridAxis = 'column' | 'row';
type Track = { start: number; end: number; size: number };
type Tracks = { tracks: Track[]; tokens: string[]; slots: number[]; reversed: boolean; explicitOffset: number };

export function isGrid(display: string): boolean {
  return display === 'grid' || display === 'inline-grid';
}

function readGridTracks(el: HTMLElement, axis: GridAxis): Tracks | null {
  const css = getComputedStyle(el);
  if (!isGrid(css.display) || !css.writingMode.startsWith('horizontal')) return null;
  const horizontal = axis === 'column';
  const reversed = horizontal && css.direction === 'rtl';
  const template = horizontal ? css.gridTemplateColumns : css.gridTemplateRows;
  const tokens = template.match(/\[[^\]]*\]|[^\s]+/g) || [];
  const slots: number[] = [];
  const sizes: number[] = [];
  for (const [index, token] of tokens.entries()) {
    if (token.startsWith('[')) continue;
    if (!/^\d+(?:\.\d+)?px$/.test(token)) return null;
    slots.push(index);
    sizes.push(parseFloat(token));
  }
  if (!sizes.length || sizes.length > 120) return null;

  const rect = el.getBoundingClientRect();
  const a = parseFloat(horizontal ? css.paddingLeft : css.paddingTop) || 0;
  const b = parseFloat(horizontal ? css.paddingRight : css.paddingBottom) || 0;
  const border = horizontal ? el.clientLeft : el.clientTop;
  const content = (horizontal ? el.clientWidth : el.clientHeight) - a - b;
  const initialGap = horizontal ? css.columnGap : css.rowGap;
  const gap = (parseFloat(initialGap) || 0) * (initialGap.endsWith('%') ? content / 100 : 1);
  const alignment = (horizontal ? css.justifyContent : css.alignContent).replace(/^(safe|unsafe) /, '');
  const space = Math.max(0, content - sizes.reduce((sum, size) => sum + size, 0) - gap * (sizes.length - 1));
  const extra = alignment === 'space-between' && sizes.length > 1 ? space / (sizes.length - 1)
    : alignment === 'space-evenly' ? space / (sizes.length + 1)
    : alignment === 'space-around' ? space / sizes.length : 0;
  const alignEnd = ['end', 'flex-end'].includes(alignment) || (reversed ? alignment === 'left' : alignment === 'right');
  const offset = alignEnd ? space : alignment === 'center' ? space / 2
    : alignment === 'space-evenly' ? extra : alignment === 'space-around' ? extra / 2 : 0;
  const leadingEdge = (horizontal ? rect.left - el.scrollLeft : rect.top - el.scrollTop) + border;
  let cursor = reversed ? leadingEdge + el.clientWidth - b - offset : leadingEdge + a + offset;
  const tracks = sizes.map((size) => {
    const start = reversed ? cursor - size : cursor;
    cursor += (reversed ? -1 : 1) * (size + gap + extra);
    return { start, end: start + size, size };
  });
  // Linhas implícitas antes das explícitas só podem ser endereçadas com índices negativos.
  // A lista CSSOM não distingue essas linhas. Nessa configuração os campos do HUD continuam disponíveis.
  const prop = horizontal ? ['gridColumnStart', 'gridColumnEnd'] as const : ['gridRowStart', 'gridRowEnd'] as const;
  const explicitOffset = Array.from(el.children).some((child) => {
    const style = getComputedStyle(child);
    return prop.some((key) => /^-\d+$/.test(style[key]));
  }) ? -1 : 0;
  return { tracks, tokens, slots, reversed, explicitOffset };
}

export function gridDrop(el: HTMLElement, anchorX: number, anchorY: number, x: number, y: number) {
  const parent = el.parentElement;
  if (!parent) return null;
  const parentRect = parent.getBoundingClientRect();
  if (x < parentRect.left || x > parentRect.right || y < parentRect.top || y > parentRect.bottom) return null;
  const rect = el.getBoundingClientRect();
  const css = getComputedStyle(el);
  const axes = (['column', 'row'] as const).map((axis) => {
    const geometry = readGridTracks(parent, axis);
    if (!geometry || geometry.explicitOffset < 0) return null;
    const { tracks } = geometry;
    const col = axis === 'column';
    const position = col ? x : y;
    const first = col ? rect.left : rect.top;
    const last = col ? rect.right : rect.bottom;
    const start = col ? css.gridColumnStart : css.gridRowStart;
    const end = col ? css.gridColumnEnd : css.gridRowEnd;
    const measured = tracks.map((track, index) => ({ track, index }))
      .filter(({ track }) => track.end > first + 0.5 && track.start < last - 0.5);
    const explicitSpan = Number(/^span (\d+)$/.exec(start)?.[1] || /^span (\d+)$/.exec(end)?.[1])
      || (/^\d+$/.test(start) && /^\d+$/.test(end) ? Number(end) - Number(start) : 0);
    const span = Math.min(tracks.length, Math.max(1, explicitSpan || measured.length));
    const closest = (point: number) => tracks.reduce((best, track, index) => {
      const distance = (t: Track) => Math.max(t.start - point, 0, point - t.end);
      return distance(track) < distance(tracks[best]) ? index : best;
    }, 0);
    const original = /^\d+$/.test(start) ? Number(start) - 1 : measured[0]?.index ?? closest(col ? anchorX : anchorY);
    const index = Math.max(0, Math.min(tracks.length - span, original + closest(position) - closest(col ? anchorX : anchorY)));
    const box = tracks.slice(index, index + span);
    return {
      value: `${index + 1} / span ${span}`,
      changed: index !== original,
      start: Math.min(...box.map((track) => track.start)),
      end: Math.max(...box.map((track) => track.end)),
    };
  });
  const [col, row] = axes;
  if (!col || !row || (!col.changed && !row.changed)) return null;
  return { col, row };
}

export class GridTrackEditor {
  private readonly lines = document.createElement('div');
  private target: HTMLElement | null = null;
  private placementParent: HTMLElement | null = null;
  private cancel: (() => void) | null = null;
  private frame = 0;
  private layoutKey = '';
  private observer = new ResizeObserver(() => this.schedule());

  constructor(overlay: HTMLElement, private store: SessionStore, private refresh: () => void) {
    this.lines.className = 'ajeito-grid-lines';
    overlay.append(this.lines);
    window.addEventListener('resize', () => this.schedule());
    window.addEventListener('scroll', () => this.schedule(), true);
    store.onChange(() => this.schedule());
  }

  public isOpen(el: HTMLElement): boolean {
    return this.target === el;
  }

  public editsItemsIn(el: HTMLElement | null): boolean {
    return Boolean(el && this.placementParent === el);
  }

  public setItemPlacement(el: HTMLElement | null): void {
    this.placementParent = el;
  }

  public keepForSelection(el: HTMLElement | null): void {
    if (this.target !== el) this.show(null);
    if (el !== this.placementParent && el?.parentElement !== this.placementParent) this.setItemPlacement(null);
  }

  public show(el: HTMLElement | null): void {
    if (this.target === el) return;
    this.cancelDrag();
    this.observer.disconnect();
    this.target = el;
    this.layoutKey = '';
    if (el) this.observer.observe(el);
    if (el) this.setItemPlacement(el);
    this.draw();
  }

  public cancelDrag(): boolean {
    if (!this.cancel) return false;
    this.cancel();
    return true;
  }

  private schedule(): void {
    if (!this.target || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (!this.cancel) this.draw();
    });
  }

  private draw(): void {
    const el = this.target;
    if (!el?.isConnected) {
      this.lines.replaceChildren();
      this.layoutKey = '';
      return;
    }
    const rect = el.getBoundingClientRect();
    const axes = (['column', 'row'] as const).map((axis) => ({ axis, geometry: readGridTracks(el, axis) }));
    const key = JSON.stringify([rect.left, rect.top, rect.width, rect.height, axes]);
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    const focused = this.lines.querySelector<HTMLButtonElement>(':focus')?.dataset.gridLine;
    this.lines.replaceChildren();
    for (const { axis, geometry } of axes) {
      if (!geometry || geometry.explicitOffset < 0) continue;
      const col = axis === 'column';
      const position = (index: number) => geometry.reversed
        ? (geometry.tracks[index].start + geometry.tracks[index + 1].end) / 2
        : (geometry.tracks[index].end + geometry.tracks[index + 1].start) / 2;
      for (let index = 0; index < geometry.tracks.length - 1; index++) {
        const line = document.createElement('button');
        line.type = 'button';
        line.className = `ajeito-grid-line ajeito-grid-line--${axis}`;
        line.dataset.gridLine = `${axis}-${index + 1}`;
        line.setAttribute('aria-label', `Divisão ${index + 1} de ${col ? 'colunas' : 'linhas'}`);
        line.title = `${line.getAttribute('aria-label')} · arraste ou use as setas`;
        const origin = position(index);
        const move = (value: number) => { line.style[col ? 'left' : 'top'] = `${value}px`; };
        Object.assign(line.style, col ? { top: `${rect.top}px`, height: `${rect.height}px` }
          : { left: `${rect.left}px`, width: `${rect.width}px` });
        move(origin);
        const clamp = (delta: number) => Math.max(-geometry.tracks[index].size, Math.min(geometry.tracks[index + 1].size, delta));
        const commit = (delta: number) => {
          if (!delta || !el.isConnected) return;
          const tokens = [...geometry.tokens];
          const size = (value: number) => `${Math.round(value * 100) / 100}px`;
          tokens[geometry.slots[index]] = size(geometry.tracks[index].size + delta);
          tokens[geometry.slots[index + 1]] = size(geometry.tracks[index + 1].size - delta);
          this.store.recordStyleChange(el, col ? 'gridTemplateColumns' : 'gridTemplateRows', tokens.join(' '), {
            stateTarget: 'default', exactValueRequested: true,
          });
          this.refresh();
        };
        const direction = geometry.reversed ? -1 : 1;
        line.addEventListener('pointerdown', (event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.preventDefault();
          line.focus();
          this.cancelDrag();
          const pointer = col ? event.clientX : event.clientY;
          const delta = (next: MouseEvent) => clamp(Math.round(((col ? next.clientX : next.clientY) - pointer) * direction));
          const stop = listenForDrag(event.pointerId, (next) => move(origin + direction * delta(next)), (end) => {
            this.cancel = null;
            move(origin);
            if (end) commit(delta(end));
            this.schedule();
          });
          this.cancel = () => { stop(); this.cancel = null; move(origin); };
        });
        line.addEventListener('keydown', (event) => {
          const step = (col ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']).indexOf(event.key);
          if (step < 0) return;
          event.preventDefault();
          commit(clamp((step ? 1 : -1) * direction * (event.shiftKey ? 10 : 1)));
        });
        this.lines.append(line);
        if (line.dataset.gridLine === focused) line.focus({ preventScroll: true });
      }
    }
  }
}
