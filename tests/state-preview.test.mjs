/**
 * Abas de estado do Floating HUD (Padrão/Hover/Foco/Desativado/Aberto): o Fundo/Texto exibido
 * tem que ser o valor autoral da aba, não o computed REAL do navegador (que reflete :hover/:focus
 * sob o cursor). Executa SessionStore de verdade (src-canvas/core/session-store.ts transpilado
 * como no bundle), com elementos falsos e `readBaseComputed` stubado.
 *
 * Bugs cobertos: B1 (preload /NN), B2 (getEffectiveStyle vaza computed), B5 (background-image),
 * B6 (style autoral), B7 (regras :focus/:active/:disabled), B8 (releaseStatePreview), B9 (before).
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSessionStoreClass } from './helpers/ts-modules.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

// --------------------------------------------------------------------------------------------
// Ambiente falso
// --------------------------------------------------------------------------------------------
const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (p) => p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

class FakeEl {
  constructor({ className = '', style, tag = 'BUTTON' } = {}) {
    this.tagName = tag;
    this.className = className;
    this.attrs = {};
    this.hasStyleAttr = false;
    this.styleData = {};
    this.parentElement = null;
    this.parentNode = null;
    this.nextSibling = null;
    this.isConnected = true;
    const owner = this;
    this.style = new Proxy(this.styleData, {
      get: (t, k) => (k in t ? t[k] : ''),
      set: (t, k, v) => {
        owner.hasStyleAttr = true;
        if (v === '' || v == null) delete t[k];
        else t[k] = String(v);
        return true;
      },
    });
    if (style !== undefined) this.setAttribute('style', style);
  }
  setAttribute(name, value) {
    if (name === 'style') {
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
      this.hasStyleAttr = true;
      for (const decl of String(value).split(';')) {
        const i = decl.indexOf(':');
        if (i > 0) this.styleData[camel(decl.slice(0, i))] = decl.slice(i + 1).trim();
      }
    } else {
      this.attrs[name] = String(value);
    }
  }
  getAttribute(name) {
    if (name === 'style') {
      if (!this.hasStyleAttr) return null;
      return Object.entries(this.styleData)
        .map(([k, v]) => `${kebab(k)}: ${v};`)
        .join(' ');
    }
    return name in this.attrs ? this.attrs[name] : null;
  }
  hasAttribute(name) {
    return this.getAttribute(name) !== null;
  }
  removeAttribute(name) {
    if (name === 'style') {
      this.hasStyleAttr = false;
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
    } else {
      delete this.attrs[name];
    }
  }
}

/** Valores que o navegador devolveria com o cursor SOBRE o botão (estado :hover vazando). */
const HOVER_LEAK = {
  backgroundColor: 'rgb(51, 65, 85)',
  color: 'rgb(255, 255, 255)',
  letterSpacing: '9px',
  borderColor: 'rgb(51, 65, 85)',
};

/** Classes reais do botão "Cancelar" do demo.html. */
const DEMO_CLASSES =
  'px-5 py-2.5 rounded-xl border border-slate-600 bg-slate-700/50 text-slate-200 font-medium hover:bg-slate-700 hover:text-white transition';

let sheet;
let SessionStore;
let store;
let computedCalls;

function setup(base = {}) {
  sheet = { textContent: '' };
  computedCalls = [];
  const document = {
    head: { appendChild() {} },
    getElementById: (id) => (id === 'ajeito-preview-sheet' ? sheet : null),
    createElement: (tag) => (tag === 'style' ? sheet : new FakeEl({ tag: String(tag).toUpperCase() })),
  };
  const window = {
    innerWidth: 1280,
    getComputedStyle: (e) => {
      computedCalls.push(e);
      return {
        ...HOVER_LEAK,
        display: 'inline-block',
        getPropertyValue: (p) => HOVER_LEAK[p.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] || '',
      };
    },
  };
  SessionStore = loadSessionStoreClass({ window, document });
  SessionStore.computeElementContrast = () => ({ contrastRatio: 21, wcagLevel: 'AAA' });
  store = new SessionStore();
  store.enableAutoPersistence(false);
  // Computed do base SEM estado (clone limpo): é o que o fundo autoral resolve no navegador.
  store.readBaseComputed = (_el, prop) => (prop in base ? base[prop] : '');
}

