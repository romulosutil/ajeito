import { test, expect, openCanvas } from './helpers.mjs';

test('Layout flex aplica quebra e alinhamento e mantém o foco no seletor', async ({ page, errors }) => {
  await openCanvas(page);
  const container = page.locator('#action-box');
  await container.evaluate((element) => {
    element.style.alignItems = 'flex-start';
    window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(element);
  });
  const header = page.locator('[data-accordion-header="spacing"]');
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();

  const wrap = page.getByRole('combobox', { name: 'Quebra' });
  const lines = page.getByRole('combobox', { name: 'Alinhar linhas' });
  await expect(wrap).toHaveValue('nowrap');
  await expect(lines).toHaveCount(0);
  await wrap.focus();
  await wrap.selectOption('wrap');
  await expect(wrap).toBeFocused();
  await expect(container).toHaveCSS('flex-wrap', 'wrap');

  await lines.selectOption('space-evenly');
  await expect(container).toHaveCSS('align-content', 'space-evenly');
  const alignment = page.getByRole('combobox', { name: 'Eixo transversal' });
  await expect(alignment).toHaveValue('flex-start');
  await alignment.selectOption('flex-end');
  await expect(container).toHaveCSS('align-items', /^(flex|flow)-end$/);
  await expect(alignment).toHaveValue('flex-end');
  const styleDiff = () => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload().modifications[0].styleDiff);
  expect((await styleDiff()).alignItems.after).toBe('flex-end');

  await page.locator('#ajeito-btn-undo').click();
  await expect(container).toHaveCSS('align-items', /^(flex|flow)-start$/);
  await alignment.selectOption('flex-end');
  await alignment.selectOption('flex-start');
  expect((await styleDiff()).alignItems).toBeUndefined();
  expect(errors).toEqual([]);
});
