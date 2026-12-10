/**
 * Testes unitários e de contrato para Alças Acessíveis de Canvas e Controles de Ponteiro Único no HUD
 * (WCAG 2.2 SC 2.5.7, SC 2.1.1, SC 4.1.2, SC 2.4.7, SC 2.5.8).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bundleStyleCode } from './helpers/ts-modules.mjs';
import { readShadowHostSource } from './helpers/shadow-host-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = readShadowHostSource();

function loadAccessibleRuntime() {
  const code = [
    bundleStyleCode('src-canvas/core/drag-input.ts'),
    bundleStyleCode('src-canvas/core/accessible-handle.ts'),
    bundleStyleCode('src-canvas/core/event-shield.ts'),
    'return { bindAccessibleSliderHandle, updateAccessibleSliderValue, isAccessibleHandleTarget, findSiblingReorderIndices, EventShield };',
  ].join('\n');
  const fakeWindow = {
    addEventListener() {},
    removeEventListener() {},
  };
  return new Function('window', 'HTMLElement', code)(fakeWindow, class {});
}

function makeFakeElement(tag = 'div') {
  const attrs = new Map();
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    type: '',
    dataset: {},
    style: {},
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    hasAttribute(k) { return attrs.has(k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, evt) {
      for (const fn of listeners.get(type) || []) fn(evt);
    },
    closest(sel) {
      if (sel === '[data-ajeito-accessible-handle]' && attrs.has('data-ajeito-accessible-handle')) return el;
      return null;
    },
  };
  return el;
}

describe('Alças acessíveis de canvas e controles de ponteiro único no HUD', () => {
  it('accessible-handle.ts configura role="slider", tabindex="0" e setas sem disparar propagação', () => {
    const rt = loadAccessibleRuntime();
    assert.equal(typeof rt.bindAccessibleSliderHandle, 'function');
    assert.equal(typeof rt.updateAccessibleSliderValue, 'function');
    assert.equal(typeof rt.isAccessibleHandleTarget, 'function');

    const el = makeFakeElement('div');
    const calls = [];
    rt.bindAccessibleSliderHandle(el, {
      label: 'Raio do canto sup. esq.',
      min: 0,
      max: 48,
      value: 8,
      valueText: '8px',
      onStep: (delta, ev) => calls.push({ delta, shift: ev.shiftKey, alt: ev.altKey }),
    });

    assert.equal(el.getAttribute('tabindex'), '0');
    assert.equal(el.getAttribute('role'), 'slider');
    assert.equal(el.getAttribute('aria-label'), 'Raio do canto sup. esq.');
    assert.equal(el.getAttribute('aria-valuemin'), '0');
    assert.equal(el.getAttribute('aria-valuemax'), '48');
    assert.equal(el.getAttribute('aria-valuenow'), '8');
    assert.equal(el.getAttribute('aria-valuetext'), '8px');
    assert.equal(el.getAttribute('data-ajeito-accessible-handle'), 'slider');

    let prevented = false;
    let stopped = false;
    el.dispatch('keydown', {
      key: 'ArrowRight',
      shiftKey: true,
      altKey: true,
      ctrlKey: false,
      metaKey: false,
      preventDefault() { prevented = true; },
      stopPropagation() { stopped = true; },
    });

    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.deepEqual(calls, [{ delta: 1, shift: true, alt: true }]);

    rt.updateAccessibleSliderValue(el, 16, '16px', 64, 0);
    assert.equal(el.getAttribute('aria-valuenow'), '16');
    assert.equal(el.getAttribute('aria-valuetext'), '16px');
    assert.equal(el.getAttribute('aria-valuemax'), '64');
  });

  it('EventShield não dispara onArrowNudge quando o foco está numa alça acessível', () => {
    const rt = loadAccessibleRuntime();
    let nudged = false;
    const shield = new rt.EventShield({
      onArrowNudge: () => { nudged = true; },
    });
    shield.enable();

    const handle = makeFakeElement('div');
    handle.setAttribute('data-ajeito-accessible-handle', 'slider');

    const fakeEvent = {
      key: 'ArrowRight',
      shiftKey: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      isComposing: false,
      keyCode: 39,
      target: handle,
      composedPath: () => [handle],
      preventDefault() {},
      stopPropagation() {},
    };
    shield.handleKeydown(fakeEvent);
    assert.equal(nudged, false, 'EventShield não deve acionar nudge global em alça acessível');
    shield.disable();
  });

  it('SelectionOverlay usa <button type="button"> para a alça Mover e sliders ARIA nas 8 alças de resize', () => {
    assert.match(bundleContent, /document\.createElement\('button'\)/);
    assert.match(bundleContent, /aria-label',\s*'Mover elemento'/);
    assert.match(bundleContent, /Redimensionar canto superior esquerdo/);
    assert.match(bundleContent, /Redimensionar borda direita/);
    assert.match(bundleContent, /cancelKeyboardMove\(\)/);
  });

  it('DragEngine expõe reorderSelected(delta) reutilizando recordReorderInParent', () => {
    assert.match(bundleContent, /reorderSelected\(delta/);
    assert.match(bundleContent, /recordReorderInParent\(this\.selectedElement/);
  });

  it('Floating HUD expõe controles de ponteiro único: Posição do painel, Mover antes/depois, nudge 4 direções, Por lado e Por canto', () => {
    assert.match(bundleContent, /id="ajeito-hud-position"/);
    assert.match(bundleContent, /aria-label="Posição do painel"/);
    assert.match(bundleContent, /data-hud-position="/);
    assert.match(bundleContent, /data-ajeito-reorder="-1"/);
    assert.match(bundleContent, /data-ajeito-reorder="1"/);
    assert.match(bundleContent, /Mover antes/);
    assert.match(bundleContent, /Mover depois/);
    assert.match(bundleContent, /data-hud-nudge="up"/);
    assert.match(bundleContent, /data-hud-nudge="right"/);
    assert.match(bundleContent, /id="ajeito-padding-sides"/);
    assert.match(bundleContent, /id="ajeito-radius-corners"/);
    assert.match(bundleContent, /inputId:\s*'ajeito-input-padding-top'/);
    assert.match(bundleContent, /inputId:\s*'ajeito-input-radius-tl'/);
  });

  it('Shadow DOM inclui anel :focus-visible de alto contraste em duas cores (C40/C45) e alvo mínimo 24x24px', () => {
    assert.match(shadowHostTs, /\.ajeito-handle:focus-visible::after/);
    assert.match(shadowHostTs, /\.ajeito-radius-dot:focus-visible/);
    assert.match(shadowHostTs, /\.ajeito-padding-bar:focus-visible/);
    assert.match(shadowHostTs, /#ajeito-hud-position\s*\{[^}]*min-width:\s*24px/);
    assert.match(shadowHostTs, /#ajeito-hud-close,\s*#ajeito-hud-position\s*\{\s*min-width:\s*44px;\s*min-height:\s*44px;/);
  });
});
