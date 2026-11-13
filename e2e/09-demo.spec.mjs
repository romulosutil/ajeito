// Smoke contra o demo.html REAL da raiz. Ele carrega o Tailwind via CDN: sem internet o spec é
// pulado (a suíte principal usa a fixture offline e não depende de rede).
import { test, expect, openCanvas, pressAt, selectedId } from './helpers.mjs';

async function tailwindCdnReachable() {
  try {
    const res = await fetch('https://cdn.tailwindcss.com', { signal: AbortSignal.timeout(4000) });
    return res.ok;
  } catch {
    return false;
  }
}

test('demo.html real: canvas injeta, seleciona o CTA e abre o HUD', async ({ page, errors }) => {
  test.skip(!(await tailwindCdnReachable()), 'sem internet: Tailwind CDN do demo.html indisponível');

  await openCanvas(page, '/demo.html');
  await page.waitForFunction(() => typeof window.tailwind !== 'undefined');

  await pressAt(page, '#cta-btn');
  await expect.poll(() => selectedId(page)).toBe('cta-btn');
  await expect(page.locator('.ajeito-hud')).toBeVisible();
  expect(errors).toEqual([]);
});
