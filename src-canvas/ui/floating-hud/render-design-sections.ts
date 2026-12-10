/**
 * Ajeito — Floating HUD: seções de propriedades
 * Accordions Layout · Cor · Texto · Borda · Aparência · Transição (templates HTML).
 */

import { AjeitoIcons } from '../icons';
import { SelectionEngine } from '../../core/selection-engine';
import { escapeHtml, SCOPE_LABELS, formatContrastBadgeText } from './hud-helpers';
import { renderDimensionControls } from './dimension-controls';
import { renderAdvancedFlexControls } from './flex-layout-controls';
import type { HudViewModel } from './view-model';
import type { FloatingHUD } from '../floating-hud';

/** Accordion Layout (direção, centralizar, gap, padding). */
export function renderLayoutSection(this: FloatingHUD, v: HudViewModel): string {
  const {
    currentPadding, currentPaddingTop, currentPaddingRight, currentPaddingBottom, currentPaddingLeft,
    currentGap, isRowDir, isColumnDir, isCentered, spacingStatusHtml, computedFlexLayout,
  } = v;
  return this.renderAccordionSection(
          'spacing',
          'Layout',
          spacingStatusHtml,
          `
          ${this.activeElement ? renderDimensionControls.call(this, this.activeElement) : ''}
          <div class="ajeito-prop">
            <span class="ajeito-prop-caption">Direção</span>
            <div class="ajeito-prop-row">
              <div class="ajeito-segmented ajeito-segmented--icons" role="group" aria-label="Direção">
                <button type="button" class="ajeito-seg-btn ${isRowDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isRowDir ? 'true' : 'false'}" data-flex-dir="row" aria-label="Horizontal" title="Horizontal">${AjeitoIcons.arrowRight(14)}</button>
                <button type="button" class="ajeito-seg-btn ${isColumnDir ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${isColumnDir ? 'true' : 'false'}" data-flex-dir="column" aria-label="Vertical" title="Vertical">${AjeitoIcons.arrowDown(14)}</button>
              </div>
              <button type="button" class="ajeito-icon-btn" data-flex-center="true" aria-pressed="${isCentered ? 'true' : 'false'}" aria-label="Centralizar" title="Centralizar">${AjeitoIcons.alignCenter(14)}</button>
            </div>
          </div>
          ${renderAdvancedFlexControls(computedFlexLayout)}
          <div class="ajeito-prop">
            <span class="ajeito-prop-caption">Mover posição (1px · Shift: 8px)</span>
            <div class="ajeito-nudge-pad" role="group" aria-label="Mover posição">
              <button type="button" class="ajeito-icon-btn" data-hud-nudge="up" aria-label="Mover para cima" title="Mover para cima (↑ · Shift: 8px)">${AjeitoIcons.arrowUp(14)}</button>
              <button type="button" class="ajeito-icon-btn" data-hud-nudge="down" aria-label="Mover para baixo" title="Mover para baixo (↓ · Shift: 8px)">${AjeitoIcons.arrowDown(14)}</button>
              <button type="button" class="ajeito-icon-btn" data-hud-nudge="left" aria-label="Mover para a esquerda" title="Mover para a esquerda (← · Shift: 8px)">${AjeitoIcons.arrowLeft(14)}</button>
              <button type="button" class="ajeito-icon-btn" data-hud-nudge="right" aria-label="Mover para a direita" title="Mover para a direita (→ · Shift: 8px)">${AjeitoIcons.arrowRight(14)}</button>
            </div>
          </div>
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-gap', inputId: 'ajeito-input-gap', label: 'Gap', icon: AjeitoIcons.gap(12), value: currentGap, unit: 'px', menuKey: 'gap' })}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding', inputId: 'ajeito-input-padding', label: 'Padding', icon: AjeitoIcons.padding(12), value: currentPadding, unit: 'px', menuKey: 'padding' })}
          </div>
          <details class="ajeito-subdetails" id="ajeito-padding-sides">
            <summary>Por lado</summary>
            <div class="ajeito-prop-grid">
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding-top', inputId: 'ajeito-input-padding-top', label: 'Superior', icon: AjeitoIcons.padding(12), value: currentPaddingTop, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding-right', inputId: 'ajeito-input-padding-right', label: 'Direita', icon: AjeitoIcons.padding(12), value: currentPaddingRight, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding-bottom', inputId: 'ajeito-input-padding-bottom', label: 'Inferior', icon: AjeitoIcons.padding(12), value: currentPaddingBottom, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-padding-left', inputId: 'ajeito-input-padding-left', label: 'Esquerda', icon: AjeitoIcons.padding(12), value: currentPaddingLeft, unit: 'px' })}
            </div>
          </details>
          `
  );
}

