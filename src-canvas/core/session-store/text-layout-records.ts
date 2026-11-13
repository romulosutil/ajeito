/**
 * Ajeito — Session Store (texto e layout): edição de texto inline, nudge de posição, animação FLIP e
 * reordenação de irmãos no DOM (com `layoutAction` para o agente).
 */

import type { CanvasActionType, ElementModificationRecord, NudgeLayoutTranslation, NudgeOffsetDiff, PreservedChildNodeInfo, RichTextFormatTag, TextContentDiff, TextEditDetails } from '../../types/schema';
import {
  buildDeterministicSelector,
  findReactFiberOnElement,
} from '../fiber-inspector';
import { SelectionEngine } from '../selection-engine';
import { SessionStoreStyleRecords } from './style-records';
import { SessionStoreRecords } from './records';

export class SessionStoreTextLayoutRecords extends SessionStoreStyleRecords {
  /**
   * Registra edição de texto inline (`dblclick`), com suporte à preservação cirúrgica de nós filhos
   * (ícones JSX, badges e slots), detecção de interpolações dinâmicas e formatação rich-text.
   */
  public recordTextChange(
    el: HTMLElement,
    originalText: string,
    newText: string,
    details?: TextEditDetails
  ): void {
    if (originalText === newText && (!details?.originalHtml || details.originalHtml === details.currentHtml)) {
      return;
    }
    const record = this.ensureRecord(el);
    const existing = record.textDiff;
    const flagsBefore = [...record.canvasActions];
    const hasPreserved = Boolean(details?.preservedChildren && details.preservedChildren.length > 0);
    const hasInterp = Boolean(details?.hasInterpolations);

    let suggested = details?.suggestedReplacement;
    if (!suggested) {
      if (hasPreserved) {
        const firstIcon = details?.preservedChildren?.find((c) => c.type === 'icon');
        const iconName = firstIcon?.fiberComponentName || (firstIcon?.tagName ? `<${firstIcon.tagName} />` : 'ícone filho');
        suggested = `Substitua cirurgicamente apenas o nó de texto '${originalText.trim()}' por '${newText.trim()}', preservando o ${iconName} e a integridade de tags JSX filhas.`;
      } else if (hasInterp) {
        suggested = `Preserve as interpolações dinâmicas JSX ({...}) intactas, substituindo apenas a parte estática do texto '${originalText.trim()}' por '${newText.trim()}'.`;
      } else {
        suggested = `Substitua o texto '${originalText.trim()}' por '${newText.trim()}'.`;
      }
    }

    // Voltou ao texto ORIGINAL (a→b→a): nada a reportar. O undo ainda restaura o textDiff anterior.
    const revertsToOriginal =
      Boolean(existing?.changed) &&
      existing!.original === newText &&
      (!existing!.originalHtml || !details?.currentHtml || existing!.originalHtml === details.currentHtml);

    if (revertsToOriginal) {
      delete record.textDiff;
      record.canvasActions = record.canvasActions.filter((a) => a !== 'text-edited');
      this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
      return;
    }

    record.textDiff = {
      changed: true,
      original: existing ? existing.original : originalText,
      current: newText,
      originalHtml: existing?.originalHtml || details?.originalHtml,
      currentHtml: details?.currentHtml,
      hasPreservedChildren: hasPreserved,
      preservedChildren: details?.preservedChildren || existing?.preservedChildren || [],
      hasInterpolations: hasInterp,
      interpolationHints: details?.interpolationHints || existing?.interpolationHints || [],
      richTextTags: details?.richTextTags || existing?.richTextTags || [],
      suggestedReplacement: suggested,
    };

    // Quando o usuário edita o texto de um card em lista, o padrão natural é apenas aquele card
    if (record.listContext.isLikelyListItem) {
      record.listContext.listScope = 'single-item';
    }
    this.addActionFlag(record, 'text-edited');

    this.pushTextUndo(el, record, existing, flagsBefore, originalText, newText, details);
  }

  protected pushTextUndo(
    el: HTMLElement,
    record: ElementModificationRecord,
    previousTextDiff: TextContentDiff | undefined,
    flagsBefore: CanvasActionType[],
    originalText: string,
    newText: string,
    details: TextEditDetails | undefined
  ): void {
    this.undoStack.push({
      element: el,
      selectorPath: buildDeterministicSelector(el),
      type: 'text',
      previousText: originalText,
      newText,
      previousHtml: details?.originalHtml,
      newHtml: details?.currentHtml,
      textDetails: details,
      previousTextDiff,
      ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
    });

    if (!this.isPerformingRedo) {
      this.redoStack = [];
    }

    this.persistToLocalStorage();
    this.emitChange();
  }

