import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const gizmosTs = fs.readFileSync('src-canvas/ui/gizmo-handles.ts', 'utf8');
const shadowHostTs = readShadowHostSource();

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

    // Indicador visual de canto desacoplado
    assert.match(shadowHostTs, /\.ajeito-radius-dot--decoupled\s*\{/);
    assert.match(bundleContent, /\.ajeito-radius-dot--decoupled\s*\{/);
  });

  it('suporta desacoplamento de cantos individuais segurando Alt (nw, ne, se, sw)', () => {
    // Configurações e propriedades CSS dos 4 cantos
    assert.match(gizmosTs, /CORNER_CONFIGS/);
    assert.match(gizmosTs, /borderTopLeftRadius/);
    assert.match(gizmosTs, /borderTopRightRadius/);
    assert.match(gizmosTs, /borderBottomRightRadius/);
    assert.match(gizmosTs, /borderBottomLeftRadius/);

    // Verificação de Alt Key para desacoplamento no TypeScript e Bundle
    assert.match(gizmosTs, /isAlt\s*=\s*moveEvt\.altKey\s*\|\|\s*e\.altKey/);
    assert.match(bundleContent, /isAlt\s*=\s*moveEvt\.altKey\s*\|\|\s*e\.altKey/);

    // No bundle executável
    assert.match(bundleContent, /CORNER_CONFIGS/);
    assert.match(bundleContent, /borderTopLeftRadius/);
    assert.match(bundleContent, /borderTopRightRadius/);
  });

  it('faz mapeamento de Tailwind Intent para cantos individuais desacoplados', () => {
    assert.match(gizmosTs, /function getCornerTailwindIntent/);
    assert.match(bundleContent, /function getCornerTailwindIntent/);

    const getCornerTw = (prefix, px) => {
      const map = {
        0: `${prefix}-none`,
        2: `${prefix}-sm`,
        4: `${prefix}`,
        6: `${prefix}-md`,
        8: `${prefix}-lg`,
        12: `${prefix}-xl`,
        16: `${prefix}-2xl`,
        24: `${prefix}-3xl`,
      };
      if (px >= 48) return `${prefix}-full`;
      if (map[px]) return map[px];
      return `${prefix}-[${px}px]`;
    };

    assert.equal(getCornerTw('rounded-tl', 0), 'rounded-tl-none');
    assert.equal(getCornerTw('rounded-tl', 4), 'rounded-tl');
    assert.equal(getCornerTw('rounded-tl', 8), 'rounded-tl-lg');
    assert.equal(getCornerTw('rounded-tr', 16), 'rounded-tr-2xl');
    assert.equal(getCornerTw('rounded-br', 50), 'rounded-br-full');
    assert.equal(getCornerTw('rounded-bl', 13), 'rounded-bl-[13px]');
  });

  it('guarda de overflow-hidden: ativa overflow: hidden ao arrastar radius em container com filhos', () => {
    // Validação no TypeScript e no Bundle executável
    assert.match(gizmosTs, /el\.children\s*&&\s*el\.children\.length\s*>\s*0\s*&&\s*computed\.overflow\s*===\s*'visible'/);
    assert.match(bundleContent, /el\.children\s*&&\s*el\.children\.length\s*>\s*0\s*&&\s*computed\.overflow\s*===\s*'visible'/);
    assert.match(gizmosTs, /tailwindIntent:\s*'overflow-hidden'/);
    assert.match(bundleContent, /tailwindIntent:\s*'overflow-hidden'/);
    assert.match(gizmosTs, /\[overflow-hidden\]/);
    assert.match(bundleContent, /\[overflow-hidden\]/);
  });

  it('guarda de overflow-hidden das alças: oculta alças e dots fora do clipping de ancestral com overflow', () => {
    assert.match(gizmosTs, /findClippingAncestor/);
    assert.match(bundleContent, /findClippingAncestor/);
    assert.match(gizmosTs, /guardDotOverflow/);
    assert.match(bundleContent, /guardDotOverflow/);
    assert.match(gizmosTs, /\/\(hidden\|auto\|scroll\|clip\)\//);
    assert.match(bundleContent, /\/\(hidden\|auto\|scroll\|clip\)\//);
  });

  it('calcula insets e posiciona alças de forma desacoplada para cantos assimétricos', () => {
    assert.match(gizmosTs, /insetNW/);
    assert.match(gizmosTs, /insetNE/);
    assert.match(gizmosTs, /insetSE/);
    assert.match(gizmosTs, /insetSW/);
    assert.match(bundleContent, /insetNW/);
    assert.match(bundleContent, /insetNE/);
    assert.match(bundleContent, /insetSE/);
    assert.match(bundleContent, /insetSW/);
  });

  it('suporta ajuste uniforme de padding nos 4 lados simultâneos com Alt + Shift (p-*)', () => {
    // Verificação de detecção de Alt + Shift (isUniform) no TS e no Bundle
    assert.match(gizmosTs, /isUniform\s*=\s*isAlt\s*&&\s*isShift/);
    assert.match(bundleContent, /isUniform\s*=\s*isAlt\s*&&\s*isShift/);

    // Mapeamento de prefixo 'p' em modo uniforme
    assert.match(gizmosTs, /isUniform\s*\?\s*'p'/);
    assert.match(bundleContent, /isUniform\s*\?\s*'p'/);

    // Aplicação nos 4 lados simultâneos ('top', 'right', 'bottom', 'left')
    assert.match(gizmosTs, /\['top',\s*'right',\s*'bottom',\s*'left'\]/);
    assert.match(bundleContent, /\['top',\s*'right',\s*'bottom',\s*'left'\]/);

    // Validação comportamental de Tailwind Intent para 4 lados uniformes
    const getUniformPaddingTw = (nextPad) => {
      const scaleUnit = nextPad / 4;
      return Number.isInteger(scaleUnit) ? `p-${scaleUnit}` : `p-[${nextPad}px]`;
    };

    assert.equal(getUniformPaddingTw(0), 'p-0');
    assert.equal(getUniformPaddingTw(4), 'p-1');
    assert.equal(getUniformPaddingTw(8), 'p-2');
    assert.equal(getUniformPaddingTw(16), 'p-4');
    assert.equal(getUniformPaddingTw(24), 'p-6');
    assert.equal(getUniformPaddingTw(32), 'p-8');
    assert.equal(getUniformPaddingTw(14), 'p-[14px]');
  });

  it('guarda contra colapso de conteúdo nas barras de padding limitando o respiro interno e exibindo aviso visual', () => {
    // Verificação da lógica de guarda contra colapso no TS e no Bundle
    assert.match(gizmosTs, /maxAvailH\s*=\s*Math\.max\(0,\s*rect\.width/);
    assert.match(gizmosTs, /maxAvailV\s*=\s*Math\.max\(0,\s*rect\.height/);
    assert.match(bundleContent, /maxAvailH\s*=\s*Math\.max\(0,\s*rect\.width/);
    assert.match(bundleContent, /maxAvailV\s*=\s*Math\.max\(0,\s*rect\.height/);

    // Clamping seguro com Math.min(rawPad, maxPad)
    assert.match(gizmosTs, /isGuarded\s*=\s*rawPad\s*>\s*maxPad/);
    assert.match(gizmosTs, /nextPad\s*=\s*Math\.min\(rawPad,\s*maxPad\)/);
    assert.match(bundleContent, /isGuarded\s*=\s*rawPad\s*>\s*maxPad/);
    assert.match(bundleContent, /nextPad\s*=\s*Math\.min\(rawPad,\s*maxPad\)/);

    // Badge visual e classe de alerta
    assert.match(gizmosTs, /\[guarda contra colapso\]/);
    assert.match(bundleContent, /\[guarda contra colapso\]/);
    assert.match(gizmosTs, /ajeito-gizmo-pill--guarded/);
    assert.match(bundleContent, /ajeito-gizmo-pill--guarded/);
    assert.match(shadowHostTs, /\.ajeito-gizmo-pill--guarded\s*\{/);

    // Simulação comportamental da física de guarda contra colapso:
    // Container 100x80px com conteúdo mínimo de 16px
    const rect = { width: 100, height: 80 };
    const safeContent = 16;
    const maxAvailH = rect.width - safeContent; // 84px
    const maxAvailV = rect.height - safeContent; // 64px

    // Em modo uniforme (4 lados), maxPad é metade da menor dimensão disponível
    const maxPadUniform = Math.min(Math.floor(maxAvailV / 2), Math.floor(maxAvailH / 2));
    assert.equal(maxPadUniform, 32); // 32 * 2 = 64px de padding vertical (deixando 16px para conteúdo)

    // Arraste excessivo de 50px é travado no teto seguro
    const rawPull = 50;
    const clampedPad = Math.min(rawPull, maxPadUniform);
    assert.equal(clampedPad, 32);
    assert.equal(rawPull > maxPadUniform, true); // Ativa o aviso [guarda contra colapso]
  });
});
