import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFakeDom, FakeNode, makeEvent } from './helpers/fake-dom.mjs';
import { bundleStyleCode, loadPureModule } from './helpers/ts-modules.mjs';
import { createHudHarness } from './helpers/hud-harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

if (!FakeNode.prototype.append) {
  FakeNode.prototype.append = function append(...nodes) {
    for (const node of nodes) {
      if (node) this.appendChild(node);
    }
  };
}
if (!Object.getOwnPropertyDescriptor(FakeNode.prototype, 'childElementCount')) {
  Object.defineProperty(FakeNode.prototype, 'childElementCount', {
    get() { return this.children.length; },
  });
}
if (!FakeNode.prototype.getClientRects) {
  FakeNode.prototype.getClientRects = function getClientRects() {
    return this.hidden ? [] : [{ width: 10, height: 10 }];
  };
}
if (!FakeNode.prototype.showModal) {
  FakeNode.prototype.showModal = function showModal() { this.open = true; };
}
if (!FakeNode.prototype.close) {
  FakeNode.prototype.close = function close() { this.open = false; };
}

function loadShadowHostModule(dom, extra = {}) {
  const deps = {
    window: dom.window,
    document: dom.document,
    HTMLElement: FakeNode,
    requestAnimationFrame: extra.requestAnimationFrame ?? ((cb) => { cb(0); return 1; }),
    cancelAnimationFrame: extra.cancelAnimationFrame ?? (() => {}),
    ResizeObserver: extra.ResizeObserver,
    SessionStore: {
      generateTailwindColorDatalistHtml: () => '<datalist id="ajeito-tailwind-palette"></datalist>',
    },
    composeIsolatedStylesheet: () => '/* styles */',
  };
  const code = [
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/live-announcer.ts'),
    bundleStyleCode('src-canvas/ui/shadow-host.ts'),
    'return { LiveAnnouncer, ShadowHost };',
  ].join('\n');
  const names = Object.keys(deps);
  return new Function(...names, code)(...names.map((n) => deps[n]));
}

function loadTopBarBridgeModule(dom) {
  const deps = {
    window: dom.window,
    document: dom.document,
    HTMLElement: FakeNode,
    HTMLInputElement: FakeNode,
    HTMLButtonElement: FakeNode,
    ApplyAttempts: class ApplyAttempts {
      constructor() {
        this.attempts = [];
        this.queue = null;
      }
      restore() {}
      async refresh() { return null; }
      handleStatus() { return false; }
      release() {}
      async submit() { return true; }
    },
    APPLY_PHASE_LABELS: {
      sending: 'Enviando',
      queued: 'Na fila',
      delivered: 'Recebido',
      working: 'Aplicando',
      done: 'Concluído',
      failed: 'Falhou',
      uncertain: 'Sem confirmação',
    },
    buildApplyPlan: (payload) => ({ items: payload.modifications || [] }),
    renderApplyPlanHtml: () => '<li>item</li>',
  };
  const code = [
    bundleStyleCode('src-canvas/ui/html-escape.ts'),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/topbar-bridge.ts'),
    'return { TopBarBridge };',
  ].join('\n');
  const names = Object.keys(deps);
  return new Function(...names, code)(...names.map((n) => deps[n]));
}

function loadLayersDrawerModule(dom) {
  const deps = {
    window: dom.window,
    document: dom.document,
    HTMLElement: FakeNode,
    extractComponentStack: () => [],
    SelectionEngine: class SelectionEngine {},
    SessionStore: class SessionStore {},
  };
  const code = [
    bundleStyleCode('src-canvas/ui/html-escape.ts'),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/layers-drawer.ts'),
    'return { LayersDrawer };',
  ].join('\n');
  const names = Object.keys(deps);
  return new Function(...names, code)(...names.map((n) => deps[n]));
}

