/**
 * Ajeito — Shadow DOM Host (`#ajeito-root`)
 * Isola 100% dos estilos da interface visual do Ajeito (Caixa de Seleção, Alças, HUD e TopBar)
 * para nunca sofrer interferência do CSS da aplicação do usuário e nunca vazar estilos.
 * Implementa os tokens do design system "Inspector UI3" (neutros opacos, um acento azul).
 * Entrada fina: o CSS vive em ./shadow-host/ (fragmentos compostos por ./shadow-host/styles.ts).
 */

import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';
import { composeIsolatedStylesheet } from './shadow-host/styles';

export type AjeitoToastVariant = 'info' | 'success' | 'warning' | 'warn' | 'error';

export class ShadowHost {
  private hostElement: HTMLElement;
  private shadowRoot: ShadowRoot;
  private overlayLayer: HTMLElement;
  private uiLayer: HTMLElement;
  private toastContainer: HTMLElement;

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
    this.toastContainer.setAttribute('aria-live', 'polite');

    this.shadowRoot.appendChild(this.overlayLayer);
    this.shadowRoot.appendChild(this.uiLayer);
    this.shadowRoot.appendChild(this.toastContainer);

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

  /**
   * Exibe uma notificação Toast flutuante não-bloqueante dentro do Shadow DOM.
   * Variantes: info | success | warning (alias legado: warn) | error.
   */
  public showToast(message: string, variant: AjeitoToastVariant = 'info', durationMs = 3200): void {
    const kind = variant === 'warn' ? 'warning' : variant;

    const toast = document.createElement('div');
    toast.className = `ajeito-toast ajeito-toast--${kind}`;
    toast.setAttribute('role', kind === 'error' || kind === 'warning' ? 'alert' : 'status');

    const icon = document.createElement('span');
    icon.className = 'ajeito-toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = ShadowHost.getToastIcon(kind);

    const text = document.createElement('span');
    text.className = 'ajeito-toast-message';
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);
    this.toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('ajeito-toast--visible');
    });

    setTimeout(() => {
      toast.classList.remove('ajeito-toast--visible');
      setTimeout(() => toast.remove(), 220);
    }, durationMs);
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
    this.hostElement.remove();
  }

  public static getIsolatedStylesheet(): string {
    return composeIsolatedStylesheet();
  }
}