const TABS = ['default', 'hover', 'focus', 'active', 'open', 'disabled'];

// --------------------------------------------------------------------------------------------
describe('preload das classes do botão Cancelar (demo.html) — B1', () => {
  beforeEach(() => setup());

  it('default.backgroundColor = rgba(51, 65, 85, 0.5); hover = #334155 / #ffffff; nada em focus/disabled', () => {
    const el = new FakeEl({ className: DEMO_CLASSES });
    const rec = store.ensureRecord(el);
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, 'rgba(51, 65, 85, 0.5)');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.tailwindIntent, 'bg-slate-700/50', 'intent mantém o token original');
    assert.equal(rec.cascadeDiffs.default.color.after, '#e2e8f0');
    assert.equal(rec.cascadeDiffs.hover.backgroundColor.after, '#334155');
    assert.equal(rec.cascadeDiffs.hover.color.after, '#ffffff');
    for (const st of ['focus', 'disabled', 'active', 'open']) {
      assert.deepEqual(Object.keys(rec.cascadeDiffs[st]), [], `${st} deve ficar vazio`);
    }
  });
});

// --------------------------------------------------------------------------------------------
describe('getEffectiveStyle não vaza o computed real do estado (B2)', () => {
  beforeEach(() => setup({ backgroundColor: 'rgb(2, 6, 23)', color: 'rgb(0, 0, 0)' }));

  it('classes do demo: Fundo por aba = autoral, e o :hover real (computed) nunca aparece', () => {
    const el = new FakeEl({ className: DEMO_CLASSES });
    store.ensureRecord(el);
    const expected = {
      default: ['rgba(51, 65, 85, 0.5)', false],
      hover: ['#334155', false],
      focus: ['rgba(51, 65, 85, 0.5)', true],
      active: ['rgba(51, 65, 85, 0.5)', true],
      open: ['rgba(51, 65, 85, 0.5)', true],
      disabled: ['rgba(51, 65, 85, 0.5)', true],
    };
    for (const tab of TABS) {
      const got = store.getEffectiveStyle(el, 'backgroundColor', tab);
      assert.equal(got.value, expected[tab][0], `Fundo da aba ${tab}`);
      assert.equal(got.isInherited, expected[tab][1], `herança da aba ${tab}`);
      assert.notEqual(got.value, HOVER_LEAK.backgroundColor, `aba ${tab} vazou o computed de :hover`);
    }
  });

  it('classes do demo: Texto por aba (hover branco; demais slate-200 herdado)', () => {
    const el = new FakeEl({ className: DEMO_CLASSES });
    store.ensureRecord(el);
    assert.equal(store.getEffectiveStyle(el, 'color', 'default').value, '#e2e8f0');
    assert.equal(store.getEffectiveStyle(el, 'color', 'hover').value, '#ffffff');
    for (const tab of ['focus', 'disabled']) {
      const got = store.getEffectiveStyle(el, 'color', tab);
      assert.equal(got.value, '#e2e8f0');
      assert.equal(got.isInherited, true);
    }
  });

  it('sem diff em nenhuma aba: todas mostram o base sem estado (readBaseComputed), nunca getComputedStyle(el)', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    computedCalls.length = 0;
    for (const tab of TABS) {
      const got = store.getEffectiveStyle(el, 'backgroundColor', tab);
      assert.equal(got.value, 'rgb(2, 6, 23)', `aba ${tab}`);
      assert.equal(got.isInherited, tab !== 'default', `herança da aba ${tab}`);
    }
    assert.equal(computedCalls.length, 0, 'getEffectiveStyle não pode ler getComputedStyle(el) real');
  });

  it('override de hover aparece só no hover; focus herda o base autoral', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#ff0000', { stateTarget: 'default' });
    store.recordStyleChange(el, 'backgroundColor', '#00ff00', { stateTarget: 'hover' });
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#ff0000');
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'hover').value, '#00ff00');
    const focus = store.getEffectiveStyle(el, 'backgroundColor', 'focus');
    assert.equal(focus.value, '#ff0000');
    assert.equal(focus.isInherited, true);
  });
});

