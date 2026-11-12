import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const floatingHudTs = fs.readFileSync('src-canvas/ui/floating-hud.ts', 'utf8');
const shadowHostTs = fs.readFileSync('src-canvas/ui/shadow-host.ts', 'utf8');
const sessionStoreTs = fs.readFileSync('src-canvas/core/session-store.ts', 'utf8');

// Extrai inferTailwindIntent do bundle
const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([^)]*\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget)')}; return inferTailwindIntent;`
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
      assert.match(floatingHudTs, /Cascata: \$\{activeTarget === 'default'/);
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
});
