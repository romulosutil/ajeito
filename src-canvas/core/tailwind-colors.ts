/**
 * Ajeito — Cores Tailwind/CSS (módulo PURO)
 * Paleta oficial do Tailwind, resolução de tokens (`slate-700/50`), parser de cores CSS com alfa
 * (rgb/hsl/hex/oklab/oklch/lab/lch/color()/color-mix()), composição de camadas translúcidas e
 * montagem das regras da folha de preview dos estados.
 *
 * Sem imports, sem enums e sem parameter properties: os testes transpilam este arquivo com o
 * `stripTypes` do bundler e o executam isolado (tests/tailwind-colors.test.mjs).
 */

export const TAILWIND_PALETTE: Record<string, Record<string, string>> = {
  slate: {
    '50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8',
    '500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617',
  },
  gray: {
    '50': '#f9fafb', '100': '#f3f4f6', '200': '#e5e7eb', '300': '#d1d5db', '400': '#9ca3af',
    '500': '#6b7280', '600': '#4b5563', '700': '#374151', '800': '#1f2937', '900': '#111827', '950': '#030712',
  },
  zinc: {
    '50': '#fafafa', '100': '#f4f4f5', '200': '#e4e4e7', '300': '#d4d4d8', '400': '#a1a1aa',
    '500': '#71717a', '600': '#52525b', '700': '#3f3f46', '800': '#27272a', '900': '#18181b', '950': '#09090b',
  },
  neutral: {
    '50': '#fafafa', '100': '#f5f5f5', '200': '#e5e5e5', '300': '#d4d4d4', '400': '#a3a3a3',
    '500': '#737373', '600': '#525252', '700': '#404040', '800': '#262626', '900': '#171717', '950': '#0a0a0a',
  },
  stone: {
    '50': '#fafaf9', '100': '#f5f5f4', '200': '#e7e5e4', '300': '#d6d3d1', '400': '#a8a29e',
    '500': '#78716c', '600': '#57534e', '700': '#44403c', '800': '#292524', '900': '#1c1917', '950': '#0c0a09',
  },
  red: {
    '50': '#fef2f2', '100': '#fee2e2', '200': '#fecaca', '300': '#fca5a5', '400': '#f87171',
    '500': '#ef4444', '600': '#dc2626', '700': '#b91c1c', '800': '#991b1b', '900': '#7f1d1d', '950': '#450a0a',
  },
  orange: {
    '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c',
    '500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12', '950': '#431407',
  },
  amber: {
    '50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d', '400': '#fbbf24',
    '500': '#f59e0b', '600': '#d97706', '700': '#b45309', '800': '#92400e', '900': '#78350f', '950': '#451a03',
  },
  yellow: {
    '50': '#fefce8', '100': '#fef9c3', '200': '#fef08a', '300': '#fde047', '400': '#facc15',
    '500': '#eab308', '600': '#ca8a04', '700': '#a16207', '800': '#854d0e', '900': '#713f12', '950': '#422006',
  },
  lime: {
    '50': '#f7fee7', '100': '#ecfccb', '200': '#d9f99d', '300': '#bef264', '400': '#a3e635',
    '500': '#84cc16', '600': '#65a30d', '700': '#4d7c0f', '800': '#3f6212', '900': '#365314', '950': '#1a2e05',
  },
  green: {
    '50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac', '400': '#4ade80',
    '500': '#22c55e', '600': '#16a34a', '700': '#15803d', '800': '#166534', '900': '#14532d', '950': '#052e16',
  },
  emerald: {
    '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399',
    '500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b', '950': '#022c22',
  },
  teal: {
    '50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4', '400': '#2dd4bf',
    '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '800': '#115e59', '900': '#134e4a', '950': '#042f2e',
  },
  cyan: {
    '50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9', '400': '#22d3ee',
    '500': '#06b6d4', '600': '#0891b2', '700': '#0e7490', '800': '#155e75', '900': '#164e63', '950': '#083344',
  },
  sky: {
    '50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8',
    '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e', '950': '#082f49',
  },
  blue: {
    '50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd', '400': '#60a5fa',
    '500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8', '800': '#1e40af', '900': '#1e3a8a', '950': '#172554',
  },
  indigo: {
    '50': '#eef2ff', '100': '#e0e7ff', '200': '#c7d2fe', '300': '#a5b4fc', '400': '#818cf8',
    '500': '#6366f1', '600': '#4f46e5', '700': '#4338ca', '800': '#3730a3', '900': '#312e81', '950': '#1e1b4b',
  },
  violet: {
    '50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa',
    '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95', '950': '#2e1065',
  },
  purple: {
    '50': '#faf5ff', '100': '#f3e8ff', '200': '#e9d5ff', '300': '#d8b4fe', '400': '#c084fc',
    '500': '#a855f7', '600': '#9333ea', '700': '#7e22ce', '800': '#6b21a8', '900': '#581c87', '950': '#3b0764',
  },
  fuchsia: {
    '50': '#fdf4ff', '100': '#fae8ff', '200': '#f5d0fe', '300': '#f0abfc', '400': '#e879f9',
    '500': '#d946ef', '600': '#c026d3', '700': '#a21caf', '800': '#86198f', '900': '#701a75', '950': '#4a044e',
  },
  pink: {
    '50': '#fdf2f8', '100': '#fce7f3', '200': '#fbcfe8', '300': '#f9a8d4', '400': '#f472b6',
    '500': '#ec4899', '600': '#db2777', '700': '#be185d', '800': '#9d174d', '900': '#831843', '950': '#500724',
  },
  rose: {
    '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185',
    '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337', '950': '#4c0519',
  },
};

