/**
 * Caça a bugs de lógica de UI (src-canvas/**) com stubs mínimos de DOM.
 *
 * Cada teste afirma o comportamento CORRETO. Testes que falham aqui expõem bugs reais do código
 * (a causa-raiz está anotada em cada `describe`/`it` como "BUG:"). Nada aqui toca o código-fonte.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bundleStyleCode, loadPureModule } from '../helpers/ts-modules.mjs';

/* ------------------------------------------------------------------------------------------
 * Infra: DOM fake mínimo
 * ---------------------------------------------------------------------------------------- */

class FakeClassList extends Array {
  static get [Symbol.species]() {
    return Array;
  }
  add(...c) {
    for (const x of c) if (!this.includes(x)) this.push(x);
  }
  remove(...c) {
    for (const x of c) {
      const i = this.indexOf(x);
      if (i >= 0) this.splice(i, 1);
    }
  }
  contains(c) {
    return this.includes(c);
  }
  toggle(c, force) {
    const has = this.includes(c);
    const want = force === undefined ? !has : Boolean(force);
    if (want && !has) this.push(c);
    if (!want && has) this.remove(c);
    return want;
  }
}

function matchesSimple(el, sel) {
  sel = sel.trim();
  if (sel.startsWith('#')) return el.id === sel.slice(1);
  if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
  const m = sel.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
  if (m) return m[2] === undefined ? el.hasAttribute(m[1]) : el.getAttribute(m[1]) === m[2];
  return el.tagName.toLowerCase() === sel.toLowerCase();
}
const matches = (el, sel) => sel.split(',').some((s) => matchesSimple(el, s));

class FakeEl {
  constructor(tag = 'div', { id = '', classes = [], rect, text = '', attrs = {}, computed } = {}) {
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.classList = new FakeClassList();
    this.classList.push(...classes);
    this.children = [];
    this.parentElement = null;
    this._attrs = new Map(Object.entries(attrs));
    this.style = {};
    this.dataset = {};
    this.rect = rect || { top: 0, left: 0, width: 100, height: 50 };
    this.computed = computed || {};
    this.isContentEditable = false;
    this.textContent = text;
    this._html = '';
    this.listeners = {};
    this.autoQuery = false;
    this._qmemo = new Map();
    this.hidden = false;
    this.hiddenByLayout = false;
  }
  get innerHTML() {
    return this._html;
  }
  set innerHTML(v) {
    this._html = v;
    this._qmemo = new Map();
    for (const c of this.children) c.parentElement = null;
    this.children = [];
  }
  get childElementCount() {
    return this.children.length;
  }
  get offsetParent() {
    return this.hiddenByLayout ? null : this.parentElement || { fake: true };
  }
  getBoundingClientRect() {
    const r = this.rect;
    return {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      right: r.left + r.width,
      bottom: r.top + r.height,
      x: r.left,
      y: r.top,
    };
  }
  appendChild(c) {
    if (c.parentElement) c.parentElement.removeChild(c);
    c.parentElement = this;
    this.children.push(c);
    return c;
  }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    c.parentElement = null;
    return c;
  }
  remove() {
    if (this.parentElement) this.parentElement.removeChild(this);
  }
  contains(other) {
    for (let n = other; n; n = n.parentElement) if (n === this) return true;
    return false;
  }
  setAttribute(k, v) {
    this._attrs.set(k, String(v));
  }
  getAttribute(k) {
    return this._attrs.has(k) ? this._attrs.get(k) : null;
  }
  hasAttribute(k) {
    return this._attrs.has(k);
  }
  removeAttribute(k) {
    this._attrs.delete(k);
  }
  closest(sel) {
    for (let n = this; n; n = n.parentElement) if (n instanceof FakeEl && matches(n, sel)) return n;
    return null;
  }
  querySelector(sel) {
    if (this.autoQuery) {
      if (!this._qmemo.has(sel)) {
        const e = new FakeEl('div');
        e.autoQuery = true;
        this._qmemo.set(sel, e);
      }
      return this._qmemo.get(sel);
    }
    for (const c of this.children) {
      if (matches(c, sel)) return c;
      const r = c.querySelector(sel);
      if (r) return r;
    }
    return null;
  }
  querySelectorAll() {
    return [];
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener(type, fn) {
    const l = this.listeners[type];
    if (l) this.listeners[type] = l.filter((f) => f !== fn);
  }
  getRootNode() {
    return { activeElement: null };
  }
  focus() {}
  scrollIntoView() {}
}

/** Anexa filhos e devolve o pai (monta árvores de página rapidamente). */
function tree(parent, ...kids) {
  for (const k of kids) parent.appendChild(k);
  return parent;
}

function makeDocument() {
  const doc = {
    body: new FakeEl('body', { rect: { top: 0, left: 0, width: 1280, height: 800 } }),
    documentElement: new FakeEl('html', { rect: { top: 0, left: 0, width: 1280, height: 800 } }),
    createElement: (t) => {
      const e = new FakeEl(t);
      e.autoQuery = true;
      return e;
    },
    elementFromPoint: () => null,
    querySelectorAll: () => [],
    activeElement: null,
  };
  doc.body.parentElement = doc.documentElement;
  return doc;
}

const DEFAULT_COMPUTED = {
  display: 'block',
  flexDirection: 'row',
  marginTop: '0px',
  marginLeft: '0px',
  marginRight: '0px',
  marginBottom: '0px',
  paddingTop: '0px',
  paddingRight: '0px',
  paddingBottom: '0px',
  paddingLeft: '0px',
  borderTopWidth: '0px',
  borderRightWidth: '0px',
  borderBottomWidth: '0px',
  borderLeftWidth: '0px',
  overflow: 'visible',
  position: 'static',
  left: 'auto',
  top: 'auto',
  borderRadius: '0px',
  boxSizing: 'border-box',
  gridTemplateColumns: 'none',
  gridTemplateRows: 'none',
  columnGap: 'normal',
  rowGap: 'normal',
};

function makeWindow(extra = {}) {
  const listeners = [];
  const norm = (o) => (typeof o === 'boolean' ? o : Boolean(o && o.capture));
  const w = {
    innerWidth: 1280,
    innerHeight: 800,
    listeners,
    addEventListener(type, fn, opts) {
      const cap = norm(opts);
      if (!listeners.some((l) => l.type === type && l.fn === fn && l.cap === cap)) {
        listeners.push({ type, fn, cap });
      }
    },
    removeEventListener(type, fn, opts) {
      const cap = norm(opts);
      const i = listeners.findIndex((l) => l.type === type && l.fn === fn && l.cap === cap);
      if (i >= 0) listeners.splice(i, 1);
    },
    count(type) {
      return listeners.filter((l) => !type || l.type === type).length;
    },
    dispatch(type, evt = {}) {
      const e = makeEvent({ type, ...evt });
      for (const l of [...listeners]) {
        if (l.type !== type) continue;
        l.fn(e);
        if (e._stopImmediate) break;
      }
      return e;
    },
    getComputedStyle: (el) => ({ ...DEFAULT_COMPUTED, ...(el.computed || {}) }),
    ...extra,
  };
  return w;
}

function makeEvent(props = {}) {
  return {
    button: 0,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {},
    stopImmediatePropagation() {
      this._stopImmediate = true;
    },
    composedPath() {
      return [];
    },
    ...props,
  };
}

class FakePointerEvent {}
class FakeSVGElement {}

/** Carrega módulos TS "no estilo do bundle" com dependências injetadas. */
function load(rels, deps, exportsList) {
  const names = Object.keys(deps);
  const code = `${rels.map((r) => bundleStyleCode(r)).join('\n')}\nreturn { ${exportsList.join(', ')} };`;
  return new Function(...names, code)(...names.map((n) => deps[n]));
}

const iconsProxy = new Proxy({}, { get: () => () => '<svg/>' });

function baseGlobals(win, doc) {
  return {
    window: win,
    document: doc,
    HTMLElement: FakeEl,
    SVGElement: FakeSVGElement,
    PointerEvent: FakePointerEvent,
    requestAnimationFrame: () => 1,
    AjeitoIcons: iconsProxy,
  };
}

/* ------------------------------------------------------------------------------------------
 * html-escape
 * ---------------------------------------------------------------------------------------- */

describe('html-escape: escapeHtmlLabel', () => {
  it('escapa &, <, >, aspas duplas e simples e neutraliza null/undefined/números', async () => {
    const { escapeHtmlLabel } = await loadPureModule('src-canvas/ui/html-escape.ts');
    assert.equal(
      escapeHtmlLabel(`x"><img src=x onerror='alert(1)'>&`),
      'x&quot;&gt;&lt;img src=x onerror=&#39;alert(1)&#39;&gt;&amp;'
    );
    assert.equal(escapeHtmlLabel(undefined), '');
    assert.equal(escapeHtmlLabel(null), '');
    assert.equal(escapeHtmlLabel(0), '0');
    assert.equal(escapeHtmlLabel(false), 'false');
    // Não pode "des-escapar" nem escapar em dobro o que já veio escapado do DOM.
    assert.equal(escapeHtmlLabel('&lt;'), '&amp;lt;');
  });
});

/* ------------------------------------------------------------------------------------------
 * EventShield
 * ---------------------------------------------------------------------------------------- */

function loadShield() {
  const win = makeWindow();
  const doc = makeDocument();
  const { EventShield } = load(['src-canvas/core/event-shield.ts'], baseGlobals(win, doc), ['EventShield']);
  return { win, doc, EventShield };
}

