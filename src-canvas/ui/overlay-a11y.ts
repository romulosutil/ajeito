/**
 * Ajeito — Helpers compartilhados de acessibilidade para overlays (diálogos, popovers e menus)
 * Centraliza descoberta de elementos focáveis visíveis em ordem DOM, fechamento por Escape com
 * escopo no overlay/ShadowRoot, restauração segura de foco e abertura modal de `<dialog>` com
 * fallback `inert` para ambientes de teste sem `showModal()`.
 */

const OVERLAY_FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, summary, [tabindex]';

export function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden || el.closest?.('[hidden]')) return false;
  if (typeof el.getClientRects === 'function') {
    return el.getClientRects().length > 0;
  }
  return el.style?.display !== 'none' && el.style?.visibility !== 'hidden';
}

export function getVisibleFocusables(root: ParentNode | null | undefined): HTMLElement[] {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  return Array.from(root.querySelectorAll<HTMLElement>(OVERLAY_FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || (el as HTMLButtonElement).disabled) return false;
    if (el.tagName === 'INPUT' && el.getAttribute('type') === 'hidden') return false;
    if (el.getAttribute('tabindex') === '-1') return false;
    return isElementVisible(el);
  });
}

export function getFirstVisibleFocusable(root: ParentNode | null | undefined): HTMLElement | null {
  return getVisibleFocusables(root)[0] ?? null;
}

export function restoreFocus(target: HTMLElement | null | undefined): boolean {
  if (!target || !target.isConnected) return false;
  if (target.hasAttribute('disabled') || (target as HTMLButtonElement).disabled) return false;
  if (!isElementVisible(target)) return false;
  target.focus?.({ preventScroll: true });
  return true;
}

export function bindEscapeDismiss(overlay: HTMLElement, onDismiss: () => void): () => void {
  const root = typeof overlay.getRootNode === 'function' ? overlay.getRootNode() : null;
  const rootTarget = root && root !== overlay && typeof (root as EventTarget).addEventListener === 'function'
    ? (root as EventTarget)
    : null;

  const handleKeyDown = (event: Event): void => {
    const e = event as KeyboardEvent;
    if (overlay.hidden || e.defaultPrevented || e.isComposing) return;
    if (e.key !== 'Escape' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (root && typeof (root as ParentNode).querySelector === 'function') {
      const openDialog = (root as ParentNode).querySelector('dialog[open]');
      if (openDialog && openDialog !== overlay) return;
    }
    e.preventDefault();
    e.stopPropagation();
    onDismiss();
  };

  overlay.addEventListener('keydown', handleKeyDown);
  rootTarget?.addEventListener('keydown', handleKeyDown);

  return () => {
    overlay.removeEventListener('keydown', handleKeyDown);
    rootTarget?.removeEventListener('keydown', handleKeyDown);
  };
}

const SKIP_INERT_TAGS = new Set(['STYLE', 'DATALIST', 'SCRIPT', 'LINK']);

/**
 * Abre um `<dialog>` como modal nativo via `showModal()`. Em ambientes sem suporte a `showModal()`
 * (como jsdom ou DOM falso de testes), aplica o atributo `open` e marca camadas irmãs dentro do
 * mesmo container/ShadowRoot como `inert`, restaurando-as ao fechar.
 */
export function openModalDialog(dialog: HTMLDialogElement): () => void {
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
    };
  }

  dialog.setAttribute('open', '');
  const parent = dialog.parentNode as ParentNode | null;
  const marked: HTMLElement[] = [];
  if (parent && parent.children) {
    for (const child of Array.from(parent.children) as HTMLElement[]) {
      if (child === dialog || SKIP_INERT_TAGS.has(child.tagName)) continue;
      if (child.hasAttribute('inert')) continue;
      child.setAttribute('inert', '');
      (child as HTMLElement & { inert?: boolean }).inert = true;
      marked.push(child);
    }
  }

  return () => {
    dialog.removeAttribute('open');
    for (const child of marked) {
      child.removeAttribute('inert');
      (child as HTMLElement & { inert?: boolean }).inert = false;
    }
  };
}
