/**
 * Ajeito — Plano de aplicação (montado no cliente, na hora do clique em "Ajeitar código")
 * Resume o `AjeitoPayload` enviado em até 6 itens legíveis: componente, escopo, arquivo:linha, as
 * mudanças ("padding 16→24px, fundo #fff→#111") e quantas instâncias iguais a tela tem. Mostrado no
 * overlay de "aplicando" sem esperar o agente (LLM) responder.
 */

import type { AjeitoPayload, ElementModificationRecord, StyleValueDiff } from '../types/schema';
import { resolveEffectiveScope } from './floating-hud/hud-helpers';
import { escapeHtmlLabel } from './html-escape';

export interface ApplyPlanItem {
  component: string;
  scope: string;
  file: string | null;
  changes: string;
  details?: string[];
}

export interface ApplyPlan {
  items: ApplyPlanItem[];
  /** Itens além dos exibidos ("e mais N"). */
  more: number;
}

/** Máximo de itens exibidos no plano. */
export const APPLY_PLAN_MAX_ITEMS = 6;
const MAX_CHANGES_PER_ITEM = 3;

const PROP_LABELS: Record<string, string> = {
  backgroundColor: 'fundo',
  color: 'cor',
  borderColor: 'cor da borda',
  fontSize: 'fonte',
  fontWeight: 'peso',
  fontFamily: 'família',
  lineHeight: 'entrelinha',
  letterSpacing: 'espaço entre letras',
  borderRadius: 'raio',
  borderWidth: 'borda',
  opacity: 'opacidade',
  width: 'largura',
  height: 'altura',
  textAlign: 'alinhamento',
};

const STATE_LABELS: Record<string, string> = {
  hover: 'hover',
  focus: 'foco',
  active: 'ativo',
  open: 'aberto',
  disabled: 'desativado',
};

const STRUCTURE_LABELS = {
  insert: 'inserir elemento', duplicate: 'duplicar elemento', remove: 'remover elemento',
  wrap: 'envolver em container', move: 'mover elemento',
};

function kebab(prop: string): string {
  return prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
}

/** Valor curto para leitura: `rgb(255, 0, 0)` -> `#ff0000`, espaços colapsados, no máximo 18 caracteres. */
export function compactCssValue(value: unknown): string {
  let v = String(value ?? '').trim().replace(/\s+/g, ' ');
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(v);
  if (rgb) {
    const alpha = rgb[4];
    const a = alpha === undefined ? 1 : alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
    v = `#${toHex(+rgb[1])}${toHex(+rgb[2])}${toHex(+rgb[3])}${a < 1 ? toHex(a * 255) : ''}`;
  }
  if (!v) return '—';
  return v.length > 18 ? `${v.slice(0, 17)}…` : v;
}

function describeDiff(prop: string, diff: StyleValueDiff, statePrefix = ''): string | null {
  if (!diff || diff.isPreloaded) return null;
  const before = String(diff.before ?? '');
  const after = String(diff.after ?? '');
  if (before === after) return null;
  const label = `${statePrefix}${PROP_LABELS[prop] || kebab(prop)}`;
  const px = /^(-?[\d.]+)px$/;
  const b = px.exec(before.trim());
  const a = px.exec(after.trim());
  if (b && a) return `${label} ${b[1]}→${a[1]}px`;
  return `${label} ${compactCssValue(before)}→${compactCssValue(after)}`;
}

/** Resumo curto das mudanças de um registro (no máximo 3, depois "+N"). */
export function summarizeRecordChanges(rec: ElementModificationRecord): string {
  const parts: string[] = [];
  for (const [prop, diff] of Object.entries(rec.styleDiff || {})) {
    const d = describeDiff(prop, diff);
    if (d) parts.push(d);
  }
  for (const [state, branch] of Object.entries(rec.cascadeDiffs || {})) {
    if (state === 'default' || !branch) continue;
    for (const [prop, diff] of Object.entries(branch)) {
      const d = describeDiff(prop, diff as StyleValueDiff, `${STATE_LABELS[state] || state}: `);
      if (d) parts.push(d);
    }
  }
  if (rec.textDiff?.changed) {
    const text = String(rec.textDiff.current || '').trim().replace(/\s+/g, ' ');
    parts.push(`texto "${text.length > 24 ? `${text.slice(0, 23)}…` : text}"`);
  }
  if (rec.layoutAction?.type === 'reorder-in-parent') parts.push('nova ordem');
  for (const action of rec.structureActions || []) parts.push(STRUCTURE_LABELS[action.type]);
  for (const change of rec.componentPropsDiff || []) parts.push(`${change.prop} ${shortComponentValue(change.before)}→${shortComponentValue(change.after)}`);
  if (parts.length === 0) return 'ajustes visuais';
  const shown = parts.slice(0, MAX_CHANGES_PER_ITEM).join(', ');
  return parts.length > MAX_CHANGES_PER_ITEM ? `${shown} +${parts.length - MAX_CHANGES_PER_ITEM}` : shown;
}

