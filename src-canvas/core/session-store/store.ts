/**
 * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
 * Classe final `SessionStore`: guarda todas as mutações feitas pelo usuário na sessão atual, calcula o
 * contraste WCAG em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
 * A implementação é uma cadeia de herança por responsabilidade (contrast -> tailwind-statics -> base ->
 * records -> state-preview -> style-records -> text-layout-records -> undo-redo -> persistence -> store).
 */

import type {
  AjeitoPayload,
  ElementModificationRecord,
  InteractiveStateTarget,
} from '../../types/schema';
import { SessionStorePersistence } from './persistence';
import type { StructureChange, StructureEdit } from './structure';

/** Conta as instâncias iguais de um elemento na página (injetado pelo bootstrap; ver core/page-instances). */
export type PageInstanceCounter = (
  el: HTMLElement,
  rec: ElementModificationRecord
) => ElementModificationRecord['pageInstances'] | null;

export class SessionStore extends SessionStorePersistence {
  private pageInstanceCounter: PageInstanceCounter | null = null;

  public recordStructureEdit(edit: StructureEdit): HTMLElement | null {
    const change = this.structureDraft.create(edit, (el) => this.getStorageSelector(el, undefined, true),
      (source, copy) => this.prepareDuplicateBaseline(source, copy));
    if (!change) return null;
    this.batchLayoutEdit(() => {
      this.ensureRecord(change.anchor);
      change.redo();
      this.structureDraft.active.push(change);
      this.undoStack.push({ type: 'structure', element: change.selection, structure: change });
      if (!this.isPerformingRedo) this.redoStack = [];
      this.copyDraftToDuplicate(change.copies);
    });
    return change.selection.isConnected ? change.selection : change.parents.find((parent) => parent.isConnected) || null;
  }

  private copyDraftToDuplicate(pairs: StructureChange['copies']): void {
    for (const { source, copy } of pairs || []) {
      const record = this.getRecordForElement(source);
      if (!record) continue;
      const text = record.textDiff;
      if (text?.changed) {
        const keepHtml = Boolean(copy.childElementCount || text.originalHtml && text.original === text.current);
        this.recordTextChange(copy, text.original, text.current, {
          ...text, originalHtml: keepHtml ? text.originalHtml : undefined, currentHtml: keepHtml ? copy.innerHTML : undefined,
        });
      }

      for (const [key, diff] of Object.entries(record.styleDiff)) {
        if (diff.isPreloaded) continue;
        const property = key.includes(':') ? key.slice(key.indexOf(':') + 1) : key;
        const guard = property === 'width' || property === 'height' ? record.geometryDiff?.[property]?.responsiveGuard : undefined;
        this.recordStyleChange(copy, property, diff.after, {
          stateTarget: diff.stateTarget || 'default',
          tailwindIntent: diff.tailwindIntent,
          exactValueRequested: diff.exactValueRequested,
          tokenName: diff.tokenName,
          responsiveGuard: guard,
        }, record.computedContext?.activeBreakpointWidth);
      }

      for (const change of record.componentPropsDiff || []) {
        if (this.restoreComponentChange(copy, change)) this.pushComponentUndo(copy, change, change.before);
      }
    }
  }

  /** Separa os rascunhos de abas da mesma página e migra a sessão salva antes desse isolamento. */
  public isolateTabDraft(): void {
    const previousKey = this.getStorageKey();
    try {
      const tabKey = 'ajeito:tab';
      let tabId = sessionStorage.getItem(tabKey);
      let cloned = false;
      try {
        cloned = Boolean(tabId && window.opener?.sessionStorage.getItem(tabKey) === tabId);
      } catch {
        // O opener de outra origem não compartilha este storage.
      }
      if (!tabId || cloned) {
        tabId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
        sessionStorage.setItem(tabKey, tabId);
      }
      const key = `${previousKey}:${tabId}`;
      const legacy = localStorage.getItem(previousKey);
      if (legacy && !localStorage.getItem(key)) {
        localStorage.setItem(key, legacy);
        localStorage.removeItem(previousKey);
      }
      this.setStorageKey(key);
    } catch {
      // A sessão em memória funciona quando o navegador desabilita storage.
    }
  }

  /** Liga a contagem de instâncias iguais (`pageInstances`) recalculada a cada `buildPayload`. */
  public setPageInstanceCounter(counter: PageInstanceCounter | null): void {
    this.pageInstanceCounter = counter;
  }

