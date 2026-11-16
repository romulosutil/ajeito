/**
 * Isolamento de alvo das edições do Floating HUD — camada (b): matriz executável e cenários específicos.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { makeEvent } from './helpers/fake-dom.mjs';
import {
  tick,
  defer,
  ACTIONS,
  arrange,
  uiFingerprint,
  assertUntouched,
  assertReceived,
} from './helpers/hud-edit-isolation-helpers.mjs';

describe('(b) matriz: ação x cenário no FloatingHUD real', () => {
  for (const action of ACTIONS) {
    const late = action.kind === 'late';

    describe(action.label, () => {
      // (viii) controles negativos: sem troca de seleção a edição legítima continua funcionando
      it('controle negativo: sem troca, a edição vai para A (default)', async () => {
        const { h, A, B, ctl } = arrange(action);
        const bBefore = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'default', 'A');
        assert.ok(h.payloadFor(A), 'A deveria estar no payload');
        assert.equal(h.snapshot(B), bBefore.snapshot);
      });

      it('controle negativo: multi-seleção [A,C] sem troca aplica em A e C, nunca em B', async () => {
        const { h, A, B, C, ctl } = arrange(action, 'multi');
        const bBefore = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'default', 'A');
        assertReceived(h, C, action, ctl, 'default', 'C');
        assert.equal(h.snapshot(B), bBefore.snapshot);
      });

      it('controle negativo: aba Hover sem troca grava só no hover de A', async () => {
        const { h, A, ctl } = arrange(action, 'hover');
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'hover', 'A');
        assert.ok(h.writtenProps(A).every((p) => p.startsWith('hover:')), `default de A foi tocado: ${h.writtenProps(A)}`);
      });

      // (i)(ii) o caso do relato
      it(`troca A -> B no meio da edição: B intacto (style, diffs, attrs, payload, painel); ${late ? 'A recebe o valor final' : 'menu fecha e ninguém recebe'}`, async () => {
        const { h, A, B, C, D, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B), ui: uiFingerprint(h) };
        const aBefore = h.snapshot(A);
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, C, { snapshot: h.snapshot(C) }, 'C');
        assertUntouched(h, D, { snapshot: h.snapshot(D) }, 'D');
        assert.equal(uiFingerprint(h), before.ui, 'o painel de B foi alterado pelo evento tardio de A');
        if (late) {
          assertReceived(h, A, action, ctl, 'default', 'A');
          assert.ok(h.payloadFor(A), 'A deveria estar no payload com o valor final');
        } else {
          assert.equal(h.snapshot(A), aBefore, 'menu fechado: nada deveria ser aplicado em A');
          assert.equal(h.menuEl.hidden, true, 'o menu de A deve fechar ao trocar a seleção');
        }
      });

      // (iii)
      it('undo/redo depois da troca afetam só A', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        const undone = [];
        for (let el = h.store.undoLastAction(); el; el = h.store.undoLastAction()) undone.push(el);
        assert.ok(undone.every((el) => el === A), 'undo atingiu elemento diferente de A');
        assert.equal(h.snapshot(B), before.snapshot, 'undo mexeu em B');
        assert.deepEqual(h.writtenProps(A), [], 'undo total deveria devolver A ao estado original');
        const redone = [];
        for (let el = h.store.redoLastAction(); el; el = h.store.redoLastAction()) redone.push(el);
        assert.ok(redone.every((el) => el === A), 'redo atingiu elemento diferente de A');
        assert.equal(h.snapshot(B), before.snapshot, 'redo mexeu em B');
        if (late) assertReceived(h, A, action, ctl, 'default', 'A (redo)');
      });

      // (iv)
      it('multi-seleção [A,C] -> B: B não recebe nada', async () => {
        const { h, A, B, C, D, ctl } = arrange(action, 'multi');
        h.select(B);
        const before = { snapshot: h.snapshot(B), ui: uiFingerprint(h) };
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, D, { snapshot: h.snapshot(D) }, 'D');
        assert.equal(uiFingerprint(h), before.ui);
        if (late) {
          assertReceived(h, A, action, ctl, 'default', 'A');
          assertReceived(h, C, action, ctl, 'default', 'C');
        } else {
          assert.deepEqual(h.writtenProps(A), []);
          assert.deepEqual(h.writtenProps(C), []);
        }
      });

      // (v)
      it('aba Hover ativa em A -> B: nada em B (nem hover nem default); A recebe no hover', async () => {
        const { h, A, B, ctl } = arrange(action, 'hover');
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        if (late) {
          assertReceived(h, A, action, ctl, 'hover', 'A');
          assert.ok(h.writtenProps(A).every((p) => p.startsWith('hover:')), `o evento tardio caiu no default de A: ${h.writtenProps(A)}`);
        } else {
          assert.deepEqual(h.writtenProps(A), []);
        }
      });

      it('desselecionar (null) antes do evento tardio: sem exceção, ninguém é infectado', async () => {
        const { h, A, B, C, ctl } = arrange(action);
        h.select(B);
        h.select(null);
        const before = { snapshot: h.snapshot(B) };
        await assert.doesNotReject(() => action.finish(h, ctl));
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, C, { snapshot: h.snapshot(C) }, 'C');
        if (late) assertReceived(h, A, action, ctl, 'default', 'A');
      });

      it('A removido do DOM antes do evento tardio: sem exceção, sem escrita no elemento morto, B intacto', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        A.remove();
        const before = { snapshot: h.snapshot(B) };
        const aBefore = h.snapshot(A);
        const stack = h.store.undoStack.length;
        await assert.doesNotReject(() => action.finish(h, ctl));
        assertUntouched(h, B, before, 'B');
        assert.equal(h.snapshot(A), aBefore, 'elemento removido não pode receber a escrita tardia');
        assert.equal(h.store.undoStack.length, stack, 'não pode empilhar undo de elemento morto');
      });

      it('evento tardio DUPLICADO depois da troca é idempotente e não toca em B', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        const stack = h.store.undoStack.length;
        const aSnap = h.snapshot(A);
        await action.finish(h, ctl);
        assert.equal(h.store.undoStack.length, stack, 'change duplicado empilhou undo extra');
        assert.equal(h.snapshot(A), aSnap);
        assertUntouched(h, B, before, 'B');
      });
    });
  }
});

describe('(b) cenários específicos do relato', () => {
  it('seletor de cor nativo: escolher cor para A e clicar em B antes do `change` não pinta B (relato do usuário)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    const bg = h.find('#ajeito-color-bg');
    h.find('#ajeito-chip-bg').click(); // abre o seletor nativo
    h.typeInput(bg, '#ff0000'); // arrastando no gradiente
    h.typeInput(bg, '#ee1111');
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#ee1111', 'A acompanha a cor ao vivo');
    h.select(B); // clique no canvas: seleção troca antes do `change`
    h.commit(bg, '#dd2222'); // usuário confirma o diálogo
    assert.deepEqual(h.writtenProps(B), [], 'B pegou a cor do seletor de A');
    assert.equal(B.getAttribute('style'), null);
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#dd2222', 'A recebe o valor final confirmado');
    assert.equal(h.find('#ajeito-color-bg').value, '#ffffff', 'o seletor de B continua mostrando a cor de B');
  });

  it('`change` sem `input` prévio (valor confirmado direto) após a troca: só A', () => {
    for (const sel of ['#ajeito-color-bg', '#ajeito-color-fg', '#ajeito-color-border']) {
      const h = createHudHarness();
      const [A, B] = [h.makeEl('A'), h.makeEl('B')];
      h.select(A);
      const input = h.find(sel);
      h.select(B);
      h.commit(input, '#123456');
      assert.deepEqual(h.writtenProps(B), [], sel);
      assert.ok(h.writtenProps(A).length > 0, `${sel}: A deveria receber o valor confirmado`);
    }
  });

  it('re-render do MESMO elemento (abrir paleta/aba) não desativa o evento tardio do seletor órfão', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    const bg = h.find('#ajeito-color-bg');
    h.typeInput(bg, '#101010');
    h.find('#ajeito-btn-toggle-palette').click(); // re-render: o input antigo fica órfão
    assert.notEqual(h.find('#ajeito-color-bg'), bg);
    h.commit(bg, '#202020');
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#202020');
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('A -> B -> A: controle antigo de A continua gravando em A, e só nele', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    const fg = h.find('#ajeito-color-fg');
    h.typeInput(fg, '#303030');
    h.select(B);
    h.select(A);
    h.commit(fg, '#404040');
    assert.equal(h.diffOf(A, 'color').after, '#404040');
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('EyeDropper cancelado (promessa rejeitada) depois da troca: sem exceção e sem escrita', async () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.dropper = defer();
    h.window.EyeDropper = class {
      open() {
        return h.dropper.promise;
      }
    };
    h.select(A);
    h.find('#ajeito-eyedropper').click();
    h.select(B);
    h.dropper.reject(new Error('AbortError'));
    await tick();
    assert.deepEqual(h.writtenProps(A), []);
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('EyeDropper entrega valor inválido (não-hex): ignorado', async () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.dropper = defer();
    h.window.EyeDropper = class {
      open() {
        return h.dropper.promise;
      }
    };
    h.select(A);
    h.find('#ajeito-eyedropper').click();
    h.dropper.resolve({ sRGBHex: 'transparent' });
    await tick();
    assert.deepEqual(h.writtenProps(A), []);
  });

  it('selecionar outro componente com a paleta aberta não vaza a cor de um chip clicado em A', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.hud.isPaletteOpen = true;
    h.select(A);
    const chip = h.findAll('[data-palette-hex]')[5];
    h.select(B);
    chip.click();
    assert.deepEqual(h.writtenProps(B), []);
    assert.equal(h.diffOf(A, 'backgroundColor').after, chip.dataset.paletteHex);
  });
});

describe('(b)(vi) scrubber arrastado (pointer lock): trocar a seleção no meio do drag para o movimento', () => {
  function startScrub(h, field = 'padding') {
    const label = h.find(`#ajeito-scrubber-${field} .ajeito-scrubber-label`);
    assert.ok(label, `rótulo do scrubber ${field}`);
    h.document.body.style.cursor = 'text';
    h.fire(label, 'mousedown', { button: 0, clientX: 100 });
    return label;
  }
  const move = (h, dx, x) => h.window.dispatch('mousemove', { clientX: x, movementX: dx, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false });

  it('controle negativo: sem troca, o arraste altera A e termina limpo no mouseup', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    startScrub(h);
    move(h, 12, 112);
    assert.equal(h.diffOf(A, 'padding').after, '16px');
    move(h, 12, 124);
    assert.equal(h.diffOf(A, 'padding').after, '32px');
    h.window.dispatch('mouseup');
    assert.equal(h.window.listenerCount('mousemove'), 0);
    assert.equal(h.document.body.style.cursor, 'text', 'cursor restaurado');
    assert.deepEqual(h.writtenProps(B), []);
  });

  for (const next of ['B', 'null', 'multi']) {
    it(`troca de seleção (${next}) no meio do arraste: listeners removidos, cursor/pointer lock restaurados, B intacto`, () => {
      const h = createHudHarness();
      const [A, B, C] = [h.makeEl('A'), h.makeEl('B'), h.makeEl('C')];
      h.select(A);
      const label = startScrub(h);
      h.document.pointerLockElement = label;
      move(h, 12, 112);
      const aAfterFirst = h.diffOf(A, 'padding').after;
      assert.equal(aAfterFirst, '16px');

      if (next === 'B') h.select(B);
      else if (next === 'null') h.select(null);
      else h.select(B, [B, C]);

      assert.equal(h.window.listenerCount('mousemove'), 0, 'listener de mousemove da janela vazou');
      assert.equal(h.window.listenerCount('mouseup'), 0, 'listener de mouseup da janela vazou');
      assert.equal(h.document.body.style.cursor, 'text', 'cursor ew-resize ficou preso');
      assert.equal(h.document.pointerLockElement, null, 'pointer lock não foi liberado');

      const before = { snapshot: h.snapshot(B) };
      const beforeC = h.snapshot(C);
      const beforeA = h.snapshot(A);
      move(h, 40, 200);
      move(h, 40, 240);
      h.window.dispatch('mouseup');
      assertUntouched(h, B, before, 'B');
      assert.equal(h.snapshot(C), beforeC, 'C mudou após o fim do arraste');
      assert.equal(h.snapshot(A), beforeA, 'A continuou mudando depois que o arraste foi encerrado');
    });
  }

  it('Esc durante o arraste continua encerrando o scrub (comportamento atual preservado)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    startScrub(h);
    h.window.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.window.listenerCount('mousemove'), 0);
  });
});

describe('(b)(vii) menu de preset aberto em A e seleção trocada por teclado/fora do HUD', () => {
  it('menu fecha ao trocar a seleção e o item clicado depois não muda B', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    h.find('[data-field-menu="padding"]').click();
    assert.equal(h.menuEl.hidden, false);
    const item = h.menuEl.querySelector('[data-prop="padding"][data-val="24px"]');
    h.select(B); // Shift+Enter/Enter no teclado, breadcrumb, camadas...
    assert.equal(h.menuEl.hidden, true, 'o menu de A não pode ficar aberto sobre B');
    h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
    assert.deepEqual(h.writtenProps(B), []);
    assert.deepEqual(h.writtenProps(A), []);
    // e o menu de B abre normalmente depois
    h.find('[data-field-menu="padding"]').click();
    h.menuEl.querySelector('[data-prop="padding"][data-val="8px"]').click();
    assert.equal(h.diffOf(B, 'padding').after, '8px');
    assert.deepEqual(h.writtenProps(A), []);
  });

  it('menu aberto e seleção trocada para null: fecha sem exceção', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.find('[data-field-menu="cursor"]').click();
    assert.doesNotThrow(() => h.select(null));
    assert.equal(h.menuEl.hidden, true);
  });

  it('re-selecionar o MESMO elemento não fecha o menu (sem regressão de UX)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.find('[data-field-menu="padding"]').click();
    h.select(A);
    assert.equal(h.menuEl.hidden, false);
  });
});