/** Accordion Cor (fundo, texto, contraste WCAG, paleta Tailwind). */
export function renderColorsSection(this: FloatingHUD, v: HudViewModel): string {
  const {
    record, bgIsInherited, bgOwnHex, bgAlphaPct, bgSwatchCss, fgHex, bgToken, fgToken, currentFamily,
    paletteFamiliesHtml, paletteShadesHtml, contrast, wcagClass, canAutoFix, contrastTypeIcon,
    contrastTooltip, colorsStatusHtml, scopeIcon,
  } = v;
  return this.renderAccordionSection(
          'colors',
          'Cor',
          colorsStatusHtml,
          `
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Fundo</span>
            <div class="ajeito-color-chip${bgIsInherited ? ' ajeito-color-chip--inherited' : ''}${bgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-bg" data-bg-inherited="${bgIsInherited ? 'true' : 'false'}" role="button" tabindex="0" aria-label="Cor de fundo ${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` com ${bgAlphaPct}% de opacidade` : ''}${bgIsInherited ? ' (herdada)' : ''}" title="${bgIsInherited ? `Herdado do container · ${bgToken ? `${bgToken.token} ` : ''}${bgOwnHex.toUpperCase()}` : `Fundo · ${bgToken ? `${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''} ` : ''}${bgOwnHex.toUpperCase()}${bgAlphaPct ? ` · ${bgAlphaPct}%` : ''}`}">
              <span class="ajeito-swatch-preview" style="--swatch:${bgSwatchCss};"></span>
              <span class="ajeito-swatch-hex">${bgOwnHex.toUpperCase()}</span>
              ${bgToken ? `<span class="ajeito-token-pill">${bgToken.token}${bgAlphaPct ? `/${bgAlphaPct}` : ''}</span>` : bgAlphaPct ? `<span class="ajeito-token-pill">${bgAlphaPct}%</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgOwnHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            ${
              'EyeDropper' in window
                ? `<button type="button" class="ajeito-icon-btn" id="ajeito-eyedropper" aria-label="Conta-gotas" title="Capturar cor da tela">${AjeitoIcons.pipette(14)}</button>`
                : ''
            }
            <button type="button" class="ajeito-icon-btn" id="ajeito-btn-toggle-palette" aria-pressed="${this.isPaletteOpen ? 'true' : 'false'}" aria-controls="ajeito-palette-panel" aria-label="Paleta Tailwind" title="Paleta Tailwind">${AjeitoIcons.palette(14)}</button>
          </div>
          <div class="ajeito-color-row">
            <span class="ajeito-prop-label">Texto</span>
            <div class="ajeito-color-chip${fgToken ? ' ajeito-color-chip--token' : ''}" id="ajeito-chip-fg" role="button" tabindex="0" aria-label="Cor do texto ${fgHex.toUpperCase()}" title="Texto · ${fgToken ? `${fgToken.token} ` : ''}${fgHex.toUpperCase()}">
              <span class="ajeito-swatch-preview" style="--swatch:${fgHex};"></span>
              <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
              ${fgToken ? `<span class="ajeito-token-pill">${fgToken.token}</span>` : ''}
              <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
            </div>
            <span class="ajeito-wcag-badge ${wcagClass}" title="${escapeHtml(contrastTooltip)}">${contrastTypeIcon}${formatContrastBadgeText(contrast)}</span>
            <button type="button" class="ajeito-btn ajeito-btn--ghost ajeito-autofix-btn" id="ajeito-btn-autofix-color" title="Corrigir contraste para 4.5:1 (${contrast.autoFixHex || ''})"${canAutoFix ? '' : ' hidden'}>${AjeitoIcons.wand2(12)}Corrigir</button>
          </div>

          <!-- Painel da paleta oficial Tailwind -->
          <div class="ajeito-tailwind-palette-panel" id="ajeito-palette-panel"${this.isPaletteOpen ? '' : ' hidden'}>
            <div class="ajeito-palette-header">
              <div class="ajeito-palette-targets" role="group" aria-label="Aplicar cor em">
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'bg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'bg' ? 'true' : 'false'}" data-palette-target="bg">Fundo</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'fg' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'fg' ? 'true' : 'false'}" data-palette-target="fg">Texto</button>
                <button type="button" class="ajeito-palette-target-btn ${this.activePaletteTarget === 'border' ? 'ajeito-palette-target-btn--active' : ''}" aria-pressed="${this.activePaletteTarget === 'border' ? 'true' : 'false'}" data-palette-target="border">Borda</button>
              </div>
              <span class="ajeito-palette-scope-badge ${record.targetScope === 'design-system-and-docs' ? 'ajeito-palette-scope-badge--ds' : record.targetScope === 'instance-only' ? 'ajeito-palette-scope-badge--inst' : ''}" title="Escopo da cor: ${SCOPE_LABELS[record.targetScope] || record.targetScope}">${scopeIcon}${SCOPE_LABELS[record.targetScope] || record.targetScope}</span>
            </div>
            <div class="ajeito-palette-families-bar" role="group" aria-label="Família de cor">
              ${paletteFamiliesHtml}
            </div>
            <div class="ajeito-palette-shades-grid" role="group" aria-label="Tons de ${currentFamily}">
              ${paletteShadesHtml}
            </div>
          </div>
          `
  );
}

/** Accordion Texto (família, peso e tamanho). */
export function renderTypographySection(this: FloatingHUD, v: HudViewModel): string {
  const { currentFontSize, typoStatusHtml, fontWeightLabel, familyLabel, fontFamilyCustomValue } = v;
  return this.renderAccordionSection(
          'typography',
          'Texto',
          typoStatusHtml,
          `
          ${SelectionEngine.canEditText(this.activeElement) ? '<button type="button" class="ajeito-btn" id="ajeito-hud-edit-text">Editar texto</button>' : ''}
          <div class="ajeito-prop-grid">
            <div class="ajeito-prop ajeito-prop--wide">
              <span class="ajeito-prop-caption">Família</span>
              <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="fontFamily" aria-haspopup="menu" aria-expanded="false" aria-controls="ajeito-hud-field-menu" aria-label="Família: ${escapeHtml(familyLabel)}">
                <span class="ajeito-field-value">${escapeHtml(familyLabel)}</span>
                <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
              </button>
            </div>
            <div class="ajeito-prop ajeito-prop--wide">
              <label class="ajeito-prop-caption" for="ajeito-input-font-family">Valor personalizado</label>
              <div class="ajeito-field ajeito-field--text">
                <input type="text" class="ajeito-field-input ajeito-field-input--text" id="ajeito-input-font-family" value="${escapeHtml(fontFamilyCustomValue)}" placeholder="Inter, sans-serif" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="200" aria-describedby="ajeito-font-family-hint" aria-invalid="false" />
              </div>
              <span class="ajeito-field-hint" id="ajeito-font-family-hint" role="status" aria-live="polite" hidden></span>
            </div>
            ${this.renderSelectField('Peso', fontWeightLabel, 'fontWeight')}
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-font-size', inputId: 'ajeito-input-font-size', label: 'Tamanho', icon: AjeitoIcons.aLargeSmall(12), value: currentFontSize, unit: 'px', menuKey: 'fontSize' })}
          </div>
          `
  );
}

/** Accordion Borda (espessura, cor e raio). */
export function renderBordersSection(this: FloatingHUD, v: HudViewModel): string {
  const {
    borderHex, borderToken, currentRadius, currentRadiusTL, currentRadiusTR, currentRadiusBR, currentRadiusBL,
    currentBorderWidth, borderStatusHtml,
  } = v;
  return this.renderAccordionSection(
          'borders',
          'Borda',
          borderStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-border-width', inputId: 'ajeito-input-border-width', label: 'Espessura', icon: AjeitoIcons.square(12), value: currentBorderWidth, unit: 'px', menuKey: 'borderWidth' })}
            <div class="ajeito-prop">
              <span class="ajeito-prop-caption">Cor</span>
              <div class="ajeito-color-chip" id="ajeito-chip-border" role="button" tabindex="0" aria-label="Cor da borda ${borderHex.toUpperCase()}" title="Borda ${borderToken ? `· ${borderToken.token}` : borderHex.toUpperCase()}">
                <span class="ajeito-swatch-preview" style="--swatch:${borderHex};"></span>
                <span class="ajeito-swatch-hex">${borderHex.toUpperCase()}</span>
                <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
              </div>
            </div>
            ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius', inputId: 'ajeito-input-radius', label: 'Raio', icon: AjeitoIcons.radius(12), value: currentRadius, unit: 'px', menuKey: 'borderRadius' })}
          </div>
          <details class="ajeito-subdetails" id="ajeito-radius-corners">
            <summary>Por canto</summary>
            <div class="ajeito-prop-grid">
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius-tl', inputId: 'ajeito-input-radius-tl', label: 'Sup. esq.', icon: AjeitoIcons.radius(12), value: currentRadiusTL, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius-tr', inputId: 'ajeito-input-radius-tr', label: 'Sup. dir.', icon: AjeitoIcons.radius(12), value: currentRadiusTR, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius-br', inputId: 'ajeito-input-radius-br', label: 'Inf. dir.', icon: AjeitoIcons.radius(12), value: currentRadiusBR, unit: 'px' })}
              ${this.renderNumberField({ fieldId: 'ajeito-scrubber-radius-bl', inputId: 'ajeito-input-radius-bl', label: 'Inf. esq.', icon: AjeitoIcons.radius(12), value: currentRadiusBL, unit: 'px' })}
            </div>
          </details>
          `
  );
}