describe('EventShield', () => {
  it('enable/disable registram e removem exatamente os mesmos listeners (capture coerente)', () => {
    const { win, EventShield } = loadShield();
    const shield = new EventShield({});
    shield.enable();
    shield.enable(); // idempotente
    assert.ok(win.count() > 0);
    shield.disable();
    assert.equal(win.count(), 0, 'sobrou listener após disable()');
  });

  it('BUG: Enter/Ctrl+Z dentro de um contenteditable da PÁGINA (fora do editor inline do Ajeito) não pode ser sequestrado', () => {
    // Causa-raiz: event-shield.ts:104 só poupa o evento se estiver na UI do Ajeito ou se
    // `isInlineEditingText`; nunca olha se e.target é editável (input/textarea/contenteditable).
    // O SelectionEngine deixa explicitamente contenteditable da página para o navegador
    // (selection-engine.ts:478), então o teclado precisa ser poupado também.
    const { win, EventShield } = loadShield();
    let childShortcut = 0;
    let undo = 0;
    const shield = new EventShield({
      onSelectChildShortcut: () => childShortcut++,
      onUndoShortcut: () => undo++,
    });
    shield.enable();
    const editor = new FakeEl('div');
    editor.isContentEditable = true;
    const enter = win.dispatch('keydown', { key: 'Enter', target: editor });
    const ctrlZ = win.dispatch('keydown', { key: 'z', ctrlKey: true, target: editor });
    assert.equal(childShortcut, 0, 'Enter virou "selecionar filho" em vez de quebrar linha no editor da página');
    assert.equal(enter.defaultPrevented, false, 'preventDefault() no Enter do contenteditable');
    assert.equal(undo, 0, 'Ctrl+Z desfez o Ajeito em vez do texto digitado');
    assert.equal(ctrlZ.defaultPrevented, false);
  });

  it('BUG (menos certo): setas dentro de <input>/<textarea> da página não deveriam virar nudge', () => {
    // Mesma causa-raiz (event-shield.ts:104/165). Em modo Editar o campo ainda recebe foco por Tab.
    const { win, EventShield } = loadShield();
    let nudges = 0;
    const shield = new EventShield({ onArrowNudge: () => nudges++ });
    shield.enable();
    const input = new FakeEl('input');
    const ev = win.dispatch('keydown', { key: 'ArrowLeft', target: input });
    assert.equal(nudges, 0);
    assert.equal(ev.defaultPrevented, false, 'seta do campo de texto foi cancelada');
  });

  it('BUG: Alt+L (camadas) não funciona no macOS, onde Option+L gera e.key === "¬"', () => {
    // Causa-raiz: event-shield.ts:130 compara e.key.toLowerCase() === 'l'. Deveria usar e.code === 'KeyL'.
    const { win, EventShield } = loadShield();
    let toggled = 0;
    const shield = new EventShield({ onToggleLayersShortcut: () => toggled++ });
    shield.enable();
    win.dispatch('keydown', { key: '¬', code: 'KeyL', altKey: true });
    assert.equal(toggled, 1);
  });

  it('Alt+L (layout US) alterna as camadas e Ctrl/Cmd+Shift+Z / Ctrl+Y refazem', () => {
    const { win, EventShield } = loadShield();
    const calls = [];
    const shield = new EventShield({
      onToggleLayersShortcut: () => calls.push('layers'),
      onUndoShortcut: () => calls.push('undo'),
      onRedoShortcut: () => calls.push('redo'),
    });
    shield.enable();
    win.dispatch('keydown', { key: 'l', altKey: true });
    win.dispatch('keydown', { key: 'z', metaKey: true });
    win.dispatch('keydown', { key: 'Z', metaKey: true, shiftKey: true });
    win.dispatch('keydown', { key: 'y', ctrlKey: true });
    assert.deepEqual(calls, ['layers', 'undo', 'redo', 'redo']);
  });

  it('Esc durante edição inline NÃO aciona onEscapePressed (pertence ao editor)', () => {
    const { win, EventShield } = loadShield();
    let esc = 0;
    const shield = new EventShield({ onEscapePressed: () => esc++ });
    shield.enable();
    shield.setInlineEditingText(true);
    win.dispatch('keydown', { key: 'Escape' });
    assert.equal(esc, 0);
  });
});

/* ------------------------------------------------------------------------------------------
 * AjeitoSSEClient
 * ---------------------------------------------------------------------------------------- */

function loadSse() {
  const instances = [];
  class FakeES {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.closed = false;
      this.handlers = {};
      instances.push(this);
    }
    addEventListener(t, fn) {
      (this.handlers[t] ||= []).push(fn);
    }
    close() {
      this.closed = true;
      this.readyState = 2;
    }
    emit(t, data) {
      for (const fn of this.handlers[t] || []) fn({ data });
    }
  }
  FakeES.CLOSED = 2;
  FakeES.CONNECTING = 0;
  FakeES.OPEN = 1;

  const timers = [];
  const fakeSetTimeout = (fn, delay) => {
    const t = { fn, delay, cleared: false };
    timers.push(t);
    return t;
  };
  const fakeClearTimeout = (t) => {
    if (t) t.cleared = true;
  };
  const win = makeWindow({ EventSource: FakeES });
  const { AjeitoSSEClient } = load(
    ['src-canvas/core/sse-client.ts'],
    {
      window: win,
      EventSource: FakeES,
      setTimeout: fakeSetTimeout,
      clearTimeout: fakeClearTimeout,
      fetch: async () => ({ ok: true }),
      console: { error() {}, warn() {}, log() {} },
    },
    ['AjeitoSSEClient']
  );
  const pending = () => timers.filter((t) => !t.cleared);
  return { win, instances, timers, pending, AjeitoSSEClient };
}

describe('AjeitoSSEClient', () => {
  it('backoff de reconexão: 1000 * 1.5^n limitado a 8000 e zera após onopen', () => {
    const { instances, pending, AjeitoSSEClient } = loadSse();
    const c = new AjeitoSSEClient({});
    c.connect();
    const delays = [];
    for (let i = 0; i < 8; i++) {
      const es = instances[instances.length - 1];
      es.readyState = 2;
      es.onerror();
      es.onerror(); // erro duplicado não pode agendar 2 timers
      assert.equal(pending().length, 1, 'mais de um timer de reconexão pendente');
      const t = pending()[0];
      delays.push(t.delay);
      t.cleared = true;
      t.fn();
    }
    assert.deepEqual(delays, [1000, 1500, 2250, 3375, 5062.5, 7593.75, 8000, 8000]);
    instances[instances.length - 1].onopen();
    const es = instances[instances.length - 1];
    es.readyState = 2;
    es.onerror();
    assert.equal(pending()[0].delay, 1000);
  });

  it('connect() repetido nunca deixa mais de um EventSource aberto', () => {
    const { instances, AjeitoSSEClient } = loadSse();
    const c = new AjeitoSSEClient({});
    c.connect();
    c.connect();
    c.connect();
    assert.equal(instances.filter((i) => !i.closed).length, 1);
  });

  it('BUG: on("ping"|"handshake") registrado ANTES de connect() nunca é chamado', () => {
    // Causa-raiz: sse-client.ts:96-100 pula 'handshake' e 'ping' ao re-anexar listeners do usuário,
    // enquanto on() (linha 163) os anexa normalmente se o canal já estiver aberto. Comportamento
    // depende da ordem de chamada.
    const { instances, AjeitoSSEClient } = loadSse();
    const before = new AjeitoSSEClient({});
    let hits = 0;
    before.on('ping', () => hits++);
    before.connect();
    instances[0].emit('ping', '{"t":1}');
    assert.equal(hits, 1, 'listener de ping registrado antes do connect() foi ignorado');
  });

  it('listener de ping registrado DEPOIS de connect() funciona (contraste com o caso acima)', () => {
    const { instances, AjeitoSSEClient } = loadSse();
    const c = new AjeitoSSEClient({});
    c.connect();
    let hits = 0;
    c.on('ping', () => hits++);
    instances[0].emit('ping', '{"t":1}');
    assert.equal(hits, 1);
  });

  it('BUG: após a queda do canal, getClientId() ainda devolve o id antigo (inválido) e onopen o republica', () => {
    // Causa-raiz: sse-client.ts:69-78 / 61-67. onerror avisa onStatusChange(false, null) mas não zera
    // this.clientId; o onopen seguinte reporta (true, <id antigo>) antes do novo handshake, e emit()
    // envia clientId obsoleto nesse intervalo.
    const { instances, pending, AjeitoSSEClient } = loadSse();
    const seen = [];
    const c = new AjeitoSSEClient({ onStatusChange: (ok, id) => seen.push([ok, id]) });
    c.connect();
    const es1 = instances[0];
    es1.onopen();
    es1.emit('handshake', JSON.stringify({ clientId: 'A' }));
    assert.equal(c.getClientId(), 'A');
    es1.readyState = 2;
    es1.onerror();
    assert.deepEqual(seen.at(-1), [false, null]);
    assert.equal(c.getClientId(), null, 'clientId obsoleto após queda');
    pending()[0].fn();
    instances[1].onopen();
    assert.deepEqual(seen.at(-1), [true, null], 'onopen republicou o clientId antigo antes do novo handshake');
  });

  it('BUG: disconnect() e pagehide devem avisar onStatusChange(false, null) (topbar não pode ficar "conectado")', () => {
    // Causa-raiz: disconnect() só zerava isConnected, sem notificar nem zerar clientId.
    const { win, instances, AjeitoSSEClient } = loadSse();
    const seen = [];
    const c = new AjeitoSSEClient({ onStatusChange: (ok, id) => seen.push([ok, id]) });
    c.connect();
    instances[0].onopen();
    instances[0].emit('handshake', JSON.stringify({ clientId: 'A' }));
    c.disconnect();
    assert.deepEqual(seen.at(-1), [false, null]);
    assert.equal(c.getClientId(), null);
    c.connect();
    instances[1].onopen();
    seen.length = 0;
    win.dispatch('pagehide', {});
    assert.deepEqual(seen, [[false, null]]);
  });

  it('pagehide fecha o stream; pageshow só reconecta se persisted e se foi suspenso por pagehide', () => {
    const { win, instances, AjeitoSSEClient } = loadSse();
    const c = new AjeitoSSEClient({});
    c.connect();
    win.dispatch('pagehide', {});
    assert.equal(instances[0].closed, true);
    win.dispatch('pageshow', { persisted: false });
    assert.equal(instances.length, 1);
    win.dispatch('pageshow', { persisted: true });
    assert.equal(instances.length, 2);
    // pageshow persistido sem pagehide anterior não abre conexão extra
    win.dispatch('pageshow', { persisted: true });
    assert.equal(instances.length, 2);
  });

  it('exceção em um listener não impede os demais e off() remove', () => {
    const { instances, AjeitoSSEClient } = loadSse();
    const c = new AjeitoSSEClient({});
    c.connect();
    const calls = [];
    c.on('toast', () => {
      throw new Error('boom');
    });
    const off = c.on('toast', (d) => calls.push(d));
    instances[0].emit('toast', '{"a":1}');
    assert.deepEqual(calls, [{ a: 1 }]);
    off();
    instances[0].emit('toast', '{"a":2}');
    assert.equal(calls.length, 1);
  });
});