// --------------------------------------------------------------------------------------------
describe('readBaseComputed lê um clone sem estado (B2)', () => {
  function makeEl({ className = 'btn', style = 'color: red' } = {}) {
    const parent = {
      children: [],
      insertBefore(node) {
        this.children.push(node);
        node.parentNode = this;
      },
      removeChild(node) {
        this.children = this.children.filter((n) => n !== node);
        node.parentNode = null;
      },
    };
    const el = new FakeEl({ className, style });
    el.parentNode = parent;
    el.clones = [];
    el.cloneNode = (deep) => {
      assert.equal(deep, false, 'clone raso: sem filhos');
      const c = new FakeEl({ className: el.className });
      c.attrs = { ...el.attrs };
      c.setAttribute('style', el.getAttribute('style') || '');
      c.isClone = true;
      c.remove = () => c.parentNode && c.parentNode.removeChild(c);
      el.clones.push(c);
      return c;
    };
    return { el, parent };
  }

  let seenClassStyles;
  beforeEach(() => {
    seenClassStyles = [];
  });

  // getComputedStyle devolve valores diferentes para o clone e para o elemento real.
  function build(el, parent) {
    const window = {
      innerWidth: 1280,
      getComputedStyle: (e) => {
        if (e.isClone) {
          seenClassStyles.push({ attrs: { ...e.attrs }, style: e.getAttribute('style'), inDom: parent.children.includes(e) });
          return { backgroundColor: 'rgb(1, 2, 3)' };
        }
        return { backgroundColor: 'rgb(51, 65, 85)' };
      },
    };
    const document = { head: { appendChild() {} }, getElementById: () => null, createElement: () => new FakeEl() };
    const Store = loadSessionStoreClass({ window, document });
    Store.computeElementContrast = () => ({});
    const s = new Store();
    s.enableAutoPersistence(false);
    return s;
  }

  it('clone inserido após o elemento, sem data-ajeito-*, hidden/pointer-events:none/transition:none, e removido depois', () => {
    const { el, parent } = makeEl();
    const s = build(el, parent);
    s.ensureRecord(el);
    el.setAttribute('data-ajeito-id', 'ajeito-1');
    el.setAttribute('data-ajeito-state-target', 'hover');
    el.setAttribute('disabled', '');
    el.style.backgroundColor = 'rgb(51, 65, 85)'; // preview do Ajeito (não pode ir para o clone)
    const clonesBefore = el.clones.length;
    const value = s.readBaseComputed(el, 'backgroundColor');
    assert.equal(value, 'rgb(1, 2, 3)', 'lê o computed do clone, não do elemento real');
    assert.equal(el.clones.length - clonesBefore, 1);
    const seen = seenClassStyles[0];
    assert.ok(seen.inDom, 'o clone precisa estar no DOM durante a leitura');
    assert.equal(seen.attrs['data-ajeito-id'], undefined);
    assert.equal(seen.attrs['data-ajeito-state-target'], undefined);
    assert.equal(seen.attrs.disabled, undefined, 'estado disabled real não vaza para o base');
    assert.match(seen.style, /visibility:\s*hidden/);
    assert.match(seen.style, /position:\s*fixed/);
    assert.match(seen.style, /pointer-events:\s*none/);
    assert.match(seen.style, /transition:\s*none/);
    assert.match(seen.style, /color:\s*red/, 'mantém o inline AUTORAL');
    assert.doesNotMatch(seen.style, /background-color:\s*rgb\(51, 65, 85\)/, 'preview do Ajeito não vai para o clone');
    assert.equal(parent.children.length, 0, 'clone removido após a leitura');
  });

  it('cache por elemento/propriedade: segunda leitura não cria outro clone; mudar a classe invalida', () => {
    const { el, parent } = makeEl();
    const s = build(el, parent);
    s.ensureRecord(el);
    assert.equal(s.readBaseComputed(el, 'backgroundColor'), 'rgb(1, 2, 3)');
    assert.equal(s.readBaseComputed(el, 'backgroundColor'), 'rgb(1, 2, 3)');
    assert.equal(el.clones.length, 1);
    el.className = 'btn outro';
    s.readBaseComputed(el, 'backgroundColor');
    assert.equal(el.clones.length, 2);
  });

  it('elemento customizado (tag com hífen) não é clonado: cai no getComputedStyle', () => {
    const { el, parent } = makeEl();
    el.tagName = 'MY-WIDGET';
    const s = build(el, parent);
    s.ensureRecord(el);
    assert.equal(s.readBaseComputed(el, 'backgroundColor'), 'rgb(51, 65, 85)');
    assert.equal(el.clones.length, 0);
  });
});

