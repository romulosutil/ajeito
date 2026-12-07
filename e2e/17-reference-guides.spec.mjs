import { test, expect, openCanvas, modificationCount, pressAt, selectedId } from './helpers.mjs';

async function enableRulers(page) {
  await page.locator('#ajeito-btn-more').click();
  await page.getByRole('button', { name: 'Guias de régua' }).click();
}

async function dragGuide(page, from, to, { cancel = false } = {}) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 6 });
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
}

test('guias das duas réguas acompanham a rolagem e persistem sem alterar a seleção ou a sessão de código', async ({ page, errors }) => {
  await openCanvas(page);
  await pressAt(page, '#card-1-title');
  await enableRulers(page);

  await dragGuide(page, [200, 12], [200, 300]);
  await dragGuide(page, [12, 180], [380, 180]);
  const horizontal = page.getByRole('button', { name: 'Guia horizontal · 300 px' });
  const vertical = page.getByRole('button', { name: 'Guia vertical · 380 px' });
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect.poll(() => selectedId(page)).toBe('card-1-title');
  expect(await modificationCount(page)).toBe(0);

  await dragGuide(page, [12, 300], [12, 340]);
  const moved = page.getByRole('button', { name: 'Guia horizontal · 340 px' });
  await expect(moved).toBeVisible();
  await dragGuide(page, [12, 340], [12, 390], { cancel: true });
  await expect(moved).toBeVisible();

  const beforeScroll = await moved.boundingBox();
  await page.evaluate(() => {
    document.body.style.minHeight = '200vh';
    window.scrollTo(0, 100);
  });
  await expect.poll(async () => (await moved.boundingBox()).y).toBe(beforeScroll.y - 100);

  await page.locator('#ajeito-btn-mode-interact').click();
  await expect(moved).toBeHidden();
  await page.locator('#ajeito-btn-mode').click();
  await expect(moved).toBeVisible();
  await page.reload();
  await expect(moved).toBeVisible();
  await expect(vertical).toBeVisible();
  expect(await modificationCount(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('teclado cria, move e remove a guia na rota atual', async ({ page }) => {
  await openCanvas(page);
  await enableRulers(page);
  const ruler = page.getByRole('button', { name: 'Adicionar guia vertical' });
  await ruler.focus();
  await ruler.press('Enter');
  const guide = page.getByRole('button', { name: /^Guia vertical · \d+ px$/ });
  await expect(guide).toBeFocused();
  const initial = Number((await guide.getAttribute('aria-label')).match(/\d+/)[0]);
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(guide).toHaveAccessibleName(`Guia vertical · ${initial - 8} px`);

  await page.evaluate(() => history.pushState({}, '', '/outra-rota'));
  await expect(ruler).toBeHidden();
  await page.evaluate(() => history.back());
  await expect(guide).toBeVisible();
  await guide.focus();
  await page.keyboard.press('Delete');
  await expect(guide).toHaveCount(0);
  await expect(ruler).toBeFocused();
  await page.reload();
  await expect(ruler).toBeVisible();
  await expect(guide).toHaveCount(0);
});
