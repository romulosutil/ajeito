/**
 * Ajeito — Session Store (persistência): restauração do estado salvo no localStorage (re-aplica os
 * diffs no DOM), limpeza do storage e `clearSession`. A gravação (`persistToLocalStorage`) fica em base.ts.
 */

import type { CssPropertyBag } from '../../types/schema';
import type { UndoEntry, SerializedUndoEntry, SerializedSessionState } from './base';
import { getTailwindCustomVersion } from '../tailwind-colors';
import { SessionStoreUndoRedo } from './undo-redo';

export class SessionStorePersistence extends SessionStoreUndoRedo {
  /**
   * Restaura o estado da sessão a partir do localStorage, aplicando modificações de volta ao DOM.
   */
  public restoreFromLocalStorage(customKey?: string): boolean {
    const storage = this.getStorage();
    if (!storage) return false;

    const key = customKey || this.getStorageKey();

    try {
      const raw = storage.getItem(key);
      if (!raw) return false;

      const state: SerializedSessionState = JSON.parse(raw);
      if (!state || state.version !== 1) return false;
      if (this.structureDraft?.active.length) this.clearSession(true, true);

      if (state.sessionId) this.sessionId = state.sessionId;
      if (state.designFidelity) this.designFidelity = state.designFidelity;
      if (typeof state.userNotes === 'string') this.userNotes = state.userNotes;
      if (typeof state.editModeEnabled === 'boolean') this.editModeEnabled = state.editModeEnabled;

      const previewOrders = new Map<HTMLElement, ChildNode[]>();
      if (Array.isArray(state.childOrders) && typeof document !== 'undefined') {
        for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
        for (const item of state.childOrders) {
          if (!item || typeof item.parentSelector !== 'string' || !Array.isArray(item.order)) continue;
          let parent: HTMLElement | null;
          try {
            parent = document.querySelector<HTMLElement>(item.parentSelector);
          } catch {
            continue;
          }
          if (!parent) continue;
          const original = Array.from(parent.childNodes);
          if (
            item.order.length !== original.length || new Set(item.order).size !== original.length ||
            item.order.some((index) => !Number.isInteger(index) || index < 0 || index >= original.length)
          ) continue;
          this.originalChildOrders.set(parent, original);
          previewOrders.set(parent, item.order.map((index) => original[index]));
        }
      }

      let restoredCount = 0;
      const structureActions = Array.isArray(state.structure) ? state.structure : [];
      const pendingStructure = (Array.isArray(state.redoStack) ? state.redoStack : [])
        .flatMap((entry) => entry?.type === 'structure' && entry.structureData ? [entry.structureData] : []);
      const usesStructureSelectors = structureActions.length > 0 || pendingStructure.length > 0;
      const shape = this.structureDraft;
      if (usesStructureSelectors && shape) {
        const refs = [...structureActions, ...pendingStructure].filter(Boolean).flatMap((action) => [
          action.anchor, action.parent, action.before, ...(Array.isArray(action.targets) ? action.targets : []),
        ]);
        shape.rememberReferences([
          ...refs, ...((state.records || []).map((item) => item?.selectorPath)),
          ...(state.undoStack || []).flatMap((item) => [item?.selectorPath, item?.parentSelector]),
          ...(state.redoStack || []).flatMap((item) => [item?.selectorPath, item?.parentSelector]),
        ]);
        for (const [parent, nodes] of previewOrders) this.applyChildOrder(parent, nodes);
        for (const action of structureActions) {
          const change = shape.prepare(action);
          if (!change) continue;
          this.ensureRecord(change.anchor);
          change.redo();
          shape.active.push(change);
          restoredCount++;
        }
      }

      if (Array.isArray(state.records) && typeof document !== 'undefined') {
        for (const item of state.records) {
          // Item nulo/malformado não pode abortar a restauração dos válidos seguintes
          if (!item || typeof item !== 'object' || !item.selectorPath) continue;
          let el: HTMLElement | null = null;
          try {
            el = usesStructureSelectors ? shape.resolve(item.selectorPath) : document.querySelector(item.selectorPath) as HTMLElement | null;
          } catch {}
          if (!el) continue;

          const rec = this.ensureRecord(el);
          rec.targetScope = item.targetScope || 'instance-only';
          const editedAt = item.activeBreakpointWidth;
          if (typeof editedAt === 'number' && Number.isFinite(editedAt) && editedAt > 0) rec.computedContext.activeBreakpointWidth = editedAt;
          if (item.listScope === 'single-item' || item.listScope === 'all-items') {
            rec.listContext.listScope = item.listScope;
          } else if (item.textDiff?.changed && rec.listContext.isLikelyListItem) {
            rec.listContext.listScope = 'single-item';
          }
          if (item.canvasActions) rec.canvasActions = item.canvasActions;
          if (item.geometryDiff) rec.geometryDiff = item.geometryDiff;
          if (item.layoutAction) rec.layoutAction = item.layoutAction;
          if (item.cascadeDiffs) {
            rec.cascadeDiffs = item.cascadeDiffs;
            // O pré-carregamento salvo vale para as classes de quando foi salvo: se o HMR as mudou
            // entre sessões, a próxima leitura detecta a diferença e recalcula (sem tocar nos overrides).
            if (typeof item.originalClasses === 'string') {
              this.preloadKeys.set(el, `${item.originalClasses}|${getTailwindCustomVersion()}`);
            }
          }
          if (item.styleDiff) rec.styleDiff = item.styleDiff;
          if (item.textDiff) rec.textDiff = item.textDiff;
          // Re-aplica estilos inline no elemento
          if (item.styleDiff) {
            for (const [prop, diff] of Object.entries(item.styleDiff)) {
              if (!prop.includes(':') && diff?.after) {
                (el.style as unknown as CssPropertyBag)[prop] = diff.after;
              }
            }
          }

          // Se tiver texto editado, re-aplica
          if (item.textDiff?.changed) {
            if (typeof item.textDiff.currentHtml === 'string') {
              el.innerHTML = item.textDiff.currentHtml;
              this.structureDraft?.rebindCreatedTree(el);
            } else if (typeof item.textDiff.current === 'string') {
              el.textContent = item.textDiff.current;
            }
          }

          if (Array.isArray(item.componentPropsDiff)) {
            for (const change of item.componentPropsDiff) this.restoreComponentChange(el, change);
          }

          // Re-aplica a cascata UMA vez, no estado ativo do elemento (normalmente "default").
          // Antes, iterava todos os estados e o último (disabled) ficava "preso" no preview.
          if (item.cascadeDiffs) {
            this.applyStatePreview(el, rec.behaviorContext?.activeStateTarget || 'default');
          }

          rec.accessibilityCheck = this.computeContrast(el);
          restoredCount++;
        }
      }

      // Reconecta uma entrada serializada ao DOM real; null (nula/malformada/elemento sumiu) é pulada.
      // Local de propósito: os testes extraem este método isolado do bundle (sem helpers/estáticos).
      const deserializeEntry = (item: SerializedUndoEntry | null | undefined): UndoEntry | null => {
        if (!item || typeof item !== 'object' || !item.selectorPath) return null;
        let el: HTMLElement | null = null;
        try {
          el = usesStructureSelectors ? shape.resolve(item.selectorPath) : document.querySelector(item.selectorPath) as HTMLElement | null;
        } catch {}
        const structure = item.structureData && shape?.active.find((entry) => entry.data.id === item.structureData?.id);
        if (structure) el = structure.selection;
        if (!el && item.type === 'structure' && item.structureData) el = shape?.resolve(item.structureData.anchor);
        if (!el && usesStructureSelectors && item.selectorPath.startsWith('[data-ajeito-structure=')) el = document.body;
        if (!el) return null;
        let parent: HTMLElement | undefined;
        if (item.parentSelector) {
          try {
            parent = (usesStructureSelectors ? shape.resolve(item.parentSelector) : document.querySelector(item.parentSelector) as HTMLElement) || undefined;
          } catch {}
        }
        return {
          element: el,
          group: item.group,
          structure: structure || undefined,
          structureData: item.structureData,
          componentChange: item.componentChange,
          componentPrevious: item.componentPrevious,
          selectorPath: item.selectorPath,
          type: item.type,
          cssProperty: item.cssProperty,
          previousInlineValue: item.previousInlineValue,
          newValue: item.newValue,
          styleOptions: item.styleOptions,
          previousText: item.previousText,
          newText: item.newText,
          previousHtml: item.previousHtml,
          newHtml: item.newHtml,
          textDetails: item.textDetails ?? (typeof item.newHtml === 'string'
            ? { originalHtml: item.previousHtml, currentHtml: item.newHtml }
            : undefined),
          previousDiffEntry: item.previousDiffEntry,
          breakpointWidth: item.breakpointWidth,
          previousBreakpointWidth: item.previousBreakpointWidth,
          parent,
          parentSelector: item.parentSelector,
          previousIndex: item.previousIndex,
          newIndex: item.newIndex,
          previousSiblingIndex: item.previousSiblingIndex,
          previousLayoutAction: item.previousLayoutAction,
          addedFlags: item.addedFlags,
          removedFlags: item.removedFlags,
          geometryKey: item.geometryKey,
          previousGeometryEntry: item.previousGeometryEntry,
          autoInline: item.autoInline,
          autoStyleDiffKeys: item.autoStyleDiffKeys,
          previousTextDiff: item.previousTextDiff,
        };
      };

      // Restaura pilhas de Undo e Redo conectando aos elementos reais
      if (Array.isArray(state.undoStack) && typeof document !== 'undefined') {
        this.undoStack = [];
        for (const item of state.undoStack) {
          const entry = deserializeEntry(item);
          if (entry) this.undoStack.push(entry);
        }
      }

      if (Array.isArray(state.redoStack) && typeof document !== 'undefined') {
        this.redoStack = [];
        for (const item of state.redoStack) {
          const entry = deserializeEntry(item);
          if (entry) this.redoStack.push(entry);
        }
      }

      // Os seletores de registros e do histórico referenciam a ordem original da página.
      if (!usesStructureSelectors) for (const [parent, nodes] of previewOrders) this.applyChildOrder(parent, nodes);

      this.emitChange();
      // Só sobrou redo (desfez tudo): também é uma sessão restaurada
      return restoredCount > 0 || this.undoStack.length > 0 || this.redoStack.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Remove os dados da sessão gravados no localStorage.
   */
  public clearLocalStorage(customKey?: string): void {
    const storage = this.getStorage();
    if (!storage) return;
    const key = customKey || this.getStorageKey();
    try {
      storage.removeItem(key);
      // Preferências (fidelidade/modo Interagindo) não são sessão: se diferirem do padrão, regrava só
      // elas num estado vazio (sem registros, pilhas nem notas) para sobreviverem ao reload.
      if (this.autoPersistenceEnabled && (this.designFidelity !== 'snap-to-system' || !this.editModeEnabled)) {
        const prefsOnly: SerializedSessionState = {
          version: 1,
          sessionId: this.sessionId,
          url: typeof window !== 'undefined' && window.location ? window.location.href : '',
          timestamp: Date.now(),
          designFidelity: this.designFidelity,
          userNotes: '',
          editModeEnabled: this.editModeEnabled,
          records: [],
          undoStack: [],
          redoStack: [],
        };
        storage.setItem(key, JSON.stringify(prefsOnly));
      }
    } catch {}
  }

  /**
   * Chamado depois que o `POST /apply` foi aceito: as modificações enviadas viram responsabilidade
   * do agente. Esquece os registros em memória e as pilhas de Undo/Redo (senão o próximo envio
   * reenviava tudo, com o `accessibilityCheck` antigo) e limpa o storage, como um reload faria.
   *
   * NÃO reverte o DOM: as prévias inline continuam visíveis até o agente aplicar e o HMR chegar.
   * Antes de esquecer, cada elemento é solto do preview de estado (volta ao nível default, sem
   * atributos de edição, com todas as regras :hover/:focus na `#ajeito-preview-sheet`): sem
   * registro, ninguém mais conseguiria tirar um inline de Hover forçado do elemento.
   * As regras da folha de preview (`_previewCssMap`) e o style original (`originalStyleAttrs`)
   * são mantidos de propósito: as prévias de estado seguem ativas e um "Limpar"/Undo total
   * posterior ainda devolve o inline autoral verdadeiro.
   */
  public markPayloadSent(): void {
    for (const el of Array.from(this.records.keys())) {
      if (el.isConnected === false) continue;
      try {
        this.releaseStatePreview(el);
      } catch {
        // Elemento em estado inesperado não pode impedir o esquecimento dos demais
      }
    }
    this.records.clear();
    this.originalChildOrders.clear();
    this.resetStyleTransactionState?.();
    this.undoStack = [];
    this.redoStack = [];
    // A nota foi junto no payload: mantê-la a reenviaria no próximo "Ajeitar código"
    this.userNotes = '';
    this.clearLocalStorage();
    this.emitChange();
  }

  /**
   * Limpa todas as modificações da sessão atual e remove dados persistidos no localStorage.
   * Se resetDom for true, desfaz as alterações visuais aplicadas nos elementos DOM da página.
   */
  public clearSession(resetDom = false, preserveStorage = false): void {
    if (resetDom) {
      for (const [el, rec] of this.records.entries()) {
        // Restaura o inline ORIGINAL (não o computed "before", que deixava ex. font-size: 18px
        // fixo no style e anulava classes responsivas/hover depois do "Limpar").
        this.restoreOriginalInlineStyles(el, rec);
        if (typeof rec.textDiff?.originalHtml === 'string') {
          el.innerHTML = rec.textDiff.originalHtml;
        } else if (typeof rec.textDiff?.original === 'string') {
          el.textContent = rec.textDiff.original;
        }
        if (rec.componentPropsDiff?.length) this.resetComponentProps(el, rec.componentPropsDiff);
      }
      for (const entry of (this.structureDraft?.active || []).slice().reverse()) entry.undo();
      for (const [parent, nodes] of this.originalChildOrders) this.applyChildOrder(parent, nodes);
    }
    this.records.clear();
    this.originalChildOrders.clear();
    this.structureDraft?.clear();
    this.resetStyleTransactionState?.();
    this.undoStack = [];
    this.redoStack = [];
    this.userNotes = '';
    if (!preserveStorage) this.clearLocalStorage();
    this.emitChange();
  }
}