/* ------------------------------------------------------------------------------------------
 * SelectionEngine
 * ---------------------------------------------------------------------------------------- */

function loadSelection() {
  const win = makeWindow();
  const doc = makeDocument();
  const fiberStubs = {
    findParentReactComponent: () => null,
    findChildReactComponent: () => null,
    getReactComponentHierarchy: () => [],
  };
  const { SelectionEngine } = load(
    [
      'src-canvas/core/event-shield.ts',
      'src-canvas/core/pointer-gesture.ts',
      'src-canvas/core/dom-boundaries.ts',
      'src-canvas/core/selection-engine.ts',
    ],
    { ...baseGlobals(win, doc), ...fiberStubs },
    ['SelectionEngine']
  );
  const log = { select: [], hover: [], dbl: [] };
  const engine = new SelectionEngine({
    onHoverChange: (el) => log.hover.push(el),
    onSelectChange: (el, ctx, all) => log.select.push({ el, ctx, all }),
    onDoubleClickInlineEdit: (el) => log.dbl.push(el),
  });
  return { win, doc, SelectionEngine, engine, log };
}

describe('SelectionEngine', () => {
  it('selectParentElement para no body e ignora wrappers de 0px e #ajeito-root', () => {
    const { doc, engine, log } = loadSelection();
    const section = new FakeEl('section', { rect: { top: 0, left: 0, width: 500, height: 300 } });
    const ghost = new FakeEl('div', { rect: { top: 0, left: 0, width: 0, height: 0 } });
    const root = new FakeEl('div', { id: 'ajeito-root' });
    const leaf = new FakeEl('p');
    tree(doc.body, tree(section, tree(ghost, tree(root, leaf))));
    engine.selectElementProgrammatically(leaf);
    assert.equal(engine.selectParentElement(), section, 'deveria pular ghost e #ajeito-root');
    assert.equal(engine.selectParentElement(), null, 'não pode promover para <body>');
    assert.equal(engine.getSelectedElement(), section);
    assert.equal(log.select.at(-1).el, section);
  });

  it('selectParentElement de elemento desconectado devolve null sem lançar', () => {
    const { engine } = loadSelection();
    engine.selectElementProgrammatically(new FakeEl('p'));
    assert.equal(engine.selectParentElement(), null);
  });

  it('shift-click alterna na multi-seleção e remover o último deixa seleção vazia consistente', () => {
    const { engine, log } = loadSelection();
    const a = new FakeEl('p');
    engine.selectElementProgrammatically(a, true);
    engine.selectElementProgrammatically(a, true);
    assert.equal(engine.getSelectedElement(), null);
    assert.deepEqual(engine.getSelectedElements(), []);
    assert.deepEqual(log.select.at(-1).all, []);
  });

  it('enable/disable não deixam listeners (inclusive pendentes de promoção) na janela', () => {
    const { win, doc, engine } = loadSelection();
    const parent = new FakeEl('div', { rect: { top: 0, left: 0, width: 400, height: 400 } });
    const el = new FakeEl('p', { rect: { top: 10, left: 10, width: 100, height: 40 } });
    tree(doc.body, tree(parent, el));
    engine.enable();
    engine.enable();
    engine.selectElementProgrammatically(el);
    doc.elementFromPoint = () => el;
    win.dispatch('pointerdown', { clientX: 20, clientY: 20, target: el });
    assert.ok(win.count('pointerup') >= 1, 'promoção pendente deveria ter registrado pointerup');
    engine.disable();
    assert.equal(win.count(), 0, 'listeners vazados após disable()');
  });

  it('BUG: camada TRAVADA no painel de camadas (data-ajeito-ignore) continua selecionável/hover pelo canvas', () => {
    // Causa-raiz: layers-drawer.ts:419 trava com data-ajeito-ignore, mas selection-engine.ts:401-446
    // (resolveTargetElementAtPoint) nunca consulta esse atributo; só selectParent/FirstChild consultam.
    const { win, doc, engine, log } = loadSelection();
    const locked = new FakeEl('div', {
      rect: { top: 0, left: 0, width: 200, height: 100 },
      attrs: { 'data-ajeito-ignore': 'true' },
    });
    tree(doc.body, locked);
    doc.elementFromPoint = () => locked;
    engine.enable();
    win.dispatch('mousemove', { clientX: 5, clientY: 5 });
    win.dispatch('pointerdown', { clientX: 5, clientY: 5 });
    assert.equal(engine.getHoveredElement(), null, 'camada travada recebeu hover');
    assert.equal(engine.getSelectedElement(), null, 'camada travada foi selecionada pelo canvas');
    assert.ok(!log.select.some((s) => s.el === locked));
  });

  it('BUG: detectListContext é assimétrico — item com classe extra na frente deixa de ser reconhecido como item de lista', () => {
    // Causa-raiz: selection-engine.ts:377-383 compara só candidate.classList[0]. Para
    // <li class="active item"> o 1º classe é "active" (só ele a tem) => "não é lista",
    // enquanto os irmãos <li class="item"> são reconhecidos (3 itens). O índice/contagem some
    // exatamente para o item selecionado ("ativo").
    const { SelectionEngine, doc } = loadSelection();
    const ul = new FakeEl('ul');
    const items = [
      new FakeEl('li', { classes: ['active', 'item'] }),
      new FakeEl('li', { classes: ['item'] }),
      new FakeEl('li', { classes: ['item'] }),
    ];
    tree(doc.body, tree(ul, ...items));
    const ctx = items.map((li) => SelectionEngine.detectListContext(li));
    assert.deepEqual(
      ctx.map((c) => [c.isLikelyListItem, c.siblingCount]),
      [
        [true, 3],
        [true, 3],
        [true, 3],
      ]
    );
  });

  it('detectListContext: 3 <li> idênticos => lista com índice correto; filho único => não é lista', () => {
    const { SelectionEngine, doc } = loadSelection();
    const ul = new FakeEl('ul');
    const items = [1, 2, 3].map(() => new FakeEl('li', { classes: ['row'] }));
    const lone = tree(new FakeEl('section'), new FakeEl('div', { classes: ['x'] }));
    tree(doc.body, tree(ul, ...items), lone);
    assert.deepEqual(SelectionEngine.detectListContext(items[2]), {
      isLikelyListItem: true,
      siblingCount: 3,
      itemIndex: 2,
      listScope: 'all-items',
    });
    assert.equal(SelectionEngine.detectListContext(lone.children[0]).isLikelyListItem, false);
  });

  it('BUG (baixa): duplo clique em card com >6 filhos só de <svg> não abre edição (tagName de SVG é minúsculo)', () => {
    // Causa-raiz: selection-engine.ts:641 compara c.tagName com 'SVG' (maiúsculo); em documentos HTML
    // elementos SVG têm tagName "svg", então a exceção "todos filhos são ícones/inline" nunca vale
    // para SVG.
    const { win, doc, engine, log } = loadSelection();
    const card = new FakeEl('button', { text: 'Avaliar' });
    const kids = Array.from({ length: 8 }, () => {
      const k = new FakeEl('div');
      k.tagName = 'svg';
      return k;
    });
    tree(doc.body, tree(card, ...kids));
    engine.enable();
    engine.selectElementProgrammatically(card);
    win.dispatch('dblclick', { clientX: 1, clientY: 1 });
    assert.equal(log.dbl.length, 1);
  });

  it('Alt+roda sobe/desce na hierarquia; sem Alt não intercepta', () => {
    const { win, doc, engine } = loadSelection();
    const outer = new FakeEl('section', { rect: { top: 0, left: 0, width: 400, height: 400 } });
    const inner = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 200 } });
    tree(doc.body, tree(outer, inner));
    engine.enable();
    engine.selectElementProgrammatically(inner);
    const plain = win.dispatch('wheel', { deltaY: -1 });
    assert.equal(plain.defaultPrevented, false);
    win.dispatch('wheel', { deltaY: -1, altKey: true });
    assert.equal(engine.getSelectedElement(), outer);
    win.dispatch('wheel', { deltaY: 1, altKey: true });
    assert.equal(engine.getSelectedElement(), inner);
  });
});

/* ------------------------------------------------------------------------------------------
 * DragEngine
 * ---------------------------------------------------------------------------------------- */

function makeDragStore() {
  const calls = { style: [], reorder: [] };
  return {
    calls,
    getDesignFidelity: () => 'snap-to-system',
    recordStyleChange: (el, p, v, o) => calls.style.push({ p, v, o }),
    recordNudgeOffset: () => ({ layoutTranslation: 'none' }),
    recordReorderInParent: (...a) => calls.reorder.push(a),
  };
}