// ------------------------------------------------------------------------------------------
// Cores do tema do projeto-alvo (tailwind.config v3 via GET /tailwind-theme; `--color-*` do
// @theme/:root no Tailwind v4, lidas do CSS no navegador). Um registro por fonte ('config' e 'css');
// 'css' vence em caso de nome repetido. O tema do projeto é autoritativo: sobrepõe a paleta oficial.
// ------------------------------------------------------------------------------------------

/** Cores válidas por fonte: nome ("brand-500", "primary") -> valor CSS original. */
const TAILWIND_CUSTOM_SOURCES: Record<string, Record<string, string>> = {};
/** Registro resolvido (mescla das fontes): `hex` só existe para cores opacas (#rrggbb minúsculo). */
let TAILWIND_CUSTOM_COLORS: Record<string, { value: string; hex: string | null }> = {};
/** Sobe a cada mudança do registro: invalida o snapshot de classes pré-carregadas dos elementos. */
let TAILWIND_CUSTOM_VERSION = 0;

/** Achata `{ brand: { 500: '#111', DEFAULT: '#222' } }` em `{ 'brand-500': '#111', brand: '#222' }`. */
function tailwindFlattenColorTree(input: unknown, prefix: string, out: Record<string, string>, depth: number): void {
  if (!input || typeof input !== 'object' || Array.isArray(input) || depth > 6) return;
  const tree = input as Record<string, unknown>;
  for (const key of Object.keys(tree)) {
    if (key === '__proto__') continue;
    const v = tree[key];
    const name = key === 'DEFAULT' ? prefix : prefix ? `${prefix}-${key}` : key;
    if (typeof v === 'string') {
      if (name) out[name] = v;
    } else if (v && typeof v === 'object') {
      tailwindFlattenColorTree(v, name, out, depth + 1);
    }
  }
}

function tailwindRebuildCustomColors(): void {
  const merged: Record<string, { value: string; hex: string | null }> = {};
  for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES).sort()) {
    for (const [name, value] of Object.entries(TAILWIND_CUSTOM_SOURCES[source])) {
      const rgba = parseCssColorToRgba(value);
      const toHex = (n: number) => (n < 16 ? '0' : '') + n.toString(16);
      const hex = rgba && rgba[3] >= 1 ? `#${toHex(rgba[0])}${toHex(rgba[1])}${toHex(rgba[2])}` : null;
      merged[name] = { value, hex };
    }
  }
  TAILWIND_CUSTOM_COLORS = merged;
}

/**
 * Registra as cores custom de UMA fonte (`'config'` = tailwind.config via servidor; `'css'` =
 * `--color-*` do navegador), substituindo as dela. Aceita mapa plano ou aninhado. Só entram nomes
 * seguros e valores que o parser de cores entende (var(), `<alpha-value>` e lixo são descartados).
 * Devolve true quando o registro mudou (e então a versão sobe).
 */
export function setCustomTailwindColors(source: string, colors: unknown): boolean {
  const flat: Record<string, string> = {};
  tailwindFlattenColorTree(colors, '', flat, 0);
  const clean: Record<string, string> = {};
  for (const [name, raw] of Object.entries(flat)) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(name)) continue;
    if (/^(?:white|black|transparent|current|currentcolor|inherit)$/i.test(name)) continue;
    const value = String(raw).trim();
    if (!value || value.length > 200 || !parseCssColorToRgba(value)) continue;
    clean[name] = value;
  }
  const previous = TAILWIND_CUSTOM_SOURCES[source] || {};
  if (JSON.stringify(previous) === JSON.stringify(clean)) return false;
  if (Object.keys(clean).length === 0) delete TAILWIND_CUSTOM_SOURCES[source];
  else TAILWIND_CUSTOM_SOURCES[source] = clean;
  tailwindRebuildCustomColors();
  TAILWIND_CUSTOM_VERSION++;
  return true;
}

/** Remove todas as cores custom (todas as fontes). */
export function clearCustomTailwindColors(): void {
  if (Object.keys(TAILWIND_CUSTOM_SOURCES).length === 0) return;
  for (const source of Object.keys(TAILWIND_CUSTOM_SOURCES)) delete TAILWIND_CUSTOM_SOURCES[source];
  tailwindRebuildCustomColors();
  TAILWIND_CUSTOM_VERSION++;
}

export function getTailwindCustomVersion(): number {
  return TAILWIND_CUSTOM_VERSION;
}

/** Cópia do registro: nome -> valor CSS (hex quando opaca). */
export function getCustomTailwindColors(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) out[name] = entry.hex || entry.value;
  return out;
}

