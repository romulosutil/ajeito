/**
 * Ajeito — Plano de aplicação (montado no cliente, na hora do clique em "Ajeitar código")
 * Resume o `AjeitoPayload` enviado em até 6 itens legíveis: componente, escopo, arquivo:linha, as
 * mudanças ("padding 16→24px, fundo #fff→#111") e quantas instâncias iguais a tela tem. Mostrado no
 * overlay de "aplicando" sem esperar o agente (LLM) responder.
 */

import type { AjeitoPayload, ElementModificationRecord, StyleValueDiff } from '../types/schema';
import { isSingleListItem, SCOPE_LABELS } from './floating-hud/hud-helpers';
import { escapeHtmlLabel } from './html-escape';

export interface ApplyPlanItem {
  component: string;
  scope: string;
  file: string | null;
  changes: string;
  instances: string | null;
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
  if (parts.length === 0) return 'ajustes visuais';
  const shown = parts.slice(0, MAX_CHANGES_PER_ITEM).join(', ');
  return parts.length > MAX_CHANGES_PER_ITEM ? `${shown} +${parts.length - MAX_CHANGES_PER_ITEM}` : shown;
}

function shortFile(rec: ElementModificationRecord): string | null {
  const frame = rec.componentStack && rec.componentStack[0];
  if (!frame || !frame.fileName) return null;
  const base = String(frame.fileName).split(/[\\/]/).pop() || String(frame.fileName);
  return frame.lineNumber ? `${base}:${frame.lineNumber}` : base;
}

function instancesLabel(rec: ElementModificationRecord): string | null {
  if (rec.targetScope !== 'instance-only' && rec.targetScope !== 'component-definition') return null;
  // "Só este" restringe "Esta tela" ao item escolhido: não anuncia as instâncias iguais.
  if (rec.targetScope === 'instance-only' && isSingleListItem(rec)) return null;
  const n = rec.pageInstances?.count;
  if (typeof n !== 'number' || !(n > 1)) return null;
  return `${n} instâncias iguais`;
}

/** Monta o plano a partir do payload enviado (sem DOM, sem rede). */
export function buildApplyPlan(payload: Pick<AjeitoPayload, 'modifications'> | null | undefined): ApplyPlan {
  const mods = Array.isArray(payload?.modifications) ? payload!.modifications : [];
  const items = mods.slice(0, APPLY_PLAN_MAX_ITEMS).map((rec): ApplyPlanItem => {
    const frame = rec.componentStack && rec.componentStack[0];
    return {
      component: (frame && frame.componentName) || `<${rec.tagName || 'elemento'}>`,
      scope: SCOPE_LABELS[rec.targetScope] || SCOPE_LABELS['instance-only'],
      file: shortFile(rec),
      changes: summarizeRecordChanges(rec),
      instances: instancesLabel(rec),
    };
  });
  return { items, more: Math.max(0, mods.length - items.length) };
}

/** Plano válido vindo do sessionStorage (dados de terceiros: valida formato antes de usar). */
export function sanitizeApplyPlan(raw: unknown): ApplyPlan {
  const plan = raw as Partial<ApplyPlan> | null;
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  const items = Array.isArray(plan?.items)
    ? plan!.items.slice(0, APPLY_PLAN_MAX_ITEMS).map((it) => ({
        component: str(it?.component) || 'elemento',
        scope: str(it?.scope) || SCOPE_LABELS['instance-only'],
        file: str(it?.file),
        changes: str(it?.changes) || 'ajustes visuais',
        instances: str(it?.instances),
      }))
    : [];
  const more = typeof plan?.more === 'number' && plan.more > 0 ? Math.floor(plan.more) : 0;
  return { items, more };
}

/** HTML do plano (tudo escapado: nomes de componente e arquivos vêm da página do usuário). */
export function renderApplyPlanHtml(plan: ApplyPlan): string {
  if (!plan.items.length) return '';
  const lis = plan.items
    .map((it) => {
      const meta = [it.scope, it.file, it.instances].filter(Boolean).map((m) => escapeHtmlLabel(m)).join(' · ');
      return `<li class="ajeito-apply-plan-item"><div class="ajeito-apply-plan-head"><span class="ajeito-apply-plan-name">${escapeHtmlLabel(
        it.component
      )}</span><span class="ajeito-apply-plan-meta">${meta}</span></div><div class="ajeito-apply-plan-changes">${escapeHtmlLabel(
        it.changes
      )}</div></li>`;
    })
    .join('');
  const more = plan.more > 0 ? `<li class="ajeito-apply-plan-more">e mais ${plan.more}</li>` : '';
  return lis + more;
}
