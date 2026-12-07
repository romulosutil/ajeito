/**
 * Ajeito — Session Store (undo/redo): `undoLastAction` e `redoLastAction` (estilo, texto e reorder),
 * revertendo flags, geometria e efeitos automáticos gravados em cada `UndoEntry`.
 */

import type { CssPropertyBag, ElementModificationRecord } from '../../types/schema';
import { SessionStoreTextLayoutRecords } from './text-layout-records';
import { SessionStoreComponentRecords } from './component-records';

export class SessionStoreUndoRedo extends SessionStoreComponentRecords {
  public batchLayoutEdit(edit: () => void): void {
    const start = this.undoStack.length;
    this.emitSuppressionDepth++;
    try {
      edit();
    } finally {
      this.emitSuppressionDepth--;
      const entries = this.undoStack.slice(start);
      if (entries.length > 1) {
        const group = `layout-${Date.now()}-${Math.random()}`;
        for (const entry of entries) entry.group = group;
      }
      if (entries.length) {
        this.persistToLocalStorage();
        this.emitChange();
      }
    }
  }

  public undoLayoutEdit(): HTMLElement | null {
    const group = this.undoStack[this.undoStack.length - 1]?.group;
    const result = this.undoLastAction();
    while (group && this.undoStack[this.undoStack.length - 1]?.group === group) this.undoLastAction();
    return result;
  }

  public redoLayoutEdit(): HTMLElement | null {
    const group = this.redoStack[this.redoStack.length - 1]?.group;
    const result = this.redoLastAction();
    while (group && this.redoStack[this.redoStack.length - 1]?.group === group) this.redoLastAction();
    return result;
  }

