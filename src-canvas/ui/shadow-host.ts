/**
 * Ajeito — Shadow DOM Host (`#ajeito-root`)
 * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
 * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
 * Implementa os tokens do design system "Inspector UI3" (neutros opacos, um acento azul).
 * Entrada fina: o CSS vive em ./shadow-host/ (fragmentos compostos por ./shadow-host/styles.ts).
 */

import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';
import { LiveAnnouncer } from './live-announcer';
import type { LiveAnnounceOptions } from './live-announcer';
import { composeIsolatedStylesheet } from './shadow-host/styles';

export type AjeitoToastVariant = 'info' | 'success' | 'warning' | 'warn' | 'error';

interface ActiveToastHandle {
  el: HTMLElement;
  dismiss: () => void;
  setGlobalKeepOpen: (keep: boolean) => void;
}

export class ShadowHost {
  private hostElement: HTMLElement;
  private shadowRoot: ShadowRoot;
  private overlayLayer: HTMLElement;
  private uiLayer: HTMLElement;
  private toastContainer: HTMLElement;
  private liveAnnouncer: LiveAnnouncer;
  private activeToasts: ActiveToastHandle[] = [];
  private keepToastsOpen = false;
  private statusBarEl: HTMLElement | null = null;
  private statusBarObserver: ResizeObserver | null = null;
  private boundUpdateToastOffset: (() => void) | null = null;

  constructor() {
    const existing = document.getElementById('ajeito-root');
    if (existing) {
      existing.remove();
    }

    this.hostElement = document.createElement('div');
    this.hostElement.id = 'ajeito-root';
    this.hostElement.setAttribute('data-ajeito-ignore', 'true');

    // Garante que o host ocupe a viewport sem bloquear cliques nas áreas vazias
    Object.assign(this.hostElement.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '2147483647',
      margin: '0',
      padding: '0',
      border: 'none',
      background: 'transparent',
    });

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = ShadowHost.getIsolatedStylesheet();
    this.shadowRoot.appendChild(styleEl);

    // Injeta o datalist com a paleta oficial do Tailwind CSS para os color pickers
    const datalistContainer = document.createElement('div');
    datalistContainer.innerHTML = SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette');
    if (datalistContainer.firstElementChild) {
      this.shadowRoot.appendChild(datalistContainer.firstElementChild);
    }

    this.overlayLayer = document.createElement('div');
    this.overlayLayer.className = 'ajeito-overlay-layer';

    this.uiLayer = document.createElement('div');
    this.uiLayer.className = 'ajeito-ui-layer';

    this.toastContainer = document.createElement('div');
    this.toastContainer.className = 'ajeito-toast-container';

    this.shadowRoot.appendChild(this.overlayLayer);
    this.shadowRoot.appendChild(this.uiLayer);
    this.shadowRoot.appendChild(this.toastContainer);

    this.liveAnnouncer = new LiveAnnouncer(this.shadowRoot);

