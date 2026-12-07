import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHudHarness } from './helpers/hud-harness.mjs';

const flexField = (h, prop) => h.find(`[data-flex-property="${prop}"]`);

test('Layout edita quebra, alinhamento e distribuição de um container inline-flex', () => {
  const h = createHudHarness();
  const container = h.makeEl('layout', { style: 'display: inline-flex; flex-wrap: nowrap;' });
  h.select(container);

  assert.ok(flexField(h, 'flexWrap'));
  assert.equal(flexField(h, 'alignContent'), null);
  h.commit(flexField(h, 'flexWrap'), 'wrap-reverse');
  assert.ok(flexField(h, 'alignContent'));
  h.commit(flexField(h, 'justifyContent'), 'space-between');
  h.commit(flexField(h, 'alignItems'), 'baseline');
  h.commit(flexField(h, 'alignContent'), 'space-evenly');

  assert.equal(container.style.display, 'inline-flex');
  assert.equal(container.style.flexWrap, 'wrap-reverse');
  assert.equal(container.style.justifyContent, 'space-between');
  assert.equal(container.style.alignItems, 'baseline');
  assert.equal(container.style.alignContent, 'space-evenly');
  const { styleDiff } = h.payloadFor(container);
  assert.equal(styleDiff.display, undefined);
  assert.equal(styleDiff.flexWrap.tailwindIntent, 'flex-wrap-reverse');
  assert.equal(styleDiff.justifyContent.tailwindIntent, 'justify-between');
  assert.equal(styleDiff.alignItems.tailwindIntent, 'items-baseline');
  assert.equal(styleDiff.alignContent.tailwindIntent, 'content-evenly');

  h.store.undoLastAction();
  assert.equal(h.diffOf(container, 'alignContent'), undefined);
  h.store.redoLastAction();
  assert.equal(container.style.alignContent, 'space-evenly');
});

test('Layout avançado preserva o valor base e permite reverter o estado selecionado', () => {
  const h = createHudHarness();
  const container = h.makeEl('layout', { style: 'justify-content: flex-end;' });
  h.select(container);
  h.fire(h.find('[data-state-target="open"]'), 'click');
  h.commit(flexField(h, 'justifyContent'), 'space-around');

  assert.equal(h.diffOf(container, 'justifyContent'), undefined);
  assert.equal(h.diffOf(container, 'justifyContent', 'open').tailwindIntent, 'data-[state=open]:justify-around');
  assert.equal(container.style.justifyContent, 'space-around');
  h.fire(h.find('[data-revert="spacing"]'), 'click');
  assert.equal(h.diffOf(container, 'justifyContent', 'open'), undefined);
  assert.equal(container.style.justifyContent, 'flex-end');
});

test('o controle usa a seleção capturada mesmo após trocar de container', () => {
  const h = createHudHarness();
  const first = h.makeEl('first');
  const second = h.makeEl('second');
  const block = h.makeEl('block', { style: 'display: block;' });

  h.select(first, [first, second]);
  const oldControl = flexField(h, 'flexWrap');
  h.select(block);
  assert.equal(flexField(h, 'flexWrap'), null);
  h.commit(oldControl, 'wrap');
  assert.equal(first.style.flexWrap, 'wrap');
  assert.equal(second.style.flexWrap, 'wrap');
  assert.equal(h.diffOf(block, 'flexWrap'), undefined);
  assert.equal(flexField(h, 'flexWrap'), null);
});
