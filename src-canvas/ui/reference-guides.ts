import { listenForDrag } from '../core/drag-input';

type GuideAxis = 'x' | 'y';

interface ReferenceGuide {
  axis: GuideAxis;
  position: number;
  element: HTMLElement;
  marker: HTMLButtonElement;
}

const REFERENCE_RULER_SIZE = 24;
const REFERENCE_TICK_INTERVAL = 100;
const REFERENCE_GUIDE_LABELS: Record<GuideAxis, string> = { x: 'vertical', y: 'horizontal' };

export class ReferenceGuides {
  private readonly element = document.createElement('section');
  private readonly rulers: Record<GuideAxis, HTMLButtonElement>;
  private readonly ticks: Record<GuideAxis, HTMLElement>;
  private readonly guides: ReferenceGuide[] = [];
  private editMode = false;
  private enabled = false;
  private storageKey = '';
  private frame = 0;
  private dragCancel: (() => void) | null = null;

  constructor(overlay: HTMLElement) {
    this.element.className = 'ajeito-reference-guides';
    this.element.setAttribute('aria-label', 'Guias de referência');
    this.element.hidden = true;
    this.element.style.setProperty('--ajeito-ruler-size', `${REFERENCE_RULER_SIZE}px`);

    this.rulers = { x: this.createRuler('x'), y: this.createRuler('y') };
    this.ticks = { x: document.createElement('span'), y: document.createElement('span') };
    for (const axis of ['x', 'y'] as const) {
      this.ticks[axis].setAttribute('aria-hidden', 'true');
      this.rulers[axis].append(this.ticks[axis]);
      this.element.append(this.rulers[axis]);
    }
    overlay.prepend(this.element);

    window.addEventListener('scroll', () => this.scheduleDraw(), { passive: true });
    window.addEventListener('resize', () => this.scheduleDraw());
    window.addEventListener('popstate', () => this.loadPage());
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    if (navigation) navigation.addEventListener('currententrychange', () => this.loadPage());
    else if (typeof MutationObserver !== 'undefined' && document.body) {
      // Em navegadores sem Navigation API, o render do roteador sinaliza a troca de página.
      const observer = new MutationObserver(() => this.loadPage());
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  public setEditMode(enabled: boolean): void {
    this.editMode = enabled;
    this.loadPage();
    this.updateVisibility();
  }

  public isEnabled(): boolean {
    this.loadPage();
    return this.enabled;
  }

  public reload(): void {
    this.storageKey = '';
    this.loadPage();
  }

  public toggle(): void {
    this.loadPage();
    this.enabled = !this.enabled;
    this.updateVisibility();
    this.save();
  }

  public cancelDrag(): boolean {
    const cancel = this.dragCancel;
    if (!cancel) return false;
    cancel();
    return true;
  }

  private loadPage(): void {
    const key = `ajeito:reference-guides:${window.location.pathname}`;
    if (this.storageKey === key) return;
    this.cancelDrag();
    for (const guide of this.guides.splice(0)) guide.element.remove();
    this.storageKey = key;
    this.enabled = false;
    try {
      const state = JSON.parse(window.localStorage.getItem(key) ?? 'null');
      this.enabled = state?.enabled === true;
      if (Array.isArray(state?.guides)) {
        for (const guide of state.guides) {
          if ((guide?.axis === 'x' || guide?.axis === 'y') && Number.isFinite(guide.position)) {
            this.guides.push(this.createGuide(guide.axis, guide.position));
          }
        }
      }
    } catch { /* Guias continuam disponíveis se o navegador bloquear o armazenamento. */ }
    this.updateVisibility();
  }

  private save(): void {
    const guides = this.guides.map(({ axis, position }) => ({ axis, position }));
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify({ enabled: this.enabled, guides }));
    } catch { /* Mantém as guias desta página durante a sessão. */ }
  }

  private updateVisibility(): void {
    this.element.hidden = !(this.editMode && this.enabled);
    if (this.element.hidden) this.cancelDrag();
    else this.scheduleDraw();
  }

  private createRuler(axis: GuideAxis): HTMLButtonElement {
    const ruler = document.createElement('button');
    ruler.type = 'button';
    ruler.className = `ajeito-reference-ruler ajeito-reference-ruler--${axis}`;
    const label = `Adicionar guia ${REFERENCE_GUIDE_LABELS[axis]}`;
    ruler.setAttribute('aria-label', label);
    ruler.title = `${label}. Arraste da régua ou pressione Enter.`;
    ruler.addEventListener('pointerdown', (event) => this.startDrag(event, ruler, axis));
    ruler.addEventListener('click', (event) => {
      if (event.detail !== 0) return;
      const position = this.toPagePosition(axis, this.viewportEnd(axis) / 2);
      const guide = this.createGuide(axis, position);
      this.guides.push(guide);
      this.save();
      guide.marker.focus({ preventScroll: true });
    });
    return ruler;
  }

  private createGuide(axis: GuideAxis, position: number): ReferenceGuide {
    const element = document.createElement('div');
    element.className = `ajeito-reference-guide ajeito-reference-guide--${axis}`;
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'ajeito-reference-marker';
    const guide = { axis, position, element, marker };
    marker.addEventListener('pointerdown', (event) => this.startDrag(event, marker, axis, guide));
    marker.addEventListener('keydown', (event) => this.onGuideKey(event, guide));
    element.append(marker);
    this.element.append(element);
    this.drawGuide(guide);
    return guide;
  }

