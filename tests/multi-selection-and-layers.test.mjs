/**
 * Ajeito — Testes de Regressão e Validação da Multi-seleção (Shift+Click)
 * e Gaveta de Árvore de Camadas (Layers Drawer) na feature Seleção Direta & EventShield
 */

import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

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

  it('usa estrutura acessível role="treegrid" com rows, gridcells, aria-labelledby e sem wrappers órfãos', () => {
    for (const source of [layersDrawerTs, bundleContent]) {
      assert.match(source, /id="ajeito-layers-tree"[^>]*role="treegrid"/);
      assert.match(source, /setAttribute\('aria-multiselectable',\s*'true'\)/);
      assert.match(source, /setAttribute\('role',\s*'row'\)/);
      assert.match(source, /setAttribute\('aria-labelledby',\s*labelId\)/);
      assert.match(source, /setAttribute\('aria-description',\s*extraDescription\)/);
      assert.match(source, /<div class="ajeito-layer-cell" role="gridcell">/);
      assert.match(source, /<div class="ajeito-layer-label" id="\$\{labelId\}"/);
      assert.match(source, /<div class="ajeito-layer-tools" role="gridcell">/);
      assert.match(source, /class="ajeito-layer-caret"[^>]*aria-hidden="true"/);
      assert.match(source, /class="ajeito-layer-icon" aria-hidden="true"/);
      assert.match(source, /class="ajeito-icon-btn ajeito-layer-btn /);
    }

    assert.doesNotMatch(layersDrawerTs, /role="tree"/);
    assert.doesNotMatch(layersDrawerTs, /setAttribute\('role',\s*'treeitem'\)/);
    assert.doesNotMatch(layersDrawerTs, /ajeito-layer-caret"[^>]*role="button"/);
    assert.doesNotMatch(layersDrawerTs, /ajeito-layer-node-wrapper/);
    assert.doesNotMatch(layersDrawerTs, /setAttribute\('role',\s*'group'\)/);
    assert.doesNotMatch(layersDrawerTs, /setAttribute\('aria-owns'/);
  });

  it('mantém botões de ocultar e travar acessíveis por teclado sem visibility: hidden', () => {
    const lockedHiddenRule = /\.ajeito-layer-item--hidden:not\(:hover\):not\(\.ajeito-layer-item--selected\):not\(:focus-within\) \.ajeito-layer-btn:not\(\.ajeito-layer-btn--active\),\s*\.ajeito-layer-item--locked:not\(:hover\):not\(\.ajeito-layer-item--selected\):not\(:focus-within\) \.ajeito-layer-btn:not\(\.ajeito-layer-btn--active\)\s*\{\s*opacity:\s*0;\s*\}/;
    assert.match(shadowHostTs, lockedHiddenRule);
    assert.match(bundleContent, lockedHiddenRule);
    assert.doesNotMatch(shadowHostTs, /\.ajeito-layer-item--(?:hidden|locked)[^}]*visibility:\s*hidden/);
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
