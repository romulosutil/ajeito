import { isEditableTarget } from '../../core/edit-target';
import { escapeHtml } from './hud-helpers';
import type { StyleChangeOptions } from '../../types/schema';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

const DIMENSIONS = ['width', 'height'] as const;
type Dimension = typeof DIMENSIONS[number];
const LIMITS = [
  { prop: 'minWidth', label: 'Largura mínima', initial: 'auto' },
  { prop: 'minHeight', label: 'Altura mínima', initial: 'auto' },
  { prop: 'maxWidth', label: 'Largura máxima', initial: 'none' },
  { prop: 'maxHeight', label: 'Altura máxima', initial: 'none' },
] as const;

const MODES = [
  { key: 'original', label: 'Padrão do elemento' },
  { key: 'fixed', label: 'Fixo' },
  { key: 'hug', label: 'Ajustar ao conteúdo' },
  { key: 'fill', label: 'Preencher espaço' },
] as const;

function flexMainDimension(el: HTMLElement): Dimension | null {
  if (!el.parentElement) return null;
  const parent = window.getComputedStyle(el.parentElement);
  const item = window.getComputedStyle(el);
  if (!['flex', 'inline-flex'].includes(parent.display) || ['absolute', 'fixed'].includes(item.position)) return null;
  const inlineIsWidth = !parent.writingMode || parent.writingMode.startsWith('horizontal');
  return parent.flexDirection.startsWith('row') === inlineIsWidth ? 'width' : 'height';
}

function isFlexFill(hud: FloatingHUD, el: HTMLElement): boolean {
  const record = hud.store.getRecordForElement(el);
  const target = record?.behaviorContext?.activeStateTarget || 'default';
  const basis = record?.cascadeDiffs?.[target]?.flexBasis;
  const grow = record?.cascadeDiffs?.[target]?.flexGrow;
  return Boolean(
    ((basis && !basis.isPreloaded) || (grow && !grow.isPreloaded)) &&
    hud.store.getEffectiveStyle(el, 'flexGrow').value === '1' &&
    hud.store.getEffectiveStyle(el, 'flexBasis').value === '0px'
  );
}

function dimensionMode(hud: FloatingHUD, el: HTMLElement, dimension: Dimension): string {
  if (flexMainDimension(el) === dimension && isFlexFill(hud, el)) return 'fill';
  const record = hud.store.getRecordForElement(el);
  const target = record?.behaviorContext?.activeStateTarget || 'default';
  const stateDiff = record?.cascadeDiffs?.[target]?.[dimension];
  const diff = stateDiff || record?.cascadeDiffs?.default?.[dimension] || record?.styleDiff?.[dimension];
  if (!diff || diff.isPreloaded) return 'original';
  const style = hud.store.getEffectiveStyle(el, dimension);
  const value = style.value;
  if (value === 'fit-content') return 'hug';
  if (value === 'stretch' || value === '100%') return 'fill';
  const explicitFixed = stateDiff && target !== 'default'
    ? stateDiff.exactValueRequested && stateDiff.tailwindIntent?.endsWith(`-[${value}]`)
    : record?.geometryDiff?.[dimension]?.responsiveGuard?.guardType === 'none';
  if (explicitFixed && /^\d+(?:\.\d+)?px$/.test(value)) return 'fixed';
  return 'original';
}

function fixedCssSize(el: HTMLElement, dimension: Dimension, borderBoxSize: number): string {
  const style = window.getComputedStyle(el);
  if (style.boxSizing === 'border-box') return `${borderBoxSize}px`;
  const edges = dimension === 'width' ? ['Left', 'Right'] : ['Top', 'Bottom'];
  const offset = edges.reduce((total, edge) => total
    + (Number.parseFloat(style.getPropertyValue(`padding-${edge.toLowerCase()}`)) || 0)
    + (Number.parseFloat(style.getPropertyValue(`border-${edge.toLowerCase()}-width`)) || 0), 0);
  return `${Number(Math.max(0, borderBoxSize - offset).toFixed(6))}px`;
}

export function renderDimensionControls(this: FloatingHUD, el: HTMLElement): string {
  const rect = el.getBoundingClientRect();
  return `
    <div class="ajeito-prop-grid">${DIMENSIONS.map((dimension) => {
      const label = dimension === 'width' ? 'Largura' : 'Altura';
      const currentMode = dimensionMode(this, el, dimension);
      return `<div class="ajeito-prop">
        <label class="ajeito-prop-caption" for="ajeito-dimension-mode-${dimension}">${label}</label>
        <select class="ajeito-field ajeito-field--native-select" id="ajeito-dimension-mode-${dimension}" data-dimension-mode="${dimension}">
          ${MODES.map(({key, label: name}) => `<option value="${key}"${currentMode === key ? ' selected' : ''}>${name}</option>`).join('')}
        </select>
        <input class="ajeito-field ajeito-field-input" id="ajeito-dimension-${dimension}" aria-label="${label} (px)" data-resize-dimension="${dimension}" type="number" min="0" step="any" value="${Math.round(rect[dimension])}">
      </div>`;
    }).join('')}</div>
    <details id="ajeito-dimension-limits">
      <summary>Limites de tamanho</summary>
      <div class="ajeito-prop-grid">${LIMITS.map(({ prop, label, initial }) => {
        const value = this.store.getEffectiveStyle(el, prop).value;
        return `<label class="ajeito-prop">
          <span class="ajeito-prop-caption">${label}</span>
          <input class="ajeito-field ajeito-field-input" id="ajeito-dimension-${prop}" data-dimension-limit="${prop}" type="text" value="${escapeHtml(value === initial ? '' : value)}" placeholder="${initial === 'auto' ? 'Auto' : 'Sem limite'}">
        </label>`;
      }).join('')}</div>
    </details>`;
}

