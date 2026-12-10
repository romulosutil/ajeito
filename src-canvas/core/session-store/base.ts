/**
 * Ajeito — Session Store (base de instância): estado da sessão, listeners, configurações
 * (fidelidade, notas, modo de edição), contadores de undo/redo, chave/provider do storage e
 * `persistToLocalStorage`. Todos os demais métodos de instância herdam daqui. Também declara os
 * tipos públicos (entrada de undo/redo e formato serializado no localStorage).
 */

import type { CanvasActionType, ComponentPropDiff, ComponentPropValue, DesignFidelityMode, ElementModificationRecord, GeometryDiffMap, GeometryDimensionDiff, GeometryDimensionKey, InteractiveStateTarget, ListScopeMode, ReorderLayoutAction, ResponsiveGuardInfo, StructureAction, StyleChangeOptions, StyleValueDiff, TargetScopeMode, TextContentDiff, TextEditDetails } from '../../types/schema';
import {
  buildDeterministicSelector,
} from '../fiber-inspector';
import { SessionStoreTailwind } from './tailwind-statics';
import { StructureDraft, type StructureChange, type StructureEdit } from './structure';

export interface UndoEntry {
  group?: string;
  element: HTMLElement;
  selectorPath?: string;
  type: 'style' | 'text' | 'reorder' | 'structure' | 'component-prop';
  structure?: StructureChange;
  structureData?: StructureAction;
  componentChange?: ComponentPropDiff;
  componentPrevious?: ComponentPropValue;
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  previousDiffEntry?: StyleValueDiff;
  breakpointWidth?: number;
  previousBreakpointWidth?: number;
  styleOptions?: StyleChangeOptions;
  previousText?: string;
  newText?: string;
  previousHtml?: string;
  newHtml?: string;
  textDetails?: TextEditDetails;
  parent?: HTMLElement;
  parentSelector?: string;
  previousSibling?: Node | null;
  targetSibling?: Node | null;
  previousIndex?: number;
  newIndex?: number;
  /**
   * Posição (entre os filhos HTMLElement do pai, EXCLUINDO o próprio elemento) do irmão que vinha
   * logo depois dele antes do reorder; -1 = era o último. Serializável: `previousSibling` (nó DOM)
   * não sobrevive ao reload, e sem isto o undo restaurado jogava o elemento ao fim do pai.
   */
  previousSiblingIndex?: number;
  previousLayoutAction?: ReorderLayoutAction;
  /** Flags de canvasActions que ESTA ação adicionou/removeu (o undo/redo os inverte). */
  addedFlags?: CanvasActionType[];
  removedFlags?: CanvasActionType[];
  /** Estilo: chave de geometryDiff ('width' | 'height') tocada e o valor que ela tinha antes. */
  geometryKey?: GeometryDimensionKey;
  previousGeometryEntry?: GeometryDimensionDiff;
  /** Estilo: efeitos colaterais automáticos (display/borderStyle/overflow) -> inline anterior. */
  autoInline?: Record<string, string>;
  /** Estilo: chaves de styleDiff criadas automaticamente (ex.: 'overflow'). */
  autoStyleDiffKeys?: string[];
  /** Texto: textDiff do registro ANTES desta edição (o undo da 2ª edição não pode apagar a 1ª). */
  previousTextDiff?: TextContentDiff;
}

export interface SerializedSessionRecord {
  selectorPath: string;
  tagName: string;
  targetScope: TargetScopeMode;
  listScope?: ListScopeMode;
  originalClasses?: string;
  styleDiff: Record<string, StyleValueDiff>;
  cascadeDiffs?: Partial<Record<InteractiveStateTarget, Record<string, StyleValueDiff>>>;
  textDiff?: TextContentDiff;
  componentPropsDiff?: ComponentPropDiff[];
  activeBreakpointWidth?: number;
  canvasActions: CanvasActionType[];
  geometryDiff?: GeometryDiffMap;
  layoutAction?: ReorderLayoutAction;
}

