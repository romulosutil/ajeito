import { test, expect, openCanvas, modificationCount } from './helpers.mjs';

const payload = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload());

async function selectGridElement(page, selector) {
  await page.locator(selector).evaluate((element) => {
    window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(element);
  });
  const header = page.locator('[data-accordion-header="grid"]');
  await expect(header).toBeVisible();
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
  return header;
}

test('Grid edita as faixas do container, valida CSS e mantém Undo/Redo', async ({ page }) => {
  await openCanvas(page);
  const header = await selectGridElement(page, '#cards');
  const grid = page.locator('#cards');
  const columns = page.getByRole('textbox', { name: 'Colunas do container' });

  await columns.fill('repeat(0, 1fr)');
  await columns.press('Enter');
  await expect(columns).toHaveAttribute('aria-invalid', 'true');
  expect(await modificationCount(page)).toBe(0);

  await columns.fill('repeat(2, minmax(0, 1fr))');
  await columns.press('Enter');
  await expect(grid).toHaveCSS('grid-template-columns', /^\d+(?:\.\d+)?px \d+(?:\.\d+)?px$/);
  const [edit] = (await payload(page)).modifications;
  expect(edit.styleDiff.gridTemplateColumns.tailwindIntent).toBe('grid-cols-2');

  await header.focus();
  await page.keyboard.press('Control+z');
  await expect(grid).toHaveCSS('grid-template-columns', /^(?:\S+ ){2}\S+$/);
  await page.keyboard.press('Control+Shift+z');
  await expect(grid).toHaveCSS('grid-template-columns', /^\S+ \S+$/);
});

test('Grid posiciona o item sem perder a linha de início no Tailwind', async ({ page }) => {
  await openCanvas(page);
  await selectGridElement(page, '#card-1');
  const item = page.locator('#card-1');
  const column = page.getByRole('textbox', { name: 'Posição em colunas' });
  await column.fill('2 / span 2');
  await column.press('Enter');

  await expect(item).toHaveCSS('grid-column-start', '2');
  await expect(item).toHaveCSS('grid-column-end', 'span 2');
  const [edit] = (await payload(page)).modifications;
  expect(edit.styleDiff.gridColumn.tailwindIntent).toBe('col-[2_/_span_2]');
  await page.getByRole('button', { name: 'Restaurar posição em colunas' }).click();
  await expect(item).toHaveCSS('grid-column-start', 'auto');
  expect(await modificationCount(page)).toBe(0);
});
