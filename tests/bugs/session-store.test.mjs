/**
 * Caça a bugs em src-canvas/core/session-store.ts (SessionStore). Cada teste afirma o
 * comportamento CORRETO; testes que falham expõem bugs reais (ver relatório do worker).
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadSessionStoreClass } from '../helpers/ts-modules.mjs';

const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (p) => p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

class HTMLElementBase {}

class FakeEl extends HTMLElementBase {
  constructor({ id = '', className = '', style, tag = 'DIV' } = {}) {
    super();
    this.id = id;
    this.tagName = tag;
    this.className = className;
    this.attrs = {};
    this.hasStyleAttr = false;
    this.styleData = {};
    this.parentElement = null;
    this.parentNode = null;
    this.nextSibling = null;
    this.isConnected = true;
    this.children = [];
    this.childNodes = this.children;
    this.textContent = '';
    this.innerHTML = '';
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
  getBoundingClientRect() {
    return { width: 100, height: 20, left: 0, top: 0, right: 100, bottom: 20 };
  }
  appendChild(c) {
    c.parentElement = this;
    c.parentNode = this;
    this.children.push(c);
    this._relink();
    return c;
  }
  insertBefore(c, ref) {
    const old = this.children.indexOf(c);
    if (old >= 0) this.children.splice(old, 1);
    const idx = ref ? this.children.indexOf(ref) : this.children.length;
    this.children.splice(idx < 0 ? this.children.length : idx, 0, c);
    c.parentElement = this;
    c.parentNode = this;
    this._relink();
    return c;
  }
  _relink() {
    this.children.forEach((c, i) => {
      c.nextSibling = this.children[i + 1] || null;
    });
  }
}

class FakeStorage {
  constructor() {
    this.map = new Map();
    this.failSetItem = null; // (key, value) => boolean (true = lançar QuotaExceeded)
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    if (this.failSetItem && this.failSetItem(k, v)) {
      const e = new Error('QuotaExceededError');
      e.name = 'QuotaExceededError';
      throw e;
    }
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

let SessionStore;
let store;
let storage;
let registry; // id -> FakeEl (para document.querySelector)
let env;

function setup({ base = {}, computed = {}, persist = false } = {}) {
  registry = new Map();
  env = { viewportWidth: 1280, computed: { display: 'block', overflow: 'visible', ...computed } };
  const sheet = { textContent: '' };
  const document = {
    head: { appendChild() {} },
    getElementById: (id) => (id === 'ajeito-preview-sheet' ? sheet : null),
    createElement: (tag) => (tag === 'style' ? sheet : new FakeEl({ tag: String(tag).toUpperCase() })),
    querySelector: (sel) => {
      if (!sel.startsWith('#')) throw new Error(`seletor inválido: ${sel}`);
      return registry.get(sel.slice(1)) || null;
    },
  };
  const window = {
    get innerWidth() { return env.viewportWidth; },
    innerHeight: 800,
    location: { href: 'http://localhost/page', pathname: '/page' },
    getComputedStyle: () => ({ ...env.computed }),
  };
  SessionStore = loadSessionStoreClass({
    window,
    document,
    extra: {
      HTMLElement: HTMLElementBase,
      buildDeterministicSelector: (el) => (el.id ? `#${el.id}` : '#fake'),
      SelectionEngine: {
        detectListContext: () => ({ isLikelyListItem: false, listScope: 'single-item' }),
      },
    },
  });
  SessionStore.computeElementContrast = () => ({ contrastRatio: 21, wcagLevel: 'AAA' });
  storage = new FakeStorage();
  store = new SessionStore();
  store.enableAutoPersistence(persist);
  store.setStorageProvider(storage);
  store.readBaseComputed = (_el, prop) => (prop in base ? base[prop] : '');
}

function mk(id, opts = {}) {
  const el = new FakeEl({ id, ...opts });
  registry.set(id, el);
  return el;
}

const payloadMods = () => store.buildPayload().modifications;

// ------------------------------------------------------------------------------------------
describe('Undo/Redo: sequências mistas', () => {
  beforeEach(() => setup({ base: { color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(255, 255, 255)' } }));

  it('várias props + elementos: undo x3 e redo x3 restauram exatamente o estado final', () => {
    const a = mk('a');
    const b = mk('b');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'backgroundColor', '#00ff00');
    store.recordStyleChange(b, 'color', '#0000ff');
    assert.equal(store.getUndoCount(), 3);

    assert.equal(store.undoLastAction(), b);
    assert.equal(store.undoLastAction(), a);
    assert.equal(store.undoLastAction(), a);
    assert.equal(store.canUndo(), false);
    assert.equal(store.getRedoCount(), 3);
    assert.equal(a.style.color, '');
    assert.equal(a.style.backgroundColor, '');
    assert.equal(b.style.color, '');
    assert.equal(payloadMods().length, 0);

    store.redoLastAction();
    store.redoLastAction();
    store.redoLastAction();
    assert.equal(store.canRedo(), false);
    assert.equal(store.getUndoCount(), 3);
    assert.equal(a.style.color, '#ff0000');
    assert.equal(a.style.backgroundColor, '#00ff00');
    assert.equal(b.style.color, '#0000ff');
    assert.equal(payloadMods().length, 2);
  });

  it('mutação depois de undo limpa o redo (canRedo=false) e mantém contagens coerentes', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#00ff00');
    store.undoLastAction();
    assert.equal(store.canRedo(), true);
    store.recordStyleChange(a, 'color', '#0000ff');
    assert.equal(store.canRedo(), false);
    assert.equal(store.getUndoCount(), 2);
    store.undoLastAction();
    assert.equal(a.style.color, '#ff0000');
  });

  it('undo/redo sem pilhas devolvem null e não lançam', () => {
    assert.equal(store.undoLastAction(), null);
    assert.equal(store.redoLastAction(), null);
  });

  it('clearSession zera redo: não dá para refazer após limpar', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction();
    store.clearSession(true);
    assert.equal(store.canRedo(), false);
    assert.equal(store.redoLastAction(), null);
    assert.equal(a.style.color, '');
  });

  it('valor igual ao já registrado é no-op (não empilha undo)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#ff0000');
    assert.equal(store.getUndoCount(), 1);
  });

  it('undo devolve o style autoral e remove o registro quando nada sobra', () => {
    const a = mk('a', { style: 'color: red;' });
    store.recordStyleChange(a, 'color', '#0000ff');
    assert.equal(a.style.color, '#0000ff');
    store.undoLastAction();
    assert.equal(a.style.color, 'red');
    assert.equal(store.getRecord(a), undefined);
    assert.equal(a.getAttribute('style'), 'color: red;');
  });

  it('undo total remove o atributo style se o elemento não tinha nenhum', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction();
    assert.equal(a.getAttribute('style'), null);
  });
});

// ------------------------------------------------------------------------------------------
describe('Undo deve reverter TODOS os efeitos colaterais da mutação', () => {
  it('undo de width remove geometryDiff/flag resized e o registro some do payload', () => {
    setup({ base: { width: '300px' } });
    const a = mk('a');
    store.recordStyleChange(a, 'width', '200px');
    store.undoLastAction();
    assert.equal(a.style.width, '');
    assert.equal(payloadMods().length, 0, 'payload ainda contém a modificação de largura desfeita');
    assert.equal(store.getRecord(a), undefined);
  });

  it('undo de width num elemento inline remove também o display:inline-block auto-aplicado', () => {
    setup({ base: { width: '300px' }, computed: { display: 'inline' } });
    const a = mk('a');
    store.recordStyleChange(a, 'width', '200px');
    assert.equal(a.style.display, 'inline-block');
    store.undoLastAction();
    assert.equal(a.style.display, '', 'display:inline-block ficou residual no elemento após o undo');
  });

  it('undo de borderWidth remove o borderStyle:solid auto-aplicado', () => {
    setup({ base: { borderWidth: '0px' } });
    const a = mk('a');
    store.recordStyleChange(a, 'borderWidth', '2px');
    assert.equal(a.style.borderStyle, 'solid');
    store.undoLastAction();
    assert.equal(a.style.borderStyle, '', 'borderStyle:solid ficou residual após o undo');
  });

  it('undo de borderRadius em container remove o overflow:hidden auto-aplicado e o diff de overflow', () => {
    setup({ base: { borderRadius: '0px' } });
    const a = mk('a');
    a.appendChild(mk('child'));
    store.recordStyleChange(a, 'borderRadius', '12px');
    assert.equal(a.style.overflow, 'hidden');
    store.undoLastAction();
    assert.equal(a.style.overflow, '', 'overflow:hidden ficou residual após o undo');
    assert.equal(payloadMods().length, 0, 'diff de overflow fantasma permanece no payload após undo total');
    assert.equal(store.getModificationCount(), 0);
  });

  it('undo de estilo não deixa a flag style-changed quando só o texto sobrou', () => {
    setup({ base: { color: 'rgb(0, 0, 0)' } });
    const a = mk('a');
    store.recordTextChange(a, 'x', 'y');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction(); // desfaz o estilo
    const rec = store.getRecord(a);
    assert.ok(rec, 'registro de texto deve permanecer');
    assert.ok(!rec.canvasActions.includes('style-changed'), `flags obsoletas: ${rec.canvasActions}`);
  });

  it('undo de texto remove a flag text-edited quando só o estilo sobrou', () => {
    setup({ base: { color: 'rgb(0, 0, 0)' } });
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordTextChange(a, 'x', 'y');
    store.undoLastAction(); // desfaz o texto
    const rec = store.getRecord(a);
    assert.ok(rec);
    assert.ok(!rec.canvasActions.includes('text-edited'), `flags obsoletas: ${rec.canvasActions}`);
  });
});

// ------------------------------------------------------------------------------------------
describe('Edição de texto: encadeamento e undo', () => {
  beforeEach(() => setup());

  it('duas edições de texto: undo da segunda mantém a primeira no payload', () => {
    const a = mk('a');
    a.textContent = 'a';
    a.textContent = 'b';
    store.recordTextChange(a, 'a', 'b');
    a.textContent = 'c';
    store.recordTextChange(a, 'b', 'c');
    assert.equal(store.getRecord(a).textDiff.original, 'a');

    store.undoLastAction();
    assert.equal(a.textContent, 'b');
    const mods = payloadMods();
    assert.equal(mods.length, 1, 'DOM mostra "b" mas a edição a→b sumiu do payload');
    assert.equal(mods[0].textDiff.original, 'a');
    assert.equal(mods[0].textDiff.current, 'b');
  });

  it('redo após undo de texto reaplica o texto e o textDiff', () => {
    const a = mk('a');
    a.textContent = 'novo';
    store.recordTextChange(a, 'velho', 'novo');
    store.undoLastAction();
    assert.equal(a.textContent, 'velho');
    store.redoLastAction();
    assert.equal(a.textContent, 'novo');
    assert.equal(store.getRecord(a).textDiff.current, 'novo');
  });

  it('editar o texto de volta ao original remove a modificação', () => {
    const a = mk('a');
    store.recordTextChange(a, 'a', 'b');
    store.recordTextChange(a, 'b', 'a');
    assert.equal(payloadMods().length, 0, 'texto igual ao original não deveria gerar modificação');
  });
});

// ------------------------------------------------------------------------------------------
describe('Valores originais/no-op e contagem de modificações', () => {
  it('reverter manualmente ao valor original remove a modificação do payload', () => {
    setup({ base: { fontSize: '16px' } });
    const a = mk('a');
    store.recordStyleChange(a, 'fontSize', '20px');
    store.recordStyleChange(a, 'fontSize', '16px');
    const mods = payloadMods();
    const diff = mods[0]?.styleDiff?.fontSize;
    assert.ok(!diff || diff.before !== diff.after, 'payload contém fontSize 16px → 16px (sem mudança real)');
  });

  it('registrar valor igual ao computado (no-op) não conta como modificação', () => {
    setup({ base: { fontSize: '16px' } });
    const a = mk('a');
    store.recordStyleChange(a, 'fontSize', '16px');
    assert.equal(payloadMods().length, 0);
    assert.equal(store.getModificationCount(), 0, 'registro vazio inflou o contador (botão Ajeitar fica habilitado)');
  });

  it('apenas selecionar/trocar aba de estado não conta como modificação', () => {
    setup();
    const a = mk('a');
    store.setElementStateTarget(a, 'hover');
    assert.equal(payloadMods().length, 0);
    assert.equal(store.getModificationCount(), 0, 'registro vazio inflou o contador');
  });

  it('getModificationCount == tamanho do payload após mutações e undos', () => {
    setup({ base: { color: 'rgb(0, 0, 0)' } });
    const a = mk('a');
    const b = mk('b');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(b, 'color', '#00ff00');
    store.undoLastAction();
    assert.equal(store.getModificationCount(), payloadMods().length);
  });

  it('payload mantém a ordem de inserção e não duplica entradas do mesmo elemento', () => {
    setup({ base: { color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(255, 255, 255)' } });
    const a = mk('a');
    const b = mk('b');
    store.recordStyleChange(b, 'color', '#111111');
    store.recordStyleChange(a, 'color', '#222222');
    store.recordStyleChange(b, 'backgroundColor', '#333333');
    const mods = payloadMods();
    assert.equal(mods.length, 2);
    assert.equal(mods[0].selectorPath, '#b');
    assert.equal(mods[1].selectorPath, '#a');
    assert.deepEqual(Object.keys(mods[0].styleDiff).sort(), ['backgroundColor', 'color']);
  });

  it('buildPayload não muta o registro (componentStack mantém memoizedProps)', () => {
    setup({ base: { color: 'rgb(0, 0, 0)' } });
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.getRecord(a).componentStack = [{ name: 'X', memoizedProps: { a: 1 }, props: { a: 1 } }];
    const mods = payloadMods();
    assert.equal('memoizedProps' in mods[0].componentStack[0], false);
    assert.equal('memoizedProps' in store.getRecord(a).componentStack[0], true);
  });

  it('userNotes só com espaços não vai no payload', () => {
    setup();
    store.enableAutoPersistence(false);
    store.setUserNotes('   ');
    assert.equal(store.buildPayload().userNotes, undefined);
  });

});

// ------------------------------------------------------------------------------------------
describe('Estados (hover/focus) não vazam entre elementos nem para o base', () => {
  beforeEach(() => setup({ base: { color: 'rgb(0, 0, 0)' } }));

  it('override de hover de A não aparece no style de B nem no payload de B', () => {
    const a = mk('a');
    const b = mk('b');
    store.setElementStateTarget(a, 'hover');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(b, 'color', '#00ff00');
    assert.equal(b.style.color, '#00ff00');
    const mods = payloadMods();
    const modB = mods.find((m) => m.selectorPath === '#b');
    assert.deepEqual(Object.keys(modB.cascadeDiffs.hover), []);
    assert.equal(store.getEffectiveStyle(b, 'color', 'hover').isInherited, true);
  });

  it('undo de mudança em hover remove só o hover e mantém o base', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#111111');
    store.setElementStateTarget(a, 'hover');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction();
    const rec = store.getRecord(a);
    assert.ok(rec);
    assert.equal(rec.cascadeDiffs.hover.color, undefined);
    assert.equal(rec.styleDiff['hover:color'], undefined);
    assert.equal(rec.styleDiff.color.after, '#111111');
    // aba ativa continua hover: preview mostra o base herdado (nada vazando do hover desfeito)
    assert.equal(a.style.color, '#111111');
  });

  it('releaseStatePreview devolve o inline ao base e zera aba ativa', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#111111');
    store.setElementStateTarget(a, 'hover');
    store.recordStyleChange(a, 'color', '#ff0000');
    assert.equal(a.style.color, '#ff0000');
    store.releaseStatePreview(a);
    assert.equal(a.style.color, '#111111');
    assert.equal(store.getRecord(a).behaviorContext.activeStateTarget, 'default');
    assert.equal(a.getAttribute('data-ajeito-state-target'), null);
  });

  it('removeStateStyleOverride restaura o valor do base no inline quando a aba é hover', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#111111');
    store.setElementStateTarget(a, 'hover');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.removeStateStyleOverride(a, 'color', 'hover');
    assert.equal(a.style.color, '#111111');
  });

  it('remover o último override de hover (sem base) devolve o registro vazio a "não modificado"', () => {
    const a = mk('a');
    store.setElementStateTarget(a, 'hover');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.removeStateStyleOverride(a, 'color', 'hover');
    assert.equal(payloadMods().length, 0);
    assert.equal(a.style.color, '', 'inline do hover removido ficou residual');
  });
});

// ------------------------------------------------------------------------------------------
describe('Persistência (localStorage)', () => {
  beforeEach(() => setup({ base: { color: 'rgb(0, 0, 0)' }, persist: true }));

  const freshStore = () => {
    const s = new SessionStore();
    s.setStorageProvider(storage);
    s.readBaseComputed = (_el, prop) => (prop === 'color' ? 'rgb(0, 0, 0)' : '');
    return s;
  };

  it('o breakpoint da última edição acompanha o rascunho, desfazer e refazer', () => {
    const element = mk('responsive');
    env.viewportWidth = 390;
    store.recordStyleChange(element, 'opacity', '0.75');
    env.viewportWidth = 768;
    store.recordStyleChange(element, 'padding', '12px');
    env.viewportWidth = 1440;

    mk('responsive');
    const restored = freshStore();
    assert.equal(restored.restoreFromLocalStorage(), true);
    const editedWidth = () => restored.buildPayload().modifications[0].computedContext.activeBreakpointWidth;
    assert.equal(editedWidth(), 768);
    restored.undoLastAction();
    assert.equal(editedWidth(), 390);
    restored.redoLastAction();
    assert.equal(editedWidth(), 768);
  });

  it('roundtrip: persiste e restaura estilo + undo, e o undo restaurado funciona', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#00ff00');
    // simula reload: novo elemento no DOM com o mesmo seletor
    const a2 = mk('a');
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), true);
    assert.equal(a2.style.color, '#00ff00');
    assert.equal(s2.getUndoCount(), 2);
    s2.undoLastAction();
    assert.equal(a2.style.color, '#ff0000');
    s2.undoLastAction();
    assert.equal(a2.style.color, '');
    assert.equal(s2.buildPayload().modifications.length, 0);
  });

  it('JSON corrompido: retorna false sem lançar e sem alterar o store', () => {
    storage.setItem(store.getStorageKey(), '{not json');
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), false);
    assert.equal(s2.getUndoCount(), 0);
  });

  it('versão desconhecida é ignorada', () => {
    storage.setItem(store.getStorageKey(), JSON.stringify({ version: 0, records: [], undoStack: [] }));
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), false);
  });

  it('elemento sumiu do DOM: pula o registro e as entradas de undo órfãs', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    registry.delete('a');
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), false);
    assert.equal(s2.canUndo(), false);
    assert.equal(s2.buildPayload().modifications.length, 0);
  });

  it('seletor inválido (querySelector lança) não derruba a restauração dos demais', () => {
    const a = mk('a');
    const b = mk('b');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(b, 'color', '#00ff00');
    const key = store.getStorageKey();
    const st = JSON.parse(storage.getItem(key));
    st.records[0].selectorPath = 'div[[[';
    st.undoStack[0].selectorPath = 'div[[[';
    storage.setItem(key, JSON.stringify(st));
    const b2 = mk('b');
    mk('a');
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), true);
    assert.equal(b2.style.color, '#00ff00');
    assert.equal(s2.buildPayload().modifications.length, 1);
  });

  it('item nulo/malformado em records não aborta a restauração dos itens válidos seguintes', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    const key = store.getStorageKey();
    const st = JSON.parse(storage.getItem(key));
    st.records.unshift(null);
    st.undoStack.unshift(null);
    storage.setItem(key, JSON.stringify(st));
    const a2 = mk('a');
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), true);
    assert.equal(a2.style.color, '#ff0000');
  });

  it('restaurar duas vezes não duplica as entradas de undo nem os registros', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    const a2 = mk('a');
    const s2 = freshStore();
    s2.restoreFromLocalStorage();
    s2.restoreFromLocalStorage();
    assert.equal(s2.getUndoCount(), 1);
    assert.equal(s2.getModificationCount(), 1);
    assert.ok(a2);
  });

  it('quota excedida em setItem: não lança e persiste ao menos os registros (sem pilhas)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    // a partir de agora a gravação "completa" estoura a quota
    storage.failSetItem = (_k, v) => v.includes('undoStack":[{');
    let ok;
    assert.doesNotThrow(() => {
      ok = store.recordStyleChange(a, 'backgroundColor', '#00ff00');
    });
    void ok;
    const saved = JSON.parse(storage.getItem(store.getStorageKey()));
    const keys = saved.records[0] ? Object.keys(saved.records[0].styleDiff) : [];
    assert.ok(keys.includes('backgroundColor'), 'após quota excedida o estado salvo ficou desatualizado (perdeu a última edição)');
  });

  it('setDesignFidelity persiste mesmo sem modificações (sobrevive ao reload)', () => {
    store.setDesignFidelity('exact-pixel');
    const s2 = freshStore();
    s2.restoreFromLocalStorage();
    assert.equal(s2.getDesignFidelity(), 'exact-pixel', 'fidelidade não foi gravada (removeItem em estado "vazio")');
  });

  it('setEditMode(false) persiste mesmo sem modificações', () => {
    store.setEditMode(false);
    const s2 = freshStore();
    s2.restoreFromLocalStorage();
    assert.equal(s2.isEditMode(), false, 'modo Interagindo não foi gravado');
  });

  it('desfazer tudo mantém o redo persistido e restoreFromLocalStorage reporta sucesso', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction();
    const a2 = mk('a');
    const s2 = freshStore();
    const res = s2.restoreFromLocalStorage();
    assert.equal(s2.canRedo(), true);
    assert.equal(res, true, 'redo foi restaurado mas a função retornou false');
    s2.redoLastAction();
    assert.equal(a2.style.color, '#ff0000');
  });

  it('clearSession remove a chave persistida', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    assert.ok(storage.getItem(store.getStorageKey()));
    store.clearSession(true);
    assert.equal(storage.getItem(store.getStorageKey()), null);
  });

  it('undo de reorder restaurado do localStorage devolve o elemento à posição original', () => {
    const parent = mk('p');
    const [x] = ['x', 'y', 'z'].map((id) => parent.appendChild(mk(id)));
    store.recordReorderInParent(x, parent, 0, 2);
    assert.deepEqual(parent.children.map((c) => c.id), ['y', 'z', 'x']);

    // reload: DOM volta ao original, store novo restaura do storage
    const parent2 = mk('p');
    for (const id of ['x', 'y', 'z']) parent2.appendChild(mk(id));
    const s2 = freshStore();
    assert.equal(s2.restoreFromLocalStorage(), true);
    assert.deepEqual(parent2.children.map((c) => c.id), ['y', 'z', 'x']);
    assert.equal(s2.restoreFromLocalStorage(), true);
    assert.deepEqual(parent2.children.map((c) => c.id), ['y', 'z', 'x']);
    s2.undoLastAction();
    assert.deepEqual(
      parent2.children.map((c) => c.id),
      ['x', 'y', 'z'],
      'undo restaurado insere o elemento no fim (previousSibling não é reconstruído)'
    );
  });
});

// ------------------------------------------------------------------------------------------
describe('Entradas inválidas', () => {
  beforeEach(() => setup({ base: { opacity: '1' } }));

  it('valor numérico sem unidade (opacity: 0.5) é registrado e desfeito sem erro', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'opacity', '0.5');
    assert.equal(a.style.opacity, '0.5');
    store.undoLastAction();
    assert.equal(a.style.opacity, '');
  });
});

// ------------------------------------------------------------------------------------------
describe('rollbackToUndoDepth: reverte e descarta (sem redo)', () => {
  beforeEach(() => setup({ base: { color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(255, 255, 255)' }, persist: true }));

  it('desfaz as entradas acima da profundidade, restaura o DOM e NÃO as empilha no redo', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    const depth = store.getUndoCount();
    store.recordStyleChange(a, 'color', '#00ff00');
    store.recordStyleChange(a, 'backgroundColor', '#0000ff');
    assert.equal(store.getUndoCount(), 3);

    store.rollbackToUndoDepth(depth);

    assert.equal(store.getUndoCount(), depth);
    assert.equal(store.getRedoCount(), 0, 'o redo não recebe as entradas descartadas');
    assert.equal(store.canRedo(), false);
    assert.equal(a.style.color, '#ff0000');
    assert.equal(a.style.backgroundColor, '');
    assert.equal(store.redoLastAction(), null, 'nada para refazer');
  });

  it('depois de undo + nova gravação, o rollback mantém o redo vazio e o estado coerente', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#00ff00');
    store.undoLastAction(); // redo = 1
    const depth = store.getUndoCount();
    store.recordStyleChange(a, 'backgroundColor', '#0000ff'); // limpa o redo (comportamento do store)
    store.rollbackToUndoDepth(depth);
    assert.equal(store.getUndoCount(), depth);
    assert.equal(store.getRedoCount(), 0);
    assert.equal(a.style.color, '#ff0000');
  });

  it('profundidade >= atual (ou inválida) é no-op: sem emitChange, sem persistir, sem tocar nas pilhas', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.undoLastAction();
    store.redoLastAction();
    const emits = [];
    store.onChange(() => emits.push(1));
    const before = storage.getItem(store.getStorageKey());

    for (const d of [1, 2, 99, NaN, Infinity]) store.rollbackToUndoDepth(d);

    assert.equal(emits.length, 0);
    assert.equal(store.getUndoCount(), 1);
    assert.equal(store.getRedoCount(), 0);
    assert.equal(a.style.color, '#ff0000');
    assert.equal(storage.getItem(store.getStorageKey()), before);
  });

  it('emite UM único emitChange mesmo desfazendo várias entradas (inclusive nudge)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'marginTop', '4px', { actionType: 'drag-nudged' });
    store.recordStyleChange(a, 'marginLeft', '8px', { actionType: 'drag-nudged' });
    store.recordStyleChange(a, 'color', '#ff0000');
    const emits = [];
    store.onChange(() => emits.push(1));

    store.rollbackToUndoDepth(0);

    assert.equal(emits.length, 1, 'uma única notificação no fim');
    assert.equal(store.getUndoCount(), 0);
    assert.equal(a.style.marginTop, '');
    assert.equal(a.style.marginLeft, '');
    assert.equal(a.style.color, '');
    // O supressor é liberado: emissões posteriores voltam ao normal.
    store.recordStyleChange(a, 'color', '#00ff00');
    assert.ok(emits.length >= 2);
  });

  it('persiste o estado final (undo reduzido e redo vazio)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#00ff00');
    store.rollbackToUndoDepth(1);
    const saved = JSON.parse(storage.getItem(store.getStorageKey()));
    assert.equal(saved.undoStack.length, 1);
    assert.equal(saved.redoStack.length, 0);

    store.rollbackToUndoDepth(0);
    // Sem registros nem pilhas: a chave some do storage (nada a restaurar).
    assert.equal(storage.getItem(store.getStorageKey()), null);
  });

  it('depth negativo desfaz tudo', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.rollbackToUndoDepth(-5);
    assert.equal(store.getUndoCount(), 0);
    assert.equal(a.style.color, '');
  });
});

// ------------------------------------------------------------------------------------------
describe('Envio ao agente: markPayloadSent, buildPayload e alerta de contraste', () => {
  beforeEach(() =>
    setup({ base: { color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(255, 255, 255)' }, persist: true })
  );

  const textNode = (text) => ({ nodeType: 3, textContent: text });
  const elementNode = () => ({ nodeType: 1, textContent: 'filho' });

  it('markPayloadSent zera registros e Undo/Redo sem tocar no inline do preview', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'paddingTop', '24px');
    store.setUserNotes('deixe mais escuro');
    const colorBefore = a.style.color;
    const paddingBefore = a.style.paddingTop;
    assert.ok(colorBefore, 'pré-condição: o preview escreveu a cor inline');
    assert.ok(storage.getItem(store.getStorageKey()), 'pré-condição: sessão persistida');
    let emits = 0;
    store.onChange(() => emits++);

    store.markPayloadSent();

    assert.equal(a.style.color, colorBefore);
    assert.equal(a.style.paddingTop, paddingBefore);
    assert.equal(store.getModificationCount(), 0);
    assert.equal(payloadMods().length, 0);
    assert.equal(store.canUndo(), false);
    assert.equal(store.canRedo(), false);
    assert.equal(store.getRecordForElement(a), undefined);
    assert.equal(storage.getItem(store.getStorageKey()), null);
    assert.ok(emits >= 1, 'o contador do botão precisa ser notificado');
    assert.equal(store.getUserNotes(), '', 'a nota enviada não pode ir de novo no próximo envio');
    // Undo depois do envio não reverte o que o agente já recebeu.
    assert.equal(store.undoLastAction(), null);
    assert.equal(a.style.color, colorBefore);
  });

  it('markPayloadSent solta o preview de Hover forçado (sem registro ninguém mais o tiraria)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.setElementStateTarget(a, 'default');
    const defaultColor = a.style.color;
    store.recordStyleChange(a, 'color', '#0000ff', { stateTarget: 'hover' });
    store.setElementStateTarget(a, 'hover');
    assert.equal(a.getAttribute('data-ajeito-state-target'), 'hover');
    assert.notEqual(a.style.color, defaultColor, 'pré-condição: inline do Hover forçado');

    store.markPayloadSent();

    assert.equal(a.getAttribute('data-ajeito-state-target'), null);
    assert.equal(a.getAttribute('data-ajeito-editing-base'), null);
    assert.equal(a.style.color, defaultColor, 'volta ao preview do nível default, não ao original');
  });

  it('buildPayload ignora registros de elementos desconectados', () => {
    const a = mk('a');
    const b = mk('b');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(b, 'color', '#00ff00');
    b.isConnected = false;
    const mods = payloadMods();
    assert.deepEqual(mods.map((m) => m.selectorPath), ['#a']);
    assert.equal(store.getModificationCount(), 1);
  });

  it('buildPayload leva pageInstances (contador injetado, recalculado a cada envio) sem quebrar se ele falhar', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    assert.equal('pageInstances' in payloadMods()[0], false, 'sem contador: campo opcional ausente (retrocompatível)');

    let n = 3;
    const seen = [];
    store.setPageInstanceCounter((el, rec) => (seen.push([el, rec.id]), { count: n, matchStrategy: 'classes' }));
    assert.deepEqual(payloadMods()[0].pageInstances, { count: 3, matchStrategy: 'classes' });
    assert.equal(seen[0][0], a);
    n = 8;
    assert.deepEqual(payloadMods()[0].pageInstances, { count: 8, matchStrategy: 'classes' }, 'recontado no envio');

    store.setPageInstanceCounter(() => {
      throw new Error('boom');
    });
    assert.equal(payloadMods().length, 1, 'falha na contagem não bloqueia o envio');
    store.setPageInstanceCounter(null);
  });

  it('buildPayload recalcula o accessibilityCheck sobre o DOM atual (não usa o instantâneo da edição)', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'paddingTop', '24px');
    assert.equal(store.getRecordForElement(a).accessibilityCheck.wcagLevel, 'AAA');

    // O fundo mudou depois da edição (outro elemento, HMR...): o payload tem de refletir agora.
    let calls = 0;
    SessionStore.computeElementContrast = () => (calls++, { contrastRatio: 2.1, wcagLevel: 'FAIL' });
    const mods = payloadMods();
    assert.equal(calls, 1);
    assert.equal(mods[0].accessibilityCheck.wcagLevel, 'FAIL');
    assert.equal(mods[0].accessibilityCheck.contrastRatio, 2.1);
  });

  it('buildPayload mede o contraste no estado default e devolve o mesmo estado de preview', () => {
    const a = mk('a');
    store.recordStyleChange(a, 'color', '#ff0000');
    store.recordStyleChange(a, 'color', '#0000ff', { stateTarget: 'hover' });
    store.setElementStateTarget(a, 'hover');
    const hoverColor = a.style.color;
    const seen = [];
    SessionStore.computeElementContrast = (el) => {
      seen.push([el.style.color, el.getAttribute('data-ajeito-state-target')]);
      return { contrastRatio: 21, wcagLevel: 'AAA' };
    };

    payloadMods();

    assert.equal(seen.length, 1);
    assert.notEqual(seen[0][0], hoverColor, 'a medição não pode usar o inline do Hover');
    assert.equal(seen[0][1], null);
    assert.equal(a.style.color, hoverColor, 'o preview de Hover volta intacto');
    assert.equal(a.getAttribute('data-ajeito-state-target'), 'hover');
    assert.equal(store.getRecordForElement(a).behaviorContext.activeStateTarget, 'hover');
  });

  it('isContrastAlertRelevant: container sem texto e sem diff de cor não alerta', () => {
    const fail = { wcagLevel: 'FAIL', contrastRatio: 1.2 };
    const padOnly = { styleDiff: { paddingTop: { before: '0px', after: '24px' } }, accessibilityCheck: fail };
    assert.equal(SessionStore.isContrastAlertRelevant(padOnly, false), false);
    assert.equal(SessionStore.isContrastAlertRelevant(padOnly, true), true);
    for (const key of ['color', 'backgroundColor', 'opacity', 'hover:color']) {
      const rec = { styleDiff: { [key]: { before: 'a', after: 'b' } }, accessibilityCheck: fail };
      assert.equal(SessionStore.isContrastAlertRelevant(rec, false), true, key);
    }
    const ok = { styleDiff: { color: { before: 'a', after: 'b' } }, accessibilityCheck: { wcagLevel: 'AA' } };
    assert.equal(SessionStore.isContrastAlertRelevant(ok, true), false);
    assert.equal(SessionStore.isContrastAlertRelevant({ styleDiff: { color: {} } }, true), false);
  });

  it('hasDirectTextNode só considera nó de texto direto não-vazio', () => {
    const el = mk('t');
    el.childNodes = [textNode('  \n '), elementNode()];
    assert.equal(SessionStore.hasDirectTextNode(el), false);
    el.childNodes = [elementNode(), textNode('Comprar')];
    assert.equal(SessionStore.hasDirectTextNode(el), true);
    assert.equal(SessionStore.hasDirectTextNode(undefined), false);
    assert.equal(SessionStore.hasDirectTextNode(mk('sem-filhos')), false);
  });

  it('countContrastAlerts conta só FAIL relevante (ignora container só com padding)', () => {
    const card = mk('card');
    card.childNodes = [elementNode()];
    const label = mk('label');
    label.childNodes = [textNode('Total')];
    const tinted = mk('tinted');
    tinted.childNodes = [elementNode()];
    store.recordStyleChange(card, 'paddingTop', '24px');
    store.recordStyleChange(label, 'paddingTop', '8px');
    store.recordStyleChange(tinted, 'backgroundColor', '#111111');
    SessionStore.computeElementContrast = () => ({ contrastRatio: 1.1, wcagLevel: 'FAIL' });

    const payload = store.buildPayload();

    assert.equal(payload.modifications.length, 3);
    // O accessibilityCheck continua no payload de todos (contrato inalterado)...
    assert.ok(payload.modifications.every((m) => m.accessibilityCheck?.wcagLevel === 'FAIL'));
    // ...mas o alerta só conta o texto (label) e quem mexeu no fundo (tinted).
    assert.equal(store.countContrastAlerts(payload), 2);
  });
});
