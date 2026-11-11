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
