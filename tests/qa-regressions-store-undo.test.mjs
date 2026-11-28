/**
 * Regressões do QA — SessionStore, Undo/Redo, persistência em localStorage e preview de transição.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  bundle,
  sessionStoreTs,
  readSessionStoreSource,
  match,
  noMatch,
  extractBlock,
  methodFromBundle,
  FakeEl,
  spy,
} from './helpers/qa-regressions-harness.mjs';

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
      getStorageSelector: (_el, selector) => selector,
      originalChildOrders: new Map(),
      records: new Map([[el, { selectorPath: '#btn', listContext: { listScope: 'all-items' }, styleDiff: { 'hover:color': { after: '#000001' } }, cascadeDiffs: { hover: { color: { after: '#000001' } } } }]]),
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
      ensureRecord: (e) => recs.get(e) || (recs.set(e, { listContext: {}, styleDiff: {} }), recs.get(e)),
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
      originalChildOrders: new Map(),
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
