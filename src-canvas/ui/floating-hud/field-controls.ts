/**
 * Ajeito — Floating HUD: controles reutilizáveis (HTML)
 * Accordion, field numérico 24px com scrubber e field-dropdown. Funções com `this` = FloatingHUD.
 */

import { AjeitoIcons } from '../icons';
import { escapeHtml, SCRUBBER_HINT } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

export interface ColorChipLabelOptions {
  /** Rótulo legível da propriedade (ex.: 'Cor de fundo', 'Cor do texto', 'Cor da borda'). */
  propertyLabel: string;
  hex: string;
  token?: string | null;
  alphaPct?: string | null;
  inherited?: boolean;
}

export interface ColorChipOptions extends ColorChipLabelOptions {
  chipId: string;
  inputId: string;
  /** Rótulo curto usado no tooltip (ex.: 'Fundo', 'Texto', 'Borda'). */
  shortLabel: string;
  swatchCss?: string;
  /** Quando definido, expõe data-bg-inherited="true|false" no botão do chip. */
  trackInheritedAttr?: boolean;
}

/**
 * Formata o nome acessível (`aria-label`) de um chip de cor garantindo que o texto visível
 * (token Tailwind ou hex + alfa) apareça integralmente no nome acessível (WCAG 2.2 SC 2.5.3).
 */
export function formatColorChipLabel(opts: ColorChipLabelOptions): string {
  const hexUpper = opts.hex.toUpperCase();
  const visibleValue = opts.token
    ? `${opts.token}${opts.alphaPct ? `/${opts.alphaPct}` : ''}`
    : opts.alphaPct
      ? `${hexUpper} ${opts.alphaPct}%`
      : hexUpper;
  const parts = [opts.propertyLabel, visibleValue];
  if (opts.token) {
    parts.push(`(${hexUpper})`);
  }
  if (opts.alphaPct) {
    parts.push(`com ${opts.alphaPct}% de opacidade`);
  }
  if (opts.inherited) {
    parts.push('(herdada)');
  }
  return parts.join(' ');
}

/** Chip de cor semântico: wrapper não-interativo + <button type="button"> nativo + <input type="color"> irmão. */
export function renderColorChip(this: FloatingHUD, opts: ColorChipOptions): string {
  const hexUpper = opts.hex.toUpperCase();
  const swatchCss = opts.swatchCss || opts.hex;
  const tokenText = opts.token ? `${opts.token}${opts.alphaPct ? `/${opts.alphaPct}` : ''}` : '';
  const pillHtml = opts.token
    ? `<span class="ajeito-token-pill">${escapeHtml(tokenText)}</span>`
    : opts.alphaPct
      ? `<span class="ajeito-token-pill">${escapeHtml(opts.alphaPct)}%</span>`
      : '';
  const ariaLabel = formatColorChipLabel(opts);
  const title = opts.inherited
    ? `Herdado do container · ${opts.token ? `${opts.token} ` : ''}${hexUpper}`
    : `${opts.shortLabel} · ${opts.token ? `${tokenText} ` : ''}${hexUpper}${opts.alphaPct ? ` · ${opts.alphaPct}%` : ''}`;
  const inheritedAttr = opts.trackInheritedAttr
    ? ` data-bg-inherited="${opts.inherited ? 'true' : 'false'}"`
    : '';
  return `
      <div class="ajeito-color-chip-wrap">
        <button type="button" class="ajeito-color-chip${opts.inherited ? ' ajeito-color-chip--inherited' : ''}${opts.token ? ' ajeito-color-chip--token' : ''}" id="${opts.chipId}"${inheritedAttr} data-color-label="${escapeHtml(opts.propertyLabel)}" data-color-short-label="${escapeHtml(opts.shortLabel)}" aria-label="${escapeHtml(ariaLabel)}" title="${escapeHtml(title)}">
          <span class="ajeito-swatch-preview" style="--swatch:${swatchCss};"></span>
          <span class="ajeito-swatch-hex">${hexUpper}</span>
          ${pillHtml}
        </button>
        <input type="color" class="ajeito-color-input" id="${opts.inputId}" value="${opts.hex}" list="ajeito-tailwind-palette" tabindex="-1" aria-hidden="true" />
      </div>`;
}

export function renderAccordionSection(
  this: FloatingHUD,
  sectionId: string,
  title: string,
  statusHtml: string,
  bodyHtml: string
): string {
  const isOpen = this.openSections.has(sectionId);
  return `
      <div class="ajeito-accordion-item ${isOpen ? 'ajeito-accordion-item--open' : ''}" data-accordion-id="${sectionId}">
        <div class="ajeito-accordion-header">
          <button type="button" class="ajeito-accordion-trigger" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="ajeito-accordion-body-${sectionId}" data-accordion-header="${sectionId}">
            <span class="ajeito-accordion-title">
              <span class="ajeito-accordion-chevron" aria-hidden="true">${AjeitoIcons.chevronRight(12)}</span>
              <span class="ajeito-accordion-heading">${title}</span>
            </span>
          </button>
          <div class="ajeito-accordion-status">${statusHtml}</div>
        </div>
        <div class="ajeito-accordion-body" id="ajeito-accordion-body-${sectionId}"${isOpen ? '' : ' hidden'}>
          ${bodyHtml}
        </div>
      </div>
    `;
}

/** Field numérico 24px estilo Figma: [prefixo/scrubber][input mono][unidade][menu de presets]. */
export function renderNumberField(this: FloatingHUD, opts: {
  fieldId: string;
  inputId: string;
  label: string;
  icon: string;
  value: string | number;
  unit: string;
  menuKey?: string;
  scrubbable?: boolean;
}): string {
  const prefix = opts.scrubbable !== false
    ? `<span class="ajeito-field-prefix ajeito-scrubber-label" title="${SCRUBBER_HINT}">${opts.icon}</span>`
    : `<span class="ajeito-field-prefix ajeito-field-prefix--static" aria-hidden="true">${opts.icon}</span>`;
  const menuBtn = opts.menuKey
    ? `<button type="button" class="ajeito-field-menu-btn" data-field-menu="${opts.menuKey}" aria-haspopup="menu" aria-expanded="false" aria-controls="ajeito-hud-field-menu" aria-label="Valores de ${opts.label.toLowerCase()}" title="Valores predefinidos">${AjeitoIcons.chevronDown(12)}</button>`
    : '';
  return `
      <div class="ajeito-prop">
        <label class="ajeito-prop-caption" for="${opts.inputId}">${opts.label}</label>
        <div class="ajeito-field ajeito-scrubber-field" id="${opts.fieldId}">
          ${prefix}
          <input type="number" class="ajeito-field-input" id="${opts.inputId}" value="${opts.value}" inputmode="decimal" />
          <span class="ajeito-field-suffix">${opts.unit}</span>
          ${menuBtn}
        </div>
      </div>`;
}

/** Field-dropdown: o field inteiro abre o menu de opções. */
export function renderSelectField(this: FloatingHUD, label: string, valueLabel: string, menuKey: string): string {
  return `
      <div class="ajeito-prop">
        <span class="ajeito-prop-caption">${label}</span>
        <button type="button" class="ajeito-field ajeito-field--select" data-field-menu="${menuKey}" aria-haspopup="menu" aria-expanded="false" aria-controls="ajeito-hud-field-menu" aria-label="${label}: ${escapeHtml(valueLabel)}">
          <span class="ajeito-field-value">${escapeHtml(valueLabel)}</span>
          <span class="ajeito-field-chevron" aria-hidden="true">${AjeitoIcons.chevronDown(12)}</span>
        </button>
      </div>`;
}