  /**
   * Registra deslocamento visual (Nudge por arraste com Alt ou setas do teclado)
   * com tradução arquitetural inteligente para auto-margin (ml-auto, mt-auto),
   * gap no container pai (gap-*, gap-x-*, gap-y-*) ou margem pontual (mt-*, ml-*).
   */
  public recordNudgeOffset(
    el: HTMLElement,
    deltaX: number,
    deltaY: number,
    exactValueRequested: boolean,
    override?: Partial<NudgeOffsetDiff>
  ): NudgeOffsetDiff {
    const record = this.ensureRecord(el);
    record.geometryDiff = record.geometryDiff || {};

    // O deslocamento reportado é o TOTAL acumulado em relação às margens originais (styleDiff),
    // não só o delta da última tecla/arraste. Antes, 2× → (1px cada) virava "ml-[1px]" e um nudge
    // vertical seguinte apagava o eixo X da sugestão.
    if (!override) {
      const totalFromDiff = (prop: string, fallback: number): number => {
        const d = record.styleDiff[prop];
        if (!d || !/px$/.test(String(d.after)) || !/px$/.test(String(d.before))) return fallback;
        const a = parseFloat(d.after);
        const b = parseFloat(d.before);
        return Number.isFinite(a) && Number.isFinite(b) ? a - b : fallback;
      };
      deltaX = totalFromDiff('marginLeft', deltaX);
      deltaY = totalFromDiff('marginTop', deltaY);
    }

    const toTw = (prefix: string, px: number) => {
      if (px === 0) return '';
      const unit = px / 4;
      return Number.isInteger(unit) && unit > 0 ? `${prefix}-${unit}` : `${prefix}-[${px}px]`;
    };

    let layoutTranslation: NudgeLayoutTranslation = override?.layoutTranslation || 'margin';
    let suggestedCss = override?.suggestedCss;
    let suggestedParentCss = override?.suggestedParentCss;
    let autoMarginDirection = override?.autoMarginDirection;
    let gapValuePx = override?.gapValuePx;

    const parent = el.parentElement;
    if (!override?.layoutTranslation && parent && parent !== document.body) {
      const parentComputed = window.getComputedStyle(parent);
      const isFlex = parentComputed.display.includes('flex');
      const isGrid = parentComputed.display.includes('grid');
      const flexDir = parentComputed.flexDirection;
      const isRow = isGrid || (isFlex && !flexDir.startsWith('column'));
      const isColumn = isFlex && flexDir.startsWith('column');

      const siblings = Array.from(parent.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement && c !== el && c.id !== 'ajeito-root'
      );

      const elRect = el.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();

      // 1. Árvore de Decisão: Empurrão de Extremidade (Auto-Margin)
      if (isFlex) {
        if (isRow && deltaX > 0) {
          const padRight = parseFloat(parentComputed.paddingRight || '0') || 0;
          const distRight = parentRect.right - elRect.right - padRight;
          if (distRight <= 24 && deltaX >= 16) {
            layoutTranslation = 'auto-margin';
            autoMarginDirection = 'left';
            suggestedCss = 'ml-auto';
          }
        } else if (isRow && deltaX < 0) {
          const padLeft = parseFloat(parentComputed.paddingLeft || '0') || 0;
          const distLeft = elRect.left - parentRect.left - padLeft;
          if (distLeft <= 24 && deltaX <= -16) {
            layoutTranslation = 'auto-margin';
            autoMarginDirection = 'right';
            suggestedCss = 'mr-auto';
          }
        } else if (isColumn && deltaY > 0) {
          const padBottom = parseFloat(parentComputed.paddingBottom || '0') || 0;
          const distBottom = parentRect.bottom - elRect.bottom - padBottom;
          if (distBottom <= 24 && deltaY >= 16) {
            layoutTranslation = 'auto-margin';
            autoMarginDirection = 'top';
            suggestedCss = 'mt-auto';
          }
        } else if (isColumn && deltaY < 0) {
          const padTop = parseFloat(parentComputed.paddingTop || '0') || 0;
          const distTop = elRect.top - parentRect.top - padTop;
          if (distTop <= 24 && deltaY <= -16) {
            layoutTranslation = 'auto-margin';
            autoMarginDirection = 'bottom';
            suggestedCss = 'mb-auto';
          }
        }
      }

      // 2. Árvore de Decisão: Afastamento entre Irmãos (Gap)
      if (layoutTranslation === 'margin' && (isFlex || isGrid) && siblings.length >= 1) {
        if (isRow && Math.abs(deltaX) >= 4) {
          const curGap = parseFloat(parentComputed.columnGap || parentComputed.gap || '0') || 0;
          const snap = (v: number) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
          const nextGap = Math.max(0, snap(curGap + Math.abs(deltaX)));
          const unit = nextGap / 4;
          const cls = Number.isInteger(unit) && unit > 0
            ? (isGrid ? `gap-${unit}` : `gap-x-${unit}`)
            : (isGrid ? `gap-[${nextGap}px]` : `gap-x-[${nextGap}px]`);
          layoutTranslation = 'gap';
          gapValuePx = nextGap;
          suggestedParentCss = cls;
          suggestedCss = cls;
        } else if (isColumn && Math.abs(deltaY) >= 4) {
          const curGap = parseFloat(parentComputed.rowGap || parentComputed.gap || '0') || 0;
          const snap = (v: number) => (exactValueRequested ? Math.round(v) : Math.round(v / 4) * 4);
          const nextGap = Math.max(0, snap(curGap + Math.abs(deltaY)));
          const unit = nextGap / 4;
          const cls = Number.isInteger(unit) && unit > 0
            ? `gap-y-${unit}`
            : `gap-y-[${nextGap}px]`;
          layoutTranslation = 'gap';
          gapValuePx = nextGap;
          suggestedParentCss = cls;
          suggestedCss = cls;
        }
      }
    }

    if (!suggestedCss) {
      suggestedCss = [toTw('mt', Math.round(deltaY)), toTw('ml', Math.round(deltaX))]
        .filter(Boolean)
        .join(' ') || 'mt-0';
    }

    const nudgeResult: NudgeOffsetDiff = {
      deltaX: Math.round(deltaX),
      deltaY: Math.round(deltaY),
      suggestedCss,
      exactValueRequested,
      layoutTranslation,
      suggestedParentCss,
      autoMarginDirection,
      gapValuePx,
    };

    record.geometryDiff.nudgeOffset = nudgeResult;
    this.addActionFlag(record, 'drag-nudged');
    // Persiste também a sugestão de nudge (antes o localStorage ficava um passo atrás).
    this.persistToLocalStorage();
    this.emitChange();
    return nudgeResult;
  }

