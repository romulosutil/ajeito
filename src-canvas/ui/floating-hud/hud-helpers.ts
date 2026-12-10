/**
 * Ajeito — Floating HUD: helpers puros
 * Escape de HTML, rótulos pt-BR, normalizadores de CSS e item de menu de presets (sem estado).
 */

import { AjeitoIcons } from '../icons';
import type { AccessibilityContrastCheck, ElementModificationRecord, InteractiveStateTarget, StyleChangeOptions } from '../../types/schema';
import type { EditTargetSnapshot } from '../../core/edit-target';

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Variantes de toast aceitas pelo HUD (espelha `AjeitoToastVariant` do shadow host). */
export type HudToastVariant = 'info' | 'success' | 'warning' | 'error';

/** Rótulos curtos (sentence case) dos papéis do Design Atômico. */
export const ROLE_LABELS: Record<string, string> = {
  atom: 'Átomo',
  molecule: 'Molécula',
  organism: 'Organismo',
  page: 'Página',
};

/** Rótulos de escopo (glossário da UI). */
export const SCOPE_LABELS: Record<string, string> = {
  'instance-only': 'Esta tela',
  'component-definition': 'Componente',
  'design-system-and-docs': 'Design system',
};

/**
 * "Lista → Só este" num item de lista: a lista tem precedência sobre as instâncias iguais da página,
 * então "Esta tela" altera só o item escolhido (HUD, contornos e plano não anunciam as outras).
 */
export function isSingleListItem(rec: Pick<ElementModificationRecord, 'listContext'> | null | undefined): boolean {
  const ctx = rec?.listContext;
  return !!ctx && ctx.isLikelyListItem === true && ctx.listScope === 'single-item';
}

export function resolveEffectiveScope(rec: Pick<ElementModificationRecord, 'targetScope' | 'listContext' | 'pageInstances'>): {
  kind: 'single' | 'list' | 'page' | 'component' | 'design-system';
  label: string;
} {
  if (rec.targetScope === 'component-definition') return { kind: 'component', label: 'Componente em todo o produto' };
  if (rec.targetScope === 'design-system-and-docs') return { kind: 'design-system', label: 'Tokens, componente, tela e documentação' };
  if (isSingleListItem(rec)) return { kind: 'single', label: 'Só este item' };
  const list = rec.listContext;
  if (list?.isLikelyListItem && list.siblingCount > 1) return { kind: 'list', label: `${list.siblingCount} itens da lista` };
  const count = rec.pageInstances?.count;
  if (count && count > 1) return { kind: 'page', label: `${count} instâncias iguais nesta tela` };
  return { kind: 'single', label: 'Só este item' };
}

export const FONT_WEIGHT_LABELS: Record<string, string> = {
  '100': 'Fino',
  '200': 'Extraleve',
  '300': 'Leve',
  '400': 'Regular',
  '500': 'Médio',
  '600': 'Semibold',
  '700': 'Negrito',
  '800': 'Extranegrito',
  '900': 'Black',
};

export const CURSOR_LABELS: Record<string, string> = {
  default: 'Padrão',
  auto: 'Automático',
  pointer: 'Mão',
  'not-allowed': 'Bloqueado',
  text: 'Texto',
};

export const TRANSITION_PROP_LABELS: Record<string, string> = {
  none: 'Nenhuma',
  colors: 'Cores',
  all: 'Tudo',
  opacity: 'Opacidade',
  transform: 'Transformação',
};

export const TRANSITION_EASE_LABELS: Record<string, string> = {
  linear: 'Linear',
  'ease-in': 'Entrada',
  'ease-out': 'Saída',
  'ease-in-out': 'Entrada e saída',
  ease: 'Suave',
};

/** Tooltip único do prefixo arrastável (scrubber) dos fields numéricos. */
export const SCRUBBER_HINT = 'Arraste para ajustar · Shift ×10 · Alt precisão';

/** Normaliza `transition-property` computado para uma das chaves de preset. */
export function normalizeTransitionProp(value: string): string {
  const v = String(value || '').trim().toLowerCase();
  if (!v || v === 'none') return 'none';
  if (v === 'all') return 'all';
  if (v === 'opacity') return 'opacity';
  if (v === 'transform') return 'transform';
  if (v.includes('background-color') && v.includes('color')) return 'colors';
  if (v === 'colors') return 'colors';
  return v;
}

/** Converte uma duração CSS (`0.2s`, `200ms`) em milissegundos inteiros. */
export function durationToMs(value: string): number | null {
  const v = String(value || '').split(',')[0].trim().toLowerCase();
  const num = parseFloat(v);
  if (Number.isNaN(num)) return null;
  return Math.round(v.endsWith('ms') ? num : num * 1000);
}

/** Texto curto do badge de contraste: "AA 4.8" / "Falha 3.1". */
export function formatContrastBadgeText(contrast: { wcagLevel: string; contrastRatio: number }): string {
  const level =
    contrast.wcagLevel === 'FAIL' ? 'Falha' : contrast.wcagLevel === 'AA-Large' ? 'AA' : contrast.wcagLevel;
  const ratio = Number(contrast.contrastRatio);
  // Trunca (não arredonda): 4.47 reprovado não pode aparecer como "Falha 4.5"
  return `${level} ${Number.isFinite(ratio) ? (Math.floor(ratio * 10) / 10).toFixed(1) : '—'}`;
}

