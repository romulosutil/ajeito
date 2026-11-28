import { test, expect, openCanvas, centerOf, rectOf, selectedId } from './helpers.mjs';

test.use({ hasTouch: true, viewport: { width: 1280, height: 900 } });

async function touchDrag(session, from, to, end = 'touchEnd') {
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let step = 1; step <= 8; step++) {
    const x = from.x + (to.x - from.x) * step / 8;
    const y = from.y + (to.y - from.y) * step / 8;
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await session.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] });
}

test('deslizar sobre a página rola sem alterar a seleção', async ({ page }) => {
  await openCanvas(page);
  const session = await page.context().newCDPSession(page);
  await page.locator('footer').evaluate(el => { el.style.marginBottom = '800px'; });
  const card = await rectOf(page, '#card-2');
  const from = { x: card.x + 30, y: card.y + 14 };
  await touchDrag(session, { x: from.x, y: from.y + 130 }, from);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  expect(await selectedId(page)).toBeNull();
});

test('a alça Mover reordena com o dedo e pode ser cancelada', async ({ page }) => {
  await openCanvas(page);
  const session = await page.context().newCDPSession(page);
  const order = () => page.locator('#cards > .card').evaluateAll(cards => cards.map(el => el.id));
  const card = await rectOf(page, '#card-2');
  await page.touchscreen.tap(card.x + 30, card.y + 13);
  await expect.poll(() => selectedId(page)).toBe('card-2');
  const grip = await centerOf(page, '.ajeito-move-grip');
  const first = await rectOf(page, '#card-1');
  const destination = { x: first.x + 30, y: first.y + 40 };
  await touchDrag(session, grip, destination, 'touchCancel');
  expect(await order()).toEqual(['card-1', 'card-2', 'card-3']);
  await expect(page.locator('#card-2')).toHaveCSS('opacity', '1');

  await touchDrag(session, grip, destination);
  await expect.poll(order).toEqual(['card-2', 'card-1', 'card-3']);
  expect(await selectedId(page)).toBe('card-2');
});

test('redimensiona pela alça e move o painel com o dedo', async ({ page }) => {
  await openCanvas(page);
  const session = await page.context().newCDPSession(page);
  const card = await rectOf(page, '#card-1');
  await page.touchscreen.tap(card.x + 30, card.y + 14);
  await expect.poll(() => selectedId(page)).toBe('card-1');
  await expect(page.locator('.ajeito-handle--s')).toBeVisible();
  const handle = await centerOf(page, '.ajeito-handle--s');
  await touchDrag(session, handle, { x: handle.x, y: handle.y + 72 });
  await expect.poll(async () => (await rectOf(page, '#card-1')).height).toBeGreaterThan(card.height + 50);

  const header = await rectOf(page, '#ajeito-hud-drag');
  const panel = await rectOf(page, '.ajeito-hud');
  const from = { x: header.x + 30, y: header.y + header.height / 2 };
  await touchDrag(session, from, { x: from.x + 110, y: from.y - 36 });
  await expect.poll(async () => (await rectOf(page, '.ajeito-hud')).x).toBeGreaterThan(panel.x + 80);
});

test('Selecionar vários permite combinar toque e mouse sem Shift', async ({ page }) => {
  await openCanvas(page);
  const mode = page.getByRole('button', { name: 'Selecionar vários elementos' });
  await mode.tap();
  await expect(mode).toHaveAttribute('aria-pressed', 'true');
  const first = await rectOf(page, '#card-1');
  const third = await rectOf(page, '#card-3');
  await page.touchscreen.tap(first.x + 30, first.y + 13);
  await page.mouse.click(third.x + 30, third.y + 13);
  const selected = () => page.evaluate(() =>
    window.__AJEITO_INSTANCE__.getSelectionEngine().getSelectedElements().map(el => el.id));
  await expect.poll(selected).toEqual(['card-1', 'card-3']);

  await page.touchscreen.tap(first.x + 30, first.y + 13);
  await expect.poll(selected).toEqual(['card-3']);
  await page.getByRole('button', { name: 'Interagir', exact: true }).tap();
  await page.getByRole('button', { name: 'Editar', exact: true }).tap();
  await expect(mode).toHaveAttribute('aria-pressed', 'false');

  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.locator('#ajeito-btn-apply')).toBeInViewport({ ratio: 1 });
  await expect(mode).toBeInViewport({ ratio: 1 });
});
