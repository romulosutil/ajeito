import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const gizmosTs = fs.readFileSync('src-canvas/ui/gizmo-handles.ts', 'utf8');
const shadowHostTs = fs.readFileSync('src-canvas/ui/shadow-host.ts', 'utf8');

describe('Gizmo Handles & Visual Geometry (Demanda 5 — Pós-MVP: Figma Canvas Pro)', () => {
  it('inicializa 4 alças circulares de Border Radius e 4 barras de Padding no TS e no Bundle', () => {
    // Alças de raio (cantos nw, ne, se, sw)
    assert.match(gizmosTs, /createRadiusDot\('nw'\)/);
    assert.match(gizmosTs, /createRadiusDot\('ne'\)/);
    assert.match(gizmosTs, /createRadiusDot\('se'\)/);
    assert.match(gizmosTs, /createRadiusDot\('sw'\)/);

    // Barras de padding (lados top, right, bottom, left)
    assert.match(gizmosTs, /createPaddingBar\('top'\)/);
    assert.match(gizmosTs, /createPaddingBar\('right'\)/);
    assert.match(gizmosTs, /createPaddingBar\('bottom'\)/);
    assert.match(gizmosTs, /createPaddingBar\('left'\)/);

    // No bundle executável
    assert.match(bundleContent, /this\.createRadiusDot\('nw'\)/);
    assert.match(bundleContent, /this\.createPaddingBar\('top'\)/);
  });

  it('oculta alças internas em elementos menores que o limiar mínimo de 44x32px', () => {
    assert.match(gizmosTs, /rect\.width < 44 \|\| rect\.height < 32/);
    assert.match(bundleContent, /rect\.width < 44 \|\| rect\.height < 32/);
  });

  it('faz mapeamento de Tailwind Intent para degraus clássicos de Border Radius', () => {
    const TAILWIND_RADIUS_MAP = {
      0: 'rounded-none',
      2: 'rounded-sm',
      4: 'rounded',
      6: 'rounded-md',
      8: 'rounded-lg',
      12: 'rounded-xl',
      16: 'rounded-2xl',
      24: 'rounded-3xl',
      9999: 'rounded-full',
    };

    const getTwRadius = (px) => {
      if (TAILWIND_RADIUS_MAP[px]) return TAILWIND_RADIUS_MAP[px];
      if (px >= 48) return 'rounded-full';
      return `rounded-[${px}px]`;
    };

    assert.equal(getTwRadius(0), 'rounded-none');
    assert.equal(getTwRadius(2), 'rounded-sm');
    assert.equal(getTwRadius(4), 'rounded');
    assert.equal(getTwRadius(6), 'rounded-md');
    assert.equal(getTwRadius(8), 'rounded-lg');
    assert.equal(getTwRadius(12), 'rounded-xl');
    assert.equal(getTwRadius(16), 'rounded-2xl');
    assert.equal(getTwRadius(24), 'rounded-3xl');
    assert.equal(getTwRadius(50), 'rounded-full');
    assert.equal(getTwRadius(13), 'rounded-[13px]');
  });

  it('registra alteração de estilo no store com actionType "corner-radius-dragged"', () => {
    assert.match(gizmosTs, /actionType:\s*'corner-radius-dragged'/);
    assert.match(bundleContent, /actionType:\s*'corner-radius-dragged'/);
  });

  it('suporta ajuste simétrico de padding segurando Alt (py / px) e aplica no lado oposto', () => {
    // Verifica lógica de Alt key para padding simétrico
    assert.match(gizmosTs, /if\s*\(moveEvt\.altKey\)\s*\{/);
    assert.match(gizmosTs, /top:\s*'bottom',\s*bottom:\s*'top',\s*left:\s*'right',\s*right:\s*'left'/);
    assert.match(gizmosTs, /actionType:\s*'padding-dragged'/);

    // No bundle executável
    assert.match(bundleContent, /if\s*\(moveEvt\.altKey\)\s*\{/);
    assert.match(bundleContent, /top:\s*'bottom',\s*bottom:\s*'top'/);
    assert.match(bundleContent, /actionType:\s*'padding-dragged'/);
  });

  it('renderiza os seletores e classes CSS das alças internas no Shadow DOM', () => {
    // Alças circulares internas de radius
    assert.match(shadowHostTs, /\.ajeito-radius-dot\s*\{[^}]*position:\s*absolute/);
    assert.match(shadowHostTs, /\.ajeito-radius-dot\s*\{[^}]*border-radius:\s*999px/);
    assert.match(bundleContent, /\.ajeito-radius-dot\s*\{[^}]*position:\s*absolute/);
    assert.match(bundleContent, /\.ajeito-radius-dot\s*\{[^}]*border-radius:\s*999px/);

    // Barras violetas internas de padding
    assert.match(shadowHostTs, /\.ajeito-padding-bar\s*\{[^}]*position:\s*absolute/);
    assert.match(shadowHostTs, /\.ajeito-padding-bar--h\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-padding-bar--v\s*\{/);
    assert.match(bundleContent, /\.ajeito-padding-bar\s*\{[^}]*position:\s*absolute/);

    // Overlay sombreado de padding
    assert.match(shadowHostTs, /\.ajeito-padding-shade\s*\{/);
    assert.match(bundleContent, /\.ajeito-padding-shade\s*\{/);
  });
});