  /**
   * Desfaz a última alteração realizada na sessão (`Ctrl+Z`).
   */
  public undoLastAction(): HTMLElement | null {
    const last = this.undoStack.pop();
    if (!last) return null;

    // Inverte flags de canvasActions e a chave de geometryDiff (width/height) tocadas pela ação desfeita.
    // (Local de propósito: os testes extraem este método isolado do bundle.)
    const restoreFlagsAndGeometry = (rec: ElementModificationRecord): void => {
      if (last.geometryKey) {
        if (last.previousGeometryEntry) {
          rec.geometryDiff = rec.geometryDiff || {};
          rec.geometryDiff[last.geometryKey] = last.previousGeometryEntry;
        } else if (rec.geometryDiff) {
          delete rec.geometryDiff[last.geometryKey];
          if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
        }
      }
      if (last.addedFlags && last.addedFlags.length > 0) {
        rec.canvasActions = rec.canvasActions.filter((f) => !last.addedFlags!.includes(f));
      }
      for (const f of last.removedFlags || []) {
        if (!rec.canvasActions.includes(f)) rec.canvasActions.push(f);
      }
    };

    if (last.type === 'style' && last.cssProperty) {
      const prop = last.cssProperty;
      (last.element.style as unknown as CssPropertyBag)[prop] = last.previousInlineValue || '';
      // Efeitos colaterais automáticos da mutação (display:inline-block, borderStyle:solid, overflow:hidden)
      for (const [p, v] of Object.entries(last.autoInline || {})) {
        (last.element.style as unknown as CssPropertyBag)[p] = v || '';
      }
      // Um "voltar ao original" removeu o registro/diff: o undo precisa recriá-lo
      const rec =
        this.records.get(last.element) || (last.previousDiffEntry ? this.ensureRecord(last.element) : undefined);
      if (rec) {
        if (rec.computedContext && last.previousBreakpointWidth !== undefined) {
          rec.computedContext.activeBreakpointWidth = last.previousBreakpointWidth;
        }
        for (const k of last.autoStyleDiffKeys || []) delete rec.styleDiff[k];
        restoreFlagsAndGeometry(rec);
        // Restaura o ramo correto da cascata (default → styleDiff[prop]; estados → styleDiff["hover:prop"]).
        // Antes, o diff anterior era gravado sempre em styleDiff[prop] e cascadeDiffs mantinha o valor novo.
        const stateTarget = last.styleOptions?.stateTarget || 'default';
        const diffKey = stateTarget === 'default' ? prop : `${stateTarget}:${prop}`;
        rec.cascadeDiffs = rec.cascadeDiffs || {};
        rec.cascadeDiffs[stateTarget] = rec.cascadeDiffs[stateTarget] || {};
        const prev = last.previousDiffEntry;
        if (prev) {
          rec.cascadeDiffs[stateTarget]![prop] = prev;
          if (prev.isPreloaded) {
            delete rec.styleDiff[diffKey];
          } else {
            rec.styleDiff[diffKey] = prev;
          }
        } else {
          delete rec.cascadeDiffs[stateTarget]![prop];
          delete rec.styleDiff[diffKey];
        }
        if (Object.keys(rec.styleDiff).length > 0) {
          this.applyStatePreview(last.element, rec.behaviorContext?.activeStateTarget || 'default');
        }
        // Undo de nudge: o nudgeOffset (sugestão mt-*/ml-*/gap-* para a IA) precisa acompanhar as
        // margens restantes; antes ficava no payload mesmo com o DOM já restaurado.
        if (last.styleOptions?.actionType === 'drag-nudged' && rec.geometryDiff?.nudgeOffset) {
          const hasMarginDiff = ['marginTop', 'marginLeft', 'marginRight', 'marginBottom'].some(
            (p) => rec.styleDiff[p]
          );
          if (hasMarginDiff) {
            this.recordNudgeOffset(last.element, 0, 0, Boolean(rec.geometryDiff.nudgeOffset.exactValueRequested));
          } else {
            delete rec.geometryDiff.nudgeOffset;
            if (Object.keys(rec.geometryDiff).length === 0) delete rec.geometryDiff;
            rec.canvasActions = rec.canvasActions.filter((a) => a !== 'drag-nudged');
          }
        }
        rec.accessibilityCheck = this.computeContrast(last.element);
        this.cleanupEmptyRecord(last.element);
      }
    } else if (last.type === 'text') {
      if (typeof last.previousHtml === 'string') {
        last.element.innerHTML = last.previousHtml;
        this.structureDraft?.rebindCreatedTree(last.element);
      } else if (typeof last.previousText === 'string') {
        last.element.textContent = last.previousText;
      }
      const rec =
        this.records.get(last.element) || (last.previousTextDiff ? this.ensureRecord(last.element) : undefined);
      if (rec) {
        // Restaura o textDiff ANTERIOR (2ª edição desfeita mantém a 1ª), não apaga tudo
        if (last.previousTextDiff) rec.textDiff = last.previousTextDiff;
        else delete rec.textDiff;
        restoreFlagsAndGeometry(rec);
        this.cleanupEmptyRecord(last.element);
      }
    } else if (last.type === 'component-prop' && last.componentChange && last.componentPrevious !== undefined) {
      this.applyComponentChange(last.element, last.componentChange, last.componentPrevious, true, last.componentChange.after);
    } else if (last.type === 'structure' && last.structure) {
      last.structure.undo();
      const index = this.structureDraft.active.indexOf(last.structure);
      if (index !== -1) this.structureDraft.active.splice(index, 1);
    } else if (last.type === 'reorder' && last.parent) {
      const parent = last.parent;
      const element = last.element;
      let prevSibling: Node | null = last.previousSibling || null;
      if (!prevSibling && last.previousSiblingIndex !== undefined && last.previousSiblingIndex >= 0) {
        // Entrada restaurada do localStorage: reconstrói o irmão pela posição serializada
        const others = Array.from(parent.children).filter(
          (c): c is HTMLElement => c !== element && c instanceof HTMLElement && c.id !== 'ajeito-root'
        );
        prevSibling = others[last.previousSiblingIndex] || null;
      }
      SessionStoreTextLayoutRecords.animateFlip(parent, () => {
        parent.insertBefore(element, prevSibling);
      });
      const rec = this.records.get(element);
      if (rec) {
        if (last.previousLayoutAction) rec.layoutAction = last.previousLayoutAction;
        else delete rec.layoutAction;
        restoreFlagsAndGeometry(rec);
        this.cleanupEmptyRecord(element);
      }
    }

    this.redoStack.push(last);
    this.persistToLocalStorage();
    this.emitChange();
    return last.element;
  }