export interface SerializedUndoEntry {
  group?: string;
  selectorPath: string;
  type: UndoEntry['type'];
  structureData?: StructureAction;
  componentChange?: ComponentPropDiff;
  componentPrevious?: ComponentPropValue;
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  styleOptions?: StyleChangeOptions;
  previousText?: string;
  newText?: string;
  previousHtml?: string;
  newHtml?: string;
  textDetails?: TextEditDetails;
  previousDiffEntry?: StyleValueDiff;
  breakpointWidth?: number;
  previousBreakpointWidth?: number;
  parentSelector?: string;
  previousIndex?: number;
  newIndex?: number;
  previousSiblingIndex?: number;
  previousLayoutAction?: ReorderLayoutAction;
  addedFlags?: CanvasActionType[];
  removedFlags?: CanvasActionType[];
  geometryKey?: GeometryDimensionKey;
  previousGeometryEntry?: GeometryDimensionDiff;
  autoInline?: Record<string, string>;
  autoStyleDiffKeys?: string[];
  previousTextDiff?: TextContentDiff;
}

export interface SerializedSessionState {
  version: number;
  sessionId: string;
  url: string;
  timestamp: number;
  designFidelity: DesignFidelityMode;
  userNotes: string;
  editModeEnabled?: boolean;
  childOrders?: { parentSelector: string; order: number[] }[];
  structure?: StructureAction[];
  records: SerializedSessionRecord[];
  undoStack: SerializedUndoEntry[];
  redoStack: SerializedUndoEntry[];
}

/**
 * Métodos implementados em subclasses (`state-preview.ts`) que `records.ts` (mais acima na cadeia de
 * herança) precisa chamar: declarados aqui só para o TypeScript (mesclagem de interface, sem código).
 */
export interface SessionStoreBase {
  applyStatePreview(el: HTMLElement, target: InteractiveStateTarget): void;
  resetInlineIfUnused(el: HTMLElement, record: ElementModificationRecord, prop: string): void;
  recordStructureEdit(edit: StructureEdit): HTMLElement | null;
  rollbackToUndoDepth(depth: number): void;
}

export class SessionStoreBase extends SessionStoreTailwind {
  protected sessionId: string;
  protected records = new Map<HTMLElement, ElementModificationRecord>();
  protected structureDraft = new StructureDraft();
  protected undoStack: UndoEntry[] = [];
  protected redoStack: UndoEntry[] = [];
  protected designFidelity: DesignFidelityMode = 'snap-to-system';
  protected userNotes = '';
  protected changeListeners = new Set<() => void>();
  protected counter = 0;
  protected isPerformingRedo = false;
  /** > 0 enquanto uma operação em lote roda: `emitChange` fica silencioso (ver `rollbackToUndoDepth`). */
  protected emitSuppressionDepth = 0;
  protected originalStyleAttrs = new WeakMap<HTMLElement, string>();
  protected autoPersistenceEnabled = true;
  protected customStorageKey?: string;
  protected customStorageProvider?: Storage;
  protected editModeEnabled = true;
  /** Computed do elemento SEM estado (clone limpo), por elemento/propriedade. */
  protected baseComputedCache = new WeakMap<HTMLElement, { key: string; values: Record<string, string> }>();
  /** <div> descartável com o style inline ORIGINAL do elemento (leitura do valor autoral). */
  protected authorialInlineProbes = new WeakMap<HTMLElement, HTMLElement>();
  /**
   * Snapshot das classes usado no pré-carregamento (`className` + versão das cores do tema) por
   * elemento: se mudar (HMR, tema carregado depois), o pré-carregamento é refeito (records.ts).
   */
  protected preloadKeys = new WeakMap<HTMLElement, string>();
  /** Regras CSS de preview por id de elemento (criado sob demanda em `syncDynamicPreviewStylesheet`). */
  protected _previewCssMap?: Map<string, string>;
  /** Profundidade de transação de arraste de estilo (> 0 coalesca undo, adia persistência e contraste). */
  protected styleTransactionDepth = 0;
  protected styleTransactionStartUndoDepth = 0;
  protected styleTransactionEntries = new Map<HTMLElement, Map<string, UndoEntry>>();
  protected styleTransactionContrastElements = new Set<HTMLElement>();
  protected styleTransactionDirty = false;