describe('LiveAnnouncer — regiões vivas persistentes', () => {
  it('monta nós polite e assertive uma única vez e anuncia via textContent sem recriar nós', async () => {
    const dom = createFakeDom();
    const root = new FakeNode('div', dom.document);
    const frames = [];
    const { LiveAnnouncer } = loadShadowHostModule(dom, {
      requestAnimationFrame: (cb) => {
        frames.push(cb);
        return frames.length;
      },
    });

    const announcer = new LiveAnnouncer(root);
    const politeNode = announcer.getPoliteNode();
    const assertiveNode = announcer.getAssertiveNode();

    assert.equal(politeNode.getAttribute('role'), 'status');
    assert.equal(politeNode.getAttribute('aria-live'), 'polite');
    assert.equal(politeNode.getAttribute('aria-atomic'), 'true');
    assert.equal(assertiveNode.getAttribute('role'), 'alert');
    assert.equal(assertiveNode.getAttribute('aria-live'), 'assertive');
    assert.equal(assertiveNode.getAttribute('aria-atomic'), 'true');

    announcer.polite('1 selecionado');
    assert.equal(politeNode.textContent, '');
    frames.shift()();
    assert.equal(politeNode.textContent, '1 selecionado');

    // Mensagem repetida limpa antes de reescrever no próximo frame, mantendo a mesma instância de nó
    announcer.polite('1 selecionado');
    assert.equal(politeNode.textContent, '');
    frames.shift()();
    assert.equal(politeNode.textContent, '1 selecionado');
    assert.strictEqual(announcer.getPoliteNode(), politeNode);

    announcer.assertive('Falha crítica');
    assert.equal(assertiveNode.textContent, '');
    frames.shift()();
    assert.equal(assertiveNode.textContent, 'Falha crítica');
    assert.strictEqual(announcer.getAssertiveNode(), assertiveNode);

    announcer.destroy();
  });

  it('aplica debounce por canal independente', async () => {
    const dom = createFakeDom();
    const root = new FakeNode('div', dom.document);
    const { LiveAnnouncer } = loadShadowHostModule(dom);
    const announcer = new LiveAnnouncer(root);

    announcer.announce('Primeiro', { politeness: 'polite', debounceMs: 40, key: 'search' });
    announcer.announce('Segundo', { politeness: 'polite', debounceMs: 40, key: 'search' });
    assert.equal(announcer.getPoliteNode().textContent, '');

    await new Promise((r) => setTimeout(r, 70));
    assert.equal(announcer.getPoliteNode().textContent, 'Segundo');
    announcer.destroy();
  });
});

