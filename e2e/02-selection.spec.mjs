import { test, expect, openCanvas, pressAt, selectedId } from './helpers.mjs';

test.describe('seleção', () => {
  test('clicar num elemento o seleciona e o HUD aparece', async ({ page, errors }) => {
    await openCanvas(page);
    const hud = page.locator('.ajeito-hud');
    await expect(hud).toBeHidden();

    await pressAt(page, '#card-1-title');

    await expect(hud).toBeVisible();
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    await expect(hud.locator('.ajeito-hud-name')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Shift+Click adiciona à multi-seleção e o HUD mostra o banner', async ({ page }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1-title');
    await expect.poll(() => selectedId(page)).toBe('card-1-title');

    await page.keyboard.down('Shift');
    await pressAt(page, '#card-1-text');
    await pressAt(page, '#box-title');
    await page.keyboard.up('Shift');

    await expect
      .poll(() =>
        page.evaluate(() =>
          window.__AJEITO_INSTANCE__.getSelectionEngine().getSelectedElements().map((e) => e.id)
        )
      )
      .toEqual(['card-1-title', 'card-1-text', 'box-title']);
    await expect(page.locator('.ajeito-hud-multi-banner')).toContainText('3 itens selecionados');
  });

  test('Esc limpa a seleção e esconde o HUD', async ({ page }) => {
    await openCanvas(page);
    await pressAt(page, '#hero-title');
    await expect(page.locator('.ajeito-hud')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.ajeito-hud')).toBeHidden();
    expect(await selectedId(page)).toBeNull();
  });
});
