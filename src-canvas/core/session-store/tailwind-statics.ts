/**
 * Ajeito — Session Store (camada estática 2/2): paleta/tokens do Tailwind, conversão classe -> CSS,
 * pré-carga das classes existentes e inferência do `tailwindIntent`. Só métodos estáticos.
 */

import type {
  AtomicDesignRole,
  ElementModificationRecord,
  InteractiveStateTarget,
} from '../../types/schema';
import {
  TAILWIND_PALETTE,
  findCustomTailwindToken,
  getCustomTailwindColors,
  getCustomTailwindFlatColors,
  getCustomTailwindPalette,
  resolveTailwindColor,
} from '../tailwind-colors';
import type { TailwindColorProperty } from '../tailwind-colors';
import { SessionStoreContrast } from './contrast';

/**
 * Pilhas padrão de `font-sans` / `font-serif` / `font-mono` (iguais no Tailwind v3 e v4). A
 * comparação ignora aspas, caixa e espaços; `sans` aceita também a pilha sem as fontes de emoji.
 */
const TAILWIND_FONT_STACKS: Record<string, string> = {
  sans: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
};

function tailwindNormalizeFontStack(value: string): string {
  return String(value || '')
    .replace(/["']/g, '')
    .replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** 'sans' | 'serif' | 'mono' quando `value` é exatamente a pilha padrão do Tailwind; senão null. */
function tailwindFontStackKey(value: string): string | null {
  const v = tailwindNormalizeFontStack(value);
  if (!v) return null;
  if (v === 'ui-sans-serif,system-ui,sans-serif') return 'sans';
  for (const key of Object.keys(TAILWIND_FONT_STACKS)) {
    if (tailwindNormalizeFontStack(TAILWIND_FONT_STACKS[key]) === v) return key;
  }
  return null;
}

/** `Open Sans, serif` -> `Open_Sans,serif` (espaço vira `_`, `_` literal vira `\_`, vírgulas sem espaço). */
function tailwindFontArbitrary(value: string): string {
  return String(value || '')
    .trim()
    .replace(/\s*,\s*/g, ',')
    .replace(/_/g, '\\_')
    .replace(/\s+/g, '_');
}

/** Inverso de `tailwindFontArbitrary` (conteúdo de `font-[...]`): `_` vira espaço, `\_` vira `_`. */
function tailwindDecodeArbitrary(inner: string): string {
  return String(inner || '')
    .replace(/\\_/g, '\uE000')
    .replace(/_/g, ' ')
    .replace(/\uE000/g, '_')
    .trim();
}

export class SessionStoreTailwind extends SessionStoreContrast {
  /**
   * Verifica se uma medida em pixels foge do Grid padrão de 4pt/8pt (ex: 13px, 19px).
   */
  public static isNonGridPixelValue(val: string): boolean {
    const match = val.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
    if (!match) return false;
    const num = parseFloat(match[1]);
    if (num === 0 || num === 1 || num === 2) return false;
    return num % 4 !== 0;
  }

  /**
   * Retorna a paleta completa de cores oficiais do Tailwind CSS.
   */
  public static getTailwindPalette(): Record<string, Record<string, string>> {
    const custom = getCustomTailwindPalette();
    if (Object.keys(custom).length === 0) return TAILWIND_PALETTE;
    // Cores do tema do projeto: famílias novas entram depois das oficiais; tons repetidos sobrepõem.
    const merged: Record<string, Record<string, string>> = {};
    for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) merged[family] = { ...shades };
    for (const [family, shades] of Object.entries(custom)) {
      merged[family] = { ...(merged[family] || {}), ...shades };
    }
    return merged;
  }

  /**
   * Cores do tema do projeto (tailwind.config v3 / `--color-*` do Tailwind v4): nome do token -> valor
   * CSS (hex quando opaca). Inclui nomes sem hífen (`primary`), que a grade de famílias não mostra.
   */
  public static getCustomTailwindColors(): Record<string, string> {
    return getCustomTailwindColors();
  }

  /**
   * Cores do tema do projeto sem família/tom (`primary`, `brand`): nome -> hex. Complementa
   * `getTailwindPalette` (que só agrupa `família-tom`); o HUD as lista no grupo "Projeto".
   */
  public static getCustomTailwindFlatColors(): Record<string, string> {
    return getCustomTailwindFlatColors();
  }

  /**
   * Resolve um token de cor do Tailwind (ex: "slate-900", "blue-500", "white") para seu valor hexadecimal.
   */
  public static resolveTailwindColor(name: string): string | null {
    return resolveTailwindColor(name);
  }

  /**
   * Identifica se uma cor hexadecimal corresponde a um token oficial do Tailwind CSS. `property` (opcional)
   * desempata tokens do tema com o mesmo hex pela afinidade do nome (ver `findCustomTailwindToken`); tokens
   * de propósito especial (`selection-*`, `caret`...) nunca casam e caem para a paleta oficial / hex.
   */
  public static findTailwindToken(
    hex: string,
    property?: TailwindColorProperty
  ): { family: string; shade: string; token: string; hex: string } | null {
    if (!hex) return null;
    const lower = hex.toLowerCase().trim();
    if (lower === '#ffffff') return { family: 'base', shade: 'white', token: 'white', hex: '#ffffff' };
    if (lower === '#000000') return { family: 'base', shade: 'black', token: 'black', hex: '#000000' };

    // Tema do projeto primeiro: é autoritativo (um `brand-500` vale mais que um `blue-500` igual)
    const customToken = findCustomTailwindToken(lower, property);
    if (customToken) {
      const dash = customToken.lastIndexOf('-');
      return {
        family: dash > 0 ? customToken.slice(0, dash) : customToken,
        shade: dash > 0 ? customToken.slice(dash + 1) : 'DEFAULT',
        token: customToken,
        hex: lower,
      };
    }

    for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
      for (const [shade, h] of Object.entries(shades)) {
        if (h.toLowerCase() === lower) {
          return { family, shade, token: `${family}-${shade}`, hex: h };
        }
      }
    }
    return null;
  }

  /**
   * Gera o elemento HTML <datalist> com as cores oficiais do Tailwind CSS
   * para ser anexado ao DOM e lido pelo seletor nativo de cor (<input type="color" list="...">).
   */
  public static generateTailwindColorDatalistHtml(id = 'ajeito-tailwind-palette'): string {
    const options: string[] = [
      '<option value="#ffffff">white</option>',
      '<option value="#000000">black</option>',
    ];
    for (const [family, shades] of Object.entries(TAILWIND_PALETTE)) {
      for (const [shade, hex] of Object.entries(shades)) {
        options.push(`<option value="${hex}">${family}-${shade}</option>`);
      }
    }
    // Cores do tema do projeto (nomes e valores já validados em `setCustomTailwindColors`)
    for (const [name, value] of Object.entries(getCustomTailwindColors())) {
      if (/^#[0-9a-f]{6}$/.test(value)) options.push(`<option value="${value}">${name}</option>`);
    }
    return `<datalist id="${id}">${options.join('')}</datalist>`;
  }

  /**
   * Converte uma classe utilitária do Tailwind para propriedades e valores de estilo CSS.
   */
  public static parseTailwindUtility(utility: string): Record<string, string> | null {
    const u = utility.trim();

    // 1. Background color
    if (u.startsWith('bg-')) {
      const col = resolveTailwindColor(u.slice(3));
      if (col) return { backgroundColor: col };
    }

    // 2. Text color e Font size
    if (u.startsWith('text-')) {
      const rest = u.slice(5);
      const fontSizes: Record<string, string> = {
        xs: '12px',
        sm: '14px',
        base: '16px',
        lg: '18px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '30px',
        '4xl': '36px',
      };
      if (fontSizes[rest]) {
        return { fontSize: fontSizes[rest] };
      }
      const sizeArbitrary = rest.match(/^\[(\d+)px\]$/);
      if (sizeArbitrary) {
        return { fontSize: `${sizeArbitrary[1]}px` };
      }
      const col = resolveTailwindColor(rest);
      if (col) return { color: col };
    }

    // 3. Font weight
    if (u.startsWith('font-')) {
      const rest = u.slice(5);
      const weights: Record<string, string> = {
        thin: '100',
        extralight: '200',
        light: '300',
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
        extrabold: '800',
        black: '900',
      };
      if (weights[rest]) return { fontWeight: weights[rest] };
      const arb = rest.match(/^\[(\d+)\]$/);
      if (arb) return { fontWeight: arb[1] };
      const weightHint = rest.match(/^\[weight:(\d+)\]$/);
      if (weightHint) return { fontWeight: weightHint[1] };

      // Família tipográfica: font-sans/serif/mono (pilhas padrão), font-[Inter,sans-serif],
      // font-['Open_Sans'], font-[family-name:var(--x)] e (v4) font-(family-name:--x)
      if (rest === 'sans' || rest === 'serif' || rest === 'mono') {
        return { fontFamily: TAILWIND_FONT_STACKS[rest] };
      }
      const famVar = rest.match(/^\((?:family-name:)?(--[\w-]+)\)$/);
      if (famVar) return { fontFamily: `var(${famVar[1]})` };
      const famArb = rest.match(/^\[([^\]]+)\]$/);
      if (famArb) {
        const hint = famArb[1].match(/^([a-z-]+):(.*)$/);
        // Qualquer outra dica de tipo (weight:, length:...) não é família
        if (hint && hint[1] !== 'family-name' && hint[1] !== 'family') return null;
        const decoded = tailwindDecodeArbitrary(hint ? hint[2] : famArb[1]);
        if (decoded) return { fontFamily: decoded };
      }
    }

    // 4. Border width, color, style
    if (u.startsWith('border-')) {
      const rest = u.slice(7);
      const widths: Record<string, string> = {
        '0': '0px',
        '2': '2px',
        '4': '4px',
        '8': '8px',
      };
      if (widths[rest]) return { borderWidth: widths[rest] };
      const arbWidth = rest.match(/^\[(\d+)px\]$/);
      if (arbWidth) return { borderWidth: `${arbWidth[1]}px` };

      const styles = ['solid', 'dashed', 'dotted', 'double', 'none'];
      if (styles.includes(rest)) return { borderStyle: rest };

      const col = resolveTailwindColor(rest);
      if (col) return { borderColor: col };
    } else if (u === 'border') {
      return { borderWidth: '1px' };
    }

    // 5. Border radius
    if (u.startsWith('rounded-')) {
      const rest = u.slice(8);
      const radii: Record<string, string> = {
        none: '0px',
        sm: '2px',
        md: '6px',
        lg: '8px',
        xl: '12px',
        '2xl': '16px',
        '3xl': '24px',
        full: '9999px',
      };
      if (radii[rest]) return { borderRadius: radii[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { borderRadius: `${arb[1]}px` };
    } else if (u === 'rounded') {
      return { borderRadius: '4px' };
    }

    // 6. Padding
    if (u.startsWith('p-')) {
      const rest = u.slice(2);
      const scale: Record<string, string> = {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
      };
      if (scale[rest]) return { padding: scale[rest], paddingTop: scale[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { padding: `${arb[1]}px`, paddingTop: `${arb[1]}px` };
    }

    // 7. Gap
    if (u.startsWith('gap-')) {
      const rest = u.slice(4);
      const scale: Record<string, string> = {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
      };
      if (scale[rest]) return { gap: scale[rest] };
      const arb = rest.match(/^\[(\d+)px\]$/);
      if (arb) return { gap: `${arb[1]}px` };
    }

    // 8. Opacity
    if (u.startsWith('opacity-')) {
      const rest = u.slice(8);
      const opacities: Record<string, string> = {
        '0': '0',
        '25': '0.25',
        '50': '0.5',
        '60': '0.6',
        '75': '0.75',
        '80': '0.8',
        '100': '1',
      };
      if (opacities[rest]) return { opacity: opacities[rest] };
      const arb = rest.match(/^\[([0-9.]+)\]$/);
      if (arb) return { opacity: arb[1] };
    }

    // 9. Cursor
    if (u.startsWith('cursor-')) {
      const rest = u.slice(7);
      return { cursor: rest };
    }

    // 10. Transitions
    if (u.startsWith('transition-')) {
      const rest = u.slice(11);
      return { transitionProperty: rest };
    } else if (u === 'transition') {
      return { transitionProperty: 'all' };
    }

    if (u.startsWith('duration-')) {
      const rest = u.slice(9);
      if (/^\d+$/.test(rest)) return { transitionDuration: `${rest}ms` };
      const arb = rest.match(/^\[(\d+)ms\]$/);
      if (arb) return { transitionDuration: `${arb[1]}ms` };
    }

    if (u.startsWith('ease-')) {
      const rest = u.slice(5);
      return { transitionTimingFunction: rest === 'in-out' ? 'ease-in-out' : (rest === 'in' ? 'ease-in' : (rest === 'out' ? 'ease-out' : rest)) };
    }

    return null;
  }

  /**
   * Divide uma classe Tailwind em variantes, utilitária e marcador de importância, respeitando
   * colchetes/parênteses (`data-[state=open]:`, `bg-[color:var(--x)]`):
   *   "hover:!p-4"    -> { variants: ['hover'], utility: 'p-4', important: true }   (v3: `!` antes da utilitária)
   *   "bg-red-500!"   -> { variants: [], utility: 'bg-red-500', important: true }   (v4: `!` no fim)
   *   "!bg-red-500"   -> { variants: [], utility: 'bg-red-500', important: true }   (v4 ainda aceita o prefixo)
   */
  public static splitTailwindToken(token: string): { variants: string[]; utility: string; important: boolean } {
    const raw = String(token || '').trim();
    const segments: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === '\\') {
        i++;
      } else if (ch === '[' || ch === '(') {
        depth++;
      } else if ((ch === ']' || ch === ')') && depth > 0) {
        depth--;
      } else if (ch === ':' && depth === 0) {
        segments.push(raw.slice(start, i));
        start = i + 1;
      }
    }
    let utility = raw.slice(start);
    const variants = segments.filter(Boolean);
    let important = false;
    if (utility.startsWith('!')) {
      important = true;
      utility = utility.slice(1);
    }
    if (utility.endsWith('!')) {
      important = true;
      utility = utility.slice(0, -1);
    }
    // `!hover:p-4`: marcador antes das variantes
    if (variants.length > 0 && variants[0].startsWith('!')) {
      important = true;
      variants[0] = variants[0].slice(1);
    }
    return { variants, utility, important };
  }

  /** True quando a intenção/classe (ex.: "hover:!bg-red-500", "bg-red-500!") é marcada como importante. */
  public static isImportantTailwindIntent(intent: string | undefined | null): boolean {
    return intent ? SessionStoreTailwind.splitTailwindToken(intent).important : false;
  }

  /** Marca a utilitária como importante com o `!` do v3 (vale no v3 e no v4): "hover:p-4" -> "hover:!p-4". */
  public static markTailwindImportant(intent: string): string {
    const parts = SessionStoreTailwind.splitTailwindToken(intent);
    if (parts.important) return intent;
    return [...parts.variants, `!${parts.utility}`].join(':');
  }

  /**
   * Pré-carrega classes utilitárias existentes no HTML/JSX do elemento para a estrutura de cascata,
   * indexando estilos da base e de modificadores (:hover, :focus, :active, :disabled, open).
   * - Variantes lidas: hover, focus, focus-visible, focus-within (as três na aba Foco; vale a
   *   precedência da folha do Tailwind: focus-within < focus < focus-visible), active, disabled,
   *   data-[state=open|active] e aria-expanded. Classes com outras variantes (md:, dark:, group-*)
   *   ou combinadas (md:hover:) são ignoradas.
   * - Importância (`!p-4`, `hover:!p-4`, `p-4!`): uma classe importante vence a não importante da
   *   mesma propriedade/estado, independentemente da ordem no atributo.
   * - Nunca sobrescreve um override já gravado (diff não pré-carregado) na mesma propriedade/estado.
   */
  public static preloadExistingClasses(el: HTMLElement, record: ElementModificationRecord): void {
    const rawClass = typeof el.className === 'string' ? el.className : '';
    if (!rawClass.trim()) return;

    record.cascadeDiffs = record.cascadeDiffs || {
      default: {},
      hover: {},
      focus: {},
      active: {},
      open: {},
      disabled: {},
    };

    // Variante -> [aba de estado, precedência dentro da aba]
    const stateVariants: Record<string, [InteractiveStateTarget, number]> = {
      hover: ['hover', 1],
      'focus-within': ['focus', 1],
      focus: ['focus', 2],
      'focus-visible': ['focus', 3],
      active: ['active', 1],
      disabled: ['disabled', 1],
      'data-[state=open]': ['open', 1],
      'data-[state=active]': ['open', 1],
      'aria-expanded': ['open', 1],
    };
    const seen: Record<string, { important: boolean; rank: number }> = {};
    const tokens = rawClass.split(/\s+/).filter(Boolean);

    for (const token of tokens) {
      const parts = SessionStoreTailwind.splitTailwindToken(token);
      if (parts.variants.length > 1) continue;

      let stateTarget: InteractiveStateTarget = 'default';
      let rank = 0;
      if (parts.variants.length === 1) {
        const mapped = Object.prototype.hasOwnProperty.call(stateVariants, parts.variants[0])
          ? stateVariants[parts.variants[0]]
          : null;
        if (!mapped) continue;
        stateTarget = mapped[0];
        rank = mapped[1];
      }

      record.cascadeDiffs[stateTarget] = record.cascadeDiffs[stateTarget] || {};

      const parsed = SessionStoreTailwind.parseTailwindUtility(parts.utility);
      if (parsed) {
        for (const [prop, val] of Object.entries(parsed)) {
          const current = record.cascadeDiffs[stateTarget]![prop];
          if (current && !current.isPreloaded) continue;
          const key = `${stateTarget}|${prop}`;
          const previous = seen[key];
          if (previous && (previous.important ? !parts.important || previous.rank > rank : !parts.important && previous.rank > rank)) {
            continue;
          }
          seen[key] = { important: parts.important, rank };
          record.cascadeDiffs[stateTarget]![prop] = {
            before: val,
            after: val,
            tailwindIntent: token,
            stateTarget: stateTarget !== 'default' ? stateTarget : undefined,
            inheritedFromBase: false,
            isPreloaded: true,
          };
        }
      }
    }
  }

  /**
   * Infere a classe utilitária do Tailwind para valores de espaçamento, borda, dimensões e cores,
   * aplicando o modificador do estado alvo quando aplicável (ex: hover:bg-slate-800)
   * e guards responsivos/grid (ex: col-span-2, col-span-full, min-h-*, w-full max-w-*).
   */
  public static inferTailwindIntent(
    cssProperty: string,
    value: string,
    stateTarget: InteractiveStateTarget = 'default',
    options: {
      atomicRole?: AtomicDesignRole;
      isGrid?: boolean;
      preserveFixedSize?: boolean;
    } = {}
  ): string | undefined {
    let baseIntent: string | undefined;

    if (cssProperty === 'flexWrap' || cssProperty === 'justifyContent' || cssProperty === 'alignItems' || cssProperty === 'alignContent') {
      const flexLayoutIntents = {
        flexWrap: { nowrap: 'flex-nowrap', wrap: 'flex-wrap', 'wrap-reverse': 'flex-wrap-reverse' },
        justifyContent: {
          normal: '[justify-content:normal]',
          'flex-start': 'justify-start',
          center: 'justify-center',
          'flex-end': 'justify-end',
          'space-between': 'justify-between',
          'space-around': 'justify-around',
          'space-evenly': 'justify-evenly',
        },
        alignItems: {
          normal: '[align-items:normal]',
          'flex-start': 'items-start',
          center: 'items-center',
          'flex-end': 'items-end',
          stretch: 'items-stretch',
          baseline: 'items-baseline',
        },
        alignContent: {
          normal: '[align-content:normal]',
          'flex-start': 'content-start',
          center: 'content-center',
          'flex-end': 'content-end',
          'space-between': 'content-between',
          'space-around': 'content-around',
          'space-evenly': 'content-evenly',
          stretch: 'content-stretch',
        },
      };
      const intents: Record<string, string> = flexLayoutIntents[cssProperty];
      const key = value.trim();
      if (Object.hasOwn(intents, key)) baseIntent = intents[key];
    }

    // 1. Suporte a CSS Grid Columns e Rows
    if (cssProperty === 'gridTemplateColumns' || cssProperty === 'gridTemplateRows') {
      const v = value.trim();
      const utility = cssProperty === 'gridTemplateColumns' ? 'grid-cols' : 'grid-rows';
      const tracks = /^repeat\(\s*([1-9]\d*)\s*,\s*minmax\(\s*0\s*,\s*1fr\s*\)\s*\)$/i.exec(v);
      if (tracks) baseIntent = `${utility}-${tracks[1]}`;
      else if (v === 'none' || v === 'subgrid') baseIntent = `${utility}-${v}`;
      else baseIntent = `${utility}-[${v.replace(/_/g, '\\_').replace(/\s+/g, '_')}]`;
    } else if (cssProperty === 'gridColumn') {
      const v = value.trim();
      if (v === '1 / -1' || v === 'full' || v === '1/-1') {
        baseIntent = 'col-span-full';
      } else if (v === 'auto' || v === 'span 1') {
        baseIntent = v === 'auto' ? 'col-auto' : 'col-span-1';
      } else {
        const m = v.match(/^span\s+(\d+)(?:\s*\/\s*span\s+\1)?$/);
        if (m) {
          baseIntent = `col-span-${m[1]}`;
        } else {
          baseIntent = `col-[${v.replace(/\s+/g, '_')}]`;
        }
      }
    } else if (cssProperty === 'gridRow') {
      const v = value.trim();
      if (v === '1 / -1' || v === 'full' || v === '1/-1') {
        baseIntent = 'row-span-full';
      } else if (v === 'auto' || v === 'span 1') {
        baseIntent = v === 'auto' ? 'row-auto' : 'row-span-1';
      } else {
        const m = v.match(/^span\s+(\d+)(?:\s*\/\s*span\s+\1)?$/);
        if (m) {
          baseIntent = `row-span-${m[1]}`;
        } else {
          baseIntent = `row-[${v.replace(/\s+/g, '_')}]`;
        }
      }
    }

    // Suporte a margens auto (ml-auto, mr-auto, mt-auto, mb-auto, mx-auto, m-auto)
    const trimmedVal = value.trim().toLowerCase();
    const dimensionPrefixes: Record<string, string> = {
      width: 'w', height: 'h', minWidth: 'min-w', minHeight: 'min-h', maxWidth: 'max-w', maxHeight: 'max-h',
    };
    const dimensionPrefix = dimensionPrefixes[cssProperty];
    if (dimensionPrefix) {
      const simpleSizing: Record<string, string> = { 'fit-content': 'fit', '100%': 'full' };
      const keywords = ['stretch', 'auto', 'none'];
      if (simpleSizing[trimmedVal]) baseIntent = `${dimensionPrefix}-${simpleSizing[trimmedVal]}`;
      else if (keywords.includes(trimmedVal) || /^\d+(?:\.\d+)?(?:%|rem|em|ch|vw|vh|vmin|vmax)$/.test(trimmedVal)) {
        baseIntent = `${dimensionPrefix}-[${trimmedVal}]`;
      }
    }
    if (!baseIntent && (trimmedVal === 'auto' || trimmedVal === '0 auto')) {
      if (cssProperty === 'marginLeft') baseIntent = 'ml-auto';
      else if (cssProperty === 'marginRight') baseIntent = 'mr-auto';
      else if (cssProperty === 'marginTop') baseIntent = 'mt-auto';
      else if (cssProperty === 'marginBottom') baseIntent = 'mb-auto';
      else if (cssProperty === 'margin') baseIntent = trimmedVal === '0 auto' ? 'mx-auto' : 'm-auto';
    }

    const numMatch = value.trim().match(/^(\d+(?:\.\d+)?)px$/);
    if (!baseIntent && numMatch) {
      const px = parseFloat(numMatch[1]);
      const scaleUnit = px / 4;
      const isScale = Number.isInteger(scaleUnit);

      const prefixMap: Record<string, string> = {
        padding: 'p',
        paddingTop: 'pt',
        paddingRight: 'pr',
        paddingBottom: 'pb',
        paddingLeft: 'pl',
        margin: 'm',
        marginTop: 'mt',
        marginRight: 'mr',
        marginBottom: 'mb',
        marginLeft: 'ml',
        gap: 'gap',
        columnGap: 'gap-x',
        rowGap: 'gap-y',
        ...dimensionPrefixes,
      };

      const cornerPropMap: Record<string, string> = {
        borderTopLeftRadius: 'rounded-tl',
        borderTopRightRadius: 'rounded-tr',
        borderBottomRightRadius: 'rounded-br',
        borderBottomLeftRadius: 'rounded-bl',
      };

      if (cornerPropMap[cssProperty]) {
        const prefix = cornerPropMap[cssProperty];
        const cornerMap: Record<number, string> = {
          0: `${prefix}-none`,
          2: `${prefix}-sm`,
          4: `${prefix}`,
          6: `${prefix}-md`,
          8: `${prefix}-lg`,
          12: `${prefix}-xl`,
          16: `${prefix}-2xl`,
          24: `${prefix}-3xl`,
        };
        if (px >= 9990 || px >= 48) baseIntent = `${prefix}-full`;
        else if (cornerMap[px]) baseIntent = cornerMap[px];
        else baseIntent = `${prefix}-[${px}px]`;
      } else if (cssProperty === 'borderRadius') {
        const radiusMap: Record<number, string> = {
          0: 'rounded-none',
          2: 'rounded-sm',
          4: 'rounded',
          6: 'rounded-md',
          8: 'rounded-lg',
          12: 'rounded-xl',
          16: 'rounded-2xl',
          24: 'rounded-3xl',
        };
        if (px >= 9990) baseIntent = 'rounded-full';
        else if (radiusMap[px]) baseIntent = radiusMap[px];
        else baseIntent = `rounded-[${px}px]`;
      } else if (cssProperty === 'fontSize') {
        const fontMap: Record<number, string> = {
          12: 'text-xs',
          14: 'text-sm',
          16: 'text-base',
          18: 'text-lg',
          20: 'text-xl',
          24: 'text-2xl',
          30: 'text-3xl',
          36: 'text-4xl',
        };
        if (fontMap[px]) baseIntent = fontMap[px];
        else baseIntent = `text-[${px}px]`;
      } else if (cssProperty === 'borderWidth') {
        const borderMap: Record<number, string> = {
          0: 'border-0',
          1: 'border',
          2: 'border-2',
          4: 'border-4',
          8: 'border-8',
        };
        if (borderMap[px]) baseIntent = borderMap[px];
        else baseIntent = `border-[${px}px]`;
      } else if (cssProperty === 'width') {
        // Guard Responsivo: se largura > 340px em não-átomos, recomenda w-full max-w-[...px] para prevenir quebra mobile
        if (options.preserveFixedSize) {
          baseIntent = `w-[${px}px]`;
        } else if (px > 340 && options.atomicRole && options.atomicRole !== 'atom') {
          baseIntent = isScale && scaleUnit > 0 ? `w-full max-w-${scaleUnit}` : `w-full max-w-[${px}px]`;
        } else {
          baseIntent = isScale && scaleUnit > 0 ? `w-${scaleUnit}` : `w-[${px}px]`;
        }
      } else if (cssProperty === 'height') {
        // Guard Responsivo: em moléculas/organismos/páginas, nunca emite h-[...px] rígido que corta conteúdo; usa min-h
        if (options.preserveFixedSize) {
          baseIntent = `h-[${px}px]`;
        } else if (options.atomicRole && options.atomicRole !== 'atom') {
          baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
        } else {
          baseIntent = isScale && scaleUnit > 0 ? `h-${scaleUnit}` : `h-[${px}px]`;
        }
      } else if (cssProperty === 'minHeight') {
        baseIntent = isScale && scaleUnit > 0 ? `min-h-${scaleUnit}` : `min-h-[${px}px]`;
      } else {
        const prefix = prefixMap[cssProperty];
        if (prefix) {
          baseIntent = isScale && scaleUnit > 0 ? `${prefix}-${scaleUnit}` : `${prefix}-[${px}px]`;
        }
      }
    } else if (cssProperty === 'fontWeight') {
      const weightMap: Record<string, string> = {
        '400': 'font-normal',
        '500': 'font-medium',
        '600': 'font-semibold',
        '700': 'font-bold',
        '800': 'font-extrabold',
        normal: 'font-normal',
        medium: 'font-medium',
        semibold: 'font-semibold',
        bold: 'font-bold',
      };
      baseIntent = weightMap[value.toLowerCase()] || `font-[${value}]`;
    } else if (cssProperty === 'fontFamily') {
      // Pilhas padrão -> font-sans/serif/mono; qualquer outra -> font-[<valor>] (espaço vira `_`)
      const stack = value.trim();
      if (stack) {
        const key = tailwindFontStackKey(stack);
        baseIntent = key ? `font-${key}` : `font-[${tailwindFontArbitrary(stack)}]`;
      }
    } else if (cssProperty === 'borderWidth') {
      const borderMap: Record<string, string> = {
        '0': 'border-0',
        '0px': 'border-0',
        '1': 'border',
        '1px': 'border',
        '2': 'border-2',
        '2px': 'border-2',
        '4': 'border-4',
        '4px': 'border-4',
        '8': 'border-8',
        '8px': 'border-8',
      };
      baseIntent = borderMap[value.toLowerCase()] || `border-[${value}]`;
    } else if (cssProperty === 'borderStyle') {
      const styleMap: Record<string, string> = {
        solid: 'border-solid',
        dashed: 'border-dashed',
        dotted: 'border-dotted',
        double: 'border-double',
        none: 'border-none',
      };
      baseIntent = styleMap[value.toLowerCase()] || `border-${value}`;
    } else if (cssProperty === 'borderColor' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'border-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'border-black';
      else baseIntent = `border-[${value}]`;
    } else if (cssProperty === 'backgroundColor' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'bg-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'bg-black';
      else baseIntent = `bg-[${value}]`;
    } else if (cssProperty === 'color' && value.startsWith('#')) {
      if (value.toLowerCase() === '#ffffff') baseIntent = 'text-white';
      else if (value.toLowerCase() === '#000000') baseIntent = 'text-black';
      else baseIntent = `text-[${value}]`;
    } else if (cssProperty === 'overflow') {
      const v = value.trim();
      if (v === 'hidden') baseIntent = 'overflow-hidden';
      else if (v === 'auto') baseIntent = 'overflow-auto';
      else if (v === 'visible') baseIntent = 'overflow-visible';
      else if (v === 'scroll') baseIntent = 'overflow-scroll';
      else if (v === 'clip') baseIntent = 'overflow-clip';
    } else if (cssProperty === 'opacity') {
      const v = parseFloat(value);
      if (v === 0) baseIntent = 'opacity-0';
      else if (v === 0.25) baseIntent = 'opacity-25';
      else if (v === 0.5) baseIntent = 'opacity-50';
      else if (v === 0.6) baseIntent = 'opacity-60';
      else if (v === 0.75) baseIntent = 'opacity-75';
      else if (v === 0.8) baseIntent = 'opacity-80';
      else if (v === 1) baseIntent = 'opacity-100';
      else baseIntent = `opacity-[${value}]`;
    } else if (cssProperty === 'cursor') {
      const v = value.trim().toLowerCase();
      if (v === 'pointer') baseIntent = 'cursor-pointer';
      else if (v === 'not-allowed') baseIntent = 'cursor-not-allowed';
      else if (v === 'default') baseIntent = 'cursor-default';
      else if (v === 'wait') baseIntent = 'cursor-wait';
      else baseIntent = `cursor-${v}`;
    } else if (cssProperty === 'transitionProperty' || cssProperty === 'transition') {
      const v = value.trim().toLowerCase();
      if (v === 'none') baseIntent = 'transition-none';
      else if (v === 'all') baseIntent = 'transition-all';
      else if (v === 'colors' || v.includes('color')) baseIntent = 'transition-colors';
      else if (v === 'opacity') baseIntent = 'transition-opacity';
      else if (v === 'transform') baseIntent = 'transition-transform';
      else if (v === 'shadow' || v.includes('shadow')) baseIntent = 'transition-shadow';
      else baseIntent = 'transition';
    } else if (cssProperty === 'transitionDuration') {
      const v = value.trim();
      const m = v.match(/^(\d+)ms$/);
      const ms = m ? parseInt(m[1], 10) : parseInt(v, 10);
      const durationMap: Record<number, string> = {
        0: 'duration-0',
        75: 'duration-75',
        100: 'duration-100',
        150: 'duration-150',
        200: 'duration-200',
        300: 'duration-300',
        500: 'duration-500',
        700: 'duration-700',
        1000: 'duration-1000',
      };
      baseIntent = durationMap[ms] || `duration-[${v}]`;
    } else if (cssProperty === 'transitionTimingFunction') {
      const v = value.trim().toLowerCase();
      if (v === 'linear') baseIntent = 'ease-linear';
      else if (v === 'ease-in' || v.includes('0.4, 0, 1')) baseIntent = 'ease-in';
      else if (v === 'ease-out' || v.includes('0, 0, 0.2')) baseIntent = 'ease-out';
      else if (v === 'ease-in-out' || v.includes('0.4, 0, 0.2')) baseIntent = 'ease-in-out';
      else baseIntent = `ease-[${value}]`;
    }

    if (!baseIntent) return undefined;

    // Aplica o modificador correspondente ao estado alvo ativo
    if (stateTarget === 'hover') return `hover:${baseIntent}`;
    if (stateTarget === 'focus') return `focus:${baseIntent}`;
    if (stateTarget === 'active') return `active:${baseIntent}`;
    if (stateTarget === 'open') return `data-[state=open]:${baseIntent}`;
    if (stateTarget === 'disabled') return `disabled:${baseIntent}`;

    return baseIntent;
  }
}
