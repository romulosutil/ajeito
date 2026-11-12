/**
 * Ajeito — Session Store (Estado Before/After, TargetScope, DesignFidelity, WCAG 2.1 e Undo)
 * Guarda todas as mutações feitas pelo usuário na sessão atual, calcula o contraste WCAG
 * em tempo real e constrói o `AjeitoPayload` pronto para enviar ao Claude Code.
 */

import type {
  AccessibilityContrastCheck,
  AjeitoPayload,
  CanvasActionType,
  DesignFidelityMode,
  ElementModificationRecord,
  InteractiveStateTarget,
  ListContextInfo,
  ListScopeMode,
  TargetScopeMode,
} from '../types/schema';
import {
  buildDeterministicSelector,
  detectComponentBehaviors,
  extractComponentStack,
} from './fiber-inspector';
import { SelectionEngine } from './selection-engine';

interface UndoEntry {
  element: HTMLElement;
  type: 'style' | 'text' | 'reorder';
  cssProperty?: string;
  previousInlineValue?: string;
  previousText?: string;
  parent?: HTMLElement;
  previousSibling?: Node | null;
}

export class SessionStore {
  private sessionId: string;
  private records = new Map<HTMLElement, ElementModificationRecord>();
  private undoStack: UndoEntry[] = [];
  private designFidelity: DesignFidelityMode = 'snap-to-system';
  private userNotes = '';
  private changeListeners = new Set<() => void>();
  private counter = 0;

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
    this.emitChange();
  }

  public getUserNotes(): string {
    return this.userNotes;
  }

  public setUserNotes(notes: string): void {
    this.userNotes = notes;
  }

  public getModificationCount(): number {
    return this.records.size;
  }

  public getRecordForElement(el: HTMLElement): ElementModificationRecord | undefined {
    return this.records.get(el);
  }

  /**
   * Cria ou recupera o registro de modificação para um elemento DOM.
   */
  public ensureRecord(el: HTMLElement, listContextOverride?: ListContextInfo | null): ElementModificationRecord {
    let existing = this.records.get(el);
    if (existing) return existing;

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
      },
    };

    this.records.set(el, record);
    return record;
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

    // Propriedades registradas em qualquer nível da cascata
    const propsToApply = new Set<string>();
    if (record.cascadeDiffs) {
      for (const st of ['default', 'hover', 'focus', 'active', 'open'] as InteractiveStateTarget[]) {
        const branch = record.cascadeDiffs[st];
        if (branch) {
          for (const k of Object.keys(branch)) {
            propsToApply.add(k);
          }
        }
      }
    }

    // 1. Aplica o nível base (default)
    for (const prop of propsToApply) {
      const baseDiff = record.cascadeDiffs?.default?.[prop];
      if (baseDiff) {
        (el.style as any)[prop] = baseDiff.after;
      } else {
        (el.style as any)[prop] = '';
      }
    }

    // 2. Se o estado selecionado for uma pseudo-classe (hover, focus, active, open), aplica seus overrides subordinados
    if (target !== 'default' && record.cascadeDiffs?.[target]) {
      for (const [prop, diff] of Object.entries(record.cascadeDiffs[target])) {
        (el.style as any)[prop] = diff.after;
      }
    }

    // 3. Sincroniza a folha de estilo de simulação dinâmica para preservar :hover e :focus reais
    this.syncDynamicPreviewStylesheet(el, record);
  }

  private syncDynamicPreviewStylesheet(el: HTMLElement, record: ElementModificationRecord): void {
    if (typeof document === 'undefined') return;
    let sheet = document.getElementById('ajeito-preview-sheet') as HTMLStyleElement | null;
    if (!sheet) {
      sheet = document.createElement('style');
      sheet.id = 'ajeito-preview-sheet';
      document.head?.appendChild(sheet);
    }

    const id = el.getAttribute ? el.getAttribute('data-ajeito-id') || record.id : record.id;
    const cssRules: string[] = [];

    if (record.cascadeDiffs?.hover && Object.keys(record.cascadeDiffs.hover).length > 0) {
      const hoverProps = Object.entries(record.cascadeDiffs.hover)
        .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
        .join(' ');
      cssRules.push(`[data-ajeito-id="${id}"]:hover { ${hoverProps} }`);
    }

    if (record.cascadeDiffs?.focus && Object.keys(record.cascadeDiffs.focus).length > 0) {
      const focusProps = Object.entries(record.cascadeDiffs.focus)
        .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
        .join(' ');
      cssRules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusProps} }`);
    }

    if (record.cascadeDiffs?.active && Object.keys(record.cascadeDiffs.active).length > 0) {
      const activeProps = Object.entries(record.cascadeDiffs.active)
        .map(([p, d]) => `${p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${d.after} !important;`)
        .join(' ');
      cssRules.push(`[data-ajeito-id="${id}"]:active { ${activeProps} }`);
    }

    (this as any)._previewCssMap = (this as any)._previewCssMap || new Map<string, string>();
    (this as any)._previewCssMap.set(id, cssRules.join('\n'));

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

    this.applyStatePreview(el, record.behaviorContext.activeStateTarget);
    this.emitChange();
  }

  /**
   * Obtém o estilo efetivo considerando a cascata CSS (Base -> Estado Ativo)
   * e indica se o valor exibido é herdado da base ou sobrescrito no estado.
   */
  public getEffectiveStyle(
    el: HTMLElement,
    cssProperty: string,
    target?: InteractiveStateTarget
  ): { value: string; isInherited: boolean; tailwindIntent?: string } {
    const record = this.records.get(el);
    const activeTarget = target || record?.behaviorContext?.activeStateTarget || 'default';

    // 1. Se estiver em estado pseudo-classe e houver override específico para esse estado
    if (activeTarget !== 'default' && record?.cascadeDiffs?.[activeTarget]?.[cssProperty]) {
      const diff = record.cascadeDiffs[activeTarget][cssProperty];
      return { value: diff.after, isInherited: false, tailwindIntent: diff.tailwindIntent };
    }

    // 2. Herança da Base (default)
    if (record?.cascadeDiffs?.default?.[cssProperty]) {
      const diff = record.cascadeDiffs.default[cssProperty];
      return {
        value: diff.after,
        isInherited: activeTarget !== 'default',
        tailwindIntent: diff.tailwindIntent,
      };
    }

    // 3. Fallback do ComputedStyle original do navegador
    const computed = window.getComputedStyle(el);
    const val = (computed as any)[cssProperty] || (el.style as any)[cssProperty] || '';
    return {
      value: val,
      isInherited: activeTarget !== 'default',
    };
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
   * Infere a classe utilitária do Tailwind para valores de espaçamento, borda e cores,
   * aplicando o modificador do estado alvo quando aplicável (ex: hover:bg-slate-800).
   */
  public static inferTailwindIntent(
    cssProperty: string,
    value: string,
    stateTarget: InteractiveStateTarget = 'default'
  ): string | undefined {
    let baseIntent: string | undefined;

    const numMatch = value.trim().match(/^(\d+(?:\.\d+)?)px$/);
    if (numMatch) {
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
        width: 'w',
        height: 'h',
      };

      if (cssProperty === 'borderRadius') {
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
    }

    if (!baseIntent) return undefined;

    // Aplica o modificador correspondente ao estado alvo ativo
    if (stateTarget === 'hover') return `hover:${baseIntent}`;
    if (stateTarget === 'focus') return `focus:${baseIntent}`;
    if (stateTarget === 'active') return `active:${baseIntent}`;
    if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;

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
      stateTarget?: InteractiveStateTarget;
    } = {}
  ): void {
    const computedBefore = window.getComputedStyle(el).getPropertyValue(
      cssProperty.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
    );
    const previousInline = (el.style as any)[cssProperty] || '';

    const record = this.ensureRecord(el);
    const existingDiff = record.styleDiff[cssProperty];
    const originalBefore = existingDiff ? existingDiff.before : computedBefore || previousInline;

    const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';

    record.cascadeDiffs = record.cascadeDiffs || {};
    record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

    const isExact =
      options.exactValueRequested ??
      (this.designFidelity === 'exact-pixel' || SessionStore.isNonGridPixelValue(newValue));

    const twIntent =
      options.tailwindIntent || SessionStore.inferTailwindIntent(cssProperty, newValue, stateTarget);

    const diffEntry: StyleValueDiff = {
      before: originalBefore,
      after: newValue,
      tailwindIntent: twIntent,
      exactValueRequested: isExact,
      stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
      inheritedFromBase: false,
    };

    // Salva no ramo correspondente da cascata CSS
    record.cascadeDiffs[stateTarget]![cssProperty] = diffEntry;

    // Preserva compatibilidade e acessibilidade direta em styleDiff
    if (stateTarget === 'default') {
      record.styleDiff[cssProperty] = diffEntry;
    } else {
      record.styleDiff[`${stateTarget}:${cssProperty}`] = diffEntry;
      if (!record.styleDiff[cssProperty]) {
        record.styleDiff[cssProperty] = diffEntry;
      }
    }

    // Se o elemento for display: inline e estiver recebendo padding/margin/width/height,
    // converte para inline-block para que a edição manual tenha impacto visual real imediato
    if (
      ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height'].includes(cssProperty) &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function'
    ) {
      try {
        const compDisplay = window.getComputedStyle(el).display;
        if (compDisplay === 'inline') {
          (el.style as any).display = 'inline-block';
        }
      } catch {}
    }

    // Se estiver definindo borderWidth > 0, garante borderStyle: solid caso não haja
    if (cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
      if (!record.cascadeDiffs[stateTarget]?.borderStyle && !(el.style as any).borderStyle) {
        (el.style as any).borderStyle = 'solid';
      }
    }

    // Aplica o preview no DOM de acordo com o estado ativo
    this.applyStatePreview(el, record.behaviorContext.activeStateTarget);

    this.addActionFlag(record, options.actionType || 'style-changed');

    // Se mudou largura ou altura, sincroniza também em geometryDiff
    if (cssProperty === 'width' || cssProperty === 'height') {
      record.geometryDiff = record.geometryDiff || {};
      if (cssProperty === 'width') {
        const parentW = el.parentElement?.getBoundingClientRect().width || 0;
        const elW = el.getBoundingClientRect().width;
        record.geometryDiff.width = {
          before: originalBefore,
          after: newValue,
          matchesParentWidth: parentW > 0 && Math.abs(parentW - elW) <= 4,
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        };
      } else {
        record.geometryDiff.height = {
          before: originalBefore,
          after: newValue,
          exactValueRequested: isExact,
          tailwindIntent: twIntent,
        };
      }
      this.addActionFlag(record, 'resized');
    }

    // Sempre recalcula o contraste WCAG para manter o badge de acessibilidade atualizado
    record.accessibilityCheck = SessionStore.computeElementContrast(el);

    this.undoStack.push({
      element: el,
      type: 'style',
      cssProperty,
      previousInlineValue: previousInline,
    });

    this.emitChange();
  }

  /**
   * Registra edição de texto inline (`dblclick`).
   */
  public recordTextChange(el: HTMLElement, originalText: string, newText: string): void {
    if (originalText === newText) return;
    const record = this.ensureRecord(el);
    record.textDiff = {
      changed: true,
      original: record.textDiff ? record.textDiff.original : originalText,
      current: newText,
    };
    // Quando o usuário edita o texto de um card em lista, o padrão natural é apenas aquele card
    if (record.listContext.isLikelyListItem) {
      record.listContext.listScope = 'single-item';
    }
    this.addActionFlag(record, 'text-edited');

    this.undoStack.push({
      element: el,
      type: 'text',
      previousText: originalText,
    });

    this.emitChange();
  }

  /**
   * Registra deslocamento visual (Nudge por arraste com Alt ou setas do teclado)
   * gerando sugestão semântica de margem no Tailwind.
   */
  public recordNudgeOffset(
    el: HTMLElement,
    deltaX: number,
    deltaY: number,
    exactValueRequested: boolean
  ): void {
    const record = this.ensureRecord(el);
    record.geometryDiff = record.geometryDiff || {};
    const toTw = (prefix: string, px: number) => {
      if (px === 0) return '';
      const unit = px / 4;
      return Number.isInteger(unit) && unit > 0 ? `${prefix}-${unit}` : `${prefix}-[${px}px]`;
    };
    const suggested = [toTw('mt', Math.round(deltaY)), toTw('ml', Math.round(deltaX))]
      .filter(Boolean)
      .join(' ');

    record.geometryDiff.nudgeOffset = {
      deltaX: Math.round(deltaX),
      deltaY: Math.round(deltaY),
      suggestedCss: suggested || 'mt-0',
      exactValueRequested,
    };
    this.addActionFlag(record, 'drag-nudged');
    this.emitChange();
  }

  /**
   * Reordena fisicamente o elemento no DOM dentro do container pai e grava `layoutAction`
   * para o Agente reordenar o JSX ou o array correspondente.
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

    if (newIndex > previousIndex) {
      parent.insertBefore(el, targetSibling.nextSibling);
    } else {
      parent.insertBefore(el, targetSibling);
    }

    const record = this.ensureRecord(el);
    record.layoutAction = {
      type: 'reorder-in-parent',
      previousIndex,
      newIndex,
      parentSelector: buildDeterministicSelector(parent),
    };
    this.addActionFlag(record, 'reordered');

    this.undoStack.push({
      element: el,
      type: 'reorder',
      parent,
      previousSibling,
    });

    this.emitChange();
  }

  /**
   * Desfaz a última alteração realizada na sessão (`Ctrl+Z`).
   */
  public undoLastAction(): HTMLElement | null {
    const last = this.undoStack.pop();
    if (!last) return null;

    if (last.type === 'style' && last.cssProperty) {
      (last.element.style as any)[last.cssProperty] = last.previousInlineValue || '';
      const rec = this.records.get(last.element);
      if (rec) {
        delete rec.styleDiff[last.cssProperty];
        rec.accessibilityCheck = SessionStore.computeElementContrast(last.element);
      }
    } else if (last.type === 'text' && typeof last.previousText === 'string') {
      last.element.textContent = last.previousText;
      const rec = this.records.get(last.element);
      if (rec) {
        delete rec.textDiff;
      }
    } else if (last.type === 'reorder' && last.parent) {
      last.parent.insertBefore(last.element, last.previousSibling || null);
    }

    this.emitChange();
    return last.element;
  }

  /**
   * Calcula a taxa de contraste WCAG 2.1 entre a cor do texto (`color`)
   * e a cor de fundo efetiva (`backgroundColor`) do elemento ou de seus ancestrais.
   */
  public static computeElementContrast(
    el: HTMLElement,
    customFgHex?: string,
    customBgHex?: string
  ): AccessibilityContrastCheck {
    const computed = window.getComputedStyle(el);
    const fgRgb =
      (customFgHex ? SessionStore.parseCssColorToRgb(customFgHex) : null) ||
      SessionStore.parseCssColorToRgb(computed.color) || [15, 23, 42];
    const bgRgb =
      (customBgHex ? SessionStore.parseCssColorToRgb(customBgHex) : null) ||
      SessionStore.resolveEffectiveBackgroundRgb(el);

    const fgHex = SessionStore.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);
    const bgHex = SessionStore.rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);

    const lum1 = SessionStore.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
    const lum2 = SessionStore.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;

    const fontSizePx = parseFloat(computed.fontSize || '16');
    const fontWeight = parseInt(computed.fontWeight || '400', 10);
    const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);

    let wcagLevel: AccessibilityContrastCheck['wcagLevel'] = 'FAIL';
    if (ratio >= 7.0) {
      wcagLevel = 'AAA';
    } else if (ratio >= 4.5) {
      wcagLevel = 'AA';
    } else if (ratio >= 3.0 && isLargeText) {
      wcagLevel = 'AA-Large';
    }

    return {
      foregroundHex: fgHex,
      backgroundHex: bgHex,
      contrastRatio: ratio,
      wcagLevel,
      isLargeText,
    };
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
    if (!cssColor) return null;
    const trimmed = cssColor.trim().toLowerCase();
    if (trimmed === 'transparent') return ignoreTransparent ? null : [255, 255, 255];

    const rgbaMatch = trimmed.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+))?\s*\)/);
    if (rgbaMatch) {
      const alpha = rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1;
      if (ignoreTransparent && alpha < 0.1) return null;
      return [parseInt(rgbaMatch[1], 10), parseInt(rgbaMatch[2], 10), parseInt(rgbaMatch[3], 10)];
    }

    const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
      const hex = hexMatch[1];
      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16),
        ];
      }
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }

    return null;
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
    const activeModifications = Array.from(this.records.values()).filter(
      (rec) =>
        Object.keys(rec.styleDiff).length > 0 ||
        Boolean(rec.textDiff?.changed) ||
        Boolean(rec.geometryDiff) ||
        Boolean(rec.layoutAction)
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
      modifications: activeModifications,
    };
  }
}