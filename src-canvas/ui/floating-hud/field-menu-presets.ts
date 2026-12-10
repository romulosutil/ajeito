/**
 * Ajeito — Floating HUD: presets dos menus
 * Monta o HTML dos menus de presets (gap, padding, peso, tamanho, borda, raio, opacidade, cursor, transição).
 */

import { escapeHtml, renderMenuItem } from './hud-helpers';
import { FONT_FAMILY_DEFAULT_LABEL, FONT_FAMILY_PRESETS } from './font-family';
import type { FloatingHUD } from '../floating-hud';

/** Valores atuais (lidos da cascata) que marcam o item corrente de cada menu. */
export interface FieldMenuCurrentValues {
  currentGap: number;
  currentPadding: number;
  currentFontWeight: string;
  /** Preset Tailwind (`sans`/`serif`/`mono`) da família sobrescrita; `null` = família própria ou sem sobrescrita. */
  currentFontFamilyKey: string | null;
  /** Sem sobrescrita de família: o item "Padrão do elemento" é o corrente. */
  fontFamilyIsDefault: boolean;
  currentFontSize: number;
  currentBorderWidth: number;
  currentRadius: number;
  currentOpacity: string;
  currentCursor: string;
  currentTransProp: string;
  currentTransDurMs: number | null;
  currentTransEase: string;
  hudDockPreset?: 'auto' | 'right' | 'left' | 'bottom';
}

/** Registra em `fieldMenus` o HTML dos presets de cada field (mesmos data-attrs dos antigos chips). */
export function registerFieldMenuPresets(this: FloatingHUD, values: FieldMenuCurrentValues): void {
  const {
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
    hudDockPreset = 'auto',
  } = values;
  this.fieldMenus.set(
    'gap',
    [0, 4, 8, 12, 16, 24, 32]
      .map((v) => renderMenuItem(`data-prop="gap" data-val="${v}px"`, `${v}`, currentGap === v, 'px'))
      .join('')
  );
  this.fieldMenus.set(
    'padding',
    [0, 4, 8, 12, 16, 24, 32]
      .map((v) => renderMenuItem(`data-prop="padding" data-val="${v}px"`, `${v}`, currentPadding === v, 'px'))
      .join('')
  );
  this.fieldMenus.set(
    'fontWeight',
    [
      { val: '400', label: 'Regular' },
      { val: '500', label: 'Médio' },
      { val: '600', label: 'Semibold' },
      { val: '700', label: 'Negrito' },
    ]
      .map((w) => renderMenuItem(`data-prop="fontWeight" data-val="${w.val}"`, w.label, currentFontWeight === w.val, w.val))
      .join('')
  );
  this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(currentFontFamilyKey, fontFamilyIsDefault));
  this.fieldMenus.set(
    'fontSize',
    [12, 14, 16, 18, 20, 24]
      .map((s) => renderMenuItem(`data-prop="fontSize" data-val="${s}px"`, `${s}`, currentFontSize === s, 'px'))
      .join('')
  );
  this.fieldMenus.set(
    'borderWidth',
    [0, 1, 2, 4]
      .map((bw) => renderMenuItem(`data-prop="borderWidth" data-val="${bw}px"`, `${bw}`, currentBorderWidth === bw, 'px'))
      .join('')
  );
  this.fieldMenus.set(
    'borderRadius',
    [0, 4, 8, 12, 16, 9999]
      .map((v) =>
        renderMenuItem(
          `data-prop="borderRadius" data-val="${v}px"`,
          v === 9999 ? 'Total' : `${v}`,
          v === 9999 ? currentRadius >= 9999 : currentRadius === v,
          v === 9999 ? '9999' : 'px'
        )
      )
      .join('')
  );
  this.fieldMenus.set(
    'opacity',
    [
      { val: '1', label: '100' },
      { val: '0.75', label: '75' },
      { val: '0.6', label: '60' },
      { val: '0.5', label: '50' },
      { val: '0.25', label: '25' },
    ]
      .map((op) => renderMenuItem(`data-prop="opacity" data-val="${op.val}"`, op.label, String(currentOpacity) === op.val, '%'))
      .join('')
  );
  this.fieldMenus.set(
    'cursor',
    [
      { val: 'default', label: 'Padrão' },
      { val: 'pointer', label: 'Mão' },
      { val: 'not-allowed', label: 'Bloqueado' },
    ]
      .map((c) => renderMenuItem(`data-prop="cursor" data-val="${c.val}"`, c.label, currentCursor === c.val, c.val))
      .join('')
  );
  this.fieldMenus.set(
    'transitionProperty',
    [
      { val: 'none', label: 'Nenhuma' },
      { val: 'colors', label: 'Cores' },
      { val: 'all', label: 'Tudo' },
      { val: 'opacity', label: 'Opacidade' },
      { val: 'transform', label: 'Transformação' },
    ]
      .map((p) => renderMenuItem(`data-transition-prop="${p.val}"`, p.label, currentTransProp === p.val))
      .join('')
  );
  this.fieldMenus.set(
    'transitionDuration',
    [
      { val: '150ms', ms: 150 },
      { val: '200ms', ms: 200 },
      { val: '300ms', ms: 300 },
      { val: '500ms', ms: 500 },
    ]
      .map((d) => renderMenuItem(`data-transition-duration="${d.val}"`, `${d.ms}`, currentTransDurMs === d.ms, 'ms'))
      .join('')
  );
  this.fieldMenus.set(
    'transitionEase',
    [
      { val: 'linear', label: 'Linear' },
      { val: 'ease-in', label: 'Entrada' },
      { val: 'ease-out', label: 'Saída' },
      { val: 'ease-in-out', label: 'Entrada e saída' },
    ]
      .map((e) => renderMenuItem(`data-transition-ease="${e.val}"`, e.label, currentTransEase === e.val))
      .join('')
  );
  this.fieldMenus.set(
    'hudPosition',
    [
      { val: 'right', label: 'Direita' },
      { val: 'left', label: 'Esquerda' },
      { val: 'bottom', label: 'Inferior' },
      { val: 'auto', label: 'Automático' },
    ]
      .map((pos) => renderMenuItem(`data-hud-position="${pos.val}"`, pos.label, hudDockPreset === pos.val))
      .join('')
  );
}

/**
 * Menu do field Família: "Padrão do elemento" (remove a sobrescrita) + Sans/Serif/Mono do Tailwind.
 * Os presets carregam o valor CSS do stack e a intenção Tailwind (`font-sans`...) nos data-attrs.
 */
export function buildFontFamilyMenuHtml(currentKey: string | null, isDefault: boolean): string {
  const reset = renderMenuItem('data-font-family-reset="true"', FONT_FAMILY_DEFAULT_LABEL, isDefault);
  const presets = FONT_FAMILY_PRESETS.map((p) =>
    renderMenuItem(
      `data-prop="fontFamily" data-val="${escapeHtml(p.value)}" data-tw-intent="${p.intent}"`,
      p.label,
      !isDefault && currentKey === p.key,
      p.intent
    )
  ).join('');
  return reset + presets;
}
