/**
 * Ajeito — Floating HUD: edição de texto inline
 * `contentEditable` com preservação de filhos JSX, rich-text e barra flutuante. Funções com `this` = FloatingHUD.
 */

import { detectInterpolations, detectPreservedChildren, extractRichTextTags } from '../../core/fiber-inspector';
import { AjeitoIcons } from '../icons';
import { openComponentTextControl } from './design-system-controls';
import type { FloatingHUD } from '../floating-hud';

/**
 * Localiza o primeiro nó de texto editável direto dentro do elemento ou de seus filhos,
 * ignorando elementos marcados como protegidos (ilhas void de ícones/badges).
 */
export function findFirstEditableTextNode(this: FloatingHUD, node: Node): Node | null {
  if (node.nodeType === 3 /* Node.TEXT_NODE */) {
    if ((node.textContent || '').trim().length > 0) {
      return node;
    }
  }
  for (let i = 0; i < node.childNodes.length; i++) {
    const child = node.childNodes[i];
    if (child.nodeType === 1 /* Node.ELEMENT_NODE */) {
      const childEl = child as HTMLElement;
      if (
        childEl.getAttribute('contenteditable') === 'false' ||
        childEl.getAttribute('data-ajeito-preserved') === 'true'
      ) {
        continue; // Pula ícones e nós filhos protegidos
      }
    }
    const found = this.findFirstEditableTextNode(child);
    if (found) return found;
  }
  return null;
}

export function toggleInlineCodeFormat(this: FloatingHUD, containerEl: HTMLElement): void {
  if (typeof window === 'undefined') return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);

  let parent = sel.anchorNode?.parentElement;
  let codeEl: HTMLElement | null = null;
  while (parent && containerEl.contains(parent)) {
    if (parent.tagName === 'CODE') {
      codeEl = parent;
      break;
    }
    parent = parent.parentElement;
  }

  if (codeEl) {
    const parentNode = codeEl.parentNode;
    if (parentNode) {
      while (codeEl.firstChild) {
        parentNode.insertBefore(codeEl.firstChild, codeEl);
      }
      parentNode.removeChild(codeEl);
    }
  } else if (!range.collapsed) {
    const content = range.extractContents();
    const codeNode = document.createElement('code');
    codeNode.appendChild(content);
    range.insertNode(codeNode);
    range.selectNodeContents(codeNode);
  }
}

export function removeInlineToolbar(this: FloatingHUD): void {
  if (this.inlineToolbarEl) {
    this.inlineToolbarEl.remove();
    this.inlineToolbarEl = null;
  }
}

/**
 * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão,
 * garantindo a preservação cirúrgica de nós filhos JSX (ícones SVG, badges e slots), detecção
 * de interpolações dinâmicas e suporte completo a atalhos e barra flutuante de rich-text.
 */
