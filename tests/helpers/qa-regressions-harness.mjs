/**
 * Helpers e fontes compartilhados pelos testes de regressão QA (`tests/qa-regressions-*.test.mjs`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './session-store-source.mjs';
import { loadPureModule } from './ts-modules.mjs';
import { readFloatingHudSource } from './floating-hud-source.mjs';
import { readShadowHostSource } from './shadow-host-source.mjs';

export const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
export const src = (p) => fs.readFileSync(p, 'utf8');
export const sessionStoreTs = readSessionStoreSource();
export const floatingHudTs = readFloatingHudSource();
export const eventShieldTs = src('src-canvas/core/event-shield.ts');
export const selectionOverlayTs = src('src-canvas/ui/selection-overlay.ts');
export const layersDrawerTs = src('src-canvas/ui/layers-drawer.ts');
export const htmlEscapeTs = src('src-canvas/ui/html-escape.ts');
export const topbarTs = src('src-canvas/ui/topbar-bridge.ts');
export const indexTs = src('src-canvas/index.ts');
export const selectionEngineTs = src('src-canvas/core/selection-engine.ts');

export { readFloatingHudSource, readSessionStoreSource, readShadowHostSource };

// Asserts de regex sem despejar o arquivo inteiro (fonte/bundle têm centenas de KB) na falha.
export const preview = (text) => (text.length > 200 ? `${text.slice(0, 120)}… (${text.length} chars)` : text);
export function match(text, re, msg) {
  assert.ok(re.test(text), msg || `esperava ${re} em: ${preview(text)}`);
}
export function noMatch(text, re, msg) {
  assert.ok(!re.test(text), msg || `não esperava ${re} em: ${preview(text)}`);
}

// ---------------------------------------------------------------------------
// Helpers de extração
// ---------------------------------------------------------------------------

/** Recorta um bloco do texto a partir do cabeçalho até a primeira `}` na indentação dada. */
export function extractBlock(text, headerRegex, indent, fromIndex = 0) {
  const re = new RegExp(headerRegex.source, headerRegex.flags.includes('m') ? headerRegex.flags : headerRegex.flags + 'm');
  re.lastIndex = 0;
  const sliceFrom = text.slice(fromIndex);
  const m = re.exec(sliceFrom);
  assert.ok(m, `cabeçalho não encontrado: ${headerRegex}`);
  const start = fromIndex + m.index;
  const endMarker = `\n${indent}}`;
  const end = text.indexOf(endMarker, start);
  assert.ok(end > start, `fim do bloco não encontrado: ${headerRegex}`);
  return text.slice(start, end + endMarker.length).trim();
}

/** Transforma um método de classe do bundle (4 espaços) em função executável. */
export function methodFromBundle(name, deps = {}, fromIndex = 0) {
  const block = extractBlock(bundle, new RegExp(`^    (?:static )?${name}\\([^)]*\\) \\{`), '    ', fromIndex);
  const code = block.replace(/^static\s+/, '');
  const names = Object.keys(deps);
  return new Function(...names, `return function ${code};`)(...names.map((n) => deps[n]));
}

/** Transforma uma função top-level do bundle (2 espaços) em função executável. */
export function functionFromBundle(name) {
  const block = extractBlock(bundle, new RegExp(`^  function ${name}\\([^)]*\\) \\{`), '  ');
  return new Function(`return ${block};`)();
}

// Elemento DOM falso com `style` (camelCase) e atributo `style` serializado/parseado.
const kebab = (p) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (p) => p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
export class FakeEl {
  constructor(attrs = {}) {
    this.attrs = {};
    this.hasStyleAttr = false;
    this.styleData = {};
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
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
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
}

export const spy = () => {
  const fn = (...args) => {
    fn.calls.push(args);
  };
  fn.calls = [];
  return fn;
};

// Funções reutilizadas
// Funções puras do módulo tailwind-colors.ts: o método estático SessionStore.parseCssColorToRgb só delega a ele
export const { parseCssColorToRgb, parseCssColorToRgba, compositeLayers } = await loadPureModule('src-canvas/core/tailwind-colors.ts');
export const relativeLuminance = methodFromBundle('relativeLuminance');
export const contrastRatio = (a, b) => {
  const l1 = relativeLuminance(...a);
  const l2 = relativeLuminance(...b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

export function runRecordNudge(styleDiff, dx, dy, exact = false, override) {
  const body = { tagName: 'BODY' };
  const el = { parentElement: body };
  const record = { styleDiff };
  const log = [];
  const recordNudgeOffset = methodFromBundle('recordNudgeOffset', { document: { body }, window: {} });
  const ctx = {
    ensureRecord: () => record,
    addActionFlag: (_r, flag) => log.push(`flag:${flag}`),
    persistToLocalStorage: () => log.push('persist'),
    emitChange: () => log.push('emit'),
  };
  const result = recordNudgeOffset.call(ctx, el, dx, dy, exact, override);
  return { result, record, log };
}