// --------------------------------------------------------------------------------------------
describe('applyStatePreview não destrói style autoral nem deixa background-image preso (B5/B6)', () => {
  beforeEach(() => setup());

  it('hover -> default: color:red autoral volta, backgroundImage fica vazio (sem autoral)', () => {
    const el = new FakeEl({ className: 'bg-slate-700/50 hover:bg-slate-700 hover:text-white', style: 'color: red' });
    store.ensureRecord(el);

    store.applyStatePreview(el, 'hover');
    assert.equal(el.style.backgroundColor, '#334155');
    assert.equal(el.style.color, '#ffffff');
    assert.equal(el.style.backgroundImage, 'none');
    assert.equal(el.getAttribute('data-ajeito-state-target'), 'hover');

    store.applyStatePreview(el, 'default');
    assert.equal(el.style.backgroundColor, 'rgba(51, 65, 85, 0.5)');
    assert.equal(el.style.color, 'red', 'style autoral color:red preservado (antes era apagado)');
    assert.equal(el.style.backgroundImage, '', 'background-image:none do preview não pode vazar');
    assert.equal(el.getAttribute('data-ajeito-state-target'), null);
    assert.equal(el.getAttribute('data-ajeito-editing-base'), 'true');
  });

  it('gradiente autoral (inline) volta ao sair do hover', () => {
    const el = new FakeEl({
      className: 'bg-slate-700 hover:bg-slate-600',
      style: 'background-image: linear-gradient(red, blue)',
    });
    store.ensureRecord(el);
    store.applyStatePreview(el, 'hover');
    assert.equal(el.style.backgroundImage, 'none');
    store.applyStatePreview(el, 'default');
    assert.equal(el.style.backgroundImage, 'linear-gradient(red, blue)');
  });

  it('ida e volta repetida é idempotente (nada acumula)', () => {
    const el = new FakeEl({ className: 'hover:text-white', style: 'color: red; letter-spacing: 2px' });
    store.ensureRecord(el);
    for (let i = 0; i < 3; i++) {
      store.applyStatePreview(el, 'hover');
      assert.equal(el.style.color, '#ffffff');
      store.applyStatePreview(el, 'default');
      assert.equal(el.style.color, 'red');
      assert.equal(el.style.letterSpacing, '2px');
    }
  });

  it('diff de hover com backgroundImage próprio não é sobrescrito por "none"', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#ff0000', { stateTarget: 'hover' });
    store.recordStyleChange(el, 'backgroundImage', 'linear-gradient(red, blue)', { stateTarget: 'hover' });
    store.applyStatePreview(el, 'hover');
    assert.equal(el.style.backgroundImage, 'linear-gradient(red, blue)');
  });
});

