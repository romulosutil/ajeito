import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const dragEngineTs = fs.readFileSync('src-canvas/ui/drag-engine.ts', 'utf8');
const shadowHostTs = fs.readFileSync('src-canvas/ui/shadow-host.ts', 'utf8');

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
});
