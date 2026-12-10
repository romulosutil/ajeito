import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

describe('Event Shield (Regressão de Bloqueio de Eventos)', () => {
  it('registra auxclick em minúsculas (Regressão Bug 1)', () => {
    // Verifica tanto no bundle compilado quanto no source
    assert.match(bundleContent, /'click',\s*'dblclick',\s*'submit',\s*'auxclick'/);
    assert.doesNotMatch(bundleContent, /'AuxClick'/);

    const tsSource = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
    assert.match(tsSource, /'click',\s*'dblclick',\s*'submit',\s*'auxclick'/);
    assert.doesNotMatch(tsSource, /'AuxClick'/);
  });

  it('detecta corretamente se evento pertence ao #ajeito-root', () => {
    // Mock simples de objeto Event e HTMLElement
    const createMockNode = (id, parent = null) => {
      const node = { id, parentNode: parent, closest: (sel) => (sel === '#ajeito-root' && (id === 'ajeito-root' || parent?.closest?.(sel)) ? node : null) };
      return node;
    };

    const isInsideUI = (e) => {
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        for (const node of path) {
          if (node && node.id === 'ajeito-root') return true;
        }
      }
      const target = e.target;
      return Boolean(target && target.closest && target.closest('#ajeito-root'));
    };

    const root = createMockNode('ajeito-root');
    const childInUI = createMockNode('ajeito-hud-btn', root);
    const outsideEl = createMockNode('btn-checkout');

    assert.equal(isInsideUI({ composedPath: () => [childInUI, root], target: childInUI }), true);
    assert.equal(isInsideUI({ composedPath: () => [outsideEl], target: outsideEl }), false);
  });

  it('calcula deslocamento de setas (Nudge 1px vs 8px com Shift)', () => {
    const computeNudge = (key, shiftKey) => {
      const step = shiftKey ? 8 : 1;
      const dx = key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0;
      const dy = key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0;
      return { dx, dy };
    };

    assert.deepEqual(computeNudge('ArrowRight', false), { dx: 1, dy: 0 });
    assert.deepEqual(computeNudge('ArrowRight', true), { dx: 8, dy: 0 });
    assert.deepEqual(computeNudge('ArrowDown', false), { dx: 0, dy: 1 });
    assert.deepEqual(computeNudge('ArrowUp', true), { dx: 0, dy: -8 });
    assert.deepEqual(computeNudge('ArrowLeft', false), { dx: -1, dy: 0 });
  });
});

