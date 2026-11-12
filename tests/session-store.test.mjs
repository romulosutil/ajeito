import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

// Extrai SessionStore e métodos de contraste do bundle
const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\(cssProperty, value(?:,\s*stateTarget[^)]*)?\) \{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([^)]*\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget)')}; return inferTailwindIntent;`
)();

const isNonGridMatch = bundleContent.match(/static isNonGridPixelValue\(val\) \{[\s\S]*?\n    \}/);
const isNonGridPixelValue = new Function(
  `${isNonGridMatch[0].replace('static isNonGridPixelValue', 'function isNonGridPixelValue')}; return isNonGridPixelValue;`
)();

const parseCssColorMatch = bundleContent.match(/static parseCssColorToRgb\(cssColor, ignoreTransparent = false\) \{[\s\S]*?\n    \}/);
const parseCssColorToRgb = new Function(
  `${parseCssColorMatch[0].replace('static parseCssColorToRgb', 'function parseCssColorToRgb')}; return parseCssColorToRgb;`
)();

const rgbToHexMatch = bundleContent.match(/static rgbToHex\(r, g, b\) \{[\s\S]*?\n    \}/);
const rgbToHex = new Function(
  `${rgbToHexMatch[0].replace('static rgbToHex', 'function rgbToHex')}; return rgbToHex;`
)();

const relativeLuminanceMatch = bundleContent.match(/static relativeLuminance\(r, g, b\) \{[\s\S]*?\n    \}/);
const relativeLuminance = new Function(
  `${relativeLuminanceMatch[0].replace('static relativeLuminance', 'function relativeLuminance')}; return relativeLuminance;`
)();

function computeContrast(fgRgb, bgRgb, isLargeText = false) {
  const lum1 = relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);
  const lum2 = relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;

  let wcagLevel = 'FAIL';
  if (ratio >= 7.0) wcagLevel = 'AAA';
  else if (ratio >= 4.5) wcagLevel = 'AA';
  else if (ratio >= 3.0 && isLargeText) wcagLevel = 'AA-Large';

  return { contrastRatio: ratio, wcagLevel };
}

describe('Session Store & WCAG Calculation Engine', () => {
  describe('Grid 4pt/8pt vs Medidas Arbitrárias (isNonGridPixelValue)', () => {
    it('reconhece múltiplos de 4 como parte do Grid padrão', () => {
      assert.equal(isNonGridPixelValue('0px'), false);
      assert.equal(isNonGridPixelValue('4px'), false);
      assert.equal(isNonGridPixelValue('8px'), false);
      assert.equal(isNonGridPixelValue('16px'), false);
      assert.equal(isNonGridPixelValue('24px'), false);
      assert.equal(isNonGridPixelValue('32px'), false);
    });

    it('identifica valores quebrados fora do grid', () => {
      assert.equal(isNonGridPixelValue('13px'), true);
      assert.equal(isNonGridPixelValue('17px'), true);
      assert.equal(isNonGridPixelValue('23px'), true);
      assert.equal(isNonGridPixelValue('35px'), true);
    });
  });

  describe('Heurística de Tailwind Intent (inferTailwindIntent)', () => {
    it('infere classes utilitárias de padding e margin', () => {
      assert.equal(inferTailwindIntent('padding', '16px'), 'p-4');
      assert.equal(inferTailwindIntent('padding', '24px'), 'p-6');
      assert.equal(inferTailwindIntent('paddingTop', '8px'), 'pt-2');
      assert.equal(inferTailwindIntent('padding', '13px'), 'p-[13px]');
      assert.equal(inferTailwindIntent('marginTop', '12px'), 'mt-3');
    });

    it('infere classes de border radius com tokens semânticos e arbitrários', () => {
      assert.equal(inferTailwindIntent('borderRadius', '0px'), 'rounded-none');
      assert.equal(inferTailwindIntent('borderRadius', '8px'), 'rounded-lg');
      assert.equal(inferTailwindIntent('borderRadius', '16px'), 'rounded-2xl');
      assert.equal(inferTailwindIntent('borderRadius', '9999px'), 'rounded-full');
      assert.equal(inferTailwindIntent('borderRadius', '14px'), 'rounded-[14px]');
    });

    it('infere classes de cores Tailwind', () => {
      assert.equal(inferTailwindIntent('backgroundColor', '#ffffff'), 'bg-white');
      assert.equal(inferTailwindIntent('backgroundColor', '#000000'), 'bg-black');
      assert.equal(inferTailwindIntent('backgroundColor', '#0f172a'), 'bg-[#0f172a]');
      assert.equal(inferTailwindIntent('color', '#ffffff'), 'text-white');
      assert.equal(inferTailwindIntent('color', '#000000'), 'text-black');
    });
  });

  describe('Cálculo de Luminância e Contraste WCAG 2.1', () => {
    it('converte cores hex e rgb para tuplas [R, G, B]', () => {
      assert.deepEqual(parseCssColorToRgb('#ffffff'), [255, 255, 255]);
      assert.deepEqual(parseCssColorToRgb('#000000'), [0, 0, 0]);
      assert.deepEqual(parseCssColorToRgb('rgb(15, 23, 42)'), [15, 23, 42]);
      assert.deepEqual(parseCssColorToRgb('rgba(255, 0, 0, 1)'), [255, 0, 0]);
      assert.equal(rgbToHex(255, 255, 255), '#ffffff');
      assert.equal(rgbToHex(15, 23, 42), '#0f172a');
    });

    it('calcula WCAG AAA para preto sobre branco (21:1)', () => {
      const res = computeContrast([0, 0, 0], [255, 255, 255]);
      assert.equal(res.contrastRatio, 21);
      assert.equal(res.wcagLevel, 'AAA');
    });

    it('calcula WCAG AA para contraste padrão (ex: azul escuro sobre branco)', () => {
      const res = computeContrast([37, 99, 235], [255, 255, 255]); // #2563eb
      assert.ok(res.contrastRatio >= 4.5);
      assert.equal(res.wcagLevel, 'AA');
    });

    it('identifica falha WCAG FAIL para contraste insuficiente (ex: amarelo claro sobre branco)', () => {
      const res = computeContrast([251, 191, 36], [255, 255, 255]); // #fbbf24
      assert.ok(res.contrastRatio < 3.0);
      assert.equal(res.wcagLevel, 'FAIL');
    });
  });
});