  /**
   * Executa animação fluida FLIP (First, Last, Invert, Play) ao alterar elementos no DOM.
   * Transiciona os irmãos suavemente de sua posição inicial para a posição final com curva de interpolação bezier.
   */
  public static animateFlip(
    container: HTMLElement,
    mutateFn: () => void,
    duration = 260
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      if (
        typeof window === 'undefined' ||
        typeof requestAnimationFrame === 'undefined' ||
        !container ||
        typeof container.getBoundingClientRect !== 'function'
      ) {
        mutateFn();
        resolve();
        return;
      }

      const children = Array.from(container.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
      );

      // 1. FIRST: Coordenadas iniciais
      const firstRects = new Map<HTMLElement, DOMRect>();
      for (const child of children) {
        firstRects.set(child, child.getBoundingClientRect());
      }

      // 2. LAST: Mutação no DOM
      mutateFn();

      // 3. INVERT: Mede coordenadas finais e calcula delta
      const toAnimate: { el: HTMLElement; dx: number; dy: number }[] = [];
      for (const child of children) {
        const first = firstRects.get(child);
        if (!first) continue;
        const last = child.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          toAnimate.push({ el: child, dx, dy });
          child.style.transition = 'none';
          child.style.transform = `translate(${dx}px, ${dy}px)`;
          child.style.willChange = 'transform';
        }
      }

      if (toAnimate.length === 0) {
        resolve();
        return;
      }

