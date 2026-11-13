/**
 * Módulo puro `src-canvas/core/tailwind-colors.ts`: executado DE VERDADE (sem regex no bundle).
 * Cobre B1 (sufixo de opacidade /NN), B11 (valores arbitrários que não são cor), B4 (oklch/oklab/
 * hex8/hsl com alfa/nomes CSS), compositeLayers (B3) e buildPreviewCss (B7).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadPureModule, loadSessionStoreClass } from './helpers/ts-modules.mjs';

const mod = await loadPureModule('src-canvas/core/tailwind-colors.ts');
const { resolveTailwindColor, parseCssColorToRgb, parseCssColorToRgba, compositeLayers, buildPreviewCss, TAILWIND_PALETTE } = mod;

const near = (actual, expected, tol, msg) => {
  assert.ok(actual, `${msg || ''} valor nulo`);
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(actual[i] - expected[i]) <= tol, `${msg || ''} canal ${i}: ${actual} vs ${expected} (±${tol})`);
  }
};

describe('resolveTailwindColor — tokens e sufixo de opacidade (B1)', () => {
  it('token simples continua devolvendo o hex da paleta', () => {
    assert.equal(resolveTailwindColor('slate-700'), '#334155');
    assert.equal(resolveTailwindColor('white'), '#ffffff');
    assert.equal(resolveTailwindColor('black'), '#000000');
    assert.equal(resolveTailwindColor('transparent'), 'transparent');
    assert.equal(TAILWIND_PALETTE.slate['700'], '#334155');
  });

  it("'slate-700/50' => rgba(51, 65, 85, 0.5) (antes: null e o valor caía no computed)", () => {
    assert.equal(resolveTailwindColor('slate-700/50'), 'rgba(51, 65, 85, 0.5)');
  });

  it('white/10, black/[.3], blue-500/20, /5 e /0', () => {
    assert.equal(resolveTailwindColor('white/10'), 'rgba(255, 255, 255, 0.1)');
    assert.equal(resolveTailwindColor('black/[.3]'), 'rgba(0, 0, 0, 0.3)');
    assert.equal(resolveTailwindColor('black/[0.3]'), 'rgba(0, 0, 0, 0.3)');
    assert.equal(resolveTailwindColor('black/[30%]'), 'rgba(0, 0, 0, 0.3)');
    assert.equal(resolveTailwindColor('blue-500/20'), 'rgba(59, 130, 246, 0.2)');
    assert.equal(resolveTailwindColor('slate-700/5'), 'rgba(51, 65, 85, 0.05)');
    assert.equal(resolveTailwindColor('slate-700/0'), 'rgba(51, 65, 85, 0)');
  });

  it('/100 equivale a opaco (hex puro)', () => {
    assert.equal(resolveTailwindColor('slate-700/100'), '#334155');
  });

  it('transparent ignora o sufixo de opacidade', () => {
    assert.equal(resolveTailwindColor('transparent/50'), 'transparent');
  });

  it('tokens inexistentes ou sufixos inválidos => null', () => {
    assert.equal(resolveTailwindColor('slate-999'), null);
    assert.equal(resolveTailwindColor('slate-700/abc'), null);
    assert.equal(resolveTailwindColor('slate-700/'), null);
    assert.equal(resolveTailwindColor('gradient-to-r'), null);
    assert.equal(resolveTailwindColor('opacity-50'), null);
    assert.equal(resolveTailwindColor(''), null);
  });
});

describe('resolveTailwindColor — valores arbitrários (B11)', () => {
  it('aceita hex 3/4/6/8 e funções de cor; remove o prefixo color:', () => {
    assert.equal(resolveTailwindColor('[#ff0000]'), '#ff0000');
    assert.equal(resolveTailwindColor('[#f00]'), '#f00');
    assert.equal(resolveTailwindColor('[#ff000080]'), '#ff000080');
    assert.equal(resolveTailwindColor('[color:#ff0000]'), '#ff0000');
    assert.equal(resolveTailwindColor('[rgb(10_20_30)]'), 'rgb(10 20 30)');
    assert.equal(resolveTailwindColor('[hsl(210_40%_98%)]'), 'hsl(210 40% 98%)');
    assert.equal(resolveTailwindColor('[oklch(0.372_0.044_257)]'), 'oklch(0.372 0.044 257)');
  });

  it('hex arbitrário com sufixo de opacidade vira rgba', () => {
    assert.equal(resolveTailwindColor('[#ff0000]/50'), 'rgba(255, 0, 0, 0.5)');
    assert.equal(resolveTailwindColor('[#f00]/50'), 'rgba(255, 0, 0, 0.5)');
  });

  it("'[url(/x.png)]', '[var(--brand)]' e '[1.2em]' NÃO são cor => null (antes viravam '#url(...)')", () => {
    assert.equal(resolveTailwindColor('[url(/x.png)]'), null);
    assert.equal(resolveTailwindColor('[var(--brand)]'), null);
    assert.equal(resolveTailwindColor('[1.2em]'), null);
    assert.equal(resolveTailwindColor('[12px]'), null);
    assert.equal(resolveTailwindColor('[ff0000]'), null, 'hex sem # não é válido no Tailwind');
    assert.equal(resolveTailwindColor('[#gggggg]'), null);
    assert.equal(resolveTailwindColor('[linear-gradient(red,blue)]'), null);
  });
});

describe('SessionStore.parseTailwindUtility com sufixo de opacidade e valores arbitrários', () => {
  const SessionStore = loadSessionStoreClass({ window: {}, document: undefined });
  it('bg-/text-/border-/hover:bg- com /NN produzem rgba', () => {
    assert.deepEqual(SessionStore.parseTailwindUtility('bg-slate-700/50'), { backgroundColor: 'rgba(51, 65, 85, 0.5)' });
    assert.deepEqual(SessionStore.parseTailwindUtility('text-white/80'), { color: 'rgba(255, 255, 255, 0.8)' });
    assert.deepEqual(SessionStore.parseTailwindUtility('border-slate-600/40'), { borderColor: 'rgba(71, 85, 105, 0.4)' });
    assert.deepEqual(SessionStore.parseTailwindUtility('bg-white/10'), { backgroundColor: 'rgba(255, 255, 255, 0.1)' });
  });
  it('bg-[url(...)], bg-[var(--x)] e text-[1.2em] não viram cor', () => {
    assert.equal(SessionStore.parseTailwindUtility('bg-[url(/x.png)]'), null);
    assert.equal(SessionStore.parseTailwindUtility('bg-[var(--brand)]'), null);
    assert.equal(SessionStore.parseTailwindUtility('text-[1.2em]'), null);
    assert.deepEqual(SessionStore.parseTailwindUtility('bg-[#10b981]'), { backgroundColor: '#10b981' });
    assert.deepEqual(SessionStore.parseTailwindUtility('text-[15px]'), { fontSize: '15px' });
  });
});

// slate-700 no Tailwind v4 é oklch(37.2% 0.044 257.287), cuja conversão exata para sRGB é #314158
// ([49, 65, 88]); o hex do v3 (#334155 = [51, 65, 85]) é uma paleta ligeiramente diferente.
const SLATE_700_V4 = [49, 65, 88];
const SLATE_700_V3 = [51, 65, 85];

describe('parseCssColorToRgba — formatos modernos (B4)', () => {
  it('oklch(0.372 0.044 257) ≈ slate-700 (v4 exato ±1; hex do v3 [51,65,85] ±3)', () => {
    near(parseCssColorToRgb('oklch(0.372 0.044 257)'), SLATE_700_V4, 1, 'oklch decimal (v4)');
    near(parseCssColorToRgb('oklch(0.372 0.044 257)'), SLATE_700_V3, 3, 'oklch decimal (v3)');
    near(parseCssColorToRgb('oklch(37.2% 0.044 257.287)'), SLATE_700_V4, 1, 'oklch porcentagem (v4)');
  });

  it('oklch/oklab preservam o alfa', () => {
    const c = parseCssColorToRgba('oklch(0.372 0.044 257.287 / 0.5)');
    near(c, SLATE_700_V4, 1);
    assert.equal(c[3], 0.5);
    const d = parseCssColorToRgba('oklab(0.372 -0.011 -0.03 / 50%)');
    assert.equal(d[3], 0.5);
  });

  it('extremos do oklab/oklch: branco, preto e vermelho', () => {
    near(parseCssColorToRgb('oklab(1 0 0)'), [255, 255, 255], 1);
    near(parseCssColorToRgb('oklch(0 0 0)'), [0, 0, 0], 1);
    near(parseCssColorToRgb('oklch(0.628 0.2577 29.23)'), [255, 0, 0], 3);
  });

  it('lab()/lch() e color(srgb ...)', () => {
    near(parseCssColorToRgb('lab(100 0 0)'), [255, 255, 255], 2);
    near(parseCssColorToRgb('lab(0 0 0)'), [0, 0, 0], 2);
    near(parseCssColorToRgb('color(srgb 0.2 0.25 0.333)'), [51, 64, 85], 1);
    const c = parseCssColorToRgba('color(srgb 0.2 0.25 0.333 / 0.5)');
    assert.equal(c[3], 0.5);
  });

  it('color-mix(in oklab, <cor> 50%, transparent) => cor com 50% de alfa (saída do Tailwind v4)', () => {
    const c = parseCssColorToRgba('color-mix(in oklab, oklch(0.372 0.044 257.287) 50%, transparent)');
    near(c, SLATE_700_V4, 1);
    assert.ok(Math.abs(c[3] - 0.5) < 0.001, `alfa ${c[3]}`);
    const s = parseCssColorToRgba('color-mix(in srgb, #334155 40%, transparent)');
    assert.deepEqual(s.slice(0, 3), [51, 65, 85]);
    assert.ok(Math.abs(s[3] - 0.4) < 0.001);
  });

  it('hex8/hex4 preservam o alfa (antes era descartado)', () => {
    const a = parseCssColorToRgba('#33415580');
    assert.deepEqual(a.slice(0, 3), [51, 65, 85]);
    assert.ok(Math.abs(a[3] - 0.5) < 0.01);
    const b = parseCssColorToRgba('#f008');
    assert.deepEqual(b.slice(0, 3), [255, 0, 0]);
    assert.ok(Math.abs(b[3] - 0x88 / 255) < 0.001);
    assert.equal(parseCssColorToRgba('#334155')[3], 1);
    assert.equal(parseCssColorToRgba('#abc')[3], 1);
  });

  it('hsl/hsla preservam o alfa e convertem corretamente (slate-50)', () => {
    assert.deepEqual(parseCssColorToRgb('hsl(210 40% 98%)'), [248, 250, 252]);
    assert.deepEqual(parseCssColorToRgb('hsl(210, 40%, 98%)'), [248, 250, 252]);
    const c = parseCssColorToRgba('hsl(210 40% 98% / 50%)');
    assert.equal(c[3], 0.5);
    assert.equal(parseCssColorToRgba('hsla(210, 40%, 98%, 0.25)')[3], 0.25);
  });

  it('rgb/rgba moderno e legado, com alfa em % ou decimal', () => {
    assert.deepEqual(parseCssColorToRgba('rgb(51 65 85 / 50%)'), [51, 65, 85, 0.5]);
    assert.deepEqual(parseCssColorToRgba('rgba(51, 65, 85, 0.5)'), [51, 65, 85, 0.5]);
    assert.deepEqual(parseCssColorToRgba('rgb(15, 23, 42)'), [15, 23, 42, 1]);
  });

  it('nomes CSS corretos (antes red/blue/green/gray usavam valores do Tailwind)', () => {
    assert.deepEqual(parseCssColorToRgb('red'), [255, 0, 0]);
    assert.deepEqual(parseCssColorToRgb('blue'), [0, 0, 255]);
    assert.deepEqual(parseCssColorToRgb('green'), [0, 128, 0]);
    assert.deepEqual(parseCssColorToRgb('gray'), [128, 128, 128]);
    assert.deepEqual(parseCssColorToRgb('yellow'), [255, 255, 0]);
    assert.deepEqual(parseCssColorToRgb('rebeccapurple'), [102, 51, 153]);
    assert.deepEqual(parseCssColorToRgb('white'), [255, 255, 255]);
    assert.deepEqual(parseCssColorToRgb('black'), [0, 0, 0]);
    assert.equal(parseCssColorToRgb('slate'), null, 'slate não é nome CSS');
  });

  it('transparent: legado compõe sobre branco; ignoreTransparent => null; rgba retorna alfa 0', () => {
    assert.deepEqual(parseCssColorToRgb('transparent'), [255, 255, 255]);
    assert.equal(parseCssColorToRgb('transparent', true), null);
    assert.deepEqual(parseCssColorToRgba('transparent'), [0, 0, 0, 0]);
  });

  it('parseCssColorToRgb mantém o contrato legado: alfa < 1 compõe sobre branco, ignoreTransparent não compõe', () => {
    assert.deepEqual(parseCssColorToRgb('rgba(30, 41, 59, 0.8)'), [75, 84, 98]);
    assert.deepEqual(parseCssColorToRgb('rgba(30, 41, 59, 0.8)', true), [30, 41, 59]);
    assert.equal(parseCssColorToRgb('rgba(30, 41, 59, 0.05)', true), null, 'alfa < 0.1 conta como transparente');
  });

  it('entradas inválidas => null', () => {
    assert.equal(parseCssColorToRgba(''), null);
    assert.equal(parseCssColorToRgba(null), null);
    assert.equal(parseCssColorToRgba(undefined), null);
    assert.equal(parseCssColorToRgba('url(/x.png)'), null);
    assert.equal(parseCssColorToRgba('var(--brand)'), null);
    assert.equal(parseCssColorToRgba('#12'), null);
    assert.equal(parseCssColorToRgba('oklch(foo)'), null);
  });
});

describe('compositeLayers (B3)', () => {
  it('slate-700/50 sobre slate-900 => [33, 44, 64]', () => {
    assert.deepEqual(compositeLayers([[51, 65, 85, 0.5], [15, 23, 42, 1]]), [33, 44, 64]);
  });

  it('camada opaca no topo ignora as de baixo', () => {
    assert.deepEqual(compositeLayers([[10, 20, 30, 1], [200, 200, 200, 1]]), [10, 20, 30]);
  });

  it('translúcida sem base opaca compõe sobre o branco do canvas', () => {
    assert.deepEqual(compositeLayers([[0, 0, 0, 0.5]]), [128, 128, 128]);
  });

  it('três camadas (h2 transparente → card rgba(.6) → body)', () => {
    assert.deepEqual(compositeLayers([[30, 41, 59, 0.6], [15, 23, 42, 1]]), [24, 34, 52]);
  });

  it('lista vazia => null', () => {
    assert.equal(compositeLayers([]), null);
  });
});

describe('buildPreviewCss (B7) — regras do estado da aba durante a edição', () => {
  const record = {
    id: 'ajeito-1',
    cascadeDiffs: {
      default: { backgroundColor: { after: 'rgba(51, 65, 85, 0.5)' } },
      hover: { backgroundColor: { after: '#334155' }, color: { after: '#ffffff' } },
      focus: { outlineColor: { after: '#93c5fd' } },
      active: { opacity: { after: '0.8' } },
      disabled: { opacity: { after: '0.5' } },
      open: { color: { after: '#000000' } },
    },
  };
  const all = (css) => ({
    hover: /:hover\b/.test(css),
    focus: /:focus\b/.test(css),
    active: /:active\b/.test(css),
    disabled: /:disabled|\[disabled\]/.test(css),
  });

  it('isEditing=true + aba default => sem :focus/:active/:disabled (nem :hover)', () => {
    const css = buildPreviewCss(record, 'ajeito-1', 'default', true);
    assert.deepEqual(all(css), { hover: false, focus: false, active: false, disabled: false });
    assert.equal(css.trim(), '');
  });

  it('isEditing=true + aba hover => só regras de hover', () => {
    const css = buildPreviewCss(record, 'ajeito-1', 'hover', true);
    assert.deepEqual(all(css), { hover: true, focus: false, active: false, disabled: false });
    assert.match(css, /\[data-ajeito-id="ajeito-1"\]/);
    assert.match(css, /background-color: #334155 !important;/);
    assert.match(css, /color: #ffffff !important;/);
  });

  it('isEditing=true + aba focus/active/disabled => só as regras da própria aba', () => {
    assert.deepEqual(all(buildPreviewCss(record, 'ajeito-1', 'focus', true)), { hover: false, focus: true, active: false, disabled: false });
    assert.deepEqual(all(buildPreviewCss(record, 'ajeito-1', 'active', true)), { hover: false, focus: false, active: true, disabled: false });
    assert.deepEqual(all(buildPreviewCss(record, 'ajeito-1', 'disabled', true)), { hover: false, focus: false, active: false, disabled: true });
  });

  it('aba open não emite regra de pseudo-classe', () => {
    assert.equal(buildPreviewCss(record, 'ajeito-1', 'open', true).trim(), '');
  });

  it('isEditing=false (elemento solto) => todas as regras, para os estados reais continuarem funcionando', () => {
    const css = buildPreviewCss(record, 'ajeito-1', 'default', false);
    assert.deepEqual(all(css), { hover: true, focus: true, active: true, disabled: true });
  });

  it('hover com backgroundColor também zera background-image (gradiente da classe não cobre a cor)', () => {
    assert.match(buildPreviewCss(record, 'ajeito-1', 'hover', true), /background-image: none !important;/);
    const noBg = { cascadeDiffs: { hover: { color: { after: '#fff' } } } };
    assert.doesNotMatch(buildPreviewCss(noBg, 'x', 'hover', true), /background-image/);
  });

  it('usa o conversor de valor injetado (ex.: transitionProperty "colors")', () => {
    const rec = { cascadeDiffs: { hover: { transitionProperty: { after: 'colors' } } } };
    const css = buildPreviewCss(rec, 'x', 'hover', true, (p, d) => (p === 'transitionProperty' ? 'color, background-color' : d.after));
    assert.match(css, /transition-property: color, background-color !important;/);
  });

  it('sem cascadeDiffs => string vazia', () => {
    assert.equal(buildPreviewCss({}, 'x', 'hover', true), '');
    assert.equal(buildPreviewCss({ cascadeDiffs: { hover: {} } }, 'x', 'hover', false), '');
  });
});
