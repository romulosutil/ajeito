import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPureModule } from './helpers/ts-modules.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

// Extrai SessionStore e métodos de contraste do bundle
const inferTailwindMatch = bundleContent.match(/static inferTailwindIntent\([\s\S]*?\)\s*\{[\s\S]*?\n    \}/);
const inferTailwindIntent = new Function(
  `${inferTailwindMatch[0].replace(/static inferTailwindIntent\([\s\S]*?\)/, 'function inferTailwindIntent(cssProperty, value, stateTarget, options = {})')}; return inferTailwindIntent;`
)();

const isNonGridMatch = bundleContent.match(/static isNonGridPixelValue\s*\([^)]*\)\s*\{[\s\S]*?\n\s*\}/);
const isNonGridPixelValue = new Function(
  `${isNonGridMatch[0].replace(/static isNonGridPixelValue\s*\([^)]*\)/, 'function isNonGridPixelValue(val)')}; return isNonGridPixelValue;`
)();

// parseCssColorToRgb vive no módulo puro tailwind-colors.ts (o método estático do SessionStore só delega)
const { parseCssColorToRgb } = await loadPureModule('src-canvas/core/tailwind-colors.ts');

const rgbToHexMatch = bundleContent.match(/static rgbToHex\([^)]*\)\s*\{[\s\S]*?\n    \}/);
const rgbToHex = new Function(
  `${rgbToHexMatch[0].replace(/static rgbToHex\([^)]*\)/, 'function rgbToHex(r, g, b)')}; return rgbToHex;`
)();

const relativeLuminanceMatch = bundleContent.match(/static relativeLuminance\([^)]*\)\s*\{[\s\S]*?\n    \}/);
const relativeLuminance = new Function(
  `${relativeLuminanceMatch[0].replace(/static relativeLuminance\([^)]*\)/, 'function relativeLuminance(r, g, b)')}; return relativeLuminance;`
)();

const rgbToHslMatch = bundleContent.match(/static rgbToHsl\([^)]*\)\s*\{[\s\S]*?\n    \}/);
const rgbToHsl = new Function(
  `${rgbToHslMatch[0].replace(/static rgbToHsl\([^)]*\)/, 'function rgbToHsl(r, g, b)')}; return rgbToHsl;`
)();

const hslToRgbMatch = bundleContent.match(/static hslToRgb\([^)]*\)\s*\{[\s\S]*?\n    \}/);
const hslToRgb = new Function(
  `${hslToRgbMatch[0].replace(/static hslToRgb\([^)]*\)/, 'function hslToRgb(h, s, l)')}; return hslToRgb;`
)();

const extractColorsMatch = bundleContent.match(/static extractColorsFromCssString\([^)]*\)\s*\{[\s\S]*?\n    \}/);
const extractColorsFromCssString = new Function(
  'SessionStoreContrast',
  `${extractColorsMatch[0].replace(/static extractColorsFromCssString\([^)]*\)/, 'function extractColorsFromCssString(cssStr, backdrop)')}; return extractColorsFromCssString;`
)({ parseCssColorToRgb });