  /**
   * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
   */
  public buildPayload(): AjeitoPayload {
    const activeModifications: ElementModificationRecord[] = [];
    const structures = this.structureDraft?.active || [];
    for (const [el, rec] of this.records.entries()) {
      const actions = structures.filter((entry) => entry.anchor === el).map((entry) => entry.data);
      if (!actions.length && !SessionStore.hasModifications(rec)) continue;
      // Elemento que saiu do DOM (HMR/remount): a prévia sumiu junto e o seletor pode apontar
      // para outro nó; não vai para o agente.
      if (el.isConnected === false) {
        if (actions.length) activeModifications.push({
          ...rec, selectorPath: this.getStorageSelector(el, rec.selectorPath), styleDiff: {},
          cascadeDiffs: undefined, textDiff: undefined, geometryDiff: undefined, layoutAction: undefined,
          componentPropsDiff: undefined, structureActions: actions,
        });
        continue;
      }
      // O instantâneo da última edição pode estar velho (outra edição mudou o fundo de um
      // ancestral, HMR trocou classes): recalcula agora, sobre o DOM atual, no estado default.
      rec.accessibilityCheck = this.computeContrastInDefaultState(el, rec);
      // Quantas instâncias iguais a página tem agora ("Esta tela" altera todas); falha não bloqueia o envio.
      if (this.pageInstanceCounter) {
        try {
          const info = this.pageInstanceCounter(el, rec);
          if (info) rec.pageInstances = info;
        } catch {
          // contagem é informativa
        }
      }
      const structuralSelector = this.structureDraft?.selector(el);
      activeModifications.push(actions.length || structuralSelector
        ? { ...rec, selectorPath: structuralSelector || rec.selectorPath, ...(actions.length ? { structureActions: actions } : {}) }
        : rec);
    }

    return {
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      designFidelity: this.designFidelity,
      userNotes: this.userNotes.trim() || undefined,
      // Opcional: só aparece quando a página está em tema escuro (payload do tema claro inalterado).
      ...(SessionStore.detectPageColorScheme().scheme === 'dark' ? { colorScheme: 'dark' as const } : {}),
      modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
    };
  }

  /**
   * Contraste do elemento no nível default da cascata. Se o HUD está mostrando outra aba
   * (Hover/Foco...), o inline do preview tem os valores desse estado: troca para default só
   * durante a leitura e devolve exatamente o mesmo estado de preview em seguida.
   */
  private computeContrastInDefaultState(
    el: HTMLElement,
    rec: ElementModificationRecord
  ): ElementModificationRecord['accessibilityCheck'] {
    const active = rec.behaviorContext?.activeStateTarget || 'default';
    const previewing =
      active !== 'default' &&
      typeof el.getAttribute === 'function' &&
      el.getAttribute('data-ajeito-state-target') === active;
    if (!previewing) return this.computeContrast(el);
    try {
      this.applyStatePreview(el, 'default');
      return this.computeContrast(el);
    } finally {
      this.applyStatePreview(el, active);
    }
  }

  /**
   * Quantas modificações do payload têm contraste abaixo do WCAG AA que vale alertar (ver
   * `isContrastAlertRelevant`): container sem texto direto e sem diff de cor/fundo/opacidade não
   * conta. O `accessibilityCheck` continua no payload; só o alerta da barra é filtrado.
   */
  public countContrastAlerts(payload: AjeitoPayload): number {
    const byId = new Map<string, HTMLElement>();
    for (const [el, rec] of this.records.entries()) byId.set(rec.id, el);
    let n = 0;
    for (const mod of payload.modifications) {
      const el = byId.get(mod.id);
      if (SessionStore.isContrastAlertRelevant(mod, SessionStore.hasDirectTextNode(el))) n++;
    }
    return n;
  }

  /** Separa o rascunho do lote que já foi persistido pelo controle de envio. */
  public detachApplyDraft(payload: AjeitoPayload): void {
    const sent = new Set(payload.modifications.map((mod) => mod.id));
    const structureIds = new Set(payload.modifications.flatMap((mod) => (mod.structureActions || []).map((action) => action.id)));
    this.structureDraft?.forget(structureIds);
    const elements = new Set<HTMLElement>();
    for (const [el, rec] of this.records) {
      if (!sent.has(rec.id)) continue;
      elements.add(el);
      this.releaseStatePreview(el);
      this.records.delete(el);
      this.baseComputedCache.delete(el);
      // O próximo rascunho parte da prévia do lote que está em andamento.
      this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
      if (rec.layoutAction && el.parentElement) this.originalChildOrders.delete(el.parentElement);
    }
    const keep = (entry: typeof this.undoStack[number]) => !elements.has(entry.element)
      && !structureIds.has(entry.structure?.data.id || entry.structureData?.id || '');
    this.undoStack = this.undoStack.filter(keep);
    this.redoStack = this.redoStack.filter(keep);
    if (this.userNotes.trim() === (payload.userNotes || '')) this.userNotes = '';
    this.persistToLocalStorage();
    this.emitChange();
  }

