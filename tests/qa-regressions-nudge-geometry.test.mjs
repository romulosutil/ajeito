/**
 * Regressões do QA — nudge pelo teclado, geometryDiff.nudgeOffset e resize em grid.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  bundle,
  sessionStoreTs,
  indexTs,
  match,
  extractBlock,
  methodFromBundle,
  spy,
  runRecordNudge,
} from './helpers/qa-regressions-harness.mjs';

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
