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
      'src-canvas/core/drag-input.ts',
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
    win.dispatch('pointerdown', { pointerId: 1, clientX: 20, clientY: 20, target: el });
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
