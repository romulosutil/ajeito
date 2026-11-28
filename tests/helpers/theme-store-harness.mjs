/**
 * Harness dos testes de pré-carregamento de classes / tema do Tailwind: executa o SessionStore REAL
 * (transpilado como no bundle) e expõe, no MESMO escopo, o registro de cores custom de
 * `tailwind-colors.ts` e o leitor de tema de `tailwind-theme.ts`, que o `loadSessionStoreClass` padrão
 * não devolve. Elementos falsos em memória, sem navegador.
 */
import { bundleStyleCode, sessionStoreBundleCode } from './ts-modules.mjs';

const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (p) => p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/** Elemento falso com `style` (Proxy), `setProperty` com prioridade e atributos. */
export class FakeEl {
  constructor({ className = '', style, tag = 'BUTTON' } = {}) {
    this.tagName = tag;
    this.className = className;
    this.attrs = {};
    this.hasStyleAttr = false;
    this.styleData = {};
    this.importantProps = {};
    this.parentElement = null;
    this.parentNode = null;
    this.nextSibling = null;
    this.children = [];
    this.isConnected = true;
    const owner = this;
    this.style = new Proxy(this.styleData, {
      get: (t, k) => {
        if (k === 'setProperty') {
          return (name, value, priority) => {
            const key = camel(name);
            owner.hasStyleAttr = true;
            t[key] = String(value);
            owner.importantProps[key] = priority === 'important';
          };
        }
        return k in t ? t[k] : '';
      },
      set: (t, k, v) => {
        owner.hasStyleAttr = true;
        delete owner.importantProps[k];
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
  removeAttribute(name) {
    if (name === 'style') {
      this.hasStyleAttr = false;
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
    } else {
      delete this.attrs[name];
    }
  }
}

/** Storage em memória (API de localStorage) para os testes de persistência. */
export function makeMemoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    dump: () => Object.fromEntries(data),
  };
}

/**
 * Monta o ambiente: devolve `{ SessionStore, store, sheet, colors, theme, document, window }`.
 * `colors` = API de cores custom de tailwind-colors.ts; `theme` = leitor/carregador de tailwind-theme.ts.
 * `base` define o que `readBaseComputed` devolve por propriedade (computed do base sem estado).
 * `elementsBySelector` resolve `document.querySelector` (restauração da sessão).
 */
export function setupThemeStore({ base = {}, elementsBySelector = {}, windowExtra = {}, documentExtra = {} } = {}) {
  const sheet = { textContent: '' };
  const document = {
    head: { appendChild() {} },
    getElementById: (id) => (id === 'ajeito-preview-sheet' ? sheet : null),
    createElement: (tag) => (tag === 'style' ? sheet : new FakeEl({ tag: String(tag).toUpperCase() })),
    querySelector: (sel) => elementsBySelector[sel] || null,
    ...documentExtra,
  };
  const window = {
    innerWidth: 1280,
    innerHeight: 800,
    location: { href: 'http://localhost:3000/', pathname: '/' },
    getComputedStyle: () => ({ display: 'inline-block', getPropertyValue: () => '' }),
    ...windowExtra,
  };

  const deps = {
    window,
    document,
    HTMLElement: class HTMLElement {},
    buildDeterministicSelector: () => '#fake',
    detectComponentBehaviors: () => ({ activeStateTarget: 'default', detectedStates: [], behavioralClasses: [] }),
    extractComponentStack: () => [],
    findReactFiberOnElement: () => null,
    SelectionEngine: { detectListContext: () => ({ isLikelyListItem: false, listScope: 'all-items' }) },
  };
  const names = Object.keys(deps);
  const code = [
    bundleStyleCode('src-canvas/core/tailwind-colors.ts'),
    bundleStyleCode('src-canvas/core/tailwind-theme.ts'),
    sessionStoreBundleCode(),
    `return {
      SessionStore,
      colors: { setCustomTailwindColors, clearCustomTailwindColors, getCustomTailwindColors, getCustomTailwindPalette,
        findCustomTailwindToken, getTailwindCustomVersion, resolveTailwindColor, buildPreviewCss },
      theme: { readTailwindV4ThemeColors, loadTailwindV4ThemeColors, loadServerTailwindTheme },
    };`,
  ].join('\n');
  const out = new Function(...names, code)(...names.map((n) => deps[n]));
  const { SessionStore, colors, theme } = out;
  SessionStore.computeElementContrast = () => ({ contrastRatio: 21, wcagLevel: 'AAA' });
  colors.clearCustomTailwindColors();
  const store = new SessionStore();
  store.enableAutoPersistence(false);
  store.readBaseComputed = (_el, prop) => (prop in base ? base[prop] : '');
  return { SessionStore, store, sheet, colors, theme, document, window };
}
