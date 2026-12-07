import { normalizeFlexAlignmentValue } from '../../core/session-store/state-preview';
import { escapeHtml } from './hud-helpers';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

const FLEX_ALIGNMENT_OPTIONS = {
  normal: 'Padrão CSS',
  'flex-start': 'Início',
  center: 'Centro',
  'flex-end': 'Fim',
};

const FLEX_DISTRIBUTION_OPTIONS = {
  'space-between': 'Entre itens',
  'space-around': 'Ao redor',
  'space-evenly': 'Por igual',
};

const FLEX_CONTROL_OPTIONS = {
  flexWrap: { nowrap: 'Sem quebra', wrap: 'Quebrar', 'wrap-reverse': 'Quebrar ao contrário' },
  justifyContent: { ...FLEX_ALIGNMENT_OPTIONS, ...FLEX_DISTRIBUTION_OPTIONS },
  alignItems: { ...FLEX_ALIGNMENT_OPTIONS, stretch: 'Esticar', baseline: 'Linha de base' },
  alignContent: { ...FLEX_ALIGNMENT_OPTIONS, ...FLEX_DISTRIBUTION_OPTIONS, stretch: 'Esticar' },
};

type FlexControlProperty = keyof typeof FLEX_CONTROL_OPTIONS;
export const ADVANCED_FLEX_PROPERTIES = Object.keys(FLEX_CONTROL_OPTIONS) as FlexControlProperty[];

function renderFlexSelect(prop: FlexControlProperty, label: string, computedValue: string): string {
  const value = normalizeFlexAlignmentValue(prop, computedValue);
  const options = Object.entries(FLEX_CONTROL_OPTIONS[prop]);
  if (!options.some(([option]) => option === value)) {
    options.unshift([value, value]);
  }
  return `<label class="ajeito-prop" title="${label}">
    <span class="ajeito-prop-caption">${label}</span>
    <select class="ajeito-field ajeito-field--native-select" id="ajeito-flex-${prop}" data-flex-property="${prop}">
      ${options.map(([option, text]) => `<option value="${escapeHtml(option)}"${option === value ? ' selected' : ''}>${escapeHtml(text)}</option>`).join('')}
    </select>
  </label>`;
}

export function renderAdvancedFlexControls(computed: CSSStyleDeclaration | null): string {
  if (!computed) return '';

  const wrap = computed.flexWrap || 'nowrap';
  const crossAxis = computed.flexDirection.startsWith('column') ? 'colunas' : 'linhas';
  return `<div class="ajeito-prop-grid">
    ${renderFlexSelect('flexWrap', 'Quebra', wrap)}
    ${renderFlexSelect('justifyContent', 'Eixo principal', computed.justifyContent || 'normal')}
    ${renderFlexSelect('alignItems', 'Eixo transversal', computed.alignItems || 'normal')}
    ${wrap !== 'nowrap' ? renderFlexSelect('alignContent', `Alinhar ${crossAxis}`, computed.alignContent || 'normal') : ''}
  </div>`;
}

export function bindAdvancedFlexControls(this: FloatingHUD, b: HudBindContext): void {
  for (const prop of ADVANCED_FLEX_PROPERTIES) {
    const select = this.hudEl.querySelector<HTMLSelectElement>(`[data-flex-property="${prop}"]`);
    select?.addEventListener('change', () => {
      if (!Object.hasOwn(FLEX_CONTROL_OPTIONS[prop], select.value)) return;
      b.edit(prop, select.value);
      if (b.isLive()) this.renderContent();
      this.onUpdateOverlay();
    });
  }
}