  constructor() {
    super();
    this.sessionId = `ajeito-${Date.now().toString(36)}`;
  }

  protected readonly originalChildOrders = new Map<HTMLElement, ChildNode[]>();

  protected applyChildOrder(parent: HTMLElement, nodes: ChildNode[]): void {
    if (parent.childNodes.length !== nodes.length || nodes.some((node) => node.parentNode !== parent)) return;
    for (const [index, node] of nodes.entries()) {
      const current = parent.childNodes[index];
      if (current !== node) parent.insertBefore(node, current);
    }
  }

  protected getStorageSelector(el: HTMLElement, fallback?: string, positional = false): string {
    const structural = this.structureDraft?.selector(el);
    if (structural) return structural;
    const selectorPath = fallback || buildDeterministicSelector(el);
    if (selectorPath.startsWith('#') || (!positional && !this.originalChildOrders.size) || !el.ownerDocument) {
      return selectorPath;
    }

    // Seletores posicionais salvos devem encontrar os elementos na ordem original, antes do replay.
    const segments: string[] = [];
    let touched = false;
    let node: Element = el;
    while (node.parentElement) {
      const parent = node.parentElement;
      const original = this.originalChildOrders.get(parent);
      const originalIndex = original?.filter((child) => child.nodeType === 1).indexOf(node) ?? -1;
      const index = originalIndex >= 0 ? originalIndex : Array.from(parent.children).indexOf(node);
      touched ||= originalIndex >= 0;
      segments.unshift(`:nth-child(${index + 1})`);
      node = parent;
    }
    return (positional || touched) && node === el.ownerDocument.documentElement
      ? [':root', ...segments].join(' > ')
      : selectorPath;
  }