describe('ShadowHost — toasts pausáveis, persistentes, dispensáveis e sem sobreposição', () => {
  function patchShadowDom(dom) {
    dom.document.documentElement = dom.body;
    FakeNode.prototype.attachShadow = function attachShadow() {
      const sr = new FakeNode('shadow-root', dom.document);
      this.shadowRoot = sr;
      return sr;
    };
  }

  it('monta LiveAnnouncer no construtor, remove aria-live do container e anuncia cada toast uma única vez', () => {
    const dom = createFakeDom();
    patchShadowDom(dom);
    const { ShadowHost } = loadShadowHostModule(dom);
    const host = new ShadowHost();

    const sr = host.getShadowRoot();
    const container = sr.querySelector('.ajeito-toast-container');
    assert.ok(container);
    assert.equal(container.getAttribute('aria-live'), null);
    assert.ok(sr.querySelector('.ajeito-live-polite[role="status"][aria-live="polite"]'));
    assert.ok(sr.querySelector('.ajeito-live-assertive[role="alert"][aria-live="assertive"]'));

    host.showToast('Informação', 'info', 5000);
    const infoToast = sr.querySelector('.ajeito-toast--info');
    assert.ok(infoToast);
    assert.equal(infoToast.getAttribute('role'), null);
    assert.equal(host.getLiveAnnouncer().getPoliteNode().textContent, 'Informação');

    host.showToast('Aviso crítico', 'warning', 100);
    const warnToast = sr.querySelector('.ajeito-toast--warning');
    assert.ok(warnToast);
    assert.equal(warnToast.getAttribute('role'), null);
    assert.equal(host.getLiveAnnouncer().getAssertiveNode().textContent, 'Aviso crítico');

    host.destroy();
  });

  it('mantém toasts warning e error abertos até o usuário fechar, e pausa info no hover/foco/fixar', async () => {
    const dom = createFakeDom();
    patchShadowDom(dom);
    const { ShadowHost } = loadShadowHostModule(dom);
    const host = new ShadowHost();
    const sr = host.getShadowRoot();

    // Warning nunca expira sozinho
    host.showToast('Erro de contraste', 'warning', 40);
    // Info com duração curta mas pausado por hover
    host.showToast('Dica temporária', 'info', 60);
    const infoToast = sr.querySelector('.ajeito-toast--info');
    const pinBtn = infoToast.querySelector('.ajeito-toast-pin');
    const closeBtn = infoToast.querySelector('.ajeito-toast-close');
    assert.ok(pinBtn, 'toast info deve ter botão de fixar');
    assert.equal(pinBtn.getAttribute('aria-pressed'), 'false');
    assert.ok(closeBtn, 'todo toast deve ter botão Fechar notificação');
    assert.equal(closeBtn.getAttribute('aria-label'), 'Fechar notificação');

    // Hover pausa o timer
    infoToast.dispatchEvent(makeEvent('mouseenter'));
    await new Promise((r) => setTimeout(r, 100));
    assert.ok(sr.querySelector('.ajeito-toast--info'), 'toast info deve continuar aberto durante hover');
    assert.ok(sr.querySelector('.ajeito-toast--warning'), 'toast warning deve permanecer aberto');

    // Fixar via botão mantém aberto mesmo após mouseleave
    pinBtn.click();
    assert.equal(pinBtn.getAttribute('aria-pressed'), 'true');
    infoToast.dispatchEvent(makeEvent('mouseleave'));
    await new Promise((r) => setTimeout(r, 100));
    assert.ok(sr.querySelector('.ajeito-toast--info'), 'toast fixado não deve expirar após mouseleave');

    // dismissLatestToast fecha o mais recente primeiro (info), mantendo warning
    assert.equal(host.dismissLatestToast(), true);
    assert.equal(host.hasVisibleToast(), true);
    assert.equal(host.dismissLatestToast(), true);
    assert.equal(host.hasVisibleToast(), false);
    assert.equal(host.dismissLatestToast(), false);

    host.destroy();
  });

  it('respeita a preferência global keepToastsOpen e ajusta --ajeito-toast-bottom via ResizeObserver', () => {
    const dom = createFakeDom();
    patchShadowDom(dom);
    dom.window.innerHeight = 800;

    let observedCallback = null;
    class FakeResizeObserver {
      constructor(cb) { observedCallback = cb; }
      observe() {}
      disconnect() {}
    }

    const { ShadowHost } = loadShadowHostModule(dom, { ResizeObserver: FakeResizeObserver });
    const host = new ShadowHost();

    const statusBar = new FakeNode('div', dom.document);
    statusBar.getBoundingClientRect = () => ({ top: 690, bottom: 738, height: 48, left: 0, right: 300, width: 300 });
    host.observeStatusBar(statusBar);

    const container = host.getShadowRoot().querySelector('.ajeito-toast-container');
    assert.equal(container.style.getPropertyValue('--ajeito-toast-bottom'), '122px');

    // Status bar cresce (quebra em 2 linhas)
    statusBar.getBoundingClientRect = () => ({ top: 660, bottom: 738, height: 78, left: 0, right: 300, width: 300 });
    observedCallback();
    assert.equal(container.style.getPropertyValue('--ajeito-toast-bottom'), '152px');

    // Preferência global keepToastsOpen
    assert.equal(host.getKeepToastsOpen(), false);
    assert.equal(host.toggleKeepToastsOpen(), true);
    host.showToast('Fica aberto', 'success', 40);
    const pinBtn = host.getShadowRoot().querySelector('.ajeito-toast-pin');
    assert.equal(pinBtn.getAttribute('aria-pressed'), 'true');

    host.destroy();
  });
});