  private startDrag(event: PointerEvent, target: HTMLElement, axis: GuideAxis, existing?: ReferenceGuide): void {
    if (!event.isPrimary || event.button !== 0 || this.dragCancel) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.setPointerCapture(event.pointerId);

    const start = this.toPagePosition(axis, this.clientPosition(axis, event));
    const original = existing?.position ?? start;
    const offset = original - start;
    const guide = existing ?? this.createGuide(axis, original);
    guide.marker.dataset.dragging = 'true';
    const positionAt = (e: MouseEvent) => this.toPagePosition(axis, this.clientPosition(axis, e)) + offset;
    const drawAt = (e: MouseEvent) => {
      guide.position = positionAt(e);
      this.drawGuide(guide);
    };
    const restore = () => {
      delete guide.marker.dataset.dragging;
      if (!existing) guide.element.remove();
      else {
        guide.position = original;
        this.drawGuide(guide);
      }
    };
    const stopTracking = listenForDrag(event.pointerId, drawAt, (end) => {
      this.dragCancel = null;
      const crossesPage = end && (existing || (this.isOnPage('x', end.clientX) && this.isOnPage('y', end.clientY)));
      if (!end || !crossesPage || !this.isOnPage(axis, positionAt(end) - this.scrollOffset(axis))) {
        restore();
        return;
      }
      drawAt(end);
      delete guide.marker.dataset.dragging;
      if (!existing) this.guides.push(guide);
      this.save();
      guide.marker.focus({ preventScroll: true });
    });
    this.dragCancel = () => {
      this.dragCancel = null;
      stopTracking();
      if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
      restore();
    };
  }

  private onGuideKey(event: KeyboardEvent, guide: ReferenceGuide): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.cancelDrag();
      this.guides.splice(this.guides.indexOf(guide), 1);
      guide.element.remove();
      this.save();
      this.rulers[guide.axis].focus({ preventScroll: true });
      return;
    }
    const [start, end] = guide.axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    if (event.key !== start && event.key !== end) return;
    event.preventDefault();
    this.cancelDrag();
    const step = (event.shiftKey ? 8 : 1) * (event.key === start ? -1 : 1);
    const next = guide.position + step;
    if (!this.isOnPage(guide.axis, next - this.scrollOffset(guide.axis))) return;
    guide.position = next;
    this.drawGuide(guide);
    this.save();
  }

  private scheduleDraw(): void {
    if (this.element.hidden || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.loadPage();
      if (this.element.hidden) return;
      this.drawRuler('x');
      this.drawRuler('y');
      for (const guide of this.guides) this.drawGuide(guide);
    });
  }

  private drawRuler(axis: GuideAxis): void {
    const rulerAxis = axis === 'x' ? 'y' : 'x';
    const scroll = this.scrollOffset(rulerAxis);
    const position = -REFERENCE_RULER_SIZE - scroll;
    const first = Math.ceil(-position / REFERENCE_TICK_INTERVAL) * REFERENCE_TICK_INTERVAL;
    const ticks = this.ticks[axis];
    const fragment = document.createDocumentFragment();
    for (let value = first; value + position < this.viewportEnd(rulerAxis) - REFERENCE_RULER_SIZE; value += REFERENCE_TICK_INTERVAL) {
      const label = document.createElement('span');
      label.textContent = String(value);
      label.style.setProperty('--ajeito-ruler-position', `${value + position}px`);
      fragment.append(label);
    }
    this.rulers[axis].style.setProperty('--ajeito-ruler-position', `${position % 10}px`);
    ticks.replaceChildren(fragment);
  }

  private drawGuide(guide: ReferenceGuide): void {
    const clientPosition = guide.position - this.scrollOffset(guide.axis);
    guide.element.hidden = !this.isOnPage(guide.axis, clientPosition);
    guide.element.style.setProperty('--ajeito-guide-position', `${clientPosition}px`);
    const label = `Guia ${REFERENCE_GUIDE_LABELS[guide.axis]} · ${guide.position} px`;
    guide.marker.setAttribute('aria-label', label);
    guide.marker.title = `${label}. Arraste ou use as setas. Pressione Delete para remover.`;
    guide.marker.dataset.positionLabel = `${guide.position} px`;
  }

  private clientPosition(axis: GuideAxis, event: MouseEvent): number {
    return axis === 'x' ? event.clientX : event.clientY;
  }

  private scrollOffset(axis: GuideAxis): number {
    return axis === 'x' ? window.scrollX : window.scrollY;
  }

  private toPagePosition(axis: GuideAxis, position: number): number {
    return Math.round(position + this.scrollOffset(axis));
  }

  private viewportEnd(axis: GuideAxis): number {
    return axis === 'x' ? document.documentElement.clientWidth : document.documentElement.clientHeight;
  }

  private isOnPage(axis: GuideAxis, position: number): boolean {
    return position >= REFERENCE_RULER_SIZE && position < this.viewportEnd(axis);
  }
}
