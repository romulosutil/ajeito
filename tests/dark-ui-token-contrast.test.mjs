/**
 * Regressão de contraste WCAG 2.2 (SC 1.4.3 e SC 1.4.11) nos tokens escuros do Shadow DOM.
 * Analisa `BASE_STYLES` em `src-canvas/ui/shadow-host/styles-base.ts` e garante que todos os
 * pares de texto alcancem >= 4.5:1 e todos os indicadores não-textuais alcancem >= 3.0:1.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STYLES_DIR = path.join(ROOT, 'src-canvas', 'ui', 'shadow-host');
const BASE_STYLES_SRC = fs.readFileSync(path.join(STYLES_DIR, 'styles-base.ts'), 'utf8');
const OVERLAYS_HUD_SRC = fs.readFileSync(path.join(STYLES_DIR, 'styles-overlays-hud.ts'), 'utf8');
const CANVAS_TOOLS_SRC = fs.readFileSync(path.join(STYLES_DIR, 'styles-canvas-tools.ts'), 'utf8');
const DEVMODE_TOOLBAR_SRC = fs.readFileSync(path.join(STYLES_DIR, 'styles-devmode-toolbar-toasts.ts'), 'utf8');
const BUNDLE_SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'ajeito-canvas.js'), 'utf8');

/** Extrai o conteúdo da constante `BASE_STYLES` e o mapa de tokens `:host`. */
function parseHostTokens(source) {
  const hostMatch = source.match(/:host\s*\{([\s\S]*?)\}/);
  assert.ok(hostMatch, 'bloco :host não encontrado em BASE_STYLES');
  const tokens = new Map();
  const propRe = /(--ajeito-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = propRe.exec(hostMatch[1])) !== null) {
    tokens.set(m[1].trim(), m[2].trim());
  }
  return tokens;
}

/** Resolve referências `var(--ajeito-...)` recursivamente. */
function resolveTokenValue(tokens, name, seen = new Set()) {
  assert.ok(tokens.has(name), `token ausente em :host: ${name}`);
  assert.ok(!seen.has(name), `referência circular em ${name}`);
  seen.add(name);
  const raw = tokens.get(name);
  const varMatch = raw.match(/^var\((--ajeito-[a-z0-9-]+)\)$/i);
  if (varMatch) return resolveTokenValue(tokens, varMatch[1], seen);
  return raw;
}

/** Faz parse de cor hex (#rgb/#rrggbb) ou rgb()/rgba() para [r, g, b, a]. */
function parseColor(str) {
  const s = str.trim().toLowerCase();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1].length === 3
      ? hex[1].split('').map((c) => c + c).join('')
      : hex[1];
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      1,
    ];
  }
  const rgba = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (rgba) {
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] !== undefined ? Number(rgba[4]) : 1,
    ];
  }
  throw new Error(`Formato de cor não suportado: ${str}`);
}

/** Compõe camada superior (possivelmente translúcida) sobre fundo opaco [r, g, b]. */
function compositeOver(top, backdrop) {
  const a = top[3];
  if (a >= 1) return [top[0], top[1], top[2]];
  return [
    top[0] * a + backdrop[0] * (1 - a),
    top[1] * a + backdrop[1] * (1 - a),
    top[2] * a + backdrop[2] * (1 - a),
  ];
}

