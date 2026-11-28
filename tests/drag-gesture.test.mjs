/**
 * Ajeito — Regressão: "drag and drop não funciona"
 *
 * Causa raiz (B1): SelectionEngine.handlePointerDown chama preventDefault() em todo pointerdown válido.
 * Pelo spec de Pointer Events, cancelar o pointerdown suprime os eventos de compatibilidade
 * mousedown/mouseup do mesmo ponteiro. O DragEngine só ouvia `mousedown` => o arraste nunca iniciava.
 *
 * Outros defeitos cobertos aqui:
 *  - B2: apertar sobre o selecionado (ou filho) promovia ao pai NO PRESS, antes de saber se era arraste.
 *        Correto (estilo Figma): só um clique (movimento < 6px) promove; arrastar >= 6px move o selecionado.
 *  - B3: arrastar em contenteditable (seleção de texto na edição inline) fazia nudge/reorder.
 *  - B6: listeners do arraste vazavam em disable()/pointercancel/blur/Esc e deixavam opacity 0.55 presa.
 *  - B7/B8: sem preventDefault (seleção nativa/drag nativo) e dependência de elementFromPoint.
 *
 * Os testes (i) executam de verdade a lógica pura de src-canvas/core/pointer-gesture.ts (type-stripping
 * nativo do Node); (ii) são contratos por regex nos fontes; (iii) rodam SelectionEngine + DragEngine
 * reais (fontes TS transformados pelo bundler) contra um DOM/Window mínimo que respeita o spec
 * (pointerdown cancelado => sem mousedown/mouseup de compatibilidade).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import module from 'node:module';
import { transformModuleCode } from '../scripts/ajeito-bundler.mjs';
import { fiberInspectorFiles } from './helpers/fiber-inspector-source.mjs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const exists = (p) => fs.existsSync(new URL(`../${p}`, import.meta.url));

const GESTURE_PATH = 'src-canvas/core/pointer-gesture.ts';

/** Carrega o módulo puro executando o TS de verdade (sem regex). */
async function loadGesture() {
  const ts = read(GESTURE_PATH);
  const js = module.stripTypeScriptTypes(ts);
  const url = `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`;
  return import(url);
}

/** Corpo de um método de classe (fonte TS), pelo balanceamento de chaves. */
function methodBody(source, signatureRegex) {
  const m = signatureRegex.exec(source);
  assert.ok(m, `método não encontrado: ${signatureRegex}`);
  const open = source.indexOf('{', m.index + m[0].length - 1);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  assert.fail(`chaves desbalanceadas em ${signatureRegex}`);
}

