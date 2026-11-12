import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = fs.readFileSync('src-canvas/ui/shadow-host.ts', 'utf8');
const floatingHudTs = fs.readFileSync('src-canvas/ui/floating-hud.ts', 'utf8');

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