export type TailwindColorProperty = 'color' | 'backgroundColor' | 'borderColor';
const TAILWIND_SPECIAL_TOKEN_SEGMENTS = ['selection', 'caret', 'scrollbar', 'placeholder'];
const TAILWIND_PROPERTY_AFFINITY: Record<TailwindColorProperty, string[]> = {
  color: ['text', 'foreground', 'fg', 'ink', 'content', 'heading', 'body'],
  backgroundColor: ['bg', 'background', 'surface', 'page', 'card', 'canvas', 'base'],
  borderColor: ['border', 'line', 'divider', 'outline', 'stroke'],
};
/**
 * Token custom de cor opaca igual a `hex` (ex.: "brand-500"), ou null. Token com segmento (`-._`/camelCase) especial
 * (selection/caret/scrollbar/placeholder) nunca casa: gerava `text-selection-text` num <main>. Com `property` vence a maior
 * afinidade: +2 se um segmento é dela, -1 se é de outra; o último (papel em `card-foreground`) +1/-2. Sem ela, no empate: ordem.
 */
export function findCustomTailwindToken(hex: string, property?: TailwindColorProperty): string | null {
  const target = String(hex || '').trim().toLowerCase();
  if (!target) return null;
  const aff = TAILWIND_PROPERTY_AFFINITY;
  const own = (property && Object.prototype.hasOwnProperty.call(aff, property) && aff[property]) || null;
  const other = (s: string) => Object.values(aff).some((list) => list !== own && list.includes(s));
  let best: string | null = null, bestScore = -Infinity;
  for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
    if (entry.hex !== target) continue;
    const segs = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[-._]+/);
    if (segs.some((s) => TAILWIND_SPECIAL_TOKEN_SEGMENTS.includes(s))) continue;
    if (!own) return name;
    const last = segs[segs.length - 1];
    const score = (segs.some((s) => own.includes(s)) ? 2 : 0) - (segs.some(other) ? 1 : 0) + (own.includes(last) ? 1 : other(last) ? -2 : 0);
    if (score > bestScore) (best = name), (bestScore = score);
  }
  return best;
}

/**
 * Cores custom opacas agrupadas como a paleta oficial (família -> tom -> hex): `brand-500` vira
 * `brand` / `500` e `brand-dark-500` vira `brand-dark` / `500`. Nomes sem hífen (`primary`) ficam
 * de fora (o HUD monta o token como `família-tom`); eles seguem resolvendo e no datalist.
 */
export function getCustomTailwindPalette(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
    const dash = name.lastIndexOf('-');
    if (!entry.hex || dash <= 0 || dash === name.length - 1) continue;
    const family = name.slice(0, dash);
    if (family === '__proto__') continue;
    (out[family] = out[family] || {})[name.slice(dash + 1)] = entry.hex;
  }
  return out;
}

/**
 * Cores custom opacas que NÃO entram em `getCustomTailwindPalette` por não terem família/tom (`primary`,
 * `brand` do `DEFAULT`): nome do token -> hex. O HUD as mostra no grupo "Projeto" (token = o próprio nome,
 * ex.: `bg-primary`).
 */
export function getCustomTailwindFlatColors(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, entry] of Object.entries(TAILWIND_CUSTOM_COLORS)) {
    const dash = name.lastIndexOf('-');
    const inPalette = dash > 0 && dash !== name.length - 1;
    if (!entry.hex || inPalette || name === '__proto__') continue;
    out[name] = entry.hex;
  }
  return out;
}

/**
 * Resolve um token de cor do Tailwind para um valor CSS:
 *   "slate-700"      -> "#334155"
 *   "slate-700/50"   -> "rgba(51, 65, 85, 0.5)"   (sufixo de opacidade /NN, /[.3], /[30%])
 *   "white/10"       -> "rgba(255, 255, 255, 0.1)"
 *   "[#ff0000]"      -> "#ff0000"                 (valor arbitrário: só cores)
 *   "[url(/x.png)]"  -> null                      ([var(--x)], [1.2em] etc. NÃO são cores)
 * Autocontida de propósito: os testes extraem esta função do bundle isoladamente.
 */
