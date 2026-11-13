import { test, expect, openCanvas, pressAt, selectedId } from './helpers.mjs';

// Regressão "edição infecta outro componente": trocar A -> B logo depois de mexer num controle
// do HUD nunca pode aplicar a mudança em B (nem por eventos tardios do controle órfão de A).
// A (#card-1-title) e B (#card-1-text) ficam à esquerda do HUD, que abre à direita do alvo.
const A = '#card-1-title';
const B = '#card-1-text';

const style = (page, sel, prop) => page.locator(sel).evaluate((el, p) => getComputedStyle(el)[p], prop);
const payload = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload());

test.describe('trocar a seleção A -> B logo após editar', () => {
  test('cor de fundo editada em A não vaza para B', async ({ page, errors }) => {
    await openCanvas(page);
    const bBefore = await style(page, B, 'backgroundColor');

    await pressAt(page, A);
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    await page.locator('#ajeito-color-bg').fill('#ff0000');
    await expect.poll(() => style(page, A, 'backgroundColor')).toBe('rgb(255, 0, 0)');

    // Troca imediata para B.
    await pressAt(page, B);
    await expect.poll(() => selectedId(page)).toBe('card-1-text');

    expect(await style(page, B, 'backgroundColor')).toBe(bBefore);
    expect(await style(page, A, 'backgroundColor')).toBe('rgb(255, 0, 0)');
    const p = await payload(page);
    expect(p.modifications.map((m) => m.selectorPath)).toEqual(['#card-1-title']);
    expect(errors).toEqual([]);
  });

  test('evento `change` tardio do controle órfão de A não atinge B', async ({ page }) => {
    await openCanvas(page);
    const bBefore = await style(page, B, 'backgroundColor');

    await pressAt(page, A);
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    const staleInput = await page.locator('#ajeito-color-bg').elementHandle();
    await page.locator('#ajeito-color-bg').fill('#ff0000');
    await expect.poll(() => style(page, A, 'backgroundColor')).toBe('rgb(255, 0, 0)');

    await pressAt(page, B);
    await expect.poll(() => selectedId(page)).toBe('card-1-text');

    // O seletor nativo de cor pode disparar `input`/`change` depois da troca de seleção.
    await staleInput.evaluate((input) => {
      input.value = '#0000ff';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(await style(page, B, 'backgroundColor')).toBe(bBefore);
  });

  test('valor numérico digitado em A (tamanho da fonte) não vaza para B', async ({ page }) => {
    await openCanvas(page);
    const bFontBefore = await style(page, B, 'fontSize');

    await pressAt(page, A);
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    const staleInput = await page.locator('#ajeito-input-font-size').elementHandle();
    await page.locator('#ajeito-input-font-size').fill('40');
    await expect.poll(() => style(page, A, 'fontSize')).toBe('40px');

    await pressAt(page, B);
    await expect.poll(() => selectedId(page)).toBe('card-1-text');
    await staleInput.evaluate((input) => {
      input.value = '60';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(await style(page, B, 'fontSize')).toBe(bFontBefore);
    expect(await style(page, A, 'fontSize')).not.toBe(bFontBefore);
  });
});
