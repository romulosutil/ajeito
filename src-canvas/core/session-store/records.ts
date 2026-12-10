/**
 * Ajeito — Session Store (registros): criação/consulta de `ElementModificationRecord`, contagem de
 * modificações reais, flags de ação, escopo (instance/component/list) e limpeza de registros vazios.
 */

import type { CanvasActionType, CssPropertyBag, ElementModificationRecord, ListContextInfo, ListScopeMode, SelectionBoundaryContext, TargetScopeMode } from '../../types/schema';
import {
  detectComponentBehaviors,
  extractComponentStack,
} from '../fiber-inspector';
import { SelectionEngine } from '../selection-engine';
import { getTailwindCustomVersion } from '../tailwind-colors';
import { SessionStoreTailwind } from './tailwind-statics';
import { SessionStoreBase } from './base';

export class SessionStoreRecords extends SessionStoreBase {
  /**
   * Quantos elementos têm modificação REAL. Registros vazios (ensureRecord de seleção, aba de
   * estado, valor no-op) continuam existindo para o HUD, mas não contam: o payload já os filtra,
   * e o contador habilita o botão "Ajeitar".
   */
  public getModificationCount(): number {
    let n = 0;
    const anchors = new Set(this.structureDraft?.active.map((entry) => entry.anchor));
    for (const [el, rec] of this.records.entries()) {
      // Elemento que saiu do DOM (HMR/remount) não vai no payload: também não conta no botão.
      if (anchors.has(el)) { n++; continue; }
      if (el.isConnected === false) continue;
      if (SessionStoreRecords.hasModifications(rec)) n++;
    }
    return n;
  }

