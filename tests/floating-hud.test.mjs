import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = fs.readFileSync('src-canvas/ui/shadow-host.ts', 'utf8');
const floatingHudTs = fs.readFileSync('src-canvas/ui/floating-hud.ts', 'utf8');
const iconsTs = fs.readFileSync('src-canvas/ui/icons.ts', 'utf8');

describe('Floating HUD Layout & Styling (Regressão Bug HUD Horizontal Overflow)', () => {
  it('garante que .ajeito-hud força coluna vertical estrita via flex-direction: column !important', () => {
    // No Shadow DOM stylesheet do bundle e do TypeScript source
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*flex-direction:\s*column\s*!important/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*flex-direction:\s*column\s*!important/);
  });

  it('garante dimensões delimitadas e scroll vertical para .ajeito-hud', () => {
    // Largura 320px, max-width 320px, scroll vertical e overflow horizontal escondido
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*width:\s*320px/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*max-width:\s*320px/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*max-height:\s*calc\(100vh - 40px\)/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*overflow-y:\s*auto/);
    assert.match(bundleContent, /\.ajeito-hud\s*\{[^}]*overflow-x:\s*hidden/);

    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*width:\s*320px/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*max-width:\s*320px/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*max-height:\s*calc\(100vh - 40px\)/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*overflow-y:\s*auto/);
    assert.match(shadowHostTs, /\.ajeito-hud\s*\{[^}]*overflow-x:\s*hidden/);
  });

  it('garante que FloatingHUD define inline flexDirection = "column" ao exibir', () => {
    // floating-hud.ts
    assert.match(floatingHudTs, /this\.hudEl\.style\.flexDirection\s*=\s*'column'/);
    // ajeito-canvas.js
    assert.match(bundleContent, /this\.hudEl\.style\.flexDirection\s*=\s*'column'/);
  });

  it('garante que .ajeito-section possui largura total e flex-shrink: 0', () => {
    assert.match(bundleContent, /\.ajeito-section\s*\{[^}]*width:\s*100%/);
    assert.match(bundleContent, /\.ajeito-section\s*\{[^}]*flex-shrink:\s*0/);
    assert.match(shadowHostTs, /\.ajeito-section\s*\{[^}]*width:\s*100%/);
    assert.match(shadowHostTs, /\.ajeito-section\s*\{[^}]*flex-shrink:\s*0/);
  });

  it('garante que positionNearElement calcula com largura do HUD em 320px', () => {
    assert.match(floatingHudTs, /const hudWidth = 320;/);
    assert.match(bundleContent, /const hudWidth = 320;/);
  });

  it('permite arrastar continuamente no seletor de cor sem recriar o DOM (Regressão Color Drag)', () => {
    // Verifica que bgInput escuta 'input' e 'change' sem chamar renderContent()
    assert.match(floatingHudTs, /bgInput\?\.addEventListener\('input',\s*handleBgColorChange\)/);
    assert.match(floatingHudTs, /bgInput\?\.addEventListener\('change',\s*handleBgColorChange\)/);
    assert.match(floatingHudTs, /fgInput\?\.addEventListener\('input',\s*handleFgColorChange\)/);
    assert.match(floatingHudTs, /fgInput\?\.addEventListener\('change',\s*handleFgColorChange\)/);

    // No bundle compilado
    assert.match(bundleContent, /bgInput\??\.addEventListener\('input',\s*handleBgColorChange\)/);
    assert.match(bundleContent, /bgInput\??\.addEventListener\('change',\s*handleBgColorChange\)/);
    assert.match(bundleContent, /fgInput\??\.addEventListener\('input',\s*handleFgColorChange\)/);
    assert.match(bundleContent, /fgInput\??\.addEventListener\('change',\s*handleFgColorChange\)/);

    // Garante que updateWCAGBadge atualiza a pílula de contraste no lugar sem reconstruir o innerHTML
    assert.match(floatingHudTs, /const updateWCAGBadge\s*=/);
    assert.match(bundleContent, /const updateWCAGBadge\s*=/);
  });

  it('estiliza os seletores nativos de cor com webkit swatches arredondados', () => {
    assert.match(shadowHostTs, /\.ajeito-color-input::-webkit-color-swatch-wrapper/);
    assert.match(shadowHostTs, /\.ajeito-color-input::-webkit-color-swatch/);
    assert.match(bundleContent, /\.ajeito-color-input::-webkit-color-swatch-wrapper/);
    assert.match(bundleContent, /\.ajeito-color-input::-webkit-color-swatch/);
  });
});

