import type { SessionStore } from '../core/session-store';

export const SELECTION_LAYOUT_ACTIONS = [
  ['left', 'Alinhar à esquerda'],
  ['center-x', 'Centralizar horizontalmente'],
  ['right', 'Alinhar à direita'],
  ['top', 'Alinhar ao topo'],
  ['center-y', 'Centralizar verticalmente'],
  ['bottom', 'Alinhar à base'],
  ['space-x', 'Distribuir horizontalmente'],
  ['space-y', 'Distribuir verticalmente'],
] as const;

type Alignment = typeof SELECTION_LAYOUT_ACTIONS[number][0];

function splitTranslate(value: string): string[] {
  return value === 'none' ? [] : value.match(/(?:[^\s(]+\([^)]*\)|[^\s]+)+/g) || [];
}

export function applySmartSelection(store: SessionStore, elements: HTMLElement[], action: Alignment): boolean {
  const targets = elements.filter((el) => el.isConnected && el.getClientRects().length &&
    !elements.some((other) => other !== el && other.contains(el)));
  const spacing = action.startsWith('space-');
  if (targets.length < (spacing ? 3 : 2)) return false;
  const x = ['left', 'right', 'center-x', 'space-x'].includes(action);
  const items = targets.map((el) => {
    const rect = el.getBoundingClientRect();
    const start = x ? rect.left : rect.top;
    const end = x ? rect.right : rect.bottom;
    return { el, start, end, size: end - start, translate: splitTranslate(getComputedStyle(el).translate) };
  }).sort((a, b) => a.start - b.start);
  const min = items[0].start;
  const max = Math.max(...items.map((item) => item.end));
  const trailing = items[items.length - 1].end;
  const gap = (trailing - min - items.reduce((total, item) => total + item.size, 0)) / (items.length - 1);
  let cursor = min;
  store.batchLayoutEdit(() => {
    for (const item of items) {
      const next = spacing ? cursor
        : action.startsWith('center') ? (min + max - item.size) / 2
        : ['right', 'bottom'].includes(action) ? max - item.size : min;
      cursor += item.size + gap;
      const delta = Math.round((next - item.start) * 100) / 100;
      if (!delta) continue;
      const [tx = '0px', ty = '0px', tz] = item.translate;
      const shift = (value: string) => value === '0px' ? `${delta}px` : `calc(${value} + ${delta}px)`;
      store.recordStyleChange(item.el, 'translate', [x ? shift(tx) : tx, x ? ty : shift(ty), tz].filter(Boolean).join(' '), {
        stateTarget: 'default', exactValueRequested: true,
      });
    }
  });
  return true;
}
