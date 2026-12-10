/**
 * Ajeito — Floating HUD: view-model do render
 * Lê a cascata efetiva e deriva todos os valores que os templates do painel usam (sem escrever HTML).
 */

import { SelectionEngine } from '../../core/selection-engine';
import { SessionStore } from '../../core/session-store';
import { AjeitoIcons } from '../icons';
import { fontFamilyLabel, classifyFontFamily } from './font-family';
import { escapeHtml, ROLE_LABELS, FONT_WEIGHT_LABELS, CURSOR_LABELS, TRANSITION_PROP_LABELS, TRANSITION_EASE_LABELS, normalizeTransitionProp, durationToMs } from './hud-helpers';
import { detectCssModuleClass, resolveCssModuleFileName, generateCssModuleRule, generateJsxDiffSnippet } from './code-generation';
import { registerFieldMenuPresets } from './field-menu-presets';
import { ADVANCED_FLEX_PROPERTIES } from './flex-layout-controls';
import { viewportBreakpoint } from '../screen-preview';
import type { FloatingHUD } from '../floating-hud';

/** Resultado de `buildHudViewModel`: tudo o que os templates do painel precisam. */
export type HudViewModel = ReturnType<typeof buildHudViewModel>;

/**
 * Deriva os valores do render a partir da cascata efetiva do elemento. Efeitos colaterais, na mesma ordem de
 * sempre: `hudEl.dataset.scope`, limpeza de `fieldMenus` e registro dos presets de cada menu.
 */