    document.documentElement.appendChild(this.hostElement);
  }

  public getShadowRoot(): ShadowRoot {
    return this.shadowRoot;
  }

  public getOverlayLayer(): HTMLElement {
    return this.overlayLayer;
  }

  public getUILayer(): HTMLElement {
    return this.uiLayer;
  }

  public getLiveAnnouncer(): LiveAnnouncer {
    return this.liveAnnouncer;
  }

  public announce(message: string, options?: LiveAnnounceOptions): void {
    this.liveAnnouncer.announce(message, options);
  }

  public getKeepToastsOpen(): boolean {
    return this.keepToastsOpen;
  }

  public setKeepToastsOpen(keep: boolean): void {
    this.keepToastsOpen = Boolean(keep);
    for (const handle of this.activeToasts) {
      handle.setGlobalKeepOpen(this.keepToastsOpen);
    }
  }

  public toggleKeepToastsOpen(): boolean {
    this.setKeepToastsOpen(!this.keepToastsOpen);
    return this.keepToastsOpen;
  }

  public hasVisibleToast(): boolean {
    return this.activeToasts.length > 0;
  }

  /** Descarta o toast visível mais recente (ordem LIFO); retorna true se fechou algum. */
  public dismissLatestToast(): boolean {
    const latest = this.activeToasts[this.activeToasts.length - 1];
    if (!latest) return false;
    latest.dismiss();
    return true;
  }

  /** Observa `.ajeito-send-status` para manter os toasts sempre 12 px acima da barra de status. */
  public observeStatusBar(statusEl: HTMLElement): void {
    this.disconnectStatusBarObserver();
    this.statusBarEl = statusEl;
    const updateOffset = () => this.updateToastOffset();
    this.boundUpdateToastOffset = updateOffset;
    if (typeof ResizeObserver === 'function') {
      this.statusBarObserver = new ResizeObserver(updateOffset);
      this.statusBarObserver.observe(statusEl);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updateOffset);
      window.visualViewport?.addEventListener('resize', updateOffset);
      window.visualViewport?.addEventListener('scroll', updateOffset);
    }
    this.updateToastOffset();
  }

  public updateToastOffset(): void {
    const statusEl = this.statusBarEl;
    if (!statusEl || typeof window === 'undefined' || !window.innerHeight) return;
    const rect = statusEl.getBoundingClientRect();
    if (rect.height > 0) {
      const bottom = Math.max(68, Math.ceil(window.innerHeight - rect.top + 12));
      this.toastContainer.style.setProperty('--ajeito-toast-bottom', `${bottom}px`);
    } else {
      this.toastContainer.style.setProperty('--ajeito-toast-bottom', '68px');
    }
  }

  private disconnectStatusBarObserver(): void {
    this.statusBarObserver?.disconnect();
    this.statusBarObserver = null;
    if (this.boundUpdateToastOffset && typeof window !== 'undefined') {
      window.removeEventListener('resize', this.boundUpdateToastOffset);
      window.visualViewport?.removeEventListener('resize', this.boundUpdateToastOffset);
      window.visualViewport?.removeEventListener('scroll', this.boundUpdateToastOffset);
    }
    this.boundUpdateToastOffset = null;
    this.statusBarEl = null;
  }

  /**
   * Exibe uma notificação Toast flutuante não-bloqueante dentro do Shadow DOM.
   * Variantes: info | success | warning (alias legado: warn) | error.
   * `warning` e `error` permanecem abertos até o usuário fechar; `info` e `success` pausam
   * ao passar o ponteiro ou focar, oferecem botão de fixar e respeitam `keepToastsOpen`.
   */
  public showToast(message: string, variant: AjeitoToastVariant = 'info', durationMs = 3200): void {
    const kind = variant === 'warn' ? 'warning' : variant;
    const isPersistentVariant = kind === 'warning' || kind === 'error';

    this.liveAnnouncer.announce(message, {
      politeness: isPersistentVariant ? 'assertive' : 'polite',
    });

    this.updateToastOffset();

    const toast = document.createElement('div');
    toast.className = `ajeito-toast ajeito-toast--${kind}`;

    const body = document.createElement('div');
    body.className = 'ajeito-toast-body';

    const icon = document.createElement('span');
    icon.className = 'ajeito-toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = ShadowHost.getToastIcon(kind);

    const text = document.createElement('span');
    text.className = 'ajeito-toast-message';
    text.textContent = message;

    body.appendChild(icon);
    body.appendChild(text);

    const actions = document.createElement('div');
    actions.className = 'ajeito-toast-actions';

    let dismissed = false;
    let hovered = false;
    let focused = false;
    let pinned = !isPersistentVariant && this.keepToastsOpen;
    let remainingMs = Math.max(0, durationMs);
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let startedAt = 0;
    let pinBtn: HTMLButtonElement | null = null;

    const clearCountdown = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      clearCountdown();
      this.activeToasts = this.activeToasts.filter((item) => item.el !== toast);
      toast.classList.remove('ajeito-toast--visible');
      setTimeout(() => toast.remove(), 220);
    };

    const pauseCountdown = () => {
      if (isPersistentVariant || dismissed) return;
      if (timerId !== null) {
        remainingMs = Math.max(0, remainingMs - (Date.now() - startedAt));
        clearCountdown();
      }
      toast.classList.add('ajeito-toast--paused');
    };

    const resumeCountdown = () => {
      if (isPersistentVariant || dismissed || hovered || focused || pinned || this.keepToastsOpen) return;
      if (timerId !== null) return;
      toast.classList.remove('ajeito-toast--paused');
      startedAt = Date.now();
      timerId = setTimeout(dismiss, Math.max(50, remainingMs));
    };

    const syncPinVisual = () => {
      if (!pinBtn) return;
      const effectivePinned = pinned || this.keepToastsOpen;
      pinBtn.setAttribute('aria-pressed', String(effectivePinned));
      toast.classList.toggle('ajeito-toast--pinned', effectivePinned);
    };

    if (!isPersistentVariant) {
      toast.style.setProperty('--ajeito-toast-duration', `${Math.max(100, durationMs)}ms`);
      pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'ajeito-icon-btn ajeito-toast-pin';
      pinBtn.setAttribute('aria-label', 'Manter notificação aberta');
      pinBtn.setAttribute('title', 'Manter notificação aberta');
      pinBtn.setAttribute('aria-pressed', String(pinned));
      pinBtn.innerHTML = AjeitoIcons.pin(13);
      pinBtn.addEventListener('click', () => {
        pinned = !pinned;
        syncPinVisual();
        if (pinned || this.keepToastsOpen) pauseCountdown();
        else resumeCountdown();
      });
      actions.appendChild(pinBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ajeito-icon-btn ajeito-toast-close';
    closeBtn.setAttribute('aria-label', 'Fechar notificação');
    closeBtn.setAttribute('title', 'Fechar notificação');
    closeBtn.innerHTML = AjeitoIcons.x(14);
    closeBtn.addEventListener('click', dismiss);
    actions.appendChild(closeBtn);

    toast.appendChild(body);
    toast.appendChild(actions);

    if (!isPersistentVariant) {
      const progress = document.createElement('div');
      progress.className = 'ajeito-toast-progress';
      progress.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('div');
      bar.className = 'ajeito-toast-progress-bar';
      progress.appendChild(bar);
      toast.appendChild(progress);

      const handlePointerEnter = () => {
        hovered = true;
        pauseCountdown();
      };
      const handlePointerLeave = () => {
        hovered = false;
        resumeCountdown();
      };
      toast.addEventListener('pointerenter', handlePointerEnter);
      toast.addEventListener('mouseenter', handlePointerEnter);
      toast.addEventListener('pointerleave', handlePointerLeave);
      toast.addEventListener('mouseleave', handlePointerLeave);
      toast.addEventListener('focusin', () => {
        focused = true;
        pauseCountdown();
      });
      toast.addEventListener('focusout', (e: FocusEvent) => {
        const next = e.relatedTarget as Node | null;
        if (next && toast.contains(next)) return;
        focused = false;
        resumeCountdown();
      });
    }

    this.activeToasts.push({
      el: toast,
      dismiss,
      setGlobalKeepOpen: (keep) => {
        if (isPersistentVariant) return;
        syncPinVisual();
        if (keep) pauseCountdown();
        else resumeCountdown();
      },
    });

    this.toastContainer.appendChild(toast);
    syncPinVisual();

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        toast.classList.add('ajeito-toast--visible');
      });
    } else {
      toast.classList.add('ajeito-toast--visible');
    }

    if (!isPersistentVariant) {
      if (pinned || this.keepToastsOpen) pauseCountdown();
      else resumeCountdown();
    }
  }

  private static getToastIcon(kind: 'info' | 'success' | 'warning' | 'error'): string {
    switch (kind) {
      case 'success':
        return AjeitoIcons.checkCircle2(14);
      case 'warning':
        return AjeitoIcons.alertTriangle(14);
      case 'error':
        return AjeitoIcons.alertCircle(14);
      default:
        return AjeitoIcons.info(14);
    }
  }

  public destroy(): void {
    for (const handle of [...this.activeToasts]) {
      handle.dismiss();
    }
    this.activeToasts = [];
    this.disconnectStatusBarObserver();
    this.liveAnnouncer.destroy();
    this.hostElement.remove();
  }

  public static getIsolatedStylesheet(): string {
    return composeIsolatedStylesheet();
  }
}