function loadDrag() {
  const win = makeWindow();
  const doc = makeDocument();
  const { DragEngine } = load(
    [
      'src-canvas/core/event-shield.ts',
      'src-canvas/core/pointer-gesture.ts',
      'src-canvas/core/dom-boundaries.ts',
      'src-canvas/core/selection-engine.ts',
      'src-canvas/ui/drag-engine.ts',
    ],
    {
      ...baseGlobals(win, doc),
      SessionStore: { animateFlip: () => {} },
      findReactFiberOnElement: () => null,
      findParentReactComponent: () => null,
      findChildReactComponent: () => null,
      getReactComponentHierarchy: () => [],
    },
    ['DragEngine']
  );
  const store = makeDragStore();
  const toasts = [];
  const layer = new FakeEl('div');
  const engine = new DragEngine(layer, store, () => {}, (m) => toasts.push(m));
  return { win, doc, DragEngine, engine, store, toasts };
}

/** pai flex com 3 filhos lado a lado (cada um 100x50, com 10px de gap) */
function flexRow(doc, { direction = 'row', order = [0, 110, 220] } = {}) {
  const parent = new FakeEl('div', {
    rect: { top: 0, left: 0, width: 400, height: 50 },
    computed: { display: 'flex', flexDirection: direction },
  });
  const kids = order.map(
    (left, i) => new FakeEl('div', { classes: [`c${i}`], rect: { top: 0, left, width: 100, height: 50 } })
  );
  tree(doc.body, tree(parent, ...kids));
  return { parent, kids };
}

describe('DragEngine', () => {
  it('BUG: um simples clique (press+release) no selecionado apaga o opacity inline do elemento', () => {
    // Causa-raiz: drag-engine.ts:540 (cancelDrag) faz `el.style.opacity = ''` incondicionalmente,
    // em vez de restaurar o valor anterior; roda inclusive quando nunca houve arraste (onUp:491).
    // Perde, por exemplo, o opacity que o próprio HUD aplicou no elemento.
    const { win, doc, engine } = loadDrag();
    const { kids } = flexRow(doc);
    const el = kids[1];
    el.style.opacity = '0.8';
    engine.enable();
    engine.setSelectedElement(el);
    engine.startDrag(160, 25, {});
    win.dispatch('pointerup', { clientX: 160, clientY: 25 });
    assert.equal(el.style.opacity, '0.8');
  });

  it('BUG: após reordenar por arraste o opacity inline original não é restaurado', () => {
    // Mesma causa-raiz (drag-engine.ts:350 sobrescreve para 0.55 e :540 restaura para '').
    const { win, doc, engine } = loadDrag();
    const { kids } = flexRow(doc);
    const el = kids[1];
    el.style.opacity = '0.8';
    engine.enable();
    engine.setSelectedElement(el);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 300, clientY: 25 });
    win.dispatch('pointerup', { clientX: 300, clientY: 25 });
    assert.equal(el.style.opacity, '0.8');
  });

  it('reordenar para depois do último irmão grava (el, pai, 1, 2) e mostra toast', () => {
    const { win, doc, engine, store, toasts } = loadDrag();
    const { parent, kids } = flexRow(doc);
    engine.enable();
    engine.setSelectedElement(kids[1]);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 300, clientY: 25 });
    win.dispatch('pointerup', { clientX: 300, clientY: 25 });
    assert.deepEqual(store.calls.reorder.map((a) => [a[0], a[1], a[2], a[3]]), [[kids[1], parent, 1, 2]]);
    assert.equal(toasts.length, 1);
  });

  it('abaixo do limiar de 6px não reordena nem entra em modo arraste', () => {
    const { win, doc, engine, store } = loadDrag();
    const { kids } = flexRow(doc);
    engine.enable();
    engine.setSelectedElement(kids[1]);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 163, clientY: 27 });
    win.dispatch('pointerup', { clientX: 163, clientY: 27 });
    assert.equal(store.calls.reorder.length, 0);
    assert.equal(store.calls.style.length, 0);
  });

  it('Esc cancela o arraste: nada é confirmado no pointerup seguinte e nenhum listener sobra', () => {
    const { win, doc, engine, store } = loadDrag();
    const { kids } = flexRow(doc);
    engine.enable();
    engine.setSelectedElement(kids[1]);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 300, clientY: 25 });
    win.dispatch('keydown', { key: 'Escape' });
    win.dispatch('pointerup', { clientX: 300, clientY: 25 });
    assert.equal(store.calls.reorder.length, 0);
    engine.disable();
    assert.equal(win.count(), 0);
  });

  it('BUG: pressionar Alt no meio do arraste (modo nudge, indicador escondido) ainda confirma a reordenação calculada antes', () => {
    // Causa-raiz: drag-engine.ts:281-346 (modo A) retorna sem zerar candidateTargetIndex; onUp (:493)
    // confirma o reorder do último movimento "modo B". O usuário vê as réguas de nudge e a linha de
    // drop escondida, mas ao soltar o elemento muda de posição e também recebe margens.
    const { win, doc, engine, store } = loadDrag();
    const { kids } = flexRow(doc);
    engine.enable();
    engine.setSelectedElement(kids[1]);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 300, clientY: 25 }); // modo B => candidato = índice 2
    win.dispatch('pointermove', { clientX: 300, clientY: 25, altKey: true }); // modo A (nudge)
    win.dispatch('pointerup', { clientX: 300, clientY: 25, altKey: true });
    assert.equal(store.calls.reorder.length, 0, 'reorder confirmado mesmo estando em modo nudge');
  });

  it('BUG: em flex row-reverse o índice de destino é calculado como se a ordem visual fosse a do DOM', () => {
    // Causa-raiz: drag-engine.ts:456-462 usa `placeAfter ? index+1 : index` sobre a posição visual
    // sem considerar flex-direction: row-reverse / column-reverse / direction: rtl.
    // DOM: A,B,C; visual (row-reverse): C(esq) B A(dir). Arrastar A para a esquerda de C deve
    // deixar A por ÚLTIMO no DOM (índice 2).
    const { win, doc, engine, store } = loadDrag();
    const { parent, kids } = flexRow(doc, { direction: 'row-reverse', order: [220, 110, 0] });
    engine.enable();
    engine.setSelectedElement(kids[0]);
    engine.startDrag(270, 25, {});
    win.dispatch('pointermove', { clientX: 10, clientY: 25 });
    win.dispatch('pointerup', { clientX: 10, clientY: 25 });
    assert.equal(store.calls.reorder.length, 1);
    const [el, p, from, to] = store.calls.reorder[0];
    assert.equal(el, kids[0]);
    assert.equal(p, parent);
    assert.deepEqual([from, to], [0, 2]);
  });

  it('BUG: column-reverse e direction: rtl também invertem a ordem visual em relação ao DOM (e rtl + row-reverse se anulam)', () => {
    // Mesma causa-raiz do row-reverse (drag-engine.ts, índice de destino derivado da posição visual).
    const drag = (computed, rects, grab, to) => {
      const { win, doc, engine, store } = loadDrag();
      const parent = new FakeEl('div', { rect: { top: 0, left: 0, width: 400, height: 400 }, computed });
      const kids = rects.map((r) => new FakeEl('div', { rect: { width: 100, height: 50, ...r } }));
      tree(doc.body, tree(parent, ...kids));
      engine.enable();
      engine.setSelectedElement(kids[0]);
      engine.startDrag(grab[0], grab[1], {});
      win.dispatch('pointermove', { clientX: to[0], clientY: to[1] });
      win.dispatch('pointerup', { clientX: to[0], clientY: to[1] });
      return store.calls.reorder.map((a) => [a[2], a[3]]);
    };
    // DOM A,B,C; column-reverse: C (topo), B, A (base). A para acima de C => A fica por último no DOM.
    assert.deepEqual(
      drag(
        { display: 'flex', flexDirection: 'column-reverse' },
        [{ top: 220, left: 0 }, { top: 110, left: 0 }, { top: 0, left: 0 }],
        [50, 245],
        [50, 10]
      ),
      [[0, 2]]
    );
    // rtl (flex row): C (esq), B, A (dir) igual ao row-reverse.
    assert.deepEqual(
      drag(
        { display: 'flex', flexDirection: 'row', direction: 'rtl' },
        [{ top: 0, left: 220 }, { top: 0, left: 110 }, { top: 0, left: 0 }],
        [270, 25],
        [10, 25]
      ),
      [[0, 2]]
    );
    // rtl + row-reverse = ordem visual igual à do DOM: A (esq) arrastado para a direita de C => [0, 2].
    assert.deepEqual(
      drag(
        { display: 'flex', flexDirection: 'row-reverse', direction: 'rtl' },
        [{ top: 0, left: 0 }, { top: 0, left: 110 }, { top: 0, left: 220 }],
        [50, 25],
        [390, 25]
      ),
      [[0, 2]]
    );
  });

  it('Alt no meio do arraste devolve o opacity inline e, soltando o Alt, o reorder volta a valer', () => {
    const { win, doc, engine, store } = loadDrag();
    const { kids } = flexRow(doc);
    const el = kids[1];
    el.style.opacity = '0.8';
    engine.enable();
    engine.setSelectedElement(el);
    engine.startDrag(160, 25, {});
    win.dispatch('pointermove', { clientX: 300, clientY: 25 });
    assert.equal(el.style.opacity, '0.55');
    win.dispatch('pointermove', { clientX: 300, clientY: 25, altKey: true });
    assert.equal(el.style.opacity, '0.8');
    win.dispatch('pointermove', { clientX: 300, clientY: 25 });
    win.dispatch('pointerup', { clientX: 300, clientY: 25 });
    assert.deepEqual(store.calls.reorder.map((a) => [a[2], a[3]]), [[1, 2]]);
    assert.equal(el.style.opacity, '0.8');
  });

  it('filho direto do <body> nunca inicia arraste', () => {
    const { win, doc, engine, store } = loadDrag();
    const el = new FakeEl('div');
    doc.body.appendChild(el);
    engine.enable();
    engine.setSelectedElement(el);
    engine.startDrag(0, 0, {});
    win.dispatch('pointermove', { clientX: 50, clientY: 50 });
    win.dispatch('pointerup', { clientX: 50, clientY: 50 });
    assert.equal(store.calls.style.length + store.calls.reorder.length, 0);
    assert.equal(win.count('pointermove'), 0);
  });

  it('modo nudge: Shift = pixel exato, sem Shift encaixa em múltiplos de 4', () => {
    const { win, doc, engine, store } = loadDrag();
    const parent = new FakeEl('div', { rect: { top: 0, left: 0, width: 400, height: 400 } });
    const only = new FakeEl('div', { rect: { top: 10, left: 10, width: 100, height: 40 } });
    tree(doc.body, tree(parent, only));
    engine.enable();
    engine.setSelectedElement(only);
    engine.startDrag(0, 0, {});
    win.dispatch('pointermove', { clientX: 13, clientY: 9 });
    const snapped = store.calls.style.filter((c) => c.p === 'marginTop' || c.p === 'marginLeft');
    assert.deepEqual(snapped.map((c) => c.v), ['8px', '12px']); // top: round(9/4)*4=8, left: round(13/4)*4=12
    store.calls.style.length = 0;
    win.dispatch('pointermove', { clientX: 13, clientY: 9, shiftKey: true });
    assert.deepEqual(store.calls.style.map((c) => c.v), ['9px', '13px']);
  });

  it('BUG: régua de distância usa como "irmão acima/abaixo/lateral" um vizinho que NÃO se sobrepõe na projeção', () => {
    // Causa-raiz: drag-engine.ts:575-589 (e análogos 592-640). O desempate `d + 10000` só ORDENA;
    // se o único candidato não sobrepõe o elemento no outro eixo, ele ainda assim vence o container
    // pai (`minTopDist` parte de Infinity). Em grid 2 colunas, o item da linha 2 / coluna 2 mede
    // "distância para irmão acima" até o item da linha 1 / coluna 1 (10px na diagonal) em vez de
    // até o topo do pai (60px).
    const { DragEngine, doc } = loadDrag();
    const parent = new FakeEl('div', { rect: { top: 0, left: 0, width: 220, height: 120 } });
    const topLeft = new FakeEl('div', { rect: { top: 0, left: 0, width: 100, height: 50 } });
    const el = new FakeEl('div', { rect: { top: 60, left: 110, width: 100, height: 50 } });
    tree(doc.body, tree(parent, topLeft, el));
    const m = DragEngine.prototype.calculateDistanceGuides.call({}, el, parent);
    assert.equal(m.topTarget, 'parent');
    assert.equal(m.distTop, 60);
  });

  it('distância ao pai e ao irmão sobreposto (caso feliz)', () => {
    const { DragEngine, doc } = loadDrag();
    const parent = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 300 } });
    const above = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 40 } });
    const el = new FakeEl('div', { rect: { top: 60, left: 20, width: 100, height: 50 } });
    tree(doc.body, tree(parent, above, el));
    const m = DragEngine.prototype.calculateDistanceGuides.call({}, el, parent);
    assert.deepEqual(
      [m.distTop, m.topTarget, m.distBottom, m.bottomTarget, m.distLeft, m.distRight],
      [20, 'sibling', 190, 'parent', 20, 80]
    );
  });
});