const calcAutoFixMatch = bundleContent.match(/static calculateAutoFixColor\([^)]*\) \{[\s\S]*?\n    \}/);
const calculateAutoFixColor = new Function(
  'SessionStoreContrast',
  `${calcAutoFixMatch[0].replace(/static calculateAutoFixColor\([^)]*\)/, 'function calculateAutoFixColor(fgHex, backgroundHexes, targetRatio = 4.5, isLargeText = false)')}; return calculateAutoFixColor;`
)({ parseCssColorToRgb, rgbToHex, relativeLuminance, rgbToHsl, hslToRgb });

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

    it('infere classes de cantos individuais desacoplados e guarda de overflow', () => {
      assert.equal(inferTailwindIntent('borderTopLeftRadius', '8px'), 'rounded-tl-lg');
      assert.equal(inferTailwindIntent('borderTopRightRadius', '0px'), 'rounded-tr-none');
      assert.equal(inferTailwindIntent('borderBottomRightRadius', '16px'), 'rounded-br-2xl');
      assert.equal(inferTailwindIntent('borderBottomLeftRadius', '4px'), 'rounded-bl');
      assert.equal(inferTailwindIntent('borderTopLeftRadius', '13px'), 'rounded-tl-[13px]');
      assert.equal(inferTailwindIntent('overflow', 'hidden'), 'overflow-hidden');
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

  describe('Botão de Auto-correção para 4.5:1 (WCAG AA)', () => {
    it('auto-corrige cor amarela (#fbbf24) sobre branco escurecendo até atingir >= 4.5:1', () => {
      const fix = calculateAutoFixColor('#fbbf24', '#ffffff', 4.5);
      assert.ok(fix.achievedRatio >= 4.5, `Esperado >= 4.5:1, obtido ${fix.achievedRatio}`);
      assert.equal(fix.targetRatio, 4.5);
      // Confirma que a cor ajustada é um tom âmbar/dourado escurecido
      assert.match(fix.autoFixHex, /^#[0-9a-f]{6}$/i);
      const fixedRgb = parseCssColorToRgb(fix.autoFixHex);
      const contrast = computeContrast(fixedRgb, [255, 255, 255]);
      assert.ok(contrast.contrastRatio >= 4.5);
      assert.equal(contrast.wcagLevel, 'AA');
    });

    it('auto-corrige azul claro (#93c5fd) sobre branco preservando o matiz azul', () => {
      const fix = calculateAutoFixColor('#93c5fd', '#ffffff', 4.5);
      assert.ok(fix.achievedRatio >= 4.5);
      const origHsl = rgbToHsl(...parseCssColorToRgb('#93c5fd'));
      const fixedHsl = rgbToHsl(...parseCssColorToRgb(fix.autoFixHex));
      // Matiz (Hue) azul é rigorosamente mantido (+/- 10 graus)
      assert.ok(Math.abs(origHsl[0] - fixedHsl[0]) <= 10, 'Matiz azul original deve ser preservado');
    });

    it('auto-corrige texto escuro (#334155) sobre fundo escuro (#0f172a) clareando até >= 4.5:1', () => {
      const fix = calculateAutoFixColor('#334155', '#0f172a', 4.5);
      assert.ok(fix.achievedRatio >= 4.5, `Esperado >= 4.5:1, obtido ${fix.achievedRatio}`);
      const fixedRgb = parseCssColorToRgb(fix.autoFixHex);
      const contrast = computeContrast(fixedRgb, [15, 23, 42]);
      assert.ok(contrast.contrastRatio >= 4.5);
    });

    it('mantém inalterada cor que já atinge o contraste exigido (idempotência)', () => {
      const fix = calculateAutoFixColor('#000000', '#ffffff', 4.5);
      assert.equal(fix.autoFixHex.toLowerCase(), '#000000');
      assert.equal(fix.achievedRatio, 21);
    });

    it('garante conformidade sobre múltiplos fundos considerando o pior caso', () => {
      // Lista de fundos amostrados: um escuro (#1e293b) e um médio (#64748b)
      const sampledBgs = ['#1e293b', '#64748b'];
      const fix = calculateAutoFixColor('#334155', sampledBgs, 4.5);
      assert.ok(fix.achievedRatio >= 4.5);
      // Verifica contra cada fundo individualmente
      for (const bg of sampledBgs) {
        const bgRgb = parseCssColorToRgb(bg);
        const fixedRgb = parseCssColorToRgb(fix.autoFixHex);
        const c = computeContrast(fixedRgb, bgRgb);
        assert.ok(c.contrastRatio >= 4.5, `Falha no fundo ${bg}: ratio ${c.contrastRatio}`);
      }
    });
  });

  describe('Amostragem de Gradientes e Imagens na Auditoria WCAG 2.1', () => {
    it('extrai paradas de cores e interpola pontos médios de linear-gradient', () => {
      const grad = 'linear-gradient(135deg, rgb(15, 23, 42) 0%, rgb(59, 130, 246) 100%)';
      const colors = extractColorsFromCssString(grad);
      assert.ok(colors.length >= 3, 'Deve conter início, ponto médio interpolado e fim');
      assert.deepEqual(colors[0], [15, 23, 42]);
      assert.deepEqual(colors[colors.length - 1], [59, 130, 246]);
      // Ponto médio interpolado (~ [37, 77, 144])
      assert.equal(colors[1][0], 37);
      assert.equal(colors[1][1], 77);
      assert.equal(colors[1][2], 144);
    });

    it('extrai cores com notações hexadecimais de radial-gradient', () => {
      const grad = 'radial-gradient(circle, #f8fafc, #1e293b 80%, #0f172a)';
      const colors = extractColorsFromCssString(grad);
      assert.ok(colors.length >= 5, 'Deve conter paradas e interpolações intermediárias');
      assert.deepEqual(colors[0], [248, 250, 252]);
    });

    it('identifica contraste crítico no pior ponto de um gradiente e auto-corrige para >= 4.5:1', () => {
      // Gradiente de #ffffff (branco) até #94a3b8 (slate-400)
      const gradStr = 'linear-gradient(to right, #ffffff, #94a3b8)';
      const points = extractColorsFromCssString(gradStr);
      const textRgb = [226, 232, 240]; // #e2e8f0 (cinza claro)

      let minRatio = Infinity;
      let worstPoint = null;
      for (const pt of points) {
        const c = computeContrast(textRgb, pt);
        if (c.contrastRatio < minRatio) {
          minRatio = c.contrastRatio;
          worstPoint = pt;
        }
      }
      assert.ok(minRatio < 4.5, 'Pior ponto do gradiente deve reportar falha de contraste');
      assert.ok(points.length >= 3);

      // Auto-fix deve corrigir para atingir >= 4.5:1 contra TODOS os pontos do gradiente
      const hexPoints = points.map((p) => rgbToHex(...p));
      const autoFix = calculateAutoFixColor('#e2e8f0', hexPoints, 4.5);
      assert.ok(autoFix.achievedRatio >= 4.5, `Auto-fix deve satisfazer >= 4.5 em todo o gradiente (obtido ${autoFix.achievedRatio})`);
      for (const pt of points) {
        const c = computeContrast(parseCssColorToRgb(autoFix.autoFixHex), pt);
        assert.ok(c.contrastRatio >= 4.5, `Ponto ${rgbToHex(...pt)} deve atingir >= 4.5 (obtido ${c.contrastRatio})`);
      }
    });

    it('detecta tokens de imagens e gradientes no schema e código do bundle', () => {
      assert.match(bundleContent, /backgroundType:\s*sampling\.backgroundType/);
      assert.match(bundleContent, /sampledBackgrounds:\s*sampling\.sampledBackgrounds/);
      assert.match(bundleContent, /minContrastRatio:\s*reportedMin/);
      assert.match(bundleContent, /worstBackgroundHex:\s*worstBgHex/);
      assert.match(bundleContent, /autoFixHex:\s*autoFixResult\.autoFixHex/);
      assert.match(bundleContent, /canAutoFix:\s*minRatio < 4\.5/);
    });
  });

  describe('Integração UI Shadow DOM e Floating HUD (Auto-Fix & Amostragem)', () => {
    const shadowHostTs = readShadowHostSource();
    const floatingHudTs = readFloatingHudSource();

    it('Shadow DOM possui estilos para botão de auto-correção e badge de tipo de fundo', () => {
      assert.match(shadowHostTs, /\.ajeito-btn-autofix\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-wcag-type-tag\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-chip-btn--autofix\s*\{/);

      assert.match(bundleContent, /\.ajeito-btn-autofix\s*\{/);
      assert.match(bundleContent, /\.ajeito-wcag-type-tag\s*\{/);
      assert.match(bundleContent, /\.ajeito-chip-btn--autofix\s*\{/);
    });

    it('Floating HUD possui botões de auto-correção e listeners no TS e no Bundle', () => {
      assert.match(floatingHudTs, /id="ajeito-action-autofix-contrast"/);
      assert.match(floatingHudTs, /id="ajeito-btn-autofix-color"/);
      assert.match(floatingHudTs, /actionType:\s*'wcag-autofix'/);

      assert.match(bundleContent, /id="ajeito-action-autofix-contrast"/);
      assert.match(bundleContent, /id="ajeito-btn-autofix-color"/);
      assert.match(bundleContent, /actionType:\s*'wcag-autofix'/);
    });

    it('biblioteca AjeitoIcons possui o ícone image para amostragem visual', () => {
      const iconsTs = fs.readFileSync('src-canvas/ui/icons.ts', 'utf8');
      assert.match(iconsTs, /image\(size\s*=\s*14\)/);
      assert.match(bundleContent, /image\(size\s*=\s*14\)/);
    });
  });
});
