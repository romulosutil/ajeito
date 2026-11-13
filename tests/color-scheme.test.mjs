/**
 * Ajeito — Dark mode: edição de cor com a página em tema escuro.
 * Antes: a intenção ia como BASE (`bg-slate-900`) e, aplicada no código, sobrescrevia o tema claro.
 * Agora: tema ativo detectado (html.dark / data-theme / prefers-color-scheme); com a variante `dark:`
 * em uso no projeto, a intenção de cor vira `dark:...` e o diff/payload ganham `colorScheme: 'dark'`
 * (campos OPCIONAIS: no tema claro o payload fica idêntico ao anterior).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import { loadSessionStoreClass } from './helpers/ts-modules.mjs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const js = module.stripTypeScriptTypes(read('src-canvas/core/session-store/color-scheme.ts'));
const CS = await import(`data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`);

const node = ({ classes = [], attrs = {}, colorScheme = '' } = {}) => ({
  classList: { contains: (c) => classes.includes(c) },
  getAttribute: (n) => (n in attrs ? attrs[n] : null),
  style: { colorScheme },
});
const docWith = ({ html = node(), body = node(), darkClasses = false } = {}) => ({
  documentElement: html,
  body,
  querySelector: (sel) => (sel === '[class*="dark:"]' && darkClasses ? {} : null),
});
const media = (dark) => ({ matchMedia: (q) => ({ matches: dark && q === '(prefers-color-scheme: dark)' }) });

describe('detectColorScheme — sinais do tema ativo', () => {
  const cases = [
    ['html.dark', docWith({ html: node({ classes: ['dark'] }) }), media(false), 'dark', 'class'],
    ['body.dark', docWith({ body: node({ classes: ['dark'] }) }), media(false), 'dark', 'class'],
    ['html.light vence prefers dark', docWith({ html: node({ classes: ['light'] }) }), media(true), 'light', 'class'],
    ['data-theme=dark', docWith({ html: node({ attrs: { 'data-theme': 'dark' } }) }), media(false), 'dark', 'attribute'],
    ['data-theme=light vence prefers dark', docWith({ html: node({ attrs: { 'data-theme': 'light' } }) }), media(true), 'light', 'attribute'],
    ['data-mode="theme-dark"', docWith({ html: node({ attrs: { 'data-mode': 'theme-dark' } }) }), media(false), 'dark', 'attribute'],
    ['data-bs-theme=dark (Bootstrap)', docWith({ html: node({ attrs: { 'data-bs-theme': 'dark' } }) }), media(false), 'dark', 'attribute'],
    ['style color-scheme: dark', docWith({ html: node({ colorScheme: 'dark' }) }), media(false), 'dark', 'style'],
    ['color-scheme "light dark" + prefers dark => media', docWith({ html: node({ colorScheme: 'light dark' }) }), media(true), 'dark', 'media'],
    ['só prefers-color-scheme: dark', docWith(), media(true), 'dark', 'media'],
    ['nada => claro', docWith(), media(false), 'light', 'default'],
    ['sem window/matchMedia => claro', docWith(), undefined, 'light', 'default'],
  ];
  for (const [label, doc, win, scheme, source] of cases) {
    it(label, () => {
      const d = CS.detectColorScheme(doc, win);
      assert.equal(d.scheme, scheme);
      assert.equal(d.source, source);
    });
  }

  it('usesDarkVariant = há classes `dark:` no DOM', () => {
    assert.equal(CS.detectColorScheme(docWith({ darkClasses: true })).usesDarkVariant, true);
    assert.equal(CS.detectColorScheme(docWith()).usesDarkVariant, false);
    assert.equal(CS.detectColorScheme(undefined).scheme, 'light');
  });
});

describe('withDarkVariant / resolveSchemeForEdit', () => {
  it('prefixa dark: antes das variantes, sem duplicar', () => {
    assert.equal(CS.withDarkVariant('bg-slate-900'), 'dark:bg-slate-900');
    assert.equal(CS.withDarkVariant('hover:bg-slate-900'), 'dark:hover:bg-slate-900');
    assert.equal(CS.withDarkVariant('!bg-red-500'), 'dark:!bg-red-500');
    assert.equal(CS.withDarkVariant('dark:bg-x'), 'dark:bg-x');
    assert.equal(CS.withDarkVariant('md:dark:bg-x'), 'md:dark:bg-x');
    assert.equal(CS.withDarkVariant(''), '');
    assert.equal(CS.hasDarkVariant('bg-dark'), false, '"dark" na utilitária não é variante');
  });

  const dark = { scheme: 'dark', source: 'class', usesDarkVariant: true };
  const darkVars = { scheme: 'dark', source: 'attribute', usesDarkVariant: false };
  const light = { scheme: 'light', source: 'default', usesDarkVariant: true };

  it('escuro + cor + projeto com dark: => dark: e colorScheme', () => {
    assert.deepEqual(CS.resolveSchemeForEdit('backgroundColor', 'bg-slate-900', dark), {
      colorScheme: 'dark',
      tailwindIntent: 'dark:bg-slate-900',
    });
  });
  it('escuro por variáveis CSS (sem classes dark:) => só colorScheme, intent intacta', () => {
    assert.deepEqual(CS.resolveSchemeForEdit('color', 'text-white', darkVars), { colorScheme: 'dark', tailwindIntent: 'text-white' });
  });
  it('propriedade que não é cor (padding) não muda no escuro', () => {
    assert.deepEqual(CS.resolveSchemeForEdit('paddingTop', 'pt-4', dark), { tailwindIntent: 'pt-4' });
  });
  it('tema claro: nada muda (retrocompatível)', () => {
    assert.deepEqual(CS.resolveSchemeForEdit('backgroundColor', 'bg-white', light), { tailwindIntent: 'bg-white' });
  });
});

// ---------------------------------------------------------------------------
// Integração: SessionStore real (recordStyleChange + buildPayload)
// ---------------------------------------------------------------------------
class FakeEl {
  constructor(className = '') {
    this.tagName = 'DIV';
    this.className = className;
    this.isConnected = true;
    this.parentElement = null;
    this.children = [];
    this.style = {};
    this.classList = { contains: (c) => className.split(/\s+/).includes(c) };
  }
  getAttribute() {
    return null;
  }
  setAttribute() {}
  removeAttribute() {}
  hasAttribute() {
    return false;
  }
}

function makeStore({ darkHtml = false, darkClasses = false, prefersDark = false } = {}) {
  const html = node({ classes: darkHtml ? ['dark'] : [] });
  const document = {
    ...docWith({ html, darkClasses }),
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
    querySelectorAll: () => [],
  };
  const window = {
    innerWidth: 1280,
    innerHeight: 800,
    location: { href: 'http://localhost:3000/' },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    ...media(prefersDark),
  };
  const SessionStore = loadSessionStoreClass({ window, document });
  SessionStore.computeElementContrast = () => ({ contrastRatio: 21, wcagLevel: 'AAA' });
  const store = new SessionStore();
  store.enableAutoPersistence?.(false);
  store.readBaseComputed = () => '';
  return { store, SessionStore };
}

describe('SessionStore — edição de cor em tema escuro', () => {
  it('tema claro: intent base, sem colorScheme no diff nem no payload (contrato inalterado)', () => {
    const { store } = makeStore({ darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
    const diff = store.getRecord(el).styleDiff.backgroundColor;
    assert.equal(diff.tailwindIntent, 'bg-slate-900');
    assert.equal('colorScheme' in diff, false);
    assert.equal('colorScheme' in store.buildPayload(), false);
  });

  it('html.dark + projeto com dark: => `dark:bg-slate-900`, colorScheme no diff e no payload', () => {
    const { store } = makeStore({ darkHtml: true, darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
    const diff = store.getRecord(el).styleDiff.backgroundColor;
    assert.equal(diff.tailwindIntent, 'dark:bg-slate-900');
    assert.equal(diff.colorScheme, 'dark');
    assert.equal(store.buildPayload().colorScheme, 'dark');
  });

  it('intent inferida (sem tailwindIntent do chamador) também recebe dark:', () => {
    const { store } = makeStore({ prefersDark: true, darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'color', '#ffffff');
    const diff = store.getRecord(el).styleDiff.color;
    assert.match(diff.tailwindIntent, /^dark:/);
    assert.equal(diff.colorScheme, 'dark');
  });

  it('estado hover no escuro: dark:hover:...', () => {
    const { store } = makeStore({ darkHtml: true, darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#1e293b', { stateTarget: 'hover', tailwindIntent: 'hover:bg-slate-800' });
    const diff = store.getRecord(el).cascadeDiffs.hover.backgroundColor;
    assert.equal(diff.tailwindIntent, 'dark:hover:bg-slate-800');
  });

  it('espaçamento no escuro não ganha dark: nem colorScheme', () => {
    const { store } = makeStore({ darkHtml: true, darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'paddingTop', '16px', { tailwindIntent: 'pt-4' });
    const diff = store.getRecord(el).styleDiff.paddingTop;
    assert.equal(diff.tailwindIntent, 'pt-4');
    assert.equal('colorScheme' in diff, false);
  });

  it('mesmo valor repetido no escuro (input + change) não empilha 2 entradas de undo', () => {
    const { store } = makeStore({ darkHtml: true, darkClasses: true });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
    const depth = store.undoStack.length;
    store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
    assert.equal(store.undoStack.length, depth);
  });

  it('tema escuro só por variáveis CSS (sem classes dark:): colorScheme marcado, intent base', () => {
    const { store } = makeStore({ darkHtml: true, darkClasses: false });
    const el = new FakeEl();
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
    const diff = store.getRecord(el).styleDiff.backgroundColor;
    assert.equal(diff.tailwindIntent, 'bg-slate-900');
    assert.equal(diff.colorScheme, 'dark');
  });
});