/* ------------------------------------------------------------------------------------------
 * GizmoHandles
 * ---------------------------------------------------------------------------------------- */

function loadGizmo() {
  const win = makeWindow();
  const doc = makeDocument();
  const { GizmoHandles } = load(['src-canvas/ui/gizmo-handles.ts'], baseGlobals(win, doc), ['GizmoHandles']);
  const calls = [];
  const store = {
    getDesignFidelity: () => 'snap-to-system',
    recordStyleChange: (el, p, v, o) => calls.push({ p, v, o }),
  };
  const gizmo = new GizmoHandles(new FakeEl('div'), store, () => {});
  return { win, doc, gizmo, calls };
}

describe('GizmoHandles', () => {
  it('BUG: apenas CLICAR na alça de raio (sem mover) grava `overflow: hidden` no elemento', () => {
    // Causa-raiz: gizmo-handles.ts:304-311 aplica e registra overflow:hidden já no mousedown,
    // antes de qualquer movimento. Um clique solto adiciona uma modificação (e recorta sombras/
    // dropdowns) sem nenhum raio alterado.
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 }, computed: { borderRadius: '8px' } });
    el.appendChild(new FakeEl('span'));
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startRadiusDrag(makeEvent({ clientX: 10, clientY: 10 }), 'nw');
    win.dispatch('mouseup', {});
    assert.deepEqual(calls, [], 'clique sem arraste registrou modificações');
  });

  it('BUG (baixa): em "Encaixar no grid" o raio encaixa em pares (10px, 14px...) fora da escala 0/2/4/6/8/12/16/24', () => {
    // Causa-raiz: gizmo-handles.ts:332 `Math.round(nextRadius / 2) * 2`, contrariando o comentário
    // da linha 331 ("degraus clássicos 0, 2, 4, 6, 8, 12, 16, 24, 32") e gerando `rounded-[10px]`.
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 }, computed: { borderRadius: '0px' } });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startRadiusDrag(makeEvent({ clientX: 0, clientY: 0 }), 'nw');
    win.dispatch('mousemove', { clientX: 10, clientY: 10 });
    win.dispatch('mouseup', {});
    const last = calls.filter((c) => c.p === 'borderRadius').at(-1);
    assert.ok(last, 'nenhum borderRadius gravado');
    const steps = new Set([0, 2, 4, 6, 8, 12, 16, 24, 32]);
    assert.ok(steps.has(parseInt(last.v, 10)) || parseInt(last.v, 10) >= 48, `raio ${last.v} fora da escala (${last.o.tailwindIntent})`);
  });

  it('BUG: soltar o Alt no meio do arraste de padding grava intenção simétrica (py-*) mas altera só um lado', () => {
    // Causa-raiz: gizmo-handles.ts:411-413 considera Alt do mousedown (`e.altKey`) para definir
    // isSymmetric/prefix, mas :520 só aplica o lado oposto se `moveEvt.altKey` for verdadeiro.
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', {
      rect: { top: 0, left: 0, width: 200, height: 100 },
      computed: { paddingTop: '8px', paddingBottom: '8px', paddingLeft: '8px', paddingRight: '8px' },
    });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startPaddingDrag(makeEvent({ clientX: 0, clientY: 0, altKey: true }), 'top');
    win.dispatch('mousemove', { clientX: 0, clientY: 8, altKey: false });
    win.dispatch('mouseup', {});
    const intent = calls.at(-1).o.tailwindIntent;
    const props = new Set(calls.map((c) => c.p));
    if (/^py-/.test(intent)) {
      assert.ok(props.has('paddingTop') && props.has('paddingBottom'), `intenção ${intent} mas só gravou ${[...props]}`);
    }
    assert.ok(/^p[tb]-/.test(intent) || (props.has('paddingTop') && props.has('paddingBottom')));
  });

  it('padding: nunca ultrapassa o limite de colapso e encaixa em múltiplos de 4', () => {
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', {
      rect: { top: 0, left: 0, width: 200, height: 100 },
      computed: { paddingTop: '0px', paddingBottom: '0px' },
    });
    const child = new FakeEl('span', { rect: { top: 0, left: 0, width: 50, height: 60 } });
    el.appendChild(child);
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startPaddingDrag(makeEvent({ clientX: 0, clientY: 0 }), 'top');
    win.dispatch('mousemove', { clientX: 0, clientY: 500 });
    win.dispatch('mouseup', {});
    const v = parseInt(calls.at(-1).v, 10);
    assert.ok(v <= 100 - 60, `padding ${v}px colapsa o conteúdo`);
    assert.equal(v % 4, 0);
    assert.equal(win.count(), 0);
  });

  it('padding: soltar o Alt no meio do arraste devolve o lado oposto ao valor inicial (CSS coerente com a intenção)', () => {
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', {
      rect: { top: 0, left: 0, width: 200, height: 100 },
      computed: { paddingTop: '8px', paddingBottom: '8px', paddingLeft: '8px', paddingRight: '8px' },
    });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startPaddingDrag(makeEvent({ clientX: 0, clientY: 0, altKey: true }), 'top');
    win.dispatch('mousemove', { clientX: 0, clientY: 8, altKey: true });
    win.dispatch('mousemove', { clientX: 0, clientY: 8, altKey: false });
    win.dispatch('mouseup', {});
    const lastOf = (prop) => calls.filter((c) => c.p === prop).at(-1);
    assert.equal(lastOf('paddingTop').v, '16px');
    assert.equal(lastOf('paddingBottom').v, '8px', 'lado oposto ficou alterado após soltar o Alt');
    assert.equal(lastOf('paddingTop').o.tailwindIntent, 'pt-4');
  });

  it('BUG: perder o foco da janela (mouseup perdido) no meio do arraste de raio/padding não deixa listeners nem estado preso', () => {
    const { win, doc, gizmo } = loadGizmo();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 } });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startRadiusDrag(makeEvent({ clientX: 0, clientY: 0 }), 'nw');
    assert.equal(gizmo.isDraggingGizmo, true);
    win.dispatch('blur', {});
    assert.equal(gizmo.isDraggingGizmo, false);
    assert.equal(win.count(), 0);
    gizmo.startPaddingDrag(makeEvent({ clientX: 0, clientY: 0 }), 'top');
    win.dispatch('blur', {});
    assert.equal(gizmo.isDraggingGizmo, false);
    assert.equal(win.count(), 0);
  });

  it('BUG: mousemove sem botão pressionado (mouseup perdido) encerra o arraste de padding em vez de continuar editando', () => {
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 } });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    gizmo.startPaddingDrag(makeEvent({ clientX: 0, clientY: 0 }), 'top');
    win.dispatch('mousemove', { clientX: 0, clientY: 20, buttons: 0 });
    assert.deepEqual(calls, []);
    assert.equal(win.count(), 0);
  });

  it('BUG: border-radius "50%" (avatar/pílula) é lido como 50px em vez de 50% do menor lado', () => {
    // Causa-raiz: parseFloat('50%') === 50. Num avatar de 200px o raio real é 100px: as alças
    // ficavam no lugar errado e o arraste partia de 50px (o raio "pulava" ao primeiro movimento).
    const { win, doc, gizmo, calls } = loadGizmo();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 200 }, computed: { borderRadius: '50%' } });
    doc.body.appendChild(el);
    gizmo.setSelectedElement(el);
    // raio 100 (limitado a metade do lado) => inset = min(98, 108) = 98 => left = round(98 - 4.5)
    assert.equal(gizmo.radiusDots.nw.style.left, '94px');
    gizmo.startRadiusDrag(makeEvent({ clientX: 0, clientY: 0 }), 'nw');
    win.dispatch('mousemove', { clientX: 8, clientY: 8 });
    win.dispatch('mouseup', {});
    const v = parseInt(calls.filter((c) => c.p === 'borderRadius').at(-1).v, 10);
    assert.ok(v >= 100, `raio inicial 100px + 8 resultou em ${v}px`);
  });
});

