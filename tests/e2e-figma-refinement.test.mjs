import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { safeWriteFile, validateHtmlAst, validateJsxAst } from '../scripts/ast-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROTOTYPE_INDEX_PATH = path.join(ROOT_DIR, 'prototype', 'index.html');
const CANVAS_BUNDLE_PATH = path.join(ROOT_DIR, 'scripts', 'ajeito-canvas.js');
const SERVER_SCRIPT_PATH = path.join(ROOT_DIR, 'scripts', 'ajeito-server.mjs');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lê um stream SSE mínimo via `fetch` para capturar o evento `apply` em tempo real.
 */
async function openSSE(baseUrl, role) {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}/events?role=${role}`, { signal: controller.signal });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const events = [];
  const waiters = [];
  let buffer = '';

  const flushWaiters = () => {
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      const idx = events.findIndex((e, j) => j >= w.from && e.event === w.name);
      if (idx !== -1) {
        waiters.splice(i, 1);
        clearTimeout(w.timer);
        w.resolve(events[idx]);
      }
    }
  };

  (async () => {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let sep;
        while ((sep = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          let name = 'message';
          const dataLines = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) name = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (dataLines.length === 0) continue;
          let data = dataLines.join('\n');
          try {
            data = JSON.parse(data);
          } catch {}
          events.push({ event: name, data });
          flushWaiters();
        }
      }
    } catch {
      // Stream encerrado via AbortController
    }
  })();

  return {
    waitFor(name, timeoutMs = 4000, fromIndex = 0) {
      const existing = events.find((e, j) => j >= fromIndex && e.event === name);
      if (existing) return Promise.resolve(existing);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Timeout aguardando evento SSE "${name}"`));
        }, timeoutMs);
        waiters.push({ name, from: fromIndex, resolve, timer });
      });
    },
    close() {
      controller.abort();
    },
  };
}

/**
 * Cria um ambiente DOM mínimo em memória e carrega o SessionStore real
 * diretamente do bundle compilado (`scripts/ajeito-canvas.js`).
 */
