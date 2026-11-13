/**
 * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
 * Guarda todas as mutações feitas pelo usuário na sessão atual, calcula o contraste WCAG
 * em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
 */

import type {
  AccessibilityContrastCheck,
  AjeitoPayload,
  AnchorCompensationDiff,
  AtomicDesignRole,
  CanvasActionType,
  DesignFidelityMode,
  ElementModificationRecord,
  GridSpanDiff,
  InteractiveStateTarget,
  ListContextInfo,
  ListScopeMode,
  NudgeLayoutTranslation,
  NudgeOffsetDiff,
  PreservedChildNodeInfo,
  ResponsiveGuardInfo,
  RichTextFormatTag,
  StyleValueDiff,
  TargetScopeMode,
  TextContentDiff,
} from '../types/schema';
import {
  buildDeterministicSelector,
  detectComponentBehaviors,
  extractComponentStack,
  findReactFiberOnElement,
} from './fiber-inspector';
import { SelectionEngine } from './selection-engine';
import {
  TAILWIND_PALETTE,
  buildPreviewCss,
  compositeLayers,
  parseCssColorToRgb,
  parseCssColorToRgba,
  resolveTailwindColor,
} from './tailwind-colors';

export interface UndoEntry {
  element: HTMLElement;
  selectorPath?: string;
  type: 'style' | 'text' | 'reorder';
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  previousDiffEntry?: StyleValueDiff;
  styleOptions?: {
    actionType?: CanvasActionType;
    exactValueRequested?: boolean;
    tailwindIntent?: string;
    stateTarget?: InteractiveStateTarget;
    anchorCompensated?: boolean;
    responsiveGuard?: ResponsiveGuardInfo;
  };
  previousText?: string;
  newText?: string;
  previousHtml?: string;
  newHtml?: string;
  textDetails?: any;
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
  geometryKey?: 'width' | 'height';
  previousGeometryEntry?: any;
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
  textDiff?: { original: string; current: string; changed: boolean };
  canvasActions: CanvasActionType[];
  geometryDiff?: any;
  layoutAction?: any;
}

export interface SerializedUndoEntry {
  selectorPath: string;
  type: 'style' | 'text' | 'reorder';
  cssProperty?: string;
  previousInlineValue?: string;
  newValue?: string;
  styleOptions?: any;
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
  geometryKey?: 'width' | 'height';
  previousGeometryEntry?: any;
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

export class SessionStore {
  private sessionId: string;
  private records = new Map<HTMLElement, ElementModificationRecord>();
  private undoStack: UndoEntry[] = [];
  private redoStack: UndoEntry[] = [];
  private designFidelity: DesignFidelityMode = 'snap-to-system';
  private userNotes = '';
  private changeListeners = new Set<() => void>();
  private counter = 0;
  private isPerformingRedo = false;
  private originalStyleAttrs = new WeakMap<HTMLElement, string>();
  private autoPersistenceEnabled = true;
  private customStorageKey?: string;
  private customStorageProvider?: Storage;
  private editModeEnabled = true;
  /** Computed do elemento SEM estado (clone limpo), por elemento/propriedade. */
  private baseComputedCache = new WeakMap<HTMLElement, { key: string; values: Record<string, string> }>();
  /** <div> descartável com o style inline ORIGINAL do elemento (leitura do valor autoral). */
  private authorialInlineProbes = new WeakMap<HTMLElement, HTMLElement>();

  constructor() {
    this.sessionId = `ajeito-${Date.now().toString(36)}`;
  }

  public onChange(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  private emitChange(): void {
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

  private getStorage(): Storage | null {
    if (this.customStorageProvider) {
      return this.customStorageProvider;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
    return null;
  }

  /**
   * Quantos elementos têm modificação REAL. Registros vazios (ensureRecord de seleção, aba de
   * estado, valor no-op) continuam existindo para o HUD, mas não contam: o payload já os filtra,
   * e o contador habilita o botão "Ajeitar".
   */
  public getModificationCount(): number {
    let n = 0;
    for (const rec of this.records.values()) {
      if (SessionStore.hasModifications(rec)) n++;
    }
    return n;
  }

  private static hasModifications(rec: ElementModificationRecord): boolean {
    return (
      Object.keys(rec.styleDiff).length > 0 ||
      Boolean(rec.textDiff?.changed) ||
      Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0) ||
      Boolean(rec.layoutAction)
    );
  }

  public getRecordForElement(el: HTMLElement): ElementModificationRecord | undefined {
    return this.records.get(el);
  }

  public getRecord(el: HTMLElement): ElementModificationRecord | undefined {
    return this.records.get(el);
  }

  /**
   * Cria ou recupera o registro de modificação para um elemento DOM.
   */
  public ensureRecord(el: HTMLElement, listContextOverride?: ListContextInfo | null): ElementModificationRecord {
    let existing = this.records.get(el);
    if (existing) return existing;

    // Guarda o atributo style original (antes de qualquer preview do Ajeito) para que
    // Undo total / Limpar devolvam o elemento exatamente ao estado inicial.
    if (!this.originalStyleAttrs.has(el) && typeof el.getAttribute === 'function') {
      this.originalStyleAttrs.set(el, el.getAttribute('style') || '');
    }

    this.counter += 1;
    const parent = el.parentElement;
    const parentComputed = parent ? window.getComputedStyle(parent) : null;
    const stack = extractComponentStack(el);
    const listContext = listContextOverride || SelectionEngine.detectListContext(el);
    const behaviorContext = detectComponentBehaviors(el);

    const record: ElementModificationRecord = {
      id: `ajeito-${this.counter}`,
      tagName: el.tagName.toLowerCase(),
      selectorPath: buildDeterministicSelector(el),
      componentStack: stack,
      targetScope: 'instance-only',
      listContext,
      behaviorContext,
      originalClasses: typeof el.className === 'string' ? el.className : '',
      computedContext: {
        parentDisplay: parentComputed?.display || 'block',
        parentFlexDirection: parentComputed?.flexDirection || undefined,
        parentAlignItems: parentComputed?.alignItems || undefined,
        parentJustifyContent: parentComputed?.justifyContent || undefined,
        parentGap: parentComputed?.gap || undefined,
        activeBreakpointWidth: window.innerWidth,
      },
      canvasActions: [],
      styleDiff: {},
      cascadeDiffs: {
        default: {},
        hover: {},
        focus: {},
        active: {},
        open: {},
        disabled: {},
      },
    };

    SessionStore.preloadExistingClasses(el, record);

    this.records.set(el, record);
    return record;
  }

  /** Flags que uma ação adicionou/removeu (para o undo/redo inverter exatamente isso). */
  private static flagDelta(
    before: CanvasActionType[],
    after: CanvasActionType[]
  ): { addedFlags?: CanvasActionType[]; removedFlags?: CanvasActionType[] } {
    const added = after.filter((f) => !before.includes(f));
    const removed = before.filter((f) => !after.includes(f));
    return {
      addedFlags: added.length > 0 ? added : undefined,
      removedFlags: removed.length > 0 ? removed : undefined,
    };
  }

  private addActionFlag(record: ElementModificationRecord, action: CanvasActionType): void {
    if (!record.canvasActions.includes(action)) {
      record.canvasActions.push(action);
    }
  }

  /**
   * Atualiza o escopo de aplicação (`instance-only`, `component-definition`, `design-system-and-docs`).
   */
  public setElementTargetScope(el: HTMLElement, scope: TargetScopeMode): void {
    const record = this.ensureRecord(el);
    record.targetScope = scope;
    this.emitChange();
  }

  /**
   * Atualiza o escopo de lista (`all-items` vs `single-item`).
   */
  public setElementListScope(el: HTMLElement, listScope: ListScopeMode): void {
    const record = this.ensureRecord(el);
    record.listContext.listScope = listScope;
    this.emitChange();
  }

  /**
   * Atualiza o estado interativo alvo da edição no HUD ('default', 'hover', 'focus', 'active', 'open').
   * Aplica preview em tempo real no elemento conforme a cascata CSS.
   */
  public setElementStateTarget(el: HTMLElement, target: InteractiveStateTarget): void {
    const record = this.ensureRecord(el);
    record.behaviorContext.activeStateTarget = target;
    this.applyStatePreview(el, target);
    this.emitChange();
  }

  /**
   * Aplica a cascata CSS no inline style do elemento para simulação ao vivo do estado ativo
   * e sincroniza as regras de :hover / :focus / :active na folha de estilo de preview
   * para não destruir o comportamento interativo nativo do componente.
   */
  public applyStatePreview(el: HTMLElement, target: InteractiveStateTarget): void {
    const record = this.records.get(el);
    if (!record) return;

    // Atribui ID determinístico para escopo da folha dinâmica
    if (typeof el.setAttribute === 'function' && !el.getAttribute('data-ajeito-id')) {
      el.setAttribute('data-ajeito-id', record.id);
    }

    if (target !== 'default') {
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('data-ajeito-state-target', target);
      }
      if (typeof el.removeAttribute === 'function') {
        el.removeAttribute('data-ajeito-editing-base');
      }
    } else {
      if (typeof el.removeAttribute === 'function') {
        el.removeAttribute('data-ajeito-state-target');
      }
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('data-ajeito-editing-base', 'true');
      }
    }

    // Propriedades registradas em qualquer nível da cascata
    const propsToApply = new Set<string>();
    if (record.cascadeDiffs) {
      for (const st of ['default', 'hover', 'focus', 'active', 'open', 'disabled'] as InteractiveStateTarget[]) {
        const branch = record.cascadeDiffs[st];
        if (branch) {
          for (const k of Object.keys(branch)) {
            propsToApply.add(k);
          }
        }
      }
    }

    // 1. Aplica o nível base (default). Sem diff no base, a propriedade volta ao valor INLINE
    // AUTORAL (ex.: style="color:red" do próprio HTML), nunca a '' (isso apagava o style autoral).
    for (const prop of propsToApply) {
      const baseDiff = record.cascadeDiffs?.default?.[prop];
      if (baseDiff) {
        (el.style as any)[prop] = SessionStore.toInlinePreviewValue(prop, baseDiff);
      } else {
        (el.style as any)[prop] = this.getAuthorialInline(el, prop);
      }
    }
    // O background-image:none que o preview de um estado escreve não pode vazar ao voltar ao base
    if (propsToApply.has('backgroundColor') && !propsToApply.has('backgroundImage')) {
      (el.style as any).backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
    }

    // 2. Se o estado selecionado for uma pseudo-classe (hover, focus, active, open, disabled), aplica seus overrides subordinados
    if (target !== 'default' && record.cascadeDiffs?.[target]) {
      for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
        (el.style as any)[prop] = SessionStore.toInlinePreviewValue(prop, diff);
      }
      if (record.cascadeDiffs[target]['backgroundColor'] && !record.cascadeDiffs[target]['backgroundImage']) {
        (el.style as any).backgroundImage = 'none';
      }
    }

    // 3. Sincroniza a folha de estilo de simulação dinâmica para preservar :hover e :focus reais
    this.syncDynamicPreviewStylesheet(el, record, target);
  }