/* ------------------------------------------------------------------------------------------
 * SelectionOverlay (resize)
 * ---------------------------------------------------------------------------------------- */

function loadOverlay(winExtra = {}) {
  const win = makeWindow(winExtra);
  const doc = makeDocument();
  const { SelectionOverlay } = load(
    ['src-canvas/ui/html-escape.ts', 'src-canvas/ui/instance-outlines.ts', 'src-canvas/ui/selection-overlay.ts'],
    {
      ...baseGlobals(win, doc),
      extractComponentStack: () => [],
      detectComponentBehaviors: () => ({ hasBehaviors: false }),
    },
    ['SelectionOverlay']
  );
  const calls = [];
  const store = {
    getDesignFidelity: () => 'snap-to-system',
    getRecordForElement: () => null,
    recordStyleChange: (el, p, v, o) => calls.push({ p, v, o }),
    recordAspectRatioLocked: (el, locked) => calls.push({ lock: locked }),
    recordGridSpan: (...a) => calls.push({ grid: a }),
    recordAnchorCompensation: (...a) => calls.push({ anchor: a }),
    recordAspectRatioLockedCalls: 0,
  };
  const overlay = new SelectionOverlay(new FakeEl('div'), store, () => {}, () => {});
  return { win, doc, overlay, calls };
}

describe('SelectionOverlay resize', () => {
  it('âncora Oeste: ao crescer 40px pela alça "w" a margem esquerda compensa -40 e a largura encaixa em 4px', () => {
    const { win, doc, overlay, calls } = loadOverlay();
    const el = new FakeEl('div', {
      rect: { top: 0, left: 100, width: 200, height: 100 },
      computed: { marginLeft: '10px' },
    });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    overlay.startResizeDrag(makeEvent({ clientX: 100, clientY: 50 }), 'w');
    win.dispatch('mousemove', { clientX: 60, clientY: 50 });
    win.dispatch('mouseup', {});
    assert.equal(calls.find((c) => c.p === 'width').v, '240px');
    assert.equal(calls.find((c) => c.p === 'marginLeft').v, '-30px');
    assert.equal(win.count('mousemove'), 0);
  });

  it('BUG: box-sizing: content-box — a largura gravada é a da caixa de borda e o elemento "pula" por padding+borda', () => {
    // Causa-raiz: selection-overlay.ts:419-420/607. startWidth vem de getBoundingClientRect()
    // (border-box) mas é gravada como CSS `width` sem olhar computed.boxSizing. Com content-box e
    // padding 20px+20px, arrastar +40px resulta em largura visual +80px.
    const { win, doc, overlay, calls } = loadOverlay();
    const el = new FakeEl('div', {
      rect: { top: 0, left: 0, width: 240, height: 100 },
      computed: { boxSizing: 'content-box', paddingLeft: '20px', paddingRight: '20px' },
    });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    overlay.startResizeDrag(makeEvent({ clientX: 240, clientY: 50 }), 'e');
    win.dispatch('mousemove', { clientX: 280, clientY: 50 });
    win.dispatch('mouseup', {});
    const cssWidth = parseFloat(calls.find((c) => c.p === 'width').v);
    assert.equal(cssWidth + 40, 280, `width:${cssWidth}px em content-box resulta em ${cssWidth + 40}px visuais (esperado 280)`);
  });

  it('BUG (baixa): com proporção travada (Shift), o clamp de viewport é aplicado depois e quebra a proporção', () => {
    // Causa-raiz: selection-overlay.ts:547-549. targetW é limitado a innerWidth-16 DEPOIS de
    // targetH ter sido derivado da largura sem limite (:525/:535).
    const { win, doc, overlay, calls } = loadOverlay({ innerWidth: 500 });
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 800, height: 400 } });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    overlay.startResizeDrag(makeEvent({ clientX: 800, clientY: 200 }), 'e');
    win.dispatch('mousemove', { clientX: 1000, clientY: 200, shiftKey: true });
    win.dispatch('mouseup', {});
    const w = parseFloat(calls.filter((c) => c.p === 'width').at(-1).v);
    const h = parseFloat(calls.filter((c) => c.p === 'height').at(-1).v);
    assert.ok(Math.abs(w / h - 2) < 0.1, `proporção ${w}x${h} = ${(w / h).toFixed(2)} (esperado ~2)`);
  });

  it('BUG: Shift segurado só durante o arraste não deixa "proporção travada" persistente no store', () => {
    // Causa-raiz: handleResizeMove chamava recordAspectRatioLocked(el, true) a cada movimento com
    // Shift e nunca voltava a false, mesmo com o toggle desligado e o Shift solto.
    const { win, doc, overlay, calls } = loadOverlay();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 } });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    overlay.startResizeDrag(makeEvent({ clientX: 200, clientY: 50 }), 'e');
    win.dispatch('mousemove', { clientX: 240, clientY: 50, shiftKey: true });
    win.dispatch('mousemove', { clientX: 260, clientY: 50, shiftKey: true });
    win.dispatch('mousemove', { clientX: 280, clientY: 50, shiftKey: false });
    win.dispatch('mouseup', {});
    const locks = calls.filter((c) => 'lock' in c).map((c) => c.lock);
    assert.deepEqual(locks, [true, false], 'grava só quando muda, e termina refletindo o último movimento');
  });

  it('BUG: perder o foco da janela no meio do resize não deixa isResizing/listeners presos', () => {
    const { win, doc, overlay } = loadOverlay();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 200, height: 100 } });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    const before = win.count();
    overlay.startResizeDrag(makeEvent({ clientX: 200, clientY: 50 }), 'e');
    assert.equal(overlay.isResizing, true);
    win.dispatch('blur', {});
    assert.equal(overlay.isResizing, false);
    assert.equal(win.count(), before);
  });

  it('largura/altura nunca ficam abaixo de 16px e dividir pela proporção com altura 0 não gera NaN', () => {
    const { win, doc, overlay, calls } = loadOverlay();
    const el = new FakeEl('div', { rect: { top: 0, left: 0, width: 100, height: 0 } });
    doc.body.appendChild(el);
    overlay.setSelectedElement(el);
    overlay.startResizeDrag(makeEvent({ clientX: 100, clientY: 0 }), 'se');
    win.dispatch('mousemove', { clientX: -500, clientY: -500, shiftKey: true });
    win.dispatch('mouseup', {});
    for (const c of calls.filter((x) => x.p === 'width' || x.p === 'height')) {
      const v = parseFloat(c.v);
      assert.ok(Number.isFinite(v) && v >= 16, `${c.p}=${c.v}`);
    }
  });
});

/* ------------------------------------------------------------------------------------------
 * LayersDrawer
 * ---------------------------------------------------------------------------------------- */

function loadLayers({ stack = () => [] } = {}) {
  const win = makeWindow();
  const doc = makeDocument();
  const { LayersDrawer } = load(
    ['src-canvas/ui/html-escape.ts', 'src-canvas/ui/layers-drawer.ts'],
    {
      ...baseGlobals(win, doc),
      extractComponentStack: (el) => stack(el),
      SelectionEngine: class {},
    },
    ['LayersDrawer']
  );
  const sel = { primary: null, all: [] };
  const selectionEngine = {
    isElementSelected: (el) => sel.all.includes(el),
    getSelectedElement: () => sel.primary,
    getSelectedElements: () => [...sel.all],
    selectElementProgrammatically: (el, multi) => {
      sel.primary = el;
      sel.all = [el];
    },
  };
  const toasts = [];
  const drawer = new LayersDrawer(new FakeEl('div'), selectionEngine, {}, { onToast: (m) => toasts.push(m) });
  const click = (el, action, extra = {}) => {
    const row = drawer.elementToItemMap.get(el);
    const target = {
      closest: () => (action ? { dataset: { action } } : null),
    };
    row.listeners.click[0](makeEvent({ target, ...extra }));
  };
  return { doc, drawer, sel, click, toasts };
}