function loadCanvasSessionStore(prototypeHtml) {
  class MockElement {
    constructor(tagName, options = {}) {
      this.tagName = tagName.toUpperCase();
      this.nodeType = 1;
      this.id = options.id || '';
      this.className = options.className || '';
      this.attributes = new Map(Object.entries(options.attributes || {}));
      this.children = [];
      this.parentElement = null;
      this.style = {
        getPropertyValue: (prop) => this.style[prop] || '',
        setProperty: (prop, val) => {
          this.style[prop] = val;
        },
        ...(options.inlineStyle || {}),
      };
      this._computed = {
        display: 'block',
        color: 'rgb(51, 65, 85)',
        backgroundColor: 'rgb(255, 255, 255)',
        fontSize: '16px',
        fontWeight: '400',
        padding: '0px',
        borderWidth: '0px',
        borderColor: 'rgb(226, 232, 240)',
        borderRadius: '0px',
        borderTopLeftRadius: '0px',
        width: '200px',
        height: '40px',
        ...(options.computed || {}),
      };
      this._rect = { left: 0, top: 0, width: 200, height: 40, right: 200, bottom: 40, ...(options.rect || {}) };
      this._textContent = options.textContent || '';
      this._innerHTML = options.innerHTML || '';
      this.classList = {
        contains: (cls) => this.className.split(/\s+/).includes(cls),
        add: (...clss) => {
          const set = new Set(this.className.split(/\s+/).filter(Boolean));
          clss.forEach((c) => set.add(c));
          this.className = Array.from(set).join(' ');
        },
        remove: (...clss) => {
          const set = new Set(this.className.split(/\s+/).filter(Boolean));
          clss.forEach((c) => set.delete(c));
          this.className = Array.from(set).join(' ');
        },
      };
    }

    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      return child;
    }

    getAttribute(name) {
      if (name === 'id') return this.id || null;
      if (name === 'class') return this.className || null;
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    }

    setAttribute(name, value) {
      if (name === 'id') this.id = String(value);
      else if (name === 'class') this.className = String(value);
      else this.attributes.set(name, String(value));
    }

    hasAttribute(name) {
      if (name === 'id') return Boolean(this.id);
      if (name === 'class') return Boolean(this.className);
      return this.attributes.has(name);
    }

    getBoundingClientRect() {
      return this._rect;
    }

    get textContent() {
      if (this._textContent) return this._textContent;
      return this.children.map((c) => c.textContent).join('');
    }

    set textContent(val) {
      this._textContent = String(val);
    }

    get innerHTML() {
      return this._innerHTML;
    }

    set innerHTML(val) {
      this._innerHTML = String(val);
    }

    querySelectorAll() {
      return [];
    }

    querySelector() {
      return null;
    }

    closest() {
      return null;
    }

    matches() {
      return false;
    }
  }

  const storageMap = new Map();
  const mockLocalStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear(),
  };

  const docRoot = new MockElement('html');
  const bodyEl = new MockElement('body');
  const appRoot = new MockElement('div', { id: 'app' });
  docRoot.appendChild(bodyEl);
  bodyEl.appendChild(appRoot);

  const elementsById = new Map([['app', appRoot]]);
  const mockDocument = {
    readyState: 'complete',
    documentElement: docRoot,
    head: new MockElement('head'),
    body: bodyEl,
    createElement: (tag) => new MockElement(tag),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: (sel) => (sel === '#app' ? appRoot : null),
    querySelectorAll: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
    _prototypeHtmlLength: prototypeHtml.length,
  };

  const mockWindow = {
    location: { href: 'http://127.0.0.1:4747/prototype/index.html', origin: 'http://127.0.0.1:4747' },
    innerWidth: 1440,
    innerHeight: 900,
    localStorage: mockLocalStorage,
    getComputedStyle: (el) => ({
      ...el._computed,
      getPropertyValue: (prop) => {
        const camel = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        return el._computed[prop] ?? el._computed[camel] ?? '';
      },
    }),
    addEventListener: () => {},
    removeEventListener: () => {},
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
  };

  const bundleRaw = fs.readFileSync(CANVAS_BUNDLE_PATH, 'utf8');
  const mountRegex = /if\s*\(document\.readyState\s*===\s*['"]loading['"]\)\s*\{[\s\S]*?\}\s*else\s*\{\s*mount\(\);\s*\}\s*\}\)\(\);\s*$/;
  assert.match(bundleRaw, mountRegex, 'Bundle deve terminar com o bloco de inicialização mount()');

  const instrumentedBundle = bundleRaw.replace(
    mountRegex,
    `return { SessionStore, SelectionEngine, detectComponentBehaviors, buildDeterministicSelector, extractComponentStack };
})();`
  );

  const sandbox = {
    window: mockWindow,
    document: mockDocument,
    localStorage: mockLocalStorage,
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'Node-E2E' },
    HTMLElement: MockElement,
    Element: MockElement,
    Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
    CSS: { escape: (s) => String(s).replace(/([^\w-])/g, '\\$1') },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    console,
    URL,
    Date,
    Math,
    JSON,
    Map,
    Set,
    WeakMap,
    Array,
    Object,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    Promise,
  };
  mockWindow.window = mockWindow;
  mockWindow.document = mockDocument;

  const exported = vm.runInNewContext(instrumentedBundle, sandbox, { filename: 'ajeito-canvas.vm.js' });
  return { ...exported, MockElement, appRoot, mockWindow };
}

/**
 * Mescla classes originais com cascadeDiffs respeitando `isPreloaded`
 * para garantir ausência de classes utilitárias duplicadas no código gerado.
 */
