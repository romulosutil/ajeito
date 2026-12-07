import { buildDeterministicSelector } from '../core/fiber-inspector';

export interface ContainerGuideSettings {
  columns: number;
  rows: number;
  gap: number;
}

export class ContainerGuides {
  private route = '';
  private settings = new Map<string, ContainerGuideSettings>();
  private layers = new Map<string, HTMLElement>();
  private observed = new Set<HTMLElement>();
  private observer = new ResizeObserver(() => this.schedule());
  private enabled = false;
  private frame = 0;

  constructor(private overlay: HTMLElement) {
    window.addEventListener('scroll', () => this.schedule(), true);
    window.addEventListener('resize', () => this.schedule());
    window.addEventListener('popstate', () => this.schedule());
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    navigation?.addEventListener('currententrychange', () => this.schedule());
    new MutationObserver(() => this.schedule()).observe(document.body, { childList: true, subtree: true });
  }

  public setEditMode(enabled: boolean): void {
    this.enabled = enabled;
    this.draw();
  }

  public reload(): void {
    this.route = '';
    this.draw();
  }

  public get(el: HTMLElement): ContainerGuideSettings | undefined {
    this.loadPage();
    return this.settings.get(buildDeterministicSelector(el));
  }

  public set(el: HTMLElement, value: ContainerGuideSettings | null): void {
    this.loadPage();
    const selector = buildDeterministicSelector(el);
    if (!selector) return;
    if (value) this.settings.set(selector, value);
    else this.settings.delete(selector);
    try {
      localStorage.setItem(this.route, JSON.stringify([...this.settings]));
    } catch { /* A prévia fica disponível até encerrar a página. */ }
    this.draw();
  }

  public schedule(): void {
    if (!this.enabled || this.frame) return;
    this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); });
  }

  private loadPage(): void {
    const key = `ajeito:container-guides:${location.pathname}`;
    if (key === this.route) return;
    this.route = key;
    this.settings.clear();
    try {
      const entries: unknown = JSON.parse(localStorage.getItem(key) || 'null');
      if (!Array.isArray(entries)) return;
      for (const entry of entries) {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue;
        const value = entry[1] as ContainerGuideSettings | undefined;
        if (value && [value.columns, value.rows].every((n) => Number.isInteger(n) && n >= 1 && n <= 24)
          && Number.isFinite(value.gap) && value.gap >= 0 && value.gap <= 256) {
          this.settings.set(entry[0], value);
        }
      }
    } catch { /* Dados inválidos ficam fora do canvas. */ }
  }

  private draw(): void {
    this.loadPage();
    const visible = new Set<string>();
    const used = new Set<HTMLElement>();
    if (this.enabled) {
      for (const [selector, { columns, rows, gap }] of this.settings) {
        let el: HTMLElement | null;
        try { el = document.querySelector(selector); } catch { continue; }
        if (!el || !el.getClientRects().length) continue;
        const rect = el.getBoundingClientRect();
        let layer = this.layers.get(selector);
        if (!layer) {
          layer = document.createElement('div');
          layer.className = 'ajeito-container-guide';
          layer.setAttribute('aria-hidden', 'true');
          this.overlay.prepend(layer);
          this.layers.set(selector, layer);
        }
        visible.add(selector);
        used.add(el);
        Object.assign(layer.style, {
          left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          columnGap: `${Math.min(gap, rect.width / columns)}px`,
          rowGap: `${Math.min(gap, rect.height / rows)}px`,
        });
        if (layer.children.length !== columns * rows) {
          layer.replaceChildren(...Array.from({ length: columns * rows }, () => document.createElement('i')));
        }
      }
    }
    for (const [selector, layer] of this.layers) {
      if (!visible.has(selector)) { layer.remove(); this.layers.delete(selector); }
    }
    for (const el of this.observed) if (!used.has(el)) this.observer.unobserve(el);
    for (const el of used) if (!this.observed.has(el)) this.observer.observe(el);
    this.observed = used;
  }
}