// ===========================================================================
// (i) Lógica pura: pointer-gesture.ts
// ===========================================================================
describe('pointer-gesture.ts — lógica pura de gesto (executada de verdade)', () => {
  const base = {
    button: 0,
    insideUI: false,
    editable: false,
    shift: false,
    multi: false,
    doubleSequence: false,
    hasSelected: true,
    targetInsideSelected: true,
  };

  it('o módulo existe e é puro (sem enum, sem parameter properties, sem acesso a DOM)', () => {
    assert.ok(exists(GESTURE_PATH), `${GESTURE_PATH} deve existir`);
    const ts = read(GESTURE_PATH);
    assert.doesNotMatch(ts, /\benum\b/);
    assert.doesNotMatch(ts, /constructor\s*\(\s*(public|private|protected|readonly)\b/);
    assert.doesNotMatch(ts, /\b(document|window)\./);
  });

  it('pressionar sobre o selecionado + mover 10px + soltar => drag, nunca promote', async () => {
    const g = await loadGesture();
    assert.equal(g.classifyPressDown(base), 'press-selected');
    assert.equal(
      g.resolvePressOutcome({ startX: 100, startY: 100, endX: 110, endY: 100 }),
      'drag'
    );
    assert.equal(
      g.resolvePressOutcome({ startX: 100, startY: 100, endX: 106, endY: 108 }),
      'drag'
    );
  });

  it('pressionar e soltar sem mover => promote (clique sobe para o pai)', async () => {
    const g = await loadGesture();
    assert.equal(
      g.resolvePressOutcome({ startX: 50, startY: 60, endX: 50, endY: 60 }),
      'promote'
    );
    assert.equal(
      g.resolvePressOutcome({ startX: 50, startY: 60, endX: 52, endY: 62 }),
      'promote'
    );
  });

  it('limiar exato de 6px: 5.99 => promote; 6 => drag (hipotenusa, não por eixo)', async () => {
    const g = await loadGesture();
    assert.equal(g.PRESS_DRAG_THRESHOLD_PX, 6);
    assert.equal(
      g.resolvePressOutcome({ startX: 0, startY: 0, endX: 5.99, endY: 0 }),
      'promote'
    );
    assert.equal(g.resolvePressOutcome({ startX: 0, startY: 0, endX: 6, endY: 0 }), 'drag');
    assert.equal(g.resolvePressOutcome({ startX: 0, startY: 0, endX: 0, endY: -6 }), 'drag');
    // 4,5 em cada eixo => hipotenusa ~6,36 >= 6
    assert.equal(g.resolvePressOutcome({ startX: 0, startY: 0, endX: 4.5, endY: 4.5 }), 'drag');
    // limiar customizado
    assert.equal(
      g.resolvePressOutcome({ startX: 0, startY: 0, endX: 9, endY: 0, threshold: 10 }),
      'promote'
    );
  });

  it('pressionar em contenteditable => ignore (seleção de texto pertence ao navegador)', async () => {
    const g = await loadGesture();
    assert.equal(g.classifyPressDown({ ...base, editable: true }), 'ignore');
    assert.equal(g.shouldStartDrag({ ...base, editable: true }), false);
  });

  it('botão que não é o primário, ou evento dentro da UI do Ajeito => ignore', async () => {
    const g = await loadGesture();
    assert.equal(g.classifyPressDown({ ...base, button: 2 }), 'ignore');
    assert.equal(g.classifyPressDown({ ...base, insideUI: true }), 'ignore');
    assert.equal(g.shouldStartDrag({ ...base, button: 1 }), false);
    assert.equal(g.shouldStartDrag({ ...base, insideUI: true }), false);
  });

  it('2º pointerdown em <=450ms no mesmo alvo => select (sem promover); lento ou outro alvo não', async () => {
    const g = await loadGesture();
    const a = {};
    const b = {};
    assert.equal(g.DOUBLE_PRESS_WINDOW_MS, 450);
    assert.equal(g.isDoublePress(null, 1000, a), false);
    assert.equal(g.isDoublePress({ time: 1000, target: a }, 1100, a), true);
    assert.equal(g.isDoublePress({ time: 1000, target: a }, 1450, a), true, 'limite inclusivo de 450ms');
    assert.equal(g.isDoublePress({ time: 1000, target: a }, 1451, a), false);
    assert.equal(g.isDoublePress({ time: 1000, target: a }, 1100, b), false);

    assert.equal(g.classifyPressDown({ ...base, doubleSequence: true }), 'select');
  });

  it('Shift ou multi-seleção => select e nunca inicia drag', async () => {
    const g = await loadGesture();
    assert.equal(g.classifyPressDown({ ...base, shift: true }), 'select');
    assert.equal(g.classifyPressDown({ ...base, multi: true }), 'select');
    assert.equal(g.shouldStartDrag({ ...base, shift: true }), false);
    assert.equal(g.shouldStartDrag({ ...base, multi: true }), false);
  });

  it('shouldStartDrag exige seleção e pai arrastável; caso feliz inicia', async () => {
    const g = await loadGesture();
    assert.equal(g.shouldStartDrag({ ...base, hasParent: true }), true);
    assert.equal(g.shouldStartDrag({ ...base, hasParent: false }), false);
    assert.equal(g.shouldStartDrag({ ...base, hasParent: true, hasSelected: false }), false);
  });

  it('pressionar em alvo fora do selecionado => select (seleciona o alvo)', async () => {
    const g = await loadGesture();
    assert.equal(g.classifyPressDown({ ...base, targetInsideSelected: false }), 'select');
    assert.equal(g.classifyPressDown({ ...base, hasSelected: false }), 'select');
  });
});

// ===========================================================================
// (ii) Contratos por regex nos fontes
// ===========================================================================
describe('Contratos de fonte — drag-engine / selection-engine', () => {
  const dragTs = read('src-canvas/ui/drag-engine.ts');
  const selTs = read('src-canvas/core/selection-engine.ts');
  const inputTs = read('src-canvas/core/drag-input.ts');
  const indexTs = read('src-canvas/index.ts');

  it('drag-engine registra pointermove/pointerup/pointercancel em window (captura) e expõe startDrag', () => {
    assert.match(dragTs, /public\s+startDrag\s*\(/);
    assert.match(dragTs, /listenForDrag\(mods\.pointerId, onMove, onEnd\)/);
    assert.match(inputTs, /'pointermove'/);
    assert.match(inputTs, /'pointerup'/);
    assert.match(inputTs, /window\.addEventListener\('pointercancel', onCancel, true\)/);
  });

  it('drag-engine só usa o caminho mousedown quando PointerEvent não existe (sem duplicar)', () => {
    assert.match(dragTs, /typeof PointerEvent === 'undefined'/);
  });

  it('startDrag não depende de elementFromPoint (usa o selectedElement já resolvido)', () => {
    const body = methodBody(dragTs, /public\s+startDrag\s*\([^)]*\)[^{]*\{/);
    assert.doesNotMatch(body, /elementFromPoint/);
    assert.match(body, /this\.selectedElement/);
  });

  it('handlePointerDown do selection-engine NÃO chama selectParentElement( de forma síncrona', () => {
    const body = methodBody(selTs, /private\s+handlePointerDown\s*\([^)]*\)[^{]*\{/);
    assert.doesNotMatch(body, /selectParentElement\(/);
    assert.match(body, /this\.selectFromPress\(e, target, true\)/);
    const press = methodBody(selTs, /private\s+selectFromPress\s*\([^)]*\)[^{]*\{/);
    assert.match(press, /!isDoubleClickSequence\s*&&\s*this\.selectedElement/);
    assert.match(press, /if \(canDrag\) this\.beginPendingPromote/);
    assert.match(press, /onPointerDownOnSelection/);
  });

  it('a promoção ao pai é resolvida no pointerup (< 6px) e descartada em arraste/cancelamento', () => {
    assert.match(selTs, /listenForDrag\(start\.pointerId, onMove/);
    assert.match(selTs, /else this\.cancelPendingPromote\(\)/);
    assert.match(selTs, /resolvePressOutcome\(/);
    assert.match(selTs, /pendingPromote/);
  });

  it('disable() do selection-engine remove os listeners de promoção pendente', () => {
    const body = methodBody(selTs, /public\s+disable\s*\(\s*\)[^{]*\{/);
    assert.match(body, /cancelPendingPromote\(\)/);
  });

  it('SelectionEngineCallbacks declara onPointerDownOnSelection e o index.ts liga ao dragEngine.startDrag', () => {
    assert.match(selTs, /onPointerDownOnSelection\?:\s*\(/);
    assert.match(indexTs, /onPointerDownOnSelection:[\s\S]{0,200}this\.dragEngine\.startDrag\(/);
  });

  it('disable() do drag-engine remove os listeners do arraste e restaura opacity', () => {
    const disable = methodBody(dragTs, /public\s+disable\s*\(\s*\)[^{]*\{/);
    assert.match(disable, /this\.cancelDrag\(\)/);
    const cancel = methodBody(dragTs, /(?:public|private)\s+cancelDrag\s*\(\s*\)[^{]*\{/);
    assert.match(cancel, /rollbackNudgeSession\(\)/); // cancelar REVERTE o nudge do gesto
    assert.match(cancel, /teardownDrag\(\)/);
    const teardown = methodBody(dragTs, /(?:public|private)\s+teardownDrag\s*\(\s*\)[^{]*\{/);
    assert.match(teardown, /restoreDragOpacity\(\)/); // restaura o opacity inline original (não força '')
    assert.match(teardown, /isDragging\s*=\s*false/);
    // Soltar o ponteiro CONFIRMA: encerra sem reverter.
    const finish = methodBody(dragTs, /(?:public|private)\s+finishDrag\s*\(\s*\)[^{]*\{/);
    assert.doesNotMatch(finish, /rollbackNudgeSession\(\)/);
    assert.match(finish, /teardownDrag\(\)/);
    assert.match(dragTs, /stopTracking\(\)/);
    assert.match(inputTs, /removeEventListener\(\s*moveType,\s*onMove,\s*true\)/);
    assert.match(inputTs, /removeEventListener\(\s*upType,\s*onUp,\s*true\)/);
    assert.match(inputTs, /removeEventListener\(\s*'pointercancel',\s*onCancel,\s*true\)/);
  });

  it('drag-engine cancela por Esc, pointercancel e blur', () => {
    assert.match(dragTs, /e\.key === 'Escape'/);
    assert.match(inputTs, /'blur'/);
    assert.match(inputTs, /'pointercancel'/);
  });

  it('drag ignora contenteditable e edição inline', () => {
    const body = methodBody(dragTs, /public\s+startDrag\s*\([^)]*\)[^{]*\{/);
    assert.match(body, /isContentEditable/);
    assert.match(body, /contenteditable/);
    assert.match(dragTs, /isInlineEditing/);
  });

  it('o arraste previne seleção nativa e drag nativo (selectstart/dragstart)', () => {
    assert.match(dragTs, /'selectstart'/);
    assert.match(dragTs, /'dragstart'/);
  });
});

// ===========================================================================
// (iii) Integração: SelectionEngine + DragEngine reais contra DOM/Window mínimos
// ===========================================================================
function buildHarness({ legacy = false } = {}) {
  // ---- DOM mínimo --------------------------------------------------------
  class StubHTMLElement {}
  class StubSVGElement {}
  const makeClassList = () => {
    const list = [];
    list.add = (c) => {
      if (!list.includes(c)) list.push(c);
    };
    list.remove = (c) => {
      const i = list.indexOf(c);
      if (i >= 0) list.splice(i, 1);
    };
    list.contains = (c) => list.includes(c);
    return list;
  };
  class StubEl extends StubHTMLElement {
    constructor(tag, rect = { left: 0, top: 0, width: 0, height: 0 }) {
      super();
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.parentElement = null;
      this.style = {};
      this.id = '';
      this.className = '';
      this.textContent = '';
      this.attrs = {};
      this.isContentEditable = false;
      this.offsetParent = {};
      this.classList = makeClassList();
      this.rect = rect;
    }
    appendChild(c) {
      c.parentElement = this;
      this.children.push(c);
      return c;
    }
    contains(n) {
      for (let x = n; x; x = x.parentElement) if (x === this) return true;
      return false;
    }
    closest(sel) {
      for (let x = this; x; x = x.parentElement) {
        if (sel === '#ajeito-root' && x.id === 'ajeito-root') return x;
        if (sel === '[contenteditable="true"]' && x.attrs.contenteditable === 'true') return x;
      }
      return null;
    }
    hasAttribute(n) {
      return n in this.attrs;
    }
    getAttribute(n) {
      return this.attrs[n] ?? null;
    }
    removeAttribute(n) {
      delete this.attrs[n];
    }
    getBoundingClientRect() {
      const { left, top, width, height } = this.rect;
      return { left, top, width, height, right: left + width, bottom: top + height };
    }
  }

  const html = new StubEl('html');
  const body = new StubEl('body', { left: 0, top: 0, width: 800, height: 600 });
  html.appendChild(body);

  const listeners = new Map();
  const win = {
    PointerEvent: class {},
    addEventListener(type, fn, opts) {
      const capture = opts === true || Boolean(opts && opts.capture);
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ fn, capture });
    },
    removeEventListener(type, fn, opts) {
      const capture = opts === true || Boolean(opts && opts.capture);
      const arr = listeners.get(type) || [];
      const i = arr.findIndex((l) => l.fn === fn && l.capture === capture);
      if (i >= 0) arr.splice(i, 1);
    },
    getComputedStyle: (el) => el.computed || { display: 'block', flexDirection: 'row', marginTop: '0px', marginLeft: '0px' },
    listenerCount() {
      let n = 0;
      for (const arr of listeners.values()) n += arr.length;
      return n;
    },
    countOf(type) {
      return (listeners.get(type) || []).length;
    },
  };

  const doc = {
    body,
    documentElement: html,
    hit: null,
    createElement: (tag) => new StubEl(tag),
    elementFromPoint() {
      return doc.hit;
    },
    querySelectorAll: () => [],
  };

  /** Despacha um evento (fase de captura em window), respeitando listeners removidos durante o despacho. */
  function dispatch(type, init = {}) {
    const evt = {
      type,
      button: 0,
      buttons: type.endsWith('down') || type.endsWith('move') ? 1 : 0,
      ...(type.startsWith('pointer') ? { pointerId: 1, pointerType: 'mouse', isPrimary: true } : {}),
      clientX: 0,
      clientY: 0,
      shiftKey: false,
      altKey: false,
      key: '',
      target: init.target || null,
      defaultPrevented: false,
      composedPath: () => [],
      preventDefault() {
        evt.defaultPrevented = true;
      },
      stopPropagation() {},
      stopImmediatePropagation() {},
      ...init,
    };
    const snapshot = [...(listeners.get(type) || [])];
    for (const l of snapshot) {
      if ((listeners.get(type) || []).includes(l)) l.fn(evt);
    }
    return evt;
  }

  // ---- Fontes reais do canvas (transformados pelo bundler) ----------------
  const files = [
    'src-canvas/core/drag-input.ts',
    'src-canvas/core/pointer-gesture.ts',
    'src-canvas/core/event-shield.ts',
    ...fiberInspectorFiles(),
    'src-canvas/core/dom-boundaries.ts',
    'src-canvas/core/selection-engine.ts',
    'src-canvas/ui/drag-engine.ts',
  ].filter(exists);
  const code = files.map((f) => transformModuleCode(read(f), f)).join('\n\n');
  const stubSessionStore = 'class SessionStore { static animateFlip() {} }';
  const clock = { t: 10_000 };
  const factory = new Function(
    'window',
    'document',
    'HTMLElement',
    'SVGElement',
    'PointerEvent',
    'Date',
    `${stubSessionStore}\n${code}\nreturn { SelectionEngine, DragEngine };`
  );
  const { SelectionEngine, DragEngine } = factory(win, doc, StubHTMLElement, StubSVGElement, legacy ? undefined : win.PointerEvent, {
    now: () => clock.t,
  });

  // ---- Página: container flex column com 3 itens de lista ------------------
  const container = new StubEl('div', { left: 0, top: 0, width: 100, height: 120 });
  container.computed = { display: 'flex', flexDirection: 'column', marginTop: '0px', marginLeft: '0px' };
  body.appendChild(container);
  const items = [0, 1, 2].map((i) => {
    const el = new StubEl('div', { left: 0, top: i * 40, width: 100, height: 40 });
    el.classList.add('item');
    el.computed = { display: 'block', flexDirection: 'row', marginTop: '0px', marginLeft: '0px' };
    container.appendChild(el);
    return el;
  });
  const [c1, c2, c3] = items;
  const inner = new StubEl('span', { left: 0, top: 0, width: 50, height: 20 });
  c1.appendChild(inner);

  // ---- Fiação idêntica ao index.ts ---------------------------------------
  const recorded = { reorder: [], style: [] };
  // Store falso com diário de undo/redo: cada recordStyleChange guarda o valor inline anterior (como o
  // SessionStore real) e empilha uma entrada; rollbackToUndoDepth restaura e descarta (sem redo).
  const undoStack = [];
  const redoStack = [];
  const storeCalls = { persist: 0 };
  const store = {
    getDesignFidelity: () => 'flexible',
    setDesignFidelity() {
      storeCalls.persist += 1;
    },
    persistToLocalStorage() {
      storeCalls.persist += 1;
    },
    recordStyleChange(el, prop, value, opts) {
      recorded.style.push([el, prop, value, opts]);
      undoStack.push({ el, prop, previous: el.style[prop] || '' });
      redoStack.length = 0;
      el.style[prop] = value;
    },
    getUndoCount: () => undoStack.length,
    getRedoCount: () => redoStack.length,
    undoLastAction() {
      const e = undoStack.pop();
      if (!e) return null;
      e.el.style[e.prop] = e.previous;
      redoStack.push(e);
      return e.el;
    },
    // Espelha SessionStore.rollbackToUndoDepth: desfaz acima de `depth`, descarta (sem redo), 1 notificação.
    rollbackToUndoDepth(depth) {
      if (undoStack.length <= depth) return;
      while (undoStack.length > depth) {
        const e = undoStack.pop();
        e.el.style[e.prop] = e.previous;
      }
      storeCalls.persist += 1;
    },
    nudgeResult: { layoutTranslation: 'none' },
    recordNudgeOffset() {
      return store.nudgeResult;
    },
    recordReorderInParent: (...a) => recorded.reorder.push(a),
  };
  const overlayLayer = new StubEl('div');
  const toasts = [];
  const drag = new DragEngine(overlayLayer, store, () => {}, (m) => toasts.push(m));
  const selectionChanges = [];
  const sel = new SelectionEngine({
    onHoverChange: () => {},
    onSelectChange: (el) => {
      selectionChanges.push(el);
      drag.setSelectedElement(el);
    },
    onDoubleClickInlineEdit: () => {},
    onPointerDownOnSelection: (x, y, mods) => drag.startDrag(x, y, mods),
  });
  sel.enable();
  drag.enable();

  /** Simula uma sequência de ponteiro seguindo o spec: pointerdown cancelado => sem mouse de compatibilidade. */
  function press(x, y, target, init = {}) {
    doc.hit = target;
    const down = dispatch('pointerdown', { clientX: x, clientY: y, target, ...init });
    const suppressMouse = down.defaultPrevented;
    if (!suppressMouse) dispatch('mousedown', { clientX: x, clientY: y, target, ...init });
    return {
      down,
      suppressMouse,
      move(mx, my, mi = {}) {
        dispatch('pointermove', { clientX: mx, clientY: my, target, ...mi });
        if (!suppressMouse) dispatch('mousemove', { clientX: mx, clientY: my, target, ...mi });
      },
      release(ux, uy) {
        dispatch('pointerup', { clientX: ux, clientY: uy, target });
        if (!suppressMouse) dispatch('mouseup', { clientX: ux, clientY: uy, target });
      },
      cancel() {
        dispatch('pointercancel', { target });
      },
    };
  }

  /** Navegador sem PointerEvent: só chegam eventos de mouse. */
  function pressLegacy(x, y, target, init = {}) {
    doc.hit = target;
    dispatch('mousedown', { clientX: x, clientY: y, target, ...init });
    return {
      move: (mx, my) => dispatch('mousemove', { clientX: mx, clientY: my, target }),
      release: (ux, uy) => dispatch('mouseup', { clientX: ux, clientY: uy, target }),
    };
  }

  return { undoStack, redoStack, storeCalls, pressLegacy, win, doc, dispatch, clock, container, c1, c2, c3, inner, sel, drag, store, recorded, toasts, press, selectionChanges, StubEl };
}

describe('Integração — pointerdown cancelado (spec) ainda inicia o drag', () => {
  it('o pointerdown é cancelado e nenhum mousedown de compatibilidade chega (premissa do bug B1)', () => {
    const h = buildHarness();
    const g = h.press(50, 20, h.c1);
    assert.equal(g.down.defaultPrevented, true);
    assert.equal(g.suppressMouse, true);
    g.release(50, 20);
  });

  it('pressionar no selecionado e arrastar >= 6px reordena e MANTÉM a seleção (sem promover ao pai)', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    g.release(50, 110);

    assert.equal(h.recorded.reorder.length, 1, 'recordReorderInParent deve ser chamado uma vez');
    const [el, parent, from, to] = h.recorded.reorder[0];
    assert.equal(el, h.c1);
    assert.equal(parent, h.container);
    assert.equal(from, 0);
    assert.equal(to, 2);
    assert.equal(h.sel.getSelectedElement(), h.c1, 'a seleção não pode subir para o pai durante o arraste');
    assert.equal(h.c1.style.opacity, '', 'opacity restaurada ao soltar');
  });

  it('pressionar num FILHO do selecionado e arrastar move o selecionado, sem perder a seleção', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(20, 10, h.inner);
    g.move(20, 60);
    g.move(20, 112);
    g.release(20, 112);

    assert.equal(h.recorded.reorder.length, 1);
    assert.equal(h.recorded.reorder[0][0], h.c1);
    assert.equal(h.sel.getSelectedElement(), h.c1);
  });

  it('clique simples (sem mover) sobre o selecionado promove ao pai no pointerup, não no press', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    assert.equal(h.sel.getSelectedElement(), h.c1, 'no press a seleção ainda é o item');
    g.release(50, 20);
    assert.equal(h.sel.getSelectedElement(), h.container, 'após o clique, sobe para o container pai');
    assert.equal(h.recorded.reorder.length, 0);
  });

  it('movimento de 4px (< 6px) ainda conta como clique e promove; sem reorder', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(52, 23);
    g.release(52, 23);
    assert.equal(h.sel.getSelectedElement(), h.container);
    assert.equal(h.recorded.reorder.length, 0);
  });

  it('arrastar um elemento NÃO selecionado seleciona e move (estilo Figma)', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 60, h.c2); // c2 não selecionado
    assert.equal(h.sel.getSelectedElement(), h.c2);
    g.move(50, 20);
    g.move(50, 2);
    g.release(50, 2);
    assert.equal(h.recorded.reorder.length, 1);
    assert.equal(h.recorded.reorder[0][0], h.c2);
    assert.equal(h.sel.getSelectedElement(), h.c2);
  });

  it('duplo clique rápido no mesmo alvo não promove ao pai (regra preservada)', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    let g = h.press(50, 20, h.c1);
    g.release(50, 20); // 1º clique promove (c1 selecionado -> container)
    assert.equal(h.sel.getSelectedElement(), h.container);
    h.clock.t += 100;
    g = h.press(50, 20, h.c1); // 2º pointerdown rápido no mesmo alvo
    g.release(50, 20);
    assert.equal(h.sel.getSelectedElement(), h.c1, '2º clique seleciona o alvo e não sobe');
  });

  it('Shift+press (multi-seleção) não inicia arraste', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 60, h.c2, { shiftKey: true });
    g.move(50, 20);
    g.move(50, 2);
    g.release(50, 2);
    assert.equal(h.recorded.reorder.length, 0);
    assert.equal(h.recorded.style.length, 0);
  });

  it('contenteditable: pressionar e arrastar não faz nudge nem reorder', () => {
    const h = buildHarness();
    h.c1.attrs.contenteditable = 'true';
    h.c1.isContentEditable = true;
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 0);
    assert.equal(h.recorded.style.length, 0);
    assert.equal(h.c1.style.opacity ?? '', '');
  });

  it('algo da página cobrindo o selecionado (elementFromPoint divergente) não aborta o arraste', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    h.doc.hit = h.container; // um overlay da página passa a cobrir o ponto
    g.move(50, 60);
    g.move(50, 110);
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 1);
  });

  it('pointercancel no meio do arraste restaura opacity, limpa listeners e não reordena', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const before = h.win.listenerCount();
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    assert.equal(h.c1.style.opacity, '0.55', 'durante o arraste o item fica translúcido');
    g.cancel();
    assert.equal(h.c1.style.opacity, '');
    assert.equal(h.recorded.reorder.length, 0);
    assert.equal(h.win.listenerCount(), before, 'nenhum listener de arraste/promoção pode vazar');
    assert.equal(h.sel.getSelectedElement(), h.c1, 'cancelamento não promove ao pai');
  });

  it('Esc durante o arraste cancela e restaura opacity', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.c1.style.opacity, '');
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 0, 'solto depois do Esc não confirma o reorder');
  });

  it('blur da janela durante o arraste cancela', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    h.dispatch('blur');
    assert.equal(h.c1.style.opacity, '');
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 0);
  });

  it('disable() no meio do arraste restaura opacity/isDragging e remove todos os listeners', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    g.move(50, 60);
    g.move(50, 110);
    assert.equal(h.c1.style.opacity, '0.55');
    h.drag.disable();
    h.sel.disable();
    assert.equal(h.c1.style.opacity, '');
    assert.equal(h.win.listenerCount(), 0, 'nenhum listener pode sobrar após disable()');
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 0);
  });

  it('pressionar e soltar duas vezes não empilha listeners de arraste', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    const baseline = h.win.listenerCount();
    h.press(50, 20, h.c1); // sem soltar
    h.clock.t += 1000;
    const g2 = h.press(50, 20, h.c1);
    g2.release(50, 20);
    assert.equal(h.win.listenerCount(), baseline, 'listeners órfãos do 1º press devem ser descartados');
  });
});