function componentValue(value: string | boolean | null): string {
  if (value === null) return 'padrão';
  if (typeof value === 'boolean') return value ? 'sim' : 'não';
  return value || 'vazio';
}

function shortComponentValue(value: string | boolean | null): string {
  const label = componentValue(value).replace(/\s+/g, ' ');
  return label.length > 24 ? `${label.slice(0, 23)}…` : label;
}

function shortFile(rec: ElementModificationRecord): string | null {
  const frame = rec.componentStack && rec.componentStack[0];
  if (!frame || !frame.fileName) return null;
  const base = String(frame.fileName).split(/[\\/]/).pop() || String(frame.fileName);
  return frame.lineNumber ? `${base}:${frame.lineNumber}` : base;
}

/** Monta o plano a partir do payload enviado (sem DOM, sem rede). */
export function buildApplyPlan(payload: Pick<AjeitoPayload, 'modifications'> | null | undefined, expanded = false): ApplyPlan {
  const mods = Array.isArray(payload?.modifications) ? payload!.modifications : [];
  const items = (expanded ? mods : mods.slice(0, APPLY_PLAN_MAX_ITEMS)).map((rec): ApplyPlanItem => {
    const frame = rec.componentStack && rec.componentStack[0];
    return {
      component: (frame && frame.componentName) || `<${rec.tagName || 'elemento'}>`,
      scope: resolveEffectiveScope(rec).label,
      file: shortFile(rec),
      changes: summarizeRecordChanges(rec),
      ...(expanded ? { details: describeReviewDetails(rec) } : {}),
    };
  });
  return { items, more: Math.max(0, mods.length - items.length) };
}

function describeReviewDetails(rec: ElementModificationRecord): string[] {
  const details: string[] = [];
  const branches = { ...rec.cascadeDiffs, default: rec.styleDiff };
  for (const [state, diffs] of Object.entries(branches)) {
    for (const [prop, diff] of Object.entries(diffs || {})) {
      if (!diff || diff.isPreloaded || diff.before === diff.after) continue;
      details.push(`${STATE_LABELS[state] || (state === 'default' ? 'Padrão' : state)} · ${PROP_LABELS[prop] || kebab(prop)} · ${diff.before || '—'} → ${diff.after || '—'}`);
    }
  }
  if (rec.textDiff?.changed) details.push(`Padrão · texto · ${rec.textDiff.original} → ${rec.textDiff.current}`);
  for (const change of rec.componentPropsDiff || []) {
    details.push(`Componente · ${change.prop} · ${componentValue(change.before)} → ${componentValue(change.after)}`);
  }
  if (rec.layoutAction) details.push(`Padrão · posição · ${rec.layoutAction.previousIndex + 1} → ${rec.layoutAction.newIndex + 1}`);
  for (const action of rec.structureActions || []) {
    const target = action.targets.join(', ') || (action.tag ? `<${action.tag}>` : '');
    details.push([STRUCTURE_LABELS[action.type], target, action.parent, action.before && `antes de ${action.before}`, action.text]
      .filter(Boolean).join(' · '));
  }
  if (rec.accessibilityCheck?.wcagLevel === 'FAIL') details.push(`Contraste abaixo de AA (${rec.accessibilityCheck.contrastRatio}:1)`);
  if (rec.boundaryContext?.warning) details.push(rec.boundaryContext.warning);
  for (const dimension of [rec.geometryDiff?.width, rec.geometryDiff?.height]) {
    const warning = dimension?.responsiveGuard?.warningNote;
    if (warning) details.push(warning);
  }
  return details;
}

/** HTML do plano (tudo escapado: nomes de componente e arquivos vêm da página do usuário). */
export function renderApplyPlanHtml(plan: ApplyPlan): string {
  if (!plan.items.length) return '';
  const lis = plan.items
    .map((it) => {
      const meta = [it.scope, it.file].filter(Boolean).map((m) => escapeHtmlLabel(m)).join(' · ');
      return `<li class="ajeito-apply-plan-item"><div class="ajeito-apply-plan-head"><span class="ajeito-apply-plan-name">${escapeHtmlLabel(
        it.component
      )}</span><span class="ajeito-apply-plan-meta">${meta}</span></div><div class="ajeito-apply-plan-changes">${escapeHtmlLabel(
        it.changes
      )}</div>${it.details?.length ? `<details><summary>Ver mudanças</summary><ul>${it.details.map((detail) => `<li>${escapeHtmlLabel(detail)}</li>`).join('')}</ul></details>` : ''}</li>`;
    })
    .join('');
  const more = plan.more > 0 ? `<li class="ajeito-apply-plan-more">e mais ${plan.more}</li>` : '';
  return lis + more;
}