function buildMergedClasses(mod) {
  const originalTokens = (mod.originalClasses || '').split(/\s+/).filter(Boolean);
  const nextClasses = [...originalTokens];
  const seen = new Set(nextClasses);

  const cascade = mod.cascadeDiffs || {};
  for (const branchName of ['default', 'hover', 'focus', 'active', 'open', 'disabled']) {
    const branch = cascade[branchName];
    if (!branch) continue;
    for (const diff of Object.values(branch)) {
      if (diff.isPreloaded) continue; // Respeita isPreloaded: não duplica classes já existentes
      if (!diff.tailwindIntent) continue;

      for (const token of diff.tailwindIntent.split(/\s+/).filter(Boolean)) {
        // Remove classe conflitante da mesma família no mesmo estado (ex: text-slate-700 -> text-slate-900, p-4 -> p-6)
        if (token.startsWith('text-slate-') || token.startsWith('text-gray-') || token.startsWith('text-blue-')) {
          const idx = nextClasses.findIndex((c) => /^text-(slate|gray|zinc|neutral|stone|blue|red|green)-\d+$/.test(c));
          if (idx !== -1 && nextClasses[idx] !== token) {
            seen.delete(nextClasses[idx]);
            nextClasses.splice(idx, 1);
          }
        } else if (/^p-\d+$/.test(token)) {
          const idx = nextClasses.findIndex((c) => /^p-\d+$/.test(c));
          if (idx !== -1 && nextClasses[idx] !== token) {
            seen.delete(nextClasses[idx]);
            nextClasses.splice(idx, 1);
          }
        } else if (/^border-(slate|gray|zinc|blue)-\d+$/.test(token)) {
          const idx = nextClasses.findIndex((c) => /^border-(slate|gray|zinc|blue)-\d+$/.test(c));
          if (idx !== -1 && nextClasses[idx] !== token) {
            seen.delete(nextClasses[idx]);
            nextClasses.splice(idx, 1);
          }
        } else if (/^text-(xs|sm|base|lg|xl|2xl|3xl)$/.test(token)) {
          const idx = nextClasses.findIndex((c) => /^text-(xs|sm|base|lg|xl|2xl|3xl)$/.test(c));
          if (idx !== -1 && nextClasses[idx] !== token) {
            seen.delete(nextClasses[idx]);
            nextClasses.splice(idx, 1);
          }
        }

        if (!seen.has(token)) {
          seen.add(token);
          nextClasses.push(token);
        }
      }
    }
  }

  // Inclui classes de guarda responsiva (max-w / min-h) se presentes
  if (mod.geometryDiff?.width?.tailwindIntent) {
    for (const token of mod.geometryDiff.width.tailwindIntent.split(/\s+/).filter(Boolean)) {
      if (!seen.has(token)) {
        seen.add(token);
        nextClasses.push(token);
      }
    }
  }
  if (mod.geometryDiff?.height?.tailwindIntent) {
    for (const token of mod.geometryDiff.height.tailwindIntent.split(/\s+/).filter(Boolean)) {
      if (!seen.has(token)) {
        seen.add(token);
        nextClasses.push(token);
      }
    }
  }

  return nextClasses.join(' ');
}