  /**
   * Valor inline AUTORAL (style="..." original do HTML/JSX, anterior a qualquer preview do Ajeito)
   * de uma propriedade. '' quando o elemento não tinha essa propriedade inline.
   */
  private getAuthorialInline(el: HTMLElement, prop: string): string {
    if (typeof document === 'undefined') return '';
    const original = this.originalStyleAttrs.get(el);
    if (!original) return '';
    let probe = this.authorialInlineProbes.get(el);
    if (!probe) {
      probe = document.createElement('div');
      probe.setAttribute('style', original);
      this.authorialInlineProbes.set(el, probe);
    }
    return String((probe.style as any)[prop] || '');
  }

  /**
   * Solta o preview de estado de um elemento que deixou de ser editado (outro elemento selecionado
   * ou desseleção): reaplica só o nível default, remove os atributos de edição, zera o estado
   * ativo e devolve à folha de preview TODAS as regras de estado (hover/focus reais voltam a
   * funcionar). Sem isso o inline do Hover ficava preso no elemento anterior.
   */
  public releaseStatePreview(el: HTMLElement): void {
    if (!el) return;
    const record = this.records.get(el);
    if (record) {
      if (record.behaviorContext) record.behaviorContext.activeStateTarget = 'default';
      this.applyStatePreview(el, 'default');
    }
    if (typeof el.removeAttribute === 'function') {
      el.removeAttribute('data-ajeito-state-target');
      el.removeAttribute('data-ajeito-editing-base');
    }
    if (record) this.syncDynamicPreviewStylesheet(el, record, 'default');
  }

  /**
   * Converte tokens internos da cascata em CSS válido para o style inline do preview.
   * `transitionProperty` guarda tokens do Tailwind ("colors", "shadow"); escrevê-los crus gerava
   * `transition-property: colors` (inválido) e `transition` virava `all` (mais amplo que o Tailwind v3).
   */
  public static toInlinePreviewValue(prop: string, diff: { after: string; tailwindIntent?: string }): string {
    const value = diff?.after ?? '';
    if (prop !== 'transitionProperty') return value;
    const intent = (diff.tailwindIntent || '').replace(/^[a-z-]+:/, '');
    const TW_DEFAULT =
      'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter';
    const TW_COLORS = 'color, background-color, border-color, text-decoration-color, fill, stroke';
    if (intent === 'transition') return TW_DEFAULT;
    const v = value.trim().toLowerCase();
    if (v === 'colors') return TW_COLORS;
    if (v === 'shadow') return 'box-shadow';
    return value;
  }

  /**
   * Monta o shorthand `transition` com duração/easing em CADA propriedade da lista.
   * `transition: color, background-color 200ms ease` só anima a última (as demais ficam 0s).
   */
  public static buildTransitionShorthand(propList: string, duration: string, easing: string): string {
    const props = String(propList || 'all')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (props.length === 0 || props.includes('none')) return 'none';
    return props.map((p) => `${p} ${duration} ${easing}`).join(', ');
  }

  private syncDynamicPreviewStylesheet(
    el: HTMLElement,
    record: ElementModificationRecord,
    activeTarget: InteractiveStateTarget = record.behaviorContext?.activeStateTarget || 'default'
  ): void {
    if (typeof document === 'undefined') return;
    let sheet = document.getElementById('ajeito-preview-sheet') as HTMLStyleElement | null;
    if (!sheet) {
      sheet = document.createElement('style');
      sheet.id = 'ajeito-preview-sheet';
      document.head?.appendChild(sheet);
    }

    const id = el.getAttribute ? el.getAttribute('data-ajeito-id') || record.id : record.id;
    // Em edição (atributos de estado presentes) só as regras da aba ativa; solto, todas.
    const isEditing =
      typeof el.getAttribute === 'function' &&
      Boolean(el.getAttribute('data-ajeito-state-target') || el.getAttribute('data-ajeito-editing-base'));
    const css = buildPreviewCss(record as any, id, activeTarget, isEditing, SessionStore.toInlinePreviewValue);

    (this as any)._previewCssMap = (this as any)._previewCssMap || new Map<string, string>();
    (this as any)._previewCssMap.set(id, css);

    let fullCss = '';
    for (const r of (this as any)._previewCssMap.values()) {
      fullCss += r + '\n';
    }
    sheet.textContent = fullCss;
  }

  /**
   * Remove uma sobrescrita específica de um estado subordinado, fazendo a propriedade
   * voltar a herdar o valor da base na cascata CSS.
   */
  public removeStateStyleOverride(
    el: HTMLElement,
    cssProperty: string,
    target: InteractiveStateTarget
  ): void {
    const record = this.records.get(el);
    if (!record || !record.cascadeDiffs?.[target]) return;

    delete record.cascadeDiffs[target][cssProperty];
    delete record.styleDiff[`${target}:${cssProperty}`];

    this.resetInlineIfUnused(el, record, cssProperty);
    this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
    this.emitChange();
  }

  /**
   * applyStatePreview só itera propriedades que ainda existem na cascata; quando a última
   * ocorrência de `prop` some (override removido ou valor revertido ao original), o inline que o
   * preview escreveu ficava preso. Devolve a propriedade ao valor inline AUTORAL.
   */
  private resetInlineIfUnused(el: HTMLElement, record: ElementModificationRecord, prop: string): void {
    for (const branch of Object.values(record.cascadeDiffs || {})) {
      if (branch && branch[prop]) return;
    }
    (el.style as any)[prop] = this.getAuthorialInline(el, prop);
    if (prop === 'backgroundColor') {
      let hasImage = false;
      for (const branch of Object.values(record.cascadeDiffs || {})) {
        if (branch && branch['backgroundImage']) hasImage = true;
      }
      if (!hasImage) (el.style as any).backgroundImage = this.getAuthorialInline(el, 'backgroundImage');
    }
  }

  /**
   * Obtém o estilo efetivo considerando a cascata CSS (Base -> Estado Ativo)
   * e indica se o valor exibido é herdado da base ou sobrescrito no estado.
   */
  public getEffectiveStyle(
    el: HTMLElement,
    cssProperty: string,
    target?: InteractiveStateTarget
  ): { value: string; isInherited: boolean; tailwindIntent?: string; isPreloaded?: boolean } {
    const record = this.records.get(el);
    const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';

    // 1. Se estiver em estado pseudo-classe e houver override específico para esse estado
    if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
      const diff = record.cascadeDiffs[activeTarget][cssProperty];
      return {
        value: diff.after,
        isInherited: false,
        tailwindIntent: diff.tailwindIntent,
        isPreloaded: Boolean(diff.isPreloaded),
      };
    }

    // 2. Herança da Base (default)
    if (record?.cascadeDiffs?.default?.[cssProperty]) {
      const diff = record.cascadeDiffs.default[cssProperty];
      return {
        value: diff.after,
        isInherited: activeTarget !== 'default',
        tailwindIntent: diff.tailwindIntent,
        isPreloaded: Boolean(diff.isPreloaded),
      };
    }