// --------------------------------------------------------------------------------------------
describe('folha de preview dinâmica por aba (B7)', () => {
  beforeEach(() => setup());

  function elWithAllStates() {
    const el = new FakeEl({
      className: 'hover:bg-slate-700 focus:bg-slate-600 active:bg-slate-500 disabled:opacity-50',
    });
    store.ensureRecord(el);
    return el;
  }

  it('editando a aba Padrão: a folha não tem :hover/:focus/:active/:disabled', () => {
    const el = elWithAllStates();
    store.applyStatePreview(el, 'default');
    assert.doesNotMatch(sheet.textContent, /:hover|:focus|:active|:disabled/);
  });

  it('editando a aba Hover: só :hover', () => {
    const el = elWithAllStates();
    store.applyStatePreview(el, 'hover');
    assert.match(sheet.textContent, /:hover/);
    assert.doesNotMatch(sheet.textContent, /:focus|:active|:disabled/);
  });

  it('editando a aba Foco: só :focus (o :hover não gruda por !important sobre o inline)', () => {
    const el = elWithAllStates();
    store.applyStatePreview(el, 'focus');
    assert.match(sheet.textContent, /:focus/);
    assert.doesNotMatch(sheet.textContent, /:hover|:active|:disabled/);
  });

  it('editando a aba Desativado: só as regras de desativado', () => {
    const el = elWithAllStates();
    store.applyStatePreview(el, 'disabled');
    assert.match(sheet.textContent, /:disabled/);
    assert.doesNotMatch(sheet.textContent, /:hover|:focus|:active/);
  });

  it('data-ajeito-id malicioso é substituído por record.id e não injeta regras CSS na folha', () => {
    const el = new FakeEl({ tag: 'BUTTON', className: 'hover:text-white' });
    const payload = 'x"] {} .ajeito-css-marker { color: red; } [x="';
    el.setAttribute('data-ajeito-id', payload);

    store.recordStyleChange(el, 'color', '#ffffff', { stateTarget: 'hover' });
    store.setElementStateTarget(el, 'hover');

    const rec = store.getRecord(el);
    assert.equal(el.getAttribute('data-ajeito-id'), rec.id);
    assert.match(rec.id, /^[A-Za-z0-9_-]+$/);
    assert.ok(!sheet.textContent.includes('"] {} .ajeito-css-marker { color: red; }'));
    assert.ok(!sheet.textContent.includes('.ajeito-css-marker'));
    assert.ok(sheet.textContent.includes(`[data-ajeito-id="${rec.id}"]`));
  });

  it('fallback para record.id na folha e na limpeza quando data-ajeito-id é inseguro', () => {
    const el = new FakeEl({ tag: 'BUTTON', className: '' });
    store.recordStyleChange(el, 'color', '#ffffff', { stateTarget: 'hover' });
    store.setElementStateTarget(el, 'hover');
    const rec = store.getRecord(el);
    assert.ok(sheet.textContent.includes(`[data-ajeito-id="${rec.id}"]`));

    // Simula mutação externa para um valor inseguro antes da sincronização e da limpeza (undo total)
    el.setAttribute('data-ajeito-id', 'bad"] {} body { color: red; } [x="');
    store.releaseStatePreview(el);
    assert.ok(!sheet.textContent.includes('body { color: red; }'));
    assert.ok(sheet.textContent.includes(`[data-ajeito-id="${rec.id}"]`));

    el.setAttribute('data-ajeito-id', 'bad"] {} body { color: red; } [x="');
    store.undoLastAction();
    assert.equal(sheet.textContent.trim(), '', 'limpeza removeu a regra do mapa usando o fallback record.id');
  });

  it('data-ajeito-id pré-existente seguro (ex.: aj-1) é preservado', () => {
    const el = new FakeEl({ tag: 'BUTTON', className: 'hover:text-white' });
    el.setAttribute('data-ajeito-id', 'aj-1');
    store.ensureRecord(el);
    store.applyStatePreview(el, 'hover');
    assert.equal(el.getAttribute('data-ajeito-id'), 'aj-1');
    assert.ok(sheet.textContent.includes('[data-ajeito-id="aj-1"]'));
  });
});

