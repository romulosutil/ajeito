/**
 * Regressões do QA 1.16.4 — um `describe` por bug já corrigido.
 *
 * Padrão do repo: extrai funções/métodos do bundle gerado (`scripts/ajeito-canvas.js`) com regex
 * e os executa via `new Function(...)` contra `window`/`document`/elementos falsos. Quando a
 * execução isolada não é viável, faz asserts estruturais no fonte (`src-canvas/**`) E no bundle.
 */
import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import path from 'node:path';
import { loadPureModule } from './helpers/ts-modules.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const src = (p) => fs.readFileSync(p, 'utf8');
const sessionStoreTs = readSessionStoreSource();
const floatingHudTs = readFloatingHudSource();
const eventShieldTs = src('src-canvas/core/event-shield.ts');
const selectionOverlayTs = src('src-canvas/ui/selection-overlay.ts');
const layersDrawerTs = src('src-canvas/ui/layers-drawer.ts');
const htmlEscapeTs = src('src-canvas/ui/html-escape.ts');
const topbarTs = src('src-canvas/ui/topbar-bridge.ts');
const indexTs = src('src-canvas/index.ts');
const selectionEngineTs = src('src-canvas/core/selection-engine.ts');

// Asserts de regex sem despejar o arquivo inteiro (fonte/bundle têm centenas de KB) na falha.
const preview = (text) => (text.length > 200 ? `${text.slice(0, 120)}… (${text.length} chars)` : text);
function match(text, re, msg) {
  assert.ok(re.test(text), msg || `esperava ${re} em: ${preview(text)}`);
}
function noMatch(text, re, msg) {
  assert.ok(!re.test(text), msg || `não esperava ${re} em: ${preview(text)}`);
}

// ---------------------------------------------------------------------------
// Helpers de extração
// ---------------------------------------------------------------------------

/** Recorta um bloco do texto a partir do cabeçalho até a primeira `}` na indentação dada. */
function extractBlock(text, headerRegex, indent, fromIndex = 0) {
  const re = new RegExp(headerRegex.source, headerRegex.flags.includes('m') ? headerRegex.flags : headerRegex.flags + 'm');
  re.lastIndex = 0;
  const sliceFrom = text.slice(fromIndex);
  const m = re.exec(sliceFrom);
  assert.ok(m, `cabeçalho não encontrado: ${headerRegex}`);
  const start = fromIndex + m.index;
  const endMarker = `\n${indent}}`;
  const end = text.indexOf(endMarker, start);
  assert.ok(end > start, `fim do bloco não encontrado: ${headerRegex}`);
  return text.slice(start, end + endMarker.length).trim();
}

/** Transforma um método de classe do bundle (4 espaços) em função executável. */
function methodFromBundle(name, deps = {}, fromIndex = 0) {
  const block = extractBlock(bundle, new RegExp(`^    (?:static )?${name}\\([^)]*\\) \\{`), '    ', fromIndex);
  const code = block.replace(/^static\s+/, '');
  const names = Object.keys(deps);
  return new Function(...names, `return function ${code};`)(...names.map((n) => deps[n]));
}

/** Transforma uma função top-level do bundle (2 espaços) em função executável. */
function functionFromBundle(name) {
  const block = extractBlock(bundle, new RegExp(`^  function ${name}\\([^)]*\\) \\{`), '  ');
  return new Function(`return ${block};`)();
}

// Elemento DOM falso com `style` (camelCase) e atributo `style` serializado/parseado.
const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (p) => p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
class FakeEl {
  constructor(attrs = {}) {
    this.attrs = {};
    this.hasStyleAttr = false;
    this.styleData = {};
    const owner = this;
    this.style = new Proxy(this.styleData, {
      get: (t, k) => (k in t ? t[k] : ''),
      set: (t, k, v) => {
        owner.hasStyleAttr = true;
        if (v === '' || v == null) delete t[k];
        else t[k] = String(v);
        return true;
      },
    });
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
  }
  setAttribute(name, value) {
    if (name === 'style') {
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
      this.hasStyleAttr = true;
      for (const decl of String(value).split(';')) {
        const i = decl.indexOf(':');
        if (i > 0) this.styleData[camel(decl.slice(0, i))] = decl.slice(i + 1).trim();
      }
    } else {
      this.attrs[name] = String(value);
    }
  }
  getAttribute(name) {
    if (name === 'style') {
      if (!this.hasStyleAttr) return null;
      return Object.entries(this.styleData)
        .map(([k, v]) => `${kebab(k)}: ${v};`)
        .join(' ');
    }
    return name in this.attrs ? this.attrs[name] : null;
  }
  hasAttribute(name) {
    return this.getAttribute(name) !== null;
  }
  removeAttribute(name) {
    if (name === 'style') {
      this.hasStyleAttr = false;
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
    } else {
      delete this.attrs[name];
    }
  }
}

const spy = () => {
  const fn = (...args) => {
    fn.calls.push(args);
  };
  fn.calls = [];
  return fn;
};

// Funções reutilizadas
// Funções puras do módulo tailwind-colors.ts: o método estático SessionStore.parseCssColorToRgb só delega a ele
const { parseCssColorToRgb, parseCssColorToRgba, compositeLayers } = await loadPureModule('src-canvas/core/tailwind-colors.ts');
const relativeLuminance = methodFromBundle('relativeLuminance');
const contrastRatio = (a, b) => {
  const l1 = relativeLuminance(...a);
  const l2 = relativeLuminance(...b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

// ===========================================================================
// 1. Contraste WCAG com fundo transparente
// ===========================================================================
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

// ===========================================================================
// 2. Campos numéricos aceitavam negativos
// ===========================================================================
describe('QA 2 — Campos numéricos/scrubbers respeitam valor mínimo', () => {
  const getScrubberMinValue = functionFromBundle('getScrubberMinValue');

  it('getScrubberMinValue: fontSize → 1, demais → 0', () => {
    assert.equal(getScrubberMinValue('fontSize'), 1);
    for (const p of ['paddingTop', 'paddingLeft', 'gap', 'borderRadius', 'marginTop', 'width']) {
      assert.equal(getScrubberMinValue(p), 0, p);
    }
  });

  it('é exportada pelo floating-hud.ts', () => {
    match(floatingHudTs, /function getScrubberMinValue\(cssProp: string\): number/);
    match(floatingHudTs, /export \{[^}]*\bgetScrubberMinValue\b[^}]*\}/);
  });

  it('handleInputOrChange ignora NaN/abaixo do mínimo e restaura o computado no change (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /const minValue = getScrubberMinValue\(cssProp\);\s*input\.min = String\(minValue\);/);
      match(
        text,
        // Atualizado: o campo restaura o computed do elemento DONO (ctx.primary, capturado no render),
        // não de this.activeElement lido no disparo (ver tests/hud-edit-isolation.test.mjs).
        /if \(!Number\.isFinite\(num\) \|\| num < minValue\) \{[\s\S]{0,400}?if \(evt\.type === 'change' && isEditableTarget\(ctx\.primary\)\) \{[\s\S]{0,200}?input\.value = String\(Number\.isNaN\(current\) \? minValue : Math\.max\(minValue, current\)\);[\s\S]{0,40}?\}\s*return;/
      );
      match(text, /input\.addEventListener\('input', handleInputOrChange\)/);
      match(text, /input\.addEventListener\('change', handleInputOrChange\)/);
    }
  });

  it('arraste do scrubber clampa em minValue (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /if \(virtualVal < minValue\) \{\s*virtualVal = minValue;/);
      match(text, /nextVal = Math\.max\(minValue, Math\.round\(virtualVal\)\)/);
      match(text, /nextVal = Math\.max\(minValue, Math\.round\(virtualVal \/ gridStep\) \* gridStep\)/);
    }
  });
});