/** Limites aceitam medidas CSS simples. Um número sem unidade é interpretado em pixels. */
function parseLimit(value: string, initial: string): string | null {
  const input = value.trim().toLowerCase();
  if (!input || input === initial) return initial;
  const parts = /^(\d+(?:\.\d+)?|\.\d+)(px|%|rem|em|ch|vw|vh|vmin|vmax)?$/.exec(input);
  if (!parts || !Number.isFinite(Number(parts[1]))) return null;
  return `${Number(parts[1])}${parts[2] || 'px'}`;
}

export function bindDimensionControls(this: FloatingHUD, b: HudBindContext): void {
  const { el, ctx, isLive } = b;
  const primary = { ...ctx, targets: [el] };
  const fixed: StyleChangeOptions = {
    exactValueRequested: true,
    responsiveGuard: { applied: false, guardType: 'none', breakpointSafe: false },
  };
  const edit = (prop: string, value: string, options?: StyleChangeOptions, refresh = true) => {
    this.applyEdit(primary, prop, value, options);
    if (refresh && isLive()) this.renderContent();
    this.onUpdateOverlay();
  };
  const leaveFlexFill = (dimension: Dimension) => {
    if (flexMainDimension(el) !== dimension || !isFlexFill(this, el)) return;
    this.resetEditToOriginal(primary, 'flexGrow');
    this.resetEditToOriginal(primary, 'flexBasis');
  };
  const refresh = () => {
    if (isLive()) this.renderContent();
    this.onUpdateOverlay();
  };

  for (const dimension of DIMENSIONS) {
    const mode = this.hudEl.querySelector<HTMLSelectElement>(`#ajeito-dimension-mode-${dimension}`);
    const field = this.hudEl.querySelector<HTMLInputElement>(`#ajeito-dimension-${dimension}`);
    if (!mode || !field) continue;
    mode.addEventListener('change', () => {
      if (!isEditableTarget(el)) return;
      const cssSize = fixedCssSize(el, dimension, el.getBoundingClientRect()[dimension]);
      this.store.batchLayoutEdit(() => {
        if (mode.value !== 'fill') leaveFlexFill(dimension);
        switch (mode.value) {
        case 'fixed':
          // A caixa pode já ter esse tamanho exato no CSS do app. A escolha continua ativa para a próxima edição.
          this.applyEdit(primary, dimension, cssSize, fixed);
          break;
        case 'hug':
          this.applyEdit(primary, dimension, 'fit-content');
          break;
        case 'fill':
          if (flexMainDimension(el) === dimension) {
            const flexOptions: StyleChangeOptions = { actionType: 'style-changed', exactValueRequested: true };
            this.applyEdit(primary, 'flexBasis', '0px', flexOptions);
            this.applyEdit(primary, 'flexGrow', '1', flexOptions);
          } else {
            this.applyEdit(primary, dimension, window.CSS?.supports?.(dimension, 'stretch') ? 'stretch' : '100%');
          }
          break;
        default:
          this.resetEditToOriginal(primary, dimension);
        }
      });
      if (mode.value === 'fixed') this.onUpdateOverlay();
      else refresh();
    });

    bindDimensionCommit(field, () => {
      if (!isLive() || field.value === field.defaultValue) return;
      if (field.value === '' || !field.validity.valid) { field.value = field.defaultValue; return; }
      if (mode.value === 'original') {
        field.defaultValue = field.value;
        this.onResizeDimension?.(el, dimension, field.valueAsNumber);
        return;
      }
      const cssSize = fixedCssSize(el, dimension, field.valueAsNumber);
      this.store.batchLayoutEdit(() => {
        leaveFlexFill(dimension);
        this.applyEdit(primary, dimension, cssSize, fixed);
      });
      refresh();
    });
  }

  for (const { prop, initial } of LIMITS) {
    const field = this.hudEl.querySelector<HTMLInputElement>(`#ajeito-dimension-${prop}`);
    if (!field) continue;
    bindDimensionCommit(field, () => {
      if (field.value === field.defaultValue) return;
      const value = parseLimit(field.value, initial);
      if (value === null) { field.value = field.defaultValue; return; }
      edit(prop, value, { actionType: 'style-changed', exactValueRequested: true });
    });
  }
}

function bindDimensionCommit(field: HTMLInputElement, commit: () => void): void {
  field.addEventListener('change', commit);
  field.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    commit();
  });
}