export function resolveTailwindColor(name: string): string | null {
  let base = String(name || '').trim();
  if (!base) return null;

  // Sufixo de opacidade fora dos colchetes
  let alpha: number | null = null;
  const suffix = base.match(/^(.*?)\/(\d+(?:\.\d+)?|\[[^\]]*\])$/);
  if (suffix) {
    base = suffix[1];
    const rawAlpha = suffix[2];
    if (rawAlpha.startsWith('[')) {
      const inner = rawAlpha.slice(1, -1).trim();
      const n = parseFloat(inner);
      if (!/^\d*\.?\d+%?$/.test(inner) || Number.isNaN(n)) return null;
      alpha = inner.endsWith('%') ? n / 100 : n;
    } else {
      alpha = parseFloat(rawAlpha) / 100;
    }
    alpha = Math.max(0, Math.min(1, alpha));
  }
  if (!base) return null;

  if (base === 'transparent') return 'transparent';

  let hex: string | null = null; // cor sólida em hex (permite montar rgba com o alfa do sufixo)
  let literal: string | null = null; // valor literal quando não dá para montar rgba direto
  if (base === 'white') {
    hex = '#ffffff';
  } else if (base === 'black') {
    hex = '#000000';
  } else if (base.startsWith('[') && base.endsWith(']')) {
    const raw = base
      .slice(1, -1)
      .trim()
      .replace(/^color:/i, '')
      .trim()
      .replace(/_/g, ' ');
    if (/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw)) {
      hex = raw;
    } else if (/^(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^()]*\)$/i.test(raw)) {
      literal = raw;
    } else if (
      // `bg-[red]` é válido no Tailwind. A tabela é opcional (typeof) porque os testes extraem esta função
      // do bundle isoladamente; sem ela cai em null como antes. `currentcolor`/`inherit` seguem fora (não são cor resolvível).
      typeof CSS_NAMED_COLOR_HEX !== 'undefined' &&
      /^[a-z]+$/i.test(raw) &&
      Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, raw.toLowerCase())
    ) {
      literal = raw.toLowerCase();
    } else if (raw.toLowerCase() === 'transparent') {
      literal = 'transparent';
    } else {
      return null;
    }
  } else {
    // Cor do tema do projeto (tailwind.config / @theme). `typeof`: os testes extraem esta função do
    // bundle isoladamente, sem o registro; nesse caso só a paleta oficial vale.
    const custom =
      typeof TAILWIND_CUSTOM_COLORS !== 'undefined' && Object.prototype.hasOwnProperty.call(TAILWIND_CUSTOM_COLORS, base)
        ? TAILWIND_CUSTOM_COLORS[base]
        : null;
    if (custom) {
      if (custom.hex) hex = custom.hex;
      else literal = custom.value;
    } else {
      const m = base.match(/^([a-z]+)-(\d{2,3})$/);
      if (!m || !Object.prototype.hasOwnProperty.call(TAILWIND_PALETTE, m[1])) return null;
      hex = TAILWIND_PALETTE[m[1]][m[2]] || null;
      if (!hex) return null;
    }
  }

  if (alpha === null || alpha >= 1) return hex || literal;

  const roundedAlpha = Math.round(alpha * 1000) / 1000;
  if (hex) {
    const digits = hex.slice(1);
    const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
  }
  return `color-mix(in srgb, ${literal} ${Math.round(alpha * 10000) / 100}%, transparent)`;
}

// ------------------------------------------------------------------------------------------
// Parser de cores CSS (com alfa) — rgb/hsl/hex/nomes e espaços modernos (oklab/oklch/lab/lch/
// color()/color-mix()), usados pelos computed styles do Tailwind v4.
// ------------------------------------------------------------------------------------------

const CSS_NAMED_COLOR_HEX: Record<string, string> = {
  aliceblue: 'f0f8ff', antiquewhite: 'faebd7', aqua: '00ffff', aquamarine: '7fffd4', azure: 'f0ffff',
  beige: 'f5f5dc', bisque: 'ffe4c4', black: '000000', blanchedalmond: 'ffebcd', blue: '0000ff',
  blueviolet: '8a2be2', brown: 'a52a2a', burlywood: 'deb887', cadetblue: '5f9ea0', chartreuse: '7fff00',
  chocolate: 'd2691e', coral: 'ff7f50', cornflowerblue: '6495ed', cornsilk: 'fff8dc', crimson: 'dc143c',
  cyan: '00ffff', darkblue: '00008b', darkcyan: '008b8b', darkgoldenrod: 'b8860b', darkgray: 'a9a9a9',
  darkgreen: '006400', darkgrey: 'a9a9a9', darkkhaki: 'bdb76b', darkmagenta: '8b008b', darkolivegreen: '556b2f',
  darkorange: 'ff8c00', darkorchid: '9932cc', darkred: '8b0000', darksalmon: 'e9967a', darkseagreen: '8fbc8f',
  darkslateblue: '483d8b', darkslategray: '2f4f4f', darkslategrey: '2f4f4f', darkturquoise: '00ced1',
  darkviolet: '9400d3', deeppink: 'ff1493', deepskyblue: '00bfff', dimgray: '696969', dimgrey: '696969',
  dodgerblue: '1e90ff', firebrick: 'b22222', floralwhite: 'fffaf0', forestgreen: '228b22', fuchsia: 'ff00ff',
  gainsboro: 'dcdcdc', ghostwhite: 'f8f8ff', gold: 'ffd700', goldenrod: 'daa520', gray: '808080',
  green: '008000', greenyellow: 'adff2f', grey: '808080', honeydew: 'f0fff0', hotpink: 'ff69b4',
  indianred: 'cd5c5c', indigo: '4b0082', ivory: 'fffff0', khaki: 'f0e68c', lavender: 'e6e6fa',
  lavenderblush: 'fff0f5', lawngreen: '7cfc00', lemonchiffon: 'fffacd', lightblue: 'add8e6',
  lightcoral: 'f08080', lightcyan: 'e0ffff', lightgoldenrodyellow: 'fafad2', lightgray: 'd3d3d3',
  lightgreen: '90ee90', lightgrey: 'd3d3d3', lightpink: 'ffb6c1', lightsalmon: 'ffa07a',
  lightseagreen: '20b2aa', lightskyblue: '87cefa', lightslategray: '778899', lightslategrey: '778899',
  lightsteelblue: 'b0c4de', lightyellow: 'ffffe0', lime: '00ff00', limegreen: '32cd32', linen: 'faf0e6',
  magenta: 'ff00ff', maroon: '800000', mediumaquamarine: '66cdaa', mediumblue: '0000cd',
  mediumorchid: 'ba55d3', mediumpurple: '9370db', mediumseagreen: '3cb371', mediumslateblue: '7b68ee',
  mediumspringgreen: '00fa9a', mediumturquoise: '48d1cc', mediumvioletred: 'c71585', midnightblue: '191970',
  mintcream: 'f5fffa', mistyrose: 'ffe4e1', moccasin: 'ffe4b5', navajowhite: 'ffdead', navy: '000080',
  oldlace: 'fdf5e6', olive: '808000', olivedrab: '6b8e23', orange: 'ffa500', orangered: 'ff4500',
  orchid: 'da70d6', palegoldenrod: 'eee8aa', palegreen: '98fb98', paleturquoise: 'afeeee',
  palevioletred: 'db7093', papayawhip: 'ffefd5', peachpuff: 'ffdab9', peru: 'cd853f', pink: 'ffc0cb',
  plum: 'dda0dd', powderblue: 'b0e0e6', purple: '800080', rebeccapurple: '663399', red: 'ff0000',
  rosybrown: 'bc8f8f', royalblue: '4169e1', saddlebrown: '8b4513', salmon: 'fa8072', sandybrown: 'f4a460',
  seagreen: '2e8b57', seashell: 'fff5ee', sienna: 'a0522d', silver: 'c0c0c0', skyblue: '87ceeb',
  slateblue: '6a5acd', slategray: '708090', slategrey: '708090', snow: 'fffafa', springgreen: '00ff7f',
  steelblue: '4682b4', tan: 'd2b48c', teal: '008080', thistle: 'd8bfd8', tomato: 'ff6347',
  turquoise: '40e0d0', violet: 'ee82ee', wheat: 'f5deb3', white: 'ffffff', whitesmoke: 'f5f5f5',
  yellow: 'ffff00', yellowgreen: '9acd32',
};

