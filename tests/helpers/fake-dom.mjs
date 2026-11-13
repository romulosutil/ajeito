/**
 * DOM falso mínimo para executar o FloatingHUD REAL (src-canvas/ui/floating-hud.ts transpilado como no
 * bundle) sem navegador e sem dependências: parser de HTML suficiente para o markup do HUD
 * (`innerHTML` -> árvore), `querySelector(All)` com seletores simples (tag, #id, .classe, [attr],
 * [attr="v"], listas com vírgula e descendente por espaço), eventos com bubbling, `dataset`,
 * `classList`, `style` e `isConnected` por cadeia de pais até o `body`.
 */

const VOID_TAGS = new Set(['INPUT', 'BR', 'IMG', 'HR', 'META', 'LINK']);

const camel = (p) => p.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function decodeEntities(s) {
  return String(s)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const TOKEN_RE =
  /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=\/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*(\/?)>|([^<]+|<)/g;
const ATTR_RE = /([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;

// --------------------------------------------------------------------------------------------
// Seletores
// --------------------------------------------------------------------------------------------
function parseCompound(src) {
  const c = { tag: null, id: null, classes: [], attrs: [] };
  const re = /^([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/y;
  let m;
  re.lastIndex = 0;
  while (re.lastIndex < src.length && (m = re.exec(src))) {
    if (m[1]) c.tag = m[1].toUpperCase();
    else if (m[2]) c.id = m[2];
    else if (m[3]) c.classes.push(m[3]);
    else if (m[4]) c.attrs.push({ name: m[4], value: m[5] ?? m[6] ?? m[7] ?? null });
  }
  if (re.lastIndex !== src.length) throw new Error(`Seletor não suportado pelo fake-dom: ${src}`);
  return c;
}

function matchCompound(node, c) {
  if (c.tag && node.tagName !== c.tag) return false;
  if (c.id && node.getAttribute('id') !== c.id) return false;
  for (const cls of c.classes) if (!node.classList.contains(cls)) return false;
  for (const a of c.attrs) {
    const v = node.getAttribute(a.name);
    if (v === null) return false;
    if (a.value !== null && v !== a.value) return false;
  }
  return true;
}

function parseSelector(sel) {
  return String(sel)
    .split(',')
    .map((part) => part.trim().split(/\s+/).map(parseCompound));
}

function matchesComplex(node, chain, scope) {
  // `chain` = compostos separados por descendente; o último casa com `node`.
  let i = chain.length - 1;
  if (!matchCompound(node, chain[i])) return false;
  let cur = node.parentNode;
  i -= 1;
  while (i >= 0) {
    while (cur && cur !== scope && !matchCompound(cur, chain[i])) cur = cur.parentNode;
    if (!cur || cur === scope) return false;
    cur = cur.parentNode;
    i -= 1;
  }
  return true;
}

// --------------------------------------------------------------------------------------------
// Nós
// --------------------------------------------------------------------------------------------
export class FakeNode {
  constructor(tag = 'div', ownerDoc = null) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDoc = ownerDoc;
    this.attrs = {};
    this.childNodes = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.styleData = {};
    this.hasStyleAttr = false;
    this._text = '';
    this.value = '';
    this.min = '';
    this.max = '';
    const owner = this;
    this.style = new Proxy(this.styleData, {
      get: (t, k) => {
        if (k === 'setProperty') return (n, v) => owner.style[camel(n)] = v;
        if (k === 'removeProperty') return (n) => { owner.style[camel(n)] = ''; };
        if (k === 'getPropertyValue') return (n) => t[camel(n)] || '';
        return k in t ? t[k] : '';
      },
      set: (t, k, v) => {
        owner.hasStyleAttr = true;
        if (v === '' || v == null) delete t[k];
        else t[k] = String(v);
        return true;
      },
    });
  }

  // --- hierarquia
  get parentElement() {
    return this.parentNode && this.parentNode.tagName ? this.parentNode : null;
  }
  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }
  get nodeType() {
    return 1;
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.childNodes.indexOf(this);
    return this.parentNode.childNodes[i + 1] || null;
  }
  get isConnected() {
    let n = this;
    while (n) {
      if (n.isDocumentRoot) return true;
      n = n.parentNode;
    }
    return false;
  }
  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  removeChild(child) {
    const i = this.childNodes.indexOf(child);
    if (i >= 0) this.childNodes.splice(i, 1);
    child.parentNode = null;
    return child;
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  insertBefore(child, ref) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(child);
    else this.childNodes.splice(i, 0, child);
    return child;
  }
  contains(other) {
    for (let n = other; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  getRootNode() {
    let n = this;
    while (n.parentNode) n = n.parentNode;
    return n;
  }

  // --- atributos
  get id() {
    return this.getAttribute('id') || '';
  }
  set id(v) {
    this.setAttribute('id', v);
  }
  get className() {
    return this.getAttribute('class') || '';
  }
  set className(v) {
    this.setAttribute('class', v);
  }
  get title() {
    return this.getAttribute('title') || '';
  }
  set title(v) {
    this.setAttribute('title', v);
  }
  get hidden() {
    return this.hasAttribute('hidden');
  }
  set hidden(v) {
    if (v) this.setAttribute('hidden', '');
    else this.removeAttribute('hidden');
  }
  get classList() {
    const owner = this;
    const list = () => owner.className.split(/\s+/).filter(Boolean);
    const write = (arr) => owner.setAttribute('class', arr.join(' '));
    return new Proxy(
      {
        add: (...c) => write([...new Set([...list(), ...c])]),
        remove: (...c) => write(list().filter((x) => !c.includes(x))),
        contains: (c) => list().includes(c),
        toggle: (c, force) => {
          const has = list().includes(c);
          const want = force === undefined ? !has : force;
          write(want ? [...new Set([...list(), c])] : list().filter((x) => x !== c));
          return want;
        },
      },
      {
        get: (t, k) => (k in t ? t[k] : /^\d+$/.test(String(k)) ? list()[Number(k)] : k === 'length' ? list().length : undefined),
      }
    );
  }
  get dataset() {
    const owner = this;
    return new Proxy(
      {},
      {
        get: (_t, k) => {
          const v = owner.getAttribute(`data-${kebab(String(k))}`);
          return v === null ? undefined : v;
        },
        set: (_t, k, v) => {
          owner.setAttribute(`data-${kebab(String(k))}`, v);
          return true;
        },
      }
    );
  }
  setAttribute(name, value) {
    if (name === 'style') {
      for (const k of Object.keys(this.styleData)) delete this.styleData[k];
      this.hasStyleAttr = true;
      for (const decl of String(value).split(';')) {
        const i = decl.indexOf(':');
        if (i > 0) this.styleData[camel(decl.slice(0, i).trim())] = decl.slice(i + 1).trim();
      }
    } else {
      this.attrs[name] = String(value);
      if (name === 'value' && this.tagName === 'INPUT') this.value = String(value);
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
    } else delete this.attrs[name];
  }

  // --- conteúdo
  get textContent() {
    if (this.childNodes.length === 0) return this._text;
    return this.childNodes.map((n) => (n.nodeType === 3 ? n.data : n.textContent)).join('');
  }
  set textContent(v) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this._text = String(v);
  }
  get innerHTML() {
    return this._html ?? '';
  }
  set innerHTML(html) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this._text = '';
    this._html = String(html);
    this._parseInto(String(html));
  }
  _parseInto(html) {
    const stack = [this];
    TOKEN_RE.lastIndex = 0;
    let m;
    while ((m = TOKEN_RE.exec(html))) {
      const [full, closeTag, openTag, attrSrc, selfClose, text] = m;
      const top = stack[stack.length - 1];
      if (full.startsWith('<!--')) continue;
      if (closeTag) {
        const up = closeTag.toUpperCase();
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i].tagName === up) {
            stack.length = i;
            break;
          }
        }
      } else if (openTag) {
        const node = new FakeNode(openTag, this.ownerDoc);
        ATTR_RE.lastIndex = 0;
        let a;
        while ((a = ATTR_RE.exec(attrSrc || ''))) {
          node.setAttribute(a[1], decodeEntities(a[2] ?? a[3] ?? a[4] ?? ''));
        }
        top.appendChild(node);
        if (!selfClose && !VOID_TAGS.has(node.tagName)) stack.push(node);
      } else if (text) {
        top.appendChild({ nodeType: 3, data: decodeEntities(text), parentNode: null });
      }
    }
  }

  // --- consulta
  querySelectorAll(sel) {
    const chains = parseSelector(sel);
    const out = [];
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType !== 1) continue;
        if (chains.some((ch) => matchesComplex(c, ch, this))) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
  closest(sel) {
    const chains = parseSelector(sel);
    for (let n = this; n && n.nodeType === 1; n = n.parentNode) {
      if (chains.some((ch) => matchesComplex(n, ch, null))) return n;
    }
    return null;
  }

  // --- eventos
  addEventListener(type, fn, opts) {
    const capture = opts === true || Boolean(opts && opts.capture);
    const list = this.listeners.get(type) || [];
    if (!list.some((l) => l.fn === fn && l.capture === capture)) list.push({ fn, capture });
    this.listeners.set(type, list);
  }
  removeEventListener(type, fn, opts) {
    const capture = opts === true || Boolean(opts && opts.capture);
    const list = this.listeners.get(type) || [];
    this.listeners.set(
      type,
      list.filter((l) => !(l.fn === fn && l.capture === capture))
    );
  }
  listenerCount(type) {
    return (this.listeners.get(type) || []).length;
  }
  dispatchEvent(evt) {
    evt.target = evt.target || this;
    let stopped = false;
    const origStop = evt.stopPropagation;
    evt.stopPropagation = () => {
      stopped = true;
      origStop?.call(evt);
    };
    for (let n = this; n && !stopped; n = n.parentNode) {
      evt.currentTarget = n;
      for (const l of [...(n.listeners.get(evt.type) || [])]) l.fn.call(n, evt);
      if (evt.bubbles === false) break;
    }
    return !evt.defaultPrevented;
  }
  click() {
    this.dispatchEvent(makeEvent('click'));
  }
  focus() {
    this.ownerDoc && (this.ownerDoc.activeElement = this);
  }
  blur() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20, x: 0, y: 0 };
  }
  get offsetWidth() {
    return 100;
  }
  get offsetHeight() {
    return 20;
  }
  get scrollWidth() {
    return 100;
  }
  composedPathFor() {
    const p = [];
    for (let n = this; n; n = n.parentNode) p.push(n);
    return p;
  }
}

