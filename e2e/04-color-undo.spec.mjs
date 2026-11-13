import { test, expect, openCanvas, pressAt, modificationCount } from './helpers.mjs';

const bgOf = (page, sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe('HUD: cor de fundo + Undo/Redo', () => {
  test('alterar o fundo no HUD muda o estilo computado; Ctrl+Z desfaz e Ctrl+Shift+Z refaz', async ({ page, errors }) => {
    await openCanvas(page);
    const original = await bgOf(page, '#cta-btn');
    expect(original).toBe('rgb(79, 70, 229)');

    await pressAt(page, '#cta-btn');
    await expect(page.locator('.ajeito-hud')).toBeVisible();

    const bg = page.locator('#ajeito-color-bg');
    await bg.fill('#ff0000');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 0)');
    expect(await modificationCount(page)).toBe(1);

    // Fluxo real: o foco permanece no <input type=color> do HUD (sem blur). Controle não textual:
    // o EventShield aciona o Undo/Redo global.
    await bg.focus();
    expect(await page.evaluate(() => document.querySelector('#ajeito-root').shadowRoot.activeElement?.id)).toBe('ajeito-color-bg');
    await page.keyboard.press('Control+z');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe(original);

    await page.keyboard.press('Control+Shift+z');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 0)');
    expect(errors).toEqual([]);
  });

  test('com o foco num botão do HUD o Ctrl+Z global também desfaz (sem blur)', async ({ page }) => {
    await openCanvas(page);
    const original = await bgOf(page, '#cta-btn');
    await pressAt(page, '#cta-btn');
    await page.locator('#ajeito-color-bg').fill('#00ffff');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(0, 255, 255)');

    const toggle = page.locator('#ajeito-btn-toggle-palette');
    await toggle.focus();
    await page.keyboard.press('Control+z');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe(original);
    await page.keyboard.press('Control+y');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(0, 255, 255)');
  });

  test('com o foco num campo numérico digitável do HUD o Ctrl+Z NÃO aciona o undo global', async ({ page }) => {
    await openCanvas(page);
    await pressAt(page, '#cta-btn');
    await page.locator('#ajeito-color-bg').fill('#ff00ff');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 255)');
    const before = await modificationCount(page);

    const field = page.locator('#ajeito-input-padding');
    await field.focus();
    await page.keyboard.press('Control+z');
    // Dá tempo de um eventual undo global acontecer e confirma que não aconteceu
    await page.waitForTimeout(150);
    expect(await bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 255)');
    expect(await modificationCount(page)).toBe(before);
  });
});

test('botões Desfazer/Refazer da barra revertem a edição de fundo', async ({ page }) => {
  await openCanvas(page);
  const original = await bgOf(page, '#cta-btn');
  await pressAt(page, '#cta-btn');
  await page.locator('#ajeito-color-bg').fill('#00ff00');
  await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(0, 255, 0)');

  await page.locator('#ajeito-btn-undo').click();
  await expect.poll(() => bgOf(page, '#cta-btn')).toBe(original);
  await page.locator('#ajeito-btn-redo').click();
  await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(0, 255, 0)');
});