describe('E2E Stress Test — Jornada Figma Refinement (prototype/index.html -> POST /apply -> AST Shield)', () => {
  let serverProcess = null;
  let testPort = 0;
  let baseUrl = '';
  let tempDir = '';
  let prototypeHtml = '';

  before(async () => {
    prototypeHtml = fs.readFileSync(PROTOTYPE_INDEX_PATH, 'utf8');
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-e2e-'));
    testPort = await getFreePort();
    baseUrl = `http://127.0.0.1:${testPort}`;

    // Sobe o servidor real em cwd temporário para não gerar .ajeito-last-payload.json no repositório
    serverProcess = spawn(process.execPath, [SERVER_SCRIPT_PATH], {
      cwd: tempDir,
      env: { ...process.env, AJEITO_PORT: String(testPort) },
      stdio: 'ignore',
    });

    let healthy = false;
    for (let i = 0; i < 30; i++) {
      await sleep(100);
      try {
        const res = await fetch(`${baseUrl}/health`);
        if (res.status === 200) {
          healthy = true;
          break;
        }
      } catch {}
    }
    assert.equal(healthy, true, 'ajeito-server.mjs deve responder 200 em GET /health');
  });

  after(async () => {
    if (serverProcess) {
      const exitPromise = new Promise((resolve) => {
        if (serverProcess.exitCode !== null) return resolve();
        serverProcess.once('exit', resolve);
        setTimeout(resolve, 1000);
      });
      try {
        await fetch(`${baseUrl}/shutdown`, { method: 'POST' });
      } catch {}
      serverProcess.kill();
      await exitPromise;
    }
    if (tempDir && fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {}
    }
  });

  it('executa fluxo completo: inspeção de 3 elementos no protótipo, entrega POST /apply -> GET /wait + SSE, e validação AST', async () => {
    // 1. Verifica carregamento do protótipo real e disponibilidade do bundle no servidor
    assert.ok(prototypeHtml.includes('<div id="app"></div>'), 'prototype/index.html deve conter #app');
    const protoAst = validateHtmlAst(prototypeHtml, 'prototype/index.html');
    assert.equal(protoAst.valid, true, 'prototype/index.html original deve ser HTML5 válido');

    const bundleRes = await fetch(`${baseUrl}/ajeito-canvas.js`);
    assert.equal(bundleRes.status, 200);
    const servedBundle = await bundleRes.text();
    assert.ok(servedBundle.includes('SessionStore'), 'Servidor deve servir o bundle contendo SessionStore');

    // 2. Instancia o SessionStore real e monta os 3 elementos distintos na mesma sessão
    const { SessionStore, MockElement, appRoot } = loadCanvasSessionStore(prototypeHtml);
    const store = new SessionStore();

    // Elemento 1: Título (Elemento de Texto com ícone <svg> preservado)
    const iconSvg = new MockElement('svg', {
      className: 'icon icon--sm',
      attributes: { viewBox: '0 0 16 16' },
      innerHTML: '<path d="M2 2h12v12H2z"/>',
    });
    const titleEl = new MockElement('h1', {
      id: 'rj-headline',
      className: 'section-title text-lg font-semibold text-slate-700',
      attributes: {
        'data-ajeito-component': 'TopbarTitle',
        'data-ajeito-source': 'src/components/ui/TopbarTitle.tsx:12',
      },
      textContent: 'Fila de retorno',
      computed: {
        display: 'flex',
        color: 'rgb(51, 65, 85)',
        backgroundColor: 'rgb(255, 255, 255)',
        fontSize: '18px',
        fontWeight: '600',
      },
    });
    titleEl.appendChild(iconSvg);
    appRoot.appendChild(titleEl);

    // Elemento 2: Card de Container (Molécula com guarda responsiva, padding, borda e canto desacoplado)
    const cardEl = new MockElement('section', {
      id: 'rj-return-card',
      className: 'card p-4 border border-slate-100 rounded-lg',
      attributes: {
        'data-ajeito-component': 'ReturnCard',
        'data-ajeito-source': 'src/components/molecules/ReturnCard.tsx:42',
      },
      computed: {
        display: 'block',
        padding: '16px',
        borderWidth: '1px',
        borderColor: 'rgb(241, 245, 249)',
        borderTopLeftRadius: '8px',
        width: '320px',
        height: '240px',
        backgroundColor: 'rgb(255, 255, 255)',
      },
    });
    appRoot.appendChild(cardEl);

    // Elemento 3: Botão Interativo com Estados (default preloaded + hover + focus)
    const buttonEl = new MockElement('button', {
      id: 'rj-approve-btn',
      className: 'btn btn--primary bg-blue-600 text-white px-4 py-2 rounded-lg',
      attributes: {
        type: 'button',
        'data-ajeito-component': 'ActionButton',
        'data-ajeito-source': 'src/components/ui/ActionButton.tsx:18',
      },
      textContent: 'Aprovar lote',
      computed: {
        display: 'inline-flex',
        color: 'rgb(255, 255, 255)',
        backgroundColor: 'rgb(37, 99, 235)',
        paddingLeft: '16px',
        paddingRight: '16px',
        paddingTop: '8px',
        paddingBottom: '8px',
        borderRadius: '8px',
      },
    });
    appRoot.appendChild(buttonEl);

    // --- Mutações no Elemento 1 (Título) ---
    store.recordTextChange(titleEl, 'Fila de retorno', 'Fila de retorno priorizada', {
      preservedChildren: [
        {
          type: 'icon',
          tagName: 'svg',
          className: 'icon icon--sm',
          outerHtmlSnippet: '<svg class="icon icon--sm" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg>',
          index: 0,
        },
      ],
    });
    store.recordStyleChange(titleEl, 'color', '#0f172a', {
      tailwindIntent: 'text-slate-900',
      tokenName: 'slate-900',
    });
    store.recordStyleChange(titleEl, 'fontSize', '24px');

    // --- Mutações no Elemento 2 (Card de Container) ---
    store.recordStyleChange(cardEl, 'padding', '24px'); // p-6
    store.recordStyleChange(cardEl, 'borderWidth', '1px'); // border
    store.recordStyleChange(cardEl, 'borderColor', '#e2e8f0', {
      tailwindIntent: 'border-slate-200',
      tokenName: 'slate-200',
    });
    store.recordStyleChange(cardEl, 'borderTopLeftRadius', '16px'); // rounded-tl-2xl
    // Dimensões acima de limiares seguros para disparar guarda responsiva (max-w / min-h)
    store.recordStyleChange(cardEl, 'width', '480px', { actionType: 'resized' });
    store.recordStyleChange(cardEl, 'height', '320px', { actionType: 'resized' });

    // --- Mutações no Elemento 3 (Botão Interativo com Estados) ---
    store.setElementStateTarget(buttonEl, 'hover');
    store.recordStyleChange(buttonEl, 'backgroundColor', '#1d4ed8', {
      stateTarget: 'hover',
      tailwindIntent: 'hover:bg-blue-700',
      tokenName: 'blue-700',
    });
    store.setElementStateTarget(buttonEl, 'focus');
    store.recordStyleChange(buttonEl, 'boxShadow', '0 0 0 2px #3b82f6', {
      stateTarget: 'focus',
      tailwindIntent: 'focus:ring-2 focus:ring-blue-500',
      tokenName: 'blue-500',
    });

    const payload = store.buildPayload();

    // 3. Entrega via POST /apply + recepção simultânea em GET /wait e SSE /events
    const agentSSE = await openSSE(baseUrl, 'agent');
    await agentSSE.waitFor('handshake');

    const waitPromise = fetch(`${baseUrl}/wait`).then((r) => r.json());
    await sleep(50); // garante que /wait já está registrado em waitingClients

    const applyRes = await fetch(`${baseUrl}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(applyRes.status, 200);
    const applyAck = await applyRes.json();
    assert.equal(applyAck.ok, true);

    const [deliveredPayload, sseApplyEvent] = await Promise.all([
      waitPromise,
      agentSSE.waitFor('apply'),
    ]);
    agentSSE.close();

    assert.equal(sseApplyEvent.data.modificationsCount, 3);
    assert.equal(sseApplyEvent.data.sessionId, payload.sessionId);

    // 4. Validação rigorosa do contrato do AjeitoPayload entregue
    assert.equal(deliveredPayload.modifications.length, 3, 'Payload deve conter exatamente 3 mutações isoladas');

    const ids = deliveredPayload.modifications.map((m) => m.id);
    assert.equal(new Set(ids).size, 3, 'IDs das mutações não podem colidir');

    const selectors = deliveredPayload.modifications.map((m) => m.selectorPath);
    assert.equal(new Set(selectors).size, 3, 'Seletores das mutações devem ser distintos');

    const [modTitle, modCard, modButton] = deliveredPayload.modifications;

    // Valida Título
    assert.equal(modTitle.tagName, 'h1');
    assert.equal(modTitle.textDiff?.changed, true);
    assert.equal(modTitle.textDiff?.current, 'Fila de retorno priorizada');
    assert.equal(modTitle.textDiff?.hasPreservedChildren, true);
    assert.equal(modTitle.textDiff?.preservedChildren?.[0]?.tagName, 'svg');
    assert.equal(modTitle.cascadeDiffs?.default?.color?.tailwindIntent, 'text-slate-900');
    assert.equal(modTitle.cascadeDiffs?.default?.color?.tokenName, 'slate-900');
    assert.equal(modTitle.cascadeDiffs?.default?.fontSize?.tailwindIntent, 'text-2xl');

    // Valida Card + Guarda Responsiva (max-w, min-h) + Raio Desacoplado
    assert.equal(modCard.tagName, 'section');
    assert.equal(modCard.cascadeDiffs?.default?.padding?.tailwindIntent, 'p-6');
    assert.equal(modCard.cascadeDiffs?.default?.borderWidth?.tailwindIntent, 'border');
    assert.equal(modCard.cascadeDiffs?.default?.borderColor?.tailwindIntent, 'border-slate-200');
    assert.equal(modCard.cascadeDiffs?.default?.borderTopLeftRadius?.tailwindIntent, 'rounded-tl-2xl');

    assert.equal(modCard.geometryDiff?.width?.responsiveGuard?.applied, true);
    assert.equal(modCard.geometryDiff?.width?.responsiveGuard?.guardType, 'max-width');
    assert.match(modCard.geometryDiff?.width?.tailwindIntent || '', /max-w-/);

    assert.equal(modCard.geometryDiff?.height?.responsiveGuard?.applied, true);
    assert.equal(modCard.geometryDiff?.height?.responsiveGuard?.guardType, 'min-height');
    assert.match(modCard.geometryDiff?.height?.tailwindIntent || '', /min-h-/);

    // Valida Botão + Ramos de Cascata (default, hover, focus) + isPreloaded
    assert.equal(modButton.tagName, 'button');
    assert.equal(modButton.cascadeDiffs?.default?.backgroundColor?.isPreloaded, true);
    assert.equal(modButton.cascadeDiffs?.default?.backgroundColor?.tailwindIntent, 'bg-blue-600');
    assert.equal(modButton.cascadeDiffs?.hover?.backgroundColor?.isPreloaded, false);
    assert.equal(modButton.cascadeDiffs?.hover?.backgroundColor?.tailwindIntent, 'hover:bg-blue-700');
    assert.equal(modButton.cascadeDiffs?.focus?.boxShadow?.isPreloaded, false);
    assert.equal(modButton.cascadeDiffs?.focus?.boxShadow?.tailwindIntent, 'focus:ring-2 focus:ring-blue-500');

    // Valida ausência de classes utilitárias pré-existentes duplicadas ao gerar className final
    const titleClasses = buildMergedClasses(modTitle);
    const cardClasses = buildMergedClasses(modCard);
    const buttonClasses = buildMergedClasses(modButton);

    const assertNoDuplicates = (classStr, label) => {
      const tokens = classStr.split(/\s+/).filter(Boolean);
      assert.equal(new Set(tokens).size, tokens.length, `Não pode haver classes duplicadas em ${label}: ${classStr}`);
    };
    assertNoDuplicates(titleClasses, 'Título');
    assertNoDuplicates(cardClasses, 'Card');
    assertNoDuplicates(buttonClasses, 'Botão');

    assert.ok(buttonClasses.includes('bg-blue-600'), 'Classe preloaded bg-blue-600 deve ser mantida uma única vez');
    assert.ok(buttonClasses.includes('hover:bg-blue-700'));
    assert.ok(buttonClasses.includes('focus:ring-2') && buttonClasses.includes('focus:ring-blue-500'));

    // 5. Validação do Escudo AST Pré-Gravação (safeWriteFile)
    const generatedTsx = `import React from 'react';

export function RefinedReturnPanel() {
  return (
    <section id="rj-return-card" className="${cardClasses}">
      <h1 id="rj-headline" className="${titleClasses}">
        ${modTitle.textDiff.preservedChildren[0].outerHtmlSnippet}
        <span>${modTitle.textDiff.current}</span>
      </h1>
      <button id="rj-approve-btn" type="button" className="${buttonClasses}">
        Aprovar lote
      </button>
    </section>
  );
}
`;

    const tsxCheck = validateJsxAst(generatedTsx, 'RefinedReturnPanel.tsx');
    assert.equal(tsxCheck.valid, true, 'TSX gerado com classes e ícone preservado deve passar no AST');

    const tsxTargetPath = path.join(tempDir, 'RefinedReturnPanel.tsx');
    const tsxWriteResult = safeWriteFile(tsxTargetPath, generatedTsx, { createBackup: true });
    assert.equal(tsxWriteResult.success, true);
    assert.equal(tsxWriteResult.blocked, false);
    assert.equal(fs.existsSync(tsxTargetPath), true);

    // Valida também documento HTML5 derivado do prototype/index.html real
    const mutatedPrototypeHtml = prototypeHtml.replace(
      '<div id="app"></div>',
      `<div id="app">
    <section id="rj-return-card" class="${cardClasses}">
      <h1 id="rj-headline" class="${titleClasses}">${modTitle.textDiff.preservedChildren[0].outerHtmlSnippet}<span>${modTitle.textDiff.current}</span></h1>
      <button id="rj-approve-btn" type="button" class="${buttonClasses}">Aprovar lote</button>
    </section>
  </div>`
    );
    const htmlTargetPath = path.join(tempDir, 'prototype-refined.html');
    const htmlDryRun = safeWriteFile(htmlTargetPath, mutatedPrototypeHtml, { dryRun: true });
    assert.equal(htmlDryRun.success, true);
    assert.equal(htmlDryRun.blocked, false);
    assert.equal(htmlDryRun.validation.valid, true);

    // Stress test negativo do Escudo AST: tag desbalanceada deve ser BLOQUEADA antes da gravação
    const brokenTsx = generatedTsx.replace('</section>', '');
    const blockedResult = safeWriteFile(tsxTargetPath, brokenTsx);
    assert.equal(blockedResult.success, false);
    assert.equal(blockedResult.blocked, true);
    assert.equal(fs.readFileSync(tsxTargetPath, 'utf8'), generatedTsx, 'Arquivo válido no disco não pode ser corrompido');
  });
});
