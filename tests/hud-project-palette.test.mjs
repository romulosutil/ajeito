/**
 * Grade de cores do HUD: cores do tema do projeto SEM tom (`primary`, `brand` do tailwind.config / @theme)
 * aparecem no grupo "Projeto" (a grade `família-tom` só agrupa `brand-500`). FloatingHUD real em DOM falso.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';

const THEME = { primary: '#112233', brand: { DEFAULT: '#aa0000', 500: '#bb0000' }, 'accent-light': '#00ccdd', glass: 'rgb(10 20 30 / 0.5)' };

function open(h, theme = THEME) {
  if (theme) h.setThemeColors(theme);
  const el = h.makeEl('card');
  h.select(el);
  h.hud.isPaletteOpen = true;
  h.hud.renderContent();
  return el;
}

const familyBtns = (h) => h.findAll('[data-palette-family]');
const familyIds = (h) => familyBtns(h).map((b) => b.dataset.paletteFamily);
const tokens = (h) => h.findAll('[data-palette-hex]').map((b) => b.dataset.paletteToken);

describe('HUD — grupo "Projeto" na paleta de cores', () => {
  it('sem cores sem tom no tema, não há grupo Projeto (só famílias da paleta)', () => {
    const h = createHudHarness();
    open(h, { 'brand-500': '#112233' });
    assert.ok(!familyIds(h).includes('@projeto'));
    assert.ok(familyIds(h).includes('brand'), 'brand-500 continua indo para a família brand');
  });

  it('cores sem tom (primary, brand DEFAULT) ganham o botão "Projeto" depois das famílias', () => {
    const h = createHudHarness();
    open(h);
    const ids = familyIds(h);
    assert.equal(ids[ids.length - 1], '@projeto');
    const btn = familyBtns(h).find((b) => b.dataset.paletteFamily === '@projeto');
    assert.equal(btn.getAttribute('aria-label'), 'Projeto');
    assert.equal(btn.getAttribute('title'), 'Projeto');
    // cores com família/tom seguem na grade normal; as sem tom NÃO duplicam como família
    assert.ok(ids.includes('accent'));
    assert.ok(!ids.includes('primary'));
  });

  it('selecionar "Projeto" lista os tokens pelo próprio nome (+ white/black), só cores opacas', () => {
    const h = createHudHarness();
    open(h);
    familyBtns(h).find((b) => b.dataset.paletteFamily === '@projeto').click();
    const t = tokens(h);
    assert.deepEqual(t, ['primary', 'brand', 'white', 'black']);
    const primary = h.findAll('[data-palette-hex]').find((b) => b.dataset.paletteToken === 'primary');
    assert.equal(primary.dataset.paletteHex, '#112233');
    assert.match(h.find('.ajeito-palette-shades-grid').getAttribute('aria-label'), /Projeto/);
    const active = familyBtns(h).filter((b) => b.getAttribute('aria-pressed') === 'true');
    assert.deepEqual(active.map((b) => b.dataset.paletteFamily), ['@projeto']);
  });

  it('clicar num swatch do Projeto aplica bg-primary (token sem tom) e a cor', () => {
    const h = createHudHarness();
    const el = open(h);
    familyBtns(h).find((b) => b.dataset.paletteFamily === '@projeto').click();
    h.hud.activePaletteTarget = 'bg';
    const sw = h.findAll('[data-palette-hex]').find((b) => b.dataset.paletteToken === 'primary');
    sw.click();
    const diff = h.diffOf(el, 'backgroundColor');
    assert.equal(diff.after, '#112233');
    assert.equal(diff.tailwindIntent, 'bg-primary');
    assert.equal(diff.tokenName, 'primary');
  });

  it('se as cores sem tom somem do tema, o grupo some e a grade cai de volta numa família oficial', () => {
    const h = createHudHarness();
    open(h);
    familyBtns(h).find((b) => b.dataset.paletteFamily === '@projeto').click();
    assert.equal(h.hud.selectedPaletteFamily, '@projeto');
    h.setThemeColors({}); // config sem cores
    h.hud.renderContent();
    assert.ok(!familyIds(h).includes('@projeto'));
    assert.ok(tokens(h).some((t) => /^blue-/.test(t)), 'fallback para blue');
  });
});