describe('Integração — fallback sem PointerEvent', () => {
  it('usa mousedown/mousemove/mouseup (sem duplicar listeners de pointer) e reordena', () => {
    const h = buildHarness({ legacy: true });
    h.sel.selectElementProgrammatically(h.c1);
    assert.equal(h.win.countOf('pointermove'), 0);
    assert.equal(h.win.countOf('pointerup'), 0);
    const g = h.pressLegacy(50, 20, h.c1);
    assert.equal(h.win.countOf('pointermove'), 0, 'sem PointerEvent não registra listeners de pointer');
    g.move(50, 60);
    g.move(50, 110);
    g.release(50, 110);
    assert.equal(h.recorded.reorder.length, 1);
    assert.equal(h.recorded.reorder[0][0], h.c1);
    assert.equal(h.c1.style.opacity, '');
  });
});

// ===========================================================================
// (iv) Cancelar o gesto em modo nudge REVERTE margens/estilos e os registros do store
// ===========================================================================
describe('Nudge (Alt+arraste): cancelar reverte o gesto inteiro', () => {
  const ALT = { altKey: true };

  /** Press no c1 selecionado e dois movimentos com Alt (nudge): grava margens no store. */
  function startNudge(h, { moves = [[60, 40], [70, 52]] } = {}) {
    h.sel.selectElementProgrammatically(h.c1);
    const g = h.press(50, 20, h.c1);
    for (const [x, y] of moves) g.move(x, y, ALT);
    return g;
  }

  it('durante o nudge o store é gravado (margens do elemento mudam)', () => {
    const h = buildHarness();
    startNudge(h);
    assert.ok(h.recorded.style.length > 0, 'houve gravações de margem');
    assert.ok(h.c1.style.marginTop, 'a margem inline foi aplicada');
    assert.ok(h.undoStack.length > 0);
  });

  const CANCELLERS = {
    Esc: (h) => h.dispatch('keydown', { key: 'Escape' }),
    pointercancel: (h, g) => g.cancel(),
    'blur da janela': (h) => h.dispatch('blur'),
    'troca de seleção': (h) => h.drag.setSelectedElement(h.c2),
    'disable()': (h) => h.drag.disable(),
  };

  for (const [name, cancel] of Object.entries(CANCELLERS)) {
    it(`${name} durante o nudge restaura margens e remove do store os registros do gesto`, () => {
      const h = buildHarness();
      h.c1.style.marginTop = '8px'; // estilo inline pré-existente do elemento
      const g = startNudge(h);
      assert.ok(h.undoStack.length > 0);
      assert.notEqual(h.c1.style.marginTop, '8px', 'o nudge mexeu na margem');

      cancel(h, g);

      assert.equal(h.c1.style.marginTop, '8px', 'margem pré-existente restaurada');
      assert.ok(!h.c1.style.marginLeft, 'marginLeft volta a vazio');
      assert.equal(h.undoStack.length, 0, 'nenhum registro do nudge fica na pilha undo');
      assert.equal(h.redoStack.length, 0, 'o rollback não polui a pilha redo');
      assert.ok(h.storeCalls.persist > 0, 'estado persistido/notificado após descartar o redo');
      // Soltar depois não reaplica nada
      g.release(70, 52);
      assert.equal(h.undoStack.length, 0);
    });
  }

  it('Esc reverte SÓ o gesto cancelado: entradas anteriores do undo permanecem', () => {
    const h = buildHarness();
    h.store.recordStyleChange(h.c2, 'color', 'red', {}); // outra ação da sessão, anterior ao gesto
    assert.equal(h.undoStack.length, 1);
    startNudge(h);
    assert.ok(h.undoStack.length > 1);
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.undoStack.length, 1, 'só a entrada anterior ao gesto sobrou');
    assert.equal(h.c2.style.color, 'red');
  });

  it('soltar o ponteiro CONFIRMA o nudge (nada é revertido), nem com Esc depois', () => {
    const h = buildHarness();
    const g = startNudge(h);
    const count = h.undoStack.length;
    const mt = h.c1.style.marginTop;
    g.release(70, 52);
    assert.equal(h.undoStack.length, count);
    assert.equal(h.c1.style.marginTop, mt);
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.undoStack.length, count);
    assert.equal(h.c1.style.marginTop, mt);
  });

  it('nudge traduzido para gap/auto-margin: estilos escritos direto no DOM também voltam', () => {
    const h = buildHarness();
    h.container.style.columnGap = '4px';
    h.container.style.rowGap = '2px';
    h.store.nudgeResult = { layoutTranslation: 'gap', gapValuePx: 24 };
    h.container.computed = { ...h.container.computed, display: 'flex', flexDirection: 'row' };
    startNudge(h);
    assert.equal(h.container.style.columnGap, '24px', 'gap aplicado durante o nudge');
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.container.style.columnGap, '4px');
    assert.equal(h.container.style.rowGap, '2px');
    assert.equal(h.undoStack.length, 0);

    // auto-margin: `el.style.marginLeft = 'auto'` é escrito direto ANTES do store gravar
    h.store.nudgeResult = { layoutTranslation: 'auto-margin', autoMarginDirection: 'left' };
    h.c3.style.marginLeft = '5px';
    h.sel.selectElementProgrammatically(h.c3);
    h.clock.t += 1000;
    const g = h.press(50, 100, h.c3);
    g.move(60, 110, ALT);
    g.move(70, 120, ALT);
    assert.equal(h.c3.style.marginLeft, 'auto');
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.c3.style.marginLeft, '5px');
    assert.equal(h.undoStack.length, 0);
  });

  it('prioridade (!important) do inline original é preservada no rollback', () => {
    const h = buildHarness();
    const calls = [];
    h.c1.style = {
      marginTop: '3px',
      getPropertyPriority: (n) => (n === 'margin-top' ? 'important' : ''),
      setProperty: (n, v, pr) => calls.push([n, v, pr]),
    };
    startNudge(h);
    h.dispatch('keydown', { key: 'Escape' });
    assert.deepEqual(calls.find((c) => c[0] === 'margin-top'), ['margin-top', '3px', 'important']);
  });

  it('cancelar só um reorder não toca no store; a sessão de nudge não vaza para o próximo gesto', () => {
    const h = buildHarness();
    h.sel.selectElementProgrammatically(h.c1);
    h.store.recordStyleChange(h.c2, 'color', 'red', {});
    const g = h.press(50, 20, h.c1);
    g.move(50, 60); // reorder (sem Alt)
    g.move(50, 110);
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.undoStack.length, 1, 'cancelar um reorder não desfaz nada do store');
    h.clock.t += 1000;
    const g2 = h.press(50, 20, h.c1);
    g2.move(60, 40, ALT);
    g2.move(70, 52, ALT);
    assert.ok(h.undoStack.length > 1);
    h.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.undoStack.length, 1);
  });
});
