/**
 * Testes unitários do helper compartilhado de acessibilidade de overlays (`src-canvas/ui/overlay-a11y.ts`)
 * e da integração em `TopBarBridge` (`src-canvas/ui/topbar-bridge.ts`), `FloatingHUD` field menus
 * (`src-canvas/ui/floating-hud/field-menu.ts`, `field-controls.ts`) e `ApplyLock`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bundleStyleCode, loadFloatingHudClasses } from './helpers/ts-modules.mjs';
import { createFakeDom, FakeNode, makeEvent } from './helpers/fake-dom.mjs';

function loadOverlayA11y() {
  const code = `${bundleStyleCode('src-canvas/ui/overlay-a11y.ts')}
return { isElementVisible, getVisibleFocusables, getFirstVisibleFocusable, restoreFocus, bindEscapeDismiss, openModalDialog };`;
  return new Function(code)();
}

function loadTopBarBridgeEnv({ editMode = true, modifications = 1, attempts = [] } = {}) {
  const dom = createFakeDom();
  const entries = new Map();
  const sessionStorage = {
    getItem: (k) => (entries.has(k) ? entries.get(k) : null),
    setItem: (k, v) => entries.set(k, String(v)),
    removeItem: (k) => entries.delete(k),
  };

  class FakeHTMLButtonElement extends FakeNode {}
  class FakeHTMLInputElement extends FakeNode {}

  const origCreate = dom.document.createElement.bind(dom.document);
  dom.document.createElement = (tag) => {
    const node = origCreate(tag);
    node.getClientRects = () => {
      if (node.hidden || node.closest('[hidden]') || node.closest('.ajeito-compact-actions')) return [];
      return [{ width: 80, height: 28 }];
    };
    if (String(tag).toLowerCase() === 'dialog') {
      node.open = false;
      node.showModal = () => {
        node.open = true;
        node.setAttribute('open', '');
      };
      node.close = () => {
        if (!node.open) return;
        node.open = false;
        node.removeAttribute('open');
        node.dispatchEvent(makeEvent('close', { bubbles: false }));
      };
    }
    return node;
  };

  const uiLayer = dom.document.createElement('div');
  uiLayer.append = (...nodes) => {
    for (const n of nodes) uiLayer.appendChild(n);
  };
  dom.body.appendChild(uiLayer);
  // Simula ShadowRoot/Document como rootNode com activeElement e querySelector
  dom.body.activeElement = null;
  const origFocus = FakeNode.prototype.focus;
  uiLayer.getRootNode = () => dom.body;
  dom.document.createElement = ((baseCreate) => (tag) => {
    const node = baseCreate(tag);
    node.focus = () => {
      dom.document.activeElement = node;
      dom.body.activeElement = node;
    };
    return node;
  })(dom.document.createElement);

  const modsCode = [
    bundleStyleCode('src-canvas/ui/html-escape.ts'),
    bundleStyleCode('src-canvas/ui/floating-hud/hud-helpers.ts'),
    bundleStyleCode('src-canvas/ui/apply-plan.ts'),
    bundleStyleCode('src-canvas/ui/icons.ts'),
    bundleStyleCode('src-canvas/ui/apply-attempts.ts'),
    bundleStyleCode('src-canvas/ui/overlay-a11y.ts'),
    bundleStyleCode('src-canvas/ui/topbar-bridge.ts'),
    'return { TopBarBridge };',
  ].join('\n');

  const deps = {
    window: dom.window,
    document: dom.document,
    sessionStorage,
    HTMLButtonElement: FakeHTMLButtonElement,
    HTMLInputElement: FakeHTMLInputElement,
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    navigator: { clipboard: { writeText: async () => {} } },
    setTimeout,
    clearTimeout,
    crypto: { randomUUID: () => 'uuid-test-1' },
  };
  const { TopBarBridge } = new Function(...Object.keys(deps), modsCode)(...Object.values(deps));

  let isEdit = editMode;
  const listeners = [];
  const samplePayload = {
    sessionId: 'sess-1',
    modifications: Array.from({ length: modifications }, (_, i) => ({
      id: `el-${i}`,
      tagName: 'button',
      targetScope: 'instance-only',
      styleDiff: { color: { before: '#000', after: '#fff' } },
    })),
    userNotes: '',
  };
  const store = {
    isEditMode: () => isEdit,
    setEditMode: (v) => { isEdit = v; },
    getModificationCount: () => samplePayload.modifications.length,
    getUserNotes: () => samplePayload.userNotes,
    setUserNotes: (v) => { samplePayload.userNotes = v; },
    getDesignFidelity: () => 'snap-to-system',
    setDesignFidelity: () => {},
    canUndo: () => samplePayload.modifications.length > 0,
    canRedo: () => false,
    buildPayload: () => structuredClone(samplePayload),
    countContrastAlerts: () => 0,
    clearSession: () => { samplePayload.modifications = []; },
    getStorageKey: () => 'draft',
    detachApplyDraft: () => {},
    recoverApplyDraft: () => ({ skipped: false }),
    onChange: (fn) => listeners.push(fn),
  };

  const toasts = [];
  const topbar = new TopBarBridge(uiLayer, store, {
    onToggleEditMode: () => {},
    onToggleReferenceGuides: () => {},
    areReferenceGuidesEnabled: () => false,
    onScreenPreview: () => {},
    onSelectParent: () => {},
    onUndo: () => {},
    onRedo: () => {},
    onToast: (m, v) => toasts.push([m, v]),
  });

  // Garante getClientRects e focus nos filhos gerados por innerHTML
  const patchSubtree = (root) => {
    const walk = (node) => {
      for (const el of node.childNodes || []) {
        if (el.nodeType !== 1) continue;
        el.getClientRects = () => {
          if (el.hidden || el.closest('[hidden]') || el.closest('.ajeito-compact-actions')) return [];
          return [{ width: 80, height: 28 }];
        };
        el.focus = () => {
          dom.document.activeElement = el;
          dom.body.activeElement = el;
        };
        walk(el);
      }
    };
    walk(root);
  };

  if (attempts.length) {
    topbar.tracker.attempts = attempts;
    topbar.render();
  }
  patchSubtree(uiLayer);

  return { dom, uiLayer, topbar, store, patchSubtree, origFocus };
}

describe('overlay-a11y: helpers compartilhados', () => {
  it('getVisibleFocusables e getFirstVisibleFocusable respeitam ordem DOM e ignoram invisíveis/desabilitados', () => {
    const a11y = loadOverlayA11y();
    const dom = createFakeDom();
    const box = new FakeNode('div', dom.document);
    box.innerHTML = `
      <input type="hidden" id="hid" />
      <button id="dis" disabled>Desabilitado</button>
      <button id="off" hidden>Oculto</button>
      <div id="neg" tabindex="-1">Container</div>
      <button id="zero">Sem caixa</button>
      <button id="first">Primeiro visível</button>
      <a href="#x" id="second">Segundo</a>
    `;
    dom.body.appendChild(box);
    for (const el of box.querySelectorAll('button, a, input, div')) {
      el.getClientRects = () => (el.id === 'zero' ? [] : [{ width: 10, height: 10 }]);
    }
    const list = a11y.getVisibleFocusables(box);
    assert.deepEqual(list.map((n) => n.id), ['first', 'second']);
    assert.equal(a11y.getFirstVisibleFocusable(box)?.id, 'first');
  });

  it('bindEscapeDismiss fecha no overlay e no root, ignora quando há <dialog open> e limpa ouvintes', () => {
    const a11y = loadOverlayA11y();
    const dom = createFakeDom();
    const overlay = new FakeNode('div', dom.document);
    const btn = new FakeNode('button', dom.document);
    overlay.appendChild(btn);
    dom.body.appendChild(overlay);

    let dismissed = 0;
    const unbind = a11y.bindEscapeDismiss(overlay, () => { dismissed++; });

    // Escape dentro do overlay fecha e impede propagação
    const ev1 = makeEvent('keydown', { key: 'Escape' });
    btn.dispatchEvent(ev1);
    assert.equal(dismissed, 1);
    assert.equal(ev1.defaultPrevented, true);

    // Se há um <dialog open> irmão, o Escape cede ao modal nativo
    const dlg = new FakeNode('dialog', dom.document);
    dlg.setAttribute('open', '');
    dom.body.appendChild(dlg);
    dom.body.dispatchEvent(makeEvent('keydown', { key: 'Escape' }));
    assert.equal(dismissed, 1);
    dlg.remove();

    // Sem <dialog open>, Escape no root também fecha
    dom.body.dispatchEvent(makeEvent('keydown', { key: 'Escape' }));
    assert.equal(dismissed, 2);

    // Após cleanup, não dispara mais
    unbind();
    btn.dispatchEvent(makeEvent('keydown', { key: 'Escape' }));
    assert.equal(dismissed, 2);
  });

  it('openModalDialog usa showModal() quando disponível e fallback inert nas camadas irmãs quando ausente', () => {
    const a11y = loadOverlayA11y();
    const dom = createFakeDom();

    // Caminho nativo showModal()
    const nativeDlg = new FakeNode('dialog', dom.document);
    let showModalCalls = 0;
    let closeCalls = 0;
    nativeDlg.open = false;
    nativeDlg.showModal = () => { showModalCalls++; nativeDlg.open = true; };
    nativeDlg.close = () => { closeCalls++; nativeDlg.open = false; };
    const closeNative = a11y.openModalDialog(nativeDlg);
    assert.equal(showModalCalls, 1);
    closeNative();
    assert.equal(closeCalls, 1);

    // Caminho fallback inert
    const shadow = new FakeNode('div', dom.document);
    const style = new FakeNode('style', dom.document);
    const uiLayer = new FakeNode('div', dom.document);
    const preInert = new FakeNode('div', dom.document);
    preInert.setAttribute('inert', '');
    const fallbackDlg = new FakeNode('dialog', dom.document);
    shadow.appendChild(style);
    shadow.appendChild(uiLayer);
    shadow.appendChild(preInert);
    shadow.appendChild(fallbackDlg);

    const closeFallback = a11y.openModalDialog(fallbackDlg);
    assert.equal(fallbackDlg.hasAttribute('open'), true);
    assert.equal(style.hasAttribute('inert'), false);
    assert.equal(uiLayer.hasAttribute('inert'), true);
    assert.equal(preInert.hasAttribute('inert'), true);

    closeFallback();
    assert.equal(fallbackDlg.hasAttribute('open'), false);
    assert.equal(uiLayer.hasAttribute('inert'), false);
    assert.equal(preInert.hasAttribute('inert'), true, 'preserva inert pré-existente');
  });
});

describe('TopBarBridge: semântica do popover Mais, Escape em Interagir e foco inicial nos diálogos', () => {
  it('expõe role="dialog" em #ajeito-more-actions, foca #ajeito-btn-screen-preview em Interagir e fecha com Escape sem EventShield', () => {
    const env = loadTopBarBridgeEnv({ editMode: false });
    const moreEl = env.uiLayer.querySelector('#ajeito-more-actions');
    assert.equal(moreEl.getAttribute('role'), 'dialog');
    assert.equal(moreEl.getAttribute('aria-modal'), 'false');
    assert.equal(moreEl.getAttribute('aria-label'), 'Mais ações');

    // Abre Mais em modo Interagir (sem #ajeito-btn-reference-guides)
    const moreBtn = env.uiLayer.querySelector('#ajeito-btn-more');
    moreBtn.click();
    env.patchSubtree(moreEl);
    // Reabre para exercitar getClientRects nos botões recém-criados
    moreBtn.click(); // fecha
    env.patchSubtree(env.uiLayer);
    const origInnerHtml = Object.getOwnPropertyDescriptor(FakeNode.prototype, 'innerHTML');
    Object.defineProperty(moreEl, 'innerHTML', {
      get() { return origInnerHtml.get.call(this); },
      set(v) {
        origInnerHtml.set.call(this, v);
        env.patchSubtree(this);
      },
      configurable: true,
    });

    env.uiLayer.querySelector('#ajeito-btn-more').click();
    assert.equal(moreEl.hidden, false);
    assert.equal(moreEl.querySelector('#ajeito-btn-reference-guides'), null);
    assert.equal(env.dom.document.activeElement?.id, 'ajeito-btn-screen-preview');

    // Pressiona Escape dentro do popover sem EventShield ativo
    const esc = makeEvent('keydown', { key: 'Escape' });
    env.dom.document.activeElement.dispatchEvent(esc);
    assert.equal(esc.defaultPrevented, true);
    assert.equal(moreEl.hidden, true);
    assert.equal(env.dom.document.activeElement?.id, 'ajeito-btn-more');
  });

  it('foca o container <dialog> ao abrir Revisar, Envios e Atalhos e restaura foco ao gatilho ao fechar', () => {
    const env = loadTopBarBridgeEnv({
      editMode: true,
      modifications: 1,
      attempts: [{ id: 'a1', phase: 'failed', startedAt: Date.now(), payload: { sessionId: 's1', modifications: [] } }],
    });
    const dialog = env.uiLayer.querySelector('dialog');
    const origDesc = Object.getOwnPropertyDescriptor(FakeNode.prototype, 'innerHTML');
    Object.defineProperty(dialog, 'innerHTML', {
      get() { return origDesc.get.call(this); },
      set(v) {
        origDesc.set.call(this, v);
        env.patchSubtree(this);
      },
      configurable: true,
    });

    // Revisar alterações
    env.uiLayer.querySelector('#ajeito-btn-review').click();
    assert.equal(dialog.open, true);
    assert.equal(dialog.getAttribute('tabindex'), '-1');
    assert.equal(env.dom.document.activeElement, dialog);
    dialog.close();
    assert.equal(env.dom.document.activeElement?.id, 'ajeito-btn-review');

    // Envios (Histórico)
    env.uiLayer.querySelector('#ajeito-apply-history').click();
    assert.equal(dialog.open, true);
    assert.equal(env.dom.document.activeElement, dialog);
    dialog.close();
    assert.equal(env.dom.document.activeElement?.id, 'ajeito-apply-history');

    // Descartar alterações (confirmação destrutiva foca Cancelar seguro)
    env.uiLayer.querySelector('#ajeito-btn-clear').click();
    assert.equal(dialog.open, true);
    assert.equal(env.dom.document.activeElement, dialog.querySelector('[data-close]'));
    dialog.close();
    assert.equal(env.dom.document.activeElement?.id, 'ajeito-btn-clear');
  });
});

describe('FloatingHUD field menu: ARIA id/controls/label e restauração de foco no Tab', () => {
  it('expõe id, aria-controls, aria-label dinâmico e devolve foco ao gatilho no Tab antes de limpar o menu', () => {
    const dom = createFakeDom();
    const { SessionStore, FloatingHUD } = loadFloatingHudClasses({
      window: dom.window,
      document: dom.document,
      HTMLElement: FakeNode,
    });
    const uiLayer = new FakeNode('div', dom.document);
    dom.body.appendChild(uiLayer);
    const store = new SessionStore();
    const shield = { setInlineEditingText() {} };
    const hud = new FloatingHUD(uiLayer, store, shield, () => {});

    const target = new FakeNode('div', dom.document);
    target.textContent = 'Card';
    dom.body.appendChild(target);
    dom.window.computedFor = () => ({
      paddingTop: '16px', paddingRight: '16px', paddingBottom: '16px', paddingLeft: '16px',
      marginTop: '0px', marginRight: '0px', marginBottom: '0px', marginLeft: '0px',
      borderRadius: '8px', borderWidth: '1px', borderStyle: 'solid', borderColor: 'rgb(0, 0, 0)',
      backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(17, 17, 17)',
      fontSize: '16px', fontWeight: '400', fontFamily: 'Inter, sans-serif',
      display: 'flex', flexDirection: 'row', gap: '8px', opacity: '1', cursor: 'pointer',
    });

    hud.showForElement(target);

    const menuEl = hud.menuEl;
    assert.equal(menuEl.id, 'ajeito-hud-field-menu');
    assert.equal(menuEl.getAttribute('role'), 'menu');

    // Todos os gatilhos de menu (numéricos e select) devem ter aria-controls="ajeito-hud-field-menu"
    const triggers = hud.hudEl.querySelectorAll('[data-field-menu]');
    assert.ok(triggers.length >= 2, 'esperava gatilhos numéricos e select no HUD');
    for (const trigger of triggers) {
      assert.equal(trigger.getAttribute('aria-controls'), 'ajeito-hud-field-menu', `trigger ${trigger.dataset.fieldMenu}`);
    }

    // Abre um menu e verifica aria-label dinâmico
    const paddingTrigger = hud.hudEl.querySelector('[data-field-menu="padding"]');
    assert.ok(paddingTrigger);
    paddingTrigger.click();
    assert.equal(menuEl.hidden, false);
    assert.equal(menuEl.getAttribute('aria-label'), paddingTrigger.getAttribute('aria-label'));

    // Verifica ordem: ao pressionar Tab, foco volta ao gatilho ANTES de limpar menuEl.innerHTML
    let focusBeforeClear = null;
    const origDesc = Object.getOwnPropertyDescriptor(FakeNode.prototype, 'innerHTML');
    Object.defineProperty(menuEl, 'innerHTML', {
      get() { return origDesc.get.call(this); },
      set(v) {
        if (v === '') focusBeforeClear = dom.document.activeElement;
        origDesc.set.call(this, v);
      },
      configurable: true,
    });

    const firstItem = menuEl.querySelector('.ajeito-menu-item');
    assert.ok(firstItem);
    firstItem.focus();
    const tabEvent = makeEvent('keydown', { key: 'Tab' });
    firstItem.dispatchEvent(tabEvent);

    assert.equal(tabEvent.defaultPrevented, false, 'Tab não deve ser bloqueado');
    assert.equal(focusBeforeClear, paddingTrigger, 'foco deve voltar ao gatilho antes de esvaziar menuEl.innerHTML');
    assert.equal(dom.document.activeElement, paddingTrigger);
    assert.equal(menuEl.hidden, true);
    assert.equal(menuEl.getAttribute('aria-label'), null);
  });
});
