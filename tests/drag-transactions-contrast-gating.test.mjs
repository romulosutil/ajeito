/**
 * Regressão — Transações explícitas de arraste (SessionStore) e gate de contraste WCAG.
 * Verifica coalescência de undo, adiamento de persistToLocalStorage até o commit,
 * cancelamento limpo via Escape/troca de seleção e gate de computeElementContrast.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { makeEvent } from './helpers/fake-dom.mjs';

function createCountingStorage() {
  const data = new Map();
  let setItemCalls = 0;
  let totalBytes = 0;
  return {
    get setItemCalls() {
      return setItemCalls;
    },
    get totalBytes() {
      return totalBytes;
    },
    resetMetrics() {
      setItemCalls = 0;
      totalBytes = 0;
    },
    getItem(k) {
      return data.has(k) ? data.get(k) : null;
    },
    setItem(k, v) {
      setItemCalls += 1;
      totalBytes += Buffer.byteLength(String(v), 'utf8');
      data.set(k, String(v));
    },
    removeItem(k) {
      data.delete(k);
    },
    clear() {
      data.clear();
    },
  };
}

describe('Transações explícitas de arraste e gate de contraste WCAG', () => {
  it('benchmark 360 frames em 5 elementos (paddingTop): 1 setItem, <20KB, <=5 undo e 5 contrastes iniciais', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const elements = Array.from({ length: 5 }, (_, i) => h.makeEl(`card-${i}`));
    const origContrast = h.SessionStore.computeElementContrast;
    let contrastCalls = 0;
    h.SessionStore.computeElementContrast = (el) => {
      contrastCalls += 1;
      return { contrastRatio: 12.5, wcagLevel: 'AAA', foregroundHex: '#0f172a', backgroundHex: '#ffffff', backgroundType: 'solid' };
    };

    try {
      let changeEvents = 0;
      h.store.onChange(() => {
        changeEvents += 1;
      });

      h.store.beginStyleTransaction();
      for (let frame = 1; frame <= 360; frame++) {
        for (const el of elements) {
          h.store.recordStyleChange(el, 'paddingTop', `${frame}px`, {
            actionType: 'padding-dragged',
          });
        }
      }

      // Durante a transação: nada persistido nem emitido; apenas 5 contrastes iniciais (1 por elemento)
      assert.equal(storage.setItemCalls, 0, 'persistToLocalStorage deve ser adiado durante o arraste');
      assert.equal(changeEvents, 0, 'emitChange deve ser adiado durante o arraste');
      assert.equal(contrastCalls, 5, 'apenas 1 contraste inicial por elemento em arraste sem cor');
      assert.equal(h.store.getUndoCount(), 5, 'undoStack deve coalescer para no máximo 1 entrada por elemento');

      h.store.commitStyleTransaction();

      assert.equal(storage.setItemCalls, 1, 'deve persistir exatamente uma vez no commit');
      assert.ok(storage.totalBytes < 20 * 1024, `payload serializado (${storage.totalBytes} B) deve ficar abaixo de 20 KB`);
      assert.equal(changeEvents, 1, 'emitChange deve disparar uma única vez no commit');
      assert.equal(contrastCalls, 5, 'commit de arraste sem cor não deve recalcular contraste');
      assert.equal(h.store.getUndoCount(), 5, 'undoStack mantém no máximo 5 entradas coalescidas');

      for (const el of elements) {
        assert.equal(el.style.paddingTop, '360px');
      }

      // Ctrl+Z (undoLayoutEdit) reverte todos os 5 elementos do arraste de uma vez
      h.store.undoLayoutEdit();
      assert.equal(h.store.getUndoCount(), 0);
      for (const el of elements) {
        assert.equal(el.style.paddingTop, '');
      }

      // Redo restaura todos os 5 elementos
      h.store.redoLayoutEdit();
      assert.equal(h.store.getUndoCount(), 5);
      for (const el of elements) {
        assert.equal(el.style.paddingTop, '360px');
      }
    } finally {
      h.SessionStore.computeElementContrast = origContrast;
    }
  });

  it('arrastes sem cor (paddingTop, borderRadius, width, height, gap) executam computeElementContrast no máximo 1x por elemento', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const origContrast = h.SessionStore.computeElementContrast;
    let contrastCalls = 0;
    h.SessionStore.computeElementContrast = () => {
      contrastCalls += 1;
      return { contrastRatio: 10, wcagLevel: 'AAA', foregroundHex: '#000000', backgroundHex: '#ffffff', backgroundType: 'solid' };
    };

    try {
      const props = ['paddingTop', 'borderRadius', 'width', 'height', 'gap'];
      for (const prop of props) {
        const el = h.makeEl(`el-${prop}`);
        contrastCalls = 0;
        h.store.beginStyleTransaction();
        for (let i = 1; i <= 20; i++) {
          h.store.recordStyleChange(el, prop, `${i * 4}px`);
        }
        h.store.commitStyleTransaction();
        assert.equal(contrastCalls, 1, `${prop}: apenas 1 avaliação inicial de contraste`);

        // Segundo arraste no mesmo elemento já com accessibilityCheck preenchido: 0 chamadas
        contrastCalls = 0;
        h.store.beginStyleTransaction();
        for (let i = 21; i <= 30; i++) {
          h.store.recordStyleChange(el, prop, `${i * 4}px`);
        }
        h.store.commitStyleTransaction();
        assert.equal(contrastCalls, 0, `${prop}: 0 avaliações de contraste em arrastes subsequentes`);
      }
    } finally {
      h.SessionStore.computeElementContrast = origContrast;
    }
  });

  it('coalescência preserva metadados da primeira entrada e atualiza newValue, styleOptions e breakpointWidth no lugar', () => {
    const h = createHudHarness();
    const el = h.makeEl('box');
    el.style.width = '100px';
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    // Edição prévia fora da transação para criar previousDiffEntry e previousGeometryEntry
    h.store.recordStyleChange(el, 'width', '120px', { actionType: 'resized', exactValueRequested: false }, 1280);
    storage.resetMetrics();

    h.store.beginStyleTransaction();
    h.store.recordStyleChange(el, 'width', '140px', { actionType: 'resized', exactValueRequested: false }, 1280);
    h.store.recordStyleChange(el, 'width', '200px', { actionType: 'resized', exactValueRequested: true }, 1440);
    h.store.commitStyleTransaction();

    assert.equal(storage.setItemCalls, 1);
    assert.equal(h.store.getUndoCount(), 2);

    const saved = JSON.parse(storage.getItem(h.store.getStorageKey()));
    const coalesced = saved.undoStack[1];
    assert.equal(coalesced.previousInlineValue, '120px');
    assert.equal(coalesced.previousDiffEntry?.after, '120px');
    assert.equal(coalesced.previousGeometryEntry?.after, '120px');
    assert.equal(coalesced.newValue, '200px');
    assert.equal(coalesced.styleOptions?.exactValueRequested, true);
    assert.equal(coalesced.breakpointWidth, 1440);
    assert.equal(coalesced.previousBreakpointWidth, 1280);

    // Undo restaura exatamente o estado anterior à transação (120px)
    h.store.undoLastAction();
    assert.equal(el.style.width, '120px');
    assert.equal(h.store.getRecordForElement(el)?.geometryDiff?.width?.after, '120px');
  });

  it('arrastes de cor e tipografia adiam contraste até commitStyleTransaction e buildPayload reporta contraste atualizado', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const origContrast = h.SessionStore.computeElementContrast;
    let contrastCalls = 0;
    h.SessionStore.computeElementContrast = (el) => {
      contrastCalls += 1;
      const fg = el.style.color || '#000000';
      const fsPx = parseFloat(el.style.fontSize || '16');
      return {
        contrastRatio: fg === '#eeeeee' ? 1.2 : 15.0,
        wcagLevel: fg === '#eeeeee' ? 'FAIL' : 'AAA',
        foregroundHex: fg,
        backgroundHex: el.style.backgroundColor || '#ffffff',
        isLargeText: fsPx >= 24,
        backgroundType: 'solid',
      };
    };

    try {
      for (const [prop, values] of [
        ['color', ['#111111', '#555555', '#eeeeee']],
        ['backgroundColor', ['#ffffff', '#f8fafc', '#0f172a']],
        ['fontSize', ['16px', '20px', '28px']],
        ['fontWeight', ['400', '600', '700']],
      ]) {
        const el = h.makeEl(`contrast-${prop}`);
        contrastCalls = 0;

        h.store.beginStyleTransaction();
        for (const v of values) {
          h.store.recordStyleChange(el, prop, v);
        }
        assert.equal(contrastCalls, 0, `${prop}: contraste deve ser adiado durante frames do arraste`);

        h.store.commitStyleTransaction();
        assert.equal(contrastCalls, 1, `${prop}: contraste deve ser recalculado uma vez no commit`);

        const rec = h.store.getRecordForElement(el);
        assert.ok(rec?.accessibilityCheck, `${prop}: record.accessibilityCheck deve estar preenchido após commit`);
        if (prop === 'color') assert.equal(rec.accessibilityCheck.wcagLevel, 'FAIL');
        if (prop === 'fontSize') assert.equal(rec.accessibilityCheck.isLargeText, true);
      }

      // buildPayload continua recalculando contraste fresco sobre o DOM atual
      contrastCalls = 0;
      const payload = h.store.buildPayload();
      assert.equal(payload.modifications.length, 4);
      assert.equal(contrastCalls, 4, 'buildPayload recalcula contraste de todos os elementos modificados');
    } finally {
      h.SessionStore.computeElementContrast = origContrast;
    }
  });

  it('edições discretas fora de transação mantêm persistência síncrona, entradas individuais e accessibilityCheck inicial', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const el = h.makeEl('discrete');
    h.store.recordStyleChange(el, 'paddingTop', '8px');
    h.store.recordStyleChange(el, 'paddingTop', '16px');

    assert.equal(storage.setItemCalls, 2, 'edições discretas persistem sincronamente a cada chamada');
    assert.equal(h.store.getUndoCount(), 2, 'edições discretas empilham entradas individuais');
    assert.ok(h.store.getRecordForElement(el)?.accessibilityCheck, 'accessibilityCheck inicial populado');
  });

  it('scrubber do HUD: arraste coalescido persiste 1x no mouseup; Escape e troca de seleção revertem sem poluir redoStack', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const elA = h.makeEl('scrub-a');
    const elB = h.makeEl('scrub-b');

    // Cria uma entrada prévia na redoStack para garantir que cancelamento não a corrompe nem a apaga
    h.store.recordStyleChange(elB, 'marginTop', '12px');
    h.store.undoLastAction();
    assert.equal(h.store.getRedoCount(), 1, 'pré-condição: redoStack possui 1 entrada');

    h.hud.showForElement(elA);
    storage.resetMetrics();

    const paddingLabel = h.hud.hudEl.querySelector('#ajeito-scrubber-padding .ajeito-scrubber-label');
    assert.ok(paddingLabel, 'label do scrubber de padding deve existir');

    // 1) Arraste + Escape cancela, reverte DOM, restaura undoStack, preserva redoStack e persiste 1x
    paddingLabel.dispatchEvent(makeEvent('mousedown', { button: 0, clientX: 100 }));
    h.window.dispatch('mousemove', { clientX: 130, buttons: 1 });
    h.window.dispatch('mousemove', { clientX: 160, buttons: 1 });
    assert.equal(storage.setItemCalls, 0, 'nenhuma persistência durante o arraste do scrubber');
    assert.notEqual(elA.style.padding, '', 'preview inline aplicado ao vivo durante o arraste');

    h.window.dispatch('keydown', { key: 'Escape', isComposing: false });
    assert.equal(elA.style.padding, '', 'Escape reverte o estilo inline do DOM');
    assert.equal(h.store.getUndoCount(), 0, 'Escape restaura a profundidade do undoStack');
    assert.equal(h.store.getRedoCount(), 1, 'Escape mantém redoStack inalterada');
    assert.equal(storage.setItemCalls, 1, 'Escape persiste uma única vez via rollback');

    // 2) Arraste + troca de seleção cancela e reverte com as mesmas garantias
    storage.resetMetrics();
    const label2 = h.hud.hudEl.querySelector('#ajeito-scrubber-padding .ajeito-scrubber-label');
    label2.dispatchEvent(makeEvent('mousedown', { button: 0, clientX: 100 }));
    h.window.dispatch('mousemove', { clientX: 145, buttons: 1 });
    assert.equal(storage.setItemCalls, 0);

    h.hud.showForElement(elB);
    assert.equal(elA.style.padding, '', 'troca de seleção reverte estilo inline do scrubber cancelado');
    assert.equal(h.store.getUndoCount(), 0, 'troca de seleção restaura undoStack');
    assert.equal(h.store.getRedoCount(), 1, 'troca de seleção preserva redoStack');
    assert.equal(storage.setItemCalls, 1, 'troca de seleção persiste uma única vez');

    // 3) Arraste normal + mouseup commita 1 entrada coalescida e persiste 1x
    storage.resetMetrics();
    h.hud.showForElement(elA);
    const label3 = h.hud.hudEl.querySelector('#ajeito-scrubber-padding .ajeito-scrubber-label');
    label3.dispatchEvent(makeEvent('mousedown', { button: 0, clientX: 100 }));
    h.window.dispatch('mousemove', { clientX: 120, buttons: 1 });
    h.window.dispatch('mousemove', { clientX: 150, buttons: 1 });
    h.window.dispatch('mousemove', { clientX: 180, buttons: 1 });
    assert.equal(storage.setItemCalls, 0);
    assert.equal(h.store.getUndoCount(), 1, 'arraste coalescido em 1 entrada');

    h.window.dispatch('mouseup', { clientX: 180 });
    assert.equal(storage.setItemCalls, 1, 'mouseup persiste exatamente uma vez');
    assert.equal(h.store.getUndoCount(), 1);
    assert.equal(h.store.getRedoCount(), 0, 'commit limpa redoStack');
  });

  it('seletor nativo de cor do HUD: input abre transação, change/blur persiste 1x; change isolado persiste sincronamente', () => {
    const h = createHudHarness();
    const storage = createCountingStorage();
    h.store.setStorageProvider(storage);
    h.store.enableAutoPersistence(true);

    const el = h.makeEl('color-target');
    h.hud.showForElement(el);
    storage.resetMetrics();

    const fgInput = h.hud.hudEl.querySelector('#ajeito-color-fg');
    assert.ok(fgInput, 'input de cor de texto deve existir');

    // Arraste contínuo: múltiplos 'input' não persistem até 'change'
    for (const hex of ['#111111', '#222222', '#333333', '#444444']) {
      fgInput.value = hex;
      fgInput.dispatchEvent(makeEvent('input'));
    }
    assert.equal(storage.setItemCalls, 0, 'arraste no picker não persiste durante input');
    assert.equal(h.store.getUndoCount(), 1, 'entradas de cor coalescidas em 1');

    fgInput.dispatchEvent(makeEvent('change'));
    assert.equal(storage.setItemCalls, 1, 'change commita e persiste uma única vez');
    assert.equal(h.store.getRecordForElement(el)?.styleDiff?.color?.after, '#444444');

    // Novo arraste encerrado por blur (sem change) também commita
    storage.resetMetrics();
    fgInput.value = '#555555';
    fgInput.dispatchEvent(makeEvent('input'));
    fgInput.value = '#666666';
    fgInput.dispatchEvent(makeEvent('input'));
    assert.equal(storage.setItemCalls, 0);
    fgInput.dispatchEvent(makeEvent('blur'));
    assert.equal(storage.setItemCalls, 1, 'blur commita transação aberta do picker');

    // Evento change discreto (sem input prévio) continua síncrono
    storage.resetMetrics();
    fgInput.value = '#777777';
    fgInput.dispatchEvent(makeEvent('change'));
    assert.equal(storage.setItemCalls, 1, 'change discreto persiste sincronamente');
  });

  it('integração estrutural: gizmos, resize handles e pagehide fecham transações de estilo', () => {
    const gizmoSrc = fs.readFileSync('src-canvas/ui/gizmo-handles.ts', 'utf8');
    const overlaySrc = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
    const indexSrc = fs.readFileSync('src-canvas/index.ts', 'utf8');

    assert.equal((gizmoSrc.match(/this\.store\.beginStyleTransaction\(\)/g) || []).length, 2, 'gizmo-handles abre transação em radius e padding');
    assert.equal((gizmoSrc.match(/this\.store\.commitStyleTransaction\(\)/g) || []).length, 2, 'gizmo-handles commita transação em radius e padding');
    assert.match(overlaySrc, /this\.store\.beginStyleTransaction\(\)/);
    assert.match(overlaySrc, /this\.store\.commitStyleTransaction\(\)/);
    assert.match(indexSrc, /window\.addEventListener\('pagehide'[\s\S]*?commitStyleTransaction\(\)/);
  });
});
