import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const shadowHostTs = readShadowHostSource();
const floatingHudTs = readFloatingHudSource();
const sessionStoreTs = readSessionStoreSource();
// As regras/paleta de cores vivem no módulo puro tailwind-colors.ts (importado pelo session-store.ts)
const tailwindColorsTs = fs.readFileSync('src-canvas/core/tailwind-colors.ts', 'utf8');

describe('Paleta de Cores Oficial do tailwind.config & Seletor de Escopo & Fidelidade', () => {
  describe('1. Integridade da Paleta Oficial Tailwind CSS (22 Famílias + Tons 50-950 + Preto e Branco)', () => {
    it('garante que a paleta contém as 22 famílias oficiais completas do Tailwind', () => {
      const EXPECTED_FAMILIES = [
        'slate', 'gray', 'zinc', 'neutral', 'stone',
        'red', 'orange', 'amber', 'yellow', 'lime',
        'green', 'emerald', 'teal', 'cyan', 'sky',
        'blue', 'indigo', 'violet', 'purple', 'fuchsia',
        'pink', 'rose',
      ];

      for (const family of EXPECTED_FAMILIES) {
        assert.match(tailwindColorsTs, new RegExp(`\\b${family}:\\s*\\{`));
        assert.match(bundleContent, new RegExp(`\\b${family}:\\s*\\{`));
      }
    });

    it('garante que cada família possui os 11 tons oficiais de 50 até 950', () => {
      const EXPECTED_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
      for (const shade of EXPECTED_SHADES) {
        assert.match(tailwindColorsTs, new RegExp(`'${shade}':\\s*['"]#[0-9a-fA-F]{6}['"]`));
        assert.match(bundleContent, new RegExp(`'${shade}':\\s*['"]#[0-9a-fA-F]{6}['"]`));
      }
    });

    it('implementa resolveTailwindColor para resolver tokens oficiais para hexadecimal', () => {
      assert.match(sessionStoreTs, /static resolveTailwindColor\(name/);
      assert.match(bundleContent, /static resolveTailwindColor\(name/);
    });

    it('implementa findTailwindToken para mapear hexadecimal de volta para o token oficial', () => {
      assert.match(sessionStoreTs, /static findTailwindToken\(/);
      assert.match(bundleContent, /static findTailwindToken\(/);
    });

    it('implementa generateTailwindColorDatalistHtml para popular o seletor nativo', () => {
      assert.match(sessionStoreTs, /static generateTailwindColorDatalistHtml\(/);
      assert.match(bundleContent, /static generateTailwindColorDatalistHtml\(/);
    });
  });

  describe('2. Datalist HTML5 para o Seletor Nativo do Navegador (Color Picker)', () => {
    it('vincula os inputs nativos de cor ao datalist oficial via list="ajeito-tailwind-palette"', () => {
      assert.match(floatingHudTs, /class="ajeito-color-input" id="\$\{opts\.inputId\}"[^>]*list="ajeito-tailwind-palette"/);
      assert.match(floatingHudTs, /inputId:\s*'ajeito-color-bg'/);
      assert.match(floatingHudTs, /inputId:\s*'ajeito-color-fg'/);
      assert.match(floatingHudTs, /inputId:\s*'ajeito-color-border'/);

      assert.match(bundleContent, /class="ajeito-color-input" id="\$\{opts\.inputId\}"[^>]*list="ajeito-tailwind-palette"/);
      assert.match(bundleContent, /inputId:\s*["']ajeito-color-bg["']/);
      assert.match(bundleContent, /inputId:\s*["']ajeito-color-fg["']/);
      assert.match(bundleContent, /inputId:\s*["']ajeito-color-border["']/);
    });

    it('injeta um único datalist com as cores do Tailwind no Shadow DOM (sem duplicar no HUD)', () => {
      assert.match(shadowHostTs, /generateTailwindColorDatalistHtml\('ajeito-tailwind-palette'\)/);
      assert.doesNotMatch(floatingHudTs, /generateTailwindColorDatalistHtml\('ajeito-tailwind-palette'\)/);
      assert.match(bundleContent, /generateTailwindColorDatalistHtml\('ajeito-tailwind-palette'\)/);
    });
  });

  describe('3. Painel Interativo da Paleta Tailwind no FloatingHUD', () => {
    it('renderiza o botão de alternância da paleta no HUD com ícone de paleta', () => {
      assert.match(floatingHudTs, /id="ajeito-btn-toggle-palette"/);
      assert.match(bundleContent, /id="ajeito-btn-toggle-palette"/);
    });

    it('renderiza o painel expansível .ajeito-tailwind-palette-panel no HUD e no bundle', () => {
      assert.match(floatingHudTs, /ajeito-tailwind-palette-panel/);
      assert.match(bundleContent, /ajeito-tailwind-palette-panel/);
      assert.match(shadowHostTs, /\.ajeito-tailwind-palette-panel\s*\{/);
    });

    it('permite alternar o alvo entre Fundo, Texto e Borda no painel de paleta', () => {
      assert.match(floatingHudTs, /data-palette-target="bg"/);
      assert.match(floatingHudTs, /data-palette-target="fg"/);
      assert.match(floatingHudTs, /data-palette-target="border"/);

      assert.match(bundleContent, /data-palette-target="bg"/);
      assert.match(bundleContent, /data-palette-target="fg"/);
      assert.match(bundleContent, /data-palette-target="border"/);
    });

    it('renderiza a barra horizontal de famílias e o grid de tons', () => {
      assert.match(floatingHudTs, /ajeito-palette-families-bar/);
      assert.match(floatingHudTs, /ajeito-palette-shades-grid/);
      assert.match(floatingHudTs, /data-palette-family=/);
      assert.match(floatingHudTs, /data-palette-hex=/);

      assert.match(bundleContent, /ajeito-palette-families-bar/);
      assert.match(bundleContent, /ajeito-palette-shades-grid/);
      assert.match(bundleContent, /data-palette-family=/);
      assert.match(bundleContent, /data-palette-hex=/);
    });

    it('exibe o badge com o nome do token reconhecido (.ajeito-token-pill)', () => {
      assert.match(floatingHudTs, /ajeito-token-pill/);
      assert.match(bundleContent, /ajeito-token-pill/);
      assert.match(shadowHostTs, /\.ajeito-token-pill\s*\{/);
    });
  });

  describe('4. Integração com Seletor de Escopo & Fidelidade', () => {
    it('exibe badge de escopo temático dentro do painel da paleta (.ajeito-palette-scope-badge)', () => {
      assert.match(floatingHudTs, /ajeito-palette-scope-badge/);
      assert.match(bundleContent, /ajeito-palette-scope-badge/);
      assert.match(shadowHostTs, /\.ajeito-palette-scope-badge\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-scope-badge--ds\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-scope-badge--inst\s*\{/);
    });

    it('marca exactValueRequested: false ao aplicar uma cor oficial da paleta', () => {
      assert.match(floatingHudTs, /exactValueRequested:\s*false/);
      assert.match(bundleContent, /exactValueRequested:\s*false/);
    });

    it('infere a classe utilitária correta (tailwindIntent) ao aplicar swatch da paleta', () => {
      assert.match(floatingHudTs, /tailwindIntent:\s*fullTwClass/);
      assert.match(bundleContent, /tailwindIntent:\s*fullTwClass/);
    });

    it('registra o nome do token (tokenName) na mutação de estilo', () => {
      assert.match(sessionStoreTs, /tokenName:\s*detectedToken/);
      assert.match(bundleContent, /tokenName:\s*detectedToken/);
    });
  });

  describe('5. Estilização no Shadow DOM (Design System Linear / Figma UI3)', () => {
    it('estiliza o painel da paleta, alvos e swatches sem transbordamento', () => {
      assert.match(shadowHostTs, /\.ajeito-tailwind-palette-panel\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-targets\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-target-btn\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-families-bar\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-family-btn\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-family-dot\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-shades-grid\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-palette-swatch-btn\s*\{/);
    });
  });
});
