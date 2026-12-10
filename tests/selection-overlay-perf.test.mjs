import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bundleStyleCode } from './helpers/ts-modules.mjs';

/**
 * Cria um DOM instrumentado que rastreia:
 * - transições escrita -> leitura (forced synchronous reflow)
 * - escritas em innerHTML / textContent
 * - chamadas a addEventListener, getBoundingClientRect e getComputedStyle
 */
function createInstrumentedEnv() {
  const metrics = {
    layoutDirty: false,
    forcedReflows: 0,
    reads: 0,
    writes: 0,
    innerHtmlWrites: 0,
    textContentWrites: 0,
    addEventListenerCalls: 0,
    getComputedStyleCalls: 0,
    rectReadsByEl: new Map(),
    windowListeners: [],
    rafQueue: [],
  };

  function markWrite() {
    metrics.writes++;
    metrics.layoutDirty = true;
  }

  function markRead(el) {
    metrics.reads++;
    metrics.rectReadsByEl.set(el, (metrics.rectReadsByEl.get(el) || 0) + 1);
    if (metrics.layoutDirty) {
      metrics.forcedReflows++;
      metrics.layoutDirty = false;
    }
  }

  function createStyleProxy() {
    const raw = {};
    return new Proxy(raw, {
      set(target, prop, value) {
        if (target[prop] !== value) {
          target[prop] = value;
          markWrite();
        }
        return true;
      },
      get(target, prop) {
        if (prop === 'setProperty') {
          return (k, v) => {
            if (target[k] !== v) {
              target[k] = v;
              markWrite();
            }
          };
        }
        return target[prop] ?? '';
      },
    });
  }

  function createClassList() {
    const set = new Set();
    return {
      add: (...cls) => {
        for (const c of cls) set.add(c);
        markWrite();
      },
      remove: (...cls) => {
        for (const c of cls) set.delete(c);
        markWrite();
      },
      toggle: (c, force) => {
        const next = force !== undefined ? Boolean(force) : !set.has(c);
        const had = set.has(c);
        if (next) set.add(c);
        else set.delete(c);
        if (next !== had) markWrite();
        return next;
      },
      contains: (c) => set.has(c),
    };
  }

  function createElement(tagName = 'div', opts = {}) {
    const listeners = new Map();
    const attrs = new Map(Object.entries(opts.attrs || {}));
    const children = [];
    let _innerHTML = '';
    let _textContent = '';
    let _className = opts.className || '';
    const rectState = opts.rect || { top: 10, left: 20, width: 120, height: 40 };

    const el = {
      tagName: tagName.toUpperCase(),
      id: opts.id || '',
      isConnected: opts.isConnected !== false,
      parentElement: opts.parentElement || null,
      hidden: false,
      title: '',
      tabIndex: opts.tabIndex,
      dataset: {},
      style: createStyleProxy(),
      classList: createClassList(),
      children,
      get className() {
        return _className;
      },
      set className(val) {
        _className = val;
        markWrite();
      },
      get innerHTML() {
        return _innerHTML;
      },
      set innerHTML(val) {
        _innerHTML = String(val);
        metrics.innerHtmlWrites++;
        markWrite();
      },
      get textContent() {
        return _textContent;
      },
      set textContent(val) {
        _textContent = String(val);
        metrics.textContentWrites++;
        markWrite();
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        markWrite();
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      hasAttribute(k) {
        return attrs.has(k);
      },
      appendChild(child) {
        child.parentElement = el;
        children.push(child);
        markWrite();
        return child;
      },
      append(...nodes) {
        for (const n of nodes) el.appendChild(n);
      },
      addEventListener(type, fn, options) {
        metrics.addEventListenerCalls++;
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push({ fn, options });
      },
      dispatchEvent(type, event) {
        const list = listeners.get(type) || [];
        for (const { fn } of list) fn(event);
      },
      querySelector() {
        return null;
      },
      getBoundingClientRect() {
        markRead(el);
        return {
          top: rectState.top,
          left: rectState.left,
          width: rectState.width,
          height: rectState.height,
          right: rectState.left + rectState.width,
          bottom: rectState.top + rectState.height,
        };
      },
      _rect: rectState,
    };

    if (opts.inlineCursor) {
      el.style.cursor = opts.inlineCursor;
      metrics.writes = 0;
      metrics.layoutDirty = false;
    }

    return el;
  }

  const body = createElement('body');
  const documentElement = createElement('html');
  const connectedSet = new Set();

  const document = {
    body: {
      contains: (el) => connectedSet.has(el),
      tagName: 'BODY',
    },
    documentElement,
    createElement: (tag) => createElement(tag),
  };

  const window = {
    innerWidth: 1440,
    innerHeight: 900,
    addEventListener(type, fn, options) {
      metrics.windowListeners.push({ type, fn, options });
    },
    getComputedStyle() {
      metrics.getComputedStyleCalls++;
      return { cursor: 'default' };
    },
  };

  const requestAnimationFrame = (cb) => {
    metrics.rafQueue.push(cb);
    return metrics.rafQueue.length;
  };

  function flushRaf() {
    metrics.layoutDirty = false;
    const queue = metrics.rafQueue.splice(0);
    for (const cb of queue) cb(0);
  }

  function resetFrameCounters() {
    metrics.layoutDirty = false;
    metrics.forcedReflows = 0;
    metrics.reads = 0;
    metrics.writes = 0;
    metrics.innerHtmlWrites = 0;
    metrics.textContentWrites = 0;
    metrics.addEventListenerCalls = 0;
    metrics.getComputedStyleCalls = 0;
    metrics.rectReadsByEl.clear();
  }

  function makeConnectedElement(tag = 'div', opts = {}) {
    const el = createElement(tag, opts);
    connectedSet.add(el);
    return el;
  }

  return {
    window,
    document,
    requestAnimationFrame,
    metrics,
    createElement,
    makeConnectedElement,
    flushRaf,
    resetFrameCounters,
    body,
  };
}

function loadOverlayModules(env, hooks = {}) {
  let stackCalls = 0;
  let quickBehaviorCalls = 0;

  const code = [
    bundleStyleCode('src-canvas/core/fiber-inspector/source-paths.ts'),
    bundleStyleCode('src-canvas/core/fiber-inspector/fiber-nodes.ts'),
    bundleStyleCode('src-canvas/core/fiber-inspector/props.ts'),
    bundleStyleCode('src-canvas/core/fiber-inspector/rsc.ts'),
    bundleStyleCode('src-canvas/core/fiber-inspector/behaviors.ts'),
    bundleStyleCode('src-canvas/ui/html-escape.ts'),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/instance-outlines.ts'),
    // Substitui extractComponentStack e hasQuickComponentBehaviors por wrappers instrumentados
    `const _realHasQuick = hasQuickComponentBehaviors;`,
    `const _extractComponentStack = (el, max) => __onExtractStack(el, max);`,
    `const _hasQuickComponentBehaviors = (el) => __onQuickBehavior(el, _realHasQuick);`,
    bundleStyleCode('src-canvas/ui/selection-overlay.ts')
      .replace(/\bextractComponentStack\(/g, '_extractComponentStack(')
      .replace(/\bhasQuickComponentBehaviors\(/g, '_hasQuickComponentBehaviors('),
    'return { SelectionOverlay, InstanceOutlines, hasQuickComponentBehaviors };',
  ].join('\n');

  const deps = {
    window: env.window,
    document: env.document,
    requestAnimationFrame: env.requestAnimationFrame,
    HTMLElement: class HTMLElement {},
    bindDragStart: () => {},
    listenForDrag: () => {},
    __onExtractStack: (el, max) => {
      stackCalls++;
      if (hooks.extractComponentStack) return hooks.extractComponentStack(el, max);
      return [{ componentName: 'CardItem', atomicRole: 'molecule', fileName: 'CardItem.tsx' }];
    },
    __onQuickBehavior: (el, realFn) => {
      quickBehaviorCalls++;
      return realFn(el);
    },
  };

  const names = Object.keys(deps);
  const loaded = new Function(...names, code)(...names.map((n) => deps[n]));

  return {
    ...loaded,
    getStackCalls: () => stackCalls,
    getQuickBehaviorCalls: () => quickBehaviorCalls,
    resetInspectorCounters: () => {
      stackCalls = 0;
      quickBehaviorCalls = 0;
    },
  };
}

function createFakeStore() {
  const ratioLockCalls = [];
  return {
    ratioLockCalls,
    getRecordForElement: () => ({
      targetScope: 'this-screen',
      behaviorContext: {
        hasBehaviors: true,
        types: ['clickable'],
        detectedStates: ['hover'],
        activeStateTarget: 'default',
      },
    }),
    recordAspectRatioLocked: (el, locked) => {
      ratioLockCalls.push({ el, locked });
    },
    getDesignFidelity: () => 'standard',
  };
}

describe('SelectionOverlay & InstanceOutlines — Batched Read/Write e Cache de Metadados', () => {
  it('registra listener de scroll com { capture: true, passive: true }', () => {
    const env = createInstrumentedEnv();
    const { SelectionOverlay } = loadOverlayModules(env);
    const layer = env.createElement('div');
    new SelectionOverlay(layer, createFakeStore());

    const scrollListener = env.metrics.windowListeners.find((l) => l.type === 'scroll');
    assert.ok(scrollListener, 'listener de scroll deve estar registrado na window');
    assert.deepEqual(scrollListener.options, { capture: true, passive: true });
  });

  it('executa 0 forced reflows por frame em 1, 20, 120 instâncias e 120 instâncias + 10 multi-selecionados', () => {
    const scenarios = [
      { name: '1 instância', instances: 1, multi: 1 },
      { name: '20 instâncias', instances: 20, multi: 1 },
      { name: '120 instâncias', instances: 120, multi: 1 },
      { name: '120 instâncias + 10 multi-selecionados', instances: 120, multi: 10 },
    ];

    for (const sc of scenarios) {
      const env = createInstrumentedEnv();
      const mod = loadOverlayModules(env);
      const layer = env.createElement('div');
      const store = createFakeStore();
      const overlay = new mod.SelectionOverlay(layer, store);

      const parent = env.makeConnectedElement('section');
      const selectedList = Array.from({ length: sc.multi }, (_, i) =>
        env.makeConnectedElement('div', {
          parentElement: parent,
          rect: { top: 40 + i * 30, left: 20 + i * 10, width: 120, height: 32 },
        })
      );
      const hovered = env.makeConnectedElement('button', {
        parentElement: parent,
        className: 'hover:bg-blue-500',
        rect: { top: 10, left: 10, width: 80, height: 28 },
      });
      const instances = Array.from({ length: sc.instances }, (_, i) =>
        env.makeConnectedElement('div', {
          rect: { top: (i % 20) * 40, left: Math.floor(i / 20) * 150, width: 100, height: 30 },
        })
      );

      overlay.setPageInstances(instances);
      overlay.setSelectedElements(selectedList, selectedList[0]);
      overlay.setHoveredElement(hovered);

      // Frame inicial (warm-up)
      env.resetFrameCounters();
      mod.resetInspectorCounters();
      env.flushRaf();
      assert.equal(env.metrics.forcedReflows, 0, `${sc.name}: frame inicial não deve ter forced reflow`);

      // Em multi-seleção, cada elemento selecionado deve ser medido no máximo 1 vez (sem leitura duplicada no multiBadge)
      for (const el of selectedList) {
        assert.equal(
          env.metrics.rectReadsByEl.get(el),
          1,
          `${sc.name}: elemento selecionado deve ter exatamente 1 getBoundingClientRect() por frame`
        );
      }

      // 60 frames de scroll em regime permanente
      const scrollListener = env.metrics.windowListeners.find((l) => l.type === 'scroll');
      env.resetFrameCounters();
      mod.resetInspectorCounters();

      for (let f = 0; f < 60; f++) {
        // Simula deslocamento vertical no scroll (sem mudar dimensões nem alvos)
        for (const el of selectedList) el._rect.top += 2;
        hovered._rect.top += 2;
        for (const inst of instances) inst._rect.top += 2;

        scrollListener.fn();
        env.flushRaf();
      }

      assert.equal(env.metrics.forcedReflows, 0, `${sc.name}: 0 forced reflows em 60 frames de scroll`);
      assert.equal(env.metrics.innerHtmlWrites, 0, `${sc.name}: 0 escritas de innerHTML em scroll steady-state`);
      assert.equal(env.metrics.textContentWrites, 0, `${sc.name}: 0 escritas de textContent em scroll steady-state`);
      assert.equal(env.metrics.addEventListenerCalls, 0, `${sc.name}: 0 rebinds de addEventListener em scroll`);
      assert.equal(mod.getStackCalls(), 0, `${sc.name}: 0 chamadas a extractComponentStack em scroll`);
      assert.equal(mod.getQuickBehaviorCalls(), 0, `${sc.name}: 0 inspeções de comportamento em scroll`);
      assert.equal(env.metrics.getComputedStyleCalls, 0, `${sc.name}: 0 chamadas a window.getComputedStyle em scroll`);
    }
  });

  it('ao trocar o elemento em hover, executa no máximo 1 innerHTML e 1 checagem leve de comportamento', () => {
    const env = createInstrumentedEnv();
    const mod = loadOverlayModules(env);
    const layer = env.createElement('div');
    const overlay = new mod.SelectionOverlay(layer, createFakeStore());

    const hoverA = env.makeConnectedElement('div', { rect: { top: 10, left: 10, width: 100, height: 30 } });
    const hoverB = env.makeConnectedElement('button', { rect: { top: 60, left: 10, width: 100, height: 30 } });

    overlay.setHoveredElement(hoverA);
    env.flushRaf();

    env.resetFrameCounters();
    mod.resetInspectorCounters();

    overlay.setHoveredElement(hoverB);
    env.flushRaf();

    assert.equal(env.metrics.forcedReflows, 0);
    assert.equal(env.metrics.innerHtmlWrites, 1, 'troca de hover deve reescrever apenas hoverBadge');
    assert.equal(mod.getStackCalls(), 1, 'troca de hover deve chamar extractComponentStack 1 vez');
    assert.equal(mod.getQuickBehaviorCalls(), 1, 'troca de hover deve chamar hasQuickComponentBehaviors 1 vez');
    assert.equal(env.metrics.getComputedStyleCalls, 0, 'hover nunca deve chamar window.getComputedStyle');
  });

  it('delegação de cliques em #ajeito-badge-parent e #ajeito-btn-ratio-lock funciona sem rebind por frame', () => {
    const env = createInstrumentedEnv();
    const mod = loadOverlayModules(env);
    const layer = env.createElement('div');
    const store = createFakeStore();
    const ancestorCalls = [];

    const overlay = new mod.SelectionOverlay(layer, store, undefined, (parentEl) => {
      ancestorCalls.push(parentEl);
    });

    const grandParent = env.makeConnectedElement('main');
    const parentA = env.makeConnectedElement('section', { parentElement: grandParent });
    const childA = env.makeConnectedElement('div', { parentElement: parentA });

    overlay.setSelectedElement(childA);
    env.flushRaf();

    // Localiza selectBadge e dimPill na árvore construída pelo overlay
    const selectBox = layer.children.find((c) => c.className === 'ajeito-select-box');
    const selectBadge = selectBox.children.find((c) => c.className === 'ajeito-select-badge');
    const dimPill = selectBox.children.find((c) => c.className === 'ajeito-dim-pill');

    // Simula clique vindo de um ícone filho dentro de #ajeito-badge-parent
    let stopped = false;
    let prevented = false;
    selectBadge.dispatchEvent('click', {
      target: {
        closest: (sel) => (sel === '#ajeito-badge-parent' ? { id: 'ajeito-badge-parent' } : null),
      },
      stopPropagation: () => {
        stopped = true;
      },
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(stopped, true);
    assert.equal(prevented, true);
    assert.deepEqual(ancestorCalls, [parentA]);

    // Troca seleção para parentA e verifica que o mesmo listener delegado aponta para grandParent
    env.resetFrameCounters();
    overlay.setSelectedElement(parentA);
    env.flushRaf();
    assert.equal(env.metrics.addEventListenerCalls, 0, 'trocar seleção não deve registrar novos listeners');

    selectBadge.dispatchEvent('click', {
      target: { id: 'ajeito-badge-parent' },
      stopPropagation: () => {},
      preventDefault: () => {},
    });
    assert.deepEqual(ancestorCalls, [parentA, grandParent]);

    // Simula clique no botão de trava de proporção (#ajeito-btn-ratio-lock)
    assert.equal(overlay.isAspectLocked(), false);
    dimPill.dispatchEvent('click', {
      target: {
        closest: (sel) => (sel === '#ajeito-btn-ratio-lock' ? { id: 'ajeito-btn-ratio-lock' } : null),
      },
      stopPropagation: () => {},
      preventDefault: () => {},
    });
    assert.equal(overlay.isAspectLocked(), true);
    assert.equal(store.ratioLockCalls.length, 1);
    assert.equal(store.ratioLockCalls[0].locked, true);
  });

  it('hasQuickComponentBehaviors detecta sinais interativos sem chamar window.getComputedStyle', () => {
    const env = createInstrumentedEnv();
    const { hasQuickComponentBehaviors } = loadOverlayModules(env);

    // 1. Tag nativa interativa
    assert.equal(hasQuickComponentBehaviors(env.createElement('button')), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('a')), true);

    // 2. Role ARIA interativa
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { attrs: { role: 'tab' } })), true);

    // 3. Atributo de estado
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { attrs: { 'data-state': 'open' } })), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { attrs: { 'aria-expanded': 'false' } })), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { attrs: { 'data-open': 'false' } })), false);

    // 4. Classes Tailwind comportamentais
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { className: 'p-4 hover:bg-zinc-800' })), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { className: 'transition-all duration-200' })), true);

    // 5. Inline cursor: pointer e tabIndex >= 0
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { inlineCursor: 'pointer' })), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { tabIndex: 0 })), true);
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { tabIndex: -1 })), false);

    // 6. Fiber raso com event handler ou hook de estado
    const withHandler = env.createElement('div');
    withHandler.__reactFiber$test = {
      memoizedProps: { onClick: () => {} },
      type: 'div',
      memoizedState: null,
      return: null,
    };
    assert.equal(hasQuickComponentBehaviors(withHandler), true);

    const withHook = env.createElement('div');
    withHook.__reactFiber$test = {
      memoizedProps: {},
      type: function StatefulCard() {},
      memoizedState: { memoizedState: true },
      return: null,
    };
    assert.equal(hasQuickComponentBehaviors(withHook), true);

    // 7. Elemento estático sem sinais
    assert.equal(hasQuickComponentBehaviors(env.createElement('div', { className: 'flex gap-2 p-4' })), false);

    assert.equal(env.metrics.getComputedStyleCalls, 0, 'hasQuickComponentBehaviors nunca deve chamar getComputedStyle');
  });

  it('InstanceOutlines.measure() e apply() separam leitura e escrita e respeitam limite de 120', () => {
    const env = createInstrumentedEnv();
    const { InstanceOutlines } = loadOverlayModules(env);
    const layer = env.createElement('div');
    const outlines = new InstanceOutlines(layer);

    const els = Array.from({ length: 150 }, (_, i) =>
      env.makeConnectedElement('div', {
        rect: { top: (i % 15) * 40, left: Math.floor(i / 15) * 80, width: 60, height: 30 },
      })
    );

    outlines.setElements(els);
    env.resetFrameCounters();

    const rects = outlines.measure();
    assert.equal(rects.length, 120);
    assert.equal(env.metrics.writes, 0, 'measure() não deve realizar escritas no DOM/style');

    outlines.apply(rects);
    assert.equal(env.metrics.forcedReflows, 0, 'apply() após measure() não deve causar forced reflow');
  });
});