  /** Reaplica o que estiver livre no rascunho e mantém o lote intacto para cópia. */
  public recoverApplyDraft(payload: AjeitoPayload): { restored: number; skipped: number } {
    let restored = 0;
    let skipped = 0;
    const actions = payload.modifications.flatMap((mod) => (mod.structureActions || []).map((action) => ({ action, mod })));
    actions.sort((a, b) => a.action.sequence - b.action.sequence);
    for (const { action, mod } of actions) {
      if (this.structureDraft.active.some((entry) => entry.data.id === action.id)) { skipped++; continue; }
      const entry = this.structureDraft.recover(action, (source, copy) => this.prepareDuplicateBaseline(source, copy));
      if (!entry) { skipped++; continue; }
      const anchor = this.ensureRecord(entry.anchor);
      anchor.targetScope = mod.targetScope;
      anchor.listContext.listScope = mod.listContext.listScope;
      this.structureDraft.active.push(entry);
      this.undoStack.push({ type: 'structure', element: entry.selection, structure: entry });
      restored++;
    }
    const recoveredStructure = restored > 0;
    for (const sent of payload.modifications) {
      if (sent.structureActions?.length && !sent.geometryDiff && !sent.layoutAction && !sent.textDiff?.changed &&
        !sent.componentPropsDiff?.length && !Object.keys(sent.styleDiff).length &&
        !Object.values(sent.cascadeDiffs || {}).some((branch) => Object.values(branch || {}).some((diff) => !diff.isPreloaded))) continue;
      let el: HTMLElement | null;
      try {
        el = this.structureDraft?.resolve(sent.selectorPath) || document.querySelector<HTMLElement>(sent.selectorPath);
      } catch {
        el = null;
      }
      if (!el || !el.isConnected || el.tagName.toLowerCase() !== sent.tagName.toLowerCase()) {
        skipped++;
        continue;
      }
      const current = this.ensureRecord(el);
      const hasNewer = SessionStore.hasModifications(current);
      if (hasNewer && (
        current.targetScope !== sent.targetScope || current.listContext.listScope !== sent.listContext.listScope
      )) {
        skipped++;
        continue;
      }
      const branches = { ...sent.cascadeDiffs, default: sent.styleDiff };
      for (const [state, diffs] of Object.entries(branches)) {
        const target = state as InteractiveStateTarget;
        for (const [property, diff] of Object.entries(diffs || {})) {
          if (diff.isPreloaded) continue;
          const newer = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
          if (newer && !newer.isPreloaded) {
            skipped++;
            continue;
          }
          this.recordStyleChange(el, property, diff.after, {
            stateTarget: target,
            tailwindIntent: diff.tailwindIntent,
            exactValueRequested: diff.exactValueRequested,
            tokenName: diff.tokenName,
            ...(diff.tokenName?.startsWith('--') ? { actionType: 'style-changed' as const } : {}),
          });
          const recovered = target === 'default' ? current.styleDiff[property] : current.cascadeDiffs?.[target]?.[property];
          if (!recovered || recovered.isPreloaded) {
            const branch = target === 'default' ? current.styleDiff : ((current.cascadeDiffs ??= {})[target] ??= {});
            branch[property] = { ...diff };
            this.applyStatePreview(el, current.behaviorContext.activeStateTarget);
          }
          restored++;
        }
      }
      const edit = sent.textDiff;
      if (edit?.changed) {
        if (current.textDiff?.changed) skipped++;
        else {
          this.recordTextChange(el, edit.original, edit.current, edit);
          if (edit.currentHtml !== undefined) {
            el.innerHTML = edit.currentHtml;
            this.structureDraft?.rebindCreatedTree(el);
          } else el.textContent = edit.current;
          restored++;
        }
      }
      for (const change of sent.componentPropsDiff || []) {
        if (current.componentPropsDiff?.some((diff) => diff.prop === change.prop) || !this.restoreComponentChange(el, change, true)) {
          skipped++;
          continue;
        }
        this.pushComponentUndo(el, change, change.before);
        restored++;
      }
      const layout = sent.layoutAction;
      if (layout && el.parentElement) {
        const index = Array.from(el.parentElement.children).indexOf(el);
        if (current.layoutAction || index !== layout.previousIndex) skipped++;
        else {
          this.recordReorderInParent(el, el.parentElement, index, layout.newIndex);
          restored++;
        }
      }
      if (!hasNewer) {
        current.canvasActions = [...sent.canvasActions];
        if (sent.geometryDiff) current.geometryDiff = structuredClone(sent.geometryDiff);
      }
      this.setElementTargetScope(el, sent.targetScope);
      if (sent.listContext.listScope) this.setElementListScope(el, sent.listContext.listScope);
    }
    if (!this.userNotes && payload.userNotes) {
      this.setUserNotes(payload.userNotes);
      this.emitChange();
    }
    if (recoveredStructure) {
      this.persistToLocalStorage();
      this.emitChange();
    }
    return { restored, skipped };
  }

  /**
   * Remove redundância do registro antes do envio ao agente: `memoizedProps` é apenas um alias
   * ergonômico de `props` nos frames do `componentStack`. `behaviorContext.componentProps` é mantido
   * porque descreve as props do elemento selecionado (nó host), distintas das do componente.
   */
  private static slimRecordForPayload(rec: ElementModificationRecord): ElementModificationRecord {
    const componentStack = rec.componentStack.map((frame) => {
      const { memoizedProps: _alias, ...rest } = frame;
      return rest;
    });
    return { ...rec, componentStack };
  }
}