describe('LayersDrawer', () => {
  it('rótulos com HTML hostil (id/classe/displayName) são escapados no innerHTML da linha', () => {
    const { doc, drawer } = loadLayers({
      stack: () => [{ componentName: '<b onclick=x>Comp</b>', atomicRole: 'molecule' }],
    });
    const evil = new FakeEl('div', { id: 'x"><img src=x onerror=alert(1)>', classes: ['a"b', "c'd"] });
    tree(doc.body, evil);
    drawer.open();
    const html = drawer.elementToItemMap.get(evil).innerHTML;
    assert.ok(!/<img/i.test(html), html);
    assert.ok(!/<b onclick/i.test(html), html);
    assert.ok(!/title="[^"]*"[^>]*onerror/i.test(html));
  });

  it('BUG: recolher o ancestral do elemento selecionado é desfeito na hora (não dá para recolher o galho ativo)', () => {
    // Causa-raiz: layers-drawer.ts:357 — todo refreshTree() termina em syncSelection(), e
    // syncSelection (:371-384) re-expande qualquer ancestral recolhido do primário e refaz a árvore.
    // O clique no caret (:269-277) recolhe e dispara refreshTree() => o galho reabre sozinho.
    const { doc, drawer, sel, click } = loadLayers();
    const section = new FakeEl('section');
    const box = new FakeEl('div');
    const leaf = new FakeEl('p');
    tree(doc.body, tree(section, tree(box, leaf)));
    sel.primary = leaf;
    sel.all = [leaf];
    drawer.open();
    click(box, 'toggle-collapse');
    assert.equal(drawer.collapsedNodes.has(box), true, 'o ancestral recolhido foi expandido de volta');
  });

  it('recolher um galho SEM seleção dentro fica recolhido e some da árvore renderizada', () => {
    const { doc, drawer, click } = loadLayers();
    const box = new FakeEl('div');
    const leaf = new FakeEl('p');
    tree(doc.body, tree(box, leaf));
    drawer.open();
    assert.ok(drawer.elementToItemMap.has(leaf));
    click(box, 'toggle-collapse');
    assert.equal(drawer.collapsedNodes.has(box), true);
    assert.equal(drawer.elementToItemMap.has(leaf), false);
  });

  it('BUG: a busca não encontra descendentes de um nó recolhido', () => {
    // Causa-raiz: layers-drawer.ts:322 só desce nos filhos se !isCollapsed; logo childMatchedAny
    // fica false e :335 descarta o ancestral que não casa com a busca. O resultado diz
    // "Nenhuma camada encontrada" mesmo existindo um <button> na página.
    const { doc, drawer } = loadLayers();
    const ul = new FakeEl('ul');
    const li = new FakeEl('li');
    const button = new FakeEl('button');
    tree(doc.body, tree(ul, tree(li, button)));
    drawer.open();
    drawer.collapsedNodes.add(ul);
    drawer.searchQuery = 'button';
    drawer.refreshTree();
    assert.equal(drawer.elementToItemMap.has(button), true, 'button existente não aparece na busca');
  });

  it('busca: ancestral é mantido quando um descendente (expandido) casa', () => {
    const { doc, drawer } = loadLayers();
    const ul = new FakeEl('ul');
    const button = new FakeEl('button');
    tree(doc.body, tree(ul, button));
    drawer.open();
    drawer.searchQuery = 'button';
    drawer.refreshTree();
    assert.equal(drawer.elementToItemMap.has(ul), true);
    assert.equal(drawer.elementToItemMap.has(button), true);
  });

  it('camada travada não é selecionada pelo painel e mostra aviso; destravar restaura', () => {
    const { doc, drawer, sel, click, toasts } = loadLayers();
    const el = new FakeEl('div');
    tree(doc.body, el);
    drawer.open();
    click(el, 'toggle-lock');
    assert.equal(el.hasAttribute('data-ajeito-ignore'), true);
    click(el, null);
    assert.equal(sel.primary, null);
    assert.equal(toasts.length, 1);
    click(el, 'toggle-lock');
    assert.equal(el.hasAttribute('data-ajeito-ignore'), false);
    click(el, null);
    assert.equal(sel.primary, el);
  });

  it('ocultar/mostrar restaura o display inline anterior', () => {
    const { doc, drawer, click } = loadLayers();
    const el = new FakeEl('div');
    el.style.display = 'flex';
    tree(doc.body, el);
    drawer.open();
    click(el, 'toggle-visibility');
    assert.equal(el.style.display, 'none');
    click(el, 'toggle-visibility');
    assert.equal(el.style.display, 'flex');
  });

  it('SCRIPT/STYLE/#ajeito-root não entram na árvore e a indentação é limitada', () => {
    const { doc, drawer } = loadLayers();
    const script = new FakeEl('script');
    const root = new FakeEl('div', { id: 'ajeito-root' });
    let deepest = new FakeEl('div');
    const top = deepest;
    for (let i = 0; i < 20; i++) {
      const n = new FakeEl('div');
      deepest.appendChild(n);
      deepest = n;
    }
    tree(doc.body, script, root, top);
    drawer.open();
    assert.equal(drawer.elementToItemMap.has(script), false);
    assert.equal(drawer.elementToItemMap.has(root), false);
    assert.ok(parseInt(drawer.elementToItemMap.get(deepest).style.paddingLeft, 10) <= 136);
  });
});

/* ------------------------------------------------------------------------------------------
 * TopBarBridge
 * ---------------------------------------------------------------------------------------- */

function loadTopbar({ fetchImpl, clipboard } = {}) {
  const win = makeWindow();
  const doc = makeDocument();
  const timers = [];
  const written = [];
  const { TopBarBridge } = load(
    ['src-canvas/ui/topbar-bridge.ts'],
    {
      ...baseGlobals(win, doc),
      SessionStore: class {},
      fetch: fetchImpl || (async () => ({ ok: true, status: 200 })),
      navigator: { clipboard: clipboard || { writeText: async (t) => written.push(t) } },
      AbortController,
      setTimeout: (fn, delay) => {
        const t = { fn, delay, cleared: false };
        timers.push(t);
        return t;
      },
      clearTimeout: (t) => {
        if (t) t.cleared = true;
      },
    },
    ['TopBarBridge']
  );
  const state = { mods: 1, undo: true, notes: '' };
  const changeCbs = [];
  const storeCalls = [];
  const store = {
    isEditMode: () => true,
    setEditMode: () => {},
    getModificationCount: () => state.mods,
    getDesignFidelity: () => 'snap-to-system',
    canUndo: () => state.undo,
    canRedo: () => false,
    getUserNotes: () => state.notes,
    setUserNotes: (n) => (state.notes = n),
    onChange: (cb) => changeCbs.push(cb),
    buildPayload: () => ({ modifications: state.mods ? [{ id: 1 }] : [] }),
    clearLocalStorage: () => storeCalls.push('clearLocalStorage'),
    markPayloadSent: () => storeCalls.push('markPayloadSent'),
    countContrastAlerts: () => state.contrastFails || 0,
    clearSession: () => storeCalls.push('clearSession'),
  };
  const toasts = [];
  const cleared = [];
  const accepted = [];
  const bar = new TopBarBridge(
    new FakeEl('div'),
    store,
    {
      onToggleEditMode: () => {},
      onSelectParent: () => {},
      onUndo: () => {},
      onRedo: () => {},
      onClearSession: () => cleared.push(1),
      onToast: (m, v) => toasts.push([m, v]),
      onApplyAccepted: (p, d) => accepted.push([p, d]),
    },
    4747
  );
  const pending = () => timers.filter((t) => !t.cleared);
  const click = (sel) => bar.barEl.querySelector(sel).listeners.click[0]();
  return { bar, doc, state, toasts, cleared, written, timers, pending, storeCalls, click, accepted, TopBarBridge };
}