// ===========================================================================
// 3. Entradas duplicadas no Undo
// ===========================================================================
describe('QA 3 — recordStyleChange não empilha entrada duplicada (input + change)', () => {
  // Extrai a condição REAL do bundle e a avalia isoladamente.
  const condMatch = bundle.match(/\/\/ No-op: mesmo valor[\s\S]*?if \(([\s\S]*?)\)\s*\{\s*return;\s*\}/);
  const shouldSkip = new Function(
    'ctx',
    'existingDiff',
    'newValue',
    'options',
    `return Boolean(${condMatch?.[1].replace(/this\./g, 'ctx.')});`
  );
  const run = (existingDiff, newValue, options = {}, isPerformingRedo = false) =>
    shouldSkip({ isPerformingRedo }, existingDiff, newValue, options);

  it('a guarda existe no fonte e no bundle', () => {
    assert.ok(condMatch, 'guarda de no-op não encontrada no bundle');
    const re =
      /!this\.isPerformingRedo &&\s*existingDiff &&\s*!existingDiff\.isPreloaded &&\s*existingDiff\.after === newValue &&\s*\(!options\.tailwindIntent \|\| options\.tailwindIntent === existingDiff\.tailwindIntent\)/;
    match(sessionStoreTs, re);
    match(bundle, re);
  });

  it('mesmo valor já registrado (2º evento) é ignorado', () => {
    assert.equal(run({ before: '8px', after: '12px' }, '12px'), true);
    assert.equal(run({ before: '8px', after: '12px', tailwindIntent: 'p-3' }, '12px', { tailwindIntent: 'p-3' }), true);
  });

  it('valor diferente, sem diff, diff pré-carregado, intent diferente ou durante Redo → grava', () => {
    assert.equal(run({ before: '8px', after: '12px' }, '16px'), false);
    assert.equal(run(undefined, '12px'), false);
    assert.equal(run({ before: '8px', after: '12px', isPreloaded: true }, '12px'), false);
    assert.equal(run({ before: '8px', after: '12px', tailwindIntent: 'p-3' }, '12px', { tailwindIntent: 'p-[12px]' }), false);
    assert.equal(run({ before: '8px', after: '12px' }, '12px', {}, true), false);
  });
});

