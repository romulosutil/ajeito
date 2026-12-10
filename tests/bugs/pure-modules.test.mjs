/**
 * Caça-bugs dos módulos puros (edit-target, pointer-gesture, tailwind-colors).
 * Cada teste afirma o comportamento CORRETO; testes que falham expõem bugs reais.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadPureModule } from '../helpers/ts-modules.mjs';

const TW = await loadPureModule('src-canvas/core/tailwind-colors.ts');
const ET = await loadPureModule('src-canvas/core/edit-target.ts');
const PG = await loadPureModule('src-canvas/core/pointer-gesture.ts');

const close = (actual, expected, tol = 1) => {
  assert.ok(actual, `esperava cor, veio ${actual}`);
  expected.forEach((v, i) => assert.ok(Math.abs(actual[i] - v) <= (i === 3 ? 0.01 : tol), `canal ${i}: ${actual} vs ${expected}`));
};

describe('resolveTailwindColor: bordas', () => {
  it('chaves do protótipo nunca viram cor', () => {
    for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf']) {
      assert.equal(TW.resolveTailwindColor(k), null, k);
      assert.equal(TW.resolveTailwindColor(`${k}-500`), null, `${k}-500`);
      assert.equal(TW.resolveTailwindColor(`${k}/50`), null, `${k}/50`);
    }
    assert.equal(TW.resolveTailwindColor('slate-constructor'), null);
  });
  it('null/undefined/vazio/espaços/número => null (sem lançar)', () => {
    for (const v of [null, undefined, '', '   ', 0, NaN]) assert.equal(TW.resolveTailwindColor(v), null);
  });
  it('espaços em volta são tolerados', () => {
    assert.equal(TW.resolveTailwindColor('  blue-500  '), '#3b82f6');
  });
  it('slate-950, slate-50 e white/black existem; níveis inexistentes não', () => {
    assert.equal(TW.resolveTailwindColor('slate-950'), '#020617');
    assert.equal(TW.resolveTailwindColor('slate-50'), '#f8fafc');
    assert.equal(TW.resolveTailwindColor('white'), '#ffffff');
    assert.equal(TW.resolveTailwindColor('black'), '#000000');
    for (const n of ['slate-5', 'slate-1000', 'slate-050', 'slate-550', 'slate', 'slate-', 'purple-', '-500', 'foo-500', 'Blue-500']) {
      assert.equal(TW.resolveTailwindColor(n), null, n);
    }
  });
  it('toda a paleta resolve para o próprio hex e para rgba coerente com /50', () => {
    for (const [name, shades] of Object.entries(TW.TAILWIND_PALETTE)) {
      for (const [shade, hex] of Object.entries(shades)) {
        assert.match(hex, /^#[0-9a-f]{6}$/, `${name}-${shade}`);
        assert.equal(TW.resolveTailwindColor(`${name}-${shade}`), hex);
        const rgba = TW.parseCssColorToRgba(TW.resolveTailwindColor(`${name}-${shade}/50`));
        const base = TW.parseCssColorToRgba(hex);
        assert.deepEqual(rgba.slice(0, 3), base.slice(0, 3), `${name}-${shade}/50`);
        assert.equal(rgba[3], 0.5);
      }
    }
  });
  it('paleta tem 22 famílias com os 11 tons', () => {
    const names = Object.keys(TW.TAILWIND_PALETTE);
    assert.equal(names.length, 22);
    const expected = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].sort();
    for (const n of names) assert.deepEqual(Object.keys(TW.TAILWIND_PALETTE[n]).sort(), expected, n);
  });
  it('opacidade fora de 0..100 é limitada; decimais e []', () => {
    assert.equal(TW.resolveTailwindColor('blue-500/150'), '#3b82f6');
    assert.equal(TW.resolveTailwindColor('blue-500/0'), 'rgba(59, 130, 246, 0)');
    assert.equal(TW.resolveTailwindColor('blue-500/12.5'), 'rgba(59, 130, 246, 0.125)');
    assert.equal(TW.resolveTailwindColor('blue-500/[0.5]'), 'rgba(59, 130, 246, 0.5)');
    assert.equal(TW.resolveTailwindColor('blue-500/[50%]'), 'rgba(59, 130, 246, 0.5)');
    assert.equal(TW.resolveTailwindColor('blue-500/[]'), null);
    assert.equal(TW.resolveTailwindColor('blue-500/[abc]'), null);
    assert.equal(TW.resolveTailwindColor('blue-500/[-5]'), null);
    assert.equal(TW.resolveTailwindColor('blue-500/'), null);
    assert.equal(TW.resolveTailwindColor('/50'), null);
    assert.equal(TW.resolveTailwindColor('blue-500/50/50'), null);
  });
  it('hex arbitrário de 3/4 dígitos com /NN expande corretamente', () => {
    assert.equal(TW.resolveTailwindColor('[#f00]/50'), 'rgba(255, 0, 0, 0.5)');
    assert.equal(TW.resolveTailwindColor('[#f008]/50'), 'rgba(255, 0, 0, 0.5)');
  });
  it('hex arbitrário de 8 dígitos com /NN: opacidade do sufixo, canais corretos', () => {
    assert.equal(TW.resolveTailwindColor('[#11223380]/50'), 'rgba(17, 34, 51, 0.5)');
  });
  it('função de cor arbitrária com sufixo vira color-mix com a porcentagem certa', () => {
    assert.equal(TW.resolveTailwindColor('[rgb(1_2_3)]/25'), 'color-mix(in srgb, rgb(1 2 3) 25%, transparent)');
    assert.equal(TW.resolveTailwindColor('[hsl(0_0%_0%/0.5)]'), 'hsl(0 0% 0%/0.5)');
  });
  it('o resultado com sufixo é sempre reparseável por parseCssColorToRgba', () => {
    for (const t of ['white/10', 'black/[.3]', 'slate-700/33', '[#abc]/40', '[rgb(1_2_3)]/25', '[oklch(0.5_0.1_200)]/30', 'transparent/50', '[hsl(10_20%_30%)]/60']) {
      const out = TW.resolveTailwindColor(t);
      assert.ok(out, t);
      assert.ok(TW.parseCssColorToRgba(out), `${t} -> ${out} não é parseável`);
    }
  });
  it('cores nomeadas CSS em valor arbitrário ([red]) são cores', () => {
    // Doc: "[#ff0000] -> valor arbitrário: só cores". bg-[red] é válido no Tailwind.
    assert.equal(TW.resolveTailwindColor('[red]'), 'red');
  });
  it('current/inherit/currentcolor não são cor resolvível', () => {
    for (const t of ['current', 'inherit', 'currentcolor']) assert.equal(TW.resolveTailwindColor(t), null);
  });
});

describe('parseCssColorToRgba: bordas', () => {
  it('entradas inválidas/nulas', () => {
    for (const v of [null, undefined, '', '   ', 'currentcolor', 'currentColor', 'inherit', 'initial', 'none', 'notacolor', '#', '#12', '#12345', '#ggg', '#1234567', 'rgb', 'rgb()', 'rgb(1,2)', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'rgb(var(--x))']) {
      assert.equal(TW.parseCssColorToRgba(v), null, String(v));
    }
  });
  it('maiúsculas e espaços', () => {
    assert.deepEqual(TW.parseCssColorToRgba('  RGB( 1 , 2 , 3 )  '), [1, 2, 3, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('#FFF'), [255, 255, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('TRANSPARENT'), [0, 0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('RebeccaPurple'), [102, 51, 153, 1]);
  });
  it('sintaxe moderna com / sem espaços e legado com 4 args', () => {
    assert.deepEqual(TW.parseCssColorToRgba('rgb(255 0 0/0.5)'), [255, 0, 0, 0.5]);
    assert.deepEqual(TW.parseCssColorToRgba('rgb(255 0 0 / 50%)'), [255, 0, 0, 0.5]);
    assert.deepEqual(TW.parseCssColorToRgba('rgba(255,0,0,.5)'), [255, 0, 0, 0.5]);
    assert.deepEqual(TW.parseCssColorToRgba('rgb(100% 0% 0% / 1)'), [255, 0, 0, 1]);
  });
  it('canais e alfa fora de faixa são limitados', () => {
    assert.deepEqual(TW.parseCssColorToRgba('rgb(300, -20, 999)'), [255, 0, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('rgba(0,0,0,2)'), [0, 0, 0, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('rgba(0,0,0,-1)'), [0, 0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('rgba(0,0,0,150%)'), [0, 0, 0, 1]);
  });
  it('alfa NaN/lixo => null (não propaga NaN)', () => {
    assert.equal(TW.parseCssColorToRgba('rgba(0,0,0,NaN)'), null);
    assert.equal(TW.parseCssColorToRgba('rgba(0,0,0,abc)'), null);
  });
  it('lixo colado ao número invalida a cor (CSS: token inválido)', () => {
    assert.equal(TW.parseCssColorToRgba('rgb(10px, 0, 0)'), null);
    assert.equal(TW.parseCssColorToRgba('rgb(10abc, 0, 0)'), null);
    assert.equal(TW.parseCssColorToRgba('rgba(0,0,0,0.5xyz)'), null);
    assert.equal(TW.parseCssColorToRgba('hsl(10foo 50% 50%)'), null);
  });
  it('rgb com 4 componentes sem vírgula nem / é inválido', () => {
    assert.equal(TW.parseCssColorToRgba('rgb(1 2 3 4)'), null);
  });
  it('rgb com "/" e alfa vazio é inválido', () => {
    assert.equal(TW.parseCssColorToRgba('rgb(1 2 3 / )'), null);
  });
  it('hex de 4 e 8 dígitos preservam alfa; 5/7 dígitos são inválidos', () => {
    assert.deepEqual(TW.parseCssColorToRgba('#f008'), [255, 0, 0, 136 / 255]);
    assert.deepEqual(TW.parseCssColorToRgba('#ff000000'), [255, 0, 0, 0]);
    assert.equal(TW.parseCssColorToRgba('#ff0000f'), null);
  });
  it('hsl: valores conhecidos, hue negativo/>360 e unidades', () => {
    assert.deepEqual(TW.parseCssColorToRgba('hsl(0, 100%, 50%)'), [255, 0, 0, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(360 100% 50%)'), [255, 0, 0, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(-120 100% 50%)'), [0, 0, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(480 100% 50%)'), [0, 255, 0, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(0.5turn 100% 50%)'), [0, 255, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(200grad 100% 50%)'), [0, 255, 255, 1]);
    close(TW.parseCssColorToRgba('hsl(3.141592653589793rad 100% 50%)'), [0, 255, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(0 0% 100%)'), [255, 255, 255, 1]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(123 0% 50%)').slice(0, 3), [128, 128, 128]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(0 100% 150%)').slice(0, 3), [255, 255, 255]);
    close(TW.parseCssColorToRgba('hsl(210, 50%, 50%)'), [64, 128, 191, 1]);
  });
  it('hsla legado com alfa e moderno com /', () => {
    assert.deepEqual(TW.parseCssColorToRgba('hsla(0, 100%, 50%, 0.25)'), [255, 0, 0, 0.25]);
    assert.deepEqual(TW.parseCssColorToRgba('hsl(0 100% 50% / 25%)'), [255, 0, 0, 0.25]);
  });
  it('color(display-p3 ...) e srgb-linear', () => {
    assert.deepEqual(TW.parseCssColorToRgba('color(display-p3 1 1 1)').slice(0, 3), [255, 255, 255]);
    assert.deepEqual(TW.parseCssColorToRgba('color(display-p3 0 0 0)').slice(0, 3), [0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('color(srgb-linear 1 1 1)').slice(0, 3), [255, 255, 255]);
    assert.deepEqual(TW.parseCssColorToRgba('color(srgb 1 0 0 / 50%)'), [255, 0, 0, 0.5]);
    assert.equal(TW.parseCssColorToRgba('color(rec2020 1 0 0)'), null);
    assert.equal(TW.parseCssColorToRgba('color(srgb 1 0)'), null);
  });
  it('color-mix: pesos, soma < 100 reduz alfa, > 100 normaliza, transparente', () => {
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, red 50%, transparent)'), [255, 0, 0, 0.5]);
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, red 20%, blue 30%)').slice(0, 3), [102, 0, 153]);
    assert.equal(TW.parseCssColorToRgba('color-mix(in srgb, red 20%, blue 30%)')[3], 0.5);
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, red 60%, blue 60%)').slice(0, 3), [128, 0, 128]);
    assert.equal(TW.parseCssColorToRgba('color-mix(in srgb, red 60%, blue 60%)')[3], 1);
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, transparent, transparent)'), [0, 0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, rgb(255, 0, 0) 100%, blue 0%)'), [255, 0, 0, 1]);
    assert.equal(TW.parseCssColorToRgba('color-mix(in srgb, red 0%, blue 0%)'), null);
    assert.equal(TW.parseCssColorToRgba('color-mix(in hsl, red, blue)'), null);
    assert.equal(TW.parseCssColorToRgba('color-mix(red, blue)'), null);
  });
  it('color-mix: porcentagem à esquerda da cor', () => {
    assert.deepEqual(TW.parseCssColorToRgba('color-mix(in srgb, 100% red, transparent)'), [255, 0, 0, 1]);
  });
  it('lab/oklab: brancos e pretos', () => {
    assert.deepEqual(TW.parseCssColorToRgba('lab(100 0 0)').slice(0, 3), [255, 255, 255]);
    assert.deepEqual(TW.parseCssColorToRgba('lab(0 0 0)').slice(0, 3), [0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('oklab(100% 0 0)').slice(0, 3), [255, 255, 255]);
    assert.deepEqual(TW.parseCssColorToRgba('oklch(0 0 0)').slice(0, 3), [0, 0, 0]);
    assert.deepEqual(TW.parseCssColorToRgba('lch(100% 0 0)').slice(0, 3), [255, 255, 255]);
  });
  it('invariante: saída sempre r/g/b inteiros 0..255 e alfa 0..1', () => {
    const samples = ['rgb(1e9, -1e9, 0.4)', 'oklch(2 1 40)', 'oklch(-1 0 0)', 'lab(200 200 200)', 'hsl(1e6 1000% 1000%)', 'color(display-p3 5 -5 5)', 'color-mix(in oklab, red 10%, blue 1000%)'];
    for (const s of samples) {
      const c = TW.parseCssColorToRgba(s);
      if (!c) continue;
      for (let i = 0; i < 3; i++) assert.ok(Number.isInteger(c[i]) && c[i] >= 0 && c[i] <= 255, `${s} -> ${c}`);
      assert.ok(c[3] >= 0 && c[3] <= 1, `${s} -> ${c}`);
    }
  });
  it('é pura: mutar o retorno não afeta chamadas seguintes', () => {
    const a = TW.parseCssColorToRgba('#fff');
    a[0] = 0;
    assert.deepEqual(TW.parseCssColorToRgba('#fff'), [255, 255, 255, 1]);
  });
});

describe('parseCssColorToRgb: bordas', () => {
  it('limiar de ignoreTransparent: alfa 0.1 incluído, 0.09 excluído', () => {
    assert.deepEqual(TW.parseCssColorToRgb('rgba(1,2,3,0.1)', true), [1, 2, 3]);
    assert.equal(TW.parseCssColorToRgb('rgba(1,2,3,0.09)', true), null);
    assert.equal(TW.parseCssColorToRgb('transparent', true), null);
  });
  it('composição sobre o branco arredonda e nunca sai de 0..255', () => {
    assert.deepEqual(TW.parseCssColorToRgb('rgba(0,0,0,0.5)'), [128, 128, 128]);
    assert.deepEqual(TW.parseCssColorToRgb('rgba(0,0,0,0)'), [255, 255, 255]);
    assert.deepEqual(TW.parseCssColorToRgb('rgba(10,20,30,1)'), [10, 20, 30]);
  });
  it('inválidos => null mesmo com a flag', () => {
    assert.equal(TW.parseCssColorToRgb('', true), null);
    assert.equal(TW.parseCssColorToRgb(undefined), null);
    assert.equal(TW.parseCssColorToRgb('currentcolor'), null);
  });
});

describe('compositeLayers: bordas', () => {
  it('camadas de alfa 0 não alteram nada', () => {
    assert.deepEqual(TW.compositeLayers([[0, 0, 0, 0]]), [255, 255, 255]);
    assert.deepEqual(TW.compositeLayers([[0, 0, 0, 0], [10, 20, 30, 1]]), [10, 20, 30]);
  });
  it('ordem: índice 0 é o topo', () => {
    assert.deepEqual(TW.compositeLayers([[255, 0, 0, 0.5], [0, 0, 255, 1]]), [128, 0, 128]);
    assert.deepEqual(TW.compositeLayers([[0, 0, 255, 1], [255, 0, 0, 0.5]]), [0, 0, 255]);
  });
  it('alfa fora de faixa é limitado', () => {
    assert.deepEqual(TW.compositeLayers([[10, 20, 30, 5]]), [10, 20, 30]);
    assert.deepEqual(TW.compositeLayers([[10, 20, 30, -5]]), [255, 255, 255]);
  });
  it('não muta a entrada', () => {
    const layers = [[1, 2, 3, 0.5], [4, 5, 6, 1]];
    const snapshot = JSON.stringify(layers);
    TW.compositeLayers(layers);
    assert.equal(JSON.stringify(layers), snapshot);
  });
  it('null/undefined => null', () => {
    assert.equal(TW.compositeLayers(null), null);
    assert.equal(TW.compositeLayers(undefined), null);
  });
  it('alfa NaN nunca produz canais NaN', () => {
    const out = TW.compositeLayers([[10, 20, 30, NaN]]);
    assert.ok(out.every((v) => Number.isFinite(v)), `veio ${out}`);
  });
});

describe('buildPreviewCss: bordas', () => {
  const rec = (diffs) => ({ cascadeDiffs: diffs });
  it('estados com ramo vazio/null/undefined não geram regra', () => {
    assert.equal(TW.buildPreviewCss(rec({ hover: {}, focus: null, active: undefined }), 'a', 'default', false), '');
    assert.equal(TW.buildPreviewCss(null, 'a', 'default', false), '');
    assert.equal(TW.buildPreviewCss(undefined, 'a', 'default', false), '');
  });
  it('camelCase vira kebab-case; vendor prefix mantém hífen inicial', () => {
    const css = TW.buildPreviewCss(rec({ active: { backgroundColor: { after: 'red' }, WebkitTransition: { after: 'none' } } }), 'a', 'default', false);
    assert.match(css, /background-color: red !important;/);
    assert.match(css, /-webkit-transition: none !important;/);
  });
  it('diff sem valor (after vazio) não emite declaração inválida "prop:  !important;"', () => {
    const css = TW.buildPreviewCss(rec({ active: { color: { after: '' }, fontWeight: { after: 'bold' } } }), 'a', 'default', false);
    assert.doesNotMatch(css, /:\s+!important/);
    assert.match(css, /font-weight: bold !important;/);
  });
  it('valor com ; ou } não pode escapar da declaração (injeção de CSS)', () => {
    const css = TW.buildPreviewCss(rec({ active: { color: { after: 'red; } body { display: none' } } }), 'a', 'default', false);
    assert.doesNotMatch(css, /body\s*\{/);
  });
  it('id inseguro (aspas, colchetes, chaves, vazio ou não-string) retorna vazio e bloqueia injeção no seletor', () => {
    const branch = rec({ hover: { color: { after: '#ffffff' } } });
    const badIds = [
      '',
      null,
      undefined,
      'x"] {} .ajeito-css-marker { color: red; } [x="',
      'a"b',
      "a'b",
      'a[b]',
      'a{b}',
      'a;b',
      'a b',
      'a\\b',
      'a\nb',
    ];
    for (const badId of badIds) {
      assert.equal(TW.buildPreviewCss(branch, badId, 'hover', true), '', `esperava vazio para id=${String(badId)}`);
    }
    for (const okId of ['ajeito-1', 'aj-1', 'A_1-b']) {
      const css = TW.buildPreviewCss(branch, okId, 'hover', true);
      assert.match(css, new RegExp(`\\[data-ajeito-id="${okId}"\\]`));
    }
  });
  it('focus/active/disabled com backgroundColor também cobrem o gradiente da classe base (como o hover)', () => {
    for (const st of ['focus', 'active', 'disabled']) {
      const css = TW.buildPreviewCss(rec({ [st]: { backgroundColor: { after: 'red' } } }), 'a', 'default', false);
      assert.match(css, /background-image: none !important;/, st);
    }
  });
  it('hover com backgroundImage próprio NÃO zera background-image', () => {
    const css = TW.buildPreviewCss(rec({ hover: { backgroundColor: { after: 'red' }, backgroundImage: { after: 'linear-gradient(red, blue)' } } }), 'a', 'default', false);
    assert.doesNotMatch(css, /background-image: none/);
  });
  it('mesma entrada => mesma saída e não muta o record', () => {
    const r = rec({ hover: { color: { after: 'red' } }, focus: { color: { after: 'blue' } } });
    const snap = JSON.stringify(r);
    const a = TW.buildPreviewCss(r, 'x', 'default', false);
    const b = TW.buildPreviewCss(r, 'x', 'default', false);
    assert.equal(a, b);
    assert.equal(JSON.stringify(r), snap);
  });
  it('em edição com aba desconhecida não emite nada', () => {
    assert.equal(TW.buildPreviewCss(rec({ hover: { color: { after: 'red' } } }), 'a', 'open', true), '');
    assert.equal(TW.buildPreviewCss(rec({ hover: { color: { after: 'red' } } }), 'a', undefined, true), '');
  });
  it('toValue recebe prop camelCase original e o diff', () => {
    const seen = [];
    TW.buildPreviewCss(rec({ active: { transitionProperty: { after: 'colors' } } }), 'a', 'default', false, (p, d) => { seen.push([p, d.after]); return 'x'; });
    assert.deepEqual(seen, [['transitionProperty', 'colors']]);
  });
});

describe('edit-target: bordas', () => {
  const el = (n, connected = true) => ({ n, isConnected: connected });
  it('não muta a seleção de entrada e devolve cópia', () => {
    const a = el('a'), b = el('b');
    const sel = [b, a, b];
    const snap = sel.slice();
    const out = ET.captureEditTargets(a, sel, 3, 'hover');
    assert.deepEqual(sel, snap);
    assert.notEqual(out.targets, sel);
    assert.deepEqual(out.targets, [b, a]);
    sel.push(el('c'));
    assert.equal(out.targets.length, 2);
  });
  it('primário ausente da seleção entra na frente; null/undefined na seleção são descartados', () => {
    const a = el('a'), b = el('b');
    const out = ET.captureEditTargets(a, [null, b, undefined], 0, '');
    assert.deepEqual(out.targets, [a, b]);
    assert.equal(out.epoch, 0);
    assert.equal(out.stateTarget, 'default');
  });
  it('seleção vazia/null usa o primário; tudo vazio => targets vazio', () => {
    const a = el('a');
    assert.deepEqual(ET.captureEditTargets(a, [], 1, 'x').targets, [a]);
    assert.deepEqual(ET.captureEditTargets(a, null, 1, 'x').targets, [a]);
    assert.deepEqual(ET.captureEditTargets(a, undefined, 1, 'x').targets, [a]);
    const none = ET.captureEditTargets(null, null, 1, 'x');
    assert.deepEqual(none.targets, []);
    assert.equal(none.primary, null);
    const onlyNull = ET.captureEditTargets(undefined, [null], 1, 'x');
    assert.equal(onlyNull.primary, null);
    assert.deepEqual(onlyNull.targets, []);
  });
  it('idempotente: capturar de novo a partir do snapshot dá o mesmo conjunto', () => {
    const a = el('a'), b = el('b');
    const s1 = ET.captureEditTargets(a, [b, a], 2, 'focus');
    const s2 = ET.captureEditTargets(s1.primary, s1.targets, s1.epoch, s1.stateTarget);
    assert.deepEqual(s2, s1);
  });
  it('selectionChanged: ordem/primário/tamanho', () => {
    const a = el('a'), b = el('b'), c = el('c');
    assert.equal(ET.selectionChanged(a, [a, b], a, [a, b]), false);
    assert.equal(ET.selectionChanged(a, [a, b], a, [b, a]), false);
    assert.equal(ET.selectionChanged(a, [a, b], b, [a, b]), true);
    assert.equal(ET.selectionChanged(a, [a], a, [a, b]), true);
    assert.equal(ET.selectionChanged(a, [a, b], a, [a, c]), true);
    assert.equal(ET.selectionChanged(null, [], null, []), false);
    assert.equal(ET.selectionChanged(a, [a], null, []), true);
  });
  it('selectionChanged compara CONJUNTOS: duplicado não mascara troca de elemento', () => {
    const a = el('a'), b = el('b'), c = el('c');
    assert.equal(ET.selectionChanged(a, [a, b, c], a, [a, a, c]), true);
    assert.equal(ET.selectionChanged(a, [a, a, c], a, [a, b, c]), true);
  });
  it('applyStyleToTargets: ignora null/removidos, conta, passa options', () => {
    const a = el('a'), gone = el('g', false), b = el('b');
    const calls = [];
    const n = ET.applyStyleToTargets([a, null, gone, undefined, b], 'color', 'red', { k: 1 }, (e, p, v, o) => calls.push([e.n, p, v, o]));
    assert.equal(n, 2);
    assert.deepEqual(calls.map((c) => c[0]), ['a', 'b']);
    assert.deepEqual(calls[0][3], { k: 1 });
    assert.equal(ET.applyStyleToTargets(null, 'c', 'v', {}, () => { throw new Error('x'); }), 0);
    assert.equal(ET.applyStyleToTargets([], 'c', 'v', {}, () => { throw new Error('x'); }), 0);
  });
  it('isEditableTarget: primitivos e null não; isConnected true/undefined sim', () => {
    for (const v of [null, undefined, 0, '', 'x', 1, true]) assert.equal(ET.isEditableTarget(v), false);
    assert.equal(ET.isEditableTarget({ isConnected: true }), true);
    assert.equal(ET.isEditableTarget({ isConnected: false }), false);
    assert.equal(ET.isEditableTarget({}), true);
  });
  it('isValidHexColor', () => {
    for (const v of ['#fff', '#FFFF', '#ffffff', '#FFFFFFFF', '#aBc123']) assert.equal(ET.isValidHexColor(v), true, v);
    for (const v of ['#ff', '#fffff', '#fffffff', '#fffffffff', 'fff', '#ggg', ' #fff', '#fff ', '#fff\n', '', '#', '##fff', null, undefined, 123, {}, [], ['#fff'], new String('#fff')]) {
      assert.equal(ET.isValidHexColor(v), false, String(v));
    }
  });
  it('isValidHexColor e parseCssColorToRgba concordam sobre hex', () => {
    for (const v of ['#fff', '#ffff', '#ffffff', '#ffffffff', '#ff', '#fffff', '#fffffff', '#ggg']) {
      assert.equal(ET.isValidHexColor(v), TW.parseCssColorToRgba(v) !== null, v);
    }
  });
});

describe('pointer-gesture: bordas', () => {
  const pts = (o) => ({ startX: 0, startY: 0, endX: 0, endY: 0, ...o });
  it('resolvePressOutcome: coordenadas NaN/ausentes não viram arraste', () => {
    assert.equal(PG.resolvePressOutcome(pts({ endX: NaN })), 'promote');
    assert.equal(PG.resolvePressOutcome({ startX: 0, startY: 0 }), 'promote');
  });
  it('resolvePressOutcome: sem movimento nunca é arraste, mesmo com limiar 0', () => {
    assert.equal(PG.resolvePressOutcome(pts({ threshold: 0 })), 'promote');
  });
  it('resolvePressOutcome: direção negativa e diagonal', () => {
    assert.equal(PG.resolvePressOutcome(pts({ endX: -3, endY: -4 })), 'promote');
    assert.equal(PG.resolvePressOutcome(pts({ endX: -6 })), 'drag');
    assert.equal(PG.resolvePressOutcome(pts({ endY: -6 })), 'drag');
    assert.equal(PG.resolvePressOutcome(pts({ endX: 4.25, endY: 4.25 })), 'drag');
    assert.equal(PG.resolvePressOutcome(pts({ endX: 1e9, endY: 1e9, threshold: 6 })), 'drag');
  });
  it('isDoublePress: limites 450/451 e alvo diferente', () => {
    const t = {};
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, 1450, t), true);
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, 1451, t), false);
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, 1000, t), true);
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, 1000, {}), false);
    assert.equal(PG.isDoublePress(null, 1000, t), false);
    assert.equal(PG.isDoublePress({ time: NaN, target: t }, 1000, t), false);
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, NaN, t), false);
  });
  it('isDoublePress: relógio retrocedendo (now < previous.time) não é duplo clique', () => {
    const t = {};
    assert.equal(PG.isDoublePress({ time: 10000, target: t }, 5000, t), false);
    assert.equal(PG.isDoublePress({ time: 1000, target: t }, 999, t), false);
  });
  const down = (o) => ({ button: 0, insideUI: false, editable: false, shift: false, multi: false, doubleSequence: false, hasSelected: true, targetInsideSelected: true, ...o });
  it('classifyPressDown: prioridades e combinações contraditórias', () => {
    assert.equal(PG.classifyPressDown(down({})), 'press-selected');
    assert.equal(PG.classifyPressDown(down({ editable: true, shift: true, multi: true, doubleSequence: true })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ insideUI: true, shift: true })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ button: 2, shift: true })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ button: 1 })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ button: undefined })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ button: -1 })), 'ignore');
    assert.equal(PG.classifyPressDown(down({ shift: true, doubleSequence: true })), 'select');
    assert.equal(PG.classifyPressDown(down({ hasSelected: false, targetInsideSelected: true })), 'select');
    assert.equal(PG.classifyPressDown(down({ hasSelected: true, targetInsideSelected: false })), 'select');
    assert.equal(PG.classifyPressDown(down({ multi: true })), 'select');
  });
  const drag = (o) => ({ button: 0, hasSelected: true, insideUI: false, editable: false, shift: false, multi: false, hasParent: true, ...o });
  it('shouldStartDrag: combinações', () => {
    assert.equal(PG.shouldStartDrag(drag({})), true);
    assert.equal(PG.shouldStartDrag(drag({ hasParent: undefined })), true);
    assert.equal(PG.shouldStartDrag(drag({ hasParent: false })), false);
    assert.equal(PG.shouldStartDrag(drag({ hasSelected: false })), false);
    assert.equal(PG.shouldStartDrag(drag({ button: 1 })), false);
    assert.equal(PG.shouldStartDrag(drag({ insideUI: true })), false);
    assert.equal(PG.shouldStartDrag(drag({ editable: true })), false);
    assert.equal(PG.shouldStartDrag(drag({ shift: true })), false);
    assert.equal(PG.shouldStartDrag(drag({ multi: true })), false);
  });
  it('classifyPressDown "press-selected" é consistente com shouldStartDrag', () => {
    for (const shift of [false, true]) for (const multi of [false, true]) for (const editable of [false, true]) {
      const d = PG.classifyPressDown(down({ shift, multi, editable }));
      if (d === 'press-selected') assert.equal(PG.shouldStartDrag(drag({ shift, multi, editable })), true);
      if (shift || multi || editable) assert.notEqual(d, 'press-selected');
    }
  });
});