/** Luminância relativa WCAG 2.2 (sRGB). */
function relativeLuminance([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Razão de contraste WCAG 2.2 (Technique G18). */
function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Contraste WCAG 2.2 dos tokens escuros do Shadow DOM (BASE_STYLES)', () => {
  const tokens = parseHostTokens(BASE_STYLES_SRC);
  const colorOf = (name) => parseColor(resolveTokenValue(tokens, name));
  const solidOf = (name, backdropName = '--ajeito-bg-surface') => {
    const c = colorOf(name);
    if (c[3] >= 1) return [c[0], c[1], c[2]];
    const bg = colorOf(backdropName);
    assert.equal(bg[3], 1, `backdrop ${backdropName} precisa ser opaco`);
    return compositeOver(c, bg);
  };

  it('define os tokens recalibrados em BASE_STYLES e no bundle compilado', () => {
    const expected = {
      '--ajeito-text-tertiary': '#a6a6a6',
      '--ajeito-accent': '#2563eb',
      '--ajeito-accent-hover': '#1d4ed8',
      '--ajeito-component': '#c4b5fd',
      '--ajeito-danger-text': '#fca5a5',
      '--ajeito-measure': '#e11d48',
      '--ajeito-badge-scrim': 'rgba(0, 0, 0, 0.28)',
    };
    for (const [token, value] of Object.entries(expected)) {
      assert.equal(tokens.get(token), value, `${token} deve ser ${value}`);
      assert.ok(
        BUNDLE_SRC.includes(`${token}: ${value};`),
        `bundle scripts/ajeito-canvas.js deve conter ${token}: ${value};`
      );
    }
  });

  it('SC 1.4.3 — todos os pares de texto (foreground/background) atingem >= 4.5:1', () => {
    const textPairs = [
      // Texto primário, secundário e terciário sobre superfícies opacas e translúcidas
      ['--ajeito-text-primary', '--ajeito-bg-surface'],
      ['--ajeito-text-primary', '--ajeito-bg-control'],
      ['--ajeito-text-primary', '--ajeito-bg-elevated'],
      ['--ajeito-text-primary', '--ajeito-bg-hover', '--ajeito-bg-surface'],
      ['--ajeito-text-primary', '--ajeito-bg-pressed', '--ajeito-bg-surface'],
      ['--ajeito-text-primary', '--ajeito-accent-soft', '--ajeito-bg-surface'],
      ['--ajeito-text-primary', '--ajeito-bg-active'],

      ['--ajeito-text-secondary', '--ajeito-bg-surface'],
      ['--ajeito-text-secondary', '--ajeito-bg-control'],
      ['--ajeito-text-secondary', '--ajeito-bg-elevated'],
      ['--ajeito-text-secondary', '--ajeito-bg-hover', '--ajeito-bg-surface'],
      ['--ajeito-text-secondary', '--ajeito-bg-pressed', '--ajeito-bg-surface'],
      ['--ajeito-text-secondary', '--ajeito-accent-soft', '--ajeito-bg-surface'],
      ['--ajeito-text-secondary', '--ajeito-bg-active'],

      ['--ajeito-text-tertiary', '--ajeito-bg-surface'],
      ['--ajeito-text-tertiary', '--ajeito-bg-control'],
      ['--ajeito-text-tertiary', '--ajeito-bg-elevated'],
      ['--ajeito-text-tertiary', '--ajeito-bg-hover', '--ajeito-bg-surface'],
      ['--ajeito-text-tertiary', '--ajeito-bg-pressed', '--ajeito-bg-surface'],
      ['--ajeito-text-tertiary', '--ajeito-accent-soft', '--ajeito-bg-surface'],
      ['--ajeito-text-tertiary', '--ajeito-bg-active'],

      // Texto branco sobre acentos, botões primários, badges e pílulas de distância
      ['--ajeito-text-on-accent', '--ajeito-accent'],
      ['--ajeito-text-on-accent', '--ajeito-accent-hover'],
      ['--ajeito-text-on-accent', '--ajeito-component-solid'],
      ['--ajeito-text-on-accent', '--ajeito-measure'],
      ['--ajeito-text-on-accent', '--ajeito-warning-solid'],

      // Escopo de componente, diffs e badges semânticos
      ['--ajeito-component', '--ajeito-bg-active'],
      ['--ajeito-component', '--ajeito-component-soft', '--ajeito-bg-surface'],
      ['--ajeito-component', '--ajeito-component-soft', '--ajeito-bg-control'],
      ['--ajeito-danger-text', '--ajeito-danger-soft', '--ajeito-bg-surface'],
      ['--ajeito-danger-text', '--ajeito-danger-soft', '--ajeito-bg-control'],
      ['--ajeito-success', '--ajeito-success-soft', '--ajeito-bg-surface'],
      ['--ajeito-success', '--ajeito-success-soft', '--ajeito-bg-control'],
      ['--ajeito-warning', '--ajeito-warning-soft', '--ajeito-bg-surface'],
      ['--ajeito-warning', '--ajeito-warning-soft', '--ajeito-bg-control'],
      ['--ajeito-accent-glow', '--ajeito-accent-soft', '--ajeito-bg-surface'],
      ['--ajeito-accent-glow', '--ajeito-accent-soft', '--ajeito-bg-control'],
    ];

    for (const [fgToken, bgToken, backdrop] of textPairs) {
      const fg = solidOf(fgToken);
      const bg = solidOf(bgToken, backdrop);
      const ratio = contrastRatio(fg, bg);
      const label = backdrop
        ? `${fgToken} sobre ${bgToken} (em ${backdrop})`
        : `${fgToken} sobre ${bgToken}`;
      assert.ok(
        ratio >= 4.5,
        `${label} ficou abaixo de WCAG AA (4.5:1): ${ratio.toFixed(2)}:1`
      );
    }
  });

  it('SC 1.4.3 — --ajeito-badge-scrim sobre badges de seleção azul e violeta atinge >= 8.97:1', () => {
    const white = solidOf('--ajeito-text-on-accent');
    const scrim = colorOf('--ajeito-badge-scrim');
    const onBlue = compositeOver(scrim, solidOf('--ajeito-accent-hover'));
    const onViolet = compositeOver(scrim, solidOf('--ajeito-component-solid'));
    const ratioBlue = contrastRatio(white, onBlue);
    const ratioViolet = contrastRatio(white, onViolet);
    assert.ok(ratioBlue >= 8.97, `RSC pill sobre azul: esperado >= 8.97:1, obtido ${ratioBlue.toFixed(2)}:1`);
    assert.ok(ratioViolet >= 8.97, `RSC pill sobre violeta: esperado >= 8.97:1, obtido ${ratioViolet.toFixed(2)}:1`);
  });

  it('SC 1.4.11 — indicadores não-textuais (foco, seleção, guias de medição) atingem >= 3.0:1', () => {
    const nonTextPairs = [
      ['--ajeito-border-focus', '--ajeito-bg-surface'],
      ['--ajeito-border-focus', '--ajeito-bg-control'],
      ['--ajeito-border-focus', '--ajeito-bg-elevated'],
      ['--ajeito-accent', '--ajeito-bg-surface'],
      ['--ajeito-component', '--ajeito-bg-surface'],
      ['--ajeito-measure', '--ajeito-bg-surface'],
    ];

    for (const [indicatorToken, surfaceToken] of nonTextPairs) {
      const ratio = contrastRatio(solidOf(indicatorToken), solidOf(surfaceToken));
      assert.ok(
        ratio >= 3.0,
        `${indicatorToken} contra ${surfaceToken} ficou abaixo de SC 1.4.11 (3.0:1): ${ratio.toFixed(2)}:1`
      );
    }

    const insetFocusMatch = DEVMODE_TOOLBAR_SRC.match(
      /\.ajeito-topbar\s+:focus-visible[^{]*\{[^}]*outline:\s*2px\s+solid\s+(#[0-9a-f]{3,6})\s*;/is
    );
    assert.ok(insetFocusMatch, 'regra de outline :focus-visible em .ajeito-topbar não encontrada');
    const insetFocusRgb = parseColor(insetFocusMatch[1]);
    for (const bgToken of ['--ajeito-accent', '--ajeito-accent-hover', '--ajeito-bg-surface']) {
      const ratio = contrastRatio(insetFocusRgb, solidOf(bgToken));
      assert.ok(
        ratio >= 3.0,
        `outline :focus-visible (${insetFocusMatch[1]}) contra ${bgToken} ficou abaixo de SC 1.4.11 (3.0:1): ${ratio.toFixed(2)}:1`
      );
    }
  });

  it('regras locais usam --ajeito-badge-scrim, itálico sem opacity: 0.5 em camadas ocultas e sem overrides ad-hoc', () => {
    assert.match(
      OVERLAYS_HUD_SRC,
      /\.ajeito-select-badge\s+\.ajeito-rsc-pill\s*\{[^}]*background:\s*var\(--ajeito-badge-scrim\);/s,
      '.ajeito-select-badge .ajeito-rsc-pill deve usar var(--ajeito-badge-scrim)'
    );

    const hiddenRule = CANVAS_TOOLS_SRC.match(
      /\.ajeito-layer-item--hidden\s+\.ajeito-layer-label,\s*\.ajeito-layer-item--hidden\s+\.ajeito-layer-icon\s*\{([^}]*)\}/s
    );
    assert.ok(hiddenRule, 'regra .ajeito-layer-item--hidden não encontrada');
    assert.doesNotMatch(hiddenRule[1], /opacity:\s*0\.5/, 'camadas ocultas não devem usar opacity: 0.5');
    assert.match(hiddenRule[1], /font-style:\s*italic/, 'camadas ocultas devem usar font-style: italic');
    assert.match(hiddenRule[1], /color:\s*var\(--ajeito-text-tertiary\)/, 'camadas ocultas devem usar var(--ajeito-text-tertiary)');

    assert.doesNotMatch(
      DEVMODE_TOOLBAR_SRC,
      /\.ajeito-topbar\s+\.ajeito-btn--primary/,
      'override redundante de .ajeito-btn--primary deve ser removido de styles-devmode-toolbar-toasts.ts'
    );
    assert.match(
      DEVMODE_TOOLBAR_SRC,
      /\.ajeito-notes-input::placeholder\s*\{\s*color:\s*var\(--ajeito-text-tertiary\);\s*\}/,
      '.ajeito-notes-input::placeholder deve usar var(--ajeito-text-tertiary)'
    );
  });
});
