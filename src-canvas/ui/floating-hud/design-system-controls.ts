import { findComponentVariantOwner, readComponentFields, readComponentValue } from '../../core/component-variants';
import { readProjectVariables, VariableCollections } from '../../core/variable-collections';
import { VariableModePreview } from '../../core/variable-modes';
import type { FloatingHUD } from '../floating-hud';
import { escapeHtml, type HudBindContext } from './hud-helpers';
import type { HudViewModel } from './view-model';

const PROPERTIES = {
  backgroundColor: ['background-color', 'Cor do fundo'], color: ['color', 'Cor do texto'],
  borderColor: ['border-color', 'Cor da borda'], borderRadius: ['border-radius', 'Raio da borda'],
  borderWidth: ['border-width', 'Espessura da borda'], boxShadow: ['box-shadow', 'Sombra'],
  width: ['width', 'Largura'], height: ['height', 'Altura'],
  minWidth: ['min-width', 'Largura mínima'], minHeight: ['min-height', 'Altura mínima'],
  maxWidth: ['max-width', 'Largura máxima'], maxHeight: ['max-height', 'Altura máxima'],
  gap: ['gap', 'Intervalo'], padding: ['padding', 'Preenchimento'], margin: ['margin', 'Margem'],
  fontFamily: ['font-family', 'Família tipográfica'], fontSize: ['font-size', 'Tamanho do texto'],
  fontWeight: ['font-weight', 'Peso do texto'], lineHeight: ['line-height', 'Altura da linha'],
  letterSpacing: ['letter-spacing', 'Espaçamento entre letras'], opacity: ['opacity', 'Opacidade'],
} as const;

type Property = keyof typeof PROPERTIES;

export class DesignSystemControls {
  public readonly collections = new VariableCollections();
  public readonly mode = new VariableModePreview(document);
  public property: Property = 'backgroundColor';
  public collection = '';
  public token = '';
}

function option(value: string, label: string, current: string | null): string {
  return `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`;
}

export function renderComponentVariants(this: FloatingHUD, el: HTMLElement): string {
  const owner = findComponentVariantOwner(el);
  if (!owner) return '';
  if (owner !== el) return this.renderAccordionSection('component-variants', 'Variantes do componente', '',
    '<button type="button" class="ajeito-btn" id="ajeito-variant-owner">Selecionar instância</button>');

  const fields = readComponentFields(el);
  if (!fields.length) return '';
  const controls = fields.map((field) => {
    const label = escapeHtml(field.label);
    const key = escapeHtml(field.prop);
    const value = readComponentValue(field);
    if (field.type === 'choice') {
      const current = typeof value === 'string' ? value : null;
      const unavailable = current !== null && !field.options?.some(([choice]) => choice === current);
      const choices = field.options?.map(([choice, text]) => option(choice, text, current)).join('') || '';
      return `<div class="ajeito-prop"><label for="ajeito-component-${key}" class="ajeito-prop-caption">${label}</label>
        <select id="ajeito-component-${key}" class="ajeito-field ajeito-field--native-select" data-ajeito-component-field="${key}">
          ${option('', 'Padrão do componente', current === null ? '' : null)}${unavailable ? `<option disabled selected>${escapeHtml(current || 'Valor vazio')}</option>` : ''}${choices}
        </select></div>`;
    }
    if (field.type === 'text') {
      return `<form class="ajeito-design-form" data-ajeito-component-text="${key}">
        <div class="ajeito-prop"><label for="ajeito-component-text-${key}" class="ajeito-prop-caption">${label}</label>
          <textarea id="ajeito-component-text-${key}" name="text" rows="1" class="ajeito-field ajeito-field-input" maxlength="500">\n${escapeHtml(String(value))}</textarea></div>
        <button type="submit" class="ajeito-btn" aria-label="Aplicar ${label}">Aplicar</button></form>`;
    }
    return `<label class="ajeito-design-checkbox"><input type="checkbox" data-ajeito-component-field="${key}"${value ? ' checked' : ''}> ${label}</label>`;
  });
  return this.renderAccordionSection('component-variants', 'Variantes do componente', '', `<div class="ajeito-design-fields">${controls.join('')}</div>`);
}

