import { test, expect, openCanvas, pressAt, rectOf, selectedId } from './helpers.mjs';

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

  test('as alças de padding acompanham a seleção ao rolar a página e um contêiner', async ({ page }) => {
    await openCanvas(page);
    await page.locator('footer').evaluate(el => { el.style.marginBottom = '800px'; });
    await page.locator('#cards').evaluate(el => {
      Object.assign(el.style, {
        height: '150px',
        gridTemplateColumns: 'repeat(3, 350px)',
        overflow: 'auto',
      });
    });

    const card = await rectOf(page, '#card-1');
    await page.mouse.click(card.x + 30, card.y + 14);
    await expect.poll(() => selectedId(page)).toBe('card-1');
    await expect(page.locator('.ajeito-padding-bar')).toHaveCount(4);

    const expectHandlesAtSelection = async () => {
      const selectedRect = await rectOf(page, '#card-1');
      await expect.poll(() => rectOf(page, '.ajeito-gizmo-layer')).toEqual(selectedRect);
      await expect(page.locator('.ajeito-padding-bar').first()).toBeVisible();
      return selectedRect;
    };
    await expectHandlesAtSelection();

    await page.evaluate(() => window.scrollBy(0, 100));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(100);
    const afterPageScroll = await expectHandlesAtSelection();
    expect(afterPageScroll.y).toBe(card.y - 100);

    await page.locator('#cards').evaluate(el => el.scrollBy(16, 40));
    const afterContainerScroll = await expectHandlesAtSelection();
    expect(afterContainerScroll).toMatchObject({
      x: afterPageScroll.x - 16,
      y: afterPageScroll.y - 40,
    });
    expect(await selectedId(page)).toBe('card-1');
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
