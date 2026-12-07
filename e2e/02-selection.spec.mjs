import { test, expect, openCanvas, centerOf, pressAt, rectOf, selectedId } from './helpers.mjs';

test.describe('seleção', () => {
  test('clicar num elemento o seleciona e o HUD aparece', async ({ page, errors }) => {
    await openCanvas(page);
    const hud = page.locator('.ajeito-hud');
    await expect(hud).toBeHidden();

    await pressAt(page, '#card-1-title');

    await expect(hud).toBeVisible();
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    await expect(hud.locator('.ajeito-hud-name')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('ícone e rótulo selecionam o botão, inclusive quando o contêiner já está selecionado', async ({ page }) => {
    await openCanvas(page);
    await page.locator('#cta-btn').evaluate(button => {
      document.querySelector('#card-1').appendChild(button);
      Object.assign(button.style, { display: 'inline-flex', alignItems: 'center', gap: '8px' });
      button.innerHTML = `
        <span id="cta-label"><strong>Começar Agora</strong></span>
        <span><svg width="20" height="20" viewBox="0 0 20 20"><path id="cta-icon" d="M0 0h20v20H0z"/></svg></span>`;
      button.addEventListener('click', () => { button.dataset.activated = 'true'; });
      window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(button.parentElement);
    });
    await pressAt(page, '#cta-label strong');
    await expect.poll(() => selectedId(page)).toBe('cta-btn');
    await expect.poll(() => page.evaluate(() =>
      window.__AJEITO_INSTANCE__.getSelectionEngine().getHoveredElement()?.id
    )).toBe('cta-btn');

    await page.waitForTimeout(500); // Fora da janela de duplo clique.
    await pressAt(page, '#cta-icon');
    expect(await selectedId(page)).toBe('cta-btn');
    expect(await page.locator('#cta-btn').getAttribute('data-activated')).toBeNull();

    const { x, y } = await centerOf(page, '#cta-label strong');
    await page.mouse.dblclick(x, y);
    await expect(page.locator('#cta-label strong')).toHaveAttribute('contenteditable', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#cta-btn #cta-icon')).toBeAttached();
  });

  test('seleciona controles com conteúdo aninhado e preserva a seleção de cards com link sobreposto', async ({ page }) => {
    await openCanvas(page);
    await page.locator('main').evaluate(main => {
      main.insertAdjacentHTML('afterbegin', `<div style="display:flex;gap:24px;align-items:center">
        <div id="link-wrapper" style="display:inline-flex">
          <a id="header-link" href="#destino" style="display:block;padding:8px 16px"><span id="link-label">Catálogo</span></a>
        </div>
        <div role="button" id="role-button" style="display:inline-block;padding:8px"><span id="role-label">Abrir</span></div>
        <div id="link-card" style="display:inline-block;position:relative;width:100px;height:40px">
          <a id="overlay-link" href="#destino" style="position:absolute;inset:0"><span id="overlay-label">Ver card</span></a>
        </div>
        <div id="svg-wrapper" style="display:inline-block">
          <svg width="24" height="24"><path id="standalone-icon" d="M0 0h24v24H0z"/></svg>
        </div>
      </div>`);
    });

    await pressAt(page, '#link-label');
    expect(await selectedId(page)).toBe('header-link');
    await page.keyboard.press('Escape');
    await pressAt(page, '#role-label');
    expect(await selectedId(page)).toBe('role-button');
    await page.keyboard.press('Escape');
    await pressAt(page, '#overlay-label');
    expect(await selectedId(page)).toBe('link-card');
    await pressAt(page, '#overlay-label');
    expect(await selectedId(page)).toBe('overlay-link');
    await page.keyboard.press('Escape');
    await pressAt(page, '#standalone-icon');
    expect(await selectedId(page)).toBe('svg-wrapper');
  });

  test('as alças de padding acompanham a seleção ao rolar a página e um contêiner', async ({ page }) => {
    await openCanvas(page);
    await page.locator('footer').evaluate(el => { el.style.marginBottom = '800px'; });
    await page.locator('#cards').evaluate(el => {
      Object.assign(el.style, {
        height: '150px',
        gridTemplateColumns: 'repeat(3, 350px)',
        overflow: 'auto',
      });
    });

    const card = await rectOf(page, '#card-1');
    await page.mouse.click(card.x + 30, card.y + 14);
    await expect.poll(() => selectedId(page)).toBe('card-1');
    await expect(page.locator('.ajeito-padding-bar')).toHaveCount(4);

    const expectHandlesAtSelection = async () => {
      const selectedRect = await rectOf(page, '#card-1');
      await expect.poll(() => rectOf(page, '.ajeito-gizmo-layer')).toEqual(selectedRect);
      await expect(page.locator('.ajeito-padding-bar').first()).toBeVisible();
      return selectedRect;
    };
    await expectHandlesAtSelection();

    await page.evaluate(() => window.scrollBy(0, 100));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(100);
    const afterPageScroll = await expectHandlesAtSelection();
    expect(afterPageScroll.y).toBe(card.y - 100);

    await page.locator('#cards').evaluate(el => el.scrollBy(16, 40));
    const afterContainerScroll = await expectHandlesAtSelection();
    expect(afterContainerScroll).toMatchObject({
      x: afterPageScroll.x - 16,
      y: afterPageScroll.y - 40,
    });
    expect(await selectedId(page)).toBe('card-1');
  });

  test('Shift+Click adiciona à multi-seleção e o HUD mostra o banner', async ({ page }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1-title');
    await expect.poll(() => selectedId(page)).toBe('card-1-title');

    await page.keyboard.down('Shift');
    await pressAt(page, '#card-1-text');
    await pressAt(page, '#box-title');
    await page.keyboard.up('Shift');

    await expect
      .poll(() =>
        page.evaluate(() =>
          window.__AJEITO_INSTANCE__.getSelectionEngine().getSelectedElements().map((e) => e.id)
        )
      )
      .toEqual(['card-1-title', 'card-1-text', 'box-title']);
    await expect(page.locator('.ajeito-hud-multi-banner')).toContainText('3 itens selecionados');
  });

  test('Esc limpa a seleção e esconde o HUD', async ({ page }) => {
    await openCanvas(page);
    await pressAt(page, '#hero-title');
    await expect(page.locator('.ajeito-hud')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.ajeito-hud')).toBeHidden();
    expect(await selectedId(page)).toBeNull();
  });
});
