/**
 * Ajeito — Testes de Regressão e Validação da Multi-seleção (Shift+Click)
 * e Gaveta de Árvore de Camadas (Layers Drawer) na feature Seleção Direta & EventShield
 */

import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';
import { createFakeDom, FakeNode, makeEvent } from './helpers/fake-dom.mjs';
import { bundleStyleCode } from './helpers/ts-modules.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const selectionEngineTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');
const eventShieldTs = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
const layersDrawerTs = fs.readFileSync('src-canvas/ui/layers-drawer.ts', 'utf8');
const selectionOverlayTs = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
const topbarBridgeTs = fs.readFileSync('src-canvas/ui/topbar-bridge.ts', 'utf8');
const floatingHudTs = readFloatingHudSource();
const shadowHostTs = readShadowHostSource();
const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');

describe('Multi-seleção (Shift+Click) — Contratos e Presença no Bundle & TypeScript', () => {
  it('SelectionEngine possui suporte a array selectedElements e métodos de multi-seleção', () => {
    assert.match(selectionEngineTs, /selectedElements:\s*HTMLElement\[\]/);
    assert.match(selectionEngineTs, /getSelectedElements\(\):\s*HTMLElement\[\]/);
    assert.match(selectionEngineTs, /isElementSelected\(el:\s*HTMLElement\):\s*boolean/);
    assert.match(selectionEngineTs, /selectMultipleElements\(els:\s*HTMLElement\[\]\)/);
    assert.match(selectionEngineTs, /toggleElementSelection\(el:\s*HTMLElement\)/);
    assert.match(selectionEngineTs, /clearSelection\(\)/);

    // Verificação no bundle gerado
    assert.match(bundleContent, /getSelectedElements\(\)/);
    assert.match(bundleContent, /isElementSelected\(el\)/);
    assert.match(bundleContent, /selectMultipleElements\(els\)/);
    assert.match(bundleContent, /toggleElementSelection\(el\)/);
    assert.match(bundleContent, /clearSelection\(\)/);
  });

  it('SelectionEngine intercepta e processa Shift+Click no canvas em handlePointerDown e handleMouseDown', () => {
    const additiveSelection = /if\s*\(e\.shiftKey \|\| this\.isMultiSelectMode\(\)\)\s*\{\s*this\.selectElementProgrammatically\(target,\s*true\)/;
    assert.match(selectionEngineTs, additiveSelection);
    assert.match(bundleContent, additiveSelection);

    // Isola seleção ao clicar sem Shift quando havia multi-seleção
    assert.match(selectionEngineTs, /if\s*\(this\.selectedElements\.length\s*>\s*1\)\s*\{[\s\S]*?selectElementProgrammatically\(target,\s*false\)/);
    assert.match(bundleContent, /if\s*\(this\.selectedElements\.length\s*>\s*1\)\s*\{[\s\S]*?selectElementProgrammatically\(target,\s*false\)/);
  });

  it('SelectionEngine propaga array allSelected no callback onSelectChange e suporta onMultiSelectChange', () => {
    assert.match(selectionEngineTs, /onMultiSelectChange\?:/);
    assert.match(selectionEngineTs, /this\.callbacks\.onSelectChange\(this\.selectedElement,\s*listCtx,\s*\[\.\.\.this\.selectedElements\]\)/);
    assert.match(bundleContent, /this\.callbacks\.onSelectChange\(this\.selectedElement,\s*listCtx,\s*\[\.\.\.this\.selectedElements\]\)/);
  });
});

describe('Multi-seleção — Simulação Algorítmica da Seleção Múltipla', () => {
  class MockSelectionModel {
    constructor() {
      this.selectedElements = [];
      this.selectedElement = null;
      this.historyEvents = [];
    }

    selectElementProgrammatically(el, isMulti = false) {
      if (!el) {
        this.selectedElement = null;
        this.selectedElements = [];
        this.historyEvents.push({ type: 'clear', count: 0 });
        return;
      }

      if (isMulti) {
        const idx = this.selectedElements.indexOf(el);
        if (idx !== -1) {
          this.selectedElements.splice(idx, 1);
          this.selectedElement = this.selectedElements[this.selectedElements.length - 1] || null;
          this.historyEvents.push({ type: 'toggle-off', el, count: this.selectedElements.length });
        } else {
          this.selectedElements.push(el);
          this.selectedElement = el;
          this.historyEvents.push({ type: 'add-multi', el, count: this.selectedElements.length });
        }
      } else {
        this.selectedElements = [el];
        this.selectedElement = el;
        this.historyEvents.push({ type: 'single', el, count: 1 });
      }
    }

    toggleElementSelection(el) {
      this.selectElementProgrammatically(el, true);
    }

    selectMultipleElements(els) {
      this.selectedElements = [...els];
      this.selectedElement = els[els.length - 1] || null;
    }

    clearSelection() {
      this.selectElementProgrammatically(null);
    }
  }

  it('adiciona elementos à seleção com Shift+Click e atualiza primário', () => {
    const model = new MockSelectionModel();
    const btn1 = { id: 'btn1', tagName: 'BUTTON' };
    const btn2 = { id: 'btn2', tagName: 'BUTTON' };
    const card = { id: 'card', tagName: 'DIV' };

    // 1. Clique inicial (seleção única)
    model.selectElementProgrammatically(btn1, false);
    assert.equal(model.selectedElement, btn1);
    assert.deepEqual(model.selectedElements, [btn1]);

    // 2. Shift+Click em btn2
    model.selectElementProgrammatically(btn2, true);
    assert.equal(model.selectedElement, btn2);
    assert.deepEqual(model.selectedElements, [btn1, btn2]);

    // 3. Shift+Click em card
    model.selectElementProgrammatically(card, true);
    assert.equal(model.selectedElement, card);
    assert.deepEqual(model.selectedElements, [btn1, btn2, card]);
  });

  it('remove elemento ao clicar novamente com Shift (Toggle Off)', () => {
    const model = new MockSelectionModel();
    const elA = { id: 'a' };
    const elB = { id: 'b' };
    const elC = { id: 'c' };

    model.selectMultipleElements([elA, elB, elC]);
    assert.equal(model.selectedElement, elC);
    assert.equal(model.selectedElements.length, 3);

    // Toggle off no elemento do meio (elB)
    model.toggleElementSelection(elB);
    assert.deepEqual(model.selectedElements, [elA, elC]);
    assert.equal(model.selectedElement, elC);

    // Toggle off no elemento primário ativo (elC) -> novo primário é o último restante (elA)
    model.toggleElementSelection(elC);
    assert.deepEqual(model.selectedElements, [elA]);
    assert.equal(model.selectedElement, elA);

    // Toggle off no último restante -> limpa seleção
    model.toggleElementSelection(elA);
    assert.deepEqual(model.selectedElements, []);
    assert.equal(model.selectedElement, null);
  });

  it('clique sem Shift quando há multi-seleção ativa isola apenas o elemento clicado', () => {
    const model = new MockSelectionModel();
    const el1 = { id: 'el1' };
    const el2 = { id: 'el2' };
    const el3 = { id: 'el3' };

    model.selectMultipleElements([el1, el2, el3]);
    assert.equal(model.selectedElements.length, 3);

    // Clique normal sem Shift em el2
    model.selectElementProgrammatically(el2, false);
    assert.deepEqual(model.selectedElements, [el2]);
    assert.equal(model.selectedElement, el2);
  });
});

describe('EventShield — Atalhos Globais e Bloqueio Protetor', () => {
  it('intercepta atalho Alt+L para alternar gaveta de camadas', () => {
    assert.match(eventShieldTs, /onToggleLayersShortcut\?:/);
    for (const source of [eventShieldTs, bundleContent]) {
      assert.match(source, /e\.altKey\s*&&\s*\(e\.key\.toLowerCase\(\)\s*===\s*'l'\s*\|\|\s*e\.code\s*===\s*'KeyL'\)/);
    }
  });

  it('intercepta Escape para limpar seleção atual', () => {
    assert.match(eventShieldTs, /if\s*\(e\.key\s*===\s*'Escape'\)\s*\{[\s\S]*?onEscapePressed/);
    assert.match(bundleContent, /if\s*\(e\.key\s*===\s*'Escape'\)\s*\{[\s\S]*?onEscapePressed/);
  });

  it('intercepta setas do teclado para Nudge individual (1px) e acelerado com Shift (8px)', () => {
    assert.match(eventShieldTs, /\['ArrowUp',\s*'ArrowDown',\s*'ArrowLeft',\s*'ArrowRight'\]\.includes\(e\.key\)/);
    assert.match(eventShieldTs, /const step = e\.shiftKey \? 8 : 1;/);
    assert.match(bundleContent, /const step = e\.shiftKey \? 8 : 1;/);
  });

  it('bloqueia eventos de clique e submit da página hospedeira sem afetar o #ajeito-root', () => {
    let prevented = false;
    let stopped = false;
    const mockEvent = {
      preventDefault: () => { prevented = true; },
      stopPropagation: () => { stopped = true; },
      stopImmediatePropagation: () => { stopped = true; },
      target: {
        tagName: 'BUTTON',
        closest: (selector) => selector === '#ajeito-root' ? null : null,
      },
    };

    // Função de simulação do interceptor
    const intercept = (e, isInsideUI) => {
      if (isInsideUI(e)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    // Evento em botão comum da página: bloqueado
    intercept(mockEvent, () => false);
    assert.equal(prevented, true);
    assert.equal(stopped, true);

    // Evento dentro do #ajeito-root: permitido
    let rootPrevented = false;
    const mockRootEvent = {
      preventDefault: () => { rootPrevented = true; },
      stopPropagation: () => {},
      stopImmediatePropagation: () => {},
      target: {
        tagName: 'BUTTON',
        closest: (selector) => selector === '#ajeito-root' ? { id: 'ajeito-root' } : null,
      },
    };
    intercept(mockRootEvent, () => true);
    assert.equal(rootPrevented, false);
  });
});

describe('Gaveta de Árvore de Camadas (Layers Drawer) — Estrutura e Métodos', () => {
  it('possui classe LayersDrawer com interface e propriedades essenciais no TS e Bundle', () => {
    assert.match(layersDrawerTs, /export class LayersDrawer/);
    assert.match(layersDrawerTs, /private isOpen = false;/);
    assert.match(layersDrawerTs, /private searchQuery = '';/);
    assert.match(layersDrawerTs, /public isDrawerOpen\(\): boolean/);
    assert.match(layersDrawerTs, /public open\(\): void/);
    assert.match(layersDrawerTs, /public close\(\): void/);
    assert.match(layersDrawerTs, /public toggle\(force\?: boolean\): boolean/);
    assert.match(layersDrawerTs, /public refreshTree\(\): void/);
    assert.match(layersDrawerTs, /public syncSelection\(selectedElements: HTMLElement\[\], primary: HTMLElement \| null\): void/);

    // Bundle
    assert.match(bundleContent, /class LayersDrawer/);
    assert.match(bundleContent, /isDrawerOpen\(\)/);
    assert.match(bundleContent, /refreshTree\(\)/);
    assert.match(bundleContent, /syncSelection\(selectedElements/);
  });

  it('constrói elementos visuais da gaveta (header, search, tree, footer e botões de ação)', () => {
    assert.match(layersDrawerTs, /className\s*=\s*'ajeito-layers-drawer'/);
    assert.match(layersDrawerTs, /id="ajeito-layers-count"/);
    assert.match(layersDrawerTs, /id="ajeito-layers-search"/);
    assert.match(layersDrawerTs, /id="ajeito-layers-tree"/);
    assert.match(layersDrawerTs, /id="ajeito-layers-btn-refresh"/);
    assert.match(layersDrawerTs, /id="ajeito-layers-btn-close"/);
    assert.match(layersDrawerTs, /id="ajeito-layers-footer-status"/);

    // Bundle
    assert.match(bundleContent, /ajeito-layers-drawer/);
    assert.match(bundleContent, /ajeito-layers-count/);
    assert.match(bundleContent, /ajeito-layers-search/);
    assert.match(bundleContent, /ajeito-layers-tree/);
  });

  it('suporta ações de visibilidade (Eye Toggle) e trava de seleção (Lock Toggle)', () => {
    assert.match(layersDrawerTs, /data-action="toggle-visibility"/);
    assert.match(layersDrawerTs, /data-action="toggle-lock"/);
    assert.match(layersDrawerTs, /data-action="toggle-collapse"/);
    assert.match(layersDrawerTs, /toggleElementVisibility\(el:/);
    assert.match(layersDrawerTs, /toggleElementLock\(el:/);

    // Bundle
    assert.match(bundleContent, /data-action="toggle-visibility"/);
    assert.match(bundleContent, /data-action="toggle-lock"/);
    assert.match(bundleContent, /toggleElementVisibility\(el\)/);
    assert.match(bundleContent, /toggleElementLock\(el\)/);
  });

  it('ignora tags de sistema e nós internos do Ajeito e Astro Dev Toolbar', () => {
    assert.match(layersDrawerTs, /'SCRIPT'/);
    assert.match(layersDrawerTs, /'STYLE'/);
    assert.match(layersDrawerTs, /'ASTRO-DEV-TOOLBAR'/);
    assert.match(layersDrawerTs, /el\.id === 'ajeito-root'/);
    assert.match(bundleContent, /IGNORED_LAYER_TAGS/);
  });

  it('simula lógica de filtro de busca por tag, id e classe na árvore de camadas', () => {
    const filterLayer = (tag, id, classList, query) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      const idStr = id ? `#${id}` : '';
      const classStr = classList.map(c => `.${c}`).join('');
      return tag.toLowerCase().includes(q) || idStr.toLowerCase().includes(q) || classStr.toLowerCase().includes(q);
    };

    assert.equal(filterLayer('button', 'btn-submit', ['primary', 'large'], 'submit'), true);
    assert.equal(filterLayer('div', 'card-container', ['shadow-md'], 'card'), true);
    assert.equal(filterLayer('span', '', ['text-sm', 'badge'], 'badge'), true);
    assert.equal(filterLayer('h1', 'title', [], 'button'), false);
  });

  it('simula toggle de visibilidade (Eye Toggle) de um elemento DOM', () => {
    const hiddenMap = new Map();
    const toggleVis = (el) => {
      if (hiddenMap.has(el)) {
        el.style.display = hiddenMap.get(el);
        hiddenMap.delete(el);
        return 'exibido';
      } else {
        hiddenMap.set(el, el.style.display);
        el.style.display = 'none';
        return 'ocultado';
      }
    };

    const mockElement = { tagName: 'DIV', style: { display: 'flex' } };
    assert.equal(toggleVis(mockElement), 'ocultado');
    assert.equal(mockElement.style.display, 'none');

    assert.equal(toggleVis(mockElement), 'exibido');
    assert.equal(mockElement.style.display, 'flex');
  });

  it('simula toggle de trava de seleção (Lock Toggle) de um elemento DOM', () => {
    const lockedSet = new Set();
    const attrs = new Map();
    const mockElement = {
      tagName: 'SECTION',
      setAttribute: (k, v) => attrs.set(k, v),
      removeAttribute: (k) => attrs.delete(k),
    };

    const toggleLock = (el) => {
      if (lockedSet.has(el)) {
        lockedSet.delete(el);
        el.removeAttribute('data-ajeito-ignore');
        return 'destravado';
      } else {
        lockedSet.add(el);
        el.setAttribute('data-ajeito-ignore', 'true');
        return 'travado';
      }
    };

    assert.equal(toggleLock(mockElement), 'travado');
    assert.equal(attrs.get('data-ajeito-ignore'), 'true');
    assert.equal(lockedSet.has(mockElement), true);

    assert.equal(toggleLock(mockElement), 'destravado');
    assert.equal(attrs.has('data-ajeito-ignore'), false);
    assert.equal(lockedSet.has(mockElement), false);
  });
});

describe('TopBarBridge & SelectionOverlay — Integração da Multi-seleção e Camadas', () => {
  it('TopBarBridge renderiza botão #ajeito-btn-layers com callback onToggleLayers e setLayersOpen', () => {
    assert.match(topbarBridgeTs, /this\.iconButton\('layers', 'Camadas'/);
    assert.match(topbarBridgeTs, /onToggleLayers\?: \(\) => void;/);
    assert.match(topbarBridgeTs, /setLayersOpen\(open: boolean\): void/);

    // Bundle
    assert.match(bundleContent, /this\.iconButton\('layers', 'Camadas'/);
    assert.match(bundleContent, /setLayersOpen\(open\)/);
  });

  it('SelectionOverlay renderiza caixas secundárias (.ajeito-select-box--secondary) e badge de resumo (.ajeito-multi-badge)', () => {
    assert.match(selectionOverlayTs, /secondarySelectBoxes:\s*HTMLElement\[\]/);
    assert.match(selectionOverlayTs, /multiBadge:\s*HTMLElement/);
    assert.match(selectionOverlayTs, /ajeito-select-box--secondary/);
    assert.match(selectionOverlayTs, /ajeito-multi-badge/);
    assert.match(selectionOverlayTs, /Multi-seleção:\s*\$\{allValid\.length\}\s*elementos/);

    // Bundle
    assert.match(bundleContent, /secondarySelectBoxes/);
    assert.match(bundleContent, /ajeito-select-box--secondary/);
    assert.match(bundleContent, /ajeito-multi-badge/);
  });

  it('FloatingHUD exibe banner de multi-seleção e aplica estilos em lote a todos os elementos selecionados', () => {
    assert.match(floatingHudTs, /allSelectedElements:\s*HTMLElement\[\]/);
    assert.match(floatingHudTs, /ajeito-hud-multi-banner/);
    // Atualizado: a escrita em lote agora usa o snapshot da seleção (applyEdit -> applyStyleToTargets),
    // não a seleção lida no disparo do evento (ver tests/hud-edit-isolation.test.mjs).
    assert.match(floatingHudTs, /applyEdit\(/);
    assert.match(floatingHudTs, /applyStyleToTargets\(\s*ctx\.targets/);

    // Bundle
    assert.match(bundleContent, /allSelectedElements/);
    assert.match(bundleContent, /ajeito-hud-multi-banner/);
    assert.match(bundleContent, /applyStyleToTargets/);
    assert.match(bundleContent, /for \(const el of targets \|\| \[\]\)/);
  });
});

describe('Index Bootstrapper & Shadow DOM — Conexão Completa', () => {
  it('index.ts instancia LayersDrawer, conecta atalho Alt+L e TopBar onToggleLayers', () => {
    assert.match(indexTs, /this\.layersDrawer\s*=\s*new LayersDrawer/);
    assert.match(indexTs, /onToggleLayersShortcut:\s*\(\)\s*=>\s*this\.toggleLayersDrawer\(\)/);
    assert.match(indexTs, /onToggleLayers:\s*\(\)\s*=>\s*this\.toggleLayersDrawer\(\)/);
    assert.match(indexTs, /toggleLayersDrawer\(\):\s*void/);

    // Sincronização de seleção bidirecional
    assert.match(indexTs, /this\.layersDrawer\?\.syncSelection\(selectionList,\s*el\)/);

    // Bundle
    assert.match(bundleContent, /this\.layersDrawer = new LayersDrawer/);
    assert.match(bundleContent, /toggleLayersDrawer\(\)/);
  });

  it('index.ts suporta Nudge de teclado em lote para todos os elementos na multi-seleção', () => {
    assert.match(indexTs, /const selectedList = this\.selectionEngine\.getSelectedElements\(\);/);
    assert.match(indexTs, /for\s*\(const el of selectedList\)/);
    assert.match(bundleContent, /const selectedList = this\.selectionEngine\.getSelectedElements\(\);/);
  });

  it('Shadow DOM possui estilos isolados para caixas secundárias, badge de contagem e gaveta de camadas', () => {
    assert.match(shadowHostTs, /\.ajeito-select-box--secondary\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-multi-badge\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-layers-drawer\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-layers-drawer--open\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-btn--active\s*\{/);

    // Bundle
    assert.match(bundleContent, /\.ajeito-select-box--secondary/);
    assert.match(bundleContent, /\.ajeito-multi-badge/);
    assert.match(bundleContent, /\.ajeito-layers-drawer/);
  });
});

describe('LayersDrawer — Cache de Metadados, Delegação e Patch Incremental (Runtime)', () => {
  function createLayersHarness() {
    const { document: doc, body } = createFakeDom();

    // Estende FakeNode com propriedades usadas pelo LayersDrawer
    if (!Object.getOwnPropertyDescriptor(FakeNode.prototype, 'childElementCount')) {
      Object.defineProperty(FakeNode.prototype, 'childElementCount', {
        get() {
          return this.children.length;
        },
        configurable: true,
      });
    }
    if (!FakeNode.prototype.scrollIntoView) {
      FakeNode.prototype.scrollIntoView = () => {};
    }

    // ShadowRoot simulado para que drawerEl.getRootNode().activeElement acompanhe focus()
    const shadowRoot = new FakeNode('div', doc);
    shadowRoot.isDocumentRoot = true;
    Object.defineProperty(shadowRoot, 'activeElement', {
      get: () => doc.activeElement,
      configurable: true,
    });
    const uiLayer = doc.createElement('div');
    shadowRoot.appendChild(uiLayer);

    // Timers determinísticos para testar debounce sem esperas reais
    let nextTimerId = 1;
    const timers = new Map();
    const fakeSetTimeout = (fn, delay) => {
      const id = nextTimerId++;
      timers.set(id, { fn, delay });
      return id;
    };
    const fakeClearTimeout = (id) => {
      timers.delete(id);
    };
    const flushTimers = () => {
      const entries = [...timers.entries()];
      timers.clear();
      for (const [, { fn }] of entries) fn();
    };

    let extractCalls = 0;
    const extractComponentStack = (el) => {
      extractCalls++;
      const comp = el.getAttribute('data-comp');
      return comp ? [{ componentName: comp, atomicRole: 'molecule' }] : [];
    };

    let selectedElements = [];
    let primarySelected = null;
    const selectionEngine = {
      isElementSelected: (el) => selectedElements.includes(el),
      getSelectedElement: () => primarySelected,
      getSelectedElements: () => [...selectedElements],
      isMultiSelectMode: () => false,
      selectElementProgrammatically: (el, multi) => {
        if (multi) {
          const idx = selectedElements.indexOf(el);
          if (idx >= 0) selectedElements.splice(idx, 1);
          else selectedElements.push(el);
          primarySelected = selectedElements[selectedElements.length - 1] || null;
        } else {
          selectedElements = [el];
          primarySelected = el;
        }
      },
    };

    const hoveredEvents = [];
    const toasts = [];
    const code = [
      bundleStyleCode('src-canvas/ui/icons.ts'),
      bundleStyleCode('src-canvas/ui/html-escape.ts'),
      bundleStyleCode('src-canvas/ui/layers-drawer.ts'),
      'return { LayersDrawer };',
    ].join('\n');

    const { LayersDrawer } = new Function(
      'document',
      'HTMLElement',
      'extractComponentStack',
      'setTimeout',
      'clearTimeout',
      code
    )(doc, FakeNode, extractComponentStack, fakeSetTimeout, fakeClearTimeout);

    const drawer = new LayersDrawer(uiLayer, selectionEngine, {}, {
      onHoverElement: (el) => hoveredEvents.push(el),
      onToast: (msg, variant) => toasts.push({ msg, variant }),
    });

    const makeEl = (tag, { id = '', classes = [], attrs = {}, text = '' } = {}) => {
      const el = doc.createElement(tag);
      if (id) el.id = id;
      for (const c of classes) el.classList.add(c);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (text) el.appendChild({ nodeType: 3, nodeValue: text, data: text, parentNode: el });
      return el;
    };

    return {
      doc,
      body,
      uiLayer,
      drawer,
      timers,
      flushTimers,
      getExtractCalls: () => extractCalls,
      resetExtractCalls: () => { extractCalls = 0; },
      hoveredEvents,
      toasts,
      makeEl,
      setSelected: (els, primary) => {
        selectedElements = els;
        primarySelected = primary;
      },
      getTree: () => uiLayer.querySelector('#ajeito-layers-tree'),
      getSearch: () => uiLayer.querySelector('#ajeito-layers-search'),
      getRows: () => uiLayer.querySelectorAll('.ajeito-layer-item'),
    };
  }

  it('reutiliza metadados em cache durante busca e toggles sem chamar extractComponentStack novamente', () => {
    const h = createLayersHarness();
    const header = h.makeEl('header', { id: 'site-header', attrs: { 'data-comp': 'HeaderBar' } });
    const nav = h.makeEl('nav', { classes: ['main-nav'] });
    const cta = h.makeEl('button', { id: 'cta-btn', text: 'Assinar' });
    nav.appendChild(cta);
    header.appendChild(nav);
    h.body.appendChild(header);

    h.drawer.open();
    assert.equal(h.getExtractCalls(), 3, 'open() deve escanear cada camada exatamente uma vez');

    h.resetExtractCalls();
    const search = h.getSearch();
    search.value = 'cta';
    search.dispatchEvent(makeEvent('input'));
    h.flushTimers();
    assert.equal(h.getExtractCalls(), 0, 'busca não deve reexecutar extractComponentStack');
    assert.equal(h.getRows().length, 1);

    // Limpar busca e alternar visibilidade, trava e colapso sem reescanear fibras
    search.value = '';
    search.dispatchEvent(makeEvent('input'));
    assert.equal(h.getExtractCalls(), 0, 'limpar busca não deve reescanear fibras');
    assert.equal(h.getRows().length, 3);

    const headerRow = h.getRows()[0];
    headerRow.querySelector('[data-action="toggle-visibility"]').click();
    headerRow.querySelector('[data-action="toggle-lock"]').click();
    headerRow.querySelector('[data-action="toggle-collapse"]').click();
    headerRow.querySelector('[data-action="toggle-collapse"]').click();
    assert.equal(h.getExtractCalls(), 0, 'toggles de visibilidade, trava e colapso não devem reescanear fibras');
  });

  it('pré-filtra nós em cache antes de criar DOM na busca (zero linhas descartadas)', () => {
    const h = createLayersHarness();
    const section = h.makeEl('section', { id: 'hero' });
    const cardA = h.makeEl('div', { id: 'card-a' });
    const cardB = h.makeEl('div', { id: 'card-b' });
    const targetBtn = h.makeEl('button', { id: 'unique-needle' });
    cardA.appendChild(h.makeEl('p', { text: 'Texto qualquer' }));
    cardB.appendChild(targetBtn);
    section.appendChild(cardA);
    section.appendChild(cardB);
    h.body.appendChild(section);

    h.drawer.open();

    // Instrumenta createElement e remove para garantir zero linhas descartadas durante a busca
    let rowsCreated = 0;
    let rowsRemoved = 0;
    const origCreate = h.doc.createElement.bind(h.doc);
    h.doc.createElement = (tag) => {
      const node = origCreate(tag);
      const origSetAttr = node.setAttribute.bind(node);
      node.setAttribute = (name, value) => {
        if (name === 'role' && value === 'treeitem') rowsCreated++;
        return origSetAttr(name, value);
      };
      const origRemove = node.remove.bind(node);
      node.remove = () => {
        if (node.getAttribute('role') === 'treeitem') rowsRemoved++;
        return origRemove();
      };
      return node;
    };

    const search = h.getSearch();
    search.value = 'unique-needle';
    search.dispatchEvent(makeEvent('input'));
    h.flushTimers();

    assert.equal(rowsCreated, 1, 'deve criar exatamente 1 linha treeitem para o único nó correspondente');
    assert.equal(rowsRemoved, 0, 'nenhuma linha treeitem deve ser criada e descartada');
    assert.equal(h.getRows().length, 1);
    assert.equal(h.getRows()[0].dataset.tag, 'button');
  });

  it('delega eventos na árvore (zero listeners por linha) e deduplica hover entre spans internos', () => {
    const h = createLayersHarness();
    const divA = h.makeEl('div', { id: 'layer-a' });
    const divB = h.makeEl('div', { id: 'layer-b' });
    h.body.appendChild(divA);
    h.body.appendChild(divB);

    h.drawer.open();
    const rows = h.getRows();
    assert.equal(rows.length, 2);

    for (const row of rows) {
      assert.equal(row.listeners.size, 0, 'linhas individuais não devem registrar addEventListener');
    }

    const rowA = rows[0];
    const nameSpanA = rowA.querySelector('.ajeito-layer-name');
    const classesSpanA = rowA.querySelector('.ajeito-layer-classes');

    nameSpanA.dispatchEvent(makeEvent('mouseover'));
    classesSpanA.dispatchEvent(makeEvent('mouseover'));
    assert.equal(h.hoveredEvents.length, 1, 'mover entre spans da mesma linha não deve duplicar onHoverElement');
    assert.equal(h.hoveredEvents[0], divA);
    assert.equal(rowA.classList.contains('ajeito-layer-item--hovered'), true);

    const rowB = rows[1];
    rowB.dispatchEvent(makeEvent('mouseover'));
    assert.equal(h.hoveredEvents.length, 2);
    assert.equal(h.hoveredEvents[1], divB);
    assert.equal(rowA.classList.contains('ajeito-layer-item--hovered'), false);
    assert.equal(rowB.classList.contains('ajeito-layer-item--hovered'), true);

    h.getTree().dispatchEvent(makeEvent('mouseleave', { bubbles: false }));
    assert.equal(h.hoveredEvents.length, 3);
    assert.equal(h.hoveredEvents[2], null);
    assert.equal(rowB.classList.contains('ajeito-layer-item--hovered'), false);
  });

  it('faz debounce na busca, faz flush imediato em ArrowDown ou limpeza e cancela em close/refreshTree', () => {
    const h = createLayersHarness();
    const alpha = h.makeEl('div', { id: 'alpha' });
    const beta = h.makeEl('button', { id: 'beta' });
    h.body.appendChild(alpha);
    h.body.appendChild(beta);

    h.drawer.open();
    const search = h.getSearch();

    // Digitação debounced: não renderiza imediatamente e coalescing de várias teclas
    search.value = 'b';
    search.dispatchEvent(makeEvent('input'));
    assert.equal(h.getRows().length, 2, 'busca com texto não deve reconstruir antes do debounce');
    assert.equal(h.timers.size, 1);

    search.value = 'beta';
    search.dispatchEvent(makeEvent('input'));
    assert.equal(h.timers.size, 1, 'nova tecla deve substituir timer pendente');

    // ArrowDown faz flush imediato e foca o primeiro resultado
    search.dispatchEvent(makeEvent('keydown', { key: 'ArrowDown' }));
    assert.equal(h.timers.size, 0, 'ArrowDown deve consumir o timer pendente');
    assert.equal(h.getRows().length, 1);
    assert.equal(h.doc.activeElement, h.getRows()[0]);

    // Limpar query renderiza imediatamente sem timer
    search.value = '';
    search.dispatchEvent(makeEvent('input'));
    assert.equal(h.timers.size, 0);
    assert.equal(h.getRows().length, 2);

    // close() cancela timer pendente
    search.value = 'alpha';
    search.dispatchEvent(makeEvent('input'));
    assert.equal(h.timers.size, 1);
    h.drawer.close();
    assert.equal(h.timers.size, 0, 'close() deve cancelar timer pendente da busca');
  });

  it('atualiza visibilidade, trava e colapso no lugar com ARIA correto e transfere foco ao recolher ancestral focado', () => {
    const h = createLayersHarness();
    const parent = h.makeEl('section', { id: 'parent' });
    const child = h.makeEl('button', { id: 'child' });
    parent.appendChild(child);
    h.body.appendChild(parent);

    h.drawer.open();
    const [parentRow, childRow] = h.getRows();

    // Patch in-place de visibilidade
    const visBtn = parentRow.querySelector('button[data-action="toggle-visibility"]');
    visBtn.click();
    assert.equal(h.getRows()[0], parentRow, 'toggle de visibilidade deve preservar o mesmo nó DOM da linha');
    assert.equal(parent.style.display, 'none');
    assert.equal(parentRow.classList.contains('ajeito-layer-item--hidden'), true);
    assert.equal(visBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(visBtn.getAttribute('aria-label'), 'Mostrar na prévia');

    // Patch in-place de trava
    const lockBtn = parentRow.querySelector('button[data-action="toggle-lock"]');
    lockBtn.click();
    assert.equal(h.getRows()[0], parentRow, 'toggle de trava deve preservar o mesmo nó DOM da linha');
    assert.equal(parent.getAttribute('data-ajeito-ignore'), 'true');
    assert.equal(parentRow.classList.contains('ajeito-layer-item--locked'), true);
    assert.equal(lockBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(lockBtn.getAttribute('aria-label'), 'Desbloquear seleção');

    // Foca filho e recolhe o pai -> foco e roving tabIndex devem migrar para o pai
    childRow.focus();
    childRow.dispatchEvent(makeEvent('focusin'));
    assert.equal(childRow.tabIndex, 0);
    assert.equal(parentRow.tabIndex, -1);

    const caret = parentRow.querySelector('[data-action="toggle-collapse"]');
    caret.click();
    assert.equal(h.getRows().length, 1);
    assert.equal(h.getRows()[0], parentRow, 'recolher deve manter a linha pai sem recriá-la');
    assert.equal(parentRow.getAttribute('aria-expanded'), 'false');
    assert.equal(parentRow.getAttribute('aria-owns'), null);
    assert.equal(caret.getAttribute('aria-label'), 'Expandir');
    assert.equal(parentRow.tabIndex, 0, 'roving tabIndex deve ir para a linha pai recolhida');
    assert.equal(h.doc.activeElement, parentRow, 'foco ativo deve migrar para a linha pai recolhida');

    // Expande novamente no lugar
    caret.click();
    assert.equal(h.getRows().length, 2);
    assert.equal(parentRow.getAttribute('aria-expanded'), 'true');
    assert.ok(parentRow.getAttribute('aria-owns'), 'aria-owns deve ser restaurado ao expandir');
    assert.equal(caret.getAttribute('aria-label'), 'Recolher');
  });

  it('mantém ordem visual na navegação por teclado após expandir subárvore parcial e expande ancestrais em syncSelection', () => {
    const h = createLayersHarness();
    const first = h.makeEl('section', { id: 'first' });
    const firstChild = h.makeEl('p', { id: 'first-child' });
    const second = h.makeEl('footer', { id: 'second' });
    first.appendChild(firstChild);
    h.body.appendChild(first);
    h.body.appendChild(second);

    h.drawer.open();
    const firstRow = h.getRows()[0];
    firstRow.focus();
    firstRow.dispatchEvent(makeEvent('focusin'));

    // Recolhe e expande o primeiro nó via teclado (ArrowLeft / ArrowRight)
    firstRow.dispatchEvent(makeEvent('keydown', { key: 'ArrowLeft' }));
    assert.equal(h.getRows().length, 2);
    assert.equal(firstRow.getAttribute('aria-expanded'), 'false');

    firstRow.dispatchEvent(makeEvent('keydown', { key: 'ArrowRight' }));
    assert.equal(h.getRows().length, 3);
    assert.equal(firstRow.getAttribute('aria-expanded'), 'true');

    // ArrowDown a partir de `first` deve ir para `firstChild` (ordem visual), não para `second`
    firstRow.dispatchEvent(makeEvent('keydown', { key: 'ArrowDown' }));
    const rowsAfterExpand = h.getRows();
    assert.equal(h.doc.activeElement, rowsAfterExpand[1], 'ArrowDown deve ir para o filho recém-expandido em ordem visual');

    rowsAfterExpand[1].dispatchEvent(makeEvent('keydown', { key: 'End' }));
    assert.equal(h.doc.activeElement, rowsAfterExpand[2], 'End deve ir para o último item visível');

    rowsAfterExpand[2].dispatchEvent(makeEvent('keydown', { key: 'Home' }));
    assert.equal(h.doc.activeElement, rowsAfterExpand[0], 'Home deve ir para o primeiro item visível');

    // Recolhe `first` e sincroniza seleção em `firstChild` -> expande no lugar sem reescanear fibras
    firstRow.querySelector('[data-action="toggle-collapse"]').click();
    assert.equal(h.getRows().length, 2);
    h.resetExtractCalls();
    h.setSelected([firstChild], firstChild);
    h.drawer.syncSelection([firstChild], firstChild);
    assert.equal(h.getExtractCalls(), 0, 'syncSelection deve expandir ancestrais recolhidos a partir do cache');
    assert.equal(h.getRows().length, 3);
    assert.equal(h.getRows()[1].getAttribute('aria-selected'), 'true');
  });

  it('faz fallback para refreshTree quando um elemento desconectado do DOM recebe ação in-place', () => {
    const h = createLayersHarness();
    const live = h.makeEl('div', { id: 'live' });
    const detached = h.makeEl('div', { id: 'detached' });
    h.body.appendChild(live);
    h.body.appendChild(detached);

    h.drawer.open();
    assert.equal(h.getRows().length, 2);

    // Desconecta o elemento enquanto a gaveta está aberta
    detached.remove();
    assert.equal(detached.isConnected, false);

    h.resetExtractCalls();
    const detachedRow = h.getRows()[1];
    detachedRow.querySelector('button[data-action="toggle-visibility"]').click();

    assert.equal(h.getExtractCalls(), 1, 'ação em elemento desconectado deve cair no fallback refreshTree()');
    assert.equal(h.getRows().length, 1, 'linha desconectada deve ser removida após fallback');
  });
});
