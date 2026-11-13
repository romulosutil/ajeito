/**
 * Ajeito — Tema de cor ativo da página (`core/color-scheme.ts`).
 *
 * Lacuna coberta: editar uma cor com a página em tema escuro gravava a intenção como BASE
 * (`bg-slate-900`), o que, aplicado no código, sobrescreve o tema claro. Agora:
 *  - o tema ativo é detectado (`html.dark`/`body.dark`, `data-theme|data-mode|data-color-scheme`,
 *    `style.colorScheme` do <html>, e por último `prefers-color-scheme`);
 *  - se o projeto usa a variante `dark:` do Tailwind (há classes `dark:` no DOM), a intenção de cor
 *    editada no escuro recebe o prefixo `dark:` (`dark:bg-slate-900`, `dark:hover:bg-x`);
 *  - o diff ganha `colorScheme: 'dark'` (campo opcional; no tema claro nada muda no payload).
 * Sem dependências de módulo: testável com objetos falsos.
 */

import type { ColorSchemeName } from '../../types/schema';

export interface ColorSchemeDetection {
  scheme: ColorSchemeName;
  source: 'class' | 'attribute' | 'style' | 'media' | 'default';
  /** true se o DOM tem classes com a variante `dark:` (o projeto usa dark mode do Tailwind). */
  usesDarkVariant: boolean;
}

interface ElementLike {
  classList?: { contains(c: string): boolean };
  getAttribute?(name: string): string | null;
  style?: { colorScheme?: string };
}

interface DocLike {
  documentElement?: ElementLike | null;
  body?: ElementLike | null;
  querySelector?(sel: string): unknown;
}

interface WinLike {
  matchMedia?(q: string): { matches: boolean } | null | undefined;
}

const THEME_ATTRS = ['data-theme', 'data-mode', 'data-color-scheme', 'data-bs-theme'];

/** Propriedades de cor em que o tema escuro muda a intenção. Espaçamento/tamanho não dependem do tema. */
const COLOR_PROPERTIES = new Set([
  'color',
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
  'textDecorationColor',
  'caretColor',
  'accentColor',
  'fill',
  'stroke',
]);

export function isColorProperty(cssProperty: string): boolean {
  return COLOR_PROPERTIES.has(cssProperty);
}

function schemeFromToken(value: string | null | undefined): ColorSchemeName | null {
  const v = String(value || '').toLowerCase();
  if (!v) return null;
  const hasDark = /\bdark\b/.test(v);
  const hasLight = /\blight\b/.test(v);
  if (hasDark && hasLight) return null; // "light dark": ambos suportados, não diz qual está ativo
  if (hasDark) return 'dark';
  if (/\blight\b/.test(v)) return 'light';
  return null;
}

/** Detecta o tema ativo. Sinais explícitos do DOM vencem a preferência do sistema. */
export function detectColorScheme(doc: DocLike | undefined, win?: WinLike): ColorSchemeDetection {
  let usesDarkVariant = false;
  try {
    usesDarkVariant = Boolean(doc?.querySelector?.('[class*="dark:"]'));
  } catch {}

  const nodes = [doc?.documentElement, doc?.body].filter(Boolean) as ElementLike[];

  for (const node of nodes) {
    try {
      if (node.classList?.contains('dark')) return { scheme: 'dark', source: 'class', usesDarkVariant };
      if (node.classList?.contains('light')) return { scheme: 'light', source: 'class', usesDarkVariant };
    } catch {}
  }
  for (const node of nodes) {
    for (const attr of THEME_ATTRS) {
      const s = schemeFromToken(node.getAttribute?.(attr));
      if (s) return { scheme: s, source: 'attribute', usesDarkVariant };
    }
  }
  const styleScheme = schemeFromToken(doc?.documentElement?.style?.colorScheme);
  if (styleScheme) {
    return { scheme: styleScheme, source: 'style', usesDarkVariant };
  }
  try {
    if (win?.matchMedia?.('(prefers-color-scheme: dark)')?.matches) {
      return { scheme: 'dark', source: 'media', usesDarkVariant };
    }
  } catch {}
  return { scheme: 'light', source: 'default', usesDarkVariant };
}

/** true se a intenção já carrega a variante `dark:` em qualquer posição das variantes. */
export function hasDarkVariant(intent: string): boolean {
  const parts = String(intent || '').split(':');
  return parts.slice(0, -1).includes('dark');
}

/** Prefixa `dark:` na intenção (antes das demais variantes), sem duplicar. Vazio fica vazio. */
export function withDarkVariant(intent: string): string {
  if (!intent) return intent;
  return hasDarkVariant(intent) ? intent : `dark:${intent}`;
}

/**
 * Decide como gravar uma edição de cor conforme o tema. Devolve `colorScheme` só no escuro (payload do
 * tema claro fica idêntico ao anterior) e a intenção ajustada.
 */
export function resolveSchemeForEdit(
  cssProperty: string,
  intent: string | undefined,
  detection: ColorSchemeDetection
): { colorScheme?: ColorSchemeName; tailwindIntent?: string } {
  if (detection.scheme !== 'dark' || !isColorProperty(cssProperty)) {
    return { tailwindIntent: intent };
  }
  return {
    colorScheme: 'dark',
    tailwindIntent: intent && detection.usesDarkVariant ? withDarkVariant(intent) : intent,
  };
}