describe('Event Shield: undo/redo com foco no HUD (módulo real)', async () => {
  // Executa o EventShield REAL (sem regex): window mínimo que registra os listeners de captura.
  const { loadPureModule } = await import('./helpers/ts-modules.mjs');
  const listeners = new Map();
  class FakeHTMLElement {
    constructor(tag, props = {}) {
      this.tagName = tag.toUpperCase();
      Object.assign(this, props);
    }
  }
  globalThis.HTMLElement = FakeHTMLElement;
  globalThis.window = {
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name) => listeners.delete(name),
  };
  const { EventShield } = await loadPureModule('src-canvas/core/event-shield.ts');

  const root = new FakeHTMLElement('div', { id: 'ajeito-root' });
  const hudTarget = (tag, props = {}) => new FakeHTMLElement(tag, props);

  /** Evento de teclado vindo de `target` (dentro do HUD ou da página). */
  function press(target, key, mods = {}, { inside = true } = {}) {
    const calls = { prevented: false, stopped: false };
    const e = {
      key,
      ctrlKey: false, metaKey: false, shiftKey: false, altKey: false,
      ...mods,
      target,
      composedPath: () => (inside ? [target, root] : [target]),
      preventDefault: () => { calls.prevented = true; },
      stopPropagation: () => { calls.stopped = true; },
    };
    listeners.get('keydown')(e);
    return calls;
  }

  function makeShield() {
    const log = { undo: 0, redo: 0, esc: 0 };
    const shield = new EventShield({
      onUndoShortcut: () => log.undo++,
      onRedoShortcut: () => log.redo++,
      onEscapePressed: () => log.esc++,
    });
    shield.enable();
    return { shield, log };
  }

  it('Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y / Cmd+Z com foco em controle NÃO textual do HUD acionam o undo/redo global', () => {
    const { shield, log } = makeShield();
    const nonText = [
      hudTarget('input', { type: 'color' }),
      hudTarget('input', { type: 'range' }),
      hudTarget('input', { type: 'checkbox' }),
      hudTarget('button'),
      hudTarget('div', { isContentEditable: false }),
      hudTarget('input', { type: 'number', readOnly: true }),
      hudTarget('input', { type: 'text', disabled: true }),
    ];
    for (const el of nonText) {
      const u = press(el, 'z', { ctrlKey: true });
      assert.equal(u.prevented && u.stopped, true, 'undo consome o evento');
      press(el, 'z', { ctrlKey: true, shiftKey: true });
      press(el, 'y', { ctrlKey: true });
      press(el, 'z', { metaKey: true });
    }
    assert.equal(log.undo, nonText.length * 2);
    assert.equal(log.redo, nonText.length * 2);
    shield.disable();
  });

  it('com foco em campo de texto/number/textarea/contenteditable do HUD o Ctrl+Z segue nativo', () => {
    const { shield, log } = makeShield();
    const textual = [
      hudTarget('input', { type: 'text' }),
      hudTarget('input', { type: 'number' }),
      hudTarget('input', { type: 'search' }),
      hudTarget('input', {}),
      hudTarget('textarea'),
      hudTarget('div', { isContentEditable: true }),
    ];
    for (const el of textual) {
      const u = press(el, 'z', { ctrlKey: true });
      assert.equal(u.prevented, false, `${el.tagName}/${el.type} não pode ter o Ctrl+Z sequestrado`);
      press(el, 'z', { ctrlKey: true, shiftKey: true });
      press(el, 'y', { ctrlKey: true });
    }
    assert.equal(log.undo, 0);
    assert.equal(log.redo, 0);
    shield.disable();
  });

  it('durante edição inline (ou menu aberto) o Ctrl+Z não aciona o undo global, mesmo em botão do HUD', () => {
    const { shield, log } = makeShield();
    shield.setInlineEditingText(true);
    press(hudTarget('button'), 'z', { ctrlKey: true });
    press(hudTarget('div', { isContentEditable: true }), 'z', { ctrlKey: true }, { inside: false });
    assert.equal(log.undo, 0);
    shield.setInlineEditingText(false);
    press(hudTarget('button'), 'z', { ctrlKey: true });
    assert.equal(log.undo, 1);
    shield.disable();
  });

  it('na página (fora do HUD) o comportamento anterior é preservado', () => {
    const { shield, log } = makeShield();
    press(hudTarget('div'), 'z', { ctrlKey: true }, { inside: false });
    assert.equal(log.undo, 1);
    // Campo editável da página: Ctrl+Z é do campo
    press(hudTarget('input', { type: 'text' }), 'z', { ctrlKey: true }, { inside: false });
    assert.equal(log.undo, 1);
    // Teclas sem modificador nunca disparam undo
    press(hudTarget('button'), 'z', {});
    assert.equal(log.undo, 1);
    shield.disable();
  });

  it('Esc no HUD continua limpando a seleção e teclas comuns não são consumidas', () => {
    const { shield, log } = makeShield();
    press(hudTarget('button'), 'Escape');
    assert.equal(log.esc, 1);
    const c = press(hudTarget('button'), 'a', { ctrlKey: true });
    assert.equal(c.prevented, false);
    shield.disable();
  });

  it('setas na página só bloqueiam rolagem nativa quando onArrowNudge retorna true (elemento selecionado)', () => {
    let selected = false;
    const nudges = [];
    const shield = new EventShield({
      onArrowNudge: (dx, dy, shift) => {
        if (!selected) return false;
        nudges.push({ dx, dy, shift });
        return true;
      },
    });
    shield.enable();

    const body = hudTarget('div');
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) {
      const r = press(body, key, {}, { inside: false });
      assert.equal(r.prevented, false, `${key} sem seleção deve liberar rolagem nativa`);
      assert.equal(r.stopped, false, `${key} sem seleção não deve parar propagação`);
    }
    assert.equal(nudges.length, 0);

    selected = true;
    const r1 = press(body, 'ArrowDown', {}, { inside: false });
    assert.equal(r1.prevented, true);
    assert.equal(r1.stopped, true);
    const r2 = press(body, 'ArrowRight', { shiftKey: true }, { inside: false });
    assert.equal(r2.prevented, true);
    assert.equal(r2.stopped, true);
    assert.deepEqual(nudges, [
      { dx: 0, dy: 1, shift: false },
      { dx: 8, dy: 0, shift: true },
    ]);

    shield.disable();
  });
});
