const SCREEN_PRESETS = [
  ['mobile', 'Celular', 390],
  ['tablet', 'Tablet', 768],
  ['desktop', 'Desktop', 1440],
] as const;
const SCREEN_PREVIEW_ATTRIBUTE = 'data-ajeito-screen-preview';
const SCREEN_PREVIEW_ROUTE_ATTRIBUTE = 'data-ajeito-screen-preview-route';
const SCREEN_PREVIEW_DRAFT_ATTRIBUTE = 'data-ajeito-screen-preview-draft';

export function viewportBreakpoint(width: number): string {
  return width >= 1536 ? '2xl' : width >= 1280 ? 'xl' : width >= 1024 ? 'lg'
    : width >= 768 ? 'md' : width >= 640 ? 'sm' : 'xs';
}

export function isScreenPreviewFrame(): boolean {
  return Boolean(window.frameElement?.hasAttribute(SCREEN_PREVIEW_ATTRIBUTE));
}

export function screenPreviewDraftKey(): string | null {
  const frame = window.frameElement;
  if (!frame?.hasAttribute(SCREEN_PREVIEW_ATTRIBUTE) || frame.getAttribute(SCREEN_PREVIEW_ROUTE_ATTRIBUTE) !== window.location.pathname) {
    return null;
  }
  return frame.getAttribute(SCREEN_PREVIEW_DRAFT_ATTRIBUTE);
}

/** Uma viewport real da aplicação, com media queries, vh/vw e matchMedia nativos. */
export class ScreenPreview {
  private readonly shell = document.createElement('dialog');
  private frame: HTMLIFrameElement | null = null;
  private timer = 0;
  private ready = false;
  private readonly onCloseShortcut = (event: KeyboardEvent) => {
    if (!this.frame || event.isComposing || event.key !== 'Escape' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.close();
  };

  constructor(
    layer: HTMLElement,
    private script: Element | null,
    private onOpen: () => string | null,
    private onClose: (hadEditor: boolean) => void,
    private onError: (message: string) => void,
  ) {
    this.shell.className = 'ajeito-screen-preview';
    this.shell.setAttribute('aria-label', 'Prévia responsiva da aplicação');
    this.shell.innerHTML = `
      <div class="ajeito-screen-preview-controls" role="group" aria-label="Largura da tela">
        ${SCREEN_PRESETS.map(([id, label]) => `<button type="button" class="ajeito-btn" data-screen="${id}" aria-pressed="false">${label}</button>`).join('')}
        <span class="ajeito-badge ajeito-badge--mono" role="status"></span>
        <button type="button" class="ajeito-btn" data-screen-close aria-keyshortcuts="Shift+Escape"
          title="Voltar à tela atual (Shift+Esc)">Voltar à tela atual</button>
      </div>
      <div class="ajeito-screen-preview-area"></div>`;
    layer.append(this.shell);
    for (const button of this.shell.querySelectorAll<HTMLButtonElement>('[data-screen]')) {
      button.addEventListener('click', () => this.select(button.dataset.screen));
    }
    this.shell.querySelector('[data-screen-close]')?.addEventListener('click', () => this.close());
    this.shell.addEventListener('cancel', (event) => { event.preventDefault(); this.close(); });
    this.shell.addEventListener('keydown', this.onCloseShortcut);
  }

  public open(): void {
    if (this.frame) return;
    const draftKey = this.onOpen();
    if (!draftKey) return;
    this.shell.showModal();
    this.ready = false;
    const frame = document.createElement('iframe');
    frame.className = 'ajeito-screen-preview-frame';
    frame.title = 'Aplicação na largura selecionada';
    frame.setAttribute(SCREEN_PREVIEW_ATTRIBUTE, '');
    frame.setAttribute(SCREEN_PREVIEW_ROUTE_ATTRIBUTE, window.location.pathname);
    frame.setAttribute(SCREEN_PREVIEW_DRAFT_ATTRIBUTE, draftKey);
    frame.addEventListener('load', () => this.handleLoad(frame));
    frame.src = window.location.href;
    this.frame = frame;
    this.select('mobile');
    this.shell.querySelector('.ajeito-screen-preview-area')?.append(frame);
    this.shell.querySelector<HTMLElement>('[data-screen="mobile"]')?.focus();
    this.timer = window.setTimeout(() => this.fail(), 12000);
  }

  private select(preset: string | undefined): void {
    const entry = SCREEN_PRESETS.find(([id]) => id === preset);
    if (!this.frame || !entry) return;
    const [id, , width] = entry;
    this.frame.style.width = `${width}px`;
    const area = this.shell.querySelector<HTMLElement>('.ajeito-screen-preview-area');
    for (const button of this.shell.querySelectorAll<HTMLButtonElement>('[data-screen]')) {
      button.setAttribute('aria-pressed', String(button.dataset.screen === id));
    }
    const status = this.shell.querySelector('[role="status"]');
    if (status) status.textContent = `${width} px · ${viewportBreakpoint(width)}`;
    if (area) area.scrollLeft = Math.max(0, (width - area.clientWidth) / 2);
  }

  private handleLoad(frame: HTMLIFrameElement): void {
    if (frame !== this.frame) return;
    const doc = frame.contentDocument;
    if (!doc) { this.fail(); return; }
    if (doc.URL === 'about:blank') return;
    doc.defaultView?.addEventListener('keydown', this.onCloseShortcut, true);
    const isCurrentDocument = () => frame === this.frame && frame.contentDocument === doc;
    const mounted = () => {
      if (!isCurrentDocument()) return;
      this.ready = true;
      window.clearTimeout(this.timer);
    };
    if (doc.getElementById('ajeito-root')) { mounted(); return; }
    const src = this.script?.getAttribute('src');
    if (!src) { this.fail(); return; }
    const injected = doc.createElement('script');
    injected.src = new URL(src, document.baseURI).href;
    for (const attr of Array.from(this.script?.attributes || [])) {
      if (attr.name.startsWith('data-ajeito') || ['type', 'crossorigin', 'integrity', 'referrerpolicy'].includes(attr.name)) {
        injected.setAttribute(attr.name, attr.value);
      }
    }
    injected.onload = () => {
      if (!isCurrentDocument()) return;
      if (doc.getElementById('ajeito-root')) mounted();
      else this.fail();
    };
    injected.onerror = () => { if (isCurrentDocument()) this.fail(); };
    doc.head.append(injected);
  }

  private fail(): void {
    if (!this.frame) return;
    this.close();
    this.onError('Esta página impediu a abertura da prévia responsiva.');
  }

  private close(): void {
    if (!this.frame) return;
    window.clearTimeout(this.timer);
    this.frame.contentDocument?.defaultView?.removeEventListener('keydown', this.onCloseShortcut, true);
    this.frame.remove();
    this.frame = null;
    this.shell.close();
    this.onClose(this.ready);
  }
}
