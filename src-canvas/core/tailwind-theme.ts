/**
 * Ajeito — Tema do Tailwind do projeto-alvo (`src-canvas/core/tailwind-theme.ts`)
 * O canvas roda no navegador e não lê arquivos; as cores custom do projeto chegam por dois caminhos:
 * - Tailwind v4: variáveis `--color-*` declaradas em `@theme`/`:root`, lidas do CSS da própria página
 *   (`document.styleSheets` same-origin + `getComputedStyle(document.documentElement)`).
 * - Tailwind v3: `tailwind.config.{js,cjs,mjs,ts}`, lido pelo servidor local (`GET /tailwind-theme`).
 * Ambos alimentam o registro de `tailwind-colors.ts`; a falha de qualquer um é silenciosa e nunca
 * bloqueia a UI.
 */

import { setCustomTailwindColors } from './tailwind-colors';

const THEME_COLOR_PREFIX = '--color-';
const THEME_MAX_COLORS = 3000;
const THEME_MAX_RULE_DEPTH = 8;

/**
 * Lê as variáveis `--color-*` do tema v4: os NOMES vêm das regras `:root`/`:host`/`html` das folhas
 * same-origin (inclusive dentro de `@layer`/`@media`/`@supports`); os VALORES vêm do computed do
 * `<html>`, que já resolve `var()`/`calc()` (com a declaração crua como reserva). Folhas cross-origin
 * (CORS) são ignoradas. Devolve `{ 'brand-500': 'oklch(...)' }` (sem o prefixo `--color-`).
 */
/** Regra CSS como o Ajeito a lê (estilo/seletor/aninhadas): `CSSRule` não tipa essas chaves por subtipo. */
interface ThemeRuleLike {
  style?: CSSStyleDeclaration;
  selectorText?: string;
  cssRules?: ArrayLike<ThemeRuleLike>;
}

export function readTailwindV4ThemeColors(
  doc: Document | null | undefined,
  win: Pick<Window, 'getComputedStyle'> | null | undefined
): Record<string, string> {
  const raw: Record<string, string> = {};
  if (!doc || !doc.documentElement) return {};

  const isRootSelector = (selectorText: string): boolean =>
    selectorText.split(',').some((part) => /^(?::root|:host|html)$/.test(part.trim()));

  const visit = (rules: ArrayLike<ThemeRuleLike> | null | undefined, depth: number): void => {
    if (!rules || depth > THEME_MAX_RULE_DEPTH) return;
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (!rule) continue;
      if (rule.style && typeof rule.selectorText === 'string') {
        if (isRootSelector(rule.selectorText)) {
          for (let k = 0; k < rule.style.length; k++) {
            const prop = rule.style[k];
            if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX)) {
              raw[prop] = String(rule.style.getPropertyValue(prop) || '').trim();
            }
          }
        }
        if (rule.cssRules) visit(rule.cssRules, depth + 1); // CSS aninhado
      } else if (rule.cssRules) {
        visit(rule.cssRules, depth + 1); // @layer, @media, @supports
      }
    }
  };

  const sheets = doc.styleSheets;
  for (let i = 0; sheets && i < sheets.length; i++) {
    let rules: ArrayLike<ThemeRuleLike> | null = null;
    try {
      rules = sheets[i].cssRules as unknown as ArrayLike<ThemeRuleLike>; // lança SecurityError em folha cross-origin
    } catch {
      continue;
    }
    visit(rules, 0);
  }

  let computed: CSSStyleDeclaration | null = null;
  try {
    computed = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(doc.documentElement) : null;
  } catch {}

  // Navegadores que listam custom properties no computed (Firefox) revelam também as declaradas fora
  // das folhas legíveis (folha cross-origin, style inline do <html>)
  if (computed && typeof computed.length === 'number') {
    for (let i = 0; i < computed.length; i++) {
      const prop = computed[i];
      if (typeof prop === 'string' && prop.startsWith(THEME_COLOR_PREFIX) && !(prop in raw)) raw[prop] = '';
    }
  }

  const out: Record<string, string> = {};
  let count = 0;
  for (const prop of Object.keys(raw)) {
    if (++count > THEME_MAX_COLORS) break;
    let value = '';
    try {
      value = computed ? String(computed.getPropertyValue(prop) || '').trim() : '';
    } catch {}
    value = value || raw[prop];
    const name = prop.slice(THEME_COLOR_PREFIX.length);
    if (name && value) out[name] = value;
  }
  return out;
}

/** Lê o tema v4 da página e o registra como fonte `'css'`. True se o registro mudou. */
export function loadTailwindV4ThemeColors(
  doc: Document | null | undefined,
  win: Pick<Window, 'getComputedStyle'> | null | undefined
): boolean {
  try {
    return setCustomTailwindColors('css', readTailwindV4ThemeColors(doc, win));
  } catch {
    return false;
  }
}

/**
 * Busca `GET <serverUrl>/tailwind-theme` (cores do tailwind.config v3) e registra a fonte `'config'`.
 * Falha de rede, resposta inválida ou timeout: silêncio (devolve false). Não lança nunca.
 */
export async function loadServerTailwindTheme(
  serverUrl: string,
  fetchImpl?: typeof fetch,
  timeoutMs = 3000
): Promise<boolean> {
  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch || !serverUrl) return false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (controller) timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await doFetch(`${serverUrl}/tailwind-theme`, controller ? { signal: controller.signal } : undefined);
    if (!res || !res.ok) return false;
    const data = await res.json();
    if (!data || typeof data.colors !== 'object' || data.colors === null) return false;
    return setCustomTailwindColors('config', data.colors);
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