// --------------------------------------------------------------------------------------------
describe('releaseStatePreview (B8)', () => {
  beforeEach(() => setup());

  it('devolve o elemento ao nível default, remove atributos de edição e zera o estado ativo', () => {
    const el = new FakeEl({ className: DEMO_CLASSES, style: 'color: red' });
    const rec = store.ensureRecord(el);
    store.setElementStateTarget(el, 'hover');
    assert.equal(rec.behaviorContext.activeStateTarget, 'hover');
    assert.equal(el.style.backgroundColor, '#334155');

    store.releaseStatePreview(el);

    assert.equal(rec.behaviorContext.activeStateTarget, 'default');
    assert.equal(el.getAttribute('data-ajeito-state-target'), null);
    assert.equal(el.getAttribute('data-ajeito-editing-base'), null);
    assert.equal(el.style.backgroundColor, 'rgba(51, 65, 85, 0.5)', 'o inline de hover não fica preso no elemento');
    assert.equal(el.style.color, '#e2e8f0');
    assert.equal(el.style.backgroundImage, '');
  });

  it('fora da edição a folha volta a ter todas as regras (hover real continua funcionando)', () => {
    const el = new FakeEl({ className: 'hover:bg-slate-700 focus:bg-slate-600' });
    store.ensureRecord(el);
    store.setElementStateTarget(el, 'hover');
    assert.doesNotMatch(sheet.textContent, /:focus/);
    store.releaseStatePreview(el);
    assert.match(sheet.textContent, /:hover/);
    assert.match(sheet.textContent, /:focus/);
  });

  it('elemento sem registro: só remove atributos e não lança', () => {
    const el = new FakeEl();
    el.setAttribute('data-ajeito-state-target', 'hover');
    el.setAttribute('data-ajeito-editing-base', 'true');
    assert.doesNotThrow(() => store.releaseStatePreview(el));
    assert.equal(el.getAttribute('data-ajeito-state-target'), null);
    assert.equal(el.getAttribute('data-ajeito-editing-base'), null);
  });

  it('HUD chama releaseStatePreview para o elemento anterior em showForElement e na desseleção (fonte e bundle)', () => {
    const hudTs = readFloatingHudSource();
    const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
    for (const text of [hudTs, bundle]) {
      // Definição do método (a fonte do HUD agora concatena módulos que também CHAMAM showForElement).
      const start = text.search(/showForElement\(\s*el(?::[^,]+)?,\s*listContext/);
      assert.ok(start >= 0);
      const body = text.slice(start, start + 2600);
      assert.match(body, /this\.store\.releaseStatePreview\(/);
    }
  });
});

// --------------------------------------------------------------------------------------------
describe('recordStyleChange usa o base sem estado e o diff default pré-carregado (B9)', () => {
  beforeEach(() => setup({ letterSpacing: '0px', backgroundColor: 'rgb(2, 6, 23)' }));

  it('before = readBaseComputed (não o computed de :hover vazado)', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'letterSpacing', '2px');
    const diff = store.getRecord(el).styleDiff.letterSpacing;
    assert.equal(diff.before, '0px');
    assert.notEqual(diff.before, HOVER_LEAK.letterSpacing);
    assert.equal(diff.after, '2px');
  });

  it('editar o default de uma prop pré-carregada: before = valor da classe e undo guarda o diff pré-carregado', () => {
    const el = new FakeEl({ className: DEMO_CLASSES });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#ff0000', { stateTarget: 'default' });
    const rec = store.getRecord(el);
    assert.equal(rec.styleDiff.backgroundColor.before, 'rgba(51, 65, 85, 0.5)', 'before não vem do computed vazado');
    assert.equal(rec.styleDiff.backgroundColor.after, '#ff0000');
    // Undo restaura o diff pré-carregado da classe em cascadeDiffs.default
    store.undoLastAction();
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, 'rgba(51, 65, 85, 0.5)');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.isPreloaded, true);
    assert.equal(rec.styleDiff.backgroundColor, undefined);
  });

  it('mesmo valor do base pré-carregado não vira mudança nem entrada de Undo', () => {
    const el = new FakeEl({ className: 'font-medium' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'fontWeight', '500', { stateTarget: 'default' });
    assert.equal(store.getUndoCount(), 0);
    assert.equal(store.getRecord(el).styleDiff.fontWeight, undefined);
  });

  it('valor igual ao base sem estado (sem diff) continua sendo no-op', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', 'rgb(2, 6, 23)', { stateTarget: 'default' });
    assert.equal(store.getUndoCount(), 0);
  });

  it('valor igual ao computed de :hover vazado NÃO é mais descartado como no-op', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', HOVER_LEAK.backgroundColor, { stateTarget: 'default' });
    assert.equal(store.getUndoCount(), 1);
  });
});

