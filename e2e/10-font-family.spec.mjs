import { test, expect, openCanvas, pressAt, modificationCount } from './helpers.mjs';

const A = '#card-1-title';
const B = '#card-1-text';

const family = (page, sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).fontFamily);
const payload = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload());
const trigger = (page) => page.locator('[data-field-menu="fontFamily"]');

/** Seleciona o alvo e garante a seção Texto aberta. */
async function selectWithTypography(page, sel) {
  await pressAt(page, sel);
  await expect(page.locator('.ajeito-hud')).toBeVisible();
  const header = page.locator('[data-accordion-header="typography"]');
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
  await expect(trigger(page)).toBeVisible();
}

test.describe('HUD: família tipográfica', () => {
  test('menu Família: Serif aplica a pilha, entra no payload com font-serif e Ctrl+Z (foco no HUD) desfaz', async ({ page, errors }) => {
    await openCanvas(page);
    const original = await family(page, A);
    await selectWithTypography(page, A);

    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Padrão do elemento');
    await trigger(page).click();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.ajeito-menu-item[data-tw-intent="font-serif"]').click();

    await expect.poll(() => family(page, A)).toMatch(/Georgia/);
    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Serif');
    const mod = (await payload(page)).modifications.find((m) => m.selectorPath === A);
    expect(mod, 'modificação no payload').toBeTruthy();
    expect(mod.styleDiff.fontFamily.after).toMatch(/^ui-serif, Georgia/);
    expect(mod.styleDiff.fontFamily.tailwindIntent).toBe('font-serif');

    // O foco voltou ao botão da família (não textual): Ctrl+Z global funciona sem blur.
    await page.keyboard.press('Control+z');
    await expect.poll(() => family(page, A)).toBe(original);
    await page.keyboard.press('Control+Shift+z');
    await expect.poll(() => family(page, A)).toMatch(/Georgia/);
    expect(errors).toEqual([]);
  });

  test('navegação por teclado no menu: ArrowDown abre, setas movem, Enter escolhe Mono', async ({ page }) => {
    await openCanvas(page);
    await selectWithTypography(page, A);
    await trigger(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    // 1º foco = item corrente (Padrão do elemento); desce até Mono (Sans, Serif, Mono)
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => family(page, A)).toMatch(/ui-monospace|monospace/);
    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Mono');
  });

  test('valor personalizado: Enter aplica; entrada inválida mostra o aviso e não grava', async ({ page }) => {
    await openCanvas(page);
    const original = await family(page, A);
    await selectWithTypography(page, A);
    const input = page.locator('#ajeito-input-font-family');
    const hint = page.locator('#ajeito-font-family-hint');

    await input.fill('Inter; color: red');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(hint).toBeVisible();
    await input.press('Enter');
    expect(await family(page, A)).toBe(original);
    expect(await modificationCount(page)).toBe(0);

    await input.fill('"Courier New", monospace');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(hint).toBeHidden();
    await input.press('Enter');
    await expect.poll(() => family(page, A)).toMatch(/Courier New/);
    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Courier New');
    const mod = (await payload(page)).modifications.find((m) => m.selectorPath === A);
    expect(mod.styleDiff.fontFamily.after).toBe('"Courier New", monospace');

    // Ctrl+Z com o foco no campo de texto é o undo NATIVO do input (não o global): a página não muda.
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(150);
    expect(await family(page, A)).toMatch(/Courier New/);
  });

  test('"Padrão do elemento" remove a sobrescrita e devolve a família original', async ({ page }) => {
    await openCanvas(page);
    const original = await family(page, A);
    await selectWithTypography(page, A);
    await trigger(page).click();
    await page.locator('.ajeito-menu-item[data-tw-intent="font-mono"]').click();
    await expect.poll(() => family(page, A)).not.toBe(original);

    await trigger(page).click();
    await page.locator('.ajeito-menu-item[data-font-family-reset="true"]').click();
    await expect.poll(() => family(page, A)).toBe(original);
    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Padrão do elemento');
    expect(await modificationCount(page)).toBe(0);
  });

  test('a família escolhida para A não vaza para B ao trocar a seleção', async ({ page }) => {
    await openCanvas(page);
    const bBefore = await family(page, B);
    await selectWithTypography(page, A);
    await trigger(page).click();
    await page.locator('.ajeito-menu-item[data-tw-intent="font-serif"]').click();
    await expect.poll(() => family(page, A)).toMatch(/Georgia/);

    await pressAt(page, B);
    await expect.poll(() => page.evaluate(() => window.__AJEITO_INSTANCE__.getSelectionEngine().getSelectedElement()?.id)).toBe('card-1-text');
    expect(await family(page, B)).toBe(bBefore);
    await expect(trigger(page)).toHaveAttribute('aria-label', 'Família: Padrão do elemento');
    const mods = (await payload(page)).modifications.map((m) => m.selectorPath);
    expect(mods).toEqual([A]);
  });
});