describe('TopBarBridge', () => {
  it('sem modificações: avisa e NÃO chama fetch', async () => {
    let fetched = 0;
    const t = loadTopbar({ fetchImpl: async () => (fetched++, { ok: true }) });
    t.state.mods = 0;
    await t.bar.submitPayloadToAgent();
    assert.equal(fetched, 0);
    assert.equal(t.toasts[0][1], 'warning');
  });

  it('servidor offline: copia o payload para a área de transferência e libera novo envio', async () => {
    let fetched = 0;
    const t = loadTopbar({
      fetchImpl: async () => {
        fetched++;
        throw new Error('ECONNREFUSED');
      },
    });
    await t.bar.submitPayloadToAgent();
    assert.equal(t.written.length, 1);
    assert.match(t.written[0], /```json/);
    assert.equal(t.bar.isSubmitting, false);
    await t.bar.submitPayloadToAgent();
    assert.equal(fetched, 2);
  });

  it('sucesso: toast de sucesso, esquece o que foi enviado (markPayloadSent) e libera o botão', async () => {
    const t = loadTopbar();
    await t.bar.submitPayloadToAgent();
    assert.ok(t.toasts.some(([m, v]) => v === 'success' && /Enviado/.test(m)));
    assert.deepEqual(t.storeCalls, ['markPayloadSent']);
    assert.equal(t.bar.isSubmitting, false);
  });

  const applyResponse = (body) => async () => ({ ok: true, status: 200, json: async () => body });

  it('deliveredToListeners > 0: sucesso "Enviado ao agente" e esquece o que foi enviado', async () => {
    const t = loadTopbar({ fetchImpl: applyResponse({ ok: true, deliveredToListeners: 2 }) });
    await t.bar.submitPayloadToAgent();
    assert.ok(t.toasts.some(([m, v]) => v === 'success' && /^Enviado ao agente · 1 elemento$/.test(m)));
    assert.deepEqual(t.storeCalls, ['markPayloadSent']);
    assert.equal(t.written.length, 0, 'não deve copiar quando o agente recebeu');
  });

  it('deliveredToListeners === 0: NÃO diz "Enviado", copia o payload, avisa e mantém o localStorage', async () => {
    const t = loadTopbar({ fetchImpl: applyResponse({ ok: true, deliveredToListeners: 0, savedToFile: '/x' }) });
    t.bar.setSSEStatus(true);
    await t.bar.submitPayloadToAgent();
    assert.equal(t.toasts.some(([m]) => /Enviado/.test(m)), false, 'não pode mostrar "Enviado" sem agente escutando');
    assert.ok(t.toasts.some(([m, v]) => v === 'warning' && /Nenhum agente escutando/.test(m) && /fila/.test(m)));
    assert.equal(t.written.length, 1);
    assert.match(t.written[0], /```json/);
    assert.deepEqual(t.storeCalls, [], 'localStorage deve ser preservado');
    assert.equal(t.bar.isSubmitting, false);
    // A resposta já prova que ninguém escuta: o selo fica âmbar
    assert.match(t.bar.barEl.innerHTML, /ajeito-sse-pill--idle/);
    assert.match(t.bar.barEl.innerHTML, /agente fora de escuta/);
  });

  it('deliveredToListeners === 0 sem área de transferência: aviso de fila (warning), sem "Enviado"', async () => {
    const t = loadTopbar({
      fetchImpl: applyResponse({ ok: true, deliveredToListeners: 0 }),
      clipboard: {
        writeText: async () => {
          throw new Error('negado');
        },
      },
    });
    const createEl = t.doc.createElement;
    t.doc.createElement = (tag) => Object.assign(createEl(tag), { select() {} });
    t.doc.execCommand = () => false;
    await t.bar.submitPayloadToAgent();
    assert.equal(t.toasts.some(([m]) => /Enviado/.test(m)), false);
    assert.ok(t.toasts.some(([m, v]) => v === 'warning' && /Nenhum agente escutando/.test(m)));
    assert.deepEqual(t.storeCalls, []);
  });

  it('servidor antigo (sem deliveredToListeners) ou corpo ilegível: mantém o sucesso de antes', async () => {
    const old = loadTopbar({ fetchImpl: applyResponse({ ok: true }) });
    await old.bar.submitPayloadToAgent();
    assert.ok(old.toasts.some(([m, v]) => v === 'success' && /Enviado/.test(m)));
    assert.deepEqual(old.storeCalls, ['markPayloadSent']);

    const broken = loadTopbar({
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token');
        },
      }),
    });
    await broken.bar.submitPayloadToAgent();
    assert.ok(broken.toasts.some(([m, v]) => v === 'success' && /Enviado/.test(m)));
    assert.deepEqual(broken.storeCalls, ['markPayloadSent']);
  });

  it('overlay de aplicando: onApplyAccepted abre na entrega (>0, servidor antigo) e na fila (0), nunca offline', async () => {
    const delivered = loadTopbar({ fetchImpl: applyResponse({ ok: true, deliveredToListeners: 2 }) });
    await delivered.bar.submitPayloadToAgent();
    assert.equal(delivered.accepted.length, 1);
    assert.equal(delivered.accepted[0][1], 2);
    assert.deepEqual(delivered.accepted[0][0].modifications, [{ id: 1 }], 'recebe o payload enviado (para o plano)');

    const queued = loadTopbar({ fetchImpl: applyResponse({ ok: true, deliveredToListeners: 0 }) });
    await queued.bar.submitPayloadToAgent();
    assert.deepEqual(queued.accepted.map(([, d]) => d), [0]);

    const old = loadTopbar({ fetchImpl: applyResponse({ ok: true }) });
    await old.bar.submitPayloadToAgent();
    assert.deepEqual(old.accepted.map(([, d]) => d), [undefined]);

    const offline = loadTopbar({ fetchImpl: async () => { throw new Error('ECONNREFUSED'); } });
    await offline.bar.submitPayloadToAgent();
    assert.equal(offline.accepted.length, 0, 'offline (área de transferência) não trava a tela');
    const httpError = loadTopbar({ fetchImpl: async () => ({ ok: false, status: 400 }) });
    await httpError.bar.submitPayloadToAgent();
    assert.equal(httpError.accepted.length, 0);
  });

  it('tela travada (setApplyLocked): Ajeitar código desabilitado e clique não envia', async () => {
    let fetched = 0;
    const t = loadTopbar({ fetchImpl: async () => (fetched++, { ok: true }) });
    t.bar.setApplyLocked(true);
    assert.equal(t.bar.isApplyLocked(), true);
    assert.match(t.bar.barEl.innerHTML, /id="ajeito-btn-apply"\s+disabled/);
    assert.match(t.bar.barEl.innerHTML, /aguarde o agente terminar de aplicar/);
    await t.bar.submitPayloadToAgent();
    assert.equal(fetched, 0);
    t.bar.setApplyLocked(false);
    assert.doesNotMatch(t.bar.barEl.innerHTML, /id="ajeito-btn-apply"\s+disabled/);
    await t.bar.submitPayloadToAgent();
    assert.equal(fetched, 1);
  });

  it('erro HTTP do /apply cai no fallback offline (copia) sem limpar o localStorage', async () => {
    const t = loadTopbar({ fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ ok: false }) }) });
    await t.bar.submitPayloadToAgent();
    assert.equal(t.written.length, 1);
    assert.ok(t.toasts.some(([m, v]) => v === 'warning' && /Servidor offline/.test(m)));
    assert.deepEqual(t.storeCalls, []);
  });

  it('selo de status: servidor desconectado / conectado (desconhecido) / agente escutando / fora de escuta', () => {
    const t = loadTopbar();
    const brand = () => t.bar.barEl.querySelector('#ajeito-sse-status');
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · servidor desconectado');

    t.bar.setSSEStatus(true);
    // Servidor antigo nunca envia `agent-listening`: rótulo neutro, sem âmbar
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · conectado ao servidor');
    assert.equal(brand().classList.contains('ajeito-sse-pill--connected'), true);
    assert.equal(brand().classList.contains('ajeito-sse-pill--idle'), false);

    t.bar.setAgentListeners(1);
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · agente escutando');
    assert.equal(brand().getAttribute('aria-label'), 'Ajeito · agente escutando');
    assert.equal(brand().classList.contains('ajeito-sse-pill--idle'), false);

    t.bar.setAgentListeners(0);
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · agente fora de escuta (peça no chat)');
    assert.equal(brand().classList.contains('ajeito-sse-pill--idle'), true);
    assert.equal(brand().getAttribute('title'), 'Ajeito · agente fora de escuta (peça no chat)');

    t.bar.render();
    assert.match(t.bar.barEl.innerHTML, /ajeito-sse-pill--connected\s+ajeito-sse-pill--idle/);

    // Queda do SSE descarta a contagem (o servidor reenvia ao reconectar)
    t.bar.setSSEStatus(false);
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · servidor desconectado');
    assert.equal(brand().classList.contains('ajeito-sse-pill--idle'), false);
    t.bar.setSSEStatus(true);
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · conectado ao servidor');

    // Valores inválidos viram "desconhecido"
    t.bar.setAgentListeners(-1);
    assert.equal(t.bar.getBrandLabel(), 'Ajeito · conectado ao servidor');
  });

  it('alerta de contraste cita quantos elementos falharam (singular/plural) e some sem falhas', async () => {
    const t = loadTopbar();
    const contrastToasts = () => t.toasts.filter(([m]) => /Contraste abaixo do WCAG AA/.test(m));

    t.state.contrastFails = 0;
    await t.bar.submitPayloadToAgent();
    assert.equal(contrastToasts().length, 0);

    t.state.contrastFails = 1;
    await t.bar.submitPayloadToAgent();
    assert.equal(contrastToasts().at(-1)[0], 'Contraste abaixo do WCAG AA em 1 elemento. O agente recebe o alerta.');
    assert.equal(contrastToasts().at(-1)[1], 'warning');

    t.state.contrastFails = 2;
    await t.bar.submitPayloadToAgent();
    assert.equal(contrastToasts().at(-1)[0], 'Contraste abaixo do WCAG AA em 2 elementos. O agente recebe o alerta.');
  });

  it('envio concorrente é ignorado enquanto um está em andamento', async () => {
    let fetched = 0;
    let release;
    const gate = new Promise((r) => (release = r));
    const t = loadTopbar({ fetchImpl: async () => (fetched++, await gate, { ok: true }) });
    const first = t.bar.submitPayloadToAgent();
    await t.bar.submitPayloadToAgent();
    release();
    await first;
    assert.equal(fetched, 1);
  });

  it('descartar exige 2º clique em 3s; o timer desarma e o clique tardio só rearma', () => {
    const t = loadTopbar();
    t.click('#ajeito-btn-clear'); // arma
    assert.equal(t.cleared.length, 0);
    assert.equal(t.pending()[0].delay, 3000);
    t.click('#ajeito-btn-clear'); // confirma
    assert.equal(t.cleared.length, 1);
    assert.equal(t.pending().length, 0, 'timer de confirmação ficou pendente após confirmar');

    t.click('#ajeito-btn-clear'); // arma de novo
    const timer = t.pending()[0];
    timer.cleared = true;
    timer.fn(); // 3s depois: desarma
    t.click('#ajeito-btn-clear'); // tardio: deve apenas rearmar
    assert.equal(t.cleared.length, 1);
  });

  it('escapeAttr neutraliza aspas, & e < do texto da nota', () => {
    const { TopBarBridge } = loadTopbar();
    const out = TopBarBridge.prototype.escapeAttr.call({}, `"><script>alert('x')</script>&`);
    assert.ok(!/["<]/.test(out), out);
    assert.ok(!out.includes("'"));
  });
});
