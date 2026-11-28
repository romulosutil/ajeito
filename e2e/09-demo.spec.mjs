import { AJEITO_PORT, test, expect, openCanvas, pressAt, selectedId } from './helpers.mjs';

test('demo.html real: CLI injeta, Chrome seleciona o CTA e abre o HUD', async ({ page, errors }) => {
  // O demo fornece a configuração e este smoke cobre a injeção sem baixar o compilador da CDN.
  await page.route('https://cdn.tailwindcss.com/', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.tailwind = {};',
  }));

  await openCanvas(page, '/demo.html');
  await expect(page.locator('script[data-ajeito="true"]')).toHaveAttribute('src', `http://localhost:${AJEITO_PORT}/ajeito-canvas.js`);
  expect(await page.evaluate(() => window.tailwind.config.theme.extend.colors.brand[500])).toBe('#6366f1');

  await pressAt(page, '#cta-btn');
  await expect.poll(() => selectedId(page)).toBe('cta-btn');
  await expect(page.locator('.ajeito-hud')).toBeVisible();
  expect(errors).toEqual([]);
});
