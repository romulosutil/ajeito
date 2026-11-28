import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const selectionOverlayTs = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
const sessionStoreTs = readSessionStoreSource();
const schemaTs = fs.readFileSync('src-canvas/types/schema.ts', 'utf8');
const shadowHostTs = readShadowHostSource();

describe('Redimensionamento Horizontal e Vertical Pro (Âncora O/N, Trava Proporção, Guards & Grid)', () => {
  describe('1. Compensação de Âncora nos Eixos Oeste e Norte (O/N)', () => {
    it('declara contratos TypeScript para AnchorCompensationDiff no schema', () => {
      assert.match(schemaTs, /export interface AnchorCompensationDiff/);
      assert.match(schemaTs, /axes:\s*\('west'\s*\|\s*'north'\)\[\]/);
      assert.match(schemaTs, /method:\s*'margin'\s*\|\s*'position'/);
      assert.match(schemaTs, /anchorCompensation\?:\s*AnchorCompensationDiff/);
    });

    it('implementa recordAnchorCompensation no SessionStore e no Bundle', () => {
      assert.match(sessionStoreTs, /recordAnchorCompensation\(/);
      assert.match(sessionStoreTs, /axes,\s*method/);
      assert.match(bundleContent, /recordAnchorCompensation\(/);
    });

    it('calcula compensação do eixo Oeste (W) no fluxo normal ajustando marginLeft', () => {
      // Simula elemento de largura 120px que é expandido para 160px a partir da alça Oeste (w)
      const startWidth = 120;
      const targetW = 160;
      const startMarginLeft = 10;
      const deltaW = targetW - startWidth; // +40px
      const deltaXCompensation = -deltaW; // -40px
      const nextMarginLeft = Math.round(startMarginLeft - deltaW); // -30px

      assert.equal(nextMarginLeft, -30);
      assert.equal(deltaXCompensation, -40);

      // Valida que a fórmula existe no TypeScript e no Bundle
      assert.match(selectionOverlayTs, /this\.resizeDir\.includes\('w'\)/);
      assert.match(selectionOverlayTs, /const deltaW = targetW - this\.startWidth/);
      assert.match(selectionOverlayTs, /nextMarginLeft = Math\.round\(this\.startMarginLeft - deltaW\)/);
      assert.match(bundleContent, /nextMarginLeft = Math\.round\(this\.startMarginLeft - deltaW\)/);
    });

    it('calcula compensação do eixo Norte (N) no fluxo normal ajustando marginTop', () => {
      // Simula elemento de altura 80px que é expandido para 120px a partir da alça Norte (n)
      const startHeight = 80;
      const targetH = 120;
      const startMarginTop = 15;
      const deltaH = targetH - startHeight; // +40px
      const deltaYCompensation = -deltaH; // -40px
      const nextMarginTop = Math.round(startMarginTop - deltaH); // -25px

      assert.equal(nextMarginTop, -25);
      assert.equal(deltaYCompensation, -40);

      assert.match(selectionOverlayTs, /this\.resizeDir\.includes\('n'\)/);
      assert.match(selectionOverlayTs, /const deltaH = targetH - this\.startHeight/);
      assert.match(selectionOverlayTs, /nextMarginTop = Math\.round\(this\.startMarginTop - deltaH\)/);
      assert.match(bundleContent, /nextMarginTop = Math\.round\(this\.startMarginTop - deltaH\)/);
    });

    it('compensa posição (left / top) quando o elemento for posicionado de forma absoluta', () => {
      assert.match(selectionOverlayTs, /this\.isPositionedAbsolute && this\.hasExplicitLeft/);
      assert.match(selectionOverlayTs, /nextLeft = Math\.round\(this\.startLeft - deltaW\)/);
      assert.match(selectionOverlayTs, /this\.isPositionedAbsolute && this\.hasExplicitTop/);
      assert.match(selectionOverlayTs, /nextTop = Math\.round\(this\.startTop - deltaH\)/);

      assert.match(bundleContent, /nextLeft = Math\.round\(this\.startLeft - deltaW\)/);
      assert.match(bundleContent, /nextTop = Math\.round\(this\.startTop - deltaH\)/);
    });

    it('exibe badge de âncora (ícone + O / N / ON) na pílula de dimensão do canvas', () => {
      assert.match(selectionOverlayTs, /anchorBadge = `<span class="ajeito-dim-badge"/);
      assert.match(selectionOverlayTs, /AjeitoIcons\.anchor\(10\)\} \${axes}/);
      assert.match(bundleContent, /AjeitoIcons\.anchor\(10\)\} \${axes}/);
    });
  });

  describe('2. Trava de Proporção (Aspect Ratio Lock)', () => {
    it('SelectionOverlay disponibiliza métodos toggleAspectRatioLock, setAspectRatioLocked e isAspectLocked', () => {
      assert.match(selectionOverlayTs, /toggleAspectRatioLock\(\)/);
      assert.match(selectionOverlayTs, /setAspectRatioLocked\(locked: boolean\)/);
      assert.match(selectionOverlayTs, /isAspectLocked\(\)/);

      assert.match(bundleContent, /toggleAspectRatioLock\(\)/);
      assert.match(bundleContent, /setAspectRatioLocked\(locked\)/);
      assert.match(bundleContent, /isAspectLocked\(\)/);
    });

    it('renderiza o botão interativo da trava com ícones SVG inline no dimPill', () => {
      assert.match(selectionOverlayTs, /id="ajeito-btn-ratio-lock"/);
      assert.match(selectionOverlayTs, /class="\${lockBtnClass}"/);
      assert.match(bundleContent, /id="ajeito-btn-ratio-lock"/);

      // Ícones lock e unlock declarados em AjeitoIcons
      assert.match(bundleContent, /lock\(size = 14\)/);
      assert.match(bundleContent, /unlock\(size = 14\)/);
    });

    it('ativa redimensionamento proporcional via flag de trava ou ao segurar a tecla Shift', () => {
      assert.match(selectionOverlayTs, /const isProportional = !fromField && \(this\.isAspectRatioLocked \|\| isShiftHeld\);/);
      assert.match(bundleContent, /const isProportional = !fromField && \(this\.isAspectRatioLocked \|\| isShiftHeld\);/);
    });

    it('mantém a proporção matemática W/H em cantos e laterais', () => {
      // Simula imagem 400x200 (proporção 2:1)
      const startW = 400;
      const startH = 200;
      const ratio = startW / startH; // 2.0

      // Se aumentar a largura para 500, a altura proporcional deve ser 250
      const newW = 500;
      const expectedH = newW / ratio;
      assert.equal(expectedH, 250);

      // Se aumentar a altura para 300, a largura proporcional deve ser 600
      const newH = 300;
      const expectedW = newH * ratio;
      assert.equal(expectedW, 600);

      // Verifica lógica no código fonte
      assert.match(selectionOverlayTs, /targetH = snapValue\(targetW \/ this\.initialAspectRatio\)/);
      assert.match(selectionOverlayTs, /targetW = snapValue\(targetH \* this\.initialAspectRatio\)/);
      assert.match(bundleContent, /targetH = snapValue\(targetW \/ this\.initialAspectRatio\)/);
      assert.match(bundleContent, /targetW = snapValue\(targetH \* this\.initialAspectRatio\)/);
    });

    it('registra recordAspectRatioLocked no SessionStore', () => {
      assert.match(sessionStoreTs, /recordAspectRatioLocked\(/);
      assert.match(bundleContent, /recordAspectRatioLocked\(/);
    });
  });

  describe('3. Guards Responsivos (Mobile Overflow & Content Cutoff Protection)', () => {
    it('define contratos de ResponsiveGuardInfo em schema.ts', () => {
      assert.match(schemaTs, /export interface ResponsiveGuardInfo/);
      assert.match(schemaTs, /guardType:\s*'max-width'\s*\|\s*'min-height'\s*\|\s*'none'/);
      assert.match(schemaTs, /breakpointSafe:\s*boolean/);
    });

    it('aplica guard de max-width quando largura ultrapassa 340px em não-átomos', () => {
      // Importa SessionStore do bundle para teste comportamental
      const { inferTailwindIntent } = SessionStoreHelper();

      // Átomo (ex: botão) pode ter largura direta
      assert.equal(inferTailwindIntent('width', '400px', 'default', { atomicRole: 'atom' }), 'w-100');

      // Molécula/Organismo (ex: Card) com 400px recebe guard w-full max-w-*
      assert.equal(inferTailwindIntent('width', '400px', 'default', { atomicRole: 'molecule' }), 'w-full max-w-100');
      assert.equal(inferTailwindIntent('width', '503px', 'default', { atomicRole: 'organism' }), 'w-full max-w-[503px]');
    });

    it('aplica guard de min-height em Moléculas e Organismos prevenindo corte de conteúdo', () => {
      const { inferTailwindIntent } = SessionStoreHelper();

      // Átomos podem ter altura fixa rígida
      assert.equal(inferTailwindIntent('height', '40px', 'default', { atomicRole: 'atom' }), 'h-10');

      // Moléculas e Organismos recebem min-h-* para permitir expansão orgânica de texto
      assert.equal(inferTailwindIntent('height', '240px', 'default', { atomicRole: 'molecule' }), 'min-h-60');
      assert.equal(inferTailwindIntent('height', '350px', 'default', { atomicRole: 'organism' }), 'min-h-[350px]');
      assert.equal(inferTailwindIntent('minHeight', '200px', 'default'), 'min-h-50');
    });

    it('exibe badge "max-w guard" ou "min-h" na pílula de dimensão durante o redimensionamento', () => {
      assert.match(selectionOverlayTs, /this\.activeResponsiveWarning = 'max-w guard'/);
      assert.match(selectionOverlayTs, /guardBadge = `<span class="ajeito-dim-badge"/);
      assert.match(bundleContent, /this\.activeResponsiveWarning = 'max-w guard'/);
    });
  });

  describe('4. Suporte a CSS Grid (col-span-* e row-span-*)', () => {
    it('detecta se o container pai é display: grid e lê gridTemplateColumns', () => {
      assert.match(selectionOverlayTs, /parentComputed\.display\.includes\('grid'\)/);
      assert.match(selectionOverlayTs, /parentComputed\.gridTemplateColumns/);
      assert.match(bundleContent, /parentComputed\.display\.includes\('grid'\)/);
      assert.match(bundleContent, /parentComputed\.gridTemplateColumns/);
    });

    it('calcula col-span magneticamente com base nas colunas do grid do pai', () => {
      // Simula grid de 3 colunas de 300px com gap de 16px (largura total ~932px)
      const trackWidth = 300;
      const gap = 16;
      const totalCols = 3;
      const effectiveTrack = trackWidth + gap; // 316px

      const computeSpan = (targetW) => {
        return Math.min(totalCols, Math.max(1, Math.round((targetW + gap / 2) / effectiveTrack)));
      };

      assert.equal(computeSpan(290), 1); // ~1 coluna
      assert.equal(computeSpan(600), 2); // ~2 colunas
      assert.equal(computeSpan(920), 3); // 3 colunas (total)
    });

    it('infere classes Tailwind adequadas para gridColumn e gridRow', () => {
      const { inferTailwindIntent } = SessionStoreHelper();

      assert.equal(inferTailwindIntent('gridColumn', 'span 2'), 'col-span-2');
      assert.equal(inferTailwindIntent('gridColumn', '1 / -1'), 'col-span-full');
      assert.equal(inferTailwindIntent('gridColumn', 'auto'), 'col-auto');

      assert.equal(inferTailwindIntent('gridRow', 'span 3'), 'row-span-3');
      assert.equal(inferTailwindIntent('gridRow', '1 / -1'), 'row-span-full');
      assert.equal(inferTailwindIntent('gridRow', 'auto'), 'row-auto');
    });

    it('SessionStore implementa recordGridSpan gravando geometryDiff.gridSpan e col-span', () => {
      assert.match(sessionStoreTs, /recordGridSpan\(/);
      assert.match(sessionStoreTs, /record\.geometryDiff\.gridSpan =/);
      assert.match(sessionStoreTs, /col-span-full/);
      assert.match(bundleContent, /recordGridSpan\(/);
    });

    it('renderiza o badge de grid com ícone na pílula de dimensão (col-X/total)', () => {
      assert.match(selectionOverlayTs, /gridBadge = `<span class="ajeito-dim-badge" title="CSS Grid:/);
      assert.match(selectionOverlayTs, /col-\${spanText}\/\${this\.gridColCount}/);
      assert.match(bundleContent, /col-\${spanText}\/\${this\.gridColCount}/);
    });
  });

  describe('5. Integração com Shadow DOM e CSS Isolado', () => {
    it('Shadow DOM possui estilos para .ajeito-ratio-lock-btn e .ajeito-dim-badge', () => {
      assert.match(shadowHostTs, /\.ajeito-ratio-lock-btn\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-ratio-lock-btn--active\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-dim-badge\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-dim-pill--warning\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-dim-pill--grid\s*\{/);

      assert.match(bundleContent, /\.ajeito-ratio-lock-btn\s*\{/);
      assert.match(bundleContent, /\.ajeito-dim-badge\s*\{/);
    });
  });
});

/**
 * Extrai a implementação estática de inferTailwindIntent do bundle para teste direto
 */
function SessionStoreHelper() {
  const inferTailwindMatch = bundleContent.match(
    /static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/
  );
  if (!inferTailwindMatch) {
    throw new Error('Não foi possível extrair inferTailwindIntent do bundle');
  }

  const inferTailwindIntent = new Function(
    `${inferTailwindMatch[0].replace(
      /static inferTailwindIntent\([^)]*\)/,
      'function inferTailwindIntent(cssProperty, value, stateTarget = "default", options = {})'
    )}; return inferTailwindIntent;`
  )();

  return { inferTailwindIntent };
}
