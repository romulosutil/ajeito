/**
 * Regressões do QA — contraste WCAG, transparência, gradientes e tokens de cor.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  bundle,
  sessionStoreTs,
  floatingHudTs,
  readFloatingHudSource,
  readSessionStoreSource,
  match,
  methodFromBundle,
  parseCssColorToRgb,
  parseCssColorToRgba,
  compositeLayers,
  contrastRatio,
} from './helpers/qa-regressions-harness.mjs';
import { loadSessionStoreClass } from './helpers/ts-modules.mjs';

describe('QA 1 — Contraste WCAG usa o fundo herdado quando o próprio é transparente', () => {
  const SessionStoreStub = { parseCssColorToRgb };

  function runComposite(chain) {
    // chain: lista de backgroundColor do elemento até o topo
    const els = chain.map((bg) => ({ bg, parentElement: null }));
    for (let i = 0; i < els.length - 1; i++) els[i].parentElement = els[i + 1];
    const fakeWindow = { getComputedStyle: (el) => ({ backgroundColor: el.bg }) };
    const composite = methodFromBundle('compositeSolidBackground', {
      SessionStoreContrast: SessionStoreStub,
      window: fakeWindow,
      parseCssColorToRgba,
      compositeLayers,
    });
    return composite(els[0]);
  }

  it('compõe (alpha blending) camadas translúcidas até a primeira opaca', () => {
    // h2 transparente → card rgba(30,41,59,.6) → body rgb(15,23,42)
    assert.deepEqual(runComposite(['rgba(0, 0, 0, 0)', 'rgba(30, 41, 59, 0.6)', 'rgb(15, 23, 42)']), [24, 34, 52]);
  });

  it('para na primeira camada opaca (ignora ancestrais acima dela)', () => {
    assert.deepEqual(runComposite(['rgb(15, 23, 42)', 'rgb(255, 0, 0)']), [15, 23, 42]);
    assert.deepEqual(runComposite(['rgba(0, 0, 0, 0)', 'rgb(30, 41, 59)', 'rgb(255, 255, 255)']), [30, 41, 59]);
  });

  it('retorna null quando nenhuma camada tem cor visível', () => {
    assert.equal(runComposite(['rgba(0, 0, 0, 0)', 'transparent', 'rgba(0, 0, 0, 0)']), null);
  });

  it('camada translúcida sem ancestral opaco é composta sobre o branco do canvas', () => {
    // 0.5*0 + 0.5*255 = 127.5 → 128
    assert.deepEqual(runComposite(['rgba(0, 0, 0, 0.5)']), [128, 128, 128]);
  });

  it('h2 branco sobre card escuro deixa de ser "FAIL 1:1"', () => {
    const bg = runComposite(['rgba(0, 0, 0, 0)', 'rgba(30, 41, 59, 0.6)', 'rgb(15, 23, 42)']);
    const ratio = contrastRatio([255, 255, 255], bg);
    assert.ok(ratio > 4.5, `contraste esperado > 4.5, obtido ${ratio}`);
    // O bug usava #FFFFFF como fundo: 1:1
    assert.equal(Math.round(contrastRatio([255, 255, 255], [255, 255, 255]) * 100) / 100, 1);
  });

  it('o HUD detecta fundo herdado e não passa um #FFFFFF fictício ao cálculo (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /const ownBgRgb = SessionStore\.parseCssColorToRgb\(bgStyle\.value, true\)/);
      match(text, /const bgIsInherited = !ownBgRgb/);
      match(text, /SessionStore\.resolveBackgroundSampling\(el\)\.primaryHex/);
      match(text, /computeElementContrast\(el, fgHex, bgIsInherited \? undefined : bgHex\)/);
      match(text, /data-bg-inherited="\$\{bgIsInherited \? 'true' : 'false'\}"/);
      match(text, /const getContrastBg = \(\) =>/);
      match(text, /bgPicked = true/);
      match(text, /computeElementContrast\(el, fgInput\?\.value, getContrastBg\(\)\)/);
    }
  });

  it('resolveBackgroundSampling usa compositeSolidBackground no fallback sólido', () => {
    match(sessionStoreTs, /const composited = SessionStoreContrast\.compositeSolidBackground\(el\)/);
    match(bundle, /const composited = SessionStoreContrast\.compositeSolidBackground\(el\)/);
  });
});

describe('QA 18 — Paradas translúcidas do gradiente são compostas sobre o fundo real', () => {
  const extractColorsFromCssString = methodFromBundle('extractColorsFromCssString', {
    SessionStoreContrast: { parseCssColorToRgb },
  });
  const GRAD = 'linear-gradient(to right, rgba(30, 41, 59, 0.8), rgba(30, 41, 59, 0.4))';
  const SLATE_900 = [15, 23, 42];

  it('from-slate-800/80 to-slate-800/40 sobre slate-900 (com ponto médio interpolado)', () => {
    const out = extractColorsFromCssString(GRAD, SLATE_900);
    // Paradas: 0.8*30+0.2*15=27, 0.8*41+0.2*23=37.4→37, 0.8*59+0.2*42=55.6→56
    //          0.4*30+0.6*15=21, 0.4*41+0.6*23=30.2→30, 0.4*59+0.6*42=48.8→49
    // A função também interpola o ponto médio (50%) entre paradas consecutivas.
    assert.deepEqual(out, [
      [27, 37, 56],
      [24, 34, 53],
      [21, 30, 49],
    ]);
  });

  it('texto branco passa AA em todos os pontos (antes: FAIL 2.36:1 falso em #a5a9b1)', () => {
    for (const bg of extractColorsFromCssString(GRAD, SLATE_900)) {
      assert.ok(contrastRatio([255, 255, 255], bg) >= 4.5, `fundo ${bg}`);
    }
    const legacy = extractColorsFromCssString(GRAD);
    assert.deepEqual(legacy[legacy.length - 1], [165, 169, 177]); // #a5a9b1
    assert.ok(contrastRatio([255, 255, 255], [165, 169, 177]) < 3);
  });

  it('sem backdrop mantém o comportamento antigo (parseCssColorToRgb, composição sobre branco)', () => {
    const out = extractColorsFromCssString(GRAD);
    const a = parseCssColorToRgb('rgba(30, 41, 59, 0.8)');
    const b = parseCssColorToRgb('rgba(30, 41, 59, 0.4)');
    assert.deepEqual(out[0], a);
    assert.deepEqual(out[2], b);
    assert.deepEqual(a, [75, 84, 98]);
  });

  it('paradas opacas ignoram o backdrop', () => {
    const out = extractColorsFromCssString('linear-gradient(rgb(10, 20, 30), rgba(40, 50, 60, 1))', SLATE_900);
    assert.deepEqual(out[0], [10, 20, 30]);
    assert.deepEqual(out[2], [40, 50, 60]);
  });

  it('resolveBackgroundSampling passa o fundo composto do elemento do gradiente (fonte e bundle)', () => {
    for (const text of [sessionStoreTs, bundle]) {
      match(text, /foundGradientEl = curr;/);
      match(text, /SessionStoreContrast\.compositeSolidBackground\(foundGradientEl\) \|\| \[255, 255, 255\]/);
      match(text, /SessionStoreContrast\.extractColorsFromCssString\(foundGradientStr, backdrop(?: as [^)]*)?\)/);
    }
    match(sessionStoreTs, /backdrop\?: \[number, number, number\] \| null/);
  });
});

describe('19. HUD: fundo próprio translúcido usa a cor composta (contraste e swatch)', () => {
  const hudSrc = readFloatingHudSource();
  const bundleSrc = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
  for (const [label, src] of [['fonte', hudSrc], ['bundle', bundleSrc]]) {
    it(`${label}: detecta rgba com alfa < 1 e compõe com compositeSolidBackground`, () => {
      assert.ok(src.includes('ownBgIsTranslucent'), 'flag ownBgIsTranslucent ausente');
      // Passa o valor da ABA (bgStyle.value) como cor própria; o composto só alimenta o contraste
      assert.ok(src.includes('SessionStore.compositeSolidBackground(el, bgStyle.value)'), 'composição do fundo próprio ausente');
    });
    it(`${label}: escapeHtml tolera undefined/null`, () => {
      assert.ok(/function escapeHtml\(str\)?[^{]*\{\s*return String\(str \?\? ''\)/.test(src) || src.includes("String(str ?? '')"));
    });
  }
  it('translucidez pelo alfa do parser: rgba(...,0.6), rgb(r g b / 50%), hex8 e oklch com alfa; opaco e alfa 1 não', () => {
    const translucent = (c) => (parseCssColorToRgba(c)?.[3] ?? 1) < 1;
    assert.ok(translucent('rgba(30, 41, 59, 0.6)'));
    assert.ok(translucent('rgb(30 41 59 / .5)'));
    assert.ok(translucent('rgb(30 41 59 / 50%)'));
    assert.ok(translucent('#33415580'));
    assert.ok(translucent('oklch(0.372 0.044 257.287 / 0.5)'));
    assert.ok(!translucent('rgb(30, 41, 59)'));
    assert.ok(!translucent('rgba(30, 41, 59, 1)'));
    assert.ok(!translucent('#334155'));
  });
});

describe('20. Contraste do payload não lê cor no meio de uma transição CSS', () => {
  const ssTs = readSessionStoreSource();
  const bundleSrc = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
  for (const [label, text] of [['fonte', ssTs], ['bundle', bundleSrc]]) {
    it(`${label}: computeElementContrast desliga a transição e restaura o cssText`, () => {
      const start = text.indexOf('static computeElementContrast(');
      assert.ok(start >= 0);
      const body = text.slice(start, start + 1400);
      assert.ok(body.includes("setProperty('transition', 'none', 'important')"));
      assert.ok(body.includes('style.cssText = savedCssText'));
      assert.ok(body.includes('computeElementContrastNow('));
    });
  }
  it('funcional: transição é suspensa durante a leitura e o style volta idêntico', () => {
    const start = bundleSrc.indexOf('static computeElementContrast(');
    const end = bundleSrc.indexOf('static computeElementContrastNow(');
    const method = bundleSrc.slice(start, end).replace(/^static computeElementContrast\([^)]*\)/, 'function computeElementContrast(el, customFgHex, customBgHex)');
    let seenTransition = null;
    const SessionStoreContrast = { computeElementContrastNow: (el) => { seenTransition = el.style._props.transition; return { ok: true }; } };
    const fn = new Function('SessionStoreContrast', `${method}; return computeElementContrast;`)(SessionStoreContrast);
    const style = {
      _props: {}, cssText: 'background-color: rgb(46, 16, 101); transition-property: all;',
      setProperty(k, v) { this._props[k] = v; },
    };
    assert.deepEqual(fn({ style }), { ok: true });
    assert.equal(seenTransition, 'none');
    assert.equal(style.cssText, 'background-color: rgb(46, 16, 101); transition-property: all;');
  });
});

describe('22. Cor de token oficial vira classe do token (bg-violet-950), não bg-[#hex]', () => {
  const ssTs = readSessionStoreSource();
  const bundleSrc = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
  for (const [label, text] of [['fonte', ssTs], ['bundle', bundleSrc]]) {
    it(`${label}: tokenIntent usa prefixo bg/text/border e vem antes da inferência arbitrária`, () => {
      assert.ok(text.includes("backgroundColor: 'bg', color: 'text', borderColor: 'border'"));
      const i = text.indexOf('options.tailwindIntent ||\n');
      const slice = text.slice(text.indexOf('let twIntent ='), text.indexOf('let twIntent =') + 250);
      assert.ok(/options\.tailwindIntent \|\|\s*tokenIntent \|\|\s*SessionStoreTailwind\.inferTailwindIntent/.test(slice), slice);
      assert.ok(i >= -1);
    });
  }
});

describe('23. Fundo sólido opaco mais próximo encerra a busca (gradiente/imagem de ancestral acima não conta)', () => {
  // Executa o SessionStore REAL compilado de src-canvas (sem regex no bundle).
  class FakeHTMLElement {}
  function node({ bg = 'rgba(0, 0, 0, 0)', bgImage = 'none', parent = null, img = null } = {}) {
    const n = new FakeHTMLElement();
    n.cs = { backgroundColor: bg, backgroundImage: bgImage, color: 'rgb(15, 23, 42)', fontSize: '16px', fontWeight: '400' };
    n.parentElement = parent;
    n.querySelector = () => img;
    n.getBoundingClientRect = () => ({ left: 10, right: 110, top: 10, bottom: 40, width: 100, height: 30 });
    return n;
  }
  function loadStore() {
    const window = {
      innerWidth: 1280,
      innerHeight: 800,
      location: { href: 'http://localhost/', pathname: '/' },
      getComputedStyle: (el) => el.cs,
    };
    return loadSessionStoreClass({ window, document: {}, extra: { HTMLElement: FakeHTMLElement } });
  }
  const GRADIENT = 'linear-gradient(90deg, rgb(124, 58, 237), rgb(219, 39, 119))';

  it('reprova 4,496:1 e sugere uma cor que de fato atinge 4,5:1', () => {
    const SessionStore = loadStore();
    const text = node({ bg: '#ffffff' });
    text.cs.color = '#777773';

    const result = SessionStore.computeElementContrast(text);
    assert.equal(result.wcagLevel, 'FAIL');
    assert.equal(result.contrastRatio, 4.49);
    assert.equal(result.canAutoFix, true);
    assert.notEqual(result.autoFixHex, text.cs.color);
    assert.ok(SessionStore.computeElementContrast(text, result.autoFixHex).contrastRatio >= 4.5);
  });

  it('card branco opaco dentro de seção com gradiente → sólido do card (não o gradiente)', () => {
    const SessionStore = loadStore();
    const section = node({ bg: 'rgb(15, 23, 42)', bgImage: GRADIENT });
    const card = node({ bg: 'rgb(255, 255, 255)', parent: section });
    const text = node({ parent: card });
    const out = SessionStore.resolveBackgroundSampling(text);
    assert.equal(out.backgroundType, 'solid');
    assert.deepEqual(out.sampledBackgrounds, ['#ffffff']);
    // Texto escuro sobre o card branco: AAA (era FAIL medido contra o gradiente da seção).
    assert.equal(SessionStore.computeElementContrast(text).wcagLevel, 'AAA');
  });

  it('o próprio elemento opaco também é barreira', () => {
    const SessionStore = loadStore();
    const section = node({ bgImage: GRADIENT });
    const badge = node({ bg: 'rgb(30, 41, 59)', parent: section });
    const out = SessionStore.resolveBackgroundSampling(badge);
    assert.equal(out.backgroundType, 'solid');
    assert.deepEqual(out.sampledBackgrounds, ['#1e293b']);
  });

  it('gradiente no PRÓPRIO elemento opaco continua valendo (fica por cima da cor)', () => {
    const SessionStore = loadStore();
    const card = node({ bg: 'rgb(255, 255, 255)', bgImage: GRADIENT });
    const text = node({ parent: card });
    const out = SessionStore.resolveBackgroundSampling(text);
    assert.equal(out.backgroundType, 'gradient');
    assert.ok(out.sampledBackgrounds.includes('#7c3aed'), out.sampledBackgrounds.join(','));
  });

  it('card translúcido não é barreira: o gradiente da seção atrás continua contando', () => {
    const SessionStore = loadStore();
    const section = node({ bgImage: GRADIENT });
    const card = node({ bg: 'rgba(255, 255, 255, 0.1)', parent: section });
    const text = node({ parent: card });
    assert.equal(SessionStore.resolveBackgroundSampling(text).backgroundType, 'gradient');
  });

  it('<img> de um ancestral acima do card opaco não vira fundo; url() acima também não', () => {
    const SessionStore = loadStore();
    const heroImg = new FakeHTMLElement();
    heroImg.contains = () => false;
    heroImg.getBoundingClientRect = () => ({ left: 0, right: 1000, top: 0, bottom: 600, width: 1000, height: 600 });
    const hero = node({ bgImage: 'url("hero.jpg")', img: heroImg });
    const card = node({ bg: 'rgb(255, 255, 255)', parent: hero });
    const text = node({ parent: card });
    const out = SessionStore.resolveBackgroundSampling(text);
    assert.equal(out.backgroundType, 'solid');
    assert.deepEqual(out.sampledBackgrounds, ['#ffffff']);
  });

  it('composição alfa mantida: camada translúcida sobre o card opaco', () => {
    const SessionStore = loadStore();
    const section = node({ bgImage: GRADIENT });
    const card = node({ bg: 'rgb(255, 255, 255)', parent: section });
    const overlay = node({ bg: 'rgba(0, 0, 0, 0.5)', parent: card });
    const text = node({ parent: overlay });
    const out = SessionStore.resolveBackgroundSampling(text);
    assert.equal(out.backgroundType, 'solid');
    assert.deepEqual(out.sampledBackgrounds, ['#808080']);
  });
});
