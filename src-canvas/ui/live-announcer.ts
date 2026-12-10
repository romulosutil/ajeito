/**
 * Ajeito — LiveAnnouncer compartilhado dentro do Shadow DOM
 * Mantém duas regiões vivas persistentes e visualmente ocultas (`polite` e `assertive`)
 * montadas uma única vez no ShadowHost, usando troca via `textContent` em `requestAnimationFrame`
 * com debounce opcional para garantir anúncios confiáveis sem duplicação nem recriação de nós.
 */

export type LivePoliteness = 'polite' | 'assertive';

export interface LiveAnnounceOptions {
  politeness?: LivePoliteness;
  debounceMs?: number;
  key?: string;
}

export class LiveAnnouncer {
  private politeEl: HTMLElement;
  private assertiveEl: HTMLElement;
  private debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private frameIds: Partial<Record<LivePoliteness, number>> = {};
  private fallbackTimers: Partial<Record<LivePoliteness, ReturnType<typeof setTimeout>>> = {};

  constructor(container: ParentNode) {
    this.politeEl = document.createElement('div');
    this.politeEl.className = 'ajeito-sr-only ajeito-live-polite';
    this.politeEl.setAttribute('role', 'status');
    this.politeEl.setAttribute('aria-live', 'polite');
    this.politeEl.setAttribute('aria-atomic', 'true');

    this.assertiveEl = document.createElement('div');
    this.assertiveEl.className = 'ajeito-sr-only ajeito-live-assertive';
    this.assertiveEl.setAttribute('role', 'alert');
    this.assertiveEl.setAttribute('aria-live', 'assertive');
    this.assertiveEl.setAttribute('aria-atomic', 'true');

    container.appendChild(this.politeEl);
    container.appendChild(this.assertiveEl);
  }

  public getPoliteNode(): HTMLElement {
    return this.politeEl;
  }

  public getAssertiveNode(): HTMLElement {
    return this.assertiveEl;
  }

  public polite(message: string, debounceMs = 0, key?: string): void {
    this.announce(message, { politeness: 'polite', debounceMs, key });
  }

  public assertive(message: string, debounceMs = 0, key?: string): void {
    this.announce(message, { politeness: 'assertive', debounceMs, key });
  }

  public announce(message: string, options: LiveAnnounceOptions = {}): void {
    const text = String(message || '').trim();
    if (!text) return;
    const politeness: LivePoliteness = options.politeness === 'assertive' ? 'assertive' : 'polite';
    const debounceMs = options.debounceMs && options.debounceMs > 0 ? options.debounceMs : 0;
    const channelKey = options.key || politeness;

    const existingTimer = this.debounceTimers.get(channelKey);
    if (existingTimer !== undefined) {
      clearTimeout(existingTimer);
      this.debounceTimers.delete(channelKey);
    }

    if (debounceMs > 0) {
      const timer = setTimeout(() => {
        this.debounceTimers.delete(channelKey);
        this.flush(text, politeness);
      }, debounceMs);
      this.debounceTimers.set(channelKey, timer);
      return;
    }

    this.flush(text, politeness);
  }

  public clearChannel(key: string): void {
    const timer = this.debounceTimers.get(key);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.debounceTimers.delete(key);
    }
  }

  private flush(text: string, politeness: LivePoliteness): void {
    const target = politeness === 'assertive' ? this.assertiveEl : this.politeEl;
    const prevFrame = this.frameIds[politeness];
    if (prevFrame !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(prevFrame);
      delete this.frameIds[politeness];
    }
    const prevFallback = this.fallbackTimers[politeness];
    if (prevFallback !== undefined) {
      clearTimeout(prevFallback);
      delete this.fallbackTimers[politeness];
    }

    // Limpa antes de escrever no próximo frame para leitores de tela reanunciarem mensagens repetidas.
    target.textContent = '';

    if (typeof requestAnimationFrame === 'function') {
      this.frameIds[politeness] = requestAnimationFrame(() => {
        delete this.frameIds[politeness];
        target.textContent = text;
      });
    } else {
      this.fallbackTimers[politeness] = setTimeout(() => {
        delete this.fallbackTimers[politeness];
        target.textContent = text;
      }, 0);
    }
  }

  public destroy(): void {
    for (const timer of this.debounceTimers.values()) clearTimeout(timer);
    this.debounceTimers.clear();
    for (const politeness of ['polite', 'assertive'] as const) {
      const frame = this.frameIds[politeness];
      if (frame !== undefined && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      const fb = this.fallbackTimers[politeness];
      if (fb !== undefined) clearTimeout(fb);
    }
    this.frameIds = {};
    this.fallbackTimers = {};
    this.politeEl.remove();
    this.assertiveEl.remove();
  }
}