  /**
   * Reverte (e DESCARTA) as entradas de undo acima de `depth`: usa a mesma lógica de `undoLastAction`, mas
   * não deixa as entradas desfeitas na pilha redo (o gesto revertido "nunca aconteceu") e notifica/persiste
   * uma única vez no fim. `depth` >= profundidade atual (ou inválido) é no-op.
   */
  public rollbackToUndoDepth(depth: number): void {
    const target = Number.isFinite(depth) ? Math.max(0, Math.floor(depth)) : Infinity;
    if (this.undoStack.length <= target) return;

    this.emitSuppressionDepth++;
    try {
      while (this.undoStack.length > target) {
        const redoBefore = this.redoStack.length;
        if (!this.undoLastAction()) break;
        if (this.redoStack.length > redoBefore) this.redoStack.pop();
      }
    } finally {
      this.emitSuppressionDepth--;
    }

    this.persistToLocalStorage();
    this.emitChange();
  }

  /**
   * Refaz a última alteração desfeita na sessão (`Ctrl+Shift+Z` / `Ctrl+Y`).
   */
  public redoLastAction(): HTMLElement | null {
    const entry = this.redoStack.pop();
    if (!entry) return null;
    if (entry.type !== 'structure' && entry.selectorPath?.startsWith('[data-ajeito-structure=')) {
      const element = this.structureDraft.resolve(entry.selectorPath);
      if (!element?.isConnected) return null;
      entry.element = element;
    }

    const depth = this.undoStack.length;
    this.isPerformingRedo = true;
    try {
      if (entry.type === 'style' && entry.cssProperty && entry.newValue !== undefined) {
        this.recordStyleChange(entry.element, entry.cssProperty, entry.newValue, entry.styleOptions, entry.breakpointWidth);
      } else if (entry.type === 'component-prop' && entry.componentChange && entry.componentPrevious !== undefined) {
        if (this.applyComponentChange(entry.element, entry.componentChange, entry.componentChange.after, false, entry.componentPrevious)) {
          this.undoStack.push(entry);
        }
      } else if (entry.type === 'text' && typeof entry.newText === 'string') {
        if (typeof entry.newHtml === 'string') {
          entry.element.innerHTML = entry.newHtml;
          this.structureDraft?.rebindCreatedTree(entry.element);
        } else {
          entry.element.textContent = entry.newText;
        }
        this.recordTextChange(entry.element, entry.previousText || '', entry.newText, entry.textDetails);
      } else if (entry.type === 'structure') {
        const structural = entry.structure || (entry.structureData && this.structureDraft.prepare(entry.structureData,
          (source, copy) => this.prepareDuplicateBaseline(source, copy)));
        if (structural) {
          structural.redo();
          this.structureDraft.active.push(structural);
          this.ensureRecord(structural.anchor);
          entry.structure = structural;
          entry.element = structural.selection;
          this.undoStack.push(entry);
        }
      } else if (
        entry.type === 'reorder' &&
        entry.parent &&
        entry.previousIndex !== undefined &&
        entry.newIndex !== undefined
      ) {
        this.recordReorderInParent(entry.element, entry.parent, entry.previousIndex, entry.newIndex);
      }
    } finally {
      this.isPerformingRedo = false;
    }

    if (this.undoStack.length > depth && entry.group) this.undoStack[this.undoStack.length - 1].group = entry.group;

    this.persistToLocalStorage();
    this.emitChange();
    return entry.element;
  }
}