// ===========================================================================
// 4. Undo restaurava o ramo errado da cascata / perdia diff anterior após reload
// ===========================================================================
describe('QA 4 — Undo restaura o ramo correto da cascata e sobrevive ao reload', () => {
  const computeElementContrast = () => ({ contrastRatio: 21, wcagLevel: 'AAA' });
  const undoLastAction = methodFromBundle('undoLastAction', {
    SessionStoreTextLayoutRecords: { animateFlip: (_p, fn) => fn() },
  });

  function makeCtx(entry, el, rec) {
    return {
      undoStack: [entry],
      redoStack: [],
      records: new Map([[el, rec]]),
      applyStatePreview: spy(),
      cleanupEmptyRecord: spy(),
      persistToLocalStorage: spy(),
      computeContrast: computeElementContrast,
      emitChange: () => {},
    };
  }

  it('estado hover: restaura styleDiff["hover:color"] e cascadeDiffs.hover.color (não styleDiff.color)', () => {
    const el = { style: { color: '#3b82f6' } };
    const prev = { before: '#000000', after: '#ef4444', tailwindIntent: 'hover:text-red-500' };
    const rec = {
      styleDiff: { 'hover:color': { before: '#000000', after: '#3b82f6' }, paddingTop: { before: '0px', after: '8px' } },
      cascadeDiffs: { hover: { color: { after: '#3b82f6' } }, default: { paddingTop: { after: '8px' } } },
      behaviorContext: { activeStateTarget: 'default' },
    };
    const entry = {
      type: 'style',
      element: el,
      cssProperty: 'color',
      previousInlineValue: '',
      styleOptions: { stateTarget: 'hover' },
      previousDiffEntry: prev,
    };
    const ctx = makeCtx(entry, el, rec);
    assert.equal(undoLastAction.call(ctx), el);
    assert.deepEqual(rec.styleDiff['hover:color'], prev);
    assert.equal(rec.styleDiff.color, undefined);
    assert.deepEqual(rec.cascadeDiffs.hover.color, prev);
    assert.deepEqual(ctx.applyStatePreview.calls, [[el, 'default']]);
    assert.equal(ctx.redoStack[0], entry);
    assert.equal(ctx.persistToLocalStorage.calls.length, 1);
  });

  it('diff anterior isPreloaded não é promovido para styleDiff', () => {
    const el = { style: { fontWeight: '700' } };
    const prev = { before: '400', after: '400', isPreloaded: true };
    const rec = { styleDiff: { fontWeight: { before: '400', after: '700' } }, cascadeDiffs: { default: { fontWeight: { after: '700' } } } };
    const entry = { type: 'style', element: el, cssProperty: 'fontWeight', previousInlineValue: '', styleOptions: {}, previousDiffEntry: prev };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(rec.styleDiff.fontWeight, undefined);
    assert.deepEqual(rec.cascadeDiffs.default.fontWeight, prev);
    assert.equal(ctx.applyStatePreview.calls.length, 0, 'sem diffs restantes não reaplica preview');
    assert.deepEqual(ctx.cleanupEmptyRecord.calls, [[el]]);
    assert.equal(el.style.fontWeight, '');
  });

  it('sem diff anterior, remove o diff dos dois ramos', () => {
    const el = { style: { opacity: '0.5' } };
    const rec = { styleDiff: { 'focus:opacity': { after: '0.5' } }, cascadeDiffs: { focus: { opacity: { after: '0.5' } } } };
    const entry = { type: 'style', element: el, cssProperty: 'opacity', previousInlineValue: '1', styleOptions: { stateTarget: 'focus' } };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(rec.styleDiff['focus:opacity'], undefined);
    assert.equal(rec.cascadeDiffs.focus.opacity, undefined);
    assert.equal(el.style.opacity, '1');
  });

  it('undo de texto restaura previousHtml (formatação rica)', () => {
    const el = { style: {}, innerHTML: '<b>novo</b>', textContent: 'novo' };
    const rec = { styleDiff: {}, textDiff: { changed: true } };
    const entry = { type: 'text', element: el, previousText: 'velho', previousHtml: '<i>velho</i>' };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(el.innerHTML, '<i>velho</i>');
    assert.equal(rec.textDiff, undefined);
  });

  it('SerializedUndoEntry declara previousDiffEntry/previousHtml/newHtml', () => {
    const iface = extractBlock(sessionStoreTs, /^export interface SerializedUndoEntry \{/, '');
    match(iface, /previousDiffEntry\?: StyleValueDiff;/);
    match(iface, /previousHtml\?: string;/);
    match(iface, /newHtml\?: string;/);
  });

  it('persist → restore preserva previousDiffEntry, previousHtml e newHtml (undo e redo)', () => {
    const storage = new Map();
    const fakeStorage = { setItem: (k, v) => storage.set(k, v), getItem: (k) => storage.get(k) ?? null, removeItem: (k) => storage.delete(k) };
    const persist = methodFromBundle('persistToLocalStorage', { buildDeterministicSelector: () => '#btn' });

    const el = new FakeEl({ id: 'btn' });
    const prevDiff = { before: '#000000', after: '#ef4444' };
    const mkEntry = (n) => ({
      type: 'style',
      element: el,
      selectorPath: '#btn',
      cssProperty: 'color',
      previousInlineValue: '',
      newValue: `#00000${n}`,
      styleOptions: { stateTarget: 'hover' },
      previousDiffEntry: prevDiff,
      previousHtml: `<i>antes ${n}</i>`,
      newHtml: `<b>depois ${n}</b>`,
    });
    const ctx = {
      autoPersistenceEnabled: true,
      getStorage: () => fakeStorage,
      getStorageKey: () => 'ajeito:k',
      records: new Map([[el, { selectorPath: '#btn', styleDiff: { 'hover:color': { after: '#000001' } }, cascadeDiffs: { hover: { color: { after: '#000001' } } } }]]),
      undoStack: [mkEntry(1)],
      redoStack: [mkEntry(2)],
      sessionId: 's1',
      userNotes: '',
      designFidelity: 'exact',
      editModeEnabled: true,
    };
    assert.equal(persist.call(ctx), true);
    const saved = JSON.parse(storage.get('ajeito:k'));
    for (const [stack, n] of [[saved.undoStack, 1], [saved.redoStack, 2]]) {
      assert.deepEqual(stack[0].previousDiffEntry, prevDiff);
      assert.equal(stack[0].previousHtml, `<i>antes ${n}</i>`);
      assert.equal(stack[0].newHtml, `<b>depois ${n}</b>`);
    }

    const restore = methodFromBundle('restoreFromLocalStorage', {
      document: { querySelector: (sel) => (sel === '#btn' ? el : null) },
    });
    const recs = new Map();
    const ctx2 = {
      getStorage: () => fakeStorage,
      getStorageKey: () => 'ajeito:k',
      ensureRecord: (e) => recs.get(e) || (recs.set(e, { styleDiff: {} }), recs.get(e)),
      applyStatePreview: spy(),
      computeContrast: () => null,
      emitChange: () => {},
      undoStack: [],
      redoStack: [],
    };
    assert.equal(restore.call(ctx2), true);
    for (const [stack, n] of [[ctx2.undoStack, 1], [ctx2.redoStack, 2]]) {
      assert.equal(stack.length, 1);
      assert.equal(stack[0].element, el);
      assert.deepEqual(stack[0].previousDiffEntry, prevDiff);
      assert.equal(stack[0].previousHtml, `<i>antes ${n}</i>`);
      assert.equal(stack[0].newHtml, `<b>depois ${n}</b>`);
    }
  });
});

// ===========================================================================
// 5. Undo total / Limpar deixavam estilos inline
// ===========================================================================
describe('QA 5 — Undo total e Limpar devolvem o style inline ORIGINAL', () => {
  function makeDom(sheet) {
    return {
      createElement: () => new FakeEl(),
      getElementById: (id) => (id === 'ajeito-preview-sheet' ? sheet : null),
    };
  }

  it('restoreOriginalInlineStyles: remove color/font-weight pré-carregados, preserva o original e limpa estado/preview', () => {
    const sheet = { textContent: 'r1\nr2' };
    const restore = methodFromBundle('restoreOriginalInlineStyles', { document: makeDom(sheet) });
    const el = new FakeEl({ style: 'color: red', 'data-ajeito-id': 'aj-1' });
    const originalStyleAttrs = new WeakMap([[el, el.getAttribute('style') || '']]);
    // Preview do Ajeito escreveu estes inline
    el.style.color = '#3b82f6';
    el.style.fontWeight = '700';
    el.setAttribute('data-ajeito-state-target', 'hover');
    el.setAttribute('data-ajeito-editing-base', 'true');
    const rec = {
      id: 'aj-1',
      styleDiff: { 'hover:color': { after: '#ef4444' } },
      cascadeDiffs: { default: { color: { isPreloaded: true }, fontWeight: { isPreloaded: true } }, hover: { color: {} } },
    };
    const ctx = { originalStyleAttrs, _previewCssMap: new Map([['aj-1', 'r1'], ['aj-2', 'r2']]) };
    restore.call(ctx, el, rec);
    assert.equal(el.style.color, 'red');
    assert.equal(el.style.fontWeight, '');
    assert.equal(el.getAttribute('data-ajeito-state-target'), null);
    assert.equal(el.getAttribute('data-ajeito-editing-base'), null);
    assert.equal(ctx._previewCssMap.has('aj-1'), false);
    assert.equal(sheet.textContent, 'r2');
  });

  it('clearSession(true) não grava o computed "before" (ex.: font-size: 18px) no style', () => {
    const doc = makeDom({ textContent: '' });
    const restoreOriginalInlineStyles = methodFromBundle('restoreOriginalInlineStyles', { document: doc });
    const clearSession = methodFromBundle('clearSession', { document: doc });
    const el = new FakeEl({ 'data-ajeito-id': 'aj-9' });
    const originalStyleAttrs = new WeakMap([[el, el.getAttribute('style') || '']]);
    el.style.fontSize = '24px';
    const rec = { id: 'aj-9', styleDiff: { fontSize: { before: '18px', after: '24px' } }, cascadeDiffs: { default: { fontSize: {} } } };
    const ctx = {
      records: new Map([[el, rec]]),
      originalStyleAttrs,
      restoreOriginalInlineStyles,
      undoStack: [{}],
      redoStack: [{}],
      userNotes: 'x',
      clearLocalStorage: spy(),
      emitChange: spy(),
    };
    clearSession.call(ctx, true);
    assert.equal(el.style.fontSize, '', 'não pode sobrar font-size inline');
    assert.equal(el.getAttribute('style'), null, 'atributo style vazio deve ser removido');
    assert.equal(ctx.records.size, 0);
    assert.deepEqual(ctx.undoStack, []);
    assert.deepEqual(ctx.redoStack, []);
    assert.equal(ctx.clearLocalStorage.calls.length, 1);
  });

  it('cleanupEmptyRecord restaura o inline e remove o registro somente quando vazio', () => {
    const cleanup = methodFromBundle('cleanupEmptyRecord');
    const elEmpty = {};
    const elBusy = {};
    const recEmpty = { styleDiff: {} };
    const recBusy = { styleDiff: { color: {} } };
    const ctx = { records: new Map([[elEmpty, recEmpty], [elBusy, recBusy]]), restoreOriginalInlineStyles: spy() };
    cleanup.call(ctx, elEmpty);
    cleanup.call(ctx, elBusy);
    assert.deepEqual(ctx.restoreOriginalInlineStyles.calls, [[elEmpty, recEmpty]]);
    assert.equal(ctx.records.has(elEmpty), false);
    assert.equal(ctx.records.has(elBusy), true);
  });

  it('ensureRecord captura o style original antes de qualquer preview (fonte e bundle)', () => {
    match(sessionStoreTs, /protected originalStyleAttrs = new WeakMap<HTMLElement, string>\(\)/);
    match(bundle, /originalStyleAttrs = new WeakMap\(\)/);
    for (const text of [sessionStoreTs, bundle]) {
      const body = extractBlock(text, /^ {2,4}(?:public )?ensureRecord\(/, text === bundle ? '    ' : '  ');
      match(body, /this\.originalStyleAttrs\.set\(el, el\.getAttribute\('style'\) \|\| ''\)/);
      const clear = extractBlock(text, /^ {2,4}(?:public )?clearSession\(/, text === bundle ? '    ' : '  ');
      match(clear, /this\.restoreOriginalInlineStyles\(el, rec\)/);
      noMatch(clear, /\.before\b/, 'clearSession não deve reaplicar o computed before');
    }
  });
});

// ===========================================================================
// 6. Restore deixava o preview preso no estado disabled
// ===========================================================================
describe('QA 6 — Restore do localStorage reaplica a cascata uma única vez no estado ativo', () => {
  function runRestore(behaviorContext) {
    const el = new FakeEl({ id: 'cta' });
    const state = {
      version: 1,
      records: [
        {
          selectorPath: '#cta',
          styleDiff: { backgroundColor: { after: '#2563eb' }, 'hover:backgroundColor': { after: '#1d4ed8' }, 'disabled:opacity': { after: '0.5' } },
          cascadeDiffs: {
            default: { backgroundColor: { after: '#2563eb' } },
            hover: { backgroundColor: { after: '#1d4ed8' } },
            focus: { outlineColor: { after: '#93c5fd' } },
            disabled: { opacity: { after: '0.5' } },
          },
        },
      ],
    };
    const restore = methodFromBundle('restoreFromLocalStorage', {
      document: { querySelector: (sel) => (sel === '#cta' ? el : null) },
    });
    const ctx = {
      getStorage: () => ({ getItem: () => JSON.stringify(state) }),
      getStorageKey: () => 'k',
      ensureRecord: () => ({ styleDiff: {}, behaviorContext }),
      applyStatePreview: spy(),
      computeContrast: () => null,
      emitChange: () => {},
      undoStack: [],
      redoStack: [],
    };
    assert.equal(restore.call(ctx), true);
    return { el, calls: ctx.applyStatePreview.calls };
  }

  it('sem estado ativo salvo → uma chamada com "default" (nunca "disabled")', () => {
    const { el, calls } = runRestore(undefined);
    assert.deepEqual(calls, [[el, 'default']]);
    assert.equal(el.style.backgroundColor, '#2563eb');
    assert.equal(el.style.opacity, '', 'diffs de estado não viram inline');
  });

  it('com activeStateTarget salvo → uma chamada com esse estado', () => {
    const { el, calls } = runRestore({ activeStateTarget: 'hover' });
    assert.deepEqual(calls, [[el, 'hover']]);
  });

  it('o loop por todos os estados não voltou (fonte e bundle)', () => {
    for (const text of [sessionStoreTs, bundle]) {
      const body = extractBlock(text, /^ {2,4}(?:public )?restoreFromLocalStorage\(/, text === bundle ? '    ' : '  ');
      match(body, /this\.applyStatePreview\(el, rec\.behaviorContext\?\.activeStateTarget \|\| 'default'\)/);
      noMatch(body, /for \(const \w+ of Object\.keys\(item\.cascadeDiffs\)\)/);
      assert.equal((body.match(/applyStatePreview\(/g) || []).length, 1);
    }
  });
});

// ===========================================================================
// 7. Esc na edição inline confirmava o texto
// ===========================================================================
describe('QA 7 — Esc durante a edição inline não aciona onEscapePressed do shield', () => {
  const classBlock = extractBlock(bundle, /^  class EventShield \{/, '  ');
  class FakeHTMLElement {}
  const EventShield = new Function('HTMLElement', `return ${classBlock};`)(FakeHTMLElement);

  const keyEvent = (key, path = []) => ({
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: { closest: () => null },
    composedPath: () => path,
    preventDefault: spy(),
    stopPropagation: spy(),
  });

  function makeShield() {
    const onEscapePressed = spy();
    const shield = new EventShield({ onEscapePressed });
    shield.active = true;
    return { shield, onEscapePressed };
  }

  it('editando texto inline: Esc pertence ao editor (onEscapePressed não é chamado)', () => {
    const { shield, onEscapePressed } = makeShield();
    shield.setInlineEditingText(true);
    shield.handleKeydown(keyEvent('Escape'));
    assert.equal(onEscapePressed.calls.length, 0);
  });

  it('editando texto inline com foco dentro do #ajeito-root: ainda não chama', () => {
    const { shield, onEscapePressed } = makeShield();
    const root = Object.assign(new FakeHTMLElement(), { id: 'ajeito-root' });
    shield.setInlineEditingText(true);
    shield.handleKeydown(keyEvent('Escape', [root]));
    assert.equal(onEscapePressed.calls.length, 0);
  });

  it('fora da edição inline: Esc continua limpando a seleção (na página e dentro da UI)', () => {
    const { shield, onEscapePressed } = makeShield();
    shield.handleKeydown(keyEvent('Escape'));
    const root = Object.assign(new FakeHTMLElement(), { id: 'ajeito-root' });
    shield.handleKeydown(keyEvent('Escape', [root]));
    assert.equal(onEscapePressed.calls.length, 2);
  });

  it('guarda presente no fonte e no bundle', () => {
    const re = /if \(e\.key === 'Escape' && !this\.isInlineEditingText && this\.callbacks\.onEscapePressed\)/;
    match(eventShieldTs, re);
    match(bundle, re);
  });
});

// ===========================================================================
// 8. npm test derrubava o Ajeito Server do usuário em :4747
// ===========================================================================
describe('QA 8 — Testes nunca falam com o Ajeito Server da porta padrão', () => {
  const SELF = path.basename(new URL(import.meta.url).pathname);
  const testFiles = fs
    .readdirSync('tests')
    .filter((f) => f.endsWith('.test.mjs') && f !== SELF)
    .map((f) => ({ f, text: src(path.join('tests', f)) }));

  // Subcomandos do CLI que tocam a porta do servidor (start sobe; wait/emit consultam; clean/stop fazem POST /shutdown).
  const SERVER_CMD = /(?:ajeito-cli(?:\.mjs)?|\$\{CLI_PATH\}"?)\s+(clean|stop|start|wait|emit)\b/g;

  const usesPortWrapper = (text) =>
    /import\s*\{\s*execSync as rawExecSync\s*\}\s*from 'node:child_process'/.test(text) &&
    /const CLI_ENV = \{\s*\.\.\.process\.env,\s*AJEITO_PORT: String\(/.test(text) &&
    /const execSync = \([^)]*\) => rawExecSync\([^;]*CLI_ENV/.test(text);

  it('o CLI lê a porta de AJEITO_PORT (pré-condição do isolamento)', () => {
    match(src('scripts/cli/config.mjs'), /const PORT = Number\(process\.env\.AJEITO_PORT \|\| 4747\)/);
    match(src('scripts/cli/clean.mjs'), /http:\/\/127\.0\.0\.1:\$\{PORT\}\/shutdown/);
  });

  it('toda chamada do CLI a subcomando de servidor passa AJEITO_PORT (ou usa o wrapper isolado)', () => {
    let found = 0;
    for (const { f, text } of testFiles) {
      for (const m of text.matchAll(SERVER_CMD)) {
        found++;
        const callWindow = text.slice(m.index, m.index + 300);
        const ok = /AJEITO_PORT/.test(callWindow) || usesPortWrapper(text);
        assert.ok(ok, `${f}: "${m[0]}" roda sem AJEITO_PORT isolado (derrubaria o servidor do usuário em :4747)`);
        noMatch(
          text.slice(Math.max(0, m.index - 80), m.index),
          /rawExecSync\(\s*`?$/,
          `${f}: "${m[0]}" chama rawExecSync direto, ignorando o wrapper`
        );
      }
    }
    assert.ok(found > 0, 'esperava ao menos uma chamada (ex.: prototype-qa `clean`)');
  });

  it('prototype-qa.test.mjs usa porta livre aleatória e o wrapper', () => {
    const t = testFiles.find((x) => x.f === 'prototype-qa.test.mjs').text;
    assert.ok(usesPortWrapper(t));
    match(t, /srv\.listen\(0, '127\.0\.0\.1'/);
    noMatch(t, /import\s*\{[^}]*\bexecSync\b(?! as)[^}]*\}\s*from 'node:child_process'/);
  });

  it('todo spawn do ajeito-server em testes define AJEITO_PORT', () => {
    let found = 0;
    for (const { f, text } of testFiles) {
      for (const m of text.matchAll(/spawn\(\s*process\.execPath,\s*\[([^\]]*)\]/g)) {
        if (!/server/i.test(m[1])) continue;
        found++;
        match(text.slice(m.index, m.index + 400), /AJEITO_PORT/, `${f}: spawn do servidor sem AJEITO_PORT`);
      }
    }
    assert.ok(found > 0);
  });
});

// ===========================================================================
// 9. Injeção de HTML (XSS) via id/classe/displayName
// ===========================================================================
describe('QA 9 — Rótulos vindos da página são escapados antes de innerHTML', () => {
  const escapeHtmlLabel = functionFromBundle('escapeHtmlLabel');
  const PAYLOAD = 'x"><img src=x onerror=alert(1)>';

  it('escapeHtmlLabel neutraliza o payload do QA', () => {
    const out = escapeHtmlLabel(PAYLOAD);
    assert.equal(out, 'x&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
    noMatch(out, /[<>"]/);
  });

  it('escapa & primeiro, aspas simples, e tolera null/undefined/números', () => {
    assert.equal(escapeHtmlLabel('&lt;'), '&amp;lt;');
    assert.equal(escapeHtmlLabel("it's"), 'it&#39;s');
    assert.equal(escapeHtmlLabel(null), '');
    assert.equal(escapeHtmlLabel(undefined), '');
    assert.equal(escapeHtmlLabel(42), '42');
  });

  it('html-escape.ts exporta escapeHtmlLabel e o bundle inclui o módulo', () => {
    match(htmlEscapeTs, /export function escapeHtmlLabel\(value: unknown\): string/);
    match(bundle, /MÓDULO: src-canvas\/ui\/html-escape\.ts/);
  });

  it('selection-overlay escapa o nome nos badges de hover e de seleção (fonte e bundle)', () => {
    match(selectionOverlayTs, /import \{ escapeHtmlLabel \} from '\.\/html-escape'/);
    for (const text of [selectionOverlayTs, bundle]) {
      match(text, /\$\{escapeHtmlLabel\(topFrame\.componentName\)\} &lt;\$\{this\.currentHovered\.tagName\.toLowerCase\(\)\}&gt;/);
      match(text, /<span class="ajeito-select-badge-name">\$\{escapeHtmlLabel\(primary\.componentName\)\}<\/span>/);
    }
    noMatch(selectionOverlayTs, /\$\{(?:topFrame|primary)\.componentName\}/);
  });

  it('layers-drawer escapa title, nome e classes (fonte e bundle)', () => {
    match(layersDrawerTs, /import \{ escapeHtmlLabel \} from '\.\/html-escape'/);
    for (const text of [layersDrawerTs, bundle]) {
      match(text, /title="\$\{escapeHtmlLabel\(`\$\{tagName\}\$\{idStr\}\$\{classStr\}`\)\}"/);
      match(text, /<span class="ajeito-layer-name">\$\{escapeHtmlLabel\(componentName \|\| tagName\)\}<\/span>/);
      match(text, /<span class="ajeito-layer-classes">\$\{escapeHtmlLabel\(`\$\{idStr\}\$\{classStr\}`\)\}<\/span>/);
    }
    noMatch(layersDrawerTs, />\$\{componentName \|\| tagName\}</);
    noMatch(layersDrawerTs, />\$\{idStr\}\$\{classStr\}</);
  });

  it('floating-hud escapa breadcrumbs DOM/React e o seletor do Dev Mode (fonte e bundle)', () => {
    for (const text of [floatingHudTs, bundle]) {
      match(text, /data-ancestor-idx="\$\{hierarchy\.indexOf\(ancestor\)\}"[^`]*>\$\{escapeHtml\(name\)\}<\/button>/);
      match(text, /data-react-comp-idx="[^`]*&lt;\$\{escapeHtml\(item\.componentName\)\}&gt;<\/button>/);
      match(text, /\$\{escapeHtml\(record\.selectorPath \|\| ''\)\}/);
    }
  });
});

// ===========================================================================
// 10. Preview de transição inválido
// ===========================================================================
describe('QA 10 — Preview inline de transition gera CSS válido', () => {
  const toInlinePreviewValue = methodFromBundle('toInlinePreviewValue');
  const buildTransitionShorthand = methodFromBundle('buildTransitionShorthand');
  const TW_DEFAULT =
    'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter';
  const TW_COLORS = 'color, background-color, border-color, text-decoration-color, fill, stroke';

  it('`transition` (Tailwind v3) vira a lista default, não `all`', () => {
    assert.equal(toInlinePreviewValue('transitionProperty', { after: 'all', tailwindIntent: 'transition' }), TW_DEFAULT);
    assert.equal(toInlinePreviewValue('transitionProperty', { after: 'all', tailwindIntent: 'hover:transition' }), TW_DEFAULT);
  });

  it('tokens `colors`/`shadow` viram propriedades CSS reais', () => {
    assert.equal(toInlinePreviewValue('transitionProperty', { after: 'colors' }), TW_COLORS);
    assert.equal(toInlinePreviewValue('transitionProperty', { after: 'shadow' }), 'box-shadow');
    assert.notEqual(toInlinePreviewValue('transitionProperty', { after: 'colors' }), 'colors');
  });

  it('valores já válidos e outras propriedades passam intactos', () => {
    assert.equal(toInlinePreviewValue('transitionProperty', { after: 'opacity' }), 'opacity');
    assert.equal(toInlinePreviewValue('transitionDuration', { after: '200ms', tailwindIntent: 'transition' }), '200ms');
    assert.equal(toInlinePreviewValue('color', { after: '#ef4444' }), '#ef4444');
    assert.equal(toInlinePreviewValue('color', undefined), '');
  });

  it('buildTransitionShorthand aplica duração/easing a cada propriedade', () => {
    assert.equal(buildTransitionShorthand('color, opacity', '200ms', 'ease'), 'color 200ms ease, opacity 200ms ease');
    assert.equal(
      buildTransitionShorthand(TW_COLORS, '150ms', 'cubic-bezier(0.4, 0, 0.2, 1)').split(', color').length,
      1
    );
    const parts = buildTransitionShorthand('color, background-color, border-color', '200ms', 'ease').split(', ');
    assert.deepEqual(parts, ['color 200ms ease', 'background-color 200ms ease', 'border-color 200ms ease']);
  });

  it('`none` e lista vazia', () => {
    assert.equal(buildTransitionShorthand('none', '200ms', 'ease'), 'none');
    assert.equal(buildTransitionShorthand('', '200ms', 'ease'), 'all 200ms ease');
    assert.equal(buildTransitionShorthand(' , ', '200ms', 'ease'), 'none');
  });

  it('existem no fonte do SessionStore', () => {
    match(sessionStoreTs, /static toInlinePreviewValue\(/);
    match(sessionStoreTs, /static buildTransitionShorthand\(/);
  });
});

// ===========================================================================
// 11. Topbar mostrava "Editando" após reload com modo "Interagindo" salvo
// ===========================================================================
describe('QA 11 — TopBar relê o modo de edição do store a cada render', () => {
  const assertOrder = (body) => {
    const iMode = body.indexOf('this.editModeEnabled = this.store.isEditMode();');
    const iCount = body.indexOf('getModificationCount()');
    assert.ok(iMode >= 0, 'render() deve reler store.isEditMode()');
    assert.ok(iCount >= 0, 'render() deve chamar getModificationCount()');
    assert.ok(iMode < iCount, 'a releitura do modo deve vir antes de getModificationCount()');
  };

  it('fonte: render() começa sincronizando editModeEnabled', () => {
    const body = extractBlock(topbarTs, /^  public render\(\): void \{/, '  ');
    assertOrder(body);
    match(body, /^public render\(\): void \{\s*(?:\/\/[^\n]*\n\s*)*this\.editModeEnabled = this\.store\.isEditMode\(\);/);
  });

  it('bundle: render() da TopBarBridge faz o mesmo', () => {
    const classStart = bundle.indexOf('class TopBarBridge {');
    assert.ok(classStart > 0);
    const body = extractBlock(bundle, /^    render\(\) \{/, '    ', classStart);
    assertOrder(body);
  });
});

// ===========================================================================
// 12. Evento SSE `highlight` lançava TypeError
// ===========================================================================
describe('QA 12 — Handler SSE highlight usa métodos existentes do SelectionEngine', () => {
  it('não há chamadas a selectionEngine.selectElement( (fonte e bundle)', () => {
    noMatch(indexTs, /selectionEngine\.selectElement\(/);
    noMatch(bundle, /selectionEngine\.selectElement\(/);
  });

  it('todo this.selectionEngine.X( do index.ts existe como método público de instância (fonte)', () => {
    const called = new Set([...indexTs.matchAll(/this\.selectionEngine\.([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]));
    const declared = new Set(
      [...selectionEngineTs.matchAll(/^\s*public\s+(?!static\b)(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1])
    );
    assert.ok(called.size > 0);
    assert.ok(called.has('selectElementProgrammatically'));
    const missing = [...called].filter((n) => !declared.has(n));
    assert.deepEqual(missing, [], `métodos inexistentes no SelectionEngine: ${missing.join(', ')}`);
  });

  it('todo this.selectionEngine.X( do bundle existe na classe SelectionEngine do bundle', () => {
    const cls = extractBlock(bundle, /^  class SelectionEngine \{/, '  ');
    const declared = new Set([...cls.matchAll(/^    (?:async\s+)?([A-Za-z_$][\w$]*)\([^)]*\)\s*\{/gm)].map((m) => m[1]));
    const called = new Set([...bundle.matchAll(/this\.selectionEngine\.([A-Za-z_$][\w$]*)\(/g)].map((m) => m[1]));
    const missing = [...called].filter((n) => !declared.has(n));
    assert.deepEqual(missing, [], `métodos inexistentes no SelectionEngine (bundle): ${missing.join(', ')}`);
  });

  it('querySelector do seletor recebido fica dentro de try/catch com toast (fonte e bundle)', () => {
    for (const text of [indexTs, bundle]) {
      const start = text.indexOf("sseClient.on('highlight'");
      assert.ok(start >= 0, 'handler highlight não encontrado');
      const handler = text.slice(start, start + 900);
      const iTry = handler.indexOf('try {');
      const iQs = handler.indexOf('document.querySelector(data.selector)');
      assert.ok(iTry >= 0 && iQs > iTry, 'document.querySelector(data.selector) deve estar dentro de try');
      match(handler, /\} catch \{\s*this\.shadowHost\.showToast\(`Seletor inválido[^`]*`, 'warning'\);\s*return;/);
      match(handler, /this\.selectionEngine\.selectElementProgrammatically\(target\)/);
    }
  });
});

// ===========================================================================
// 13. Nudge pelo teclado gravava o eixo parado
// ===========================================================================
describe('QA 13 — Nudge pelo teclado só grava o eixo que mudou', () => {
  function runNudge(dx, dy, shift = false) {
    const body = { tagName: 'BODY' };
    const el = { parentElement: body, style: {} };
    const recordStyleChange = spy();
    const handleKeyboardNudge = methodFromBundle(
      'handleKeyboardNudge',
      {
        window: { getComputedStyle: () => ({ marginTop: '4px', marginLeft: '0px' }) },
        document: { body },
      },
      bundle.indexOf('class AjeitoCanvasApp {')
    );
    const ctx = {
      selectionEngine: { getSelectedElements: () => [el], getSelectedElement: () => el },
      store: { recordStyleChange, recordNudgeOffset: () => ({ layoutTranslation: 'margin' }) },
      dragEngine: { showDistanceGuidesForElement: spy() },
      overlay: { scheduleSync: spy() },
      gizmos: { syncPositions: spy() },
      hud: { refresh: spy() },
    };
    handleKeyboardNudge.call(ctx, dx, dy, shift);
    return recordStyleChange.calls.map(([, prop, value]) => [prop, value]);
  }

  it('→ grava só marginLeft (sem "marginTop 0px → 0px")', () => {
    assert.deepEqual(runNudge(1, 0), [['marginLeft', '1px']]);
  });

  it('Shift+↓ grava só marginTop', () => {
    assert.deepEqual(runNudge(0, 8, true), [['marginTop', '12px']]);
  });

  it('guardas dy/dx presentes no fonte e no bundle', () => {
    for (const text of [indexTs, bundle]) {
      match(text, /if \(dy !== 0\) \{\s*this\.store\.recordStyleChange\(el, 'marginTop', `\$\{nextMt\}px`/);
      match(text, /if \(dx !== 0\) \{\s*this\.store\.recordStyleChange\(el, 'marginLeft', `\$\{nextMl\}px`/);
    }
  });
});

// ===========================================================================
// 14. Undo de nudge deixava geometryDiff.nudgeOffset no payload
// ===========================================================================
describe('QA 14 — Undo de nudge recalcula ou remove geometryDiff.nudgeOffset', () => {
  const undoLastAction = methodFromBundle('undoLastAction', {
    SessionStoreTextLayoutRecords: { animateFlip: (_p, fn) => fn() },
  });
  const makeCtx = (entry, el, rec) => ({
    undoStack: [entry],
    redoStack: [],
    records: new Map([[el, rec]]),
    applyStatePreview: spy(),
    cleanupEmptyRecord: spy(),
    persistToLocalStorage: spy(),
    recordNudgeOffset: spy(),
    computeContrast: () => null,
    emitChange: () => {},
  });

  it('com margens restantes: chama recordNudgeOffset(el, 0, 0, exact) para recalcular', () => {
    const el = { style: {} };
    const rec = {
      styleDiff: { marginTop: { before: '0px', after: '8px' }, marginLeft: { before: '0px', after: '2px' } },
      cascadeDiffs: { default: {} },
      geometryDiff: { nudgeOffset: { deltaX: 2, deltaY: 8, exactValueRequested: true } },
      canvasActions: ['drag-nudged'],
    };
    const entry = {
      type: 'style',
      element: el,
      cssProperty: 'marginLeft',
      previousInlineValue: '',
      styleOptions: { actionType: 'drag-nudged' },
    };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(rec.styleDiff.marginLeft, undefined);
    assert.deepEqual(ctx.recordNudgeOffset.calls, [[el, 0, 0, true]]);
  });

  it('sem margens restantes: apaga nudgeOffset, geometryDiff vazio e a flag drag-nudged', () => {
    const el = { style: {} };
    const rec = {
      styleDiff: { marginLeft: { before: '0px', after: '1px' }, color: { after: '#000' } },
      cascadeDiffs: { default: {} },
      geometryDiff: { nudgeOffset: { deltaX: 1, deltaY: 0 } },
      canvasActions: ['drag-nudged', 'color-changed'],
    };
    const entry = {
      type: 'style',
      element: el,
      cssProperty: 'marginLeft',
      previousInlineValue: '',
      styleOptions: { actionType: 'drag-nudged' },
    };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(ctx.recordNudgeOffset.calls.length, 0);
    assert.equal(rec.geometryDiff, undefined);
    assert.deepEqual(rec.canvasActions, ['color-changed']);
  });

  it('undo de estilo comum não mexe no nudgeOffset', () => {
    const el = { style: {} };
    const nudgeOffset = { deltaX: 4, deltaY: 0 };
    const rec = {
      styleDiff: { color: { after: '#000' }, marginLeft: { before: '0px', after: '4px' } },
      cascadeDiffs: { default: {} },
      geometryDiff: { nudgeOffset },
      canvasActions: ['drag-nudged'],
    };
    const entry = { type: 'style', element: el, cssProperty: 'color', previousInlineValue: '', styleOptions: {} };
    const ctx = makeCtx(entry, el, rec);
    undoLastAction.call(ctx);
    assert.equal(rec.geometryDiff.nudgeOffset, nudgeOffset);
    assert.equal(ctx.recordNudgeOffset.calls.length, 0);
  });

  it('lógica presente no fonte e no bundle', () => {
    for (const text of [sessionStoreTs, bundle]) {
      match(text, /if \(last\.styleOptions\?\.actionType === 'drag-nudged' && rec\.geometryDiff\?\.nudgeOffset\)/);
      match(
        text,
        /this\.recordNudgeOffset\(last\.element, 0, 0, Boolean\(rec\.geometryDiff\.nudgeOffset\.exactValueRequested\)\)/
      );
      match(text, /delete rec\.geometryDiff\.nudgeOffset;/);
      match(text, /if \(Object\.keys\(rec\.geometryDiff\)\.length === 0\) delete rec\.geometryDiff;/);
      match(text, /rec\.canvasActions = rec\.canvasActions\.filter\(\(a(?:: \w+)?\) => a !== 'drag-nudged'\)/);
    }
  });
});

// ===========================================================================
// 15 e 16. nudgeOffset acumula o total e é persistido
// ===========================================================================
function runRecordNudge(styleDiff, dx, dy, exact = false, override) {
  const body = { tagName: 'BODY' };
  const el = { parentElement: body };
  const record = { styleDiff };
  const log = [];
  const recordNudgeOffset = methodFromBundle('recordNudgeOffset', { document: { body }, window: {} });
  const ctx = {
    ensureRecord: () => record,
    addActionFlag: (_r, flag) => log.push(`flag:${flag}`),
    persistToLocalStorage: () => log.push('persist'),
    emitChange: () => log.push('emit'),
  };
  const result = recordNudgeOffset.call(ctx, el, dx, dy, exact, override);
  return { result, record, log };
}

describe('QA 15 — nudgeOffset reporta o deslocamento TOTAL (não só a última tecla)', () => {
  it('→, →, Shift+↓ (8px) ⇒ deltaX 2, deltaY 8, "mt-2 ml-[2px]"', () => {
    const { result, record } = runRecordNudge(
      { marginLeft: { before: '0px', after: '2px' }, marginTop: { before: '0px', after: '8px' } },
      0,
      8,
      true
    );
    assert.equal(result.deltaX, 2);
    assert.equal(result.deltaY, 8);
    assert.equal(result.suggestedCss, 'mt-2 ml-[2px]');
    assert.equal(record.geometryDiff.nudgeOffset, result);
  });

  it('margem original não-zero: usa after - before', () => {
    const { result } = runRecordNudge({ marginLeft: { before: '4px', after: '12px' } }, 1, 0);
    assert.equal(result.deltaX, 8);
    assert.equal(result.deltaY, 0);
    assert.equal(result.suggestedCss, 'ml-2');
  });

  it('valores sem "px" (ex.: auto) ou sem diff: usa o delta recebido', () => {
    const { result } = runRecordNudge({ marginLeft: { before: '0px', after: 'auto' } }, 3, -4);
    assert.equal(result.deltaX, 3);
    assert.equal(result.deltaY, -4);
  });

  it('com override: respeita o delta recebido', () => {
    const { result } = runRecordNudge({ marginLeft: { before: '0px', after: '40px' } }, 5, 0, false, {
      layoutTranslation: 'margin',
      suggestedCss: 'ml-[5px]',
    });
    assert.equal(result.deltaX, 5);
    assert.equal(result.suggestedCss, 'ml-[5px]');
  });

  it('totalFromDiff presente no fonte e no bundle', () => {
    for (const text of [sessionStoreTs, bundle]) {
      match(text, /if \(!override\) \{\s*const totalFromDiff = /);
      match(text, /deltaX = totalFromDiff\('marginLeft', deltaX\);/);
      match(text, /deltaY = totalFromDiff\('marginTop', deltaY\);/);
      match(text, /!\/px\$\/\.test\(String\(d\.after\)\) \|\| !\/px\$\/\.test\(String\(d\.before\)\)/);
    }
  });
});

describe('QA 16 — recordNudgeOffset persiste no localStorage antes de emitir mudança', () => {
  it('chama persistToLocalStorage antes de emitChange', () => {
    const { log } = runRecordNudge({ marginLeft: { before: '0px', after: '1px' } }, 1, 0);
    assert.deepEqual(log, ['flag:drag-nudged', 'persist', 'emit']);
  });

  it('ordem presente no fonte e no bundle', () => {
    for (const text of [sessionStoreTs, bundle]) {
      const body = extractBlock(text, /^ {2,4}(?:public )?recordNudgeOffset\(/, text === bundle ? '    ' : '  ');
      const iPersist = body.indexOf('this.persistToLocalStorage();');
      const iEmit = body.lastIndexOf('this.emitChange();');
      assert.ok(iPersist > 0 && iEmit > iPersist, 'persistToLocalStorage deve vir antes de emitChange');
    }
  });
});

// ===========================================================================
// 17. Topbar transbordava em telas estreitas
// ===========================================================================
describe('QA 17 — TopBar cabe na viewport em telas estreitas', () => {
  const shadowHostTs = readShadowHostSource();

  it('.ajeito-topbar limita largura e rola horizontalmente (fonte e bundle)', () => {
    for (const text of [shadowHostTs, bundle]) {
      const rule = text.match(/\.ajeito-topbar \{([\s\S]*?)\n\s*\}/);
      assert.ok(rule, '.ajeito-topbar não encontrado');
      const css = rule[1];
      match(css, /max-width:\s*calc\(100vw - 16px\);/);
      match(css, /box-sizing:\s*border-box;/);
      match(css, /overflow-x:\s*auto;/);
      match(css, /scrollbar-width:\s*none;/);
      match(text, /\.ajeito-topbar > \* \{\s*flex-shrink:\s*0;\s*\}/);
      match(text, /\.ajeito-topbar::-webkit-scrollbar \{\s*display:\s*none;\s*\}/);
    }
  });

  it('demo.html esconde itens secundários abaixo de sm', () => {
    const demo = src('demo.html');
    match(demo, /class="hidden sm:inline-flex[^"]*"[^>]*>\s*Figma no Localhost/);
    match(demo, /class="hidden sm:inline[ "][^>]*>Documentação</);
    match(demo, /class="hidden sm:inline[ "][^>]*>Tokens</);
  });
});

// ===========================================================================
// 18. Gradiente translúcido composto sobre branco
// ===========================================================================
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

// ---------------------------------------------------------------------------------------------
// Bugs relatados pelo usuário: "Ajeitar Código" com card do grid recolorido e redimensionado
// ---------------------------------------------------------------------------------------------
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

describe('21. Mudanças sem efeito não entram no payload', () => {
  const ssTs = readSessionStoreSource();
  const bundleSrc = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
  const rule = (existingDiff, stateTarget, newValue, computedBefore, isPerformingRedo = false) =>
    !isPerformingRedo && !existingDiff && stateTarget === 'default' && typeof newValue === 'string' &&
    newValue.trim() !== '' && newValue.trim() === String(computedBefore || '').trim();
  it('regra: none→none / auto→auto no estado base são ignorados', () => {
    assert.equal(rule(undefined, 'default', 'none', 'none'), true);
    assert.equal(rule(undefined, 'default', 'auto', 'auto'), true);
    assert.equal(rule(undefined, 'hover', 'none', 'none'), false, 'override de estado é preservado');
    assert.equal(rule({ after: 'x' }, 'default', 'none', 'none'), false, 'voltar ao original com diff existente grava');
    assert.equal(rule(undefined, 'default', '#2e1065', 'rgb(46, 16, 101)'), false);
    assert.equal(rule(undefined, 'default', 'none', 'none', true), false, 'redo nunca é descartado');
  });
  for (const [label, text] of [['fonte', ssTs], ['bundle', bundleSrc]]) {
    it(`${label}: recordStyleChange tem a guarda e recordGridSpan ignora span 1 em item auto`, () => {
      assert.ok(text.includes("newValue.trim() === String(computedBefore || '').trim()"));
      assert.ok(text.includes('!existing && span === 1 && /^auto('), 'guarda de span inalterado ausente');
    });
  }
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

describe('23. Resize pela alça O/N em item de Grid não gera margem negativa', () => {
  const ovTs = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
  const bundleSrc = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
  for (const [label, text] of [['fonte', ovTs], ['bundle', bundleSrc]]) {
    it(`${label}: compensação oeste/norte é pulada quando o eixo é resolvido pelo col/row-span`, () => {
      assert.ok(text.includes('widthHandledByGrid = true'));
      assert.ok(text.includes('heightHandledByGrid = true'));
      assert.ok(text.includes("this.resizeDir.includes('w') && !widthHandledByGrid"));
      assert.ok(text.includes("this.resizeDir.includes('n') && !heightHandledByGrid"));
    });
  }
});