/** Accordion Aparência (opacidade e cursor). */
export function renderAppearanceSection(this: FloatingHUD, v: HudViewModel): string {
  const { currentOpacityPct, opacityStatusHtml, cursorLabel } = v;
  return this.renderAccordionSection(
          'disabled',
          'Aparência',
          opacityStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderNumberField({ fieldId: 'ajeito-field-opacity', inputId: 'ajeito-input-opacity', label: 'Opacidade', icon: AjeitoIcons.droplet(12), value: currentOpacityPct, unit: '%', menuKey: 'opacity', scrubbable: false })}
            ${this.renderSelectField('Cursor', cursorLabel, 'cursor')}
          </div>
          `
  );
}

/** Accordion Transição (propriedade, duração e curva). */
export function renderTransitionSection(this: FloatingHUD, v: HudViewModel): string {
  const { transitionStatusHtml, transPropLabel, transDurLabel, transEaseLabel } = v;
  return this.renderAccordionSection(
          'motion',
          'Transição',
          transitionStatusHtml,
          `
          <div class="ajeito-prop-grid">
            ${this.renderSelectField('Propriedade', transPropLabel, 'transitionProperty')}
            ${this.renderSelectField('Duração', transDurLabel, 'transitionDuration')}
            ${this.renderSelectField('Curva', transEaseLabel, 'transitionEase')}
          </div>
          `
  );
}
