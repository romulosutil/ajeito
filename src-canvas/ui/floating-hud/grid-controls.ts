import type { FloatingHUD } from '../floating-hud';
import { escapeHtml, type HudBindContext } from './hud-helpers';
import type { HudViewModel } from './view-model';
import { isGrid } from '../grid-editor';

const gridFields = [
  { key: 'gridTemplateColumns', css: 'grid-template-columns', label: 'Colunas do container', placeholder: 'repeat(3, minmax(0, 1fr))' },
  { key: 'gridTemplateRows', css: 'grid-template-rows', label: 'Linhas do container', placeholder: 'auto 1fr' },
  { key: 'gridColumn', css: 'grid-column', label: 'Posição em colunas', placeholder: '2 / span 2' },
  { key: 'gridRow', css: 'grid-row', label: 'Posição em linhas', placeholder: '1 / 3' },
] as const;

export function renderGridSection(this: FloatingHUD, view: HudViewModel): string {
  const element = view.el;
  const container = isGrid(this.store.getEffectiveStyle(element, 'display', view.activeTarget).value);
  const item = Boolean(element.parentElement && isGrid(window.getComputedStyle(element.parentElement).display));
  const fields = gridFields.filter((field) => field.key.startsWith('gridTemplate') ? container : item);
  if (!fields.length) return '';

  const html = fields.map((field) => {
    const diff = view.record.cascadeDiffs?.[view.activeTarget]?.[field.key];
    const effective = this.store.getEffectiveStyle(element, field.key, view.activeTarget);
    const baseDiff = view.record.cascadeDiffs?.default?.[field.key];
    // O clone sem filhos do store é útil para isolar estados, mas resolve faixas fr com outra largura.
    const value = diff || baseDiff ? effective.value : element.computedStyleMap?.().get(field.css)?.toString()
      || window.getComputedStyle(element).getPropertyValue(field.css);
    const id = `ajeito-grid-${field.css}`;
    return `<div class="ajeito-prop">
      <label class="ajeito-prop-caption" for="${id}">${field.label}</label>
      <input class="ajeito-field ajeito-field-input" id="${id}" data-ajeito-grid-field="${field.key}"
        type="text" value="${escapeHtml(value)}" placeholder="${field.placeholder}"
        autocomplete="off" spellcheck="false" aria-describedby="${id}-error">
      <span class="ajeito-prop-caption" id="${id}-error" role="status" hidden>Valor de Grid inválido.</span>
      ${diff && !diff.isPreloaded ? `<button class="ajeito-btn ajeito-btn--ghost" type="button" data-ajeito-grid-reset="${field.key}">Restaurar ${field.label.toLowerCase()}</button>` : ''}
    </div>`;
  }).join('');
  const toggle = container && view.activeTarget === 'default' && this.gridTrackEditor
    ? `<button type="button" class="ajeito-btn" id="ajeito-grid-visual" aria-pressed="${this.gridTrackEditor.isOpen(element)}">Editar divisões no canvas</button>` : '';
  const placement = item && view.activeTarget === 'default' && this.gridTrackEditor
    ? `<button type="button" class="ajeito-btn" id="ajeito-grid-placement" aria-pressed="${this.gridTrackEditor.editsItemsIn(element.parentElement)}">Mover item entre células</button>` : '';
  return this.renderAccordionSection('grid', 'Grid', '', toggle + placement + html);
}

export function bindGridControls(this: FloatingHUD, { el, ctx, isLive, edit }: HudBindContext): void {
  const toggle = this.hudEl.querySelector<HTMLButtonElement>('#ajeito-grid-visual');
  toggle?.addEventListener('click', () => {
    if (!isLive() || !el.isConnected || !this.gridTrackEditor) return;
    const open = !this.gridTrackEditor.isOpen(el);
    this.gridTrackEditor.show(open ? el : null);
    if (!open) this.gridTrackEditor.setItemPlacement(null);
    toggle.setAttribute('aria-pressed', String(open));
  });
  const placement = this.hudEl.querySelector<HTMLButtonElement>('#ajeito-grid-placement');
  placement?.addEventListener('click', () => {
    if (!isLive() || !el.parentElement || !this.gridTrackEditor) return;
    const enabled = !this.gridTrackEditor.editsItemsIn(el.parentElement);
    this.gridTrackEditor.setItemPlacement(enabled ? el.parentElement : null);
    placement.setAttribute('aria-pressed', String(enabled));
  });
  for (const field of gridFields) {
    const input = this.hudEl.querySelector<HTMLInputElement>(`[data-ajeito-grid-field="${field.key}"]`);
    if (!input) continue;
    const error = this.hudEl.querySelector<HTMLElement>(`#${input.id}-error`);
    const validValue = () => {
      const value = input.value.trim();
      const valid = !/[;{}]/.test(value) && window.CSS.supports(field.css, value);
      input.setAttribute('aria-invalid', String(!valid));
      if (error) error.hidden = valid;
      return valid ? value : null;
    };
    const commit = () => {
      const value = validValue();
      if (value === null || value === input.defaultValue.trim()) return;
      edit(field.key, value, { exactValueRequested: true });
      if (isLive()) this.renderContent();
      this.onUpdateOverlay();
    };

    input.addEventListener('input', validValue);
    input.addEventListener('change', commit);
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      commit();
    });
    this.hudEl.querySelector(`[data-ajeito-grid-reset="${field.key}"]`)?.addEventListener('click', () => {
      this.resetEditToOriginal(ctx, field.key);
      if (isLive()) this.renderContent();
      this.onUpdateOverlay();
    });
  }
}