type RgbaTuple = [number, number, number, number];

function cssColorToByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function cssColorClampUnit(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function cssColorHexToRgba(hex: string): RgbaTuple | null {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!m) return null;
  const digits = m[1];
  const full = digits.length <= 4 ? digits.split('').map((c) => c + c).join('') : digits;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
  return [r, g, b, a];
}

function cssColorSrgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function cssColorLinearToSrgb(c: number): number {
  const v = Math.max(0, Math.min(1, c));
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function cssColorLinearToByteTuple(r: number, g: number, b: number): [number, number, number] {
  return [
    cssColorToByte(cssColorLinearToSrgb(r) * 255),
    cssColorToByte(cssColorLinearToSrgb(g) * 255),
    cssColorToByte(cssColorLinearToSrgb(b) * 255),
  ];
}

function cssColorOklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function cssColorLinearToOklab(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function cssColorLabToLinear(L: number, a: number, b: number): [number, number, number] {
  // CIE Lab (D50) -> XYZ D50 -> sRGB linear (matriz Bradford)
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const eps = 216 / 24389;
  const kappa = 24389 / 27;
  const inv = (t: number) => (t * t * t > eps ? t * t * t : (116 * t - 16) / kappa);
  const x = inv(fx) * 0.96422;
  const y = L > kappa * eps ? Math.pow(fy, 3) : L / kappa;
  const z = inv(fz) * 0.82521;
  return [
    3.1338561 * x - 1.6168667 * y - 0.4906146 * z,
    -0.9787684 * x + 1.9161415 * y + 0.033454 * z,
    0.0719453 * x - 0.2289914 * y + 1.4052427 * z,
  ];
}

function cssColorHslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  const hue = (p: number, q: number, t: number) => {
    const tc = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tc < 1 / 6) return p + (q - p) * 6 * tc;
    if (tc < 1 / 2) return q;
    if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    cssColorToByte(hue(p, q, hn + 1 / 3) * 255),
    cssColorToByte(hue(p, q, hn) * 255),
    cssColorToByte(hue(p, q, hn - 1 / 3) * 255),
  ];
}

/** Número CSS com porcentagem opcional (`pctScale` = valor de 100%). `none` = 0. */
function cssColorNumber(token: string | undefined, pctScale: number): number | null {
  if (token === undefined) return null;
  const t = token.trim().toLowerCase();
  if (t === 'none') return 0;
  // Token estrito: número CSS com % opcional. Sufixo lixo ("10px", "10abc", "0.5xyz") invalida.
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/.test(t)) return null;
  const n = parseFloat(t);
  if (Number.isNaN(n)) return null;
  return t.endsWith('%') ? (n / 100) * pctScale : n;
}

function cssColorHue(token: string | undefined): number | null {
  if (token === undefined) return null;
  const t = token.trim().toLowerCase();
  if (t === 'none') return 0;
  // Número CSS + unidade de ângulo opcional (deg/grad/rad/turn); qualquer outro sufixo invalida.
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:deg|grad|rad|turn)?$/.test(t)) return null;
  const n = parseFloat(t);
  if (Number.isNaN(n)) return null;
  if (t.endsWith('turn')) return n * 360;
  if (t.endsWith('grad')) return n * 0.9;
  if (t.endsWith('rad')) return (n * 180) / Math.PI;
  return n;
}

function cssColorAlpha(token: string | undefined): number | null {
  if (token === undefined) return 1;
  const n = cssColorNumber(token, 1);
  return n === null ? null : cssColorClampUnit(n);
}

