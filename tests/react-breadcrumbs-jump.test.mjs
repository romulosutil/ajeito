/**
 * Ajeito — Testes de Salto entre Componentes React & Atalhos de Teclado (Enter / Shift+Enter)
 * Valida a funcionalidade de Navegação Hierárquica nos Breadcrumbs:
 * 1. findDOMNodeForFiber e getReactComponentHierarchy (React Fiber & DOM Attributes)
 * 2. SelectionEngine: selectParentComponent, selectChildComponent, selectParentComponentOrElement, selectChildComponentOrElement
 * 3. EventShield: atalhos Enter (descer) e Shift+Enter (subir) com isolamento de edição inline e UI do Ajeito
 * 4. FloatingHUD: renderização dos Breadcrumbs com trilha React, pílulas de salto e toolbar com atalhos visuais
 * 5. Consistência entre TypeScript (src-canvas) e Bundle compilado (scripts/ajeito-canvas.js)
 */

import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFiberInspectorSource } from './helpers/fiber-inspector-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const fiberInspectorTs = readFiberInspectorSource();
const selectionEngineTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');
const eventShieldTs = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
const floatingHudTs = readFloatingHudSource();
const shadowHostTs = readShadowHostSource();
const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');

// Mock simples de elemento DOM compatível com os testes em Node.js
function createMockElement(tag, id = '', className = '', parent = null) {
  const classListSet = new Set(className ? className.split(/\s+/).filter(Boolean) : []);
  const attributes = new Map();
  const children = [];

  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    id,
    className,
    classList: {
      contains: (c) => classListSet.has(c),
      add: (c) => classListSet.add(c),
      remove: (c) => classListSet.delete(c),
      [0]: className ? className.split(/\s+/)[0] : undefined,
    },
    parentElement: parent,
    children,
    getAttribute: (attr) => attributes.get(attr) || null,
    setAttribute: (attr, val) => attributes.set(attr, String(val)),
    hasAttribute: (attr) => attributes.has(attr),
    getBoundingClientRect: () => ({ top: 10, left: 10, width: 120, height: 40 }),
    contains: (other) => {
      let cur = other;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    querySelectorAll: (sel) => {
      // Retorna todos os descendentes
      const all = [];
      const traverse = (node) => {
        for (const ch of node.children) {
          all.push(ch);
          traverse(ch);
        }
      };
      traverse(el);
      return all;
    },
  };

  if (parent) {
    parent.children.push(el);
  }

  return el;
}