// --------------------------------------------------------------------------------------------
describe('tailwindIntent por estado não duplica a variante (open:data-[state=open]:...)', () => {
  beforeEach(() => setup({ backgroundColor: 'rgb(2, 6, 23)', color: 'rgb(0, 0, 0)' }));

  const intentFor = (stateTarget, prop, value, extra = {}) => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, prop, value, { stateTarget, ...extra });
    return store.getRecord(el).cascadeDiffs[stateTarget][prop].tailwindIntent;
  };

  it('open: sai data-[state=open]:..., sem o prefixo open: duplicado', () => {
    const intent = intentFor('open', 'backgroundColor', '#123457');
    assert.equal(intent, 'data-[state=open]:bg-[#123457]');
    assert.ok(!intent.startsWith('open:'), intent);
    assert.equal(intent.split('data-[state=open]').length - 1, 1, 'a variante aparece uma única vez');
  });

  it('o intent do payload e do styleDiff de open também ficam sem duplicação', () => {
    const el = new FakeEl({ className: '' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'color', '#ff0000', { stateTarget: 'open' });
    assert.equal(store.getRecord(el).styleDiff['open:color'].tailwindIntent, 'data-[state=open]:text-[#ff0000]');
  });

  it('intenção explícita do chamador em open com variante já presente não é re-prefixada', () => {
    assert.equal(
      intentFor('open', 'backgroundColor', '#123457', { tailwindIntent: 'data-[state=open]:bg-slate-100' }),
      'data-[state=open]:bg-slate-100'
    );
    assert.equal(
      intentFor('open', 'color', '#ff0000', { tailwindIntent: 'open:text-red-500' }),
      'open:text-red-500'
    );
  });

  it('intenção explícita sem variante continua recebendo o prefixo do estado', () => {
    assert.equal(intentFor('open', 'color', '#ff0000', { tailwindIntent: 'text-red-500' }), 'open:text-red-500');
  });

  it('demais estados seguem inalterados (um único prefixo)', () => {
    for (const st of ['hover', 'focus', 'active', 'disabled']) {
      const intent = intentFor(st, 'backgroundColor', '#123457');
      assert.equal(intent, `${st}:bg-[#123457]`, `estado ${st}`);
    }
    assert.equal(intentFor('hover', 'color', '#ff0000', { tailwindIntent: 'text-red-500' }), 'hover:text-red-500');
    assert.equal(intentFor('hover', 'color', '#00ff00', { tailwindIntent: 'hover:text-green-500' }), 'hover:text-green-500');
  });
});