/** Divide os argumentos de uma função de cor: `a b c / d`, `a, b, c, d` ou `a b c`. */
function cssColorSplitArgs(body: string): { parts: string[]; alpha: string | undefined } {
  const slash = body.lastIndexOf('/');
  if (slash >= 0) {
    // Alfa vazio após "/" fica como '' (inválido em cssColorAlpha), não vira "sem alfa".
    return {
      parts: body.slice(0, slash).split(/[\s,]+/).filter(Boolean),
      alpha: body.slice(slash + 1).trim(),
    };
  }
  const parts = body.split(/[\s,]+/).filter(Boolean);
  // 4º token sem "/" só é alfa na sintaxe legada (separada por vírgulas): `rgb(1 2 3 4)` é inválido.
  if (parts.length === 4 && body.includes(',')) return { parts: parts.slice(0, 3), alpha: parts[3] };
  return { parts, alpha: undefined };
}

/** Quebra por vírgulas no nível superior (ignora vírgulas dentro de parênteses). */
function cssColorSplitTopLevel(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of body) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

function cssColorMix(body: string): RgbaTuple | null {
  const args = cssColorSplitTopLevel(body);
  if (args.length !== 3) return null;
  const spaceMatch = args[0].toLowerCase().match(/^in\s+([a-z0-9-]+)/);
  if (!spaceMatch) return null;
  const space = spaceMatch[1];
  if (space !== 'srgb' && space !== 'srgb-linear' && space !== 'oklab') return null;

  const parsed: Array<{ color: RgbaTuple; pct: number | null }> = [];
  for (const arg of [args[1], args[2]]) {
    let colorText = arg.trim();
    let pct: number | null = null;
    const tail = colorText.match(/\s+(\d+(?:\.\d+)?)%$/);
    const head = colorText.match(/^(\d+(?:\.\d+)?)%\s+/);
    if (tail) {
      pct = parseFloat(tail[1]);
      colorText = colorText.slice(0, tail.index).trim();
    } else if (head) {
      pct = parseFloat(head[1]);
      colorText = colorText.slice(head[0].length).trim();
    }
    const color = parseCssColorToRgba(colorText);
    if (!color) return null;
    parsed.push({ color, pct });
  }

  let p1 = parsed[0].pct;
  let p2 = parsed[1].pct;
  if (p1 === null && p2 === null) {
    p1 = 50;
    p2 = 50;
  } else if (p1 === null) {
    p1 = 100 - (p2 as number);
  } else if (p2 === null) {
    p2 = 100 - p1;
  }
  const sum = p1 + (p2 as number);
  if (sum <= 0) return null;
  const w1 = p1 / sum;
  const w2 = (p2 as number) / sum;
  const alphaScale = Math.min(1, sum / 100);

  const toSpace = (c: RgbaTuple): [number, number, number] => {
    const lin: [number, number, number] = [
      cssColorSrgbToLinear(c[0] / 255),
      cssColorSrgbToLinear(c[1] / 255),
      cssColorSrgbToLinear(c[2] / 255),
    ];
    if (space === 'srgb') return [c[0] / 255, c[1] / 255, c[2] / 255];
    if (space === 'srgb-linear') return lin;
    return cssColorLinearToOklab(lin[0], lin[1], lin[2]);
  };
  const c1 = toSpace(parsed[0].color);
  const c2 = toSpace(parsed[1].color);
  const a1 = parsed[0].color[3] * w1;
  const a2 = parsed[1].color[3] * w2;
  const alpha = a1 + a2;
  if (alpha <= 0) return [0, 0, 0, 0];
  const mix = [0, 1, 2].map((i) => (c1[i] * a1 + c2[i] * a2) / alpha);

  let rgb: [number, number, number];
  if (space === 'srgb') {
    rgb = [cssColorToByte(mix[0] * 255), cssColorToByte(mix[1] * 255), cssColorToByte(mix[2] * 255)];
  } else if (space === 'srgb-linear') {
    rgb = cssColorLinearToByteTuple(mix[0], mix[1], mix[2]);
  } else {
    const lin = cssColorOklabToLinear(mix[0], mix[1], mix[2]);
    rgb = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
  }
  return [rgb[0], rgb[1], rgb[2], cssColorClampUnit(alpha * alphaScale)];
}

/**
 * Lê uma cor CSS e devolve `[r, g, b, a]` (r/g/b 0-255 inteiros, a 0-1), ou null se não for uma
 * cor suportada. Suporta: nomes CSS, #hex 3/4/6/8, rgb()/rgba(), hsl()/hsla(), oklab(), oklch(),
 * lab(), lch(), color(srgb|srgb-linear|display-p3) e color-mix(in srgb|srgb-linear|oklab, ...).
 */