export function makeEvent(type, props = {}) {
  const evt = {
    type,
    bubbles: true,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {},
    composedPath() {
      return this.target && this.target.composedPathFor ? this.target.composedPathFor() : [];
    },
    ...props,
  };
  return evt;
}

/** Cria document/window/body falsos, com `window.dispatch(type, props)` para eventos globais. */
export function createFakeDom() {
  const doc = { activeElement: null, pointerLockElement: null };
  const body = new FakeNode('body', doc);
  body.isDocumentRoot = true;
  const documentListeners = new Map();
  const windowListeners = new Map();

  const makeTarget = (map) => ({
    addEventListener(type, fn, opts) {
      const capture = opts === true || Boolean(opts && opts.capture);
      const list = map.get(type) || [];
      if (!list.some((l) => l.fn === fn && l.capture === capture)) list.push({ fn, capture });
      map.set(type, list);
    },
    removeEventListener(type, fn, opts) {
      const capture = opts === true || Boolean(opts && opts.capture);
      map.set(
        type,
        (map.get(type) || []).filter((l) => !(l.fn === fn && l.capture === capture))
      );
    },
    listenerCount: (type) => (map.get(type) || []).length,
    dispatch(type, props = {}) {
      const evt = makeEvent(type, props);
      for (const l of [...(map.get(type) || [])]) l.fn(evt);
      return evt;
    },
  });

  Object.assign(doc, makeTarget(documentListeners), {
    body,
    documentElement: body,
    createElement: (tag) => new FakeNode(tag, doc),
    getElementById: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    exitPointerLock() {
      doc.pointerLockElement = null;
    },
  });

  const win = Object.assign(makeTarget(windowListeners), {
    innerWidth: 1280,
    innerHeight: 800,
    location: { href: 'http://localhost:3000/' },
    getComputedStyle: (el) => win.computedFor(el),
    computedFor: () => ({}),
  });
  return { document: doc, window: win, body, doc };
}
