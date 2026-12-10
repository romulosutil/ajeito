import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHADOW_HOST_DIR = path.join(ROOT, 'src-canvas', 'ui', 'shadow-host');
const BUNDLE_PATH = path.join(ROOT, 'scripts', 'ajeito-canvas.js');

function readStyle(name) {
  return fs.readFileSync(path.join(SHADOW_HOST_DIR, name), 'utf8');
}

function relativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((offset) => {
    const channel = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const [lighter, darker] = lumA > lumB ? [lumA, lumB] : [lumB, lumA];
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Tokens de borda WCAG 2.2 e estados globais ARIA', () => {
  const stylesBase = readStyle('styles-base.ts');
  const stylesOverlays = readStyle('styles-overlays-hud.ts');
  const stylesAccordions = readStyle('styles-accordions-palette.ts');
  const stylesDevmode = readStyle('styles-devmode-toolbar-toasts.ts');
  const stylesCanvasTools = readStyle('styles-canvas-tools.ts');
  const bundle = fs.readFileSync(BUNDLE_PATH, 'utf8');

  it('define tokens compartilhados com contraste WCAG 2.2 AA (>= 3:1 não-textual e >= 4.5:1 textual)', () => {
    assert.match(stylesBase, /--ajeito-border-control:\s*#767676;/);
    assert.match(stylesBase, /--ajeito-border-active:\s*#94a3b8;/);
    assert.match(stylesBase, /--ajeito-bg-toggle-pressed:\s*#1e3a8a;/);
    assert.match(stylesBase, /--ajeito-text-active:\s*#f8fafc;/);
    assert.match(stylesBase, /--ajeito-border-subtle:\s*rgba\(255,\s*255,\s*255,\s*0\.08\);/);

    // SC 1.4.11 Non-text Contrast (>= 3.0:1)
    assert.ok(contrastRatio('#767676', '#1e1e1e') >= 3.6);
    assert.ok(contrastRatio('#767676', '#2a2a2a') >= 3.1);
    assert.ok(contrastRatio('#767676', '#2b2b2b') >= 3.1);
    assert.ok(contrastRatio('#94a3b8', '#2a2a2a') >= 5.5);
    assert.ok(contrastRatio('#94a3b8', '#3a3a3a') >= 4.4);
    assert.ok(contrastRatio('#60a5fa', '#1e1e1e') >= 6.5);
    assert.ok(contrastRatio('#60a5fa', '#1e3a8a') >= 4.0);

    // SC 1.4.3 Contrast (Minimum) (>= 4.5:1)
    assert.ok(contrastRatio('#f8fafc', '#3a3a3a') >= 10.8);
    assert.ok(contrastRatio('#ffffff', '#1e3a8a') >= 10.3);
  });

  it('aplica border: 1px solid var(--ajeito-border-control) aos primitivos interativos sem foco', () => {
    assert.match(stylesBase, /\.ajeito-btn\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesBase, /\.ajeito-segmented\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesBase, /\.ajeito-field,\s*\.ajeito-scrubber-field\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesOverlays, /\.ajeito-hud-tabs,\s*\.ajeito-devmode-tabs,\s*\.ajeito-palette-targets\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesAccordions, /\.ajeito-color-chip\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesDevmode, /\.ajeito-notes-input\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
    assert.match(stylesCanvasTools, /\.ajeito-layers-search-field\s*\{[^}]*border:\s*1px solid var\(--ajeito-border-control\);/s);
  });

  it('aplica borda ativa (--ajeito-border-active) e texto #f8fafc aos controles segmentados ativos', () => {
    const activeMatch = stylesAccordions.match(/\.ajeito-seg-btn--active,[\s\S]*?\.ajeito-chip-btn--active\s*\{([^}]*)\}/);
    assert.ok(activeMatch, 'regra de estado ativo segmentado não encontrada');
    const body = activeMatch[1];
    assert.match(body, /background:\s*var\(--ajeito-bg-active\)\s*!important;/);
    assert.match(body, /color:\s*var\(--ajeito-text-active\)\s*!important;/);
    assert.match(body, /border:\s*1px solid var\(--ajeito-border-active\)\s*!important;/);
  });

  it('promove .ajeito-btn[aria-pressed="true"] para regra global e remove override restrito da topbar', () => {
    const pressedMatch = stylesBase.match(/\.ajeito-btn\[aria-pressed="true"\]\s*\{([^}]*)\}/);
    assert.ok(pressedMatch, 'regra global .ajeito-btn[aria-pressed="true"] não encontrada');
    const body = pressedMatch[1];
    assert.match(body, /background:\s*var\(--ajeito-bg-toggle-pressed\);/);
    assert.match(body, /color:\s*var\(--ajeito-text-on-accent\);/);
    assert.match(body, /border-color:\s*var\(--ajeito-accent-glow\);/);
    assert.doesNotMatch(stylesDevmode, /\.ajeito-topbar\s+\.ajeito-btn\[aria-pressed="true"\]/);
  });

  it('estiliza .ajeito-btn[aria-disabled="true"] sem remover foco por teclado', () => {
    const disabledMatch = stylesBase.match(/\.ajeito-btn\[aria-disabled="true"\]\s*\{([^}]*)\}/);
    assert.ok(disabledMatch, 'regra global .ajeito-btn[aria-disabled="true"] não encontrada');
    const body = disabledMatch[1];
    assert.match(body, /opacity:\s*0\.45;/);
    assert.match(body, /border-style:\s*dashed;/);
    assert.match(body, /color:\s*var\(--ajeito-text-disabled\);/);
    assert.match(body, /cursor:\s*not-allowed;/);
    assert.doesNotMatch(body, /pointer-events:\s*none;/);
  });

  it('preserva outlines de foco e adiciona @media (forced-colors: active) com cores do sistema', () => {
    assert.match(stylesBase, /outline:\s*2px solid var\(--ajeito-border-focus\);/);
    assert.match(stylesDevmode, /outline:\s*2px solid #93c5fd;/);

    const forcedColorsMatch = stylesBase.match(/@media\s*\(forced-colors:\s*active\)\s*\{([\s\S]*)\n\s*\}/);
    assert.ok(forcedColorsMatch, 'bloco @media (forced-colors: active) não encontrado');
    const block = forcedColorsMatch[1];
    assert.match(block, /ButtonBorder/);
    assert.match(block, /Highlight/);
    assert.match(block, /GrayText/);
  });

  it('propaga os novos tokens e regras ARIA no bundle compilado scripts/ajeito-canvas.js', () => {
    assert.match(bundle, /--ajeito-border-control:\s*#767676;/);
    assert.match(bundle, /--ajeito-border-active:\s*#94a3b8;/);
    assert.match(bundle, /--ajeito-bg-toggle-pressed:\s*#1e3a8a;/);
    assert.match(bundle, /\.ajeito-btn\[aria-pressed="true"\]/);
    assert.match(bundle, /\.ajeito-btn\[aria-disabled="true"\]/);
    assert.match(bundle, /@media\s*\(forced-colors:\s*active\)/);
  });
});
