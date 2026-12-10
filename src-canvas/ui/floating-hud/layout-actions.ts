import { canEditStructure, isStructureContainer, type StructureEdit } from '../../core/session-store/structure';
import { applySmartSelection, SELECTION_LAYOUT_ACTIONS } from '../smart-selection';
import type { FloatingHUD } from '../floating-hud';
import type { HudBindContext } from './hud-helpers';

const STRUCTURE_BUTTONS = [
  ['duplicate', 'Duplicar'],
  ['remove', 'Remover'],
  ['wrap', 'Envolver em container'],
  ['move', 'Mover para container…'],
] as const;

const ELEMENT_TAGS = ['div', 'p', 'span', 'button'] as const;

export function renderLayoutActions(this: FloatingHUD, el: HTMLElement): string {
  const targets = this.allSelectedElements.length ? this.allSelectedElements : [el];
  const allEditable = targets.every(canEditStructure);
  const siblings = allEditable && targets.every((node) => node.parentElement === el.parentElement);
  const container = isStructureContainer(el);
  const selection = targets.length >= 2 && allEditable ? this.renderAccordionSection('smart-selection', 'Smart Selection', '', `
    <div class="ajeito-layout-actions" role="group" aria-label="Alinhar e distribuir">
      ${SELECTION_LAYOUT_ACTIONS.map(([action, label]) => `<button type="button" class="ajeito-btn" data-ajeito-align="${action}"
        ${action.startsWith('space-') && targets.length < 3 ? 'disabled' : ''}>${label}</button>`).join('')}
    </div>`) : '';
  const guide = container && targets.length === 1 && this.containerGuides ? this.renderAccordionSection('container-guides', 'Guias do container', '', (() => {
    const value = this.containerGuides.get(el);
    return `<form id="ajeito-container-guide-form">
      <div class="ajeito-prop-grid">
        ${([['columns', 'Colunas', 24, 1, 4], ['rows', 'Linhas', 24, 1, 1], ['gap', 'Intervalo (px)', 256, 0, 16]] as const).map(([key, label, max, min, fallback]) =>
          `<label class="ajeito-prop"><span class="ajeito-prop-caption">${label}</span><input name="${key}" class="ajeito-field ajeito-field-input"
            type="number" required min="${min}" max="${max}" value="${value?.[key] ?? fallback}"></label>`).join('')}
      </div>
      <div class="ajeito-layout-actions"><button class="ajeito-btn" type="submit">${value ? 'Atualizar grade' : 'Adicionar grade'}</button>
        ${value ? '<button type="button" class="ajeito-btn" id="ajeito-remove-container-guide">Remover grade</button>' : ''}
      </div></form>`;
  })()) : '';
  if (!this.onStructureEdit && !this.onReorderSelected) return selection + guide;
  const parentEl = el.parentElement;
  const siblingNodes = siblings && targets.length === 1 && parentEl && parentEl !== document.body && parentEl !== document.documentElement
    ? Array.from(parentEl.children).filter((c): c is HTMLElement => c instanceof HTMLElement)
    : [];
  const siblingIdx = siblingNodes.indexOf(el);
  const canReorder = Boolean(this.onReorderSelected) && siblingNodes.length > 1 && siblingIdx >= 0;
  const reorderButtons = canReorder
    ? `<button type="button" class="ajeito-btn" data-ajeito-reorder="-1"${siblingIdx <= 0 ? ' disabled' : ''}>Mover antes</button>
       <button type="button" class="ajeito-btn" data-ajeito-reorder="1"${siblingIdx >= siblingNodes.length - 1 ? ' disabled' : ''}>Mover depois</button>`
    : '';
  const structure = `
    <div class="ajeito-layout-actions">
      ${reorderButtons}
      ${this.onStructureEdit ? STRUCTURE_BUTTONS.filter(([action]) => siblings && (targets.length === 1 || action === 'wrap' || action === 'remove'))
        .map(([action, label]) => `<button type="button" class="ajeito-btn" data-ajeito-structure-action="${action}">${label}</button>`).join('') : ''}
    </div>
    ${this.onStructureEdit && container && targets.length === 1 ? `<form id="ajeito-insert-element">
      <div class="ajeito-prop-grid">
        <div class="ajeito-prop"><label class="ajeito-prop-caption" for="ajeito-insert-tag">Elemento</label>
          <select id="ajeito-insert-tag" name="tag" class="ajeito-field ajeito-field--native-select">
            ${['Container (div)', 'Parágrafo (p)', 'Texto inline (span)', 'Botão'].map((label, index) =>
              `<option value="${ELEMENT_TAGS[index]}">${label}</option>`).join('')}
          </select></div>
        <label class="ajeito-prop"><span class="ajeito-prop-caption">Texto (opcional)</span>
          <input name="text" type="text" maxlength="500" class="ajeito-field ajeito-field-input"></label>
      </div>
      <button class="ajeito-btn" type="submit">Inserir no container</button>
    </form>` : ''}`;
  return selection + guide + (siblings || container ? this.renderAccordionSection('structure', 'Estrutura', '', structure) : '');
}

