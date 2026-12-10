/**
 * Overlay "aplicando no código" (src-canvas/ui/apply-lock.ts), trava global de interação
 * (src-canvas/core/interaction-lock.ts), plano montado no cliente (src-canvas/ui/apply-plan.ts) e
 * contagem de instâncias iguais na página (src-canvas/core/page-instances.ts).
 * Executa os módulos TS REAIS (transpilados como no bundle) sobre o DOM falso de tests/helpers/fake-dom.mjs.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { bundleStyleCode } from './helpers/ts-modules.mjs';
import { createFakeDom, FakeNode } from './helpers/fake-dom.mjs';


class FakeStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

function loadModules(rels, deps, names) {
  const keys = Object.keys(deps);
  const code = `${rels.map((r) => bundleStyleCode(r)).join('\n')}\nreturn { ${names.join(', ')} };`;
  return new Function(...keys, code)(...keys.map((k) => deps[k]));
}

/** Ambiente: DOM falso, timers manuais, relógio controlado e sessionStorage em memória. */
function makeEnv() {
  const dom = createFakeDom();
  const clock = { t: 1_000_000 };
  const timers = [];
  const storage = new FakeStorage();
  const deps = {
    window: dom.window,
    document: dom.document,
    sessionStorage: storage,
    // hud-helpers.ts real (SCOPE_LABELS, isSingleListItem); ícones só são usados dentro de funções.
    AjeitoIcons: {},
    setTimeout: (fn, ms) => {
      const t = { fn, ms, kind: 'timeout', cleared: false };
      timers.push(t);
      return t;
    },
    clearTimeout: (t) => t && (t.cleared = true),
    setInterval: (fn, ms) => {
      const t = { fn, ms, kind: 'interval', cleared: false };
      timers.push(t);
      return t;
    },
    clearInterval: (t) => t && (t.cleared = true),
  };
  const mods = loadModules(
    [
      'src-canvas/ui/html-escape.ts',
      'src-canvas/ui/floating-hud/hud-helpers.ts',
      'src-canvas/ui/apply-plan.ts',
      'src-canvas/core/interaction-lock.ts',
      'src-canvas/ui/apply-lock.ts',
    ],
    deps,
    [
      'ApplyLock',
      'InteractionLock',
      'formatElapsed',
      'buildApplyPlan',
      'renderApplyPlanHtml',
      'compactCssValue',
    ]
  );
  const container = new FakeNode('div', dom.document);
  dom.body.appendChild(container);
  const toasts = [];
  const lockChanges = [];
  const guard = new mods.InteractionLock(dom.window);
  const lock = new mods.ApplyLock(container, {
    guard,
    onToast: (m, v) => toasts.push([m, v]),
    onLockChange: (locked) => lockChanges.push(locked),
    now: () => clock.t,
  });
  const live = (kind) => timers.filter((t) => !t.cleared && t.kind === kind);
  return { ...mods, dom, clock, timers, live, storage, container, toasts, lockChanges, guard, lock };
}

/** Evento global (window) com espiões de preventDefault / stopImmediatePropagation. */
function fire(env, type, target, props = {}) {
  const spy = { immediate: 0 };
  const evt = env.dom.window.dispatch(type, {
    target,
    cancelable: true,
    stopImmediatePropagation() {
      spy.immediate++;
    },
    ...props,
  });
  return { evt, prevented: evt.defaultPrevented, stoppedImmediate: spy.immediate > 0 };
}

const mod = (over = {}) => ({
  id: 'ajeito-1',
  tagName: 'button',
  targetScope: 'instance-only',
  componentStack: [{ componentName: 'Button', fileName: 'src/components/ui/button.tsx', lineNumber: 18 }],
  styleDiff: { paddingTop: { before: '16px', after: '24px' } },
  ...over,
});

const payload = (mods = [mod()]) => ({ sessionId: 'ajeito-s1', modifications: mods });

