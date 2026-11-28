import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import { fiberBundleDeps } from './helpers/fiber-bundle-deps.mjs';
import { readFiberInspectorSource } from './helpers/fiber-inspector-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = readShadowHostSource();
const floatingHudTs = readFloatingHudSource();
const fiberInspectorTs = readFiberInspectorSource();
const sessionStoreTs = readSessionStoreSource();

// Extrai detectComponentBehaviors do bundle
const detectBehaviorsMatch = bundleContent.match(/function detectComponentBehaviors\(el, startFiber\) \{[\s\S]*?\n  \}/);
if (!detectBehaviorsMatch) {
  throw new Error('Não foi possível encontrar detectComponentBehaviors em scripts/ajeito-canvas.js');
}

const NATIVE_TAGS_MATCH = bundleContent.match(/const NATIVE_INTERACTIVE_TAGS = new Set\(\[[\s\S]*?\]\);/);
const ARIA_ROLES_MATCH = bundleContent.match(/const INTERACTIVE_ARIA_ROLES = new Set\(\[[\s\S]*?\]\);/);
const EVENT_HANDLERS_MATCH = bundleContent.match(/const KNOWN_EVENT_HANDLERS = \[[\s\S]*?\];/);

const detectComponentBehaviors = new Function(
  `${NATIVE_TAGS_MATCH[0]};
   ${ARIA_ROLES_MATCH[0]};
   ${fiberBundleDeps(bundleContent)};
   function findReactFiberOnElement() { return null; }
   ${detectBehaviorsMatch[0]};
   return detectComponentBehaviors;`
)();

// Extrai inferTailwindIntent com suporte a stateTarget
const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([^)]*\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget)')}; return inferTailwindIntent;`
)();