export function bindLayoutActions(this: FloatingHUD, { ctx, el, isLive, stateTargetNow }: HudBindContext): void {
  if (stateTargetNow() !== 'default') return;
  const submitGuide = this.hudEl.querySelector<HTMLFormElement>('#ajeito-container-guide-form');
  submitGuide?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!isLive() || !el.isConnected) return;
    const fields = new FormData(submitGuide);
    this.containerGuides?.set(el, {
      columns: Number(fields.get('columns')), rows: Number(fields.get('rows')), gap: Number(fields.get('gap')),
    });
    this.renderContent();
    this.hudEl.querySelector<HTMLElement>('#ajeito-container-guide-form button[type="submit"]')?.focus();
  });
  this.hudEl.querySelector('#ajeito-remove-container-guide')?.addEventListener('click', () => {
    if (!isLive()) return;
    this.containerGuides?.set(el, null);
    this.renderContent();
    this.hudEl.querySelector<HTMLElement>('#ajeito-container-guide-form button[type="submit"]')?.focus();
  });
  for (const [action] of SELECTION_LAYOUT_ACTIONS) {
    this.hudEl.querySelector(`[data-ajeito-align="${action}"]`)?.addEventListener('click', () => {
      if (!isLive() || !applySmartSelection(this.store, ctx.targets, action)) return;
      this.renderContent();
      this.hudEl.querySelector<HTMLElement>(`[data-ajeito-align="${action}"]`)?.focus();
      this.onUpdateOverlay();
    });
  }
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-ajeito-reorder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!isLive()) return;
      const delta = btn.dataset.ajeitoReorder === '-1' ? -1 : 1;
      if (this.onReorderSelected?.(delta)) {
        this.hudEl.querySelector<HTMLElement>(`[data-ajeito-reorder="${delta}"]`)?.focus({ preventScroll: true });
      }
    });
  });
  for (const [type] of STRUCTURE_BUTTONS) {
    this.hudEl.querySelector(`[data-ajeito-structure-action="${type}"]`)?.addEventListener('click', () => {
      if (isLive()) this.onStructureEdit?.({ type, targets: ctx.targets });
    });
  }
  const insert = this.hudEl.querySelector<HTMLFormElement>('#ajeito-insert-element');
  insert?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!isLive()) return;
    const fields = new FormData(insert);
    const tag = ELEMENT_TAGS.find((value) => value === fields.get('tag'));
    if (tag) this.onStructureEdit?.({ type: 'insert', parent: el, tag, text: String(fields.get('text') || '') });
  });
}

export type HudStructureEdit = Exclude<StructureEdit, { type: 'move' }> |
  { type: 'duplicate' | 'remove' | 'wrap' | 'move'; targets: HTMLElement[] };
