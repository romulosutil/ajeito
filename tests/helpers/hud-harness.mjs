/**
 * Harness para testar o FloatingHUD REAL com DOM falso (tests/helpers/fake-dom.mjs): monta HUD +
 * SessionStore reais, elementos de app falsos e utilitários para simular o uso do HUD
 * (encontrar controles, disparar `input`/`change`/`click`, trocar a seleção).
 */
import { FakeNode, createFakeDom, makeEvent } from './fake-dom.mjs';
import { loadFloatingHudClasses } from './ts-modules.mjs';

/** Valores base (computed SEM estado) usados por `readBaseComputed` e `getComputedStyle`. */
export const BASE_STYLE = {
  backgroundColor: 'rgb(255, 255, 255)',
  color: 'rgb(15, 23, 42)',
  borderColor: 'rgb(203, 213, 225)',
  fontSize: '16px',
  fontWeight: '400',
  fontFamily: 'Arial, sans-serif',
  opacity: '1',
  padding: '0px',
  paddingTop: '0px',
  gap: '0px',
  borderRadius: '0px',
  borderWidth: '0px',
  borderTopStyle: 'none',
  borderStyle: 'none',
  backgroundImage: 'none',
  cursor: 'default',
  transitionProperty: 'all',
  transitionDuration: '0s',
  transitionTimingFunction: 'ease',
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'normal',
  justifyContent: 'normal',
  overflow: 'visible',
};

/**
 * Compilar o bundle do HUD custa ~300 ms: compila UMA vez e redireciona `window`/`document` do
 * módulo para o DOM falso do harness corrente (proxies). Os testes de um arquivo rodam em série.
 */
let current = null;
let loaded = null;
const forward = (key) =>
  new Proxy(
    {},
    {
      get: (_t, k) => current[key][k],
      set: (_t, k, v) => {
        current[key][k] = v;
        return true;
      },
      has: (_t, k) => k in current[key],
    }
  );

function loadShared() {
  if (!loaded) {
    loaded = loadFloatingHudClasses({ window: forward('window'), document: forward('document'), HTMLElement: FakeNode });
    // Contraste real depende de layout/imagem: irrelevante para o isolamento de alvo.
    // Devolve as cores recebidas no tooltip: o badge de contraste fica "assinado" pelos inputs de origem.
    loaded.SessionStore.computeElementContrast = (_el, fg, bg) => ({
      contrastRatio: 21,
      wcagLevel: 'AAA',
      foregroundHex: fg || 'fg-herdado',
      backgroundHex: bg || 'bg-herdado',
      backgroundType: 'solid',
    });
  }
  return loaded;
}

export function createHudHarness() {
  const dom = createFakeDom();
  const { window, document, body } = dom;
  current = dom;

  const app = new FakeNode('main', document);
  app.setAttribute('id', 'app');
  body.appendChild(app);
  const uiLayer = new FakeNode('div', document);
  body.appendChild(uiLayer);

  window.computedFor = (el) =>
    new Proxy(
      {},
      {
        get: (_t, k) => {
          if (k === 'getPropertyValue') return (p) => window.computedFor(el)[p.replace(/-([a-z])/g, (_, c) => c.toUpperCase())];
          const inline = el && el.style ? el.style[k] : '';
          return inline || (el && el.computedBase && el.computedBase[k]) || BASE_STYLE[k] || '';
        },
      }
    );

  const { SessionStore, FloatingHUD, setCustomTailwindColors, clearCustomTailwindColors } = loadShared();
  clearCustomTailwindColors(); // o registro de cores do tema é global do módulo: cada harness começa limpo

  const store = new SessionStore();
  store.enableAutoPersistence(false);
  store.readBaseComputed = (_el, prop) => (prop in BASE_STYLE ? BASE_STYLE[prop] : '');

  const shield = { setInlineEditingText() {}, calls: [] };
  const toasts = [];
  let overlayUpdates = 0;
  const hud = new FloatingHUD(
    uiLayer,
    store,
    shield,
    () => {
      overlayUpdates += 1;
    },
    undefined,
    undefined,
    undefined,
    (msg) => toasts.push(msg)
  );

  let seq = 0;
  function makeEl(name = `el${seq + 1}`, opts = {}) {
    seq += 1;
    const el = new FakeNode(opts.tag || 'div', document);
    el.setAttribute('id', name);
    el.setAttribute('class', opts.className || `box-${name}`);
    if (opts.style) el.setAttribute('style', opts.style);
    (opts.parent || app).appendChild(el);
    return el;
  }

  const api = {
    ...dom,
    app,
    uiLayer,
    SessionStore,
    FloatingHUD,
    store,
    hud,
    toasts,
    makeEl,
    /** Registra cores do tema do projeto (tailwind.config / @theme) como o servidor/CSS fariam. */
    setThemeColors(colors, source = 'config') {
      return setCustomTailwindColors(source, colors);
    },
    get overlayUpdates() {
      return overlayUpdates;
    },
    /** Raiz do DOM do HUD (onde os controles são renderizados). */
    get hudEl() {
      return hud.hudEl;
    },
    find: (sel) => hud.hudEl.querySelector(sel),
    findAll: (sel) => hud.hudEl.querySelectorAll(sel),
    /** Menu de presets (elemento único no ui-layer). */
    get menuEl() {
      return hud.menuEl;
    },
    fire(node, type, props = {}) {
      return node.dispatchEvent(makeEvent(type, { target: node, ...props }));
    },
    /** Digita um valor no input e dispara `input` (edição contínua). */
    typeInput(node, value) {
      node.value = String(value);
      return api.fire(node, 'input');
    },
    /** Confirma o valor com `change` (fechar o seletor nativo / blur / Enter). */
    commit(node, value) {
      if (value !== undefined) node.value = String(value);
      return api.fire(node, 'change');
    },
    select(el, all) {
      hud.showForElement(el, null, all);
    },
    /** Snapshot comparável do que o Ajeito sabe/aplicou num elemento. */
    snapshot(el) {
      const rec = store.getRecordForElement(el);
      return JSON.stringify({
        style: el.getAttribute('style'),
        attrs: { ...el.attrs },
        styleDiff: rec ? rec.styleDiff : null,
        cascadeDiffs: rec ? rec.cascadeDiffs : null,
        canvasActions: rec ? rec.canvasActions : null,
      });
    },
    /** Entrada do payload enviado ao agente para o elemento (ou undefined se não há modificação). */
    payloadFor(el) {
      return store.buildPayload().modifications.find((m) => m.selectorPath === `#${el.id}`);
    },
    diffOf(el, prop, state = 'default') {
      const rec = store.getRecordForElement(el);
      return rec && rec.cascadeDiffs && rec.cascadeDiffs[state] ? rec.cascadeDiffs[state][prop] : undefined;
    },
    /** Props (sem pré-carregadas) escritas em qualquer estado do elemento. */
    writtenProps(el) {
      const rec = store.getRecordForElement(el);
      const out = [];
      if (!rec) return out;
      for (const [st, branch] of Object.entries(rec.cascadeDiffs || {})) {
        for (const [p, d] of Object.entries(branch || {})) if (!d.isPreloaded) out.push(`${st}:${p}`);
      }
      return out.sort();
    },
  };
  return api;
}