  /**
   * O elemento tem um nó de texto DIRETO não-vazio (não conta texto só dos descendentes)?
   * Container que só embrulha outros elementos (ex.: div com padding editado) responde false.
   */
  public static hasDirectTextNode(el: HTMLElement | null | undefined): boolean {
    const nodes = el?.childNodes;
    if (!nodes) return false;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node && node.nodeType === 3 && String(node.textContent || '').trim() !== '') return true;
    }
    return false;
  }

  /**
   * O diff do registro toca alguma propriedade que muda o contraste do elemento ou do texto dentro
   * dele (cor, fundo, gradiente, opacidade), em qualquer estado (`hover:color` conta)?
   */
  public static touchesContrastProps(rec: Pick<ElementModificationRecord, 'styleDiff'>): boolean {
    const contrastProps = ['color', 'backgroundColor', 'backgroundImage', 'opacity'];
    for (const key of Object.keys(rec.styleDiff || {})) {
      const prop = key.includes(':') ? key.split(':').pop()! : key;
      if (contrastProps.includes(prop)) return true;
    }
    return false;
  }

  /**
   * Função pura do alerta de contraste: a modificação só conta no toast/alerta quando o FAIL é
   * relevante, isto é, o elemento tem texto direto OU o diff mexe em cor/fundo/opacidade.
   * Um container sem texto e com só espaçamento editado tem "contraste" sem sentido (lê a cor
   * herdada sobre um fundo qualquer) e gerava falso alarme.
   */
  public static isContrastAlertRelevant(
    rec: Pick<ElementModificationRecord, 'styleDiff' | 'accessibilityCheck'>,
    hasDirectText: boolean
  ): boolean {
    if (!rec.accessibilityCheck || rec.accessibilityCheck.wcagLevel !== 'FAIL') return false;
    return hasDirectText || SessionStoreRecords.touchesContrastProps(rec);
  }

  protected static hasModifications(rec: ElementModificationRecord): boolean {
    return (
      Object.keys(rec.styleDiff).length > 0 ||
      Boolean(rec.textDiff?.changed) ||
      Boolean(rec.componentPropsDiff?.length) ||
      Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0) ||
      Boolean(rec.layoutAction)
    );
  }

  public getRecordForElement(el: HTMLElement): ElementModificationRecord | undefined {
    return this.records.get(el);
  }

  protected getDuplicateBaselineStyle(el: HTMLElement): string | undefined {
    const styles = this.records.get(el)?.styleDiff;
    return styles && Object.keys(styles).length ? this.originalStyleAttrs.get(el) : undefined;
  }

  public getRecord(el: HTMLElement): ElementModificationRecord | undefined {
    return this.records.get(el);
  }

  /**
   * Cria ou recupera o registro de modificação para um elemento DOM.
   */
  public ensureRecord(el: HTMLElement, listContextOverride?: ListContextInfo | null): ElementModificationRecord {
    let existing = this.records.get(el);
    if (existing) {
      // HMR pode ter trocado `className`: o pré-carregamento acompanha as classes atuais
      this.syncPreloadedClasses(el, existing);
      return existing;
    }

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
      selectorPath: this.getStorageSelector(el),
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

    SessionStoreTailwind.preloadExistingClasses(el, record);
    this.preloadKeys.set(el, SessionStoreRecords.preloadKeyFor(el));

    this.records.set(el, record);
    return record;
  }

  /**
   * Anota a fronteira do elemento (iframe opaco / Shadow DOM aberto) no registro. `null` remove.
   * Não conta como modificação: só acompanha o registro no payload quando houver edição real.
   */
  public setBoundaryContext(el: HTMLElement, ctx: SelectionBoundaryContext | null): void {
    if (!el) return;
    if (!ctx && !this.records.has(el)) return;
    const record = this.ensureRecord(el);
    if (ctx) record.boundaryContext = ctx;
    else delete record.boundaryContext;
  }

  /** Snapshot das classes do pré-carregamento: `className` atual + versão das cores do tema do projeto. */
  protected static preloadKeyFor(el: HTMLElement): string {
    return `${typeof el.className === 'string' ? el.className : ''}|${getTailwindCustomVersion()}`;
  }

  /**
   * Refaz o pré-carregamento das classes de `el` se elas mudaram desde o snapshot (HMR trocou
   * `className`/`class`, ou as cores do tema chegaram depois). Devolve true se recalculou.
   * Nunca toca em override do usuário: só as entradas `isPreloaded` são descartadas e recalculadas.
   */
  public refreshPreloadedClasses(el: HTMLElement): boolean {
    const record = this.records.get(el);
    return record ? this.syncPreloadedClasses(el, record) : false;
  }

  protected syncPreloadedClasses(el: HTMLElement, record: ElementModificationRecord): boolean {
    const key = SessionStoreRecords.preloadKeyFor(el);
    const previous = this.preloadKeys.get(el);
    if (previous === undefined) {
      this.preloadKeys.set(el, key);
      return false;
    }
    if (previous === key) return false;
    this.preloadKeys.set(el, key);

    // 1. Descarta o que o snapshot antigo pré-carregou (os overrides do usuário não têm isPreloaded)
    const droppedProps = new Set<string>();
    for (const branch of Object.values(record.cascadeDiffs || {})) {
      if (!branch) continue;
      for (const [prop, diff] of Object.entries(branch)) {
        if (diff && diff.isPreloaded) {
          delete branch[prop];
          droppedProps.add(prop);
        }
      }
    }
    // 2. Relê as classes atuais (sem sobrescrever overrides) e atualiza o contexto enviado ao agente
    SessionStoreTailwind.preloadExistingClasses(el, record);
    record.originalClasses = typeof el.className === 'string' ? el.className : '';
    // 3. Propriedades que as classes novas não definem mais voltam ao inline autoral
    for (const prop of droppedProps) this.resetInlineIfUnused(el, record, prop);
    // 4. Se o elemento já estava em preview, reaplica a cascata com o snapshot novo
    if (typeof el.getAttribute === 'function' && el.getAttribute('data-ajeito-id')) {
      this.applyStatePreview(el, record.behaviorContext?.activeStateTarget || 'default');
    }
    return true;
  }

  /** Flags que uma ação adicionou/removeu (para o undo/redo inverter exatamente isso). */
  protected static flagDelta(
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

  protected addActionFlag(record: ElementModificationRecord, action: CanvasActionType): void {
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
    this.persistToLocalStorage();
    this.emitChange();
  }

  /**
   * Atualiza o escopo de lista (`all-items` vs `single-item`).
   */
  public setElementListScope(el: HTMLElement, listScope: ListScopeMode): void {
    const record = this.ensureRecord(el);
    record.listContext.listScope = listScope;
    this.persistToLocalStorage();
    this.emitChange();
  }

  protected cleanupEmptyRecord(el: HTMLElement): void {
    const rec = this.records.get(el);
    if (!rec) return;
    const hasStyles = Object.keys(rec.styleDiff).length > 0;
    const hasText = Boolean(rec.textDiff?.changed);
    const hasGeo = Boolean(rec.geometryDiff && Object.keys(rec.geometryDiff).length > 0);
    const hasLayout = Boolean(rec.layoutAction) || this.structureDraft?.active.some((entry) => entry.anchor === el);
    if (!hasStyles && !hasText && !hasGeo && !hasLayout && !rec.componentPropsDiff?.length) {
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
  protected restoreOriginalInlineStyles(el: HTMLElement, rec: ElementModificationRecord): void {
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
      (el.style as unknown as CssPropertyBag)[prop] = (tmp.style as unknown as CssPropertyBag)[prop] || '';
    }
    if (props.has('backgroundColor')) {
      el.style.backgroundImage = tmp.style.backgroundImage || '';
    }
    if (!originalAttr && el.getAttribute('style') === '') {
      el.removeAttribute('style');
    }

    el.removeAttribute?.('data-ajeito-state-target');
    el.removeAttribute?.('data-ajeito-editing-base');
    const attrId = el.getAttribute?.('data-ajeito-id');
    const id = typeof attrId === 'string' && /^[A-Za-z0-9_-]+$/.test(attrId) ? attrId : rec.id;
    const map: Map<string, string> | undefined = this._previewCssMap;
    if (map?.delete(id)) {
      const sheet = document.getElementById('ajeito-preview-sheet');
      if (sheet) sheet.textContent = Array.from(map.values()).join('\n');
    }
  }
}