export function buildHudViewModel(this: FloatingHUD, el: HTMLElement, targets: readonly HTMLElement[]) {
  const record = this.store.ensureRecord(el);
  const primaryFrame = record.componentStack[0] || {
    componentName: `<${record.tagName}>`,
    atomicRole: 'atom',
    fileName: null,
  };
  const activeTarget = record.behaviorContext.activeStateTarget || 'default';

  // Borda temática por escopo no HUD
  this.hudEl.dataset.scope = record.targetScope;

  // Lê estilos efetivos com base na cascata CSS (Base -> Pseudo-classes/Estados)
  const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
  const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
  const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
  const familyStyle = this.store.getEffectiveStyle(el, 'fontFamily', activeTarget);
  const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
  const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
  const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
  const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
  const radiusTLStyle = this.store.getEffectiveStyle(el, 'borderTopLeftRadius', activeTarget);
  const radiusTRStyle = this.store.getEffectiveStyle(el, 'borderTopRightRadius', activeTarget);
  const radiusBRStyle = this.store.getEffectiveStyle(el, 'borderBottomRightRadius', activeTarget);
  const radiusBLStyle = this.store.getEffectiveStyle(el, 'borderBottomLeftRadius', activeTarget);
  const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
  const paddingRightStyle = this.store.getEffectiveStyle(el, 'paddingRight', activeTarget);
  const paddingBottomStyle = this.store.getEffectiveStyle(el, 'paddingBottom', activeTarget);
  const paddingLeftStyle = this.store.getEffectiveStyle(el, 'paddingLeft', activeTarget);
  const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);
  const opacityStyle = this.store.getEffectiveStyle(el, 'opacity', activeTarget);
  const cursorStyle = this.store.getEffectiveStyle(el, 'cursor', activeTarget);
  const transPropStyle = this.store.getEffectiveStyle(el, 'transitionProperty', activeTarget);
  const transDurStyle = this.store.getEffectiveStyle(el, 'transitionDuration', activeTarget);
  const transEaseStyle = this.store.getEffectiveStyle(el, 'transitionTimingFunction', activeTarget);

  // Fundo próprio transparente (ex.: <h2> dentro de card escuro): o contraste e o swatch
  // devem usar o fundo efetivo herdado dos ancestrais, nunca um #FFFFFF fictício.
  const ownBgRgb = SessionStore.parseCssColorToRgb(bgStyle.value, true);
  const bgIsInherited = !ownBgRgb;
  // Fundo próprio translúcido (rgb(r g b / 50%), rgba(), hex8, oklch(... / .5); ex.: bg-slate-700/50).
  const ownBgAlpha = SessionStore.parseCssColorToRgba(bgStyle.value)?.[3] ?? 1;
  const ownBgIsTranslucent = Boolean(ownBgRgb) && ownBgAlpha < 1;
  // O campo Fundo mostra o valor DA ABA (cor própria + alfa); a cor composta sobre os ancestrais
  // (valor da aba sobre o fundo real) só alimenta o cálculo de contraste.
  const compositedOwnBg = ownBgIsTranslucent ? SessionStore.compositeSolidBackground(el, bgStyle.value) : null;
  const bgHex = compositedOwnBg
    ? SessionStore.rgbToHex(...compositedOwnBg)
    : ownBgRgb
      ? SessionStore.rgbToHex(...ownBgRgb)
      : SessionStore.resolveBackgroundSampling(el).primaryHex;
  const bgOwnHex = ownBgRgb ? SessionStore.rgbToHex(...ownBgRgb) : bgHex;
  const bgAlphaPct = ownBgIsTranslucent ? String(Math.round(ownBgAlpha * 1000) / 10) : '';
  const bgSwatchCss =
    ownBgRgb && ownBgIsTranslucent
      ? `rgba(${ownBgRgb[0]}, ${ownBgRgb[1]}, ${ownBgRgb[2]}, ${Math.round(ownBgAlpha * 1000) / 1000})`
      : bgOwnHex;
  const fgHex = SessionStore.rgbToHex(
    ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
  );
  const borderHex = SessionStore.rgbToHex(
    ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
  );

  // Menu de presets aberto antes do re-render: reabre no field equivalente (ou fecha se sumiu)
  const reopenMenuKey = this.openMenu ? this.openMenu.key : null;
  this.fieldMenus.clear();

  // Reconhecimento de Tokens Oficiais da Paleta Tailwind CSS (tailwind.config)
  // A propriedade desempata tokens de mesmo hex (`ink` no Texto, `page` no Fundo; nunca `selection-text`)
  const bgToken = SessionStore.findTailwindToken(bgOwnHex, 'backgroundColor');
  const fgToken = SessionStore.findTailwindToken(fgHex, 'color');
  const borderToken = SessionStore.findTailwindToken(borderHex, 'borderColor');

  const palette = SessionStore.getTailwindPalette();
  // Cores do tema sem família/tom (`primary`, `brand`) não cabem na grade `família-tom`: ganham o grupo "Projeto".
  const projectColors = SessionStore.getCustomTailwindFlatColors();
  const projectEntries = Object.entries(projectColors);
  const PROJECT_GROUP = '@projeto';
  const isProjectGroup = this.selectedPaletteFamily === PROJECT_GROUP && projectEntries.length > 0;
  // Família pedida que não existe mais (ex.: grupo "Projeto" sumiu do tema): cai em `blue`, com o token certo.
  const requestedFamily = this.selectedPaletteFamily || 'blue';
  const currentFamily = isProjectGroup ? 'Projeto' : palette[requestedFamily] ? requestedFamily : 'blue';
  const shadesObj = isProjectGroup ? {} : palette[currentFamily] || {};
  const activePaletteHex = (
    this.activePaletteTarget === 'bg' ? bgOwnHex : this.activePaletteTarget === 'fg' ? fgHex : borderHex
  ).toLowerCase();

  const renderFamilyBtn = (id: string, label: string, dotColor: string, isActive: boolean) =>
    `<button type="button" class="ajeito-palette-family-btn ${isActive ? 'ajeito-palette-family-btn--active' : ''}" data-palette-family="${id}" aria-pressed="${isActive ? 'true' : 'false'}" aria-label="${label}" title="${label}"><span class="ajeito-family-dot" style="--swatch:${dotColor};"></span></button>`;
  const paletteFamiliesHtml =
    Object.keys(palette)
      .map((family) =>
        renderFamilyBtn(family, family, palette[family]['500'] || '#3b82f6', !isProjectGroup && family === currentFamily)
      )
      .join('') +
    (projectEntries.length > 0 ? renderFamilyBtn(PROJECT_GROUP, 'Projeto', projectEntries[0][1], isProjectGroup) : '');

  const renderPaletteShade = (tokenName: string, hex: string) => {
    const isCurrentVal = activePaletteHex === hex.toLowerCase();
    const activeClass = isCurrentVal ? 'ajeito-palette-swatch-btn--active' : '';
    return `<button type="button" class="ajeito-palette-swatch-btn ${activeClass}" data-palette-hex="${hex}" data-palette-token="${tokenName}" style="--swatch:${hex};" aria-label="${tokenName}" title="${tokenName} · ${hex.toUpperCase()}"></button>`;
  };
  const paletteShadesHtml =
    (isProjectGroup
      ? projectEntries.map(([name, hex]) => renderPaletteShade(name, hex))
      : Object.entries(shadesObj).map(([shade, hex]) => renderPaletteShade(`${currentFamily}-${shade}`, String(hex)))
    ).join('') +
    renderPaletteShade('white', '#ffffff') +
    renderPaletteShade('black', '#000000');

  const contrast = SessionStore.computeElementContrast(el, fgHex, bgIsInherited ? undefined : bgHex);
  const wcagPass = contrast.wcagLevel !== 'FAIL';
  const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
  const canAutoFix = Boolean(contrast.canAutoFix && contrast.autoFixHex);
  const contrastTypeIcon =
    contrast.backgroundType === 'gradient'
      ? AjeitoIcons.palette(10)
      : contrast.backgroundType === 'image'
        ? AjeitoIcons.image(10)
        : '';
  const contrastTooltip =
    contrast.backgroundType && contrast.backgroundType !== 'solid'
      ? `Contraste WCAG 2.1 em ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`
      : `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})${contrast.wcagLevel === 'AA-Large' ? ' · AA só para texto grande' : ''}`;

  const currentPadding = Math.round(parseFloat(paddingStyle.value || '0')) || 0;
  const currentPaddingTop = currentPadding;
  const currentPaddingRight = Math.round(parseFloat(paddingRightStyle.value || '0')) || 0;
  const currentPaddingBottom = Math.round(parseFloat(paddingBottomStyle.value || '0')) || 0;
  const currentPaddingLeft = Math.round(parseFloat(paddingLeftStyle.value || '0')) || 0;
  const currentRadius = Math.round(parseFloat(radiusStyle.value || '0')) || 0;
  const currentRadiusTL = Math.round(parseFloat(radiusTLStyle.value || radiusStyle.value || '0')) || 0;
  const currentRadiusTR = Math.round(parseFloat(radiusTRStyle.value || radiusStyle.value || '0')) || 0;
  const currentRadiusBR = Math.round(parseFloat(radiusBRStyle.value || radiusStyle.value || '0')) || 0;
  const currentRadiusBL = Math.round(parseFloat(radiusBLStyle.value || radiusStyle.value || '0')) || 0;
  const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
  const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
  const rawFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
  const currentFontWeight = rawFontWeight === 'normal' ? '400' : rawFontWeight === 'bold' ? '700' : rawFontWeight;
  // Família: só conta como "sobrescrita" um diff do usuário (isPreloaded === false); a família que o app
  // já define (classe/estilo original) é o "Padrão do elemento".
  const currentFontFamily = String(familyStyle.value || '');
  const fontFamilyIsDefault = familyStyle.isPreloaded !== false;
  const currentFontFamilyKey = fontFamilyIsDefault ? null : classifyFontFamily(currentFontFamily);
  const fontFamilyCustomValue = !fontFamilyIsDefault && !currentFontFamilyKey ? currentFontFamily : '';
  const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));
  const currentOpacity = opacityStyle.value || '1';
  const currentOpacityPct = Math.round((parseFloat(String(currentOpacity)) || 0) * 100);
  const currentCursor = cursorStyle.value || 'default';
  const currentTransProp = normalizeTransitionProp(transPropStyle.value || 'none');
  const currentTransDurMs = durationToMs(transDurStyle.value || '200ms');
  const currentTransEase = String(transEaseStyle.value || 'ease-in-out').split(',')[0].trim();

  // Layout: direção/centralização reais lidas do estilo computado
  const computedLayout =
    typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null;
  const isFlexLayout = Boolean(computedLayout && /flex/.test(computedLayout.display || ''));
  const computedFlexLayout = isFlexLayout ? computedLayout : null;
  const flexDir = isFlexLayout ? String(computedLayout?.flexDirection || 'row') : '';
  const isRowDir = isFlexLayout && flexDir.startsWith('row');
  const isColumnDir = isFlexLayout && flexDir.startsWith('column');
  const isCentered =
    isFlexLayout && computedLayout?.alignItems === 'center' && computedLayout?.justifyContent === 'center';

  // Breakpoint ativo (escala Tailwind) para a cascata responsiva
  const winW = window.innerWidth;
  const bpName = viewportBreakpoint(winW);

  // Status de herança vs sobrescrita no header das seções (só fora do estado Padrão)
  const renderInheritanceBadge = (isOverridden: boolean, revertKey: string) => {
    if (activeTarget === 'default') {
      return '';
    }
    if (isOverridden) {
      return `<span class="ajeito-badge ajeito-badge--accent" title="Alterado em :${activeTarget}">Alterado</span><button type="button" class="ajeito-icon-btn ajeito-revert-btn" data-revert="${revertKey}" aria-label="Voltar ao valor base" title="Voltar ao valor base">${AjeitoIcons.rotateCcw(12)}</button>`;
    }
    return '<span class="ajeito-section-inherited" title="Herdado do estado Padrão">Herdado</span>';
  };

  const colorsStatusHtml =
    renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors') +
    // Seção recolhida: o problema de contraste continua visível no header (some quando aberta)
    `<button type="button" class="ajeito-icon-btn ajeito-autofix-hint" id="ajeito-action-autofix-contrast" aria-label="Corrigir contraste" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.alertTriangle(12)}</button>`;
  const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited || !familyStyle.isInherited, 'typography');
  const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
  const hasFlexOverrides = ADVANCED_FLEX_PROPERTIES.some((prop) => record.cascadeDiffs?.[activeTarget]?.[prop]?.isPreloaded === false);
  const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited || hasFlexOverrides, 'spacing');
  const opacityStatusHtml = renderInheritanceBadge(!opacityStyle.isInherited || !cursorStyle.isInherited, 'opacity');
  const transitionStatusHtml = renderInheritanceBadge(!transPropStyle.isInherited || !transDurStyle.isInherited || !transEaseStyle.isInherited, 'transitions');

  // Trilha hierárquica (Breadcrumbs DOM)
  const crumbSeparator = `<span class="ajeito-crumb-sep" aria-hidden="true">${AjeitoIcons.chevronRight(10)}</span>`;
  const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
  const breadcrumbsHtml = hierarchy
    .slice()
    .reverse()
    .map((ancestor) => {
      const isCurrent = ancestor === el;
      const tag = ancestor.tagName.toLowerCase();
      const firstCls = ancestor.classList[0] ? `.${ancestor.classList[0]}` : '';
      const name = `${tag}${firstCls}`;
      const cls = isCurrent ? 'ajeito-crumb-pill ajeito-crumb-pill--current' : 'ajeito-crumb-pill';
      return `<button type="button" class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar &lt;${tag}&gt;"${isCurrent ? ' aria-current="true"' : ''}>${escapeHtml(name)}</button>`;
    })
    .join(crumbSeparator);

  // Trilha de Componentes React (Salto entre componentes React)
  const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
  const hasReactHierarchy = reactHierarchy.length > 0;
  const reactBreadcrumbsHtml = hasReactHierarchy
    ? reactHierarchy
        .slice()
        .reverse()
        .map((item) => {
          const isCurrent = item.domElement === el;
          const cls = isCurrent
            ? 'ajeito-crumb-pill ajeito-crumb-pill--react ajeito-crumb-pill--current'
            : 'ajeito-crumb-pill ajeito-crumb-pill--react';
          const roleDot = `<span class="ajeito-role-dot ajeito-role-dot--${item.atomicRole}" aria-hidden="true"></span>`;
          const fileInfo = item.fileName
            ? ` · ${item.fileName.split('/').pop()}${item.lineNumber ? `:${item.lineNumber}` : ''}`
            : '';
          return `<button type="button" class="${cls}" data-react-comp-idx="${reactHierarchy.indexOf(item)}" title="Selecionar &lt;${escapeHtml(item.componentName)}&gt;${escapeHtml(fileInfo)}"${isCurrent ? ' aria-current="true"' : ''}>${roleDot}&lt;${escapeHtml(item.componentName)}&gt;</button>`;
        })
        .join(crumbSeparator)
    : '';

  // Verifica se elemento possui estado de foco
  const hasFocusState =
    record.behaviorContext.detectedStates.includes('focus') ||
    record.behaviorContext.detectedStates.includes('focus-visible') ||
    (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

  // Estados que o elemento já possui (ponto no segmento correspondente)
  const detectedStates = record.behaviorContext.detectedStates || [];
  const behavioralClasses = record.behaviorContext.behavioralClasses || [];
  const hasStateDiffs = (st: string) => {
    const branch = record.cascadeDiffs ? (record.cascadeDiffs as Record<string, Record<string, unknown> | undefined>)[st] : null;
    return Boolean(branch && Object.keys(branch).length > 0);
  };
  const stateExists: Record<string, boolean> = {
    hover:
      detectedStates.includes('hover') ||
      behavioralClasses.some((c) => c.startsWith('hover:') || c.startsWith('group-hover:')) ||
      hasStateDiffs('hover'),
    focus: Boolean(hasFocusState),
    disabled:
      detectedStates.includes('disabled') ||
      behavioralClasses.some((c) => c.startsWith('disabled:')) ||
      hasStateDiffs('disabled'),
    open:
      detectedStates.some((s) => s === 'data-state=open' || s === 'data-open' || s === 'aria-expanded=true' || s === 'active') ||
      behavioralClasses.some((c) => c.startsWith('active:') || c.startsWith('open:') || c.startsWith('data-[state=open]:')) ||
      hasStateDiffs('open'),
  };
  const stateDot = (st: string) => (stateExists[st] ? '<span class="ajeito-state-dot" aria-hidden="true"></span>' : '');
  const stateTitle = (base: string, st: string) => (stateExists[st] ? `${base} · já definido` : base);
  const statePressed = (st: string) => (activeTarget === st ? 'true' : 'false');

  const impactNotes = record.behaviorContext.cssImpactNotes || [];

  // Lista de classes do Tailwind compiladas para o Dev Mode
  const compiledTailwindClasses: string[] = [];
  if (record.cascadeDiffs) {
    for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
      if (!branch) continue;
      for (const diff of Object.values(branch)) {
        if (diff?.tailwindIntent && !diff.isPreloaded) {
          compiledTailwindClasses.push(diff.tailwindIntent);
        }
      }
    }
  }
  if (record.geometryDiff?.nudgeOffset?.suggestedCss) {
    const nudgeCls = record.geometryDiff.nudgeOffset.suggestedCss;
    if (!compiledTailwindClasses.includes(nudgeCls)) {
      compiledTailwindClasses.push(nudgeCls);
    }
  }

  // Preparação dos dados para o Dev Mode (JSX Diff & CSS Modules)
  const cssModInfo = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
  const cssModFileName = resolveCssModuleFileName(record.originalClasses, primaryFrame.fileName, primaryFrame.componentName);
  const cssRuleResult = generateCssModuleRule(record, cssModInfo.className);
  const jsxDiffResult = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);

  const cssModHtml = cssRuleResult.diffLines
    .map((line) => {
      if (line.startsWith('- ')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--del">${escapeHtml(line)}</div>`;
      }
      if (line.startsWith('+ ')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--add">${escapeHtml(line)}</div>`;
      }
      if (line.trimStart().startsWith('/*')) {
        return `<div class="ajeito-diff-line ajeito-diff-line--hint">${escapeHtml(line)}</div>`;
      }
      return `<div class="ajeito-diff-line ajeito-diff-line--ctx">${escapeHtml(line)}</div>`;
    })
    .join('');

  const propsCount = primaryFrame.props ? Object.keys(primaryFrame.props).length : 0;
  const frameLine = 'lineNumber' in primaryFrame && primaryFrame.lineNumber ? `:${primaryFrame.lineNumber}` : '';
  const fileTooltip = primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : `<${record.tagName}>`;
  const roleKey = String(primaryFrame.atomicRole || 'atom');
  const roleLabel = ROLE_LABELS[roleKey] || roleKey;


  // ---------------------------------------------------------------------
  // Menus de presets dos fields (mesmos data-attrs dos antigos chips)
  // ---------------------------------------------------------------------
  registerFieldMenuPresets.call(this, {
    currentGap,
    currentPadding,
    currentFontWeight,
    currentFontFamilyKey,
    fontFamilyIsDefault,
    currentFontSize,
    currentBorderWidth,
    currentRadius,
    currentOpacity,
    currentCursor,
    currentTransProp,
    currentTransDurMs,
    currentTransEase,
    hudDockPreset: this.hudDockPreset,
  });

  const fontWeightLabel = FONT_WEIGHT_LABELS[currentFontWeight] || currentFontWeight;
  const familyLabel = fontFamilyLabel(currentFontFamily, !fontFamilyIsDefault);
  const cursorLabel = CURSOR_LABELS[currentCursor] || currentCursor;
  const transPropLabel = TRANSITION_PROP_LABELS[currentTransProp] || currentTransProp;
  const transDurLabel = currentTransDurMs === null ? '—' : `${currentTransDurMs} ms`;
  const transEaseLabel = TRANSITION_EASE_LABELS[currentTransEase] || currentTransEase;

  const scopeIcon =
    record.targetScope === 'design-system-and-docs'
      ? AjeitoIcons.bookOpen(10)
      : record.targetScope === 'component-definition'
        ? AjeitoIcons.component(10)
        : AjeitoIcons.mapPin(10);

  return {
   el, targets, record, primaryFrame, activeTarget, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex,
   borderHex, reopenMenuKey, bgToken, fgToken, borderToken, currentFamily, paletteFamiliesHtml,
   paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon, contrastTooltip, currentPadding,
   currentPaddingTop, currentPaddingRight, currentPaddingBottom, currentPaddingLeft,
   currentRadius, currentRadiusTL, currentRadiusTR, currentRadiusBR, currentRadiusBL,
   currentGap, currentFontSize, currentBorderWidth, currentOpacityPct, isRowDir,
   isColumnDir, isCentered, computedFlexLayout, winW, bpName, colorsStatusHtml, typoStatusHtml, borderStatusHtml,
   spacingStatusHtml, opacityStatusHtml, transitionStatusHtml, breadcrumbsHtml, hasReactHierarchy,
   reactBreadcrumbsHtml, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
   compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount, frameLine, fileTooltip,
   roleKey, roleLabel, fontWeightLabel, familyLabel, fontFamilyCustomValue, cursorLabel, transPropLabel, transDurLabel, transEaseLabel,
   scopeIcon,
  };
}