/** Mantém a edição de um slot literal no mesmo rascunho que os demais controles da instância. */
export function openComponentTextControl(this: FloatingHUD, el: HTMLElement): boolean {
  if (!el.hasAttribute?.('data-ajeito-slot')) return false;
  const owner = findComponentVariantOwner(el);
  const field = owner && readComponentFields(owner).find((item) => item.type === 'text' && item.element === el);
  if (!owner || !field) return false;

  const selected = this.renderEditCtx;
  if (selected?.primary !== owner || selected.targets.length !== 1) {
    if (this.onSelectElement) this.onSelectElement(owner);
    else this.showForElement(owner);
  }
  if (this.renderEditCtx?.primary !== owner) return true;
  if (this.store.getRecordForElement(owner)?.behaviorContext.activeStateTarget !== 'default') {
    this.store.setElementStateTarget(owner, 'default');
    this.onUpdateOverlay();
  }
  this.currentTab = 'design';
  this.openSections.add('component-variants');
  this.refresh();
  this.hudEl.querySelector<HTMLElement>(`#ajeito-component-text-${field.prop}`)?.focus();
  return true;
}

export function renderVariableControls(this: FloatingHUD, v: Pick<HudViewModel, 'el' | 'activeTarget' | 'targets'>): string {
  if (v.el.getRootNode() !== document) return '';
  if (!this.openSections.has('variables')) return this.renderAccordionSection('variables', 'Variáveis', '', '');
  const settings = this.designSystem;
  const record = this.store.getRecordForElement(v.el);
  const diff = record?.cascadeDiffs?.[v.activeTarget]?.[settings.property];
  const bound = /^var\((--[\w-]+)\)$/.exec(diff?.after || (v.activeTarget === 'default' ? v.el.style.getPropertyValue(PROPERTIES[settings.property][0]) : ''))?.[1];
  const tokens = readProjectVariables(v.targets, PROPERTIES[settings.property][0]);
  const byCollection = new Map<string, typeof tokens>();
  for (const token of tokens) {
    const group = settings.collections.collectionFor(token.name);
    const entries = byCollection.get(group) || [];
    entries.push(token);
    byCollection.set(group, entries);
  }
  const groupNames = [...byCollection.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const collection = byCollection.has(settings.collection) ? settings.collection : '';
  const visibleGroups = collection ? [collection] : groupNames;
  const choices = visibleGroups.flatMap((group) => byCollection.get(group) || []);
  const token = choices.some((item) => item.name === settings.token) ? settings.token : bound || '';
  const modes = settings.mode.modes();
  const modeName = (mode: string) => mode === 'light' ? 'Claro' : mode === 'dark' ? 'Escuro' : mode;
  return this.renderAccordionSection('variables', 'Variáveis', '', `<div class="ajeito-design-fields">
    ${modes.length ? `<div class="ajeito-prop"><label for="ajeito-variable-mode" class="ajeito-prop-caption">Modo da página</label>
      <select id="ajeito-variable-mode" class="ajeito-field ajeito-field--native-select">
        ${option('', 'Modo do projeto', settings.mode.active)}${modes.map((mode) => option(mode, modeName(mode), settings.mode.active)).join('')}
      </select></div>` : ''}
    <div class="ajeito-prop-grid">
      <div class="ajeito-prop"><label for="ajeito-variable-property" class="ajeito-prop-caption">Propriedade</label>
        <select id="ajeito-variable-property" class="ajeito-field ajeito-field--native-select">
          ${Object.entries(PROPERTIES).map(([key, [, label]]) => option(key, label, settings.property)).join('')}
        </select></div>
      <div class="ajeito-prop"><label for="ajeito-variable-collection" class="ajeito-prop-caption">Coleção</label>
        <select id="ajeito-variable-collection" class="ajeito-field ajeito-field--native-select">
          ${option('', 'Todas', collection)}${groupNames.map((group) => option(group, group, collection)).join('')}
        </select></div>
    </div>
    ${choices.length ? `<div class="ajeito-prop"><label for="ajeito-variable-token" class="ajeito-prop-caption">Variável</label>
      <select id="ajeito-variable-token" class="ajeito-field ajeito-field--native-select">
        ${option('', 'Selecionar variável', token)}${visibleGroups.map((group) => `<optgroup label="${escapeHtml(group)}">${
          byCollection.get(group)?.map(({ name, value }) => option(name, `${name} · ${value.slice(0, 55)}`, token)).join('')
        }</optgroup>`).join('')}
      </select></div>` : '<p class="ajeito-scope-explanation">Nenhuma variável disponível para esta propriedade.</p>'}
    <div class="ajeito-layout-actions">
      ${choices.length ? '<button id="ajeito-variable-bind" type="button" class="ajeito-btn">Vincular</button>' : ''}
      ${bound && !diff?.isPreloaded && diff ? '<button id="ajeito-variable-unbind" type="button" class="ajeito-btn">Remover vínculo</button>' : ''}
    </div>
    ${bound ? `<p class="ajeito-scope-explanation">Vínculo atual <code>${escapeHtml(bound)}</code></p>` : ''}
    ${choices.length ? `<form id="ajeito-variable-move" class="ajeito-design-form">
      <label class="ajeito-prop"><span class="ajeito-prop-caption">Destino da variável</span>
        <input name="collection" maxlength="48" placeholder="Coleção padrão" class="ajeito-field ajeito-field-input"></label>
      <button type="submit" class="ajeito-btn">Mover variável</button>
    </form>` : ''}
  </div>`);
}

export function bindDesignSystemControls(this: FloatingHUD, b: HudBindContext): void {
  const { el, ctx, isLive, edit } = b;
  const settings = this.designSystem;
  const select = (id: string) => this.hudEl.querySelector<HTMLSelectElement>(`#ajeito-variable-${id}`);
  const refresh = (selector: string) => {
    this.onUpdateOverlay();
    this.refresh();
    this.hudEl.querySelector<HTMLElement>(selector)?.focus();
  };

  this.hudEl.querySelector('#ajeito-variant-owner')?.addEventListener('click', () => {
    const owner = findComponentVariantOwner(el);
    if (isLive() && owner?.isConnected) this.onSelectElement?.(owner);
  });
  for (const field of this.hudEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-ajeito-component-field]')) {
    field.addEventListener('change', () => {
      const key = field.dataset.ajeitoComponentField!;
      const value = field.tagName === 'INPUT' ? (field as HTMLInputElement).checked : field.value || null;
      if (isLive() && this.store.recordComponentChange(el, key, value)) refresh(`[data-ajeito-component-field="${key}"]`);
    });
  }
  for (const form of this.hudEl.querySelectorAll<HTMLFormElement>('[data-ajeito-component-text]')) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const key = form.dataset.ajeitoComponentText!;
      const value = new FormData(form).get('text');
      if (isLive() && typeof value === 'string' && this.store.recordComponentChange(el, key, value)) {
        refresh(`#ajeito-component-text-${key}`);
      }
    });
  }
  for (const key of ['property', 'collection', 'mode'] as const) {
    select(key)?.addEventListener('change', (event) => {
      if (!isLive()) return;
      const value = (event.currentTarget as HTMLSelectElement).value;
      if (key === 'property' && Object.hasOwn(PROPERTIES, value)) {
        settings.property = value as Property;
        settings.collection = '';
      }
      if (key === 'collection') settings.collection = value;
      if (key === 'mode') {
        settings.mode.setMode(value);
        this.store.invalidateComputedStyles();
      }
      settings.token = '';
      refresh(`#ajeito-variable-${key}`);
    });
  }

  const chosen = select('token');
  const bind = this.hudEl.querySelector<HTMLButtonElement>('#ajeito-variable-bind');
  const move = this.hudEl.querySelector<HTMLFormElement>('#ajeito-variable-move');
  const syncButtons = () => {
    if (bind) bind.disabled = !chosen?.value;
    const submit = move?.querySelector('button');
    if (submit) submit.disabled = !chosen?.value;
  };
  chosen?.addEventListener('change', () => {
    if (!isLive()) return;
    settings.token = chosen.value;
    syncButtons();
  });
  syncButtons();

  bind?.addEventListener('click', () => {
    const name = chosen?.value;
    if (!isLive() || !name || !ctx.targets.every((target) => target.isConnected)) return;
    if (!readProjectVariables(ctx.targets, PROPERTIES[settings.property][0]).some((token) => token.name === name)) return;
    this.store.batchLayoutEdit(() => edit(settings.property, `var(${name})`, {
      tokenName: name, exactValueRequested: false, actionType: 'style-changed',
    }));
    refresh('#ajeito-variable-token');
  });
  this.hudEl.querySelector('#ajeito-variable-unbind')?.addEventListener('click', () => {
    if (!isLive()) return;
    const stateTarget = b.stateTargetNow();
    this.store.batchLayoutEdit(() => {
      for (const target of ctx.targets) {
        const change = this.store.getRecordForElement(target)?.cascadeDiffs?.[stateTarget]?.[settings.property];
        if (change && !change.isPreloaded && change.tokenName?.startsWith('--')) {
          this.store.recordStyleChange(target, settings.property, change.before, { stateTarget, actionType: 'style-changed' });
        }
      }
    });
    refresh('#ajeito-variable-token');
  });
  move?.addEventListener('submit', (event) => {
    event.preventDefault();
    const collection = new FormData(move).get('collection');
    if (!isLive() || !chosen?.value || typeof collection !== 'string') return;
    settings.collections.move(chosen.value, collection);
    settings.token = chosen.value;
    settings.collection = settings.collections.collectionFor(chosen.value);
    refresh('#ajeito-variable-collection');
  });
}
