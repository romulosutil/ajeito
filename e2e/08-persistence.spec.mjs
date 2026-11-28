import { test, expect, openCanvas, centerOf, pressAt, modificationCount } from './helpers.mjs';

const bgOf = (page, sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
const sessionId = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload().sessionId);
const firstModification = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload().modifications[0]);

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

  test('recarregar preserva os escopos escolhidos depois da última edição', async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() => {
      window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(document.getElementById('card-2'));
    });
    await page.locator('#ajeito-color-bg').fill('#ff0000');
    await page.locator('#ajeito-hud-scope-summary').click();
    await page.locator('button[data-list-scope="single-item"]').click();
    await page.locator('button[data-scope="component-definition"]').click();

    await page.reload();
    await expect(page.locator('#ajeito-btn-apply')).toBeVisible();
    const modification = await firstModification(page);
    expect(modification.targetScope).toBe('component-definition');
    expect(modification.listContext.listScope).toBe('single-item');
    expect(modification.listContext.itemIndex).toBe(1);
  });

  test('recarregar e refazer mantêm a formatação inline no payload', async ({ page }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    const { x, y } = await centerOf(page, '#card-1-title');
    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', 'true');
    await page.keyboard.press('Control+i');
    await page.keyboard.press('Enter');
    const originalDiff = (await firstModification(page)).textDiff;
    expect(originalDiff.richTextTags).not.toHaveLength(0);

    await page.reload();
    await page.locator('#ajeito-btn-undo').click();
    await page.locator('#ajeito-btn-redo').click();
    expect((await firstModification(page)).textDiff).toEqual(originalDiff);
    await expect(title.locator('i, em')).toHaveCount(1);
  });

  test('recarregar restaura a remoção completa do texto', async ({ page }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    const { x, y } = await centerOf(page, '#card-1-title');
    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', 'true');
    await title.evaluate((el) => el.replaceChildren());
    await page.keyboard.press('Enter');
    expect((await firstModification(page)).textDiff.currentHtml).toBe('');

    await page.reload();
    await expect(page.locator('#ajeito-btn-apply')).toBeVisible();
    await expect(title).toBeEmpty();
  });
});
