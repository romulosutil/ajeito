/**
 * Edição inline: o atributo `contenteditable` ORIGINAL do elemento é restaurado exatamente em todos
 * os caminhos de saída (antes ficava `contenteditable="false"` mesmo se o atributo nem existia).
 * Executa o FloatingHUD real em DOM falso.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';

/** Cada caminho de saída: [rótulo, função que encerra a edição do elemento `el`]. */
const EXITS = [
  ['Enter (confirmar)', (h, el) => h.fire(el, 'keydown', { key: 'Enter', shiftKey: false })],
  ['Esc (cancelar)', (h, el) => h.fire(el, 'keydown', { key: 'Escape' })],
  ['blur', (h, el) => h.fire(el, 'blur', { relatedTarget: null })],
  ['clique fora (pointerdown)', (h, el) => h.window.dispatch('pointerdown', { target: h.makeEl('fora') })],
  ['troca de seleção', (h, el) => h.hud.showForElement(h.makeEl('outro'))],
  ['desabilitar / limpar seleção', (h, el) => h.hud.showForElement(null)],
  ['finishCurrentInlineEdit', (h) => h.hud.finishCurrentInlineEdit()],
  ['cancelCurrentInlineEdit', (h) => h.hud.cancelCurrentInlineEdit()],
  ['botão Confirmar da barra', (h) => h.fire(h.hud.inlineToolbarEl.querySelector('[data-action="confirm"]'), 'click')],
  ['botão Cancelar da barra', (h) => h.fire(h.hud.inlineToolbarEl.querySelector('[data-action="cancel"]'), 'click')],
  ['focusout da barra', (h) => h.fire(h.hud.inlineToolbarEl, 'focusout', { relatedTarget: null })],
];

const ORIGINALS = [
  ['ausente', null],
  ['"false"', 'false'],
  ['"true"', 'true'],
  ['"plaintext-only"', 'plaintext-only'],
];

describe('edição inline restaura o contenteditable original', () => {
  for (const [exitName, exit] of EXITS) {
    for (const [origName, orig] of ORIGINALS) {
      it(`${exitName} com atributo original ${origName}`, () => {
        const h = createHudHarness();
        const el = h.makeEl('titulo');
        el.textContent = 'Texto original';
        if (orig !== null) el.setAttribute('contenteditable', orig);

        h.hud.enableInlineTextEdit(el);
        assert.equal(el.getAttribute('contenteditable'), 'true', 'editando = contenteditable="true"');
        assert.equal(h.hud.isInlineEditing(), true);

        exit(h, el);

        assert.equal(h.hud.isInlineEditing(), false, 'edição encerrada');
        assert.equal(
          el.getAttribute('contenteditable'),
          orig,
          orig === null ? 'atributo deve voltar a AUSENTE (nada de contenteditable="false")' : `atributo deve voltar a ${orig}`
        );
        assert.equal(el.hasAttribute('contenteditable'), orig !== null);
      });
    }
  }

  it('filhos protegidos também voltam ao estado original (ausente ou valor anterior)', () => {
    const h = createHudHarness();
    const el = h.makeEl('btn', { tag: 'button' });
    el.innerHTML = 'Salvar <svg id="ic1"></svg><span id="ic2" contenteditable="true"></span>';
    const [, ic1, ic2] = [null, ...el.childNodes.filter((n) => n.nodeType === 1)];
    // Isolamento só roda para filhos não-textuais: o svg/span ficam protegidos durante a edição
    h.hud.enableInlineTextEdit(el);
    assert.equal(ic1.getAttribute('contenteditable'), 'false');
    assert.equal(ic1.getAttribute('data-ajeito-preserved'), 'true');
    h.fire(el, 'keydown', { key: 'Escape' });
    // Esc restaura o innerHTML original (nós novos, sem atributos); o confirmar restaura os existentes.
    h.hud.enableInlineTextEdit(el);
    const now = el.childNodes.filter((n) => n.nodeType === 1);
    h.fire(el, 'keydown', { key: 'Enter' });
    assert.equal(now[0].hasAttribute('contenteditable'), false);
    assert.equal(now[0].hasAttribute('data-ajeito-preserved'), false);
    assert.equal(now[1].getAttribute('contenteditable'), 'true');
    assert.ok(ic2);
  });

  it('confirmar com texto alterado grava no store e ainda restaura o atributo ausente', () => {
    const h = createHudHarness();
    const el = h.makeEl('titulo2');
    el.textContent = 'Antes';
    h.hud.enableInlineTextEdit(el);
    el.textContent = 'Depois';
    h.fire(el, 'keydown', { key: 'Enter', shiftKey: false });
    assert.equal(el.hasAttribute('contenteditable'), false);
    assert.equal(h.store.getModificationCount(), 1);
  });

  it('reentrar na edição de outro elemento encerra o anterior restaurando o atributo dele', () => {
    const h = createHudHarness();
    const a = h.makeEl('a');
    const b = h.makeEl('b');
    a.setAttribute('contenteditable', 'false');
    h.hud.enableInlineTextEdit(a);
    h.hud.enableInlineTextEdit(b);
    assert.equal(a.getAttribute('contenteditable'), 'false');
    assert.equal(b.getAttribute('contenteditable'), 'true');
    h.hud.finishCurrentInlineEdit();
    assert.equal(b.hasAttribute('contenteditable'), false);
  });
});
