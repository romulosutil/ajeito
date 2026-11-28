import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const floatingHudTs = readFloatingHudSource();
const shadowHostTs = readShadowHostSource();
const sessionStoreTs = readSessionStoreSource();
// As regras da folha de preview vivem no módulo puro tailwind-colors.ts (buildPreviewCss)
const tailwindColorsTs = fs.readFileSync('src-canvas/core/tailwind-colors.ts', 'utf8');

// Extrai inferTailwindIntent do bundle
const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([^)]*\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget)')}; return inferTailwindIntent;`
)();

// Extrai helpers de pré-carregamento do bundle
const tailwindPaletteMatch = bundleContent.match(/const TAILWIND_PALETTE\s*=\s*\{[\s\S]*?\n  \};/);
const resolveTailwindColorMatch = bundleContent.match(/function resolveTailwindColor\(name\)\s*\{[\s\S]*?\n  \}/);
const parseTailwindMatch = bundleContent.match(/static parseTailwindUtility\(utility[^\)]*\)\s*\{[\s\S]*?\n    \}/);
const splitTokenMatch = bundleContent.match(/static splitTailwindToken\(token[^\)]*\)[^{]*\{[\s\S]*?\n    \}/);
const preloadClassesMatch = bundleContent.match(/static preloadExistingClasses\(el[^\)]*\)\s*\{[\s\S]*?\n    \}/);

const parseTailwindUtility = new Function(
  `${tailwindPaletteMatch ? tailwindPaletteMatch[0] : ''}
   ${resolveTailwindColorMatch ? resolveTailwindColorMatch[0] : ''}
   ${parseTailwindMatch ? parseTailwindMatch[0].replace(/static parseTailwindUtility\([^\)]*\)/, 'function parseTailwindUtility(utility)') : ''}
   return parseTailwindUtility;`
)();

const preloadExistingClasses = new Function(
  `${tailwindPaletteMatch ? tailwindPaletteMatch[0] : ''}
   ${resolveTailwindColorMatch ? resolveTailwindColorMatch[0] : ''}
   ${parseTailwindMatch ? parseTailwindMatch[0].replace(/static parseTailwindUtility\([^\)]*\)/, 'function parseTailwindUtility(utility)') : ''}
   ${splitTokenMatch ? splitTokenMatch[0].replace(/static splitTailwindToken\([^\)]*\)/, 'function splitTailwindToken(token)') : ''}
   const SessionStoreTailwind = { parseTailwindUtility, splitTailwindToken };
   ${preloadClassesMatch ? preloadClassesMatch[0].replace(/static preloadExistingClasses\([^\)]*\)/, 'function preloadExistingClasses(el, record)') : ''}
   return preloadExistingClasses;`
)();

