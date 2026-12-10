/**
 * Ajeito — Floating HUD: controles reutilizáveis (HTML)
 * Accordion, field numérico 24px com scrubber e field-dropdown. Funções com `this` = FloatingHUD.
 */

import { AjeitoIcons } from '../icons';
import { escapeHtml, SCRUBBER_HINT } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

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
        <div class="ajeito-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="ajeito-accordion-body-${sectionId}" data-accordion-header="${sectionId}">
          <div class="ajeito-accordion-title">
            <span class="ajeito-accordion-chevron" aria-hidden="true">${AjeitoIcons.chevronRight(12)}</span>
            <span class="ajeito-accordion-heading">${title}</span>
          </div>
          <div class="ajeito-accordion-status">
            ${statusHtml}
          </div>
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
