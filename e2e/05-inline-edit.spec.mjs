import { test, expect, openCanvas, centerOf } from './helpers.mjs';

const payload = (page) => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload());

test.describe('edição inline de texto', () => {
  test('duplo clique entra em edição, Enter confirma e o texto aparece no payload', async ({ page, errors }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    const original = (await title.textContent()).trim();
    const { x, y } = await centerOf(page, '#card-1-title');

    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', /true|plaintext-only/);

    await page.keyboard.press('Control+a');
    await page.keyboard.type('Título editado no E2E');
    await page.keyboard.press('Enter');

    await expect.poll(() => title.evaluate((el) => el.isContentEditable)).toBe(false);
    // O atributo original (ausente) é restaurado: nada de contenteditable="false" residual.
    await expect(title).not.toHaveAttribute('contenteditable');
    await expect(title).toHaveText('Título editado no E2E');

    const p = await payload(page);
    const mod = p.modifications.find((m) => m.textDiff && m.textDiff.changed);
    expect(mod, 'modificação com textDiff').toBeTruthy();
    expect(mod.textDiff.original.trim()).toBe(original);
    expect(mod.textDiff.current).toBe('Título editado no E2E');
    expect(mod.canvasActions).toContain('text-edited');
    expect(errors).toEqual([]);
  });

  test('Esc durante a edição inline cancela e restaura o texto original', async ({ page }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    const original = await title.textContent();
    const { x, y } = await centerOf(page, '#card-1-title');

    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', /true|plaintext-only/);
    await page.keyboard.press('Control+a');
    await page.keyboard.type('texto descartado');
    await page.keyboard.press('Escape');

    await expect(title).toHaveText(original.trim());
    await expect(title).not.toHaveAttribute('contenteditable');
    const p = await payload(page);
    expect(p.modifications.filter((m) => m.textDiff && m.textDiff.changed)).toHaveLength(0);
  });

  test('sair da edição clicando em outro elemento também deixa o atributo ausente', async ({ page }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    const { x, y } = await centerOf(page, '#card-1-title');
    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', /true|plaintext-only/);

    await page.mouse.click(...Object.values(await centerOf(page, '#cta-btn')));
    await expect.poll(() => title.evaluate((el) => el.isContentEditable)).toBe(false);
    await expect(title).not.toHaveAttribute('contenteditable');
  });

  test('um contenteditable original do elemento é restaurado (valor anterior preservado)', async ({ page }) => {
    await openCanvas(page);
    const title = page.locator('#card-1-title');
    await title.evaluate((el) => el.setAttribute('contenteditable', 'inherit'));
    const { x, y } = await centerOf(page, '#card-1-title');
    await page.mouse.dblclick(x, y);
    await expect(title).toHaveAttribute('contenteditable', /true|plaintext-only/);
    await page.keyboard.press('Escape');
    await expect(title).toHaveAttribute('contenteditable', 'inherit');
  });
});
