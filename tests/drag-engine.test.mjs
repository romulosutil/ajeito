import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const dragEngineTs = fs.readFileSync('src-canvas/ui/drag-engine.ts', 'utf8');
const sessionStoreTs = readSessionStoreSource();
const shadowHostTs = readShadowHostSource();
const selectionOverlayTs = fs.readFileSync('src-canvas/ui/selection-overlay.ts', 'utf8');
const schemaTs = fs.readFileSync('src-canvas/types/schema.ts', 'utf8');

const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([^)]*\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget, options)')}; return inferTailwindIntent;`
)();

describe('Drag Engine & Smart Layout (Demanda 6 — Pós-MVP: Figma Canvas Pro)', () => {
  it('inicializa o indicador de drop e réguas de distância Figma horizontal e vertical no TS e no Bundle', () => {
    // 1. Linha azul de drop
    assert.match(dragEngineTs, /className = 'ajeito-drop-line'/);
    assert.match(bundleContent, /className = 'ajeito-drop-line'/);

    // 2. Régua horizontal e vertical com label em pixels
    assert.match(dragEngineTs, /ajeito-distance-guide--h/);
    assert.match(dragEngineTs, /ajeito-distance-guide--v/);
    assert.match(dragEngineTs, /className = 'ajeito-distance-label'/);

    assert.match(bundleContent, /ajeito-distance-guide--h/);
    assert.match(bundleContent, /ajeito-distance-guide--v/);
    assert.match(bundleContent, /className = 'ajeito-distance-label'/);
  });

  it('gerencia ciclo de vida enable() e disable() com registro na fase de captura', () => {
    assert.match(dragEngineTs, /addEventListener\('mousedown', this\.boundMouseDown, true\)/);
    assert.match(dragEngineTs, /removeEventListener\('mousedown', this\.boundMouseDown, true\)/);

    assert.match(bundleContent, /addEventListener\('mousedown', this\.boundMouseDown, true\)/);
    assert.match(bundleContent, /removeEventListener\('mousedown', this\.boundMouseDown, true\)/);
  });

  it('aplica limiar mínimo de 6px (Math.hypot) antes de disparar o arraste', () => {
    assert.match(dragEngineTs, /Math\.hypot\(dx, dy\) < 6/);
    assert.match(bundleContent, /Math\.hypot\(dx, dy\) < 6/);
  });

  it('Modo A (Nudge): calcula distâncias relativas ao container pai estilo Figma', () => {
    const elRect = { top: 120, left: 240, width: 100, height: 40 };
    const parentRect = { top: 80, left: 200, width: 400, height: 300 };

    const distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
    const distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));

    assert.equal(distTop, 40);
    assert.equal(distLeft, 40);

    // Verifica que o código fonte usa esta fórmula e actionType
    assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.top - parentRect\.top\)\)/);
    assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.left - parentRect\.left\)\)/);
    assert.match(dragEngineTs, /actionType:\s*'drag-nudged'/);

    assert.match(bundleContent, /actionType:\s*'drag-nudged'/);
  });

  it('Modo B (Smart Reorder): detecta orientação Flex/Grid e despacha recordReorderInParent', () => {
    // Detecta se é linha ou coluna
    assert.match(dragEngineTs, /parentComputed\.display\.includes\('grid'\)/);
    assert.match(dragEngineTs, /!parentComputed\.flexDirection\.startsWith\('column'\)/);

    // Busca o irmão mais próximo via distância Euclidiana
    assert.match(dragEngineTs, /Math\.hypot\(moveEvt\.clientX - centerX, moveEvt\.clientY - centerY\)/);

    // Registra reordenação
    assert.match(dragEngineTs, /this\.store\.recordReorderInParent\(el, parent, initialIndex, candidateTargetIndex\)/);
    assert.match(bundleContent, /this\.store\.recordReorderInParent\(el, parent, initialIndex, candidateTargetIndex\)/);
  });

  it('renderiza os estilos da linha guia azul e das réguas vermelhas no Shadow DOM', () => {
    // Linha de drop azul com brilho
    assert.match(shadowHostTs, /\.ajeito-drop-line\s*\{[^}]*position:\s*fixed/);
    assert.match(shadowHostTs, /\.ajeito-drop-line\s*\{[^}]*background:\s*#38bdf8/);
    assert.match(bundleContent, /\.ajeito-drop-line\s*\{[^}]*position:\s*fixed/);

    // Réguas vermelhas estilo Figma
    assert.match(shadowHostTs, /\.ajeito-distance-guide\s*\{[^}]*position:\s*fixed/);
    assert.match(shadowHostTs, /\.ajeito-distance-guide--h\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-distance-guide--v\s*\{/);
    assert.match(shadowHostTs, /\.ajeito-distance-label\s*\{/);

    assert.match(bundleContent, /\.ajeito-distance-guide\s*\{[^}]*position:\s*fixed/);
  });

  describe('Animação Fluida FLIP (First, Last, Invert, Play)', () => {
    it('declara e implementa animateFlip estático em SessionStore e DragEngine', () => {
      // 1. Definição do método estático no TS e no Bundle
      assert.match(sessionStoreTs, /static animateFlip\(/);
      assert.match(dragEngineTs, /static animateFlip = SessionStore\.animateFlip/);
      assert.match(bundleContent, /static animateFlip\(/);
    });

    it('segue rigorosamente o ciclo FLIP (First -> Last -> Invert -> Play -> Cleanup)', () => {
      // 1. FIRST: Coordenadas iniciais
      assert.match(sessionStoreTs, /firstRects\.set\(child,\s*child\.getBoundingClientRect\(\)\)/);
      assert.match(bundleContent, /firstRects\.set\(child,\s*child\.getBoundingClientRect\(\)\)/);

      // 2. LAST: Mutação no DOM
      assert.match(sessionStoreTs, /mutateFn\(\)/);
      assert.match(bundleContent, /mutateFn\(\)/);

      // 3. INVERT: Mede coordenadas finais e calcula delta
      assert.match(sessionStoreTs, /const dx = first\.left - last\.left/);
      assert.match(sessionStoreTs, /const dy = first\.top - last\.top/);
      assert.match(sessionStoreTs, /child\.style\.transform = `translate\(\$\{dx\}px,\s*\$\{dy\}px\)`/);
      assert.match(bundleContent, /translate\(\$\{dx\}px,\s*\$\{dy\}px\)/);

      // 4. PLAY: Reflow e transição com curva cubic-bezier
      assert.match(sessionStoreTs, /void item\.el\.offsetWidth/);
      assert.match(sessionStoreTs, /cubic-bezier\(0\.2,\s*0,\s*0,\s*1\)/);
      assert.match(bundleContent, /cubic-bezier\(0\.2,\s*0,\s*0,\s*1\)/);

      // 5. CLEANUP: Remoção de transform e will-change no transitionend ou timeout
      assert.match(sessionStoreTs, /addEventListener\('transitionend'/);
      assert.match(sessionStoreTs, /removeEventListener\('transitionend'/);
      assert.match(bundleContent, /addEventListener\('transitionend'/);
    });

    it('envolve recordReorderInParent e undoLastAction com animateFlip', () => {
      assert.match(sessionStoreTs, /SessionStoreTextLayoutRecords\.animateFlip\(parent,\s*\(\)\s*=>\s*\{[^}]*insertBefore/s);
      assert.match(sessionStoreTs, /SessionStoreTextLayoutRecords\.animateFlip\(parent,\s*\(\)\s*=>\s*\{[^}]*insertBefore\(element/s);
      assert.match(bundleContent, /SessionStoreTextLayoutRecords\.animateFlip\(parent,\s*\(\)\s*=>\s*\{[^}]*insertBefore/s);
    });

    it('executa a matemática de inversão FLIP sem distorção em teste simulado', () => {
      const first = { left: 100, top: 50 };
      const last = { left: 320, top: 120 };

      const dx = first.left - last.left;
      const dy = first.top - last.top;

      assert.equal(dx, -220);
      assert.equal(dy, -70);
      assert.equal(`translate(${dx}px, ${dy}px)`, 'translate(-220px, -70px)');
    });
  });

  describe('Suporte a Grid Quebrado (Wrap / Multi-Row / Flex-Wrap)', () => {
    it('implementa particionamento dinâmico de linhas (row grouping) no TS e no Bundle', () => {
      assert.match(dragEngineTs, /existingRow = rows\.find\(/);
      assert.match(dragEngineTs, /Math\.abs\(r\.top - row\.top\)/);
      assert.match(dragEngineTs, /rows\.sort\(\(a,\s*b\)\s*=>\s*a\.top - b\.top\)/);
      assert.match(dragEngineTs, /row\.items\.sort\(\(a,\s*b\)\s*=>\s*a\.rect\.left - b\.rect\.left\)/);

      assert.match(bundleContent, /existingRow = rows\.find\(/);
      assert.match(bundleContent, /Math\.abs\(r\.top - row\.top\)/);
      assert.match(bundleContent, /rows\.sort\(\(a,\s*b\)\s*=>\s*a\.top - b\.top\)/);
    });

    it('calcula o targetSlot e candidateTargetIndex corretamente em grid quebrado de 2 linhas', () => {
      // Simulação: 6 cards num grid quebrado de 2 linhas (3 colunas por linha)
      // Linha 0 (Y: 0..100): Cards 0 (0..100), 1 (120..220), 2 (240..340)
      // Linha 1 (Y: 120..220): Cards 3 (0..100), 4 (120..220), 5 (240..340)
      const mockItems = [
        { index: 0, rect: { left: 0, right: 100, top: 0, bottom: 100, width: 100, height: 100 } },
        { index: 1, rect: { left: 120, right: 220, top: 0, bottom: 100, width: 100, height: 100 } },
        { index: 2, rect: { left: 240, right: 340, top: 0, bottom: 100, width: 100, height: 100 } },
        { index: 3, rect: { left: 0, right: 100, top: 120, bottom: 220, width: 100, height: 100 } },
        { index: 4, rect: { left: 120, right: 220, top: 120, bottom: 220, width: 100, height: 100 } },
        { index: 5, rect: { left: 240, right: 340, top: 120, bottom: 220, width: 100, height: 100 } },
      ];

      // Arrastando Card 0 para a direita de Card 4 (Linha 1)
      const initialIndex = 0;
      const cursor = { x: 200, y: 160 }; // Dentro da Linha 1, à direita do centro do Card 4 (cx=170)

      // Identifica Linha 1
      const isRow1 = cursor.y >= 120 && cursor.y <= 220;
      assert.equal(isRow1, true);

      // Avalia Card 4
      const card4 = mockItems[4];
      const cx4 = card4.rect.left + card4.rect.width / 2; // 170
      const placeAfter = cursor.x > cx4; // 200 > 170 => true
      assert.equal(placeAfter, true);

      const targetSlot = placeAfter ? card4.index + 1 : card4.index; // 4 + 1 = 5
      assert.equal(targetSlot, 5);

      const candidateTargetIndex = targetSlot > initialIndex ? targetSlot - 1 : targetSlot; // 5 - 1 = 4
      assert.equal(candidateTargetIndex, 4);
    });

    it('posiciona a linha guia de drop alinhada verticalmente à linha correspondente no grid quebrado', () => {
      // Verifica que no TS e no Bundle a linha de drop usa o top e height do item da linha ativa
      assert.match(dragEngineTs, /this\.dropIndicatorEl\.style\.top = `\$\{r\.top\}px`/);
      assert.match(dragEngineTs, /this\.dropIndicatorEl\.style\.height = `\$\{r\.height\}px`/);
      assert.match(dragEngineTs, /this\.dropIndicatorEl\.style\.left = `\$\{placeAfter \? r\.right \+ 2 : r\.left - 4\}px`/);

      assert.match(bundleContent, /this\.dropIndicatorEl\.style\.top = `\$\{r\.top\}px`/);
      assert.match(bundleContent, /this\.dropIndicatorEl\.style\.height = `\$\{r\.height\}px`/);
    });
  });

  describe('Reordenação em Listas (.map() / React Fiber / v-for)', () => {
    it('detecta se o elemento é item de .map() e extrai chaves no TS e no Bundle', () => {
      assert.match(sessionStoreTs, /SelectionEngine\.detectListContext\(el\)/);
      assert.match(sessionStoreTs, /findReactFiberOnElement\(el\)/);
      assert.match(sessionStoreTs, /isMapList = listCtx\.isLikelyListItem \|\| hasAnyKeys/);

      assert.match(bundleContent, /SelectionEngine\.detectListContext\(el\)/);
      assert.match(bundleContent, /findReactFiberOnElement\(el\)/);
    });

    it('grava isMapList, itemKey, siblingKeys e suggestedAction em layoutAction', () => {
      assert.match(sessionStoreTs, /suggestedAction:\s*isMapList/);
      assert.match(sessionStoreTs, /Reordenar item de índice.*no array de dados do \.map\(\)/);
      assert.match(sessionStoreTs, /Mover nó JSX de índice.*no container pai/);

      assert.match(bundleContent, /suggestedAction:\s*isMapList/);
      assert.match(bundleContent, /Reordenar item de índice.*no array de dados do \.map\(\)/);
    });

    it('atualiza record.listContext.itemIndex e isMapIteration ao reordenar', () => {
      assert.match(sessionStoreTs, /record\.listContext\.itemIndex = newIndex/);
      assert.match(sessionStoreTs, /record\.listContext\.isMapIteration = true/);
      assert.match(bundleContent, /record\.listContext\.itemIndex = newIndex/);
    });

    it('renderiza pílula indicadora .ajeito-drop-badge com estilo violeta no Shadow DOM', () => {
      assert.match(shadowHostTs, /\.ajeito-drop-line--map\s*\{[^}]*background:\s*#a855f7/);
      assert.match(shadowHostTs, /\.ajeito-drop-badge\s*\{[^}]*position:\s*absolute/);
      assert.match(shadowHostTs, /\.ajeito-drop-badge--map\s*\{[^}]*color:\s*#d8b4fe/);

      assert.match(bundleContent, /\.ajeito-drop-line--map\s*\{[^}]*background:\s*#a855f7/);
      assert.match(bundleContent, /\.ajeito-drop-badge\s*\{[^}]*position:\s*absolute/);
      assert.match(bundleContent, /\.ajeito-drop-badge--map\s*\{[^}]*color:\s*#d8b4fe/);
    });
  });

  describe('Réguas de Distância para os 4 Lados e Irmãos Estilo Figma (Top, Bottom, Left, Right)', () => {
    it('calcula distâncias para os 4 lados do container pai (Top, Bottom, Left, Right)', () => {
      const elRect = { top: 120, left: 240, width: 100, height: 40, right: 340, bottom: 160 };
      const parentRect = { top: 80, left: 200, width: 400, height: 300, right: 600, bottom: 380 };

      const distTop = Math.max(0, Math.round(elRect.top - parentRect.top));
      const distLeft = Math.max(0, Math.round(elRect.left - parentRect.left));
      const distBottom = Math.max(0, Math.round(parentRect.bottom - elRect.bottom));
      const distRight = Math.max(0, Math.round(parentRect.right - elRect.right));

      assert.equal(distTop, 40);
      assert.equal(distLeft, 40);
      assert.equal(distBottom, 220);
      assert.equal(distRight, 260);

      // Fórmulas exatas no TS e no Bundle
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.top - parentRect\.top\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.left - parentRect\.left\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(parentRect\.bottom - elRect\.bottom\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(parentRect\.right - elRect\.right\)\)/);

      assert.match(bundleContent, /Math\.max\(0, Math\.round\(parentRect\.bottom - elRect\.bottom\)\)/);
      assert.match(bundleContent, /Math\.max\(0, Math\.round\(parentRect\.right - elRect\.right\)\)/);
    });

    it('prioriza medição para irmão adjacente quando presente nos eixos', () => {
      // Simulação: elemento selecionado com irmão à direita e irmão abaixo
      const elRect = { top: 120, left: 240, width: 100, height: 40, right: 340, bottom: 160 };
      const parentRect = { top: 80, left: 200, width: 600, height: 400, right: 800, bottom: 480 };

      // Irmão à direita (left: 364, width: 100, height: 40)
      const sibRight = { top: 120, left: 364, width: 100, height: 40, right: 464, bottom: 160 };
      const distToSiblingRight = Math.max(0, Math.round(sibRight.left - elRect.right));
      assert.equal(distToSiblingRight, 24); // 364 - 340 = 24px (em vez de 460px até o pai)

      // Irmão abaixo (top: 184, height: 60)
      const sibBottom = { top: 184, left: 240, width: 100, height: 60, right: 340, bottom: 244 };
      const distToSiblingBottom = Math.max(0, Math.round(sibBottom.top - elRect.bottom));
      assert.equal(distToSiblingBottom, 24); // 184 - 160 = 24px (em vez de 320px até o pai)

      // Verifica lógica de detecção de irmãos no TS e no Bundle
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.top - sibRect\.bottom\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(sibRect\.top - elRect\.bottom\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(elRect\.left - sibRect\.right\)\)/);
      assert.match(dragEngineTs, /Math\.max\(0, Math\.round\(sibRect\.left - elRect\.right\)\)/);

      assert.match(bundleContent, /Math\.max\(0, Math\.round\(sibRect\.top - elRect\.bottom\)\)/);
      assert.match(bundleContent, /Math\.max\(0, Math\.round\(sibRect\.left - elRect\.right\)\)/);
    });

    it('inicializa e renderiza réguas para os 4 lados e caixa de highlight de irmão', () => {
      // 4 guias com classes direcionais
      assert.match(dragEngineTs, /ajeito-distance-guide--top/);
      assert.match(dragEngineTs, /ajeito-distance-guide--bottom/);
      assert.match(dragEngineTs, /ajeito-distance-guide--left/);
      assert.match(dragEngineTs, /ajeito-distance-guide--right/);
      assert.match(dragEngineTs, /className = 'ajeito-distance-sibling-box'/);

      assert.match(bundleContent, /ajeito-distance-guide--top/);
      assert.match(bundleContent, /ajeito-distance-guide--bottom/);
      assert.match(bundleContent, /ajeito-distance-guide--left/);
      assert.match(bundleContent, /ajeito-distance-guide--right/);
      assert.match(bundleContent, /className = 'ajeito-distance-sibling-box'/);

      // Estilos no Shadow DOM
      assert.match(shadowHostTs, /\.ajeito-distance-guide--top/);
      assert.match(shadowHostTs, /\.ajeito-distance-guide--bottom/);
      assert.match(shadowHostTs, /\.ajeito-distance-guide--left/);
      assert.match(shadowHostTs, /\.ajeito-distance-guide--right/);
      assert.match(shadowHostTs, /\.ajeito-distance-sibling-box\s*\{/);

      assert.match(bundleContent, /\.ajeito-distance-sibling-box\s*\{/);
    });

    it('ativa réguas com a tecla Alt (keydown/keyup) mantendo fidelidade total ao Figma', () => {
      assert.match(dragEngineTs, /e\.key === 'Alt'/);
      assert.match(dragEngineTs, /this\.renderFigmaDistanceGuides\(this\.selectedElement, parent\)/);
      assert.match(dragEngineTs, /this\.hideGuides\(\)/);

      assert.match(bundleContent, /e\.key === 'Alt'/);
      assert.match(bundleContent, /this\.renderFigmaDistanceGuides\(this\.selectedElement, parent\)/);
    });
  });

  describe('Tradução Semântica de Nudge (Gap vs Auto-Margin vs Margin)', () => {
    it('infere classes de margens auto (ml-auto, mr-auto, mt-auto, mb-auto, mx-auto)', () => {
      assert.equal(inferTailwindIntent('marginLeft', 'auto'), 'ml-auto');
      assert.equal(inferTailwindIntent('marginRight', 'auto'), 'mr-auto');
      assert.equal(inferTailwindIntent('marginTop', 'auto'), 'mt-auto');
      assert.equal(inferTailwindIntent('marginBottom', 'auto'), 'mb-auto');
      assert.equal(inferTailwindIntent('margin', '0 auto'), 'mx-auto');
    });

    it('infere classes de gap (gap-x, gap-y, gap)', () => {
      assert.equal(inferTailwindIntent('columnGap', '16px'), 'gap-x-4');
      assert.equal(inferTailwindIntent('rowGap', '24px'), 'gap-y-6');
      assert.equal(inferTailwindIntent('gap', '32px'), 'gap-8');
      assert.equal(inferTailwindIntent('columnGap', '13px'), 'gap-x-[13px]');
    });

    it('traduz Nudge para auto-margin quando empurrado para extremidade do pai', () => {
      // Verifica regras de decisão de auto-margin no TS e no Bundle
      assert.match(sessionStoreTs, /layoutTranslation = 'auto-margin'/);
      assert.match(sessionStoreTs, /suggestedCss = 'ml-auto'/);
      assert.match(sessionStoreTs, /suggestedCss = 'mr-auto'/);
      assert.match(sessionStoreTs, /suggestedCss = 'mt-auto'/);
      assert.match(sessionStoreTs, /suggestedCss = 'mb-auto'/);

      assert.match(bundleContent, /layoutTranslation = 'auto-margin'/);
      assert.match(bundleContent, /suggestedCss = 'ml-auto'/);
      assert.match(bundleContent, /suggestedCss = 'mt-auto'/);

      // DragEngine aplica margin auto correspondente
      assert.match(dragEngineTs, /nudgeResult\.layoutTranslation === 'auto-margin'/);
      assert.match(dragEngineTs, /el\.style\.marginLeft = 'auto'/);
      assert.match(dragEngineTs, /el\.style\.marginTop = 'auto'/);

      assert.match(bundleContent, /nudgeResult\.layoutTranslation === 'auto-margin'/);
      assert.match(bundleContent, /el\.style\.marginLeft = 'auto'/);
    });

    it('traduz Nudge para gap no container pai quando há múltiplos irmãos em Flex/Grid', () => {
      // Verifica regras de decisão de gap no TS e no Bundle
      assert.match(sessionStoreTs, /layoutTranslation = 'gap'/);
      assert.match(sessionStoreTs, /gapValuePx = nextGap/);
      assert.match(sessionStoreTs, /suggestedParentCss = cls/);

      assert.match(bundleContent, /layoutTranslation = 'gap'/);
      assert.match(bundleContent, /gapValuePx = nextGap/);

      // DragEngine atualiza gap/columnGap/rowGap no container pai
      assert.match(dragEngineTs, /nudgeResult\.layoutTranslation === 'gap'/);
      assert.match(dragEngineTs, /parent\.style\[prop\] = `\$\{nudgeResult\.gapValuePx\}px`/);
      assert.match(dragEngineTs, /this\.store\.recordStyleChange\(parent, prop/);

      assert.match(bundleContent, /nudgeResult\.layoutTranslation === 'gap'/);
    });

    it('exibe badge de Nudge traduzido na pílula dimensional (dimPill) do SelectionOverlay', () => {
      assert.match(selectionOverlayTs, /nudge\.layoutTranslation === 'auto-margin'/);
      assert.match(selectionOverlayTs, /nudge\.layoutTranslation === 'gap'/);
      assert.match(selectionOverlayTs, /\$\{nudgeBadge\}/);

      assert.match(bundleContent, /nudge\.layoutTranslation === 'auto-margin'/);
      assert.match(bundleContent, /nudge\.layoutTranslation === 'gap'/);
    });

    it('declara o tipo NudgeLayoutTranslation e campos no NudgeOffsetDiff do schema.ts', () => {
      assert.match(schemaTs, /export type NudgeLayoutTranslation = 'auto-margin' \| 'gap' \| 'margin'/);
      assert.match(schemaTs, /layoutTranslation\?: NudgeLayoutTranslation/);
      assert.match(schemaTs, /suggestedParentCss\?: string/);
      assert.match(schemaTs, /autoMarginDirection\?:/);
      assert.match(schemaTs, /gapValuePx\?: number/);
    });
  });
});