describe('Floating HUD Accordions (Figma UI3 Collapsible Sections)', () => {
  it('1. Garante a existência dos ícones vetoriais chevronDown(12) e chevronRight(12) em icons.ts e no bundle', () => {
    assert.match(iconsTs, /chevronDown\(size\s*=\s*12\)/);
    assert.match(iconsTs, /chevronRight\(size\s*=\s*12\)/);
    assert.match(bundleContent, /chevronDown/);
    assert.match(bundleContent, /chevronRight/);
  });

  it('2. Agrupa as 6 seções em accordions identificados (colors, typography, borders, spacing, motion, disabled)', () => {
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]colors['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]typography['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]borders['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]spacing['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]disabled['"]/);
    assert.match(floatingHudTs, /renderAccordionSection\(\s*['"]motion['"]/);

    assert.match(bundleContent, /renderAccordionSection\(\s*['"]colors['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]typography['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]borders['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]spacing['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]disabled['"]/);
    assert.match(bundleContent, /renderAccordionSection\(\s*['"]motion['"]/);
    assert.match(bundleContent, /data-accordion-id=/);
  });

  it('3. Cada accordion renderiza .ajeito-accordion-header com chevron rotacionável, título e badge', () => {
    assert.match(floatingHudTs, /class="[^"]*ajeito-accordion-header/);
    assert.match(floatingHudTs, /class="ajeito-accordion-title"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-chevron"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-status"/);
    assert.match(floatingHudTs, /class="ajeito-accordion-body"/);

    assert.match(bundleContent, /ajeito-accordion-header/);
    assert.match(bundleContent, /ajeito-accordion-title/);
    assert.match(bundleContent, /ajeito-accordion-chevron/);
    assert.match(bundleContent, /ajeito-accordion-status/);
    assert.match(bundleContent, /ajeito-accordion-body/);
  });

  it('4. FloatingHUD mantém o estado openSections (Set<string>) para persistência durante a sessão', () => {
    assert.match(floatingHudTs, /openSections:\s*Set<string>\s*=\s*new\s*Set<string>/);
    assert.match(floatingHudTs, /this\.openSections\.has\(/);
    assert.match(floatingHudTs, /this\.openSections\.add\(/);
    assert.match(floatingHudTs, /this\.openSections\.delete\(/);

    assert.match(bundleContent, /openSections/);
  });

  it('5. Acessibilidade e Teclado: headers com role="button", tabindex="0", aria-expanded e teclas Enter/Espaço', () => {
    assert.match(floatingHudTs, /role="button"/);
    assert.match(floatingHudTs, /tabindex="0"/);
    assert.match(floatingHudTs, /aria-expanded=/);
    assert.match(floatingHudTs, /e\.key\s*===\s*'Enter'\s*\|\|\s*e\.key\s*===\s*'\s*'/);

    assert.match(bundleContent, /role="button"/);
    assert.match(bundleContent, /tabindex="0"/);
    assert.match(bundleContent, /aria-expanded/);
  });

  it('6. Estilização no Shadow DOM com Figma UI3: hover sutil, divisórias sutis de 1px e rotação suave do chevron', () => {
    // Header com pointer, padding 6px 8px e hover sutil rgba(255, 255, 255, 0.04)
    assert.match(shadowHostTs, /\.ajeito-accordion-header\s*\{[^}]*cursor:\s*pointer/);
    assert.match(shadowHostTs, /\.ajeito-accordion-header\s*\{[^}]*padding:\s*6px 8px/);
    assert.match(shadowHostTs, /\.ajeito-accordion-header:hover\s*\{[^}]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.04\)/);

    // Divisórias sutis de 1px border-top
    assert.match(shadowHostTs, /\.ajeito-accordion-item\s*\{[^}]*border-top:\s*1px solid rgba\(255,\s*255,\s*255,\s*0\.06\)/);

    // Chevron rotacionável 0deg -> 90deg
    assert.match(shadowHostTs, /\.ajeito-accordion-chevron\s*\{[^}]*transform:\s*rotate\(0deg\)/);
    assert.match(shadowHostTs, /\.ajeito-accordion-item--open \.ajeito-accordion-chevron\s*\{[^}]*transform:\s*rotate\(90deg\)/);

    // Também presente no bundle compilado
    assert.match(bundleContent, /\.ajeito-accordion-header\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-item\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-chevron\s*\{/);
    assert.match(bundleContent, /\.ajeito-accordion-item--open \.ajeito-accordion-chevron\s*\{/);
  });
});