export function parseCssColorToRgba(cssColor: string | null | undefined): RgbaTuple | null {
  if (!cssColor) return null;
  const s = String(cssColor).trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return [0, 0, 0, 0];
  if (s.startsWith('#')) return cssColorHexToRgba(s);
  if (Object.prototype.hasOwnProperty.call(CSS_NAMED_COLOR_HEX, s)) {
    return cssColorHexToRgba(`#${CSS_NAMED_COLOR_HEX[s]}`);
  }

  const fn = s.match(/^([a-z-]+)\(([\s\S]*)\)$/);
  if (!fn) return null;
  const name = fn[1];
  const body = fn[2].trim();
  if (name === 'color-mix') return cssColorMix(body);
  if (body.includes('(')) return null;

  // color(<espaço> c1 c2 c3 [/ a]) tem 4 tokens antes do alfa: não pode usar a forma legada com vírgulas
  const { parts, alpha: alphaToken } =
    name === 'color'
      ? {
          parts: (body.split('/')[0] || '').split(/\s+/).filter(Boolean),
          alpha: body.includes('/') ? body.slice(body.lastIndexOf('/') + 1).trim() : undefined,
        }
      : cssColorSplitArgs(body);
  const a = cssColorAlpha(alphaToken);
  if (a === null) return null;

  if (name === 'rgb' || name === 'rgba') {
    if (parts.length !== 3) return null;
    const ch = parts.map((p) => cssColorNumber(p, 255));
    if (ch.some((v) => v === null)) return null;
    return [cssColorToByte(ch[0] as number), cssColorToByte(ch[1] as number), cssColorToByte(ch[2] as number), a];
  }

  if (name === 'hsl' || name === 'hsla') {
    if (parts.length !== 3) return null;
    const h = cssColorHue(parts[0]);
    const sat = cssColorNumber(parts[1], 100);
    const light = cssColorNumber(parts[2], 100);
    if (h === null || sat === null || light === null) return null;
    const [r, g, b] = cssColorHslToRgb(h, cssColorClampUnit(sat / 100), cssColorClampUnit(light / 100));
    return [r, g, b, a];
  }

  if (name === 'oklab' || name === 'oklch') {
    if (parts.length !== 3) return null;
    const L = cssColorNumber(parts[0], 1);
    if (L === null) return null;
    let A: number | null;
    let B: number | null;
    if (name === 'oklab') {
      A = cssColorNumber(parts[1], 0.4);
      B = cssColorNumber(parts[2], 0.4);
    } else {
      const C = cssColorNumber(parts[1], 0.4);
      const H = cssColorHue(parts[2]);
      if (C === null || H === null) return null;
      A = C * Math.cos((H * Math.PI) / 180);
      B = C * Math.sin((H * Math.PI) / 180);
    }
    if (A === null || B === null) return null;
    const lin = cssColorOklabToLinear(L, A, B);
    const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
    return [r, g, b, a];
  }

  if (name === 'lab' || name === 'lch') {
    if (parts.length !== 3) return null;
    const L = cssColorNumber(parts[0], 100);
    if (L === null) return null;
    let A: number | null;
    let B: number | null;
    if (name === 'lab') {
      A = cssColorNumber(parts[1], 125);
      B = cssColorNumber(parts[2], 125);
    } else {
      const C = cssColorNumber(parts[1], 150);
      const H = cssColorHue(parts[2]);
      if (C === null || H === null) return null;
      A = C * Math.cos((H * Math.PI) / 180);
      B = C * Math.sin((H * Math.PI) / 180);
    }
    if (A === null || B === null) return null;
    const lin = cssColorLabToLinear(L, A, B);
    const [r, g, b] = cssColorLinearToByteTuple(lin[0], lin[1], lin[2]);
    return [r, g, b, a];
  }

  if (name === 'color') {
    const space = parts[0];
    if (parts.length !== 4) return null;
    const c = [1, 2, 3].map((i) => cssColorNumber(parts[i], 1));
    if (c.some((v) => v === null)) return null;
    const [c0, c1, c2] = c as number[];
    if (space === 'srgb') {
      return [
        cssColorToByte(c0 * 255),
        cssColorToByte(c1 * 255),
        cssColorToByte(c2 * 255),
        a,
      ];
    }
    if (space === 'srgb-linear') {
      const [r, g, b] = cssColorLinearToByteTuple(c0, c1, c2);
      return [r, g, b, a];
    }
    if (space === 'display-p3') {
      const lr = cssColorSrgbToLinear(c0);
      const lg = cssColorSrgbToLinear(c1);
      const lb = cssColorSrgbToLinear(c2);
      const [r, g, b] = cssColorLinearToByteTuple(
        1.2249401 * lr - 0.2249404 * lg,
        -0.0420569 * lr + 1.0420571 * lg,
        -0.0196376 * lr - 0.0786361 * lg + 1.0982735 * lb
      );
      return [r, g, b, a];
    }
    return null;
  }

  return null;
}

/**
 * Contrato legado: `[r, g, b]` ou null. Com `ignoreTransparent`, cores quase transparentes
 * (alfa < 0.1) viram null e as demais voltam SEM compor; sem a flag, cores translúcidas são
 * compostas sobre o branco do canvas do navegador.
 */
export function parseCssColorToRgb(
  cssColor: string | null | undefined,
  ignoreTransparent = false
): [number, number, number] | null {
  const c = parseCssColorToRgba(cssColor);
  if (!c) return null;
  const [r, g, b, a] = c;
  if (ignoreTransparent) {
    return a < 0.1 ? null : [r, g, b];
  }
  if (a >= 1) return [r, g, b];
  return [
    Math.round(r * a + 255 * (1 - a)),
    Math.round(g * a + 255 * (1 - a)),
    Math.round(b * a + 255 * (1 - a)),
  ];
}

/**
 * Alpha blending "source-over" de camadas de cor, da MAIS PRÓXIMA (topo) para a mais distante,
 * sobre o branco do canvas do navegador. Lista vazia => null (nenhuma cor visível).
 */