/** Diagnóstico inline persistente do contraste WCAG (razão, hexes e amostras de gradiente/imagem). */
export function formatContrastDetailsHtml(contrast: AccessibilityContrastCheck): string {
  const levelLabel =
    contrast.wcagLevel === 'FAIL'
      ? 'Reprovado (< 4.5:1)'
      : contrast.wcagLevel === 'AA-Large'
        ? 'AA (texto grande)'
        : contrast.wcagLevel;
  const fg = escapeHtml(String(contrast.foregroundHex || '').toUpperCase());
  const bg = escapeHtml(String(contrast.backgroundHex || '').toUpperCase());
  const ratio = Number.isFinite(Number(contrast.contrastRatio)) ? `${contrast.contrastRatio}:1` : '—';
  let samplesHtml = '';
  if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
    const bgKind = contrast.backgroundType === 'gradient' ? 'Gradiente' : 'Imagem';
    const worstHex = escapeHtml(String(contrast.worstBackgroundHex || contrast.backgroundHex || '').toUpperCase());
    const sampleCount = contrast.sampledBackgrounds?.length || 0;
    samplesHtml = `<div class="ajeito-wcag-details-samples">${bgKind}: mín. ${contrast.minContrastRatio}:1 (${worstHex}) · máx. ${contrast.maxContrastRatio}:1${sampleCount ? ` (${sampleCount} amostras)` : ''}</div>`;
  }
  return `<div class="ajeito-wcag-details-ratio">Contraste ${ratio} · ${escapeHtml(levelLabel)}</div><div class="ajeito-wcag-details-colors">Texto ${fg} · Fundo ${bg}</div>${samplesHtml}`;
}

/** Mensagem curta anunciada no LiveAnnouncer quando o estado de contraste muda. */
export function formatContrastAnnouncement(contrast: AccessibilityContrastCheck): string {
  const ratio = Number.isFinite(Number(contrast.contrastRatio)) ? `${contrast.contrastRatio}:1` : '—';
  if (contrast.wcagLevel === 'FAIL') {
    return `Contraste reprovado: ${ratio}.`;
  }
  return `Contraste aprovado (${contrast.wcagLevel}): ${ratio}.`;
}

/** Resume uma nota de impacto (fiber-inspector) numa linha curta; a nota completa vai para o tooltip. */
export function summarizeImpactNote(note: string): string {
  const text = String(note || '');
  if (/:hover/.test(text)) return 'Tem estilo :hover — revise o contraste.';
  if (/foco|focus/i.test(text)) return 'Tem anel de foco — mantenha-o visível.';
  if (/disabled|desabilitad/i.test(text)) return 'Tem estado desativado — mantenha a opacidade.';
  if (/transi/i.test(text)) return 'Tem transição — a mudança será animada.';
  if (/aberto|expandido/i.test(text)) return 'Tem estado aberto — revise as duas variantes.';
  const first = text.split(/[.(]/)[0].trim();
  if (!first) return 'Revise o impacto nos estados.';
  return first.length > 60 ? `${first.slice(0, 57)}…` : `${first}.`;
}

/**
 * Item do menu de presets. `attrs` carrega os mesmos `data-prop`/`data-transition-*`
 * que os antigos chips usavam, para reaproveitar a mesma lógica de aplicação.
 */
export function renderMenuItem(attrs: string, label: string, isCurrent: boolean, hint = ''): string {
  return `<button type="button" class="ajeito-menu-item${isCurrent ? ' ajeito-menu-item--current' : ''}" role="menuitemradio" aria-checked="${isCurrent ? 'true' : 'false'}" tabindex="-1" ${attrs}><span class="ajeito-menu-item-check" aria-hidden="true">${AjeitoIcons.check(12)}</span><span class="ajeito-menu-item-label">${label}</span>${hint ? `<span class="ajeito-menu-item-hint">${hint}</span>` : ''}</button>`;
}

/** Valor mínimo aceito pelos campos numéricos/scrubbers do HUD (fontSize >= 1px; demais >= 0px). */
export function getScrubberMinValue(cssProp: string): number {
  return cssProp === 'fontSize' ? 1 : 0;
}

/** Contexto compartilhado pelos módulos `bind-*`: o alvo capturado no render e os helpers de gravação. */
export interface HudBindContext {
  el: HTMLElement;
  record: ElementModificationRecord;
  ctx: EditTargetSnapshot;
  /** Painel ainda vigente? Falso = controle órfão (grava no alvo capturado, mas não toca no painel atual). */
  isLive: () => boolean;
  /** Grava `prop` APENAS no snapshot `ctx`. */
  edit: (prop: string, val: string, options?: StyleChangeOptions) => void;
  stateTargetNow: () => InteractiveStateTarget;
}
