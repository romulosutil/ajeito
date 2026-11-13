import { test, expect, openCanvas, pressAt, modificationCount } from './helpers.mjs';

const bgOf = (page, sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
const sessionId = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload().sessionId);

test.describe('persistência da sessão (localStorage)', () => {
  test('recarregar a página restaura a sessão e reaplica as edições', async ({ page, errors }) => {
    await openCanvas(page);
    const original = await bgOf(page, '#cta-btn');

    await pressAt(page, '#cta-btn');
    await page.locator('#ajeito-color-bg').fill('#ff0000');
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 0)');
    const idBefore = await sessionId(page);
    expect(idBefore).toMatch(/^ajeito-/);

    // A sessão foi gravada no localStorage.
    await expect
      .poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /ajeito/i.test(k)).length))
      .toBeGreaterThan(0);

    await page.reload();
    await page.waitForSelector('#ajeito-root', { state: 'attached' });
    await expect(page.locator('#ajeito-btn-apply')).toBeVisible();

    // A página recarregada nasce com o estilo original; o canvas reaplica a edição restaurada.
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe('rgb(255, 0, 0)');
    await expect.poll(() => modificationCount(page)).toBe(1);
    expect(await sessionId(page)).toBe(idBefore);
    await expect(page.locator('.ajeito-toast').first()).toContainText(/Sessão restaurada/);
    expect(original).not.toBe('rgb(255, 0, 0)');

    // A restauração é editável: Desfazer volta ao original.
    await page.locator('#ajeito-btn-undo').click();
    await expect.poll(() => bgOf(page, '#cta-btn')).toBe(original);
    expect(errors).toEqual([]);
  });

  test('sem edições não há sessão para restaurar', async ({ page }) => {
    await openCanvas(page);
    await page.reload();
    await page.waitForSelector('#ajeito-root', { state: 'attached' });
    expect(await modificationCount(page)).toBe(0);
    await expect(page.locator('.ajeito-toast')).not.toContainText(/Sessão restaurada/);
  });
});