    // 3. Sem diff em nenhum nível: valor do base SEM estado. O computed do próprio elemento
    // refletiria :hover/:focus/:disabled REAIS (cursor sobre o botão) e o preview do Ajeito.
    const val = this.readBaseComputed(el, cssProperty) || (el.style as any)[cssProperty] || '';
    return {
      value: val,
      isInherited: activeTarget !== 'default',
    };
  }

  /**
   * Computed style de uma propriedade no elemento SEM nenhum estado (hover/focus/active/disabled)
   * e sem o preview do Ajeito: lê um clone raso (sem data-ajeito-*, sem disabled, com o style
   * inline autoral), invisível (visibility:hidden; position:fixed; pointer-events:none;
   * transition:none), inserido logo após o elemento e removido em seguida. Cacheado por
   * elemento/propriedade (invalida ao mudar class, style original ou largura da janela).
   * Elementos customizados (tag com hífen) não são clonados (o construtor teria efeitos
   * colaterais): nesse caso cai no getComputedStyle do próprio elemento, sem cache.
   * Público para poder ser stubado nos testes.
   */
  public readBaseComputed(el: HTMLElement, cssProperty: string): string {
    const cls = typeof el.className === 'string' ? el.className : '';
    const original = this.originalStyleAttrs.get(el) ?? '';
    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    const key = cls + '|' + original + '|' + width;
    let entry = this.baseComputedCache.get(el);
    if (!entry || entry.key !== key) {
      entry = { key, values: {} };
      this.baseComputedCache.set(el, entry);
    }
    if (Object.prototype.hasOwnProperty.call(entry.values, cssProperty)) {
      return entry.values[cssProperty];
    }
    const fromClone = this.readComputedOnCleanClone(el, cssProperty);
    if (fromClone !== null) {
      entry.values[cssProperty] = fromClone;
      return fromClone;
    }
    return typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
      ? String((window.getComputedStyle(el) as any)[cssProperty] || '')
      : '';
  }

  private readComputedOnCleanClone(el: HTMLElement, cssProperty: string): string | null {
    if (
      typeof document === 'undefined' ||
      typeof window === 'undefined' ||
      typeof window.getComputedStyle !== 'function' ||
      typeof el.cloneNode !== 'function' ||
      !el.parentNode ||
      el.isConnected === false ||
      String(el.tagName || '').includes('-')
    ) {
      return null;
    }
    let clone: HTMLElement | null = null;
    try {
      clone = el.cloneNode(false) as HTMLElement;
      for (const attr of [
        'data-ajeito-id',
        'data-ajeito-state-target',
        'data-ajeito-editing-base',
        'disabled',
        'aria-disabled',
        'data-disabled',
      ]) {
        clone.removeAttribute(attr);
      }
      const authorial = this.originalStyleAttrs.has(el)
        ? this.originalStyleAttrs.get(el) || ''
        : (typeof el.getAttribute === 'function' && el.getAttribute('style')) || '';
      const separator = authorial.trim() && !authorial.trim().endsWith(';') ? ';' : '';
      clone.setAttribute(
        'style',
        authorial +
          separator +
          'visibility:hidden !important;position:fixed !important;pointer-events:none !important;transition:none !important;animation:none !important;'
      );
      el.parentNode.insertBefore(clone, el.nextSibling);
      return String((window.getComputedStyle(clone) as any)[cssProperty] || '');
    } catch {
      return null;
    } finally {
      if (clone) {
        if (typeof clone.remove === 'function') clone.remove();
        else clone.parentNode?.removeChild(clone);
      }
    }
  }

  /**
   * Verifica se uma medida em pixels foge do Grid padrão de 4pt/8pt (ex: 13px, 19px).
   */
  public static isNonGridPixelValue(val: string): boolean {
    const match = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
    if (!match) return false;
    const num = parseFloat(match[1]);
    if (num === 0 || num === 1 || num === 2) return false;
    return num % 4 !== 0;
  }

  /**
   * Retorna a paleta completa de cores oficiais do Tailwind CSS.
   */
  public static getTailwindPalette(): Record<string, Record<string, string>> {
    return TAILWIND_PALETTE;
  }

  /**
   * Resolve um token de cor do Tailwind (ex: "slate-900", "blue-500", "white") para seu valor hexadecimal.
   */
  public static resolveTailwindColor(name: string): string | null {
    return resolveTailwindColor(name);
  }

  /**
   * Identifica se uma cor hexadecimal corresponde a um token oficial do Tailwind CSS.
   */
  public static findTailwindToken(
    hex: string
  ): { family: string; shade: string; token: string; hex: string } | null {
    if (!hex) return null;
    const lower = hex.toLowerCase().trim();
    if (lower === '#ffffff') return { family: 'base', shade: 'white', token: 'white', hex: '#ffffff' };
    if (lower === '#000000') return { family: 'base', shade: 'black', token: 'black', hex: '#000000' };

    for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
      for (const [shade, h] of Object.entries(shades)) {
        if (h.toLowerCase() === lower) {
          return { family, shade, token: `${family}-${shade}`, hex: h };
        }
      }
    }
    return null;
  }

  /**
   * Gera o elemento HTML <datalist> com as cores oficiais do Tailwind CSS
   * para ser anexado ao DOM e lido pelo seletor nativo de cor (<input type="color" list="...">).
   */
  public static generateTailwindColorDatalistHtml(id = 'ajeito-tailwind-palette'): string {
    const options: string[] = [
      '<option value="#ffffff">white</option>',
      '<option value="#000000">black</option>',
    ];
    for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
      for (const [shade, hex] of Object.entries(shades)) {
        options.push(`<option value="${hex}">${family}-${shade}</option>`);
      }
    }
    return `<datalist id="${id}">${options.join('')}</datalist>`;
  }

  /**
   * Converte uma classe utilitária do Tailwind para propriedades e valores de estilo CSS.
   */
  public static parseTailwindUtility(utility: string): Record<string, string> | null {
    const u = utility.trim();

    // 1. Background color
    if (u.startsWith('bg-')) {
      const col = resolveTailwindColor(u.slice(3));
      if (col) return { backgroundColor: col };
    }

    // 2. Text color e Font size
    if (u.startsWith('text-')) {
      const rest = u.slice(5);
      const fontSizes: Record<string, string> = {
        xs: '12px',
        sm: '14px',
        base: '16px',
        lg: '18px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '30px',
        '4xl': '36px',
      };
      if (fontSizes[rest]) {
        return { fontSize: fontSizes[rest] };
      }
      const sizeArbitrary = rest.match(/^\[(\d+)px\]$/);
      if (sizeArbitrary) {
        return { fontSize: `${sizeArbitrary[1]}px` };
      }
      const col = resolveTailwindColor(rest);
      if (col) return { color: col };
    }

    // 3. Font weight
    if (u.startsWith('font-')) {
      const rest = u.slice(5);
      const weights: Record<string, string> = {
        thin: '100',
        extralight: '200',
        light: '300',
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
        extrabold: '800',
        black: '900',
      };
      if (weights[rest]) return { fontWeight: weights[rest] };
      const arb = rest.match(/^\[(\d+)\]$/);
      if (arb) return { fontWeight: arb[1] };
    }

    // 4. Border width, color, style
    if (u.startsWith('border-')) {
      const rest = u.slice(7);
      const widths: Record<string, string> = {
        '0': '0px',
        '2': '2px',
        '4': '4px',
        '8': '8px',
      };
      if (widths[rest]) return { borderWidth: widths[rest] };
      const arbWidth = rest.match(/^\[(\d+)px\]$/);
      if (arbWidth) return { borderWidth: `${arbWidth[1]}px` };

      const styles = ['solid', 'dashed', 'dotted', 'double', 'none'];
      if (styles.includes(rest)) return { borderStyle: rest };

      const col = resolveTailwindColor(rest);
      if (col) return { borderColor: col };
    } else if (u === 'border') {
      return { borderWidth: '1px' };
    }

    // 5. Border radius
    if (u.startsWith('rounded-')) {
      const rest = u.slice(8);
      const radii: Record<string, string> = {
        none: '0px',
        sm: '2px',
        md: '6px',
        lg: '8px',
        xl: '12px',
        '2xl': '16px',
        '3xl': '24px',
        full: '9999px',
      };
      if (radii[rest]) return { borderRadius: radii[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { borderRadius: `${arb[1]}px` };
    } else if (u === 'rounded') {
      return { borderRadius: '4px' };
    }

    // 6. Padding
    if (u.startsWith('p-')) {
      const rest = u.slice(2);
      const scale: Record<string, string> = {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
      };
      if (scale[rest]) return { padding: scale[rest], paddingTop: scale[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { padding: `${arb[1]}px`, paddingTop: `${arb[1]}px` };
    }

    // 7. Gap
    if (u.startsWith('gap-')) {
      const rest = u.slice(4);
      const scale: Record<string, string> = {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
      };
      if (scale[rest]) return { gap: scale[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { gap: `${arb[1]}px` };
    }

    // 8. Opacity
    if (u.startsWith('opacity-')) {
      const rest = u.slice(8);
      const opacities: Record<string, string> = {
        '0': '0',
        '25': '0.25',
        '50': '0.5',
        '60': '0.6',
        '75': '0.75',
        '80': '0.8',
        '100': '1',
      };
      if (opacities[rest]) return { opacity: opacities[rest] };
      const arb = rest.match(/^\[([0-9.]+)\]$/);
      if (arb) return { opacity: arb[1] };
    }

    // 9. Cursor
    if (u.startsWith('cursor-')) {
      const rest = u.slice(7);
      return { cursor: rest };
    }

    // 10. Transitions
    if (u.startsWith('transition-')) {
      const rest = u.slice(11);
      return { transitionProperty: rest };
    } else if (u === 'transition') {
      return { transitionProperty: 'all' };
    }

    if (u.startsWith('duration-')) {
      const rest = u.slice(9);
      if (/^\d+$/.test(rest)) return { transitionDuration: `${rest}ms` };
      const arb = rest.match(/^\[(\d+)ms\]$/);
      if (arb) return { transitionDuration: `${arb[1]}ms` };
    }

    if (u.startsWith('ease-')) {
      const rest = u.slice(5);
      return { transitionTimingFunction: rest === 'in-out' ? 'ease-in-out' : (rest === 'in' ? 'ease-in' : (rest === 'out' ? 'ease-out' : rest)) };
    }

    return null;
  }

  /**
   * Pré-carrega classes utilitárias existentes no HTML/JSX do elemento para a estrutura de cascata,
   * indexando estilos da base e de modificadores (:hover, :focus, :active, :disabled, open).
   */
  public static preloadExistingClasses(el: HTMLElement, record: ElementModificationRecord): void {
    const rawClass = typeof el.className === 'string' ? el.className : '';
    if (!rawClass.trim()) return;

    record.cascadeDiffs = record.cascadeDiffs || {
      default: {},
      hover: {},
      focus: {},
      active: {},
      open: {},
      disabled: {},
    };

    const tokens = rawClass.split(/\s+/).filter(Boolean);

    for (const token of tokens) {
      let stateTarget: InteractiveStateTarget = 'default';
      let utility = token;

      if (token.startsWith('hover:')) {
        stateTarget = 'hover';
        utility = token.slice(6);
      } else if (token.startsWith('focus:') || token.startsWith('focus-visible:') || token.startsWith('focus-within:')) {
        stateTarget = 'focus';
        utility = token.replace(/^focus(-visible|-within)?:/, '');
      } else if (token.startsWith('active:')) {
        stateTarget = 'active';
        utility = token.slice(7);
      } else if (token.startsWith('disabled:')) {
        stateTarget = 'disabled';
        utility = token.slice(9);
      } else if (token.startsWith('data-[state=open]:') || token.startsWith('data-[state=active]:') || token.startsWith('aria-expanded:')) {
        stateTarget = 'open';
        utility = token.replace(/^(data-\[state=(open|active)\]:|aria-expanded:)/, '');
      } else if (token.includes(':')) {
        continue;
      }

      record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

      const parsed = SessionStore.parseTailwindUtility(utility);
      if (parsed) {
        for (const [prop, val] of Object.entries(parsed)) {
          record.cascadeDiffs[stateTarget]![prop] = {
            before: val,
            after: val,
            tailwindIntent: token,
            stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
            inheritedFromBase: false,
            isPreloaded: true,
          };
        }
      }
    }
  }

  /**
   * Infere a classe utilitária do Tailwind para valores de espaçamento, borda, dimensões e cores,
   * aplicando o modificador do estado alvo quando aplicável (ex: hover:bg-slate-800)
   * e guards responsivos/grid (ex: col-span-2, col-span-full, min-h-*, w-full max-w-*).
   */
  public static inferTailwindIntent(
    cssProperty: string,
    value: string,
    stateTarget: InteractiveStateTarget = 'default',
    options: {
      atomicRole?: AtomicDesignRole;
      isGrid?: boolean;
    } = {}
  ): string | undefined {
    let baseIntent: string | undefined;

    // 1. Suporte a CSS Grid Columns e Rows
    if (cssProperty === 'gridColumn') {
      const v = value.trim();
      if (v === '1 / -1' || v === 'full' || v === '1/-1') {
        baseIntent = 'col-span-full';
      } else if (v === 'auto' || v === 'span 1') {
        baseIntent = v === 'auto' ? 'col-auto' : 'col-span-1';
      } else {
        const m = v.match(/span\s+(\d+)/);
        if (m) {
          baseIntent = `col-span-${m[1]}`;
        } else {
          baseIntent = `col-[${v.replace(/\s+/g, '_')}]`;
        }
      }
    } else if (cssProperty === 'gridRow') {
      const v = value.trim();
      if (v === '1 / -1' || v === 'full' || v === '1/-1') {
        baseIntent = 'row-span-full';
      } else if (v === 'auto' || v === 'span 1') {
        baseIntent = v === 'auto' ? 'row-auto' : 'row-span-1';
      } else {
        const m = v.match(/span\s+(\d+)/);
        if (m) {
          baseIntent = `row-span-${m[1]}`;
        } else {
          baseIntent = `row-[${v.replace(/\s+/g, '_')}]`;
        }
      }
    }

    // Suporte a margens auto (ml-auto, mr-auto, mt-auto, mb-auto, mx-auto, m-auto)
    const trimmedVal = value.trim().toLowerCase();
    if (!baseIntent && (trimmedVal === 'auto' || trimmedVal === '0 auto')) {
      if (cssProperty === 'marginLeft') baseIntent = 'ml-auto';
      else if (cssProperty === 'marginRight') baseIntent = 'mr-auto';
      else if (cssProperty === 'marginTop') baseIntent = 'mt-auto';
      else if (cssProperty === 'marginBottom') baseIntent = 'mb-auto';
      else if (cssProperty === 'margin') baseIntent = trimmedVal === '0 auto' ? 'mx-auto' : 'm-auto';
    }

    const numMatch = value.trim().match(/^(\d+(?:\.\d+)?)px$/);
    if (!baseIntent && numMatch) {
      const px = parseFloat(numMatch[1]);
      const scaleUnit = px / 4;
      const isScale = Number.isInteger(scaleUnit);

      const prefixMap: Record<string, string> = {
        padding: 'p',
        paddingTop: 'pt',
        paddingRight: 'pr',
        paddingBottom: 'pb',
        paddingLeft: 'pl',
        margin: 'm',
        marginTop: 'mt',
        marginRight: 'mr',
        marginBottom: 'mb',
        marginLeft: 'ml',
        gap: 'gap',
        columnGap: 'gap-x',
        rowGap: 'gap-y',
        width: 'w',
        height: 'h',
        minHeight: 'min-h',
      };

      const cornerPropMap: Record<string, string> = {
        borderTopLeftRadius: 'rounded-tl',
        borderTopRightRadius: 'rounded-tr',
        borderBottomRightRadius: 'rounded-br',
        borderBottomLeftRadius: 'rounded-bl',
      };

      if (cornerPropMap[cssProperty]) {
        const prefix = cornerPropMap[cssProperty];
        const cornerMap: Record<number, string> = {
          0: `${prefix}-none`,
          2: `${prefix}-sm`,
          4: `${prefix}`,
          6: `${prefix}-md`,
          8: `${prefix}-lg`,
          12: `${prefix}-xl`,
          16: `${prefix}-2xl`,
          24: `${prefix}-3xl`,
        };
        if (px >= 9990 || px >= 48) baseIntent = `${prefix}-full`;
        else if (cornerMap[px]) baseIntent = cornerMap[px];
        else baseIntent = `${prefix}-[${px}px]`;
      } else if (cssProperty === 'borderRadius') {
        const radiusMap: Record<number, string> = {
          0: 'rounded-none',
          2: 'rounded-sm',
          4: 'rounded',
          6: 'rounded-md',
          8: 'rounded-lg',
          12: 'rounded-xl',
          16: 'rounded-2xl',
          24: 'rounded-3xl',
        };
        if (px >= 9990) baseIntent = 'rounded-full';
        else if (radiusMap[px]) baseIntent = radiusMap[px];
        else baseIntent = `rounded-[${px}px]`;
      } else if (cssProperty === 'fontSize') {
        const fontMap: Record<number, string> = {
          12: 'text-xs',
          14: 'text-sm',
          16: 'text-base',
          18: 'text-lg',
          20: 'text-xl',
          24: 'text-2xl',
          30: 'text-3xl',
          36: 'text-4xl',
        };
        if (fontMap[px]) baseIntent = fontMap[px];
        else baseIntent = `text-[${px}px]`;
      } else if (cssProperty === 'borderWidth') {
        const borderMap: Record<number, string> = {
          0: 'border-0',
          1: 'border',
          2: 'border-2',
          4: 'border-4',
          8: 'border-8',
        };
        if (borderMap[px]) baseIntent = borderMap[px];
        else baseIntent = `border-[${px}px]`;
      } else if (cssProperty === 'width') {
        // Guard Responsivo: se largura > 340px em não-átomos, recomenda w-full max-w-[...px] para prevenir quebra mobile
        if (px > 340 && options.atomicRole && options.atomicRole !== 'atom') {
          baseIntent = isScale && scaleUnit > 0 ? `w-full max-w-${scaleUnit}` : `w-full max-w-[${px}px]`;
        } else {
          baseIntent = isScale && scaleUnit > 0 ? `w-${scaleUnit}` : `w-[${px}px]`;
        }
      } else if (cssProperty === 'height') {
        // Guard Responsivo: em moléculas/organismos/páginas, nunca emite h-[...px] rígido que corta conteúdo; usa min-h
        if (options.atomicRole && options.atomicRole !== 'atom') {
          baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
        } else {
          baseIntent = isScale && scaleUnit > 0 ? `h-${scaleUnit}` : `h-[${px}px]`;
        }
      } else if (cssProperty === 'minHeight') {
        baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
      } else {
        const prefix = prefixMap[cssProperty];
        if (prefix) {
          baseIntent = isScale && scaleUnit > 0 ? `${prefix}-${scaleUnit}` : `${prefix}-[${px}px]`;
        }
      }
    } else if (cssProperty === 'fontWeight') {
      const weightMap: Record<string, string> = {
        '400': 'font-normal',
        '500': 'font-medium',
        '600': 'font-semibold',
        '700': 'font-bold',
        '800': 'font-extrabold',
        normal: 'font-normal',
        medium: 'font-medium',
        semibold: 'font-semibold',
        bold: 'font-bold',
      };
      baseIntent = weightMap[value.toLowerCase()] || `font-[${value}]`;
    } else if (cssProperty === 'borderWidth') {
      const borderMap: Record<string, string> = {
        '0': 'border-0',
        '0px': 'border-0',
        '1': 'border',
        '1px': 'border',
        '2': 'border-2',
        '2px': 'border-2',
        '4': 'border-4',
        '4px': 'border-4',
        '8': 'border-8',
        '8px': 'border-8',
      };
      baseIntent = borderMap[value.toLowerCase()] || `border-[${value}]`;
    } else if (cssProperty === 'borderStyle') {
      const styleMap: Record<string, string> = {
        solid: 'border-solid',
        dashed: 'border-dashed',
        dotted: 'border-dotted',
        double: 'border-double',
        none: 'border-none',
      };
      baseIntent = styleMap[value.toLowerCase()] || `border-${value}`;
    } else if (cssProperty === 'borderColor' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'border-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'border-black';
      else baseIntent = `border-[${value}]`;
    } else if (cssProperty === 'backgroundColor' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'bg-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'bg-black';
      else baseIntent = `bg-[${value}]`;
    } else if (cssProperty === 'color' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'text-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'text-black';
      else baseIntent = `text-[${value}]`;
    } else if (cssProperty === 'overflow') {
      const v = value.trim();
      if (v === 'hidden') baseIntent = 'overflow-hidden';
      else if (v === 'auto') baseIntent = 'overflow-auto';
      else if (v === 'visible') baseIntent = 'overflow-visible';
      else if (v === 'scroll') baseIntent = 'overflow-scroll';
      else if (v === 'clip') baseIntent = 'overflow-clip';
    } else if (cssProperty === 'opacity') {
      const v = parseFloat(value);
      if (v === 0) baseIntent = 'opacity-0';
      else if (v === 0.25) baseIntent = 'opacity-25';
      else if (v === 0.5) baseIntent = 'opacity-50';
      else if (v === 0.6) baseIntent = 'opacity-60';
      else if (v === 0.75) baseIntent = 'opacity-75';
      else if (v === 0.8) baseIntent = 'opacity-80';
      else if (v === 1) baseIntent = 'opacity-100';
      else baseIntent = `opacity-[${value}]`;
    } else if (cssProperty === 'cursor') {
      const v = value.trim().toLowerCase();
      if (v === 'pointer') baseIntent = 'cursor-pointer';
      else if (v === 'not-allowed') baseIntent = 'cursor-not-allowed';
      else if (v === 'default') baseIntent = 'cursor-default';
      else if (v === 'wait') baseIntent = 'cursor-wait';
      else baseIntent = `cursor-${v}`;
    } else if (cssProperty === 'transitionProperty' || cssProperty === 'transition') {
      const v = value.trim().toLowerCase();
      if (v === 'none') baseIntent = 'transition-none';
      else if (v === 'all') baseIntent = 'transition-all';
      else if (v === 'colors' || v.includes('color')) baseIntent = 'transition-colors';
      else if (v === 'opacity') baseIntent = 'transition-opacity';
      else if (v === 'transform') baseIntent = 'transition-transform';
      else if (v === 'shadow' || v.includes('shadow')) baseIntent = 'transition-shadow';
      else baseIntent = 'transition';
    } else if (cssProperty === 'transitionDuration') {
      const v = value.trim();
      const m = v.match(/^(\d+)ms$/);
      const ms = m ? parseInt(m[1], 10) : parseInt(v, 10);
      const durationMap: Record<number, string> = {
        0: 'duration-0',
        75: 'duration-75',
        100: 'duration-100',
        150: 'duration-150',
        200: 'duration-200',
        300: 'duration-300',
        500: 'duration-500',
        700: 'duration-700',
        1000: 'duration-1000',
      };
      baseIntent = durationMap[ms] || `duration-[${v}]`;
    } else if (cssProperty === 'transitionTimingFunction') {
      const v = value.trim().toLowerCase();
      if (v === 'linear') baseIntent = 'ease-linear';
      else if (v === 'ease-in' || v.includes('0.4, 0, 1')) baseIntent = 'ease-in';
      else if (v === 'ease-out' || v.includes('0, 0, 0.2')) baseIntent = 'ease-out';
      else if (v === 'ease-in-out' || v.includes('0.4, 0, 0.2')) baseIntent = 'ease-in-out';
      else baseIntent = `ease-[${value}]`;
    }

    if (!baseIntent) return undefined;

    // Aplica o modificador correspondente ao estado alvo ativo
    if (stateTarget === 'hover') return `hover:${baseIntent}`;
    if (stateTarget === 'focus') return `focus:${baseIntent}`;
    if (stateTarget === 'active') return `active:${baseIntent}`;
    if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;
    if (stateTarget === 'disabled') return `disabled:${baseIntent}`;

    return baseIntent;
  }

  /**
   * Aplica e registra uma mutação de estilo CSS no elemento, calculando contraste WCAG
   * sempre que cores forem alteradas e preservando a flag `exactValueRequested`.
   */
  public recordStyleChange(
    el: HTMLElement,
    cssProperty: string,
    newValue: string,
    options: {
      actionType?: CanvasActionType;
      exactValueRequested?: boolean;
      tailwindIntent?: string;
      tokenName?: string;
      stateTarget?: InteractiveStateTarget;
      anchorCompensated?: boolean;
      responsiveGuard?: ResponsiveGuardInfo;
    } = {}
  ): void {
    // Alvo ausente ou removido do DOM (evento tardio de um controle cujo elemento já saiu da tela):
    // não há o que pintar, e gravar criaria um record fantasma (e undo) para um nó morto.
    if (!el || !el.style || (el as any).isConnected === false) return;

    const previousInline = (el.style as any)[cssProperty] || '';

    const record = this.ensureRecord(el);
    // Snapshots para o undo reverter TUDO que esta mutação causa (flags, geometria, efeitos auto).
    const flagsBefore = [...record.canvasActions];
    const geometryKey: 'width' | 'height' | undefined =
      cssProperty === 'width' ? 'width' : cssProperty === 'height' || cssProperty === 'minHeight' ? 'height' : undefined;
    const previousGeometryEntry = geometryKey ? (record.geometryDiff as any)?.[geometryKey] : undefined;
    const autoInline: Record<string, string> = {};
    const autoStyleDiffKeys: string[] = [];
    // Valor do base SEM estado (clone limpo): o computed real refletiria :hover/:focus sob o cursor
    const computedBefore = this.readBaseComputed(el, cssProperty);
    const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';
    // No estado base o diff pode ser o PRÉ-CARREGADO das classes (só em cascadeDiffs.default)
    const existingDiff =
      stateTarget === 'default'
        ? record.styleDiff[cssProperty] || record.cascadeDiffs?.default?.[cssProperty]
        : record.cascadeDiffs?.[stateTarget]?.[cssProperty];
    // No-op: mesmo valor já registrado (ex.: 'input' + 'change' do mesmo campo numérico).
    // Sem esta guarda, cada edição digitada empilhava 2 entradas iguais e exigia 2× Ctrl+Z.
    if (
      !this.isPerformingRedo &&
      existingDiff &&
      !existingDiff.isPreloaded &&
      existingDiff.after === newValue &&
      (!options.tailwindIntent || options.tailwindIntent === existingDiff.tailwindIntent)
    ) {
      return;
    }
    // No-op sem diff anterior: valor pedido idêntico ao computado atual (ex.: backgroundImage
    // "none → none" ao escolher cor sólida). Só no estado base, para não perder overrides de estado.
    if (
      !this.isPerformingRedo &&
      !existingDiff &&
      stateTarget === 'default' &&
      typeof newValue === 'string' &&
      newValue.trim() !== '' &&
      newValue.trim() === String(computedBefore || '').trim()
    ) {
      return;
    }

    // No-op: valor pedido idêntico ao que a classe do base já define (diff pré-carregado).
    if (
      !this.isPerformingRedo &&
      stateTarget === 'default' &&
      existingDiff?.isPreloaded &&
      typeof newValue === 'string' &&
      newValue.trim() === String(existingDiff.after ?? '').trim()
    ) {
      return;
    }

    // Em estado subordinado sem diff próprio, o "antes" é o valor efetivo do base (diff default).
    const baseDiffForBefore = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty] : undefined;
    const originalBefore = existingDiff
      ? existingDiff.before
      : baseDiffForBefore?.after || computedBefore || previousInline;

    record.cascadeDiffs = record.cascadeDiffs || {};
    record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

    const detectedToken =
      options.tokenName ||
      ((cssProperty === 'backgroundColor' || cssProperty === 'color' || cssProperty === 'borderColor') &&
      newValue.startsWith('#')
        ? SessionStore.findTailwindToken(newValue)?.token
        : undefined);

    const isExact =
      options.exactValueRequested ??
      (this.designFidelity === 'exact-pixel' || (detectedToken ? false : SessionStore.isNonGridPixelValue(newValue)));

    const primaryRole = record.componentStack[0]?.atomicRole || 'atom';
    // Cor que corresponde a um token oficial da paleta: a intenção é a classe do token
    // (ex.: bg-violet-950), não o valor arbitrário bg-[#2e1065].
    const TOKEN_PREFIX: Record<string, string> = { backgroundColor: 'bg', color: 'text', borderColor: 'border' };
    const tokenIntent =
      !options.tailwindIntent && detectedToken && TOKEN_PREFIX[cssProperty]
        ? `${TOKEN_PREFIX[cssProperty]}-${detectedToken}`
        : undefined;
    let twIntent =
      options.tailwindIntent ||
      tokenIntent ||
      SessionStore.inferTailwindIntent(cssProperty, newValue, stateTarget, { atomicRole: primaryRole });

    if (twIntent && stateTarget !== 'default' && !twIntent.startsWith(`${stateTarget}:`)) {
      twIntent = `${stateTarget}:${twIntent}`;
    }

    const diffEntry: StyleValueDiff = {
      before: originalBefore,
      after: newValue,
      tailwindIntent: twIntent,
      tokenName: detectedToken,
      exactValueRequested: isExact,
      stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
      inheritedFromBase: false,
      isPreloaded: false,
    };

    // Voltou manualmente ao valor ORIGINAL (16px→20px→16px): não há mudança a reportar. A entrada
    // before===after ia ao payload; remove o diff (o undo continua podendo restaurar o anterior).
    const isRevert =
      Boolean(existingDiff) &&
      !existingDiff!.isPreloaded &&
      String(newValue ?? '').trim() === String(existingDiff!.before ?? '').trim();

    if (isRevert) {
      delete record.cascadeDiffs[stateTarget]![cssProperty];
      delete record.styleDiff[stateTarget === 'default' ? cssProperty : `${stateTarget}:${cssProperty}`];
      this.resetInlineIfUnused(el, record, cssProperty);
    } else {
      // Salva no ramo correspondente da cascata CSS
      record.cascadeDiffs[stateTarget]![cssProperty] = diffEntry;

      // Preserva compatibilidade e acessibilidade direta em styleDiff
      if (stateTarget === 'default') {
        record.styleDiff[cssProperty] = diffEntry;
      } else {
        record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
      }
    }

    // Coordena transições no inline style para pré-visualização ao vivo
    if (['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'transition'].includes(cssProperty)) {
      try {
        const propDiff = record.cascadeDiffs?.[stateTarget]?.transitionProperty || record.cascadeDiffs?.default?.transitionProperty;
        const prop = propDiff ? SessionStore.toInlinePreviewValue('transitionProperty', propDiff) : 'all';
        const dur = record.cascadeDiffs?.[stateTarget]?.transitionDuration?.after || record.cascadeDiffs?.default?.transitionDuration?.after || '200ms';
        const ease = record.cascadeDiffs?.[stateTarget]?.transitionTimingFunction?.after || record.cascadeDiffs?.default?.transitionTimingFunction?.after || 'ease-in-out';
        el.style.transition = SessionStore.buildTransitionShorthand(prop, dur, ease);
      } catch {}
    }

    // Se o elemento for display: inline e estiver recebendo padding/margin/width/height/minHeight,
    // converte para inline-block para que a edição manual tenha impacto visual real imediato
    if (
      !isRevert &&
      ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height', 'minHeight'].includes(cssProperty) &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function'
    ) {
      try {
        const compDisplay = window.getComputedStyle(el).display;
        if (compDisplay === 'inline') {
          autoInline.display = (el.style as any).display || '';
          (el.style as any).display = 'inline-block';
        }
      } catch {}
    }

    // Se estiver definindo borderWidth > 0, garante borderStyle: solid caso não haja
    if (!isRevert && cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
      if (!record.cascadeDiffs[stateTarget]?.borderStyle && !(el.style as any).borderStyle) {
        autoInline.borderStyle = '';
        (el.style as any).borderStyle = 'solid';
      }
    }

    // Guarda de overflow-hidden: ao aplicar border-radius em elementos containers com filhos,
    // garante overflow: hidden para evitar que elementos filhos vazem nos cantos arredondados
    const isRadiusProperty = [
      'borderRadius',
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomRightRadius',
      'borderBottomLeftRadius',
    ].includes(cssProperty);

    if (
      !isRevert &&
      isRadiusProperty &&
      newValue !== '0px' &&
      newValue !== '0' &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function' &&
      el.children &&
      el.children.length > 0
    ) {
      try {
        const comp = window.getComputedStyle(el);
        if (comp.overflow === 'visible' && !(el.style as any).overflow) {
          autoInline.overflow = '';
          (el.style as any).overflow = 'hidden';
          if (!record.styleDiff.overflow) {
            record.styleDiff.overflow = {
              before: comp.overflow,
              after: 'hidden',
              tailwindIntent: 'overflow-hidden',
              stateTarget,
            };
            autoStyleDiffKeys.push('overflow');
          }
        }
      } catch {}
    }

    // Aplica o preview no DOM de acordo com o estado ativo
    this.applyStatePreview(el, record.behaviorContext.activeStateTarget);

    if (!isRevert) this.addActionFlag(record, options.actionType || 'style-changed');

    if (isRevert) {
      // Reverteu ao original: a geometria derivada e as flags acompanham o diff removido
      const siblingProp = cssProperty === 'height' ? 'minHeight' : cssProperty === 'minHeight' ? 'height' : null;
      if (geometryKey && record.geometryDiff && !(siblingProp && record.styleDiff[siblingProp])) {
        delete (record.geometryDiff as any)[geometryKey];
        if (Object.keys(record.geometryDiff).length === 0) delete record.geometryDiff;
      }
      if (Object.keys(record.styleDiff).length === 0) {
        record.canvasActions = record.canvasActions.filter((a) => a !== 'style-changed');
      }
      const g: any = record.geometryDiff;
      if (
        geometryKey &&
        (!g || (!g.width && !g.height && !g.anchorCompensation)) &&
        !record.styleDiff.gridColumn &&
        !record.styleDiff.gridRow
      ) {
        record.canvasActions = record.canvasActions.filter((a) => a !== 'resized');
      }
    } else if (cssProperty === 'width' || cssProperty === 'height' || cssProperty === 'minHeight') {
      // Se mudou largura ou altura/minHeight, sincroniza também em geometryDiff
      record.geometryDiff = record.geometryDiff || {};
      const numMatch = newValue.match(/^(\d+(?:\.\d+)?)px$/);
      const px = numMatch ? parseFloat(numMatch[1]) : 0;

      if (cssProperty === 'width') {
        const parentW = el.parentElement?.getBoundingClientRect().width || 0;
        const elW = el.getBoundingClientRect().width;
        const isResponsiveGuardApplied = px > 340 && primaryRole !== 'atom';
        record.geometryDiff.width = {
          before: originalBefore,
          after: newValue,
          matchesParentWidth: parentW > 0 && Math.abs(parentW - elW) <= 4,
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
          anchorCompensated: options.anchorCompensated,
          responsiveGuard: options.responsiveGuard || (isResponsiveGuardApplied ? {
            applied: true,
            guardType: 'max-width',
            breakpointSafe: true,
            warningNote: 'Largura > 340px adaptada para fluidez responsiva (w-full max-w-*)',
          } : undefined),
        };
      } else {
        const isMinHeightGuard = (cssProperty === 'minHeight' || primaryRole !== 'atom');
        record.geometryDiff.height = {
          before: originalBefore,
          after: newValue,
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
          anchorCompensated: options.anchorCompensated,
          responsiveGuard: options.responsiveGuard || (isMinHeightGuard ? {
            applied: true,
            guardType: 'min-height',
            breakpointSafe: true,
            warningNote: 'Altura adaptada para min-height prevenindo corte de conteúdo (overflow)',
          } : undefined),
        };
      }
      this.addActionFlag(record, 'resized');
    }

    // Sempre recalcula o contraste WCAG para manter o badge de acessibilidade atualizado
    record.accessibilityCheck = SessionStore.computeElementContrast(el);

    this.undoStack.push({
      element: el,
      selectorPath: buildDeterministicSelector(el),
      type: 'style',
      cssProperty,
      previousInlineValue: previousInline,
      newValue,
      previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
      styleOptions: { ...options, stateTarget },
      ...SessionStore.flagDelta(flagsBefore, record.canvasActions),
      geometryKey,
      previousGeometryEntry,
      autoInline: Object.keys(autoInline).length > 0 ? autoInline : undefined,
      autoStyleDiffKeys: autoStyleDiffKeys.length > 0 ? autoStyleDiffKeys : undefined,
    });

    if (!this.isPerformingRedo) {
      this.redoStack = [];
    }

    this.persistToLocalStorage();
    this.emitChange();
  }

  /**
   * Registra compensação de âncora nos eixos Oeste (W) e/ou Norte (N) para garantir
   * que os cantos opostos (Leste e Sul) permaneçam travados na tela durante o redimensionamento.
   */
  public recordAnchorCompensation(
    el: HTMLElement,
    deltaX: number,
    deltaY: number,
    axes: ('west' | 'north')[],
    method: 'margin' | 'position' = 'margin'
  ): void {
    const record = this.ensureRecord(el);
    record.geometryDiff = record.geometryDiff || {};
    record.geometryDiff.anchorCompensation = {
      deltaX,
      deltaY,
      axes,
      method,
    };
    this.addActionFlag(record, 'resized');
    this.emitChange();
  }

  /**
   * Registra alteração de colunas/linhas em container CSS Grid (col-span-*, row-span-*).
   */
  public recordGridSpan(
    el: HTMLElement,
    type: 'column' | 'row',
    span: number,
    totalTracks: number,
    options: { exactValueRequested?: boolean } = {}
  ): void {
    const cssPropName = type === 'column' ? 'gridColumn' : 'gridRow';
    // Span inalterado (1 coluna em item "auto", sem diff anterior): não é mudança.
    // Antes gravava "gridColumn auto → auto" / "col-auto" no payload.
    {
      const existing = this.records.get(el)?.styleDiff?.[cssPropName];
      const computedVal =
        typeof window !== 'undefined' ? String((window.getComputedStyle(el) as any)[cssPropName] || '') : '';
      if (!existing && span === 1 && /^auto(\s*\/\s*auto)?$/.test(computedVal.trim())) {
        return;
      }
    }
    const record = this.ensureRecord(el);
    record.geometryDiff = record.geometryDiff || {};
    const tailwindIntent =
      type === 'column'
        ? span >= totalTracks
          ? 'col-span-full'
          : span === 1
            ? 'col-auto'
            : `col-span-${span}`
        : span >= totalTracks
          ? 'row-span-full'
          : span === 1
            ? 'row-auto'
            : `row-span-${span}`;

    record.geometryDiff.gridSpan = {
      type,
      span,
      totalTracks,
      tailwindIntent,
    };

    const cssProp = type === 'column' ? 'gridColumn' : 'gridRow';
    const cssVal = span >= totalTracks ? '1 / -1' : span === 1 ? 'auto' : `span ${span}`;
    this.recordStyleChange(el, cssProp, cssVal, {
      actionType: 'resized',
      exactValueRequested: options.exactValueRequested ?? false,
      tailwindIntent,
    });
  }

  /**
   * Registra se o elemento foi redimensionado com trava de proporção ativa.
   */
  public recordAspectRatioLocked(el: HTMLElement, locked: boolean): void {
    const record = this.ensureRecord(el);
    record.geometryDiff = record.geometryDiff || {};
    record.geometryDiff.aspectRatioLocked = locked;
    this.emitChange();
  }

  /**
   * Registra edição de texto inline (`dblclick`), com suporte à preservação cirúrgica de nós filhos
   * (ícones JSX, badges e slots), detecção de interpolações dinâmicas e formatação rich-text.
   */
  public recordTextChange(
    el: HTMLElement,
    originalText: string,
    newText: string,
    details?: {
      originalHtml?: string;
      currentHtml?: string;
      preservedChildren?: PreservedChildNodeInfo[];
      hasInterpolations?: boolean;
      interpolationHints?: string[];
      richTextTags?: RichTextFormatTag[];
      suggestedReplacement?: string;
    }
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

  private pushTextUndo(
    el: HTMLElement,
    record: ElementModificationRecord,
    previousTextDiff: TextContentDiff | undefined,
    flagsBefore: CanvasActionType[],
    originalText: string,
    newText: string,
    details: any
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
      ...SessionStore.flagDelta(flagsBefore, record.canvasActions),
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
    SessionStore.animateFlip(parent, () => {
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
      ...SessionStore.flagDelta(flagsBefore, record.canvasActions),
    });

    if (!this.isPerformingRedo) {
      this.redoStack = [];
    }

    this.persistToLocalStorage();
    this.emitChange();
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
          (rec.geometryDiff as any)[last.geometryKey] = last.previousGeometryEntry;
        } else if (rec.geometryDiff) {
          delete (rec.geometryDiff as any)[last.geometryKey];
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
      (last.element.style as any)[prop] = last.previousInlineValue || '';
      // Efeitos colaterais automáticos da mutação (display:inline-block, borderStyle:solid, overflow:hidden)
      for (const [p, v] of Object.entries(last.autoInline || {})) {
        (last.element.style as any)[p] = v || '';
      }
      // Um "voltar ao original" removeu o registro/diff: o undo precisa recriá-lo
      const rec =
        this.records.get(last.element) || (last.previousDiffEntry ? this.ensureRecord(last.element) : undefined);
      if (rec) {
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
        rec.accessibilityCheck = SessionStore.computeElementContrast(last.element);
        this.cleanupEmptyRecord(last.element);
      }
    } else if (last.type === 'text') {
      if (typeof last.previousHtml === 'string') {
        last.element.innerHTML = last.previousHtml;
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
      SessionStore.animateFlip(parent, () => {
        parent.insertBefore(element, prevSibling);
      });
      const rec = this.records.get(element);
      if (rec) {
        delete rec.layoutAction;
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
   * Refaz a última alteração desfeita na sessão (`Ctrl+Shift+Z` / `Ctrl+Y`).
   */
  public redoLastAction(): HTMLElement | null {
    const entry = this.redoStack.pop();
    if (!entry) return null;

    this.isPerformingRedo = true;
    try {
      if (entry.type === 'style' && entry.cssProperty && entry.newValue !== undefined) {
        this.recordStyleChange(entry.element, entry.cssProperty, entry.newValue, entry.styleOptions);
      } else if (entry.type === 'text' && typeof entry.newText === 'string') {
        if (typeof entry.newHtml === 'string') {
          entry.element.innerHTML = entry.newHtml;
        } else {
          entry.element.textContent = entry.newText;
        }
        this.recordTextChange(entry.element, entry.previousText || '', entry.newText, entry.textDetails);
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

    this.persistToLocalStorage();
    this.emitChange();
    return entry.element;
  }

  private cleanupEmptyRecord(el: HTMLElement): void {
    const rec = this.records.get(el);
    if (!rec) return;
    const hasStyles = Object.keys(rec.styleDiff).length > 0;
    const hasText = Boolean(rec.textDiff?.changed);
    const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
    const hasLayout = Boolean(rec.layoutAction);
    if (!hasStyles && !hasText && !hasGeo && !hasLayout) {
      this.restoreOriginalInlineStyles(el, rec);
      this.records.delete(el);
    }
  }

  /**
   * Devolve ao elemento os valores inline originais de todas as propriedades que o preview
   * do Ajeito escreveu (inclusive as pré-carregadas das classes, ex.: font-weight/color),
   * e remove as regras de preview (:hover/:focus) e atributos de estado associados.
   * Sem isso, um Undo total deixava `color`/`font-weight` inline que anulam `hover:`/`md:`.
   */
  private restoreOriginalInlineStyles(el: HTMLElement, rec: ElementModificationRecord): void {
    if (typeof document === 'undefined' || !el?.style) return;
    const props = new Set<string>();
    for (const branch of Object.values(rec.cascadeDiffs || {})) {
      for (const k of Object.keys(branch || {})) props.add(k);
    }
    for (const k of Object.keys(rec.styleDiff || {})) {
      props.add(k.includes(':') ? k.split(':').pop()! : k);
    }

    const originalAttr = this.originalStyleAttrs.get(el) ?? '';
    const tmp = document.createElement('div');
    tmp.setAttribute('style', originalAttr);
    for (const prop of props) {
      (el.style as any)[prop] = (tmp.style as any)[prop] || '';
    }
    if (props.has('backgroundColor')) {
      el.style.backgroundImage = tmp.style.backgroundImage || '';
    }
    if (!originalAttr && el.getAttribute('style') === '') {
      el.removeAttribute('style');
    }

    el.removeAttribute?.('data-ajeito-state-target');
    el.removeAttribute?.('data-ajeito-editing-base');
    const id = (el.getAttribute?.('data-ajeito-id')) || rec.id;
    const map: Map<string, string> | undefined = (this as any)._previewCssMap;
    if (map?.delete(id)) {
      const sheet = document.getElementById('ajeito-preview-sheet');
      if (sheet) sheet.textContent = Array.from(map.values()).join('\n');
    }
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

      if (state.sessionId) this.sessionId = state.sessionId;
      if (state.designFidelity) this.designFidelity = state.designFidelity;
      if (typeof state.userNotes === 'string') this.userNotes = state.userNotes;
      if (typeof state.editModeEnabled === 'boolean') this.editModeEnabled = state.editModeEnabled;

      let restoredCount = 0;

      if (Array.isArray(state.records) && typeof document !== 'undefined') {
        for (const item of state.records) {
          // Item nulo/malformado não pode abortar a restauração dos válidos seguintes
          if (!item || typeof item !== 'object' || !item.selectorPath) continue;
          let el: HTMLElement | null = null;
          try {
            el = document.querySelector(item.selectorPath) as HTMLElement | null;
          } catch {}
          if (!el) continue;

          const rec = this.ensureRecord(el);
          rec.targetScope = item.targetScope || 'instance-only';
          if (item.canvasActions) rec.canvasActions = item.canvasActions;
          if (item.geometryDiff) rec.geometryDiff = item.geometryDiff;
          if (item.layoutAction) rec.layoutAction = item.layoutAction;
          if (item.cascadeDiffs) rec.cascadeDiffs = item.cascadeDiffs;
          if (item.styleDiff) rec.styleDiff = item.styleDiff;
          if (item.textDiff) rec.textDiff = item.textDiff;

          // Re-aplica estilos inline no elemento
          if (item.styleDiff) {
            for (const [prop, diff] of Object.entries(item.styleDiff)) {
              if (!prop.includes(':') && diff?.after) {
                (el.style as any)[prop] = diff.after;
              }
            }
          }

          // Se tiver texto editado, re-aplica
          if (item.textDiff?.changed) {
            if (item.textDiff.currentHtml) {
              el.innerHTML = item.textDiff.currentHtml;
            } else if (item.textDiff.current) {
              el.textContent = item.textDiff.current;
            }
          }

          // Re-aplica a cascata UMA vez, no estado ativo do elemento (normalmente "default").
          // Antes, iterava todos os estados e o último (disabled) ficava "preso" no preview.
          if (item.cascadeDiffs) {
            this.applyStatePreview(el, rec.behaviorContext?.activeStateTarget || 'default');
          }

          rec.accessibilityCheck = SessionStore.computeElementContrast(el);
          restoredCount++;
        }
      }

      // Reconecta uma entrada serializada ao DOM real; null (nula/malformada/elemento sumiu) é pulada.
      // Local de propósito: os testes extraem este método isolado do bundle (sem helpers/estáticos).
      const deserializeEntry = (item: SerializedUndoEntry | null | undefined): UndoEntry | null => {
        if (!item || typeof item !== 'object' || !item.selectorPath) return null;
        let el: HTMLElement | null = null;
        try {
          el = document.querySelector(item.selectorPath) as HTMLElement | null;
        } catch {}
        if (!el) return null;
        let parent: HTMLElement | undefined;
        if (item.parentSelector) {
          try {
            parent = (document.querySelector(item.parentSelector) as HTMLElement) || undefined;
          } catch {}
        }
        return {
          element: el,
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
          previousDiffEntry: item.previousDiffEntry,
          parent,
          parentSelector: item.parentSelector,
          previousIndex: item.previousIndex,
          newIndex: item.newIndex,
          previousSiblingIndex: item.previousSiblingIndex,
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
   * Limpa todas as modificações da sessão atual e remove dados persistidos no localStorage.
   * Se resetDom for true, desfaz as alterações visuais aplicadas nos elementos DOM da página.
   */
  public clearSession(resetDom = false): void {
    if (resetDom) {
      for (const [el, rec] of this.records.entries()) {
        // Restaura o inline ORIGINAL (não o computed "before", que deixava ex. font-size: 18px
        // fixo no style e anulava classes responsivas/hover depois do "Limpar").
        this.restoreOriginalInlineStyles(el, rec);
        if (rec.textDiff?.originalHtml) {
          el.innerHTML = rec.textDiff.originalHtml;
        } else if (rec.textDiff?.original) {
          el.textContent = rec.textDiff.original;
        }
      }
    }
    this.records.clear();
    this.undoStack = [];
    this.redoStack = [];
    this.userNotes = '';
    this.clearLocalStorage();
    this.emitChange();
  }

  /**
   * Calcula a taxa de contraste WCAG 2.1 entre a cor do texto (`color`)
   * e a cor de fundo efetiva (`backgroundColor`) do elemento ou de seus ancestrais.
   * Suporta amostragem de gradientes (linear/radial) e imagens, identificando o pior caso
   * de contraste (WCAG SC 1.4.3) e oferecendo sugestão matemática de auto-correção para 4.5:1.
   */
  public static computeElementContrast(
    el: HTMLElement,
    customFgHex?: string,
    customBgHex?: string
  ): AccessibilityContrastCheck {
    // Elementos com `transition-all`/`transition-colors`: logo após trocar a cor, o computed style
    // devolve o valor NO MEIO da animação (ex.: #e9d5ff em vez de #2e1065) e o payload ia com um
    // FAIL falso. Desliga a transição só durante a leitura e restaura o style inline intacto.
    const style = (el as any)?.style;
    if (!style || typeof style.setProperty !== 'function' || typeof style.cssText !== 'string') {
      return SessionStore.computeElementContrastNow(el, customFgHex, customBgHex);
    }
    const savedCssText = style.cssText;
    try {
      style.setProperty('transition', 'none', 'important');
      return SessionStore.computeElementContrastNow(el, customFgHex, customBgHex);
    } finally {
      style.cssText = savedCssText;
    }
  }

  private static computeElementContrastNow(
    el: HTMLElement,
    customFgHex?: string,
    customBgHex?: string
  ): AccessibilityContrastCheck {
    const computed = window.getComputedStyle(el);
    const fgRgb =
      (customFgHex ? SessionStore.parseCssColorToRgb(customFgHex) : null) ||
      SessionStore.parseCssColorToRgb(computed.color) || [15, 23, 42];
    const fgHex = SessionStore.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);

    const sampling = SessionStore.resolveBackgroundSampling(el, customBgHex);
    const lumFg = SessionStore.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);

    let minRatio = Infinity;
    let maxRatio = -Infinity;
    let worstBgHex = sampling.primaryHex;

    for (const bgHex of sampling.sampledBackgrounds) {
      const bgRgb = SessionStore.parseCssColorToRgb(bgHex) || [255, 255, 255];
      const lumBg = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
      const brightest = Math.max(lumFg, lumBg);
      const darkest = Math.min(lumFg, lumBg);
      const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;
      if (ratio < minRatio) {
        minRatio = ratio;
        worstBgHex = bgHex;
      }
      if (ratio > maxRatio) {
        maxRatio = ratio;
      }
    }

    if (minRatio === Infinity) {
      minRatio = 1.0;
      maxRatio = 1.0;
    }

    const fontSizePx = parseFloat(computed.fontSize || '16');
    const fontWeight = parseInt(computed.fontWeight || '400', 10);
    const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);

    let wcagLevel: AccessibilityContrastCheck['wcagLevel'] = 'FAIL';
    if (minRatio >= 7.0) {
      wcagLevel = 'AAA';
    } else if (minRatio >= 4.5) {
      wcagLevel = 'AA';
    } else if (minRatio >= 3.0 && isLargeText) {
      wcagLevel = 'AA-Large';
    }

    const autoFixResult = SessionStore.calculateAutoFixColor(
      fgHex,
      sampling.sampledBackgrounds,
      4.5,
      isLargeText
    );

    return {
      foregroundHex: fgHex,
      backgroundHex: worstBgHex,
      contrastRatio: minRatio,
      wcagLevel,
      isLargeText,
      backgroundType: sampling.backgroundType,
      sampledBackgrounds: sampling.sampledBackgrounds,
      minContrastRatio: minRatio,
      maxContrastRatio: maxRatio,
      worstBackgroundHex: worstBgHex,
      autoFixHex: autoFixResult.autoFixHex,
      canAutoFix: minRatio < 4.5,
    };
  }

  /**
   * Resolve a amostragem de fundo do elemento analisando hierarquia DOM,
   * CSS gradients (linear, radial, conic), URLs de imagem de fundo e tags <img> sobrepostas.
   */
  public static resolveBackgroundSampling(
    el: HTMLElement,
    customBgHex?: string
  ): {
    backgroundType: 'solid' | 'gradient' | 'image';
    primaryHex: string;
    sampledBackgrounds: string[];
    worstBackgroundHex: string;
    gradientCss?: string;
  } {
    if (customBgHex) {
      const hex = customBgHex.startsWith('#') ? customBgHex : `#${customBgHex}`;
      return {
        backgroundType: 'solid',
        primaryHex: hex,
        sampledBackgrounds: [hex],
        worstBackgroundHex: hex,
      };
    }

    let curr: HTMLElement | null = el;
    let foundGradientStr: string | null = null;
    let foundImageUrl: string | null = null;
    let foundImageEl: HTMLElement | null = null;
    let foundSolidRgb: [number, number, number] | null = null;
    let foundGradientEl: HTMLElement | null = null;

    while (curr) {
      if (typeof window !== 'undefined' && window.getComputedStyle) {
        const comp = window.getComputedStyle(curr);
        const bgImg = comp.backgroundImage || '';
        if (bgImg && bgImg !== 'none') {
          if (/gradient/i.test(bgImg)) {
            if (!foundGradientStr) {
              foundGradientStr = bgImg;
              foundGradientEl = curr;
            }
          } else if (/url\(/i.test(bgImg)) {
            if (!foundImageUrl) foundImageUrl = bgImg;
          }
        }

        // Detecta <img> ou <picture> próximo atuando como camada de fundo
        if (!foundImageEl && curr.querySelector) {
          const img = curr.querySelector('img, picture');
          if (img && img instanceof HTMLElement && img !== el && !img.contains(el)) {
            try {
              const imgRect = img.getBoundingClientRect();
              const elRect = el.getBoundingClientRect();
              if (
                imgRect.width > 20 &&
                imgRect.height > 20 &&
                elRect.left >= imgRect.left - 10 &&
                elRect.right <= imgRect.right + 10 &&
                elRect.top >= imgRect.top - 10 &&
                elRect.bottom <= imgRect.bottom + 10
              ) {
                foundImageEl = img;
              }
            } catch {
              // noop
            }
          }
        }

        if (!foundSolidRgb) {
          const parsed = SessionStore.parseCssColorToRgb(comp.backgroundColor, true);
          if (parsed) foundSolidRgb = parsed;
        }

        if (foundGradientStr || foundImageUrl || foundImageEl) {
          break;
        }
      }
      curr = curr.parentElement;
    }

    // 1. Caso Fundo com Gradiente
    if (foundGradientStr) {
      // Fundo sob o gradiente = background-color do próprio elemento + ancestrais (alpha blending)
      const backdrop = foundGradientEl
        ? SessionStore.compositeSolidBackground(foundGradientEl) || [255, 255, 255]
        : null;
      const extractedRgb = SessionStore.extractColorsFromCssString(foundGradientStr, backdrop as [number, number, number] | null);
      if (extractedRgb.length > 0) {
        const hexList = Array.from(
          new Set(extractedRgb.map((c) => SessionStore.rgbToHex(c[0], c[1], c[2])))
        );
        return {
          backgroundType: 'gradient',
          primaryHex: hexList[0],
          sampledBackgrounds: hexList,
          worstBackgroundHex: hexList[0],
          gradientCss: foundGradientStr,
        };
      }
    }

    // 2. Caso Fundo com Imagem
    if (foundImageUrl || foundImageEl) {
      const sampledRgb = SessionStore.sampleImageBackground(foundImageEl || el);
      const hexList = sampledRgb.map((c) => SessionStore.rgbToHex(c[0], c[1], c[2]));
      if (hexList.length === 0) {
        const fallbackHex = foundSolidRgb
          ? SessionStore.rgbToHex(foundSolidRgb[0], foundSolidRgb[1], foundSolidRgb[2])
          : '#1e293b';
        hexList.push(fallbackHex);
      }
      return {
        backgroundType: 'image',
        primaryHex: hexList[0],
        sampledBackgrounds: Array.from(new Set(hexList)),
        worstBackgroundHex: hexList[0],
      };
    }

    // 3. Caso Fundo Sólido Padrão (com composição alfa de camadas translúcidas, ex.: bg-slate-800/60)
    const composited = SessionStore.compositeSolidBackground(el);
    const solidRgb = composited || foundSolidRgb;
    const solidHex = solidRgb
      ? SessionStore.rgbToHex(solidRgb[0], solidRgb[1], solidRgb[2])
      : '#ffffff';

    return {
      backgroundType: 'solid',
      primaryHex: solidHex,
      sampledBackgrounds: [solidHex],
      worstBackgroundHex: solidHex,
    };
  }

  /**
   * Compõe (alpha blending "source-over") os background-color translúcidos do elemento
   * e de seus ancestrais até encontrar uma camada opaca (ou o branco do canvas do navegador).
   * Retorna null se nenhuma camada tiver cor visível.
   */
  public static compositeSolidBackground(
    el: HTMLElement,
    ownColor?: string | null
  ): [number, number, number] | null {
    if (typeof window === 'undefined' || !window.getComputedStyle) return null;
    const layers: Array<[number, number, number, number]> = [];
    let curr: HTMLElement | null = el;
    // `ownColor`: valor de background-color da ABA ativa do HUD (ex.: pré-carregado
    // rgba(51, 65, 85, 0.5)); sem ele, usa o computed real do elemento.
    let useOwnColor = Boolean(ownColor);
    while (curr) {
      const bg = useOwnColor ? String(ownColor) : window.getComputedStyle(curr).backgroundColor || '';
      useOwnColor = false;
      const c = parseCssColorToRgba(bg);
      if (c && c[3] > 0) {
        layers.push([c[0], c[1], c[2], Math.min(1, c[3])]);
        if (c[3] >= 1) break;
      }
      curr = curr.parentElement;
    }
    return compositeLayers(layers);
  }

  /**
   * Amostra pixels de um elemento <img> ou imagem de fundo via Canvas 2D offscreen.
   */
  public static sampleImageBackground(
    imgOrEl: HTMLElement,
    textRect?: DOMRect
  ): [number, number, number][] {
    if (typeof document === 'undefined') return [];
    try {
      const img =
        imgOrEl instanceof HTMLImageElement
          ? imgOrEl
          : (imgOrEl.querySelector('img') as HTMLImageElement | null);

      if (img && img.complete && img.naturalWidth > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, 64, 64);
          const coords = [
            [8, 8],
            [56, 8],
            [32, 32],
            [8, 56],
            [56, 56],
          ];
          const samples: [number, number, number][] = [];
          for (const [x, y] of coords) {
            const px = ctx.getImageData(x, y, 1, 1).data;
            if (px[3] > 20) {
              samples.push([px[0], px[1], px[2]]);
            }
          }
          if (samples.length > 0) return samples;
        }
      }
    } catch {
      // Ignora silenciosamente em caso de restrição de segurança CORS
    }
    return [];
  }

  /**
   * Extrai e interpola pontos de cor a partir de definições de gradiente CSS
   * (linear-gradient, radial-gradient, conic-gradient) para amostragem fiel.
   */
  public static extractColorsFromCssString(
    cssStr: string,
    backdrop?: [number, number, number] | null
  ): [number, number, number][] {
    if (!cssStr) return [];
    const colors: [number, number, number][] = [];

    // 1. Cores RGBA / RGB
    const rgbRegex = /rgba?\(\s*\d+\s*[,\s]+\s*\d+\s*[,\s]+\s*\d+(?:\s*[,/\s]+\s*[\d.]+%?\s*)?\)/gi;
    let rgbMatch: RegExpExecArray | null;
    while ((rgbMatch = rgbRegex.exec(cssStr)) !== null) {
      // Paradas translúcidas (ex.: from-slate-800/80) são compostas sobre o fundo REAL por baixo
      // do gradiente (backdrop), não sobre branco — antes, card escuro virava #a5a9b1 e FAIL falso.
      if (backdrop) {
        const m = rgbMatch[0].match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/i);
        if (m && m[4] !== undefined) {
          const alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
          if (Number.isFinite(alpha) && alpha < 1) {
            const a = Math.max(0, alpha);
            colors.push([
              Math.round(parseInt(m[1], 10) * a + backdrop[0] * (1 - a)),
              Math.round(parseInt(m[2], 10) * a + backdrop[1] * (1 - a)),
              Math.round(parseInt(m[3], 10) * a + backdrop[2] * (1 - a)),
            ]);
            continue;
          }
        }
      }
      const parsed = SessionStore.parseCssColorToRgb(rgbMatch[0]);
      if (parsed) colors.push(parsed);
    }

    // 2. Cores Hex (#fff, #ffffff, #ffffffff)
    const hexRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
    let hexM: RegExpExecArray | null;
    while ((hexM = hexRegex.exec(cssStr)) !== null) {
      const parsed = SessionStore.parseCssColorToRgb(hexM[0]);
      if (parsed) colors.push(parsed);
    }

    // 3. Cores HSL
    const hslRegex = /hsla?\(\s*[\d.]+\s*(?:deg)?[,\s]+[\d.]+%[,\s]+[\d.]+(?:%|\s*[,/\s]+[\d.]+%?)?\)/gi;
    let hslM: RegExpExecArray | null;
    while ((hslM = hslRegex.exec(cssStr)) !== null) {
      const parsed = SessionStore.parseCssColorToRgb(hslM[0]);
      if (parsed) colors.push(parsed);
    }

    // Se houver 2 ou mais paradas, interpola pontos intermediários (50%) para amostragem contínua
    if (colors.length >= 2) {
      const interpolated: [number, number, number][] = [];
      for (let i = 0; i < colors.length - 1; i++) {
        const c1 = colors[i];
        const c2 = colors[i + 1];
        interpolated.push(c1);
        interpolated.push([
          Math.round((c1[0] + c2[0]) / 2),
          Math.round((c1[1] + c2[1]) / 2),
          Math.round((c1[2] + c2[2]) / 2),
        ]);
      }
      interpolated.push(colors[colors.length - 1]);
      return interpolated;
    }

    return colors;
  }

  /**
   * Calcula matematicamente o ajuste mínimo de tom/luminosidade na cor do texto
   * para atingir o contraste alvo WCAG (4.5:1 AA por padrão), preservando o matiz
   * (Hue) e saturação da identidade visual do design original.
   */
  public static calculateAutoFixColor(
    fgHex: string,
    backgroundHexes: string | string[],
    targetRatio = 4.5,
    isLargeText = false
  ): {
    autoFixHex: string;
    targetRatio: number;
    achievedRatio: number;
    worstBackgroundHex: string;
  } {
    const bgList = Array.isArray(backgroundHexes) ? backgroundHexes : [backgroundHexes];
    const safeBgList = bgList.length > 0 ? bgList : ['#ffffff'];

    const bgRgbList: [number, number, number][] = safeBgList.map((bg) => {
      return SessionStore.parseCssColorToRgb(bg) || [255, 255, 255];
    });

    const fgRgb = SessionStore.parseCssColorToRgb(fgHex) || [15, 23, 42];
    const [h, s, origL] = SessionStore.rgbToHsl(fgRgb[0], fgRgb[1], fgRgb[2]);

    const evalContrastAgainstAll = (testRgb: [number, number, number]) => {
      const lumFg = SessionStore.relativeLuminance(testRgb[0], testRgb[1], testRgb[2]);
      let minRatio = Infinity;
      let worstHex = safeBgList[0];
      for (let i = 0; i < bgRgbList.length; i++) {
        const bgRgb = bgRgbList[i];
        const lumBg = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
        const brightest = Math.max(lumFg, lumBg);
        const darkest = Math.min(lumFg, lumBg);
        const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;
        if (ratio < minRatio) {
          minRatio = ratio;
          worstHex = safeBgList[i];
        }
      }
      return { minRatio, worstHex };
    };

    // Se a cor atual já atinge o contraste exigido, preserva
    const currentEval = evalContrastAgainstAll(fgRgb);
    if (currentEval.minRatio >= targetRatio) {
      return {
        autoFixHex: fgHex,
        targetRatio,
        achievedRatio: currentEval.minRatio,
        worstBackgroundHex: currentEval.worstHex,
      };
    }

    // Calcula luminância média do fundo para priorizar escurecer vs clarear
    const avgBgLum =
      bgRgbList.reduce((acc, c) => acc + SessionStore.relativeLuminance(c[0], c[1], c[2]), 0) /
      bgRgbList.length;

    // 1. Busca por Escurecimento (diminuir Lightness mantendo Tom/Saturação)
    let bestDarkenL: number | null = null;
    let bestDarkenRatio = 0;
    for (let l = origL; l >= 0; l--) {
      const rgb = SessionStore.hslToRgb(h, s, l);
      const { minRatio } = evalContrastAgainstAll(rgb);
      if (minRatio >= targetRatio) {
        bestDarkenL = l;
        bestDarkenRatio = minRatio;
        break; // Maior L que atinge targetRatio (menor alteração visual)
      }
    }

    // 2. Busca por Clareamento (aumentar Lightness mantendo Tom/Saturação)
    let bestLightenL: number | null = null;
    let bestLightenRatio = 0;
    for (let l = origL; l <= 100; l++) {
      const rgb = SessionStore.hslToRgb(h, s, l);
      const { minRatio } = evalContrastAgainstAll(rgb);
      if (minRatio >= targetRatio) {
        bestLightenL = l;
        bestLightenRatio = minRatio;
        break; // Menor L que atinge targetRatio (menor alteração visual)
      }
    }

    let chosenRgb: [number, number, number] | null = null;
    if (avgBgLum >= 0.179) {
      // Fundo predominantemente claro: prioriza escurecer
      if (bestDarkenL !== null) {
        chosenRgb = SessionStore.hslToRgb(h, s, bestDarkenL);
      } else if (bestLightenL !== null) {
        chosenRgb = SessionStore.hslToRgb(h, s, bestLightenL);
      }
    } else {
      // Fundo predominantemente escuro: prioriza clarear
      if (bestLightenL !== null) {
        chosenRgb = SessionStore.hslToRgb(h, s, bestLightenL);
      } else if (bestDarkenL !== null) {
        chosenRgb = SessionStore.hslToRgb(h, s, bestDarkenL);
      }
    }

    // Se mantendo a saturação ainda não alcança (ex: amarelo muito vivo ou fundo misto), desatura para preto ou branco
    if (!chosenRgb) {
      const blackEval = evalContrastAgainstAll([0, 0, 0]);
      const whiteEval = evalContrastAgainstAll([255, 255, 255]);
      chosenRgb = blackEval.minRatio >= whiteEval.minRatio ? [0, 0, 0] : [255, 255, 255];
    }

    const finalEval = evalContrastAgainstAll(chosenRgb);
    const autoFixHex = SessionStore.rgbToHex(chosenRgb[0], chosenRgb[1], chosenRgb[2]);

    return {
      autoFixHex,
      targetRatio,
      achievedRatio: finalEval.minRatio,
      worstBackgroundHex: finalEval.worstHex,
    };
  }

  public static rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
          break;
        case gn:
          h = ((bn - rn) / d + 2) * 60;
          break;
        case bn:
          h = ((rn - gn) / d + 4) * 60;
          break;
      }
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  public static hslToRgb(h: number, s: number, l: number): [number, number, number] {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = Math.max(0, Math.min(100, s)) / 100;
    const ln = Math.max(0, Math.min(100, l)) / 100;

    if (sn === 0) {
      const val = Math.round(ln * 255);
      return [val, val, val];
    }

    const hue2rgb = (p: number, q: number, t: number) => {
      let tc = t;
      if (tc < 0) tc += 1;
      if (tc > 1) tc -= 1;
      if (tc < 1 / 6) return p + (q - p) * 6 * tc;
      if (tc < 1 / 2) return q;
      if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
      return p;
    };

    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const r = Math.round(hue2rgb(p, q, hn + 1 / 3) * 255);
    const g = Math.round(hue2rgb(p, q, hn) * 255);
    const b = Math.round(hue2rgb(p, q, hn - 1 / 3) * 255);

    return [r, g, b];
  }

  private static resolveEffectiveBackgroundRgb(el: HTMLElement): [number, number, number] {
    let curr: HTMLElement | null = el;
    while (curr) {
      const bg = window.getComputedStyle(curr).backgroundColor;
      const parsed = SessionStore.parseCssColorToRgb(bg, true);
      if (parsed) return parsed;
      curr = curr.parentElement;
    }
    return [255, 255, 255];
  }

  public static parseCssColorToRgb(
    cssColor: string | null | undefined,
    ignoreTransparent = false
  ): [number, number, number] | null {
    return parseCssColorToRgb(cssColor, ignoreTransparent);
  }

  /**
   * Cor CSS com alfa (`[r, g, b, a]`): rgb/hsl/hex/nomes e oklab/oklch/lab/lch/color()/color-mix().
   */
  public static parseCssColorToRgba(
    cssColor: string | null | undefined
  ): [number, number, number, number] | null {
    return parseCssColorToRgba(cssColor);
  }

  public static rgbToHex(r: number, g: number, b: number): string {
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  private static relativeLuminance(r: number, g: number, b: number): number {
    const [rs, gs, bs] = [r, g, b].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  }

  /**
   * Exporta o payload completo da sessão para enviar via `POST /apply` ao servidor do Ajeito.
   */
  public buildPayload(): AjeitoPayload {
    const activeModifications = Array.from(this.records.values()).filter((rec) =>
      SessionStore.hasModifications(rec)
    );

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
      modifications: activeModifications.map((rec) => SessionStore.slimRecordForPayload(rec)),
    };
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