  public onChange(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  protected emitChange(): void {
    // Operações em lote (ex.: `rollbackToUndoDepth`) suprimem as notificações intermediárias e emitem uma só no fim.
    if (this.emitSuppressionDepth > 0) return;
    for (const listener of this.changeListeners) {
      listener();
    }
  }

  public getDesignFidelity(): DesignFidelityMode {
    return this.designFidelity;
  }

  public setDesignFidelity(mode: DesignFidelityMode): void {
    this.designFidelity = mode;
    this.persistToLocalStorage();
    this.emitChange();
  }

  public getUserNotes(): string {
    return this.userNotes;
  }

  public setUserNotes(notes: string): void {
    this.userNotes = notes;
    this.persistToLocalStorage();
  }

  public isEditMode(): boolean {
    return this.editModeEnabled;
  }

  public setEditMode(enabled: boolean): void {
    this.editModeEnabled = enabled;
    this.persistToLocalStorage();
    this.emitChange();
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public getUndoCount(): number {
    return this.undoStack.length;
  }

  public getRedoCount(): number {
    return this.redoStack.length;
  }

  public clearUndoRedo(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.persistToLocalStorage();
    this.emitChange();
  }

  public isStyleTransactionActive(): boolean {
    return this.styleTransactionDepth > 0;
  }

  protected resetStyleTransactionState(): void {
    this.styleTransactionDepth = 0;
    this.styleTransactionStartUndoDepth = 0;
    this.styleTransactionEntries.clear();
    this.styleTransactionContrastElements.clear();
    this.styleTransactionDirty = false;
  }

  /** Inicia uma transação de edição contínua (arraste), coalescendo undo e adiando persistência/contraste. */
  public beginStyleTransaction(): void {
    if (this.styleTransactionDepth === 0) {
      this.styleTransactionStartUndoDepth = this.undoStack.length;
      this.styleTransactionEntries.clear();
      this.styleTransactionContrastElements.clear();
      this.styleTransactionDirty = false;
    }
    this.styleTransactionDepth++;
  }

  /** Finaliza a transação mais externa, recalculando contraste pendente e persistindo uma única vez. */
  public commitStyleTransaction(): void {
    if (this.styleTransactionDepth === 0) return;
    this.styleTransactionDepth--;
    if (this.styleTransactionDepth > 0) return;

    const startDepth = this.styleTransactionStartUndoDepth;
    const contrastElements = Array.from(this.styleTransactionContrastElements);
    const wasDirty = this.styleTransactionDirty;
    this.resetStyleTransactionState();

    for (const el of contrastElements) {
      const record = this.records.get(el);
      if (record && el.isConnected !== false) {
        record.accessibilityCheck = this.computeContrast(el);
      }
    }

    const addedEntries = this.undoStack.slice(startDepth);
    if (addedEntries.length > 1) {
      const group = `style-tx-${Date.now()}-${Math.random()}`;
      for (const entry of addedEntries) entry.group = group;
    }

    if (wasDirty && !this.isPerformingRedo) {
      this.redoStack = [];
    }

    if (wasDirty) {
      this.persistToLocalStorage();
      this.emitChange();
    }
  }

  /** Cancela a transação ativa, limpando o estado e revertendo o undoStack sem poluir o redoStack. */
  public cancelStyleTransaction(): void {
    if (this.styleTransactionDepth === 0) return;
    const startDepth = this.styleTransactionStartUndoDepth;
    this.resetStyleTransactionState();
    this.rollbackToUndoDepth(startDepth);
  }

  public enableAutoPersistence(enabled = true): void {
    this.autoPersistenceEnabled = enabled;
  }

  public isAutoPersistenceEnabled(): boolean {
    return this.autoPersistenceEnabled;
  }

  public setStorageKey(key: string): void {
    this.customStorageKey = key;
  }

  public setStorageProvider(storage: Storage): void {
    this.customStorageProvider = storage;
  }

  public getStorageKey(): string {
    if (this.customStorageKey) return this.customStorageKey;
    const path =
      typeof window !== 'undefined' && window.location && window.location.pathname
        ? window.location.pathname
        : '';
    return path ? `ajeito:session:${path}` : 'ajeito:session';
  }

  protected getStorage(): Storage | null {
    if (this.customStorageProvider) {
      return this.customStorageProvider;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
    return null;
  }

  /**
   * Contraste WCAG do elemento, resolvido pela classe concreta (`this.constructor`): o código dos
   * módulos superiores não pode referenciar `SessionStore` (dependência circular) e, assim, quem
   * substitui `SessionStore.computeElementContrast` (testes/harness) continua sendo respeitado.
   */
  protected computeContrast(el: HTMLElement): ReturnType<typeof SessionStoreTailwind.computeElementContrast> {
    return (this.constructor as typeof SessionStoreTailwind).computeElementContrast(el);
  }

  /**
   * Persiste o estado completo da sessão no localStorage.
   */
  public persistToLocalStorage(customKey?: string): boolean {
    if (!this.autoPersistenceEnabled || this.emitSuppressionDepth > 0) return false;
    const storage = this.getStorage();
    if (!storage) return false;

    const key = customKey || this.getStorageKey();

    try {
      const activeRecords: SerializedSessionRecord[] = [];
      const structures = this.structureDraft?.active;
      const structuralAnchors = new Set(structures?.map((entry) => entry.anchor));
      for (const [el, rec] of this.records.entries()) {
        const hasStyles = Object.keys(rec.styleDiff).length > 0;
        const hasText = Boolean(rec.textDiff?.changed);
        const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
        const hasLayout = Boolean(rec.layoutAction);

        if (hasStyles || hasText || hasGeo || hasLayout || rec.componentPropsDiff?.length || structuralAnchors.has(el)) {
          activeRecords.push({
            selectorPath: this.getStorageSelector(el, rec.selectorPath),
            tagName: rec.tagName,
            targetScope: rec.targetScope,
            listScope: rec.listContext.listScope,
            originalClasses: rec.originalClasses,
            styleDiff: rec.styleDiff,
            cascadeDiffs: rec.cascadeDiffs,
            textDiff: rec.textDiff,
            componentPropsDiff: rec.componentPropsDiff,
            activeBreakpointWidth: rec.computedContext?.activeBreakpointWidth,
            canvasActions: rec.canvasActions,
            geometryDiff: rec.geometryDiff,
            layoutAction: rec.layoutAction,
          });
        }
      }

      // Preferências (fidelidade, modo Interagindo) NÃO são lixo de sessão: se diferirem do padrão,
      // vivem na MESMA chave, num estado "vazio" (sem registros/pilhas), e sobrevivem ao reload.
      // clearSession remove a sessão e re-persiste só as preferências (ver clearSession).
      const hasNonDefaultPrefs = this.designFidelity !== 'snap-to-system' || !this.editModeEnabled;
      if (
        activeRecords.length === 0 &&
        this.undoStack.length === 0 &&
        this.redoStack.length === 0 &&
        !this.userNotes &&
        !hasNonDefaultPrefs
      ) {
        storage.removeItem(key);
        return true;
      }

      // Local de propósito: os testes extraem este método isolado do bundle (sem helpers/estáticos).
      const serializeEntry = (entry: UndoEntry): SerializedUndoEntry => ({
        group: entry.group,
        structureData: entry.structure?.data || entry.structureData,
        componentChange: entry.componentChange,
        componentPrevious: entry.componentPrevious,
        selectorPath: entry.selectorPath?.startsWith('[data-ajeito-structure=') ? entry.selectorPath
          : this.getStorageSelector(entry.element, entry.selectorPath),
        type: entry.type,
        cssProperty: entry.cssProperty,
        previousInlineValue: entry.previousInlineValue,
        newValue: entry.newValue,
        styleOptions: entry.styleOptions,
        previousText: entry.previousText,
        newText: entry.newText,
        previousHtml: entry.previousHtml,
        newHtml: entry.newHtml,
        textDetails: entry.textDetails,
        previousDiffEntry: entry.previousDiffEntry,
        breakpointWidth: entry.breakpointWidth,
        previousBreakpointWidth: entry.previousBreakpointWidth,
        parentSelector: entry.parent ? this.getStorageSelector(entry.parent, entry.parentSelector) : undefined,
        previousIndex: entry.previousIndex,
        newIndex: entry.newIndex,
        previousSiblingIndex: entry.previousSiblingIndex,
        previousLayoutAction: entry.previousLayoutAction,
        addedFlags: entry.addedFlags,
        removedFlags: entry.removedFlags,
        geometryKey: entry.geometryKey,
        previousGeometryEntry: entry.previousGeometryEntry,
        autoInline: entry.autoInline,
        autoStyleDiffKeys: entry.autoStyleDiffKeys,
        previousTextDiff: entry.previousTextDiff,
      });
      const serializedUndo: SerializedUndoEntry[] = this.undoStack.map(serializeEntry);
      const serializedRedo: SerializedUndoEntry[] = this.redoStack.map(serializeEntry);
      const childOrders: NonNullable<SerializedSessionState['childOrders']> = [];
      for (const [parent, original] of this.originalChildOrders) {
        const preview = this.structureDraft?.originalPreviewOrder(parent) || Array.from(parent.childNodes);
        if (preview.length !== original.length) continue;
        const originalIndex = new Map(original.map((node, index) => [node, index]));
        const order = preview.map((node) => originalIndex.get(node) ?? -1);
        if (order.includes(-1) || order.every((index, position) => index === position)) continue;
        childOrders.push({ parentSelector: this.getStorageSelector(parent), order });
      }

      const state: SerializedSessionState = {
        version: 1,
        sessionId: this.sessionId,
        url: typeof window !== 'undefined' && window.location ? window.location.href : '',
        timestamp: Date.now(),
        designFidelity: this.designFidelity,
        userNotes: this.userNotes,
        editModeEnabled: this.editModeEnabled,
        records: activeRecords,
        undoStack: serializedUndo,
        redoStack: serializedRedo,
        childOrders: childOrders.length > 0 ? childOrders : undefined,
        structure: structures?.length ? structures.map((entry) => entry.data) : undefined,
      };

      try {
        storage.setItem(key, JSON.stringify(state));
      } catch {
        // Quota excedida (as pilhas, com HTML/diffs, são a parte pesada): regrava ao menos os
        // registros e as preferências, sem undo/redo, em vez de deixar o estado salvo desatualizado.
        storage.setItem(key, JSON.stringify({ ...state, undoStack: [], redoStack: [] }));
      }
      return true;
    } catch {
      return false;
    }
  }
}