export function compositeLayers(layers: Array<[number, number, number, number]>): [number, number, number] | null {
  if (!layers || layers.length === 0) return null;
  let out: [number, number, number] = [255, 255, 255];
  for (let i = layers.length - 1; i >= 0; i--) {
    const [r, g, b, alpha] = layers[i];
    // Alfa NaN/ausente => camada ignorada (a=0); senão NaN contaminaria todos os canais.
    const numeric = Number(alpha);
    const a = Number.isNaN(numeric) ? 0 : Math.max(0, Math.min(1, numeric));
    out = [
      Math.round(r * a + out[0] * (1 - a)),
      Math.round(g * a + out[1] * (1 - a)),
      Math.round(b * a + out[2] * (1 - a)),
    ];
  }
  return out;
}

type PreviewDiff = { after: string; tailwindIntent?: string };
type PreviewBranch = Record<string, PreviewDiff> | undefined;
export const isSafeAjeitoId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id);

/**
 * Monta as regras CSS (folha `#ajeito-preview-sheet`) que simulam :hover/:focus/:active/:disabled
 * do elemento `id`.
 * - Fora da edição (`isEditing` falso): TODAS as regras, para os estados reais continuarem
 *   funcionando na página.
 * - Em edição (elemento tem data-ajeito-state-target / data-ajeito-editing-base): só as regras do
 *   estado da aba ativa. As demais, com `!important`, venceriam o inline do preview e mostrariam
 *   o valor de outro estado.
 * `toValue` converte tokens internos em CSS válido (ex.: transitionProperty "colors").
 */
export function buildPreviewCss(
  record: { cascadeDiffs?: Record<string, PreviewBranch> },
  id: string,
  activeTarget: string,
  isEditing: boolean,
  toValue: (prop: string, diff: PreviewDiff) => string = (_prop, diff) => (diff && diff.after) || ''
): string {
  if (!isSafeAjeitoId(id)) return '';
  const diffs = record && record.cascadeDiffs ? record.cascadeDiffs : {};
  // Valor seguro para uma declaração: ';', '{' e '}' só valem DENTRO de aspas/parênteses (ex.: url(data:...;base64,...));
  // aspas/parênteses desbalanceados são rejeitados. Evita `red; } body { display: none` escapar da regra.
  const safeValue = (value: string): boolean => {
    let depth = 0;
    let quote = '';
    for (let i = 0; i < value.length; i++) {
      const ch = value[i];
      if (ch === '\\') {
        i++;
        continue;
      }
      if (quote) {
        if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth < 0) return false;
      } else if (ch === '{' || ch === '}') return false;
      else if (ch === ';' && depth === 0) return false;
    }
    return depth === 0 && !quote;
  };
  /** Declarações válidas do ramo (valor vazio/inseguro é pulado) + as props realmente emitidas. */
  const declarations = (branch: Record<string, PreviewDiff>): { css: string; emitted: Record<string, true> } => {
    const emitted: Record<string, true> = {};
    const out: string[] = [];
    for (const [p, d] of Object.entries(branch)) {
      const prop = p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      if (!/^-{0,2}[a-z][a-z0-9-]*$/.test(prop)) continue;
      const value = String(toValue(p, d) ?? '').trim();
      if (!value || !safeValue(value)) continue;
      emitted[p] = true;
      out.push(`${prop}: ${value} !important;`);
    }
    return { css: out.join(' '), emitted };
  };
  // A cor de fundo de um estado precisa cobrir o gradiente/imagem da classe base (vale para todos os estados)
  const withBgImageReset = (branch: Record<string, PreviewDiff>): string | null => {
    const { css, emitted } = declarations(branch);
    if (!css) return null;
    const reset = emitted.backgroundColor && !emitted.backgroundImage ? ' background-image: none !important;' : '';
    return `${css}${reset}`;
  };
  const wanted = (state: string) => !isEditing || activeTarget === state;
  const present = (state: string): Record<string, PreviewDiff> | null => {
    const branch = diffs[state];
    return branch && Object.keys(branch).length > 0 ? branch : null;
  };
  const rules: string[] = [];

  const hover = present('hover');
  const hoverBody = hover && wanted('hover') ? withBgImageReset(hover) : null;
  if (hoverBody) {
    rules.push(`[data-ajeito-id="${id}"]:not([data-ajeito-editing-base="true"]):hover { ${hoverBody} }`);
  }

  const focus = present('focus');
  const focusBody = focus && wanted('focus') ? withBgImageReset(focus) : null;
  if (focusBody) {
    rules.push(`[data-ajeito-id="${id}"]:focus, [data-ajeito-id="${id}"]:focus-visible { ${focusBody} }`);
  }

  const active = present('active');
  const activeBody = active && wanted('active') ? withBgImageReset(active) : null;
  if (activeBody) {
    rules.push(`[data-ajeito-id="${id}"]:active { ${activeBody} }`);
  }

  const disabled = present('disabled');
  const disabledBody = disabled && wanted('disabled') ? withBgImageReset(disabled) : null;
  if (disabledBody) {
    rules.push(
      `[data-ajeito-id="${id}"]:disabled, [data-ajeito-id="${id}"][disabled], [data-ajeito-id="${id}"][aria-disabled="true"], [data-ajeito-id="${id}"][data-disabled] { ${disabledBody} }`
    );
  }

  return rules.join('\n');
}
