/**
 * Ajeito — Session Store (edição de estilo): `recordStyleChange` (diff Tailwind, cascata, geometria,
 * efeitos automáticos, contraste, undo) e registros de âncora, grid-span e trava de proporção.
 */

import type { CanvasActionType, CssPropertyBag, InteractiveStateTarget, ResponsiveGuardInfo, StyleValueDiff } from '../../types/schema';
import {
  buildDeterministicSelector,
} from '../fiber-inspector';
import { SessionStoreTailwind } from './tailwind-statics';
import { SessionStoreStatePreview, normalizeFlexAlignmentValue } from './state-preview';
import { SessionStoreRecords } from './records';
import { detectColorScheme, isColorProperty, resolveSchemeForEdit } from './color-scheme';
import type { ColorSchemeDetection } from './color-scheme';

const CONTRAST_AFFECTING_PROPERTIES = new Set([
  'color',
  'backgroundColor',
  'backgroundImage',
  'opacity',
  'fontSize',
  'fontWeight',
]);

export class SessionStoreStyleRecords extends SessionStoreStatePreview {
  /** Tema ativo da página (document/window reais); fora do navegador, claro. */
  public static detectPageColorScheme(): ColorSchemeDetection {
    try {
      if (typeof document === 'undefined') return { scheme: 'light', source: 'default', usesDarkVariant: false };
      return detectColorScheme(document, typeof window !== 'undefined' ? window : undefined);
    } catch {
      return { scheme: 'light', source: 'default', usesDarkVariant: false };
    }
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
    } = {},
    replayedBreakpointWidth?: number,
  ): void {
    // Alvo ausente ou removido do DOM (evento tardio de um controle cujo elemento já saiu da tela):
    // não há o que pintar, e gravar criaria um record fantasma (e undo) para um nó morto.
    if (!el || !el.style || el.isConnected === false) return;

    const previousInline = (el.style as unknown as CssPropertyBag)[cssProperty] || '';

    const record = this.ensureRecord(el);
    // Snapshots para o undo reverter TUDO que esta mutação causa (flags, geometria, efeitos auto).
    const flagsBefore = [...record.canvasActions];
    const stateTarget = options.stateTarget || record.behaviorContext?.activeStateTarget || 'default';
    const explicitFixedSize = options.responsiveGuard?.guardType === 'none';
    const isGeometryEdit = stateTarget === 'default' && options.actionType !== 'style-changed';
    const geometryKey: 'width' | 'height' | undefined =
      !isGeometryEdit ? undefined
        : cssProperty === 'width' ? 'width'
          : cssProperty === 'height' || cssProperty === 'minHeight' ? 'height' : undefined;
    const previousGeometryEntry = geometryKey ? record.geometryDiff?.[geometryKey] : undefined;
    const autoInline: Record<string, string> = {};
    const autoStyleDiffKeys: string[] = [];
    // Valor do base SEM estado (clone limpo): o computed real refletiria :hover/:focus sob o cursor
    const specifiedSize = explicitFixedSize && geometryKey && el.computedStyleMap?.().get(cssProperty)?.toString();
    const computedBefore = specifiedSize || normalizeFlexAlignmentValue(cssProperty, this.readBaseComputed(el, cssProperty));
    // No estado base o diff pode ser o PRÉ-CARREGADO das classes (só em cascadeDiffs.default)
    const existingDiff =
      stateTarget === 'default'
        ? record.styleDiff[cssProperty] || record.cascadeDiffs?.default?.[cssProperty]
        : record.cascadeDiffs?.[stateTarget]?.[cssProperty];
    // Tema escuro ativo + propriedade de cor: a intenção vira `dark:` (se o projeto usa a variante) e o
    // diff ganha `colorScheme: 'dark'`. No tema claro (ou fora de cor) nada muda.
    const projectVariable = options.tokenName?.startsWith('--') && newValue === `var(${options.tokenName})`;
    const schemeDetection = !projectVariable && isColorProperty(cssProperty) ? SessionStoreStyleRecords.detectPageColorScheme() : null;
    const isDarkEdit = schemeDetection?.scheme === 'dark';
    const callerIntent =
      options.tailwindIntent && schemeDetection
        ? resolveSchemeForEdit(cssProperty, options.tailwindIntent, schemeDetection).tailwindIntent
        : options.tailwindIntent;

    // Mesma guarda de no-op abaixo, para a edição no escuro: compara com a intenção já com `dark:`.
    if (
      isDarkEdit &&
      !this.isPerformingRedo &&
      existingDiff &&
      !existingDiff.isPreloaded &&
      existingDiff.colorScheme === 'dark' &&
      existingDiff.after === newValue &&
      (!callerIntent || callerIntent === existingDiff.tailwindIntent)
    ) {
      return;
    }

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
    // No tema escuro não vale: o pré-carregado é a classe BASE (clara); `dark:` são ignoradas no preload.
    if (
      !this.isPerformingRedo &&
      !isDarkEdit &&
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
        ? SessionStoreTailwind.findTailwindToken(newValue, cssProperty)?.token
        : undefined);

    const isExact =
      options.exactValueRequested ??
      (this.designFidelity === 'exact-pixel' || (detectedToken ? false : SessionStoreTailwind.isNonGridPixelValue(newValue)));

    const primaryRole = record.componentStack[0]?.atomicRole || 'atom';
    // Cor que corresponde a um token oficial da paleta: a intenção é a classe do token
    // (ex.: bg-violet-950), não o valor arbitrário bg-[#2e1065].
    const TOKEN_PREFIX: Record<string, string> = { backgroundColor: 'bg', color: 'text', borderColor: 'border' };
    const tokenIntent = projectVariable
      ? `[${cssProperty.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${newValue}]`
      : detectedToken && TOKEN_PREFIX[cssProperty] ? `${TOKEN_PREFIX[cssProperty]}-${detectedToken}` : undefined;
    let twIntent =
      options.tailwindIntent ||
      tokenIntent ||
      SessionStoreTailwind.inferTailwindIntent(cssProperty, newValue, stateTarget, {
        atomicRole: primaryRole,
        preserveFixedSize: explicitFixedSize,
      });

    // `inferTailwindIntent` já devolve a variante do estado (`open` => `data-[state=open]:`); só prefixa o
    // que ainda não carrega a variante (intenções do chamador), senão saía `open:data-[state=open]:...`.
    const stateVariantPrefixes = stateTarget === 'open' ? ['open:', 'data-[state=open]:'] : [`${stateTarget}:`];
    if (twIntent && stateTarget !== 'default' && !stateVariantPrefixes.some((pre) => twIntent!.startsWith(pre))) {
      twIntent = `${stateTarget}:${twIntent}`;
    }

    // A classe que o usuário está substituindo era importante (`!bg-red-500`, `hover:p-4!`), ou o
    // estado edita uma propriedade cujo base é importante (que venceria o estado): a nova intenção
    // gerada herda o `!`, senão a mudança não teria efeito no código. Intenção dada pelo chamador
    // (options.tailwindIntent) nunca é alterada.
    if (twIntent && !options.tailwindIntent) {
      const baseIntent = stateTarget !== 'default' ? record.cascadeDiffs?.default?.[cssProperty]?.tailwindIntent : undefined;
      if (
        SessionStoreTailwind.isImportantTailwindIntent(existingDiff?.tailwindIntent) ||
        SessionStoreTailwind.isImportantTailwindIntent(baseIntent)
      ) {
        twIntent = SessionStoreTailwind.markTailwindImportant(twIntent);
      }
    }

    // Variante `dark:` por último (fica à frente das variantes de estado: `dark:hover:bg-x`).
    if (schemeDetection && isDarkEdit) {
      twIntent = resolveSchemeForEdit(cssProperty, twIntent, schemeDetection).tailwindIntent;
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
      ...(isDarkEdit ? { colorScheme: 'dark' as const } : {}),
    };

    // Voltou manualmente ao valor ORIGINAL (16px→20px→16px): não há mudança a reportar. A entrada
    // before===after ia ao payload; remove o diff (o undo continua podendo restaurar o anterior).
    const isRevert =
      Boolean(existingDiff) &&
      !existingDiff!.isPreloaded &&
      normalizeFlexAlignmentValue(cssProperty, String(newValue ?? '').trim()) ===
        normalizeFlexAlignmentValue(cssProperty, String(existingDiff!.before ?? '').trim());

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
        const prop = propDiff ? SessionStoreStatePreview.toInlinePreviewValue('transitionProperty', propDiff) : 'all';
        const dur = record.cascadeDiffs?.[stateTarget]?.transitionDuration?.after || record.cascadeDiffs?.default?.transitionDuration?.after || '200ms';
        const ease = record.cascadeDiffs?.[stateTarget]?.transitionTimingFunction?.after || record.cascadeDiffs?.default?.transitionTimingFunction?.after || 'ease-in-out';
        el.style.transition = SessionStoreStatePreview.buildTransitionShorthand(prop, dur, ease);
      } catch {}
    }

    // Se o elemento for display: inline e estiver recebendo padding/margin/width/height/minHeight,
    // converte para inline-block para que a edição manual tenha impacto visual real imediato
    if (
      !isRevert &&
      ['padding', 'paddingTop', 'paddingBottom', 'margin', 'marginTop', 'marginBottom', 'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight'].includes(cssProperty) &&
      typeof window !== 'undefined' &&
      typeof window.getComputedStyle === 'function'
    ) {
      try {
        const compDisplay = window.getComputedStyle(el).display;
        if (compDisplay === 'inline') {
          autoInline.display = el.style.display || '';
          el.style.display = 'inline-block';
        }
      } catch {}
    }

    // Se estiver definindo borderWidth > 0, garante borderStyle: solid caso não haja
    if (!isRevert && cssProperty === 'borderWidth' && newValue !== '0px' && newValue !== '0') {
      if (!record.cascadeDiffs[stateTarget]?.borderStyle && !el.style.borderStyle) {
        autoInline.borderStyle = '';
        el.style.borderStyle = 'solid';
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
        if (comp.overflow === 'visible' && !el.style.overflow) {
          autoInline.overflow = '';
          el.style.overflow = 'hidden';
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
        delete record.geometryDiff[geometryKey];
        if (Object.keys(record.geometryDiff).length === 0) delete record.geometryDiff;
      }
      if (Object.keys(record.styleDiff).length === 0) {
        record.canvasActions = record.canvasActions.filter((a) => a !== 'style-changed');
      }
      const g = record.geometryDiff;
      if (
        geometryKey &&
        (!g || (!g.width && !g.height && !g.anchorCompensation)) &&
        !record.styleDiff.gridColumn &&
        !record.styleDiff.gridRow
      ) {
        record.canvasActions = record.canvasActions.filter((a) => a !== 'resized');
      }
    } else if (geometryKey) {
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
        const isMinHeightGuard = cssProperty === 'minHeight' || Boolean(numMatch && primaryRole !== 'atom');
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

    // Recalcula contraste WCAG apenas quando relevante (ou na primeira edição do elemento);
    // durante transações de arraste, propriedades de cor/tipografia ficam marcadas para o commit.
    const affectsContrast = CONTRAST_AFFECTING_PROPERTIES.has(cssProperty);
    if (this.styleTransactionDepth > 0) {
      if (affectsContrast) {
        this.styleTransactionContrastElements.add(el);
      } else if (!record.accessibilityCheck && !this.styleTransactionContrastElements.has(el)) {
        record.accessibilityCheck = this.computeContrast(el);
      }
    } else if (!record.accessibilityCheck || affectsContrast) {
      record.accessibilityCheck = this.computeContrast(el);
    }

    const previousBreakpointWidth = record.computedContext?.activeBreakpointWidth;
    const breakpointWidth = replayedBreakpointWidth ?? window.innerWidth;
    if (record.computedContext) record.computedContext.activeBreakpointWidth = breakpointWidth;

    const styleOptions = { ...options, stateTarget };
    if (this.styleTransactionDepth > 0) {
      const txKey = `${stateTarget}:${cssProperty}`;
      let elementEntries = this.styleTransactionEntries.get(el);
      if (!elementEntries) {
        elementEntries = new Map();
        this.styleTransactionEntries.set(el, elementEntries);
      }
      const coalesced = elementEntries.get(txKey);
      if (coalesced) {
        coalesced.newValue = newValue;
        coalesced.styleOptions = styleOptions;
        coalesced.breakpointWidth = breakpointWidth;
      } else {
        const entry = {
          element: el,
          selectorPath: buildDeterministicSelector(el),
          type: 'style' as const,
          cssProperty,
          previousInlineValue: previousInline,
          newValue,
          previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
          breakpointWidth,
          previousBreakpointWidth,
          styleOptions,
          ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
          geometryKey,
          previousGeometryEntry,
          autoInline: Object.keys(autoInline).length > 0 ? autoInline : undefined,
          autoStyleDiffKeys: autoStyleDiffKeys.length > 0 ? autoStyleDiffKeys : undefined,
        };
        this.undoStack.push(entry);
        elementEntries.set(txKey, entry);
      }
      this.styleTransactionDirty = true;
      return;
    }

    this.undoStack.push({
      element: el,
      selectorPath: buildDeterministicSelector(el),
      type: 'style',
      cssProperty,
      previousInlineValue: previousInline,
      newValue,
      previousDiffEntry: existingDiff ? { ...existingDiff } : undefined,
      breakpointWidth,
      previousBreakpointWidth,
      styleOptions,
      ...SessionStoreRecords.flagDelta(flagsBefore, record.canvasActions),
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
        typeof window !== 'undefined' ? String((window.getComputedStyle(el) as unknown as CssPropertyBag)[cssPropName] || '') : '';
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
}