const overlay = (env) => env.container.querySelector('.ajeito-apply-lock');
const text = (env, sel) => env.container.querySelector(sel)?.textContent ?? null;

describe('ApplyLock: apresentação e correlação do overlay', () => {
  let env;
  const attemptId = 'apply-attempt-from-wait';
  const sent = { ...payload(), attemptId };
  beforeEach(() => { env = makeEnv(); });

  it('abre um diálogo focado, apresenta o plano e bloqueia a interação', () => {
    env.lock.open(sent);
    const card = env.container.querySelector('.ajeito-apply-lock-card');
    assert.equal(card.getAttribute('role'), 'dialog');
    assert.equal(card.getAttribute('aria-modal'), 'true');
    assert.equal(env.dom.document.activeElement, card);
    assert.match(overlay(env).innerHTML, /Button/);
    assert.deepEqual(env.lockChanges, [true]);
  });

  it('respeita o identificador e aplica somente o resultado correspondente', () => {
    env.lock.open(sent);
    env.lock.handleApplyStatus({ phase: 'working', attemptId, message: 'Editando button.tsx' });
    env.lock.handleApplyStatus({ phase: 'delivered', attemptId });
    assert.equal(text(env, '.ajeito-apply-lock-status'), 'Editando button.tsx');
    env.lock.handleApplyStatus({ phase: 'done', sessionId: sent.sessionId });
    env.lock.handleApplyStatus({ phase: 'done', attemptId: 'another-attempt-id' });
    assert.equal(env.lock.isLocked(), true);
    env.lock.handleApplyStatus({ phase: 'done', attemptId });
    assert.equal(overlay(env), null);
    assert.equal(env.guard.isLocked(), false);
    assert.equal(env.live('interval').length, 0);
    assert.deepEqual(env.toasts.at(-1), ['Código atualizado.', 'success']);
  });

  it('Liberar tela destrava e esclarece que o agente pode continuar', () => {
    env.lock.open(sent);
    env.clock.t += 65_000;
    env.live('interval')[0].fn();
    assert.equal(text(env, '.ajeito-apply-lock-timer'), '01:05');
    env.container.querySelector('#ajeito-apply-lock-release').click();
    assert.equal(env.lock.isLocked(), false);
    assert.equal(env.guard.isLocked(), false);
    assert.match(env.toasts.at(-1)[0], /pode continuar/);
  });
});

