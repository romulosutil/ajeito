import { test, expect, openCanvas, pressAt, rectOf, selectedId } from './helpers.mjs';

test.describe('Alças acessíveis de canvas e controles de ponteiro único no HUD (WCAG 2.2)', () => {
  test('reordena irmãos por teclado na alça Mover e por clique único no HUD Estrutura', async ({ page, errors }) => {
    await openCanvas(page);
    const order = () => page.locator('#cards > .card').evaluateAll((els) => els.map((el) => el.id));

    await pressAt(page, '#card-2');
    await expect.poll(() => selectedId(page)).toBe('card-2');

    // Alça Mover é um <button type="button"> acessível
    const moveGrip = page.locator('.ajeito-move-grip');
    await expect(moveGrip).toBeVisible();
    await expect(moveGrip).toHaveAttribute('type', 'button');
    await expect(moveGrip).toHaveAttribute('aria-label', 'Mover elemento');

    // Ativa modo mover por teclado e reordena com seta para cima
    await moveGrip.focus();
    await page.keyboard.press('Enter');
    await expect(moveGrip).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.ajeito-move-popover')).toBeVisible();

    await page.keyboard.press('ArrowUp');
    await expect.poll(order).toEqual(['card-2', 'card-1', 'card-3']);

    // Escape fecha o modo mover sem perder a seleção
    await page.keyboard.press('Escape');
    await expect(moveGrip).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.ajeito-move-popover')).toBeHidden();
    expect(await selectedId(page)).toBe('card-2');

    // Reordena por clique único no HUD -> Estrutura -> Mover depois
    const structureHeader = page.locator('[data-accordion-header="structure"]');
    if ((await structureHeader.getAttribute('aria-expanded')) !== 'true') {
      await structureHeader.click();
    }
    const moveAfterBtn = page.locator('[data-ajeito-reorder="1"]');
    await expect(moveAfterBtn).toBeVisible();
    await moveAfterBtn.click();
    await expect.poll(order).toEqual(['card-1', 'card-2', 'card-3']);

    expect(errors).toEqual([]);
  });

  test('redimensiona, ajusta raio por canto e padding por lado via teclado sem acionar nudge global', async ({ page, errors }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1');
    await expect.poll(() => selectedId(page)).toBe('card-1');

    // 1. Resize handle com role="slider" e setas (não dispara nudge global do EventShield)
    const eastHandle = page.locator('.ajeito-handle--e');
    await expect(eastHandle).toHaveAttribute('role', 'slider');
    await expect(eastHandle).toHaveAttribute('tabindex', '0');
    await expect(eastHandle).toHaveAttribute('aria-label', 'Redimensionar borda direita');

    const beforeRect = await rectOf(page, '#card-1');
    const beforeMarginLeft = await page.locator('#card-1').evaluate((el) => getComputedStyle(el).marginLeft);
    await eastHandle.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');

    await expect.poll(async () => Math.round((await rectOf(page, '#card-1')).width)).toBeGreaterThan(Math.round(beforeRect.width));
    const afterMarginLeft = await page.locator('#card-1').evaluate((el) => getComputedStyle(el).marginLeft);
    expect(afterMarginLeft).toBe(beforeMarginLeft);

    // 2. Radius dot com Alt+ArrowRight desacopla só o canto superior esquerdo
    const nwDot = page.locator('.ajeito-radius-dot--nw');
    await expect(nwDot).toHaveAttribute('role', 'slider');
    await expect(nwDot).toHaveAttribute('tabindex', '0');
    await nwDot.focus();
    await page.keyboard.press('Alt+ArrowRight');
    await expect.poll(() => page.locator('#card-1').evaluate((el) => el.style.borderTopLeftRadius)).not.toBe('');

    // Sincronizado com HUD Borda -> Por canto
    const bordersHeader = page.locator('[data-accordion-header="borders"]');
    if ((await bordersHeader.getAttribute('aria-expanded')) !== 'true') {
      await bordersHeader.click();
    }
    await page.locator('#ajeito-radius-corners > summary').click();
    const tlInput = page.locator('#ajeito-input-radius-tl');
    await expect(tlInput).toBeVisible();
    await tlInput.fill('20');
    await tlInput.dispatchEvent('change');
    await expect.poll(() => nwDot.getAttribute('aria-valuenow')).toBe('20');

    // 3. Padding bar com ArrowUp e sincronizado com HUD Layout -> Por lado
    const topBar = page.locator('.ajeito-padding-bar[data-side="top"]');
    await expect(topBar).toHaveAttribute('role', 'slider');
    await expect(topBar).toHaveAttribute('tabindex', '0');
    await topBar.focus();
    const beforePt = Number(await topBar.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowUp');
    await expect.poll(async () => Number(await topBar.getAttribute('aria-valuenow'))).toBeGreaterThan(beforePt);

    const layoutHeader = page.locator('[data-accordion-header="spacing"]');
    if ((await layoutHeader.getAttribute('aria-expanded')) !== 'true') {
      await layoutHeader.click();
    }
    await page.locator('#ajeito-padding-sides > summary').click();
    const ptInput = page.locator('#ajeito-input-padding-top');
    await expect(ptInput).toBeVisible();
    await ptInput.fill('28');
    await ptInput.dispatchEvent('change');
    await expect.poll(() => topBar.getAttribute('aria-valuenow')).toBe('28');

    // 4. Nudge de 4 direções por clique único no HUD
    const nudgeRight = page.locator('[data-hud-nudge="right"]');
    const nudgeBox = await nudgeRight.boundingBox();
    expect(nudgeBox.width).toBeGreaterThanOrEqual(24);
    expect(nudgeBox.height).toBeGreaterThanOrEqual(24);
    await nudgeRight.click();
    await expect.poll(() => page.locator('#card-1').evaluate((el) => parseFloat(getComputedStyle(el).marginLeft))).toBeGreaterThan(0);

    expect(errors).toEqual([]);
  });

  test('reposiciona o Floating HUD pelo menu Posição do painel e pelas setas sem arrastar', async ({ page, errors }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1');
    await expect.poll(() => selectedId(page)).toBe('card-1');

    const posBtn = page.locator('#ajeito-hud-position');
    await expect(posBtn).toBeVisible();
    await expect(posBtn).toHaveAttribute('aria-label', 'Posição do painel');
    const posBox = await posBtn.boundingBox();
    expect(posBox.width).toBeGreaterThanOrEqual(24);
    expect(posBox.height).toBeGreaterThanOrEqual(24);

    // Abre menu e escolhe Esquerda
    await posBtn.click();
    const leftItem = page.locator('.ajeito-menu-item[data-hud-position="left"]');
    await expect(leftItem).toBeVisible();
    await leftItem.click();
    await expect.poll(async () => Math.round((await rectOf(page, '.ajeito-hud')).x)).toBeLessThan(40);

    // Escolhe Direita
    await posBtn.click();
    await page.locator('.ajeito-menu-item[data-hud-position="right"]').click();
    await expect.poll(async () => Math.round((await rectOf(page, '.ajeito-hud')).x)).toBeGreaterThan(600);

    // Nudge por setas enquanto #ajeito-hud-position está focado
    await posBtn.focus();
    const beforeX = (await rectOf(page, '.ajeito-hud')).x;
    await page.keyboard.press('ArrowLeft');
    await expect.poll(async () => (await rectOf(page, '.ajeito-hud')).x).toBeLessThan(beforeX);

    expect(errors).toEqual([]);
  });
});