describe('Component Behavior Recognition & CSS Impact Engine', () => {
  describe('detectComponentBehaviors — Semântica DOM e ARIA', () => {
    it('reconhece botões nativos como clicáveis, focáveis e interativos', () => {
      const mockButton = {
        tagName: 'BUTTON',
        className: 'px-4 py-2 bg-blue-500',
        getAttribute: () => null,
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockButton);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.types.includes('clickable'));
      assert.ok(result.types.includes('focusable') || result.types.includes('form-control'));
    });

    it('reconhece links <a> nativos como clicáveis e focáveis', () => {
      const mockLink = {
        tagName: 'A',
        className: 'text-blue-600 underline',
        getAttribute: (attr) => (attr === 'href' ? '/dashboard' : null),
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockLink);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.types.includes('clickable'));
    });

    it('reconhece roles ARIA interativos (role="button", role="tab")', () => {
      const mockDivButton = {
        tagName: 'DIV',
        className: 'cursor-pointer p-2',
        getAttribute: (attr) => (attr === 'role' ? 'button' : null),
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockDivButton);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.types.includes('clickable'));
    });

    it('detecta atributos Radix data-state="open" e gera alerta de impacto CSS', () => {
      const mockAccordionTrigger = {
        tagName: 'DIV',
        className: 'flex justify-between items-center',
        getAttribute: (attr) => (attr === 'data-state' ? 'open' : null),
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockAccordionTrigger);
      assert.equal(result.hasBehaviors, true);
      assert.ok(result.types.includes('collapsible'));
      assert.ok(result.detectedStates.includes('data-state=open'));
      assert.ok(result.cssImpactNotes.some((note) => note.includes('aberto/expandido')));
    });

    it('detecta aria-expanded="true" como elemento colapsível ativo', () => {
      const mockNavbarToggle = {
        tagName: 'BUTTON',
        className: 'md:hidden p-2',
        getAttribute: (attr) => (attr === 'aria-expanded' ? 'true' : null),
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockNavbarToggle);
      assert.equal(result.hasBehaviors, true);
      assert.ok(result.types.includes('collapsible'));
      assert.ok(result.detectedStates.includes('aria-expanded=true'));
    });
  });

  describe('detectComponentBehaviors — React Fiber (Props, Event Handlers e State)', () => {
    it('detecta manipuladores onClick, onMouseEnter e onFocus a partir do Fiber', () => {
      const mockEl = {
        tagName: 'DIV',
        className: 'card',
        getAttribute: () => null,
        hasAttribute: () => false,
      };

      const mockFiber = {
        memoizedProps: {
          onClick: () => {},
          onMouseEnter: () => {},
          onFocus: () => {},
        },
        type: function CustomCard() {},
        memoizedState: null,
      };

      const result = detectComponentBehaviors(mockEl, mockFiber);
      assert.equal(result.hasBehaviors, true);
      assert.equal(result.isInteractive, true);
      assert.ok(result.eventHandlers.includes('onClick'));
      assert.ok(result.eventHandlers.includes('onMouseEnter'));
      assert.ok(result.eventHandlers.includes('onFocus'));
      assert.ok(result.types.includes('clickable'));
      assert.ok(result.types.includes('hoverable'));
      assert.ok(result.types.includes('focusable'));
    });

    it('detecta hooks de estado (useState / useReducer) no Fiber', () => {
      const mockEl = {
        tagName: 'DIV',
        className: 'counter',
        getAttribute: () => null,
        hasAttribute: () => false,
      };

      const mockFiber = {
        memoizedProps: {},
        type: function Counter() {},
        memoizedState: { memoizedState: 0, next: null },
      };

      const result = detectComponentBehaviors(mockEl, mockFiber);
      assert.equal(result.hasStateHooks, true);
      assert.ok(result.types.includes('stateful'));
    });
  });

  describe('detectComponentBehaviors — Classes Utilitárias Comportamentais', () => {
    it('extrai variantes de hover, foco e transição e gera notas de impacto CSS', () => {
      const mockEl = {
        tagName: 'DIV',
        className: 'px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 focus:ring-2 focus:ring-blue-500 transition-colors',
        getAttribute: () => null,
        hasAttribute: () => false,
      };

      const result = detectComponentBehaviors(mockEl);
      assert.equal(result.hasBehaviors, true);
      assert.ok(result.types.includes('hoverable'));
      assert.ok(result.types.includes('focusable'));
      assert.ok(result.types.includes('animated'));
      assert.ok(result.behavioralClasses.includes('hover:bg-slate-800'));
      assert.ok(result.behavioralClasses.includes('focus:ring-2'));
      assert.ok(result.behavioralClasses.includes('transition-colors'));

      // Validação de notas de impacto
      assert.ok(result.cssImpactNotes.some((n) => n.includes(':hover')));
      assert.ok(result.cssImpactNotes.some((n) => n.includes('anel de foco')));
    });
  });

  describe('inferTailwindIntent — Direcionamento por Estado Alvo (InteractiveStateTarget)', () => {
    it('gera classe padrão sem prefixo no modo default', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#2563eb', 'default'), 'bg-[#2563eb]');
      assert.equal(inferTailwindIntent('padding', '16px', 'default'), 'p-4');
    });

    it('aplica prefixo hover: quando o estado alvo for hover', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#1e40af', 'hover'), 'hover:bg-[#1e40af]');
      assert.equal(inferTailwindIntent('color', '#ffffff', 'hover'), 'hover:text-white');
      assert.equal(inferTailwindIntent('padding', '24px', 'hover'), 'hover:p-6');
      assert.equal(inferTailwindIntent('borderRadius', '12px', 'hover'), 'hover:rounded-xl');
    });

    it('aplica prefixo focus: quando o estado alvo for focus', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#ffffff', 'focus'), 'focus:bg-white');
      assert.equal(inferTailwindIntent('borderRadius', '8px', 'focus'), 'focus:rounded-lg');
    });

    it('aplica prefixo data-[state=open]: quando o estado alvo for open', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#f1f5f9', 'open'), 'data-[state=open]:bg-[#f1f5f9]');
    });
  });

  describe('Integração UI e Shadow DOM', () => {
    it('contém a pílula de comportamento .ajeito-behavior-pill no Shadow DOM e Selection Overlay', () => {
      assert.match(bundleContent, /\.ajeito-behavior-pill/);
      assert.match(shadowHostTs, /\.ajeito-behavior-pill/);
      assert.match(bundleContent, /ajeito-behavior-pill[\s\S]*?Interativo/);
    });

    it('contém a seção de comportamentos e estados no FloatingHUD', () => {
      assert.match(floatingHudTs, /ajeito-section--behaviors/);
      assert.match(floatingHudTs, /ajeito-behavior-chips/);
      assert.match(floatingHudTs, /data-state-target/);
      assert.match(floatingHudTs, /id="ajeito-hud-impact-details"/);

      assert.match(bundleContent, /ajeito-section--behaviors/);
      assert.match(bundleContent, /ajeito-behavior-chips/);
      assert.match(bundleContent, /data-state-target/);
      assert.match(bundleContent, /id="ajeito-hud-impact-details"/);
    });

    it('SessionStore possui o método setElementStateTarget', () => {
      assert.match(sessionStoreTs, /setElementStateTarget\(el[^,]*,\s*target/);
      assert.match(bundleContent, /setElementStateTarget\(el,\s*target/);
    });
  });
});
