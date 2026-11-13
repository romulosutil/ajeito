/**
 * Ajeito — Session Store (base de instância): estado da sessão, listeners, configurações
 * (fidelidade, notas, modo de edição), contadores de undo/redo, chave/provider do storage e
 * `persistToLocalStorage`. Todos os demais métodos de instância herdam daqui. Também declara os
 * tipos públicos (entrada de undo/redo e formato serializado no localStorage).
 */

import type { CanvasActionType, DesignFidelityMode, ElementModificationRecord, GeometryDiffMap, GeometryDimensionDiff, GeometryDimensionKey, InteractiveStateTarget, ReorderLayoutAction, ResponsiveGuardInfo, StyleChangeOptions, StyleValueDiff, TargetScopeMode, TextContentDiff, TextEditDetails } from '../../types/schema';
import {
  buildDeterministicSelector,
} from '../fiber-inspector';
import { SessionStoreTailwind } from './tailwind-statics';

export interface UndoEntry {
  element: HTMLElement;
  selectorPath?: string;
  type: 'style' | 'text' | 'reorder';
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  previousDiffEntry?: StyleValueDiff;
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
  originalClasses?: string;
  styleDiff: Record<string, StyleValueDiff>;
  cascadeDiffs?: Partial<Record<InteractiveStateTarget, Record<string, StyleValueDiff>>>;
  textDiff?: TextContentDiff;
  canvasActions: CanvasActionType[];
  geometryDiff?: GeometryDiffMap;
  layoutAction?: ReorderLayoutAction;
}

export interface SerializedUndoEntry {
  selectorPath: string;
  type: 'style' | 'text' | 'reorder';
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  styleOptions?: StyleChangeOptions;
  previousText?: string;
  newText?: string;
  previousHtml?: string;
  newHtml?: string;
  previousDiffEntry?: StyleValueDiff;
  parentSelector?: string;
  previousIndex?: number;
  newIndex?: number;
  previousSiblingIndex?: number;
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
}

export class SessionStoreBase extends SessionStoreTailwind {
  protected sessionId: string;
  protected records = new Map<HTMLElement, ElementModificationRecord>();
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

  constructor() {
    super();
    this.sessionId = `ajeito-${Date.now().toString(36)}`;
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
    if (!this.autoPersistenceEnabled) return false;
    const storage = this.getStorage();
    if (!storage) return false;

    const key = customKey || this.getStorageKey();

    try {
      const activeRecords: SerializedSessionRecord[] = [];
      for (const [el, rec] of this.records.entries()) {
        const hasStyles = Object.keys(rec.styleDiff).length > 0;
        const hasText = Boolean(rec.textDiff?.changed);
        const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
        const hasLayout = Boolean(rec.layoutAction);

        if (hasStyles || hasText || hasGeo || hasLayout) {
          activeRecords.push({
            selectorPath: rec.selectorPath || buildDeterministicSelector(el),
            tagName: rec.tagName,
            targetScope: rec.targetScope,
            originalClasses: rec.originalClasses,
            styleDiff: rec.styleDiff,
            cascadeDiffs: rec.cascadeDiffs,
            textDiff: rec.textDiff,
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
        selectorPath: entry.selectorPath || (entry.element ? buildDeterministicSelector(entry.element) : ''),
        type: entry.type,
        cssProperty: entry.cssProperty,
        previousInlineValue: entry.previousInlineValue,
        newValue: entry.newValue,
        styleOptions: entry.styleOptions,
        previousText: entry.previousText,
        newText: entry.newText,
        previousHtml: entry.previousHtml,
        newHtml: entry.newHtml,
        previousDiffEntry: entry.previousDiffEntry,
        parentSelector: entry.parent ? (entry.parentSelector || buildDeterministicSelector(entry.parent)) : undefined,
        previousIndex: entry.previousIndex,
        newIndex: entry.newIndex,
        previousSiblingIndex: entry.previousSiblingIndex,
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