describe('CSS Cascade & Behavior Subordination Engine (Cores, Peso, Borda, Tamanho)', () => {
  describe('Heurística de Tailwind Intent — Tipografia, Bordas e Estados', () => {
    it('infere font-weight base e com modificadores de estado (:hover, :focus)', () => {
      assert.equal(inferTailwindIntent('fontWeight', '400', 'default'), 'font-normal');
      assert.equal(inferTailwindIntent('fontWeight', '500', 'default'), 'font-medium');
      assert.equal(inferTailwindIntent('fontWeight', '600', 'default'), 'font-semibold');
      assert.equal(inferTailwindIntent('fontWeight', '700', 'default'), 'font-bold');

      assert.equal(inferTailwindIntent('fontWeight', '700', 'hover'), 'hover:font-bold');
      assert.equal(inferTailwindIntent('fontWeight', '600', 'focus'), 'focus:font-semibold');
    });

    it('infere font-size (tamanho de texto) base e subordinado a estado', () => {
      assert.equal(inferTailwindIntent('fontSize', '12px', 'default'), 'text-xs');
      assert.equal(inferTailwindIntent('fontSize', '14px', 'default'), 'text-sm');
      assert.equal(inferTailwindIntent('fontSize', '16px', 'default'), 'text-base');
      assert.equal(inferTailwindIntent('fontSize', '18px', 'default'), 'text-lg');
      assert.equal(inferTailwindIntent('fontSize', '20px', 'default'), 'text-xl');
      assert.equal(inferTailwindIntent('fontSize', '24px', 'default'), 'text-2xl');

      assert.equal(inferTailwindIntent('fontSize', '18px', 'hover'), 'hover:text-lg');
      assert.equal(inferTailwindIntent('fontSize', '14px', 'focus'), 'focus:text-sm');
      assert.equal(inferTailwindIntent('fontSize', '15px', 'hover'), 'hover:text-[15px]');
    });

    it('infere border-width (espessura de borda) base e subordinado a estado', () => {
      assert.equal(inferTailwindIntent('borderWidth', '0px', 'default'), 'border-0');
      assert.equal(inferTailwindIntent('borderWidth', '1px', 'default'), 'border');
      assert.equal(inferTailwindIntent('borderWidth', '2px', 'default'), 'border-2');
      assert.equal(inferTailwindIntent('borderWidth', '4px', 'default'), 'border-4');

      assert.equal(inferTailwindIntent('borderWidth', '2px', 'hover'), 'hover:border-2');
      assert.equal(inferTailwindIntent('borderWidth', '1px', 'focus'), 'focus:border');
    });

    it('infere border-color e border-style subordinados a estado', () => {
      assert.equal(inferTailwindIntent('borderColor', '#ffffff', 'default'), 'border-white');
      assert.equal(inferTailwindIntent('borderColor', '#3b82f6', 'hover'), 'hover:border-[#3b82f6]');
      assert.equal(inferTailwindIntent('borderStyle', 'solid', 'default'), 'border-solid');
      assert.equal(inferTailwindIntent('borderStyle', 'dashed', 'hover'), 'hover:border-dashed');
    });
  });

  describe('Integração Estrutural da Cascata no FloatingHUD e Shadow DOM', () => {
    it('Shadow DOM contém as classes da hierarquia de cascata e subordinação', () => {
      assert.match(shadowHostTs, /\.ajeito-cascade-breadcrumb/);
      assert.match(shadowHostTs, /\.ajeito-cascade-context-bar/);
      assert.match(shadowHostTs, /\.ajeito-cascade-subhead/);
      assert.match(shadowHostTs, /\.ajeito-inheritance-tag/);
      assert.match(shadowHostTs, /\.ajeito-revert-btn/);

      assert.match(bundleContent, /\.ajeito-cascade-breadcrumb/);
      assert.match(bundleContent, /\.ajeito-cascade-context-bar/);
      assert.match(bundleContent, /\.ajeito-cascade-subhead/);
      assert.match(bundleContent, /\.ajeito-inheritance-tag/);
      assert.match(bundleContent, /\.ajeito-revert-btn/);
    });

    it('FloatingHUD subordina Cores, Tipografia, Bordas e Espaçamento à Cascata de Estado', () => {
      assert.match(floatingHudTs, /id="ajeito-hud-state-summary"/);
      assert.match(floatingHudTs, /data-state-target="default"/);
      assert.match(floatingHudTs, /data-state-target="hover"/);
      assert.match(floatingHudTs, /data-prop="fontWeight"/);
      assert.match(floatingHudTs, /data-prop="fontSize"/);
      assert.match(floatingHudTs, /data-prop="borderWidth"/);
      assert.match(floatingHudTs, /#ajeito-color-border/);
      assert.match(floatingHudTs, /data-revert="\$\{revertKey\}"/);
      assert.match(floatingHudTs, /section === 'colors'/);
      assert.match(floatingHudTs, /section === 'typography'/);
      assert.match(floatingHudTs, /section === 'borders'/);

      assert.match(bundleContent, /data-prop="fontWeight"/);
      assert.match(bundleContent, /data-prop="fontSize"/);
      assert.match(bundleContent, /data-prop="borderWidth"/);
      assert.match(bundleContent, /ajeito-color-border/);
      assert.match(bundleContent, /section === 'colors'/);
      assert.match(bundleContent, /data-revert/);
    });

    it('SessionStore implementa getEffectiveStyle, applyStatePreview e removeStateStyleOverride', () => {
      assert.match(sessionStoreTs, /getEffectiveStyle\(/);
      assert.match(sessionStoreTs, /applyStatePreview\(/);
      assert.match(sessionStoreTs, /removeStateStyleOverride\(/);

      assert.match(bundleContent, /getEffectiveStyle\(el/);
      assert.match(bundleContent, /applyStatePreview\(el/);
      assert.match(bundleContent, /removeStateStyleOverride\(el/);
    });

    it('subordina propriedades à cascata sem poluir o estilo base', () => {
      // Cria mock do store e elemento para simular comportamento real de cascata
      const mockRecord = {
        behaviorContext: { activeStateTarget: 'default' },
        styleDiff: {},
        cascadeDiffs: { default: {}, hover: {}, focus: {}, active: {}, open: {} },
      };

      const mockStore = {
        records: new Map(),
        getEffectiveStyle(el, prop, target) {
          const rec = mockRecord;
          const activeTarget = target || rec.behaviorContext.activeStateTarget;
          if (activeTarget !== 'default' && rec.cascadeDiffs[activeTarget]?.[prop]) {
            return { value: rec.cascadeDiffs[activeTarget][prop].after, isInherited: false };
          }
          if (rec.cascadeDiffs.default[prop]) {
            return { value: rec.cascadeDiffs.default[prop].after, isInherited: activeTarget !== 'default' };
          }
          return { value: el.style[prop] || '16px', isInherited: activeTarget !== 'default' };
        },
      };

      const mockEl = {
        style: { backgroundColor: '#0f172a', fontWeight: '400', fontSize: '14px', borderWidth: '1px' },
      };

      // 1. No estado padrão, estilo inicial
      const baseBg = mockStore.getEffectiveStyle(mockEl, 'backgroundColor', 'default');
      assert.equal(baseBg.isInherited, false);
      assert.equal(baseBg.value, '#0f172a');

      // 2. Modifica no hover (subordinação de cascata)
      mockRecord.cascadeDiffs.hover['backgroundColor'] = {
        before: '#0f172a',
        after: '#1e40af',
        tailwindIntent: 'hover:bg-[#1e40af]',
      };
      mockRecord.cascadeDiffs.hover['fontWeight'] = {
        before: '400',
        after: '700',
        tailwindIntent: 'hover:font-bold',
      };

      // 3. Consulta no hover: background e peso são sobrescritos; tamanho herda da base
      const hoverBg = mockStore.getEffectiveStyle(mockEl, 'backgroundColor', 'hover');
      assert.equal(hoverBg.isInherited, false);
      assert.equal(hoverBg.value, '#1e40af');

      const hoverWeight = mockStore.getEffectiveStyle(mockEl, 'fontWeight', 'hover');
      assert.equal(hoverWeight.isInherited, false);
      assert.equal(hoverWeight.value, '700');

      const hoverSize = mockStore.getEffectiveStyle(mockEl, 'fontSize', 'hover');
      assert.equal(hoverSize.isInherited, true); // Herdado da base!

      // 4. Consulta na base: continua com valor original #0f172a e 400
      const checkBaseBg = mockStore.getEffectiveStyle(mockEl, 'backgroundColor', 'default');
      assert.equal(checkBaseBg.value, '#0f172a');
      const checkBaseWeight = mockStore.getEffectiveStyle(mockEl, 'fontWeight', 'default');
      assert.equal(checkBaseWeight.value, '400');
    });
  });

  describe('Pré-carregamento de Classes Existentes (Tailwind Utility Parsing & Cascade Preload)', () => {
    it('faz parse individual de classes utilitárias base para propriedades CSS', () => {
      assert.deepEqual(parseTailwindUtility('bg-blue-600'), { backgroundColor: '#2563eb' });
      assert.deepEqual(parseTailwindUtility('bg-[#10b981]'), { backgroundColor: '#10b981' });
      assert.deepEqual(parseTailwindUtility('text-white'), { color: '#ffffff' });
      assert.deepEqual(parseTailwindUtility('font-semibold'), { fontWeight: '600' });
      assert.deepEqual(parseTailwindUtility('font-bold'), { fontWeight: '700' });
      assert.deepEqual(parseTailwindUtility('text-sm'), { fontSize: '14px' });
      assert.deepEqual(parseTailwindUtility('text-lg'), { fontSize: '18px' });
      assert.deepEqual(parseTailwindUtility('border-2'), { borderWidth: '2px' });
      assert.deepEqual(parseTailwindUtility('border-dashed'), { borderStyle: 'dashed' });
      assert.deepEqual(parseTailwindUtility('rounded-xl'), { borderRadius: '12px' });
      assert.deepEqual(parseTailwindUtility('p-4'), { padding: '16px', paddingTop: '16px' });
      assert.deepEqual(parseTailwindUtility('gap-3'), { gap: '12px' });
      assert.deepEqual(parseTailwindUtility('opacity-50'), { opacity: '0.5' });
      assert.deepEqual(parseTailwindUtility('cursor-not-allowed'), { cursor: 'not-allowed' });
      assert.deepEqual(parseTailwindUtility('transition-colors'), { transitionProperty: 'colors' });
      assert.deepEqual(parseTailwindUtility('duration-200'), { transitionDuration: '200ms' });
      assert.deepEqual(parseTailwindUtility('ease-in-out'), { transitionTimingFunction: 'ease-in-out' });
    });

    it('pré-carrega classes base, hover, focus, disabled e transições em cascadeDiffs', () => {
      const mockEl = {
        className: 'px-4 py-2 bg-blue-600 text-white font-medium text-sm rounded-lg hover:bg-blue-700 hover:font-bold focus:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-400 transition-colors duration-200 ease-in-out',
      };
      const mockRecord = {
        cascadeDiffs: { default: {}, hover: {}, focus: {}, active: {}, open: {}, disabled: {} },
        styleDiff: {},
      };

      preloadExistingClasses(mockEl, mockRecord);

      // 1. Base (default)
      assert.equal(mockRecord.cascadeDiffs.default.backgroundColor.after, '#2563eb');
      assert.equal(mockRecord.cascadeDiffs.default.color.after, '#ffffff');
      assert.equal(mockRecord.cascadeDiffs.default.fontWeight.after, '500');
      assert.equal(mockRecord.cascadeDiffs.default.fontSize.after, '14px');
      assert.equal(mockRecord.cascadeDiffs.default.borderRadius.after, '8px');
      assert.equal(mockRecord.cascadeDiffs.default.transitionProperty.after, 'colors');
      assert.equal(mockRecord.cascadeDiffs.default.transitionDuration.after, '200ms');
      assert.equal(mockRecord.cascadeDiffs.default.transitionTimingFunction.after, 'ease-in-out');
      assert.equal(mockRecord.cascadeDiffs.default.backgroundColor.isPreloaded, true);

      // 2. Hover
      assert.equal(mockRecord.cascadeDiffs.hover.backgroundColor.after, '#1d4ed8');
      assert.equal(mockRecord.cascadeDiffs.hover.fontWeight.after, '700');
      assert.equal(mockRecord.cascadeDiffs.hover.backgroundColor.isPreloaded, true);

      // 3. Focus
      assert.equal(mockRecord.cascadeDiffs.focus.borderColor.after, '#60a5fa');

      // 4. Disabled
      assert.equal(mockRecord.cascadeDiffs.disabled.opacity.after, '0.5');
      assert.equal(mockRecord.cascadeDiffs.disabled.cursor.after, 'not-allowed');
      assert.equal(mockRecord.cascadeDiffs.disabled.backgroundColor.after, '#94a3b8');

      // 5. Garante que styleDiff permanece vazio (não polui o payload com classes existentes)
      assert.deepEqual(mockRecord.styleDiff, {});
    });

    it('calcula herança de estilo efetivo (getEffectiveStyle) com base nas classes pré-carregadas', () => {
      const mockEl = {
        style: {},
      };
      const mockRecord = {
        cascadeDiffs: {
          default: {
            backgroundColor: { after: '#2563eb', isPreloaded: true },
            fontSize: { after: '14px', isPreloaded: true },
            fontWeight: { after: '400', isPreloaded: true },
          },
          hover: {
            backgroundColor: { after: '#1d4ed8', isPreloaded: true },
          },
          disabled: {
            opacity: { after: '0.5', isPreloaded: true },
          },
        },
      };

      // Simula getEffectiveStyle do SessionStore
      function getEffectiveStyle(prop, target) {
        if (target !== 'default' && mockRecord.cascadeDiffs[target]?.[prop]) {
          return { value: mockRecord.cascadeDiffs[target][prop].after, isInherited: false, isPreloaded: true };
        }
        if (mockRecord.cascadeDiffs.default?.[prop]) {
          return { value: mockRecord.cascadeDiffs.default[prop].after, isInherited: target !== 'default', isPreloaded: true };
        }
        return { value: '', isInherited: target !== 'default' };
      }

      // No hover: backgroundColor sobrescrito; fontSize herdado da base
      const hoverBg = getEffectiveStyle('backgroundColor', 'hover');
      assert.equal(hoverBg.value, '#1d4ed8');
      assert.equal(hoverBg.isInherited, false);

      const hoverSize = getEffectiveStyle('fontSize', 'hover');
      assert.equal(hoverSize.value, '14px');
      assert.equal(hoverSize.isInherited, true);

      // No disabled: opacity sobrescrita; backgroundColor herdado da base
      const disOp = getEffectiveStyle('opacity', 'disabled');
      assert.equal(disOp.value, '0.5');
      assert.equal(disOp.isInherited, false);

      const disBg = getEffectiveStyle('backgroundColor', 'disabled');
      assert.equal(disBg.value, '#2563eb');
      assert.equal(disBg.isInherited, true);
    });
  });

  describe('Controle de Transições na Cascata CSS', () => {
    it('infere classes utilitárias de transição, duração e função de timing (ease)', () => {
      assert.equal(inferTailwindIntent('transitionProperty', 'none', 'default'), 'transition-none');
      assert.equal(inferTailwindIntent('transitionProperty', 'colors', 'default'), 'transition-colors');
      assert.equal(inferTailwindIntent('transitionProperty', 'all', 'default'), 'transition-all');
      assert.equal(inferTailwindIntent('transitionProperty', 'opacity', 'default'), 'transition-opacity');
      assert.equal(inferTailwindIntent('transitionProperty', 'transform', 'default'), 'transition-transform');

      assert.equal(inferTailwindIntent('transitionDuration', '150ms', 'default'), 'duration-150');
      assert.equal(inferTailwindIntent('transitionDuration', '200ms', 'default'), 'duration-200');
      assert.equal(inferTailwindIntent('transitionDuration', '300ms', 'default'), 'duration-300');
      assert.equal(inferTailwindIntent('transitionDuration', '500ms', 'default'), 'duration-500');

      assert.equal(inferTailwindIntent('transitionTimingFunction', 'linear', 'default'), 'ease-linear');
      assert.equal(inferTailwindIntent('transitionTimingFunction', 'ease-in', 'default'), 'ease-in');
      assert.equal(inferTailwindIntent('transitionTimingFunction', 'ease-out', 'default'), 'ease-out');
      assert.equal(inferTailwindIntent('transitionTimingFunction', 'ease-in-out', 'default'), 'ease-in-out');
    });

    it('FloatingHUD e Shadow DOM possuem seletores e escutas para controle de transições', () => {
      assert.match(floatingHudTs, /data-transition-prop/);
      assert.match(floatingHudTs, /data-transition-duration/);
      assert.match(floatingHudTs, /data-transition-ease/);
      assert.match(floatingHudTs, /section === 'transitions'/);

      assert.match(bundleContent, /data-transition-prop/);
      assert.match(bundleContent, /data-transition-duration/);
      assert.match(bundleContent, /data-transition-ease/);
      assert.match(bundleContent, /section === 'transitions'/);
    });
  });

  describe('Suporte Completo ao Estado :disabled na Cascata', () => {
    it('infere classes utilitárias de estado com prefixo disabled:*', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#94a3b8', 'disabled'), 'disabled:bg-[#94a3b8]');
      assert.equal(inferTailwindIntent('color', '#ffffff', 'disabled'), 'disabled:text-white');
      assert.equal(inferTailwindIntent('opacity', '0.5', 'disabled'), 'disabled:opacity-50');
      assert.equal(inferTailwindIntent('opacity', '0.75', 'disabled'), 'disabled:opacity-75');
      assert.equal(inferTailwindIntent('cursor', 'not-allowed', 'disabled'), 'disabled:cursor-not-allowed');
      assert.equal(inferTailwindIntent('borderWidth', '1px', 'disabled'), 'disabled:border');
    });

    it('FloatingHUD renderiza botão para o estado :disabled no seletor de cascata', () => {
      assert.match(floatingHudTs, /data-state-target="disabled"/);
      assert.match(bundleContent, /data-state-target="disabled"/);
      assert.match(floatingHudTs, /data-prop="opacity"/);
      assert.match(floatingHudTs, /data-prop="cursor"/);
    });

    it('SessionStore injeta regras CSS completas de :disabled na folha dinâmica', () => {
      assert.match(tailwindColorsTs, /\[data-ajeito-id="\$\{id\}"\]:disabled/);
      assert.match(tailwindColorsTs, /aria-disabled="true"/);
      assert.match(tailwindColorsTs, /data-disabled/);

      assert.match(bundleContent, /\[data-ajeito-id="\$\{id\}"\]:disabled/);
      assert.match(bundleContent, /aria-disabled="true"/);
      assert.match(bundleContent, /data-disabled/);
    });
  });
});