      // 4. PLAY: No frame seguinte, remove o transform e aplica a transição suave
      requestAnimationFrame(() => {
        for (const item of toAnimate) {
          void item.el.offsetWidth; // Força reflow síncrono do layout
        }

        requestAnimationFrame(() => {
          let completed = 0;
          const total = toAnimate.length;
          const cleanup = (el: HTMLElement) => {
            el.style.transition = '';
            el.style.transform = '';
            el.style.willChange = '';
            completed++;
            if (completed >= total) {
              resolve();
            }
          };

          for (const item of toAnimate) {
            item.el.style.transition = `transform ${duration}ms cubic-bezier(0.2, 0, 0, 1)`;
            item.el.style.transform = '';

            let cleaned = false;
            const handler = (evt: Event) => {
              if (evt.target === item.el && (evt as TransitionEvent).propertyName === 'transform') {
                if (cleaned) return;
                cleaned = true;
                item.el.removeEventListener('transitionend', handler);
                cleanup(item.el);
              }
            };

            item.el.addEventListener('transitionend', handler);

            // Timeout de segurança caso o transitionend não seja disparado
            setTimeout(() => {
              if (cleaned) return;
              cleaned = true;
              item.el.removeEventListener('transitionend', handler);
              cleanup(item.el);
            }, duration + 60);
          }
        });
      });
    });
  }

  /**
   * Reordena fisicamente o elemento no DOM dentro do container pai com animação fluida FLIP,
   * detecta se é uma iteração de lista .map() (inclusive chaves do React Fiber)
   * e grava layoutAction estruturado para o Agente reordenar o JSX ou o array correspondente.
   */
  public recordReorderInParent(
    el: HTMLElement,
    parent: HTMLElement,
    previousIndex: number,
    newIndex: number
  ): void {
    if (previousIndex === newIndex) return;
    const previousSibling = el.nextSibling;
    const siblings = Array.from(parent.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c.id !== 'ajeito-root'
    );
    const targetSibling = siblings[newIndex];
    if (!targetSibling) return;
    // Posição serializável do irmão seguinte (entre os filhos, sem o próprio el); -1 = era o último
    const elPos = siblings.indexOf(el);
    const previousSiblingIndex = elPos >= 0 ? (elPos < siblings.length - 1 ? elPos : -1) : undefined;

    // Detecção de lista (.map() / v-for / React Fiber)
    const listCtx = SelectionEngine.detectListContext(el);
    const fiber = findReactFiberOnElement(el);
    const itemKey = fiber && fiber.key != null ? String(fiber.key) : null;
    const siblingKeys = siblings.map((s) => {
      const fib = findReactFiberOnElement(s);
      return fib && fib.key != null ? String(fib.key) : null;
    });
    const hasAnyKeys = siblingKeys.some((k) => k !== null);
    const isMapList = listCtx.isLikelyListItem || hasAnyKeys;

    // Mutação DOM sob Animação Fluida FLIP
    SessionStoreTextLayoutRecords.animateFlip(parent, () => {
      if (newIndex > previousIndex) {
        parent.insertBefore(el, targetSibling.nextSibling);
      } else {
        parent.insertBefore(el, targetSibling);
      }
    });

    const record = this.ensureRecord(el);
    const flagsBefore = [...record.canvasActions];
    record.layoutAction = {
      type: 'reorder-in-parent',
      previousIndex,
      newIndex,
      parentSelector: buildDeterministicSelector(parent),
      isMapList,
      itemKey,
      siblingKeys: hasAnyKeys ? siblingKeys : undefined,
      suggestedAction: isMapList
        ? `Reordenar item de índice ${previousIndex} (${itemKey ? `key: "${itemKey}"` : 'item'}) para índice ${newIndex} no array de dados do .map()`
        : `Mover nó JSX de índice ${previousIndex} para índice ${newIndex} no container pai`,
    };

    if (isMapList) {
      record.listContext.isLikelyListItem = true;
      record.listContext.itemIndex = newIndex;
      record.listContext.isMapIteration = true;
      record.listContext.itemKey = itemKey;
    }

    this.addActionFlag(record, 'reordered');

    this.undoStack.push({
      element: el,
      selectorPath: buildDeterministicSelector(el),
      type: 'reorder',
      parent,
      parentSelector: buildDeterministicSelector(parent),
      previousIndex,
      newIndex,
      previousSibling,
      previousSiblingIndex,
      targetSibling: newIndex > previousIndex ? targetSibling.nextSibling : targetSibling,
      ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
    });

    if (!this.isPerformingRedo) {
      this.redoStack = [];
    }

    this.persistToLocalStorage();
    this.emitChange();
  }
}
