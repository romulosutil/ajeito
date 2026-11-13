import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const floatingHudTs = readFloatingHudSource();
const shadowHostTs = readShadowHostSource();

describe('Scrubber Inputs nos Labels — Pointer Lock API & Aceleração por Teclas Modificadoras', () => {
  describe('1. Contratos estáticos do Pointer Lock API (Arraste Infinito)', () => {
    it('solicita requestPointerLock no rótulo (label) ao iniciar o arraste', () => {
      // No código TypeScript do FloatingHUD
      assert.match(floatingHudTs, /label(\.|\s*\?\.)requestPointerLock/);
      assert.match(floatingHudTs, /lockPromise\s*&&\s*typeof\s*lockPromise\.catch\s*===\s*'function'/);

      // No bundle compilado
      assert.match(bundleContent, /label\.requestPointerLock/);
      assert.match(bundleContent, /lockPromise\s*&&\s*typeof\s*lockPromise\.catch\s*===\s*'function'/);
    });

    it('libera o cursor via exitPointerLock e remove listeners ao finalizar o arraste', () => {
      assert.match(floatingHudTs, /document\.exitPointerLock/);
      assert.match(floatingHudTs, /document\.removeEventListener\('pointerlockchange'/);
      assert.match(floatingHudTs, /document\.removeEventListener\('pointerlockerror'/);

      assert.match(bundleContent, /document\.exitPointerLock/);
      assert.match(bundleContent, /document\.removeEventListener\('pointerlockchange'/);
      assert.match(bundleContent, /document\.removeEventListener\('pointerlockerror'/);
    });

    it('cancela e libera o pointer lock com tecla Escape ou evento pointerlockchange', () => {
      assert.match(floatingHudTs, /keyEvt\.key\s*===\s*'Escape'/);
      assert.match(floatingHudTs, /onLockChange/);

      assert.match(bundleContent, /keyEvt\.key\s*===\s*'Escape'/);
      assert.match(bundleContent, /onLockChange/);
    });

    it('utiliza movementX para arraste infinito contínuo com fallback gracioso para clientX', () => {
      assert.match(floatingHudTs, /typeof\s*moveEvt\.movementX\s*===\s*'number'/);
      assert.match(floatingHudTs, /dx\s*=\s*moveEvt\.movementX/);
      assert.match(floatingHudTs, /dx\s*=\s*moveEvt\.clientX\s*-\s*lastClientX/);

      assert.match(bundleContent, /typeof\s*moveEvt\.movementX\s*===\s*'number'/);
      assert.match(bundleContent, /dx\s*=\s*moveEvt\.movementX/);
      assert.match(bundleContent, /dx\s*=\s*moveEvt\.clientX\s*-\s*lastClientX/);
    });
  });

  describe('2. Aceleração com Teclas Modificadoras (Shift, Alt, Ctrl/Meta)', () => {
    it('implementa aceleradores e modificadores no TypeScript e no Bundle', () => {
      // Shift -> 10x Turbo
      assert.match(floatingHudTs, /speedMultiplier\s*=\s*10/);
      assert.match(bundleContent, /speedMultiplier\s*=\s*10/);

      // Alt -> 0.25x Precisão Fina
      assert.match(floatingHudTs, /speedMultiplier\s*=\s*0\.25/);
      assert.match(bundleContent, /speedMultiplier\s*=\s*0\.25/);

      // Ctrl / Meta -> 5x
      assert.match(floatingHudTs, /speedMultiplier\s*=\s*5/);
      assert.match(bundleContent, /speedMultiplier\s*=\s*5/);

      // Shift + Ctrl/Meta -> 100x Super Turbo
      assert.match(floatingHudTs, /speedMultiplier\s*=\s*100/);
      assert.match(bundleContent, /speedMultiplier\s*=\s*100/);
    });

    it('marca exactValueRequested = true no modo Alt (precisão) e Shift+Ctrl (super turbo)', () => {
      assert.match(floatingHudTs, /if\s*\(isShift\s*&&\s*isCtrlMeta\)\s*\{\s*speedMultiplier\s*=\s*100;\s*isExact\s*=\s*true;/);
      assert.match(floatingHudTs, /else\s+if\s*\(isAlt\)\s*\{\s*speedMultiplier\s*=\s*0\.25;\s*isExact\s*=\s*true;/);

      assert.match(bundleContent, /if\s*\(isShift\s*&&\s*isCtrlMeta\)\s*\{\s*speedMultiplier\s*=\s*100;\s*isExact\s*=\s*true;/);
      assert.match(bundleContent, /else\s+if\s*\(isAlt\)\s*\{\s*speedMultiplier\s*=\s*0\.25;\s*isExact\s*=\s*true;/);
    });
  });

  describe('3. Estilos e Feedback Visual no Shadow DOM', () => {
    it('declara classes de estado ativo e modificadores (.is-dragging, --accelerated, --precision)', () => {
      assert.match(shadowHostTs, /\.ajeito-scrubber-field\.is-dragging/);
      assert.match(shadowHostTs, /\.ajeito-scrubber-label\.is-dragging/);
      assert.match(shadowHostTs, /\.ajeito-scrubber-label--accelerated/);
      assert.match(shadowHostTs, /\.ajeito-scrubber-label--precision/);

      assert.match(bundleContent, /\.ajeito-scrubber-field\.is-dragging/);
      assert.match(bundleContent, /\.ajeito-scrubber-label\.is-dragging/);
      assert.match(bundleContent, /\.ajeito-scrubber-label--accelerated/);
      assert.match(bundleContent, /\.ajeito-scrubber-label--precision/);
    });

    it('aplica cursor ew-resize no body e no label durante a manipulação', () => {
      assert.match(floatingHudTs, /document\.body\.style\.cursor\s*=\s*'ew-resize'/);
      assert.match(bundleContent, /document\.body\.style\.cursor\s*=\s*'ew-resize'/);
    });
  });

  describe('4. Simulação Algorítmica da Dinâmica de Arraste e Modificadores', () => {
    const simulateScrubber = ({
      initialVal = 16,
      gridStep = 4,
      fidelity = 'snap-to-system',
      events = [],
    }) => {
      let virtualVal = initialVal;
      let lastApplied = initialVal;

      for (const evt of events) {
        const dx = evt.movementX ?? 0;
        const isShift = Boolean(evt.shiftKey);
        const isCtrlMeta = Boolean(evt.ctrlKey || evt.metaKey);
        const isAlt = Boolean(evt.altKey);
        const isFidelityExact = fidelity === 'exact-pixel';

        let speedMultiplier = 1;
        let isExact = isFidelityExact;

        if (isShift && isCtrlMeta) {
          speedMultiplier = 100;
          isExact = true;
        } else if (isShift) {
          speedMultiplier = 10;
        } else if (isCtrlMeta) {
          speedMultiplier = 5;
        } else if (isAlt) {
          speedMultiplier = 0.25;
          isExact = true;
        }

        const baseStep = isExact ? 1 : gridStep;
        const deltaValue = (dx / 3) * speedMultiplier * baseStep;
        virtualVal += deltaValue;

        if (virtualVal < 0) {
          virtualVal = 0;
        }

        let nextVal = 0;
        if (isExact) {
          nextVal = Math.max(0, Math.round(virtualVal));
        } else {
          nextVal = Math.max(0, Math.round(virtualVal / gridStep) * gridStep);
        }

        lastApplied = nextVal;
      }

      return { virtualVal, lastApplied };
    };

    it('calcula arraste normal com snap no grid de 4pt (1x)', () => {
      // 12px de mouse para direita -> dx / 3 = 4 unidades * step 4 = +16px
      const result = simulateScrubber({
        initialVal: 16,
        gridStep: 4,
        events: [{ movementX: 12 }],
      });
      assert.equal(result.lastApplied, 32);
    });

    it('calcula arraste acelerado com Shift (10x turbo)', () => {
      // 12px de mouse com Shift -> (12 / 3) * 10 * 4 = +160px
      const result = simulateScrubber({
        initialVal: 16,
        gridStep: 4,
        events: [{ movementX: 12, shiftKey: true }],
      });
      assert.equal(result.lastApplied, 176);
    });

    it('calcula modo de precisão fina com Alt (0.25x / 1px exato sem snap)', () => {
      // 12px de mouse com Alt -> (12 / 3) * 0.25 * 1 = +1px exato
      const result = simulateScrubber({
        initialVal: 16,
        gridStep: 4,
        events: [{ movementX: 12, altKey: true }],
      });
      assert.equal(result.lastApplied, 17);
    });

    it('calcula Super Turbo com Shift + Ctrl (100x)', () => {
      // 6px de mouse com Shift + Ctrl -> (6 / 3) * 100 * 1 = +200px
      const result = simulateScrubber({
        initialVal: 20,
        gridStep: 4,
        events: [{ movementX: 6, shiftKey: true, ctrlKey: true }],
      });
      assert.equal(result.lastApplied, 220);
    });

    it('clampa no piso zero sem permitir valores negativos em arraste infinito para esquerda', () => {
      // Arraste violento de -5000px para esquerda
      const result = simulateScrubber({
        initialVal: 16,
        gridStep: 4,
        events: [{ movementX: -5000 }],
      });
      assert.equal(result.virtualVal, 0);
      assert.equal(result.lastApplied, 0);
    });

    it('suporta arraste infinito através de múltiplos eventos de hardware contínuos', () => {
      // 100 eventos de movementX: 30 (total 3000px de movimento sem barreira de tela)
      const events = Array.from({ length: 100 }, () => ({ movementX: 30 }));
      const result = simulateScrubber({
        initialVal: 0,
        gridStep: 4,
        events,
      });
      // Cada evento de 30px move (30 / 3) * 1 * 4 = 40px
      // 100 eventos = 4000px
      assert.equal(result.lastApplied, 4000);
    });
  });
});