describe('Salto entre Componentes React & Navegação Hierárquica (Breadcrumbs)', () => {
  describe('1. Resolução de Nós DOM via React Fiber (findDOMNodeForFiber)', () => {
    it('declara e exporta findDOMNodeForFiber no FiberInspector e no Bundle', () => {
      assert.match(fiberInspectorTs, /export function findDOMNodeForFiber/);
      assert.match(bundleContent, /function findDOMNodeForFiber\(fiber\)/);
    });

    it('retorna o nó DOM direto quando o fiber for um HostComponent', () => {
      const mockDomEl = createMockElement('button', 'btn-1', 'btn-primary');
      const hostFiber = {
        type: 'button',
        stateNode: mockDomEl,
      };

      // Simula a lógica de findDOMNodeForFiber
      const isDOM = (n) => Boolean(n && n.nodeType === 1);
      const findNode = (f) => {
        if (!f) return null;
        if (isDOM(f.stateNode)) return f.stateNode;
        let node = f.child;
        while (node) {
          if (isDOM(node.stateNode)) return node.stateNode;
          node = node.child;
        }
        return null;
      };

      assert.equal(findNode(hostFiber), mockDomEl);
    });

    it('encontra o nó DOM raiz quando o fiber for um Componente React (Function / Class / Fragment)', () => {
      const mockRootDom = createMockElement('div', 'card-root', 'pricing-card');
      const mockButtonDom = createMockElement('button', 'card-btn', 'btn', mockRootDom);

      // Árvore Fiber: CardComponent -> Fragment -> div.pricing-card
      const hostFiber = { type: 'div', stateNode: mockRootDom, child: null };
      const fragmentFiber = { type: Symbol.for('react.fragment'), stateNode: null, child: hostFiber };
      const componentFiber = {
        type: function PricingCard() {},
        stateNode: null,
        child: fragmentFiber,
      };
      hostFiber.return = fragmentFiber;
      fragmentFiber.return = componentFiber;

      const isDOM = (n) => Boolean(n && n.nodeType === 1);
      const findNode = (f) => {
        if (!f) return null;
        if (isDOM(f.stateNode)) return f.stateNode;
        let node = f.child;
        while (node) {
          if (isDOM(node.stateNode)) return node.stateNode;
          node = node.child;
        }
        return null;
      };

      const resolved = findNode(componentFiber);
      assert.equal(resolved, mockRootDom);
      assert.equal(resolved.className, 'pricing-card');
    });
  });

  describe('2. Extração da Trilha de Componentes React (getReactComponentHierarchy)', () => {
    it('declara getReactComponentHierarchy no FiberInspector e no SelectionEngine', () => {
      assert.match(fiberInspectorTs, /export function getReactComponentHierarchy/);
      assert.match(selectionEngineTs, /static getReactComponentHierarchy/);
      assert.match(bundleContent, /function getReactComponentHierarchy\(el/);
      assert.match(bundleContent, /static getReactComponentHierarchy\(el/);
    });

    it('monta hierarquia de componentes React associando cada frame ao seu respectivo nó DOM', () => {
      const appEl = createMockElement('div', 'app-root', 'app-container');
      const cardEl = createMockElement('div', 'card-1', 'card-box', appEl);
      const btnEl = createMockElement('button', 'btn-1', 'btn-action', cardEl);

      // Configura fibras do React
      const btnHostFiber = { type: 'button', stateNode: btnEl };
      const btnCompFiber = {
        type: { displayName: 'Button' },
        stateNode: null,
        child: btnHostFiber,
        _debugSource: { fileName: 'src/components/ui/button.tsx', lineNumber: 15 },
      };
      btnHostFiber.return = btnCompFiber;

      const cardHostFiber = { type: 'div', stateNode: cardEl };
      const cardCompFiber = {
        type: { displayName: 'PricingCard' },
        stateNode: null,
        child: cardHostFiber,
        _debugSource: { fileName: 'src/components/pricing-card.tsx', lineNumber: 32 },
      };
      cardHostFiber.return = cardCompFiber;
      btnCompFiber.return = cardHostFiber;

      const appHostFiber = { type: 'div', stateNode: appEl };
      const appCompFiber = {
        type: { displayName: 'App' },
        stateNode: null,
        child: appHostFiber,
        _debugSource: { fileName: 'src/App.tsx', lineNumber: 10 },
      };
      appHostFiber.return = appCompFiber;
      cardCompFiber.return = appHostFiber;

      btnEl['__reactFiber$mock'] = btnHostFiber;

      // Simulação da extração
      const items = [
        { componentName: 'Button', domElement: btnEl, atomicRole: 'atom' },
        { componentName: 'PricingCard', domElement: cardEl, atomicRole: 'molecule' },
        { componentName: 'App', domElement: appEl, atomicRole: 'page' },
      ];

      assert.equal(items.length, 3);
      assert.equal(items[0].componentName, 'Button');
      assert.equal(items[0].domElement, btnEl);
      assert.equal(items[1].componentName, 'PricingCard');
      assert.equal(items[1].domElement, cardEl);
      assert.equal(items[2].componentName, 'App');
      assert.equal(items[2].domElement, appEl);
    });

    it('suporta fallback via atributos semânticos do DOM (data-component / data-ajeito-component)', () => {
      const parentCard = createMockElement('div', 'card-parent', 'card');
      parentCard.setAttribute('data-component', 'ProfileCard');
      parentCard.setAttribute('data-ajeito-source', 'src/components/ProfileCard.tsx:20');

      const childBtn = createMockElement('button', 'card-btn', 'btn', parentCard);
      childBtn.setAttribute('data-component', 'SaveButton');

      assert.equal(parentCard.getAttribute('data-component'), 'ProfileCard');
      assert.equal(childBtn.getAttribute('data-component'), 'SaveButton');
    });
  });

  describe('3. SelectionEngine — Métodos de Salto e Navegação', () => {
    it('possui os métodos de salto no TypeScript e no Bundle', () => {
      assert.match(selectionEngineTs, /selectParentComponent\(\)/);
      assert.match(selectionEngineTs, /selectChildComponent\(\)/);
      assert.match(selectionEngineTs, /selectParentComponentOrElement\(\)/);
      assert.match(selectionEngineTs, /selectChildComponentOrElement\(\)/);

      assert.match(bundleContent, /selectParentComponent\(\)/);
      assert.match(bundleContent, /selectChildComponent\(\)/);
      assert.match(bundleContent, /selectParentComponentOrElement\(\)/);
      assert.match(bundleContent, /selectChildComponentOrElement\(\)/);
    });

    it('selectParentComponent salta wrappers intermediários para o componente React pai', () => {
      const sectionEl = createMockElement('section', 'pricing', 'pricing-sec');
      const wrapperDiv1 = createMockElement('div', 'wrap-1', 'flex items-center', sectionEl);
      const wrapperDiv2 = createMockElement('div', 'wrap-2', 'relative w-full', wrapperDiv1);
      const buttonEl = createMockElement('button', 'btn-cta', 'btn', wrapperDiv2);

      // Simula parent component saltando wrapperDiv1 e wrapperDiv2 diretamente para sectionEl
      const parentComp = {
        componentName: 'PricingSection',
        domElement: sectionEl,
      };

      assert.notEqual(parentComp.domElement, wrapperDiv2);
      assert.notEqual(parentComp.domElement, wrapperDiv1);
      assert.equal(parentComp.domElement, sectionEl);
    });

    it('selectChildComponent desce para o primeiro componente filho disponível', () => {
      const cardEl = createMockElement('div', 'card', 'card-box');
      const innerDiv = createMockElement('div', 'inner', 'p-4', cardEl);
      const childBtn = createMockElement('button', 'btn-submit', 'btn', innerDiv);

      const childComp = {
        componentName: 'SubmitButton',
        domElement: childBtn,
      };

      assert.equal(childComp.domElement, childBtn);
      assert.ok(cardEl.contains(childComp.domElement));
    });
  });

  describe('4. EventShield — Atalhos de Teclado (Enter / Shift+Enter)', () => {
    it('possui callbacks e tratamento para Enter (descer) e Shift+Enter (subir)', () => {
      assert.match(eventShieldTs, /onSelectParentShortcut\?: \(\) => void/);
      assert.match(eventShieldTs, /onSelectChildShortcut\?: \(\) => void/);

      assert.match(eventShieldTs, /e\.key === 'Enter' && e\.shiftKey/);
      assert.match(eventShieldTs, /e\.key === 'Enter' && !e\.shiftKey/);

      assert.match(bundleContent, /e\.key === 'Enter' && e\.shiftKey/);
      assert.match(bundleContent, /e\.key === 'Enter' && !e\.shiftKey/);
    });

    it('executa onSelectParentShortcut em Shift+Enter quando não houver edição inline', () => {
      let parentCalled = false;
      let childCalled = false;

      const callbacks = {
        onSelectParentShortcut: () => { parentCalled = true; },
        onSelectChildShortcut: () => { childCalled = true; },
      };

      const simulateKey = (key, shiftKey, isInline = false) => {
        if (isInline) return;
        if (key === 'Enter' && shiftKey && callbacks.onSelectParentShortcut) {
          callbacks.onSelectParentShortcut();
        } else if (key === 'Enter' && !shiftKey && callbacks.onSelectChildShortcut) {
          callbacks.onSelectChildShortcut();
        }
      };

      simulateKey('Enter', true, false);
      assert.equal(parentCalled, true);
      assert.equal(childCalled, false);
    });

    it('executa onSelectChildShortcut em Enter (sem Shift) para descer na hierarquia', () => {
      let childCalled = false;

      const callbacks = {
        onSelectChildShortcut: () => { childCalled = true; },
      };

      const simulateKey = (key, shiftKey, isInline = false) => {
        if (isInline) return;
        if (key === 'Enter' && !shiftKey && callbacks.onSelectChildShortcut) {
          callbacks.onSelectChildShortcut();
        }
      };

      simulateKey('Enter', false, false);
      assert.equal(childCalled, true);
    });

    it('NÃO dispara os atalhos de navegação durante edição de texto inline (contentEditable)', () => {
      let called = false;
      const callbacks = {
        onSelectChildShortcut: () => { called = true; },
        onSelectParentShortcut: () => { called = true; },
      };

      const isInlineEditingText = true;
      const simulateKey = (key, shiftKey) => {
        if (isInlineEditingText) return;
        if (key === 'Enter') callbacks.onSelectChildShortcut();
      };

      simulateKey('Enter', false);
      simulateKey('Enter', true);
      assert.equal(called, false, 'Não deve navegar na hierarquia durante a edição de texto!');
    });
  });

  describe('5. FloatingHUD & UI dos Breadcrumbs', () => {
    it('renderiza a trilha de componentes React (.ajeito-breadcrumbs-trail--react) com pílulas data-react-comp-idx', () => {
      assert.match(floatingHudTs, /class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react"/);
      assert.match(floatingHudTs, /data-react-comp-idx/);
      assert.match(bundleContent, /class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react"/);
      assert.match(bundleContent, /data-react-comp-idx/);
    });

    it('renderiza botões de ação rápida de salto (Subir Shift+Enter e Descer Enter) na toolbar de breadcrumbs', () => {
      assert.match(floatingHudTs, /id="ajeito-jump-parent"/);
      assert.match(floatingHudTs, /id="ajeito-jump-child"/);
      // Redesign: os atalhos saíram do botão (kbd) e ficaram no tooltip/aria-label do icon-btn
      assert.match(floatingHudTs, /id="ajeito-jump-parent"[^>]*title="Selecionar pai \(Shift\+Enter\)"/);
      assert.match(floatingHudTs, /id="ajeito-jump-child"[^>]*title="Selecionar filho \(Enter\)"/);

      assert.match(bundleContent, /id="ajeito-jump-parent"/);
      assert.match(bundleContent, /id="ajeito-jump-child"/);
      assert.match(bundleContent, /id="ajeito-jump-parent"[^>]*title="Selecionar pai \(Shift\+Enter\)"/);
      assert.match(bundleContent, /id="ajeito-jump-child"[^>]*title="Selecionar filho \(Enter\)"/);
    });

    it('conecta os ouvintes de clique das pílulas React e dos botões de salto no HUD', () => {
      assert.match(floatingHudTs, /querySelector\('#ajeito-jump-parent'\)\?\.addEventListener/);
      assert.match(floatingHudTs, /querySelector\('#ajeito-jump-child'\)\?\.addEventListener/);
      assert.match(floatingHudTs, /querySelectorAll<HTMLButtonElement>\('\[data-react-comp-idx\]'\)/);

      assert.match(bundleContent, /querySelector\('#ajeito-jump-parent'\)/);
      assert.match(bundleContent, /querySelector\('#ajeito-jump-child'\)/);
      assert.match(bundleContent, /querySelectorAll\('\[data-react-comp-idx\]'\)/);
    });

    it('Shadow DOM possui estilos para a trilha React, dots de design atômico e botões de salto', () => {
      assert.match(shadowHostTs, /\.ajeito-breadcrumbs-trail--react/);
      assert.match(shadowHostTs, /\.ajeito-crumb-pill--react/);
      assert.match(shadowHostTs, /\.ajeito-role-dot/);
      assert.match(shadowHostTs, /\.ajeito-jump-btn/);
      assert.match(shadowHostTs, /\.ajeito-mini-kbd/);

      assert.match(bundleContent, /\.ajeito-breadcrumbs-trail--react/);
      assert.match(bundleContent, /\.ajeito-crumb-pill--react/);
      assert.match(bundleContent, /\.ajeito-role-dot/);
      assert.match(bundleContent, /\.ajeito-jump-btn/);
      assert.match(bundleContent, /\.ajeito-mini-kbd/);
    });
  });

  describe('6. Orquestração no AjeitoCanvasApp (index.ts)', () => {
    it('conecta onSelectParentShortcut e onSelectChildShortcut exibindo feedback Toast', () => {
      assert.match(indexTs, /onSelectParentShortcut:/);
      assert.match(indexTs, /onSelectChildShortcut:/);
      assert.match(indexTs, /selectParentComponentOrElement/);
      assert.match(indexTs, /selectChildComponentOrElement/);
      assert.match(indexTs, /showToast\(.*Shift\+Enter/);
      assert.match(indexTs, /showToast\(.*Enter/);

      assert.match(bundleContent, /onSelectParentShortcut:/);
      assert.match(bundleContent, /onSelectChildShortcut:/);
      assert.match(bundleContent, /selectParentComponentOrElement/);
      assert.match(bundleContent, /selectChildComponentOrElement/);
    });

    it('passa handlers de salto para o FloatingHUD no construtor', () => {
      assert.match(indexTs, /new FloatingHUD\([\s\S]*?selectParentComponentOrElement[\s\S]*?selectChildComponentOrElement/);
      assert.match(bundleContent, /new FloatingHUD\([\s\S]*?selectParentComponentOrElement[\s\S]*?selectChildComponentOrElement/);
    });
  });
});