export function enableInlineTextEdit(this: FloatingHUD, el: HTMLElement): void {
  if (this.activeInlineEdit) {
    this.finishCurrentInlineEdit();
  }
  if (openComponentTextControl.call(this, el)) return;

  const originalHtml = el.innerHTML;
  const originalText = el.textContent || '';

  this.removeInlineToolbar();

  // 1. ANÁLISE DE FILHOS ESTRUTURAIS E INTERPOLAÇÕES
  const preservedChildren = detectPreservedChildren(el);
  const interpInfo = detectInterpolations(el);
  const hasPreserved = preservedChildren.length > 0;
  const hasInterp = interpInfo.hasInterpolations;

  const protectedElements: Array<{
    el: HTMLElement;
    prevContentEditable: string | null;
    hadInlineStyle: boolean;
    prevUserSelect: string;
    prevPointerEvents: string;
  }> = [];

  // 2. ISOLAMENTO E PROTEÇÃO DE NÓS FILHOS (Ícones, Badges, Slots)
  Array.from(el.childNodes).forEach((node) => {
    if (node.nodeType === 1 /* Node.ELEMENT_NODE */) {
      const childEl = node as HTMLElement;
      const tag = childEl.tagName.toLowerCase();
      const isRichTextFormatTag = ['strong', 'b', 'em', 'i', 'u', 'code', 's', 'del', 'br'].includes(tag);
      if (!isRichTextFormatTag) {
        protectedElements.push({
          el: childEl,
          prevContentEditable: childEl.getAttribute('contenteditable'),
          hadInlineStyle: childEl.hasAttribute('style'),
          prevUserSelect: childEl.style.userSelect,
          prevPointerEvents: childEl.style.pointerEvents,
        });
        childEl.setAttribute('contenteditable', 'false');
        childEl.setAttribute('data-ajeito-preserved', 'true');
        childEl.style.userSelect = 'none';
        childEl.style.pointerEvents = 'none';
      }
    }
  });

  // Atributo `contenteditable` ORIGINAL do elemento (null = ausente): restaurado exatamente na saída,
  // em vez de deixar `contenteditable="false"` (que mudaria o DOM/semântica do app do usuário).
  const prevContentEditableAttr = el.getAttribute('contenteditable');
  const restoreContentEditable = () => {
    if (prevContentEditableAttr === null) {
      el.removeAttribute('contenteditable');
    } else {
      el.setAttribute('contenteditable', prevContentEditableAttr);
    }
  };

  this.shield.setInlineEditingText(true);
  el.setAttribute('contenteditable', 'true');
  if (typeof el.focus === 'function') el.focus();

  // 3. SELEÇÃO CIRÚRGICA: Seleciona apenas o nó de texto, NUNCA o elemento inteiro
  if (typeof window !== 'undefined' && typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      const targetTextNode = this.findFirstEditableTextNode(el);
      if (targetTextNode) {
        range.selectNodeContents(targetTextNode);
      } else {
        range.selectNodeContents(el);
      }
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  // 4. BARRA DE FERRAMENTAS FLUTUANTE DE RICH-TEXT & PRESERVAÇÃO
  let toolbar: HTMLElement | null = null;
  let positionToolbar = () => {};
  let updateButtonStates = () => {};

  if (typeof document !== 'undefined' && typeof document.createElement === 'function' && this.uiLayer) {
    toolbar = document.createElement('div');
    toolbar.className = 'ajeito-inline-toolbar';

    let badgesHtml = '';
    if (hasPreserved) {
      const count = preservedChildren.length;
      const label = count === 1 ? '1 ícone preservado' : `${count} ícones preservados`;
      badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--preserved" title="Ícones e filhos JSX ficam protegidos durante a edição">${AjeitoIcons.lock(10)}${label}</span>`;
    }
    if (hasInterp) {
      badgesHtml += `<span class="ajeito-inline-badge ajeito-inline-badge--interp" title="Expressão dinâmica detectada — será mantida no código">${AjeitoIcons.code(10)}Expressão JSX</span>`;
    }

    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'Formatação do texto');
    toolbar.innerHTML = `
        ${badgesHtml ? `${badgesHtml}<div class="ajeito-inline-divider" aria-hidden="true"></div>` : ''}
        <div class="ajeito-inline-group">
          <button type="button" class="ajeito-inline-btn" data-cmd="bold" aria-label="Negrito (Ctrl+B)" title="Negrito (Ctrl+B)">${AjeitoIcons.bold(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="italic" aria-label="Itálico (Ctrl+I)" title="Itálico (Ctrl+I)">${AjeitoIcons.italic(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="underline" aria-label="Sublinhado (Ctrl+U)" title="Sublinhado (Ctrl+U)">${AjeitoIcons.underline(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="code" aria-label="Código (Ctrl+E)" title="Código (Ctrl+E)">${AjeitoIcons.code(14)}</button>
        </div>
        <div class="ajeito-inline-divider" aria-hidden="true"></div>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--confirm" data-action="confirm" aria-label="Confirmar (Enter)" title="Confirmar (Enter)">${AjeitoIcons.check(14)}</button>
        <button type="button" class="ajeito-inline-action ajeito-inline-action--cancel" data-action="cancel" aria-label="Cancelar (Esc)" title="Cancelar (Esc)">${AjeitoIcons.x(14)}</button>
      `;

    this.uiLayer.appendChild(toolbar);
    this.inlineToolbarEl = toolbar;

    positionToolbar = () => {
      if (!toolbar || typeof el.getBoundingClientRect !== 'function') return;
      const rect = el.getBoundingClientRect();
      const tbWidth = toolbar.offsetWidth || 230;
      const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
      let left = rect.left + rect.width / 2 - tbWidth / 2;
      left = Math.max(12, Math.min(winWidth - tbWidth - 12, left));
      let top = rect.top - 42;
      if (top < 10) {
        top = rect.bottom + 8;
      }
      toolbar.style.left = `${Math.round(left)}px`;
      toolbar.style.top = `${Math.round(top)}px`;
    };
    positionToolbar();

    updateButtonStates = () => {
      if (!toolbar || typeof document.queryCommandState !== 'function') return;
      const isBold = document.queryCommandState('bold');
      const isItalic = document.queryCommandState('italic');
      const isUnderline = document.queryCommandState('underline');
      const setPressed = (cmd: string, on: boolean) => {
        const btn = toolbar?.querySelector(`[data-cmd="${cmd}"]`);
        btn?.classList.toggle('ajeito-inline-btn--active', on);
        btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      setPressed('bold', Boolean(isBold));
      setPressed('italic', Boolean(isItalic));
      setPressed('underline', Boolean(isUnderline));
    };

    toolbar.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const target = (e.target as HTMLElement)?.closest('button') as HTMLElement | null;
      if (!target) return;

      const cmd = target.dataset.cmd;
      const action = target.dataset.action;

      if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
        if (typeof document.execCommand === 'function') {
          document.execCommand(cmd, false);
          updateButtonStates();
        }
      } else if (cmd === 'code') {
        this.toggleInlineCodeFormat(el);
      } else if (action === 'confirm') {
        finishEdit();
      } else if (action === 'cancel') {
        cancelEdit();
      }
    });
  }

  const cleanupProtectedElements = () => {
    protectedElements.forEach(({ el: child, prevContentEditable, hadInlineStyle, prevUserSelect, prevPointerEvents }) => {
      if (prevContentEditable !== null) {
        child.setAttribute('contenteditable', prevContentEditable);
      } else {
        child.removeAttribute('contenteditable');
      }
      child.removeAttribute('data-ajeito-preserved');
      child.style.userSelect = prevUserSelect;
      child.style.pointerEvents = prevPointerEvents;
      if (!hadInlineStyle && !child.style.cssText) child.removeAttribute('style');
    });
  };

  let isDone = false;

  const onWindowPointerDown = (e: MouseEvent | PointerEvent) => {
    const target = e.target as Node | null;
    if (!target) return;
    if (el.contains(target) || (toolbar && toolbar.contains(target))) {
      return;
    }
    finishEdit();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', onWindowPointerDown, true);
  }

  const cancelEdit = () => {
    if (isDone) return;
    isDone = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', onWindowPointerDown, true);
    }
    this.activeInlineEdit = null;
    el.removeEventListener('blur', onBlur);
    el.removeEventListener('keydown', onKey);
    if (typeof document !== 'undefined') {
      document.removeEventListener('selectionchange', updateButtonStates);
    }

    el.innerHTML = originalHtml;
    cleanupProtectedElements();
    restoreContentEditable();
    this.shield.setInlineEditingText(false);
    this.removeInlineToolbar();
    this.onUpdateOverlay();
  };

  const finishEdit = () => {
    if (isDone) return;
    isDone = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', onWindowPointerDown, true);
    }
    this.activeInlineEdit = null;
    el.removeEventListener('blur', onBlur);
    el.removeEventListener('keydown', onKey);
    if (typeof document !== 'undefined') {
      document.removeEventListener('selectionchange', updateButtonStates);
    }

    cleanupProtectedElements();
    restoreContentEditable();
    this.shield.setInlineEditingText(false);
    this.removeInlineToolbar();

    const updatedText = el.textContent || '';
    const updatedHtml = el.innerHTML;
    const richTextTags = extractRichTextTags(el);

    if (originalText !== updatedText || originalHtml !== updatedHtml) {
      this.store.recordTextChange(el, originalText, updatedText, {
        originalHtml,
        currentHtml: updatedHtml,
        preservedChildren,
        hasInterpolations: hasInterp,
        interpolationHints: interpInfo.interpolationHints,
        richTextTags,
      });
    }

    this.onUpdateOverlay();
  };

  const onBlur = (e: FocusEvent) => {
    if (toolbar && e.relatedTarget && toolbar.contains(e.relatedTarget as Node)) {
      return;
    }
    finishEdit();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing || e.keyCode === 229) return;
    const restoreFocus = () => {
      const edit = this.hudEl?.querySelector<HTMLElement>('#ajeito-hud-edit-text');
      const target = edit?.getClientRects().length ? edit : this.hudEl?.querySelector<HTMLElement>('#ajeito-hud-close');
      target?.focus({ preventScroll: true });
    };
    // Em um <button contenteditable>, o Chrome usa Espaço para ativar o botão.
    // Insira o espaço pelo editor para preservar a seleção e o undo nativos.
    if (el.tagName === 'BUTTON' && e.key === ' ' && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof document.execCommand === 'function') document.execCommand('insertText', false, ' ');
      return;
    }
    const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
    const mod = isMac ? e.metaKey : e.ctrlKey;

    if (mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      if (typeof document.execCommand === 'function') {
        document.execCommand('bold', false);
        updateButtonStates();
      }
    } else if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      if (typeof document.execCommand === 'function') {
        document.execCommand('italic', false);
        updateButtonStates();
      }
    } else if (mod && e.key.toLowerCase() === 'u') {
      e.preventDefault();
      if (typeof document.execCommand === 'function') {
        document.execCommand('underline', false);
        updateButtonStates();
      }
    } else if (mod && (e.key === '`' || e.key.toLowerCase() === 'e')) {
      e.preventDefault();
      this.toggleInlineCodeFormat(el);
    } else if (e.key === 'Enter') {
      if (!e.shiftKey) {
        e.preventDefault();
        finishEdit();
        restoreFocus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
      restoreFocus();
    }
  };

  el.addEventListener('blur', onBlur);
  el.addEventListener('keydown', onKey);
  if (typeof document !== 'undefined') {
    document.addEventListener('selectionchange', updateButtonStates);
  }

  this.activeInlineEdit = {
    element: el,
    finish: finishEdit,
    cancel: cancelEdit,
  };
}
