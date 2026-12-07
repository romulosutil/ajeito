import { test, expect, openCanvas, pressAt, rectOf } from './helpers.mjs';

const TARGET = '#card-1-title';
const modification = (page) => page.evaluate((selector) => window.__AJEITO_INSTANCE__.getStore()
  .buildPayload().modifications.find((entry) => entry.selectorPath === selector), TARGET);

async function openLayout(page) {
  await openCanvas(page);
  await pressAt(page, TARGET);
  const header = page.locator('[data-accordion-header="spacing"]');
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
  await expect(page.locator('#ajeito-dimension-mode-width')).toBeVisible();
}

test('modos de largura atualizam a caixa e o payload e podem ser desfeitos', async ({ page, errors }) => {
  await openLayout(page);
  const width = page.locator('#ajeito-dimension-mode-width');
  const initialWidth = (await rectOf(page, TARGET)).width;
  await width.selectOption('hug');
  await expect(width).toHaveValue('hug');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBeLessThan(initialWidth);
  expect((await modification(page)).styleDiff.width).toMatchObject({ after: 'fit-content', tailwindIntent: 'w-fit' });

  await width.selectOption('fill');
  await expect(width).toHaveValue('fill');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBe(initialWidth);
  expect((await modification(page)).styleDiff.width.after).toMatch(/^(stretch|100%)$/);

  await width.selectOption('fixed');
  await expect(width).toHaveValue('fixed');
  const capturedWidth = (await rectOf(page, TARGET)).width;
  expect(capturedWidth).toBeCloseTo(initialWidth, 1);
  const numeric = page.locator('#ajeito-dimension-width');
  await numeric.fill('173');
  await numeric.press('Enter');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBe(173);
  const fixed = await modification(page);
  expect(fixed.styleDiff.width).toMatchObject({ after: '173px', tailwindIntent: 'w-[173px]' });
  expect(fixed.geometryDiff.width.responsiveGuard).toMatchObject({ applied: false, guardType: 'none' });

  await width.focus();
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBe(capturedWidth);
  await page.keyboard.press('Control+Shift+z');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBe(173);
  expect(errors).toEqual([]);
});

test('limites por eixo permanecem independentes de um modo de tamanho', async ({ page }) => {
  await openLayout(page);
  await page.locator('#ajeito-dimension-limits > summary').click();
  const maxWidth = page.locator('#ajeito-dimension-maxWidth');
  await maxWidth.fill('140');
  await maxWidth.press('Enter');
  const minHeight = page.locator('#ajeito-dimension-minHeight');
  await minHeight.fill('73px');
  await minHeight.press('Enter');
  await expect.poll(async () => (await rectOf(page, TARGET)).height).toBe(73);
  expect((await modification(page)).geometryDiff?.height).toBeUndefined();
  await page.locator('#ajeito-dimension-mode-width').selectOption('fill');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBe(140);

  const limited = await modification(page);
  expect(limited.styleDiff.maxWidth.after).toBe('140px');
  expect(limited.styleDiff.minHeight).toMatchObject({ after: '73px', tailwindIntent: 'min-h-[73px]' });
  await maxWidth.fill('');
  await maxWidth.press('Enter');
  await expect.poll(async () => (await rectOf(page, TARGET)).width).toBeGreaterThan(140);
  expect((await modification(page)).styleDiff.maxWidth).toBeUndefined();
});
