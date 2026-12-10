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

function findInlineCodeAncestor(node: Node | null, containerEl: HTMLElement): HTMLElement | null {
  let cur: HTMLElement | null =
    node && node.nodeType === 1 ? (node as HTMLElement) : node?.parentElement ?? null;
  while (cur && containerEl.contains(cur)) {
    if (cur.tagName === 'CODE') return cur;
    if (cur === containerEl) break;
    cur = cur.parentElement;
  }
  return null;
}

function findCodeInRange(range: Range | null, containerEl: HTMLElement): HTMLElement | null {
  if (!range) return null;
  const ancestor = findInlineCodeAncestor(range.startContainer, containerEl);
  if (ancestor) return ancestor;
  if (
    range.startContainer.nodeType === 1 &&
    range.startContainer === range.endContainer &&
    range.endOffset - range.startOffset === 1
  ) {
    const child = range.startContainer.childNodes[range.startOffset];
    if (child && child.nodeType === 1 && (child as HTMLElement).tagName === 'CODE') {
      return child as HTMLElement;
    }
  }
  return null;
}

export function toggleInlineCodeFormat(this: FloatingHUD, containerEl: HTMLElement): void {
  if (typeof window === 'undefined') return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  const codeEl = findInlineCodeAncestor(sel.anchorNode, containerEl) ?? findCodeInRange(range, containerEl);

  if (codeEl) {
    const parentNode = codeEl.parentNode;
    if (parentNode) {
      const first = codeEl.firstChild;
      const last = codeEl.lastChild;
      while (codeEl.firstChild) {
        parentNode.insertBefore(codeEl.firstChild, codeEl);
      }
      parentNode.removeChild(codeEl);
      if (first && last && typeof document.createRange === 'function') {
        const nextRange = document.createRange();
        nextRange.setStartBefore(first);
        nextRange.setEndAfter(last);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    }
  } else if (!range.collapsed) {
    const content = range.extractContents();
    const codeNode = document.createElement('code');
    codeNode.appendChild(content);
    range.insertNode(codeNode);
    range.selectNodeContents(codeNode);
    sel.removeAllRanges();
    sel.addRange(range);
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
  let savedRange: Range | null = null;
  let restoringForCommand = false;

  const saveSelection = () => {
    if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (el.contains(range.commonAncestorContainer)) {
      savedRange = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    if (!savedRange || typeof window === 'undefined' || typeof window.getSelection !== 'function') return;
    if (!el.contains(savedRange.commonAncestorContainer)) return;
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(savedRange.cloneRange());
  };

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
      savedRange = range.cloneRange();
    }
  }

  // 4. BARRA DE FERRAMENTAS FLUTUANTE DE RICH-TEXT & PRESERVAÇÃO
  let toolbar: HTMLElement | null = null;
  let positionToolbar = () => {};
  let updateButtonStates = () => {};

  const restoreHudFocus = () => {
    const edit = this.hudEl?.querySelector<HTMLElement>('#ajeito-hud-edit-text');
    const target = edit?.getClientRects().length ? edit : this.hudEl?.querySelector<HTMLElement>('#ajeito-hud-close');
    target?.focus({ preventScroll: true });
  };

  const getActiveToolbarElement = (): HTMLElement | null => {
    if (!toolbar) return null;
    const rootNode = typeof toolbar.getRootNode === 'function' ? toolbar.getRootNode() : null;
    const active =
      (rootNode && 'activeElement' in rootNode ? (rootNode as ShadowRoot | Document).activeElement : null) ||
      (typeof document !== 'undefined' ? document.activeElement : null);
    return active && toolbar.contains(active) ? (active as HTMLElement) : null;
  };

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
          <button type="button" class="ajeito-inline-btn" data-cmd="bold" aria-pressed="false" aria-label="Negrito (Ctrl+B)" title="Negrito (Ctrl+B)">${AjeitoIcons.bold(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="italic" aria-pressed="false" aria-label="Itálico (Ctrl+I)" title="Itálico (Ctrl+I)">${AjeitoIcons.italic(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="underline" aria-pressed="false" aria-label="Sublinhado (Ctrl+U)" title="Sublinhado (Ctrl+U)">${AjeitoIcons.underline(14)}</button>
          <button type="button" class="ajeito-inline-btn" data-cmd="code" aria-pressed="false" aria-label="Código (Ctrl+E)" title="Código (Ctrl+E)">${AjeitoIcons.code(14)}</button>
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
      if (!toolbar) return;
      const setPressed = (cmd: string, on: boolean) => {
        const btn = toolbar?.querySelector(`[data-cmd="${cmd}"]`);
        btn?.classList.toggle('ajeito-inline-btn--active', on);
        btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      if (typeof document.queryCommandState === 'function') {
        setPressed('bold', Boolean(document.queryCommandState('bold')));
        setPressed('italic', Boolean(document.queryCommandState('italic')));
        setPressed('underline', Boolean(document.queryCommandState('underline')));
      }
      const sel = typeof window !== 'undefined' && typeof window.getSelection === 'function' ? window.getSelection() : null;
      const activeRange =
        sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)
          ? sel.getRangeAt(0)
          : savedRange;
      setPressed('code', Boolean(findCodeInRange(activeRange, el)));
    };
    updateButtonStates();

    // Preserva a seleção de texto em cliques com o mouse sem executar comandos no mousedown (WCAG F54 / G90).
    toolbar.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    toolbar.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = (e.target as HTMLElement)?.closest('button') as HTMLElement | null;
      if (!target) return;

      const cmd = target.dataset.cmd;
      const action = target.dataset.action;

      if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline' || cmd === 'code') {
        const focusedToolbarBtn = getActiveToolbarElement();
        if (focusedToolbarBtn) {
          restoringForCommand = true;
          if (typeof el.focus === 'function') el.focus({ preventScroll: true });
          restoreSelection();
        } else {
          const sel = typeof window !== 'undefined' && typeof window.getSelection === 'function' ? window.getSelection() : null;
          if (!sel || sel.rangeCount === 0 || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
            restoreSelection();
          }
        }

        if (cmd === 'code') {
          this.toggleInlineCodeFormat(el);
        } else if (typeof document.execCommand === 'function') {
          document.execCommand(cmd, false);
        }
        saveSelection();
        updateButtonStates();

        if (focusedToolbarBtn) {
          target.focus({ preventScroll: true });
          restoringForCommand = false;
        }
      } else if (action === 'confirm') {
        finishEdit();
      } else if (action === 'cancel') {
        cancelEdit();
      }
    });

    toolbar.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancelEdit();
        restoreHudFocus();
        return;
      }
      if (e.key === 'Tab' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const firstBtn = toolbar?.querySelector<HTMLElement>('button');
        if (firstBtn && getActiveToolbarElement() === firstBtn) {
          e.preventDefault();
          restoringForCommand = true;
          if (typeof el.focus === 'function') el.focus({ preventScroll: true });
          restoreSelection();
          restoringForCommand = false;
        }
      }
    });

    toolbar.addEventListener('focusout', (e) => {
      if (restoringForCommand || isDone) return;
      const next = (e as FocusEvent).relatedTarget as Node | null;
      if (next && (toolbar?.contains(next) || el.contains(next))) return;
      finishEdit();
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
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (el.contains(target) || (toolbar && (toolbar.contains(target) || path.includes(toolbar)))) {
      return;
    }
    finishEdit();
  };

  const onSelectionChange = () => {
    saveSelection();
    updateButtonStates();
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
      document.removeEventListener('selectionchange', onSelectionChange);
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
      document.removeEventListener('selectionchange', onSelectionChange);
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
    if (restoringForCommand || isDone) return;
    saveSelection();
    const next = e.relatedTarget as Node | null;
    if (toolbar && next && toolbar.contains(next)) {
      return;
    }
    const toolbarRoot = toolbar && typeof toolbar.getRootNode === 'function' ? toolbar.getRootNode() : null;
    if (toolbar && next && toolbarRoot && 'host' in toolbarRoot && (toolbarRoot as ShadowRoot).host === next) {
      queueMicrotask(() => {
        if (isDone || restoringForCommand) return;
        const active = (toolbarRoot as ShadowRoot).activeElement;
        if (active && toolbar?.contains(active)) return;
        finishEdit();
      });
      return;
    }
    finishEdit();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && toolbar) {
      const firstBtn = toolbar.querySelector<HTMLElement>('button');
      if (firstBtn) {
        e.preventDefault();
        saveSelection();
        restoringForCommand = true;
        firstBtn.focus({ preventScroll: true });
        restoringForCommand = false;
        return;
      }
    }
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
        saveSelection();
        updateButtonStates();
      }
    } else if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      if (typeof document.execCommand === 'function') {
        document.execCommand('italic', false);
        saveSelection();
        updateButtonStates();
      }
    } else if (mod && e.key.toLowerCase() === 'u') {
      e.preventDefault();
      if (typeof document.execCommand === 'function') {
        document.execCommand('underline', false);
        saveSelection();
        updateButtonStates();
      }
    } else if (mod && (e.key === '`' || e.key.toLowerCase() === 'e')) {
      e.preventDefault();
      this.toggleInlineCodeFormat(el);
      saveSelection();
      updateButtonStates();
    } else if (e.key === 'Enter') {
      if (!e.shiftKey) {
        e.preventDefault();
        finishEdit();
        restoreHudFocus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
      restoreHudFocus();
    }
  };

  el.addEventListener('blur', onBlur);
  el.addEventListener('keydown', onKey);
  if (typeof document !== 'undefined') {
    document.addEventListener('selectionchange', onSelectionChange);
  }

  this.activeInlineEdit = {
    element: el,
    finish: finishEdit,
    cancel: cancelEdit,
  };
}
