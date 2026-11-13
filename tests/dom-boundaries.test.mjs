/**
 * Ajeito — Fronteiras do DOM da app: Shadow DOM aberto e <iframe> (src-canvas/core/dom-boundaries.ts)
 * e a integração no SelectionEngine real (fontes TS transformados pelo bundler, DOM falso).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import { transformModuleCode } from '../scripts/ajeito-bundler.mjs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

async function loadTs(rel) {
  const js = module.stripTypeScriptTypes(read(rel));
  return import(`data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`);
}

const B = await loadTs('src-canvas/core/dom-boundaries.ts');

// ---------------------------------------------------------------------------
// DOM falso mínimo com shadow roots e geometria
// ---------------------------------------------------------------------------
class El {
  constructor(tag, { id = '', rect = null, attrs = {} } = {}) {
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.children = [];
    this.parentElement = null;
    this._root = null; // nó raiz (document ou shadow root)
    this.shadowRoot = null;
    this.attrs = { ...attrs };
    this.rect = rect || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    this.classList = { contains: () => false };
  }
  append(child) {
    child.parentElement = this;
    this.children.push(child);
    child.setRoot(this._root);
    return child;
  }
  setRoot(root) {
    this._root = root;
    for (const c of this.children) c.setRoot(root);
  }
  getRootNode() {
    return this._root;
  }
  attachShadow() {
    const host = this;
    const root = {
      nodeType: 11,
      host,
      children: [],
      hit: null,
      append(child) {
        child.parentElement = null; // topo da shadow root: parentElement é null no DOM real
        root.children.push(child);
        child.setRoot(root);
        return child;
      },
      elementFromPoint() {
        return root.hit;
      },
    };
    this.shadowRoot = root;
    return root;
  }
  hasAttribute(n) {
    return n in this.attrs || (n === 'id' && this.id);
  }
  getAttribute(n) {
    return n in this.attrs ? this.attrs[n] : null;
  }
  matches(sel) {
    return sel.split(',').some((s) => {
      s = s.trim();
      if (s.startsWith('#')) return this.id === s.slice(1);
      if (s.startsWith('[') && s.endsWith(']')) return s.slice(1, -1) in this.attrs;
      return this.tagName === s.toUpperCase();
    });
  }
  closest(sel) {
    let c = this;
    while (c) {
      if (c.matches(sel)) return c;
      c = c.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  getBoundingClientRect() {
    return this.rect;
  }
  get contentDocument() {
    return this.attrs['data-same-origin'] !== undefined ? {} : null;
  }
}

const rect = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h });

function makeDoc() {
  const doc = { nodeType: 9, hit: null, elementFromPoint: () => doc.hit };
  const body = new El('body');
  body._root = doc;
  doc.body = body;
  return { doc, body };
}

describe('dom-boundaries — Shadow DOM aberto', () => {
  it('deepElementFromPoint desce pela shadow root (equivale a composedPath()[0])', () => {
    const { doc, body } = makeDoc();
    const host = body.append(new El('my-card'));
    const root = host.attachShadow({ mode: 'open' });
    const inner = root.append(new El('button'));
    doc.hit = host; // retargeting: o documento só enxerga o host
    root.hit = inner;
    assert.equal(B.deepElementFromPoint(doc, 5, 5), inner);
  });

  it('não desce em host opaco (#ajeito-root) nem em shadow root fechada', () => {
    const { doc, body } = makeDoc();
    const ajeito = body.append(new El('div', { id: 'ajeito-root' }));
    const r = ajeito.attachShadow();
    r.hit = r.append(new El('button'));
    doc.hit = ajeito;
    assert.equal(B.deepElementFromPoint(doc, 1, 1, (el) => el.id === 'ajeito-root'), ajeito);

    const closedHost = body.append(new El('x-closed')); // shadowRoot null = fechada
    doc.hit = closedHost;
    assert.equal(B.deepElementFromPoint(doc, 1, 1), closedHost);
  });

  it('composedParentElement atravessa do topo da shadow root para o host', () => {
    const { body } = makeDoc();
    const host = body.append(new El('my-card'));
    const top = host.attachShadow().append(new El('div'));
    const leaf = top.append(new El('span'));
    assert.equal(B.composedParentElement(leaf), top);
    assert.equal(B.composedParentElement(top), host);
    assert.equal(B.composedParentElement(host), body);
    assert.equal(B.composedParentElement(null), null);
  });

  it('composedClosest enxerga data-ajeito-ignore num host externo', () => {
    const { body } = makeDoc();
    const locked = body.append(new El('section', { attrs: { 'data-ajeito-ignore': '' } }));
    const host = locked.append(new El('my-card'));
    const leaf = host.attachShadow().append(new El('p'));
    assert.equal(leaf.closest('[data-ajeito-ignore]'), null, 'closest nativo para na fronteira');
    assert.equal(B.composedClosest(leaf, '[data-ajeito-ignore]'), locked);
  });

  it('getShadowHostChain e describeSelectionBoundary (shadow-dom) com hosts aninhados', () => {
    const { body } = makeDoc();
    const outer = body.append(new El('app-shell'));
    const inner = outer.attachShadow().append(new El('app-card'));
    const leaf = inner.attachShadow().append(new El('h2'));
    assert.deepEqual(B.getShadowHostChain(leaf), [outer, inner]);
    assert.equal(B.isInsideShadowRoot(leaf), true);
    assert.equal(B.isInsideShadowRoot(outer), false);
    const ctx = B.describeSelectionBoundary(leaf, (h) => h.tagName.toLowerCase());
    assert.equal(ctx.kind, 'shadow-dom');
    assert.equal(ctx.contentEditable, true);
    assert.deepEqual(ctx.shadowHostSelectors, ['app-shell', 'app-card']);
    assert.match(ctx.warning, /Shadow DOM/);
    assert.equal(B.describeSelectionBoundary(outer), null, 'elemento comum: sem boundaryContext');
  });
});

describe('dom-boundaries — iframe como caixa opaca', () => {
  it('findIframeAtPoint acha o iframe atrás do ponto (pointer-events: none) dentro do candidato', () => {
    const { body } = makeDoc();
    const wrap = body.append(new El('div', { rect: rect(0, 0, 500, 500) }));
    const frame = wrap.append(new El('iframe', { rect: rect(100, 100, 200, 150) }));
    assert.equal(B.findIframeAtPoint(wrap, 150, 150), frame);
    assert.equal(B.findIframeAtPoint(wrap, 10, 10), null, 'fora da caixa do frame');
    assert.equal(B.findIframeAtPoint(frame, 1, 1), frame, 'o próprio iframe');
    assert.equal(B.findIframeAtPoint(null, 1, 1), null);
  });

  it('describeSelectionBoundary(iframe): conteúdo não editável, origem e src', () => {
    const same = new El('iframe', { attrs: { src: '/embed.html', 'data-same-origin': '' } });
    const cross = new El('iframe', { attrs: { src: 'https://youtube.com/embed/x' } });
    const a = B.describeSelectionBoundary(same);
    const b = B.describeSelectionBoundary(cross);
    assert.equal(a.kind, 'iframe');
    assert.equal(a.contentEditable, false);
    assert.equal(a.sameOrigin, true);
    assert.equal(a.iframeSrc, '/embed.html');
    assert.equal(b.sameOrigin, false);
    assert.match(a.warning, /conteúdo interno não é editável/);
  });

  it('setIframeHitTesting injeta e remove o <style> (idempotente)', () => {
    const nodes = new Map();
    const head = { appendChild: (n) => nodes.set(n.id, n) };
    const doc = {
      head,
      getElementById: (id) => nodes.get(id) || null,
      createElement: () => {
        const n = { attrs: {}, setAttribute(k, v) { n.attrs[k] = v; }, remove() { nodes.delete(n.id); } };
        return n;
      },
    };
    B.setIframeHitTesting(doc, true);
    B.setIframeHitTesting(doc, true);
    assert.equal(nodes.size, 1);
    const style = nodes.get(B.IFRAME_HIT_STYLE_ID);
    assert.match(style.textContent, /iframe \{ pointer-events: none !important; \}/);
    assert.ok('data-ajeito-ignore' in style.attrs);
    B.setIframeHitTesting(doc, false);
    assert.equal(nodes.size, 0);
    B.setIframeHitTesting(undefined, true); // sem documento: não lança
  });
});

// ---------------------------------------------------------------------------
// Integração: SelectionEngine real resolve alvo em shadow DOM e iframe
// ---------------------------------------------------------------------------
describe('SelectionEngine real — shadow DOM e iframe', () => {
  function loadEngine(doc, win) {
    const files = [
      'src-canvas/core/event-shield.ts',
      'src-canvas/core/pointer-gesture.ts',
      'src-canvas/core/dom-boundaries.ts',
      'src-canvas/core/selection-engine.ts',
    ];
    const code = files.map((f) => transformModuleCode(read(f), f)).join('\n\n');
    const factory = new Function(
      'window',
      'document',
      'HTMLElement',
      'SVGElement',
      'findParentReactComponent',
      'findChildReactComponent',
      'getReactComponentHierarchy',
      `${code}\nreturn { SelectionEngine };`
    );
    return factory(win, doc, El, class SVGStub {}, () => null, () => null, () => []).SelectionEngine;
  }

  function setup() {
    const { doc, body } = makeDoc();
    body.rect = rect(0, 0, 1000, 1000);
    doc.documentElement = new El('html');
    const heads = [];
    doc.head = { appendChild: (n) => heads.push(n) };
    doc.getElementById = (id) => heads.find((n) => n.id === id) || null;
    doc.createElement = (tag) => {
      const n = new El(tag);
      n.setAttribute = (k, v) => (n.attrs[k] = v);
      n.remove = () => heads.splice(heads.indexOf(n), 1);
      return n;
    };
    doc.querySelector = (sel) => body.querySelectorAll(sel)[0] || null;
    const listeners = new Map();
    const win = {
      addEventListener: (t, fn) => listeners.set(t, fn),
      removeEventListener: (t) => listeners.delete(t),
    };
    const selected = [];
    const SelectionEngine = loadEngine(doc, win);
    const engine = new SelectionEngine({
      onHoverChange: () => {},
      onSelectChange: (el) => selected.push(el),
      onDoubleClickInlineEdit: () => {},
    });
    const press = (x, y) =>
      listeners.get('pointerdown')({
        button: 0,
        clientX: x,
        clientY: y,
        shiftKey: false,
        altKey: false,
        preventDefault() {},
        stopPropagation() {},
        composedPath: () => [],
        target: doc.hit,
      });
    return { doc, body, engine, selected, press, heads };
  }

  it('clique num botão de web component (shadow aberto) seleciona o botão, e Shift+Enter sobe ao host', () => {
    const { doc, body, engine, selected, press } = setup();
    const host = body.append(new El('my-card', { rect: rect(0, 0, 300, 300) }));
    const root = host.attachShadow();
    const btn = root.append(new El('button', { rect: rect(10, 10, 80, 30) }));
    doc.hit = host;
    root.hit = btn;
    engine.enable();
    press(20, 20);
    assert.equal(selected.at(-1), btn, 'alvo real dentro da shadow root');
    assert.equal(engine.selectParentElement(), host, 'o pai composto do topo da shadow root é o host');
    engine.disable();
  });

  it('modo edição desliga o hit-testing dos iframes e um clique sobre o frame seleciona o <iframe>', () => {
    const { doc, body, engine, selected, press, heads } = setup();
    const wrap = body.append(new El('div', { rect: rect(0, 0, 600, 600) }));
    const frame = wrap.append(new El('iframe', { rect: rect(50, 50, 300, 200) }));
    doc.hit = wrap; // com pointer-events: none o ponto cai no container atrás do frame
    engine.enable();
    assert.ok(heads.some((n) => n.id === 'ajeito-iframe-hit-testing'), 'style injetado no enable');
    press(100, 100);
    assert.equal(selected.at(-1), frame);
    engine.disable();
    assert.ok(!heads.some((n) => n.id === 'ajeito-iframe-hit-testing'), 'style removido no disable');
  });

  it('iframe dentro de camada travada (data-ajeito-ignore) não é selecionado', () => {
    const { doc, body, engine, selected, press } = setup();
    const locked = body.append(new El('div', { rect: rect(0, 0, 600, 600), attrs: { 'data-ajeito-ignore': '' } }));
    locked.append(new El('iframe', { rect: rect(50, 50, 300, 200) }));
    doc.hit = locked;
    engine.enable();
    press(100, 100);
    assert.equal(selected.length, 0);
    engine.disable();
  });
});

describe('payload / HUD — fronteira anotada no registro e avisada no index', () => {
  const indexTs = read('src-canvas/index.ts');
  const recordsTs = read('src-canvas/core/session-store/records.ts');
  const schemaTs = read('src-canvas/types/schema.ts');
  const bundle = read('scripts/ajeito-canvas.js');

  it('boundaryContext é opcional no schema e gravado por setBoundaryContext', () => {
    assert.match(schemaTs, /boundaryContext\?: SelectionBoundaryContext/);
    assert.match(recordsTs, /public setBoundaryContext\(el: HTMLElement, ctx: SelectionBoundaryContext \| null\)/);
  });

  it('onSelectChange chama notifySelectionBoundary (toast + console.info) no fonte e no bundle', () => {
    for (const text of [indexTs, bundle]) {
      assert.match(text, /this\.notifySelectionBoundary\(el\)/);
      assert.match(text, /this\.store\.setBoundaryContext\(el, boundary\)/);
      assert.match(text, /showToast\(boundary\.warning/);
    }
  });
});