describe('TopBarBridge — status persistente sem innerHTML e preferência de toasts', () => {
  it('atualiza <span role="status"> via textContent sem recriar o nó e anuncia mudanças de status e rascunho', () => {
    const dom = createFakeDom();
    const uiLayer = new FakeNode('div', dom.document);
    dom.body.appendChild(uiLayer);
    const { TopBarBridge } = loadTopBarBridgeModule(dom);

    const announcements = [];
    let keepOpen = false;
    const store = {
      onChange: () => {},
      isEditMode: () => true,
      getModificationCount: () => 0,
      getDesignFidelity: () => 'snap-to-system',
      canUndo: () => false,
      canRedo: () => false,
      getUserNotes: () => '',
    };

    const topbar = new TopBarBridge(uiLayer, store, {
      onToggleEditMode: () => {},
      onSelectParent: () => {},
      onUndo: () => {},
      onRedo: () => {},
      onToast: () => {},
      onAnnounce: (msg, politeness) => announcements.push({ msg, politeness }),
      getKeepToastsOpen: () => keepOpen,
      onToggleKeepToastsOpen: () => { keepOpen = !keepOpen; return keepOpen; },
    });

    const statusSpanBefore = uiLayer.querySelector('.ajeito-send-status [role="status"]');
    const historyBtnBefore = uiLayer.querySelector('#ajeito-apply-history');
    assert.ok(statusSpanBefore);
    assert.ok(historyBtnBefore);
    assert.equal(historyBtnBefore.hidden, true);

    topbar.setSSEStatus(true);
    topbar.setAgentListeners(0, false);

    const statusSpanAfter = uiLayer.querySelector('.ajeito-send-status [role="status"]');
    const historyBtnAfter = uiLayer.querySelector('#ajeito-apply-history');
    assert.strictEqual(statusSpanAfter, statusSpanBefore, 'nó <span role="status"> não deve ser recriado');
    assert.strictEqual(historyBtnAfter, historyBtnBefore, 'botão #ajeito-apply-history não deve ser recriado');
    assert.match(statusSpanAfter.textContent, /Agente fora de escuta/);
    assert.ok(announcements.some((a) => a.msg.includes('Agente fora de escuta')));

    // Abre menu Mais e alterna "Manter notificações abertas"
    uiLayer.querySelector('#ajeito-btn-more').click();
    const keepBtn = uiLayer.querySelector('#ajeito-btn-keep-toasts');
    assert.ok(keepBtn, 'menu Mais deve incluir botão Manter notificações abertas');
    assert.equal(keepBtn.getAttribute('aria-pressed'), 'false');
    keepBtn.click();
    assert.equal(keepBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(keepOpen, true);
  });
});

describe('LayersDrawer — anúncios via LiveAnnouncer', () => {
  it('anuncia busca vazia com debounce de 300ms e atualizações de contagem de seleção', () => {
    const dom = createFakeDom();
    const uiLayer = new FakeNode('div', dom.document);
    const appEl = new FakeNode('button', dom.document);
    appEl.setAttribute('id', 'btn-a');
    dom.body.appendChild(appEl);
    dom.body.appendChild(uiLayer);

    const { LayersDrawer } = loadLayersDrawerModule(dom);
    const announcements = [];
    let selected = [];
    const selectionEngine = {
      isElementSelected: (el) => selected.includes(el),
      getSelectedElement: () => selected[0] || null,
      getSelectedElements: () => selected,
      selectElementProgrammatically: () => {},
      isMultiSelectMode: () => false,
    };

    const drawer = new LayersDrawer(uiLayer, selectionEngine, {}, {
      onAnnounce: (msg, opts) => announcements.push({ msg, opts }),
    });

    // Busca sem resultados
    const searchInput = uiLayer.querySelector('#ajeito-layers-search');
    searchInput.value = 'nao-existe-xyz';
    searchInput.dispatchEvent(makeEvent('input'));

    const emptyAnnouncement = announcements.find((a) => a.msg === 'Nenhuma camada encontrada.');
    assert.ok(emptyAnnouncement, 'deve anunciar busca vazia via LiveAnnouncer');
    assert.equal(emptyAnnouncement.opts?.debounceMs, 300);
    assert.equal(uiLayer.querySelector('#ajeito-layers-empty').getAttribute('aria-live'), null);

    // Atualização de seleção
    selected = [appEl];
    drawer.syncSelection(selected, appEl);
    assert.equal(uiLayer.querySelector('#ajeito-layers-footer-status').textContent, '1 selecionado');
    assert.ok(announcements.some((a) => a.msg === '1 selecionado'));
  });
});

describe('FloatingHUD — badge WCAG operável por teclado e painel inline de contraste', () => {
  it('renderiza .ajeito-wcag-badge como button com aria-expanded/aria-controls e alterna painel com amostras de gradiente', () => {
    const h = createHudHarness();
    const announcements = [];
    h.hud.onAnnounce = (msg, opts) => announcements.push({ msg, opts });

    const origCompute = h.SessionStore.computeElementContrast;
    try {
      h.SessionStore.computeElementContrast = (_el, fg, bg) => ({
        foregroundHex: fg || '#ffffff',
        backgroundHex: bg || '#1e293b',
        contrastRatio: 3.2,
        wcagLevel: 'FAIL',
        backgroundType: 'gradient',
        minContrastRatio: 3.2,
        maxContrastRatio: 8.5,
        worstBackgroundHex: '#64748b',
        sampledBackgrounds: ['#1e293b', '#64748b', '#0f172a'],
        canAutoFix: true,
        autoFixHex: '#ffffff',
      });

      const el = h.makeEl('hero-title');
      h.select(el);

      const badge = h.find('.ajeito-wcag-badge');
      const details = h.find('#ajeito-wcag-details');
      assert.ok(badge, 'badge WCAG deve existir');
      assert.equal(badge.tagName, 'BUTTON');
      assert.equal(badge.getAttribute('aria-expanded'), 'false');
      assert.equal(badge.getAttribute('aria-controls'), 'ajeito-wcag-details');
      assert.ok(badge.title.includes('3.2:1'));
      assert.ok(details);
      assert.equal(details.hidden, true);
      assert.match(details.textContent, /3\.2:1/);
      assert.match(details.textContent, /#64748B/);
      assert.match(details.textContent, /8\.5:1/);

      // Clicar abre o painel inline
      badge.click();
      assert.equal(badge.getAttribute('aria-expanded'), 'true');
      assert.equal(details.hidden, false);

      // Editar cor para contraste aprovado anuncia transição com debounce de 300ms
      h.SessionStore.computeElementContrast = (_el, fg, bg) => ({
        foregroundHex: fg || '#000000',
        backgroundHex: bg || '#ffffff',
        contrastRatio: 15.1,
        wcagLevel: 'AAA',
        backgroundType: 'solid',
      });
      const fgInput = h.find('#ajeito-color-fg');
      fgInput.value = '#000000';
      fgInput.dispatchEvent(makeEvent('input'));

      assert.equal(announcements.length, 1);
      assert.match(announcements[0].msg, /Contraste aprovado \(AAA\): 15\.1:1/);
      assert.equal(announcements[0].opts?.debounceMs, 300);
    } finally {
      h.SessionStore.computeElementContrast = origCompute;
    }
  });
});

describe('Integração global — Escape fecha toast antes de limpar seleção', () => {
  it('src-canvas/index.ts descarta o toast mais recente antes de clearSelection()', () => {
    const indexTs = fs.readFileSync(path.join(ROOT, 'src-canvas', 'index.ts'), 'utf8');
    const dismissIdx = indexTs.indexOf('if (this.shadowHost.dismissLatestToast()) return;');
    const clearIdx = indexTs.indexOf('this.clearSelection();');
    assert.ok(dismissIdx !== -1, 'handler de Escape deve chamar dismissLatestToast()');
    assert.ok(dismissIdx < clearIdx, 'dismissLatestToast() deve rodar antes de clearSelection()');
  });
});