describe('Plano de aplicação (apply-plan)', () => {
  const env = makeEnv();

  it('resume diffs (px compacto, rgb -> hex, estados, texto) e ignora pré-carregados/iguais', () => {
    const plan = env.buildApplyPlan(
      payload([
        mod({
          styleDiff: {
            paddingTop: { before: '16px', after: '24px' },
            backgroundColor: { before: 'rgb(255, 255, 255)', after: 'rgb(17, 17, 17)' },
            color: { before: '#000', after: '#000' },
            gap: { before: '8px', after: '8px', isPreloaded: true },
          },
        }),
        mod({
          id: 'ajeito-2',
          styleDiff: {},
          cascadeDiffs: { default: {}, hover: { backgroundColor: { before: 'transparent', after: '#2563eb' } } },
          textDiff: { changed: true, original: 'a', current: 'Comprar agora' },
        }),
      ])
    );
    assert.equal(plan.items[0].changes, 'padding-top 16→24px, fundo #ffffff→#111111');
    assert.equal(plan.items[0].scope, 'Só este item');
    assert.equal(plan.items[0].file, 'button.tsx:18');
    assert.equal(plan.items[1].changes, 'hover: fundo transparent→#2563eb, texto "Comprar agora"');
    assert.equal(env.compactCssValue('rgba(0, 0, 0, 0.5)'), '#00000080');
  });

  it('resume até 6 itens e descreve os escopos amplos sem inferir o total', () => {
    const mods = Array.from({ length: 8 }, (_, i) =>
      mod({ id: `m${i}`, pageInstances: { count: 8, matchStrategy: 'component' } })
    );
    mods[1].targetScope = 'component-definition';
    mods[2].targetScope = 'design-system-and-docs';
    mods[3].pageInstances = { count: 1, matchStrategy: 'classes' };
    const plan = env.buildApplyPlan(payload(mods));
    assert.equal(plan.items.length, 6);
    assert.equal(plan.more, 2);
    assert.equal(plan.items[0].scope, '8 instâncias iguais nesta tela');
    assert.equal(plan.items[1].scope, 'Componente em todo o produto');
    assert.equal(plan.items[2].scope, 'Tokens, componente, tela e documentação');
    assert.equal(plan.items[3].scope, 'Só este item');
    const html = env.renderApplyPlanHtml(plan);
    assert.equal((html.match(/ajeito-apply-plan-item"/g) || []).length, 6);
    assert.match(html, /e mais 2/);
  });

  it('"Lista → Só este" em Esta tela não anuncia as instâncias iguais', () => {
    const single = { isLikelyListItem: true, listScope: 'single-item', siblingCount: 3, itemIndex: 1 };
    const instances = { count: 3, matchStrategy: 'classes' };
    const plan = env.buildApplyPlan(
      payload([
        mod({ id: 'a', pageInstances: instances, listContext: single }),
        mod({ id: 'b', pageInstances: instances, listContext: { ...single, listScope: 'all-items' } }),
        mod({ id: 'c', pageInstances: instances, listContext: single, targetScope: 'component-definition' }),
      ])
    );
    assert.equal(plan.items[0].scope, 'Só este item');
    assert.equal(plan.items[1].scope, '3 itens da lista');
    assert.equal(plan.items[2].scope, 'Componente em todo o produto');
  });

  it('escapa nome de componente, arquivo e mudanças vindos da página', () => {
    const evil = '"><img src=x onerror=alert(1)>';
    const plan = env.buildApplyPlan(
      payload([
        mod({
          componentStack: [{ componentName: evil, fileName: `src/${evil}.tsx`, lineNumber: 1 }],
          textDiff: { changed: true, current: '<script>x</script>' },
        }),
      ])
    );
    const html = env.renderApplyPlanHtml(plan);
    assert.doesNotMatch(html, /<img|<script/);
    assert.match(html, /&quot;&gt;&lt;img/);

    // E no overlay aberto
    env.lock.open(payload([mod({ componentStack: [{ componentName: evil }] })]));
    assert.doesNotMatch(env.container.querySelector('.ajeito-apply-plan-list').innerHTML, /<img/);
    env.lock.release('user', null, false);
  });

  it('formatElapsed: mm:ss', () => {
    assert.equal(env.formatElapsed(0), '00:00');
    assert.equal(env.formatElapsed(65_400), '01:05');
    assert.equal(env.formatElapsed(11 * 60_000), '11:00');
  });
});

describe('InteractionLock: bloqueio de ponteiro, roda e teclado', () => {
  function setup() {
    const env = makeEnv();
    const card = new FakeNode('div', env.dom.document);
    card.innerHTML = '<ul data-ajeito-scroll="true"><li>x</li></ul><button id="b1">Liberar</button>';
    env.dom.body.appendChild(card);
    const page = new FakeNode('a', env.dom.document);
    env.dom.body.appendChild(page);
    return { env, card, page, btn: card.querySelector('#b1'), list: card.querySelector('ul') };
  }

  it('destravada: não interfere em nada', () => {
    const { env, page } = setup();
    for (const type of ['pointerdown', 'click', 'keydown', 'wheel']) {
      const r = fire(env, type, page, { key: 'z', ctrlKey: true });
      assert.equal(r.prevented, false, type);
      assert.equal(r.stoppedImmediate, false, type);
    }
  });

  it('travada: ponteiro/roda/toque fora do cartão são barrados antes de qualquer outro ouvinte', () => {
    const { env, card, page, btn } = setup();
    env.guard.lock(card);
    for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'touchstart', 'mousemove']) {
      const r = fire(env, type, page);
      assert.equal(r.prevented, true, type);
      assert.equal(r.stoppedImmediate, true, type);
    }
    const inside = fire(env, 'click', btn);
    assert.equal(inside.prevented, false, 'clique no botão do cartão passa');
    assert.equal(inside.stoppedImmediate, false);
    assert.equal(fire(env, 'wheel', page, { deltaY: 100 }).prevented, true, 'roda nunca rola a página');
  });

  it('roda dentro da lista do plano rola só a lista', () => {
    const { env, card, list } = setup();
    env.guard.lock(card);
    list.scrollTop = 0;
    const r = fire(env, 'wheel', list.children[0], { deltaY: 40 });
    assert.equal(r.prevented, true);
    assert.equal(list.scrollTop, 40);
  });

  it('teclado: atalhos do canvas (Ctrl+Z, Alt+L, setas, Esc) não chegam a ninguém; Enter no botão ativa; F5 passa', () => {
    const { env, card, page, btn } = setup();
    env.guard.lock(card);
    for (const props of [{ key: 'z', ctrlKey: true }, { key: 'l', altKey: true }, { key: 'ArrowDown' }, { key: 'Escape' }, { key: ' ' }]) {
      const r = fire(env, 'keydown', page, props);
      assert.equal(r.stoppedImmediate, true, JSON.stringify(props));
      assert.equal(r.prevented, true, JSON.stringify(props));
    }
    const ctrlZInside = fire(env, 'keydown', btn, { key: 'z', ctrlKey: true });
    assert.equal(ctrlZInside.stoppedImmediate, true, 'Ctrl+Z com foco no cartão também não vira undo');
    const enter = fire(env, 'keydown', btn, { key: 'Enter' });
    assert.equal(enter.stoppedImmediate, true);
    assert.equal(enter.prevented, false, 'Enter ativa o botão focado');
    const f5 = fire(env, 'keydown', page, { key: 'F5' });
    assert.equal(f5.prevented, false, 'recarregar continua funcionando');
  });

  it('Tab fica preso no cartão; foco que escapa volta para ele', () => {
    const { env, card, page, btn } = setup();
    env.guard.lock(card);
    const tab = fire(env, 'keydown', card, { key: 'Tab' });
    assert.equal(tab.prevented, true);
    assert.equal(env.dom.document.activeElement, btn);
    fire(env, 'focusin', page);
    assert.equal(env.dom.document.activeElement, card);
    env.guard.unlock();
    assert.equal(fire(env, 'keydown', page, { key: 'Tab' }).prevented, false);
  });

  it('registra os ouvintes de captura no window na construção (antes do EventShield/SelectionEngine)', () => {
    const { env } = setup();
    for (const type of ['pointerdown', 'click', 'keydown', 'wheel', 'focusin']) {
      assert.ok(env.dom.window.listenerCount(type) >= 1, type);
    }
    env.guard.destroy();
    assert.equal(env.dom.window.listenerCount('pointerdown'), 0);
  });
});

describe('Instâncias iguais na página (page-instances)', () => {
  function load() {
    const dom = createFakeDom();
    dom.document.querySelectorAll = (sel) => dom.body.querySelectorAll(sel);
    const mods = loadModules(
      [
        'src-canvas/core/fiber-inspector/source-paths.ts',
        'src-canvas/core/fiber-inspector/fiber-nodes.ts',
        'src-canvas/core/page-instances.ts',
      ],
      { window: dom.window, document: dom.document, HTMLElement: FakeNode },
      ['findPageInstances', 'normalizeClassList', 'PAGE_INSTANCES_MAX_MATCHES']
    );
    return { ...mods, dom };
  }
  const el = (dom, tag, cls, parent = dom.body) => {
    const n = new FakeNode(tag, dom.document);
    if (cls !== undefined) n.setAttribute('class', cls);
    parent.appendChild(n);
    return n;
  };
  const withFiber = (node, compName, file, line) => {
    function Comp() {}
    Object.defineProperty(Comp, 'name', { value: compName });
    const comp = { type: Comp, _debugSource: { fileName: `/home/u/app/${file}`, lineNumber: 1 }, return: null };
    node['__reactFiber$x1'] = { type: node.tagName.toLowerCase(), return: comp, _debugSource: { fileName: `/home/u/app/${file}`, lineNumber: line } };
    return node;
  };

  it('com fiber: mesmo componente (nome + arquivo) e mesmo local do JSX', () => {
    const { dom, findPageInstances } = load();
    const items = [1, 2, 3].map(() => withFiber(el(dom, 'li', `item ${Math.random()}`), 'ListItem', 'src/list.tsx', 12));
    withFiber(el(dom, 'li'), 'MenuItem', 'src/menu.tsx', 12); // outro componente
    withFiber(el(dom, 'li'), 'ListItem', 'src/list.tsx', 30); // outro <li> do mesmo componente
    withFiber(el(dom, 'span'), 'ListItem', 'src/list.tsx', 12); // outra tag
    const res = findPageInstances(items[1]);
    assert.equal(res.matchStrategy, 'component');
    assert.equal(res.count, 3, 'classes diferentes não importam com fiber');
    assert.ok(res.elements.includes(items[1]), 'inclui o próprio elemento');
  });

  it('sem fiber: mesma tag + mesma lista de classes (ordenada), ignora o canvas e classes ajeito-*', () => {
    const { dom, findPageInstances, normalizeClassList } = load();
    const a = el(dom, 'button', 'btn primary');
    el(dom, 'button', 'primary  btn ajeito-hover');
    el(dom, 'button', 'btn');
    el(dom, 'a', 'btn primary');
    const root = el(dom, 'div');
    root.setAttribute('id', 'ajeito-root');
    el(dom, 'button', 'btn primary', root);
    const res = findPageInstances(a);
    assert.equal(res.matchStrategy, 'classes');
    assert.equal(res.count, 2);
    assert.equal(normalizeClassList(' b a  b ajeito-x '), 'a b');
    // Classes originais do registro (antes da prévia) prevalecem sobre o atributo atual
    a.setAttribute('class', 'btn primary ring-2');
    assert.equal(findPageInstances(a, { originalClasses: 'btn primary' }).count, 2);
  });

  it('elemento sem classe e sem fiber conta só ele; varredura limitada a 500', () => {
    const { dom, findPageInstances, PAGE_INSTANCES_MAX_MATCHES } = load();
    const bare = el(dom, 'div');
    el(dom, 'div');
    assert.deepEqual(findPageInstances(bare), { count: 1, matchStrategy: 'classes', elements: [bare] });
    const first = el(dom, 'p', 'row');
    for (let i = 0; i < 620; i++) el(dom, 'p', 'row');
    const res = findPageInstances(first);
    assert.equal(PAGE_INSTANCES_MAX_MATCHES, 500);
    assert.equal(res.count, 500);
    assert.ok(res.elements.includes(first));
  });

  it('React 19 _debugStack: casa por componente + arquivo + linha e evita parse em componentes diferentes', () => {
    const dom = createFakeDom();
    dom.document.querySelectorAll = (sel) => dom.body.querySelectorAll(sel);
    const parsedStacks = [];
    const code = [
      bundleStyleCode('src-canvas/core/fiber-inspector/source-paths.ts'),
      `const __origParse = parseReact19DebugStack;
       parseReact19DebugStack = function(s) { __onParse(s); return __origParse(s); };`,
      bundleStyleCode('src-canvas/core/fiber-inspector/fiber-nodes.ts'),
      bundleStyleCode('src-canvas/core/page-instances.ts'),
      'return { findPageInstances };',
    ].join('\n');
    const { findPageInstances } = new Function('window', 'document', 'HTMLElement', '__onParse', code)(
      dom.window,
      dom.document,
      FakeNode,
      (s) => parsedStacks.push(s)
    );

    const withReact19Fiber = (node, compName, file, line, fiberKey = '__reactFiber$r19') => {
      function Comp() {}
      Object.defineProperty(Comp, 'name', { value: compName });
      const comp = {
        type: Comp,
        _debugStack: { stack: `Error\n    at ${compName} (http://localhost:5173/${file}:5:3)` },
        return: null,
      };
      node[fiberKey] = {
        type: node.tagName.toLowerCase(),
        return: comp,
        _debugStack: { stack: `Error\n    at ${node.tagName.toLowerCase()} (http://localhost:5173/${file}:${line}:7)` },
      };
      return node;
    };

    const a = withReact19Fiber(el(dom, 'div'), 'Card', 'src/Card.tsx', 18);
    const b = withReact19Fiber(el(dom, 'div'), 'Card', 'src/Card.tsx', 18);
    withReact19Fiber(el(dom, 'div'), 'Card', 'src/Card.tsx', 42); // outra linha no mesmo componente
    for (let i = 0; i < 15; i++) {
      withReact19Fiber(el(dom, 'div'), 'OtherComp', `src/Other${i}.tsx`, 10 + i);
    }

    const res = findPageInstances(a);
    assert.equal(res.matchStrategy, 'component');
    assert.deepEqual(res.elements, [a, b]);
    assert.equal(res.count, 2);
    assert.equal(
      parsedStacks.some((s) => s.includes('OtherComp')),
      false,
      'parseReact19DebugStack não deve rodar em candidatos com componente dono diferente'
    );
    assert.equal(parsedStacks.length, 3, 'stacks repetidos devem ser parseados apenas uma vez por varredura');
  });

  it('multi-root React: candidatos com sufixo __reactFiber$ distinto ainda casam via fallback', () => {
    const { dom, findPageInstances } = load();
    const attach = (node, key, compName, file, line) => {
      function Comp() {}
      Object.defineProperty(Comp, 'name', { value: compName });
      const comp = { type: Comp, _debugSource: { fileName: `/app/${file}`, lineNumber: 1 }, return: null };
      node[key] = { type: node.tagName.toLowerCase(), return: comp, _debugSource: { fileName: `/app/${file}`, lineNumber: line } };
      return node;
    };
    const root1 = attach(el(dom, 'button'), '__reactFiber$rootA', 'ActionBtn', 'src/ActionBtn.tsx', 9);
    const root2 = attach(el(dom, 'button'), '__reactFiber$rootB', 'ActionBtn', 'src/ActionBtn.tsx', 9);
    attach(el(dom, 'button'), '__reactFiber$rootC', 'OtherBtn', 'src/OtherBtn.tsx', 9);

    const res = findPageInstances(root1);
    assert.equal(res.matchStrategy, 'component');
    assert.deepEqual(res.elements, [root1, root2]);
  });

  it('estratégia classes exclui candidato com mesmas classes que possui componente React', () => {
    const { dom, findPageInstances } = load();
    const plain1 = el(dom, 'div', 'pill active');
    const plain2 = el(dom, 'div', 'active pill');
    const reactOwned = withFiber(el(dom, 'div', 'pill active'), 'StatusBadge', 'src/Badge.tsx', 7);
    // Elemento com fiber host sem componente de usuário continua na estratégia classes
    const hostOnly = el(dom, 'div', 'pill active');
    hostOnly['__reactFiber$x1'] = { type: 'div', return: null };

    const res = findPageInstances(plain1);
    assert.equal(res.matchStrategy, 'classes');
    assert.deepEqual(res.elements, [plain1, plain2, hostOnly]);
    assert.equal(res.elements.includes(reactOwned), false);
  });
});
