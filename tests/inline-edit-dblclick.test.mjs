/**
 * Ajeito — Regressão: edição de texto inline por duplo clique (+ guarda dos atalhos Enter / Shift+Enter)
 *
 * Bugs encontrados na verificação no navegador (React 18 real):
 * 1. O EventShield registrava o ouvinte `dblclick` (captura, stopImmediatePropagation) ANTES do
 *    SelectionEngine, então o duplo clique nunca chegava ao motor de seleção e a edição inline
 *    não abria. Correção: `selectionEngine.enable()` precisa vir antes de `shield.enable()`.
 * 2. O 2º pointerdown rápido de um duplo clique "subia para o pai" (clique em elemento já
 *    selecionado), então a edição inline abria no container em vez do texto clicado.
 *    Correção: sequência de duplo clique (mesmo alvo, < 450ms) não sobe para o pai.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');
const selectionEngineTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');
const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

function indexOfOrFail(source, needle, from = 0) {
  const idx = source.indexOf(needle, from);
  assert.ok(idx >= 0, `trecho não encontrado: ${needle}`);
  return idx;
}

/** Réplica da regra pura usada em SelectionEngine.handlePointerDown */
function createPointerTracker() {
  let lastTime = 0;
  let lastTarget = null;
  return (target, now) => {
    const isDoubleClickSequence = now - lastTime < 450 && lastTarget === target;
    lastTime = now;
    lastTarget = target;
    return isDoubleClickSequence;
  };
}

describe('Regressão: duplo clique → edição inline', () => {
  describe('Ordem de registro dos ouvintes (shield × seleção)', () => {
    for (const [label, source, shieldRe, selRe] of [
      ['src-canvas/index.ts', indexTs, /this\.shield\.enable\(\)/, /this\.selectionEngine\.enable\(\)/],
      ['bundle', bundle, /this\.shield\.enable\(\)/, /this\.selectionEngine\.enable\(\)/],
    ]) {
      it(`${label}: selectionEngine.enable() vem antes de shield.enable()`, () => {
        const setEdit = indexOfOrFail(source, 'setEditMode(enabled)');
        const slice = source.slice(setEdit);
        const selPos = slice.search(selRe);
        const shieldPos = slice.search(shieldRe);
        assert.ok(selPos >= 0 && shieldPos >= 0, 'enable() não encontrado em setEditMode');
        assert.ok(selPos < shieldPos, 'o shield não pode registrar dblclick antes da seleção');
      });
    }
  });

  describe('Sequência de duplo clique não sobe para o pai', () => {
    it('SelectionEngine rastreia o último pointerdown e protege a subida para o pai', () => {
      for (const source of [selectionEngineTs, bundle]) {
        assert.match(source, /lastPointerDownTime/);
        assert.match(source, /lastPointerDownTarget/);
        assert.match(source, /isDoubleClickSequence/);
        assert.match(source, /!isDoubleClickSequence\s*&&\s*this\.selectedElement/);
      }
    });

    it('regra: 2º pointerdown rápido no mesmo alvo é duplo clique; lento ou em outro alvo não é', () => {
      const track = createPointerTracker();
      const a = {};
      const b = {};
      assert.equal(track(a, 1000), false, '1º clique nunca é sequência');
      assert.equal(track(a, 1100), true, '2º clique rápido no mesmo alvo = duplo clique');
      assert.equal(track(a, 1700), false, 'clique lento (>450ms) volta a poder subir para o pai');
      assert.equal(track(b, 1800), false, 'alvo diferente não é duplo clique');
      assert.equal(track(b, 2249), true, 'limite inferior de 450ms');
      assert.equal(track(b, 2700), false, 'limite de 450ms excedido');
    });
  });

  describe('Guarda dos atalhos Enter / Shift+Enter durante a edição inline', () => {
    it('handleKeydown retorna antes dos atalhos quando isInlineEditingText ou evento na UI do Ajeito', () => {
      const shield = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
      const guard = indexOfOrFail(shield, 'if (insideUi || this.isInlineEditingText)');
      const insideUi = indexOfOrFail(shield, 'const insideUi = EventShield.isEventInsideAjeitoUI(e)');
      const enterParent = indexOfOrFail(shield, "e.key === 'Enter' && e.shiftKey");
      const enterChild = indexOfOrFail(shield, "e.key === 'Enter' && !e.shiftKey");
      assert.ok(insideUi < guard && guard < enterParent && guard < enterChild);
    });

    it('atalhos ignoram combinações com Ctrl / Meta / Alt', () => {
      const shield = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
      assert.match(
        shield,
        /e\.key === 'Enter' && e\.shiftKey && !e\.ctrlKey && !e\.metaKey && !e\.altKey/
      );
      assert.match(
        shield,
        /e\.key === 'Enter' && !e\.shiftKey && !e\.ctrlKey && !e\.metaKey && !e\.altKey/
      );
    });
  });

  describe('Regressão: fechamento da toolbar e proteção de foco ao editar texto', () => {
    it('SelectionEngine e EventShield não interceptam cliques dentro de elementos com contenteditable', () => {
      const selTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');
      const shieldTs = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
      assert.match(selTs, /target\.isContentEditable/);
      assert.match(shieldTs, /target\.isContentEditable/);
      assert.match(selTs, /contenteditable="true"/);
    });

    it('FloatingHUD possui activeInlineEdit, finishCurrentInlineEdit e fecha ao trocar de elemento', () => {
      const hudTs = readFloatingHudSource();
      assert.match(hudTs, /activeInlineEdit/);
      assert.match(hudTs, /finishCurrentInlineEdit/);
      assert.match(hudTs, /this\.activeInlineEdit\.element !== el/);
      assert.match(hudTs, /window\.addEventListener\('pointerdown', onWindowPointerDown/);
    });
  });
});
