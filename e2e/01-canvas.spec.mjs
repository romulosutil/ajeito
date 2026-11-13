import { test, expect, openCanvas } from './helpers.mjs';

test.describe('canvas: injeção', () => {
  test('injeta o shadow host e a barra, sem erros de console', async ({ page, errors }) => {
    await openCanvas(page);

    const host = await page.evaluate(() => {
      const el = document.getElementById('ajeito-root');
      return { exists: !!el, hasShadow: !!el?.shadowRoot, mode: el?.shadowRoot?.mode };
    });
    expect(host).toEqual({ exists: true, hasShadow: true, mode: 'open' });

    await expect(page.locator('#ajeito-btn-mode')).toBeVisible();
    await expect(page.locator('#ajeito-btn-undo')).toBeVisible();
    // A instância global do canvas foi criada.
    expect(await page.evaluate(() => typeof window.__AJEITO_INSTANCE__)).toBe('object');
    // O canal SSE conecta ao servidor de teste (redirecionado de :4747 para :4799).
    await expect(page.locator('#ajeito-sse-status')).toHaveClass(/ajeito-sse-pill--connected/);

    expect(errors).toEqual([]);
  });
});
