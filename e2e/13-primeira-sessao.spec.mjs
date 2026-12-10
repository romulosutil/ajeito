import { test, expect, openCanvas, SERVER, selectedId } from './helpers.mjs';

async function tabTo(page, locator, limit = 100) {
  for (let i = 0; i < limit; i++) {
    if (await locator.isVisible() && await locator.evaluate((el) => el.getRootNode().activeElement === el)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Controle inalcançável com Tab: ${locator}`);
}

async function chooseLayer(page, search, id, multiple = false) {
  const input = page.getByRole('textbox', { name: 'Buscar camada' });
  if (!await input.isVisible()) await page.keyboard.press('Alt+l');
  await expect(input).toBeFocused();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(search);
  await page.keyboard.press('ArrowDown');
  const row = page.getByRole('row', { name: new RegExp(` #${id}(?:\\.| |$)`) });
  await expect(row).toBeFocused();
  await page.keyboard.press(multiple ? 'Shift+Enter' : 'Enter');
  await expect(row).toHaveAttribute('aria-selected', 'true');
  return row;
}

async function editSelection(page) {
  await tabTo(page, page.getByRole('button', { name: 'Editar seleção' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tab', { name: 'Design' })).toBeFocused();
}

test('só teclado seleciona, edita cor e texto, revisa e envia', async ({ page, request, errors }) => {
  await openCanvas(page);
  await expect(page.locator('.ajeito-send-status')).toContainText('Camadas');
  await chooseLayer(page, 'Começar Agora', 'cta-btn');
  await expect.poll(() => selectedId(page)).toBe('cta-btn');
  await editSelection(page);
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Código' })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'ajeito-hud-tab-dev');
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab', { name: 'Design' })).toBeFocused();

  const palette = page.getByRole('button', { name: 'Paleta Tailwind' });
  await tabTo(page, palette);
  await page.keyboard.press('Enter');
  const black = page.getByRole('button', { name: 'black', exact: true });
  await tabTo(page, black);
  await page.keyboard.press('Enter');
  await expect(page.locator('#cta-btn')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  const editText = page.getByRole('button', { name: 'Editar texto', exact: true });
  if (!await editText.isVisible()) {
    await tabTo(page, page.locator('[data-accordion-header="typography"]'));
    await page.keyboard.press('Enter');
  }
  await tabTo(page, editText);
  await page.keyboard.press('Enter');
  await page.keyboard.type('Texto descartado');
  await page.keyboard.press('Escape');
  await expect(page.locator('#cta-btn')).toHaveText('Começar Agora');
  await expect(editText).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Emitir pedido');
  await page.keyboard.press('Enter');
  await expect(page.locator('#cta-btn')).toHaveText('Emitir pedido');
  await expect(editText).toBeFocused();

  let posts = 0;
  page.on('request', (req) => { if (new URL(req.url()).pathname === '/apply' && req.method() === 'POST') posts++; });
  const review = page.getByRole('button', { name: /Revisar alterações/ });
  await tabTo(page, review);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Revisar alterações' });
  await expect(dialog).toBeVisible();
  expect(posts).toBe(0);
  await tabTo(page, dialog.locator('summary').first());
  await page.keyboard.press('Enter');
  await expect(dialog).toContainText('Começar Agora → Emitir pedido');
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();

  const wait = request.get(`${SERVER}/wait?timeout=12`);
  await expect(page.locator('#ajeito-sse-status')).not.toHaveClass(/ajeito-sse-pill--idle/);
  await page.keyboard.press('Enter');
  await tabTo(page, dialog.getByRole('button', { name: 'Confirmar envio' }));
  await page.keyboard.press('Enter');
  const payload = await (await wait).json();
  expect(payload.modifications[0].textDiff.current).toBe('Emitir pedido');
  expect(posts).toBe(1);
  await request.post(`${SERVER}/events`, { data: {
    event: 'apply-status', target: 'browser', data: { phase: 'done', attemptId: payload.attemptId },
  } });
  await expect(page.locator('.ajeito-send-status')).toContainText('Concluído');
  expect(errors).toEqual([]);
});

test('busca direta, navegação em árvore, multisseleção e alcance da lista', async ({ page }) => {
  await openCanvas(page);
  await chooseLayer(page, 'Paleta Tailwind Oficial', 'card-2-title');
  await expect(page.getByRole('row')).toHaveCount(1);
  const search = page.getByRole('textbox', { name: 'Buscar camada' });
  await tabTo(page, search);
  await chooseLayer(page, 'card-2', 'card-2');
  await tabTo(page, search);
  await chooseLayer(page, 'card-1', 'card-1', true);
  await expect(page.locator('.ajeito-hud-multi-banner')).toContainText('2 itens');
  await editSelection(page);
  const scope = page.locator('#ajeito-hud-scope-summary');
  await expect(scope).toContainText('3 itens da lista');
  await tabTo(page, scope);
  await page.keyboard.press('Enter');
  const single = page.getByRole('button', { name: 'Só este', exact: true });
  await tabTo(page, single);
  await page.keyboard.press('Space');
  await expect(scope).toContainText('Só este item');
  await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(0);
  await expect(single).toBeFocused();
});

test('árvore abre e recolhe com setas e devolve foco a Camadas', async ({ page }) => {
  await openCanvas(page);
  await page.keyboard.press('Alt+l');
  await expect(page.getByRole('textbox', { name: 'Buscar camada' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const header = page.getByRole('row', { name: 'header M', exact: true });
  await expect(header).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await expect(header).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  const brand = page.getByRole('row', { name: 'span.brand M .brand', exact: true });
  await expect(brand).toBeFocused();
  await expect(brand).toHaveAttribute('aria-description', 'Ajeito Studio');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Camadas', exact: true })).toBeFocused();
});

test('gaveta de camadas usa treegrid acessível, busca plana e foco por teclado em linhas bloqueadas/ocultas', async ({ page }) => {
  await openCanvas(page);
  await page.keyboard.press('Alt+l');
  const treegrid = page.getByRole('treegrid', { name: 'Árvore de camadas' });
  await expect(treegrid).toHaveAttribute('aria-multiselectable', 'true');

  // Busca achata linhas sem role="group" nem aria-expanded; limpar restaura aria-expanded
  const search = page.getByRole('textbox', { name: 'Buscar camada' });
  await search.fill('cta-btn');
  const ctaRow = page.getByRole('row', { name: '#cta-btn A #cta-btn', exact: true });
  await expect(ctaRow).toBeVisible();
  await expect(treegrid.locator('[role="group"]')).toHaveCount(0);
  await expect(ctaRow).not.toHaveAttribute('aria-expanded');
  await expect(ctaRow.locator('[role="gridcell"]')).toHaveCount(2);

  await search.fill('');
  const headerRow = page.getByRole('row', { name: 'header M', exact: true });
  await expect(headerRow).toHaveAttribute('aria-expanded', 'true');

  // Bloqueia #cta-btn e valida que Tab alcança Ocultar e Desbloquear mesmo com a linha bloqueada
  await page.keyboard.press('ArrowDown'); // header
  await page.keyboard.press('ArrowDown'); // span.brand
  await page.keyboard.press('ArrowDown'); // #cta-btn
  await expect(ctaRow).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(ctaRow.getByRole('button', { name: 'Ocultar na prévia' })).toBeFocused();
  await page.keyboard.press('Tab');
  const lockBtn = ctaRow.getByRole('button', { name: 'Bloquear seleção' });
  await expect(lockBtn).toBeFocused();
  await page.keyboard.press('Enter');

  const unlockBtn = ctaRow.getByRole('button', { name: 'Desbloquear seleção' });
  await expect(unlockBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(unlockBtn).toBeFocused();
  await expect(ctaRow).toHaveClass(/ajeito-layer-item--locked/);

  // Sai e volta para a linha bloqueada via teclado: botão Ocultar continua alcançável e visível
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(ctaRow).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('row', { name: 'span.brand M .brand', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(ctaRow).toBeFocused();
  const hideBtn = ctaRow.getByRole('button', { name: 'Ocultar na prévia' });
  await expect(hideBtn).toHaveCSS('opacity', '1');
  await expect(hideBtn).not.toHaveCSS('visibility', 'hidden');
  await page.keyboard.press('Tab');
  await expect(hideBtn).toBeFocused();
});

for (const width of [320, 390, 768, 1280]) {
  test(`barra e fechamento alcançáveis em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await openCanvas(page);
    const cta = page.getByRole('button', { name: 'Ajeitar código' });
    await expect(cta).toBeInViewport({ ratio: 1 });
    await chooseLayer(page, 'Começar Agora', 'cta-btn');
    await editSelection(page);
    const close = page.locator('#ajeito-hud-close');
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect(cta).toBeInViewport({ ratio: 1 });
    await tabTo(page, close);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Camadas', exact: true })).toBeFocused();
    await expect(close).toBeHidden();
  });
}

test('zoom de 200% preserva ação principal e fechamento do HUD', async ({ page, context }) => {
  await openCanvas(page);
  await chooseLayer(page, 'Começar Agora', 'cta-btn');
  await editSelection(page);
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await expect.poll(() => page.evaluate(() => visualViewport.scale)).toBe(2);
  await expect.poll(() => page.evaluate(() => {
    const shadow = document.querySelector('#ajeito-root').shadowRoot;
    return ['#ajeito-btn-apply', '#ajeito-hud-close'].every((id) => {
      const rect = shadow.querySelector(id).getBoundingClientRect();
      return rect.left >= visualViewport.offsetLeft && rect.right <= visualViewport.offsetLeft + visualViewport.width &&
        rect.top >= visualViewport.offsetTop && rect.bottom <= visualViewport.offsetTop + visualViewport.height;
    });
  })).toBe(true);
});

test('dimensão no HUD gera um Undo e descarte exige confirmação', async ({ page }) => {
  await openCanvas(page);
  await chooseLayer(page, 'Começar Agora', 'cta-btn');
  await editSelection(page);
  const width = page.getByRole('spinbutton', { name: 'Largura (px)' });
  if (!await width.isVisible()) {
    await tabTo(page, page.locator('[data-accordion-header="spacing"]'));
    await page.keyboard.press('Enter');
  }
  await tabTo(page, width);
  const undoCount = () => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().getUndoCount());
  const before = await undoCount();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('161');
  await page.keyboard.press('Enter');
  await expect(page.locator('#cta-btn')).toHaveCSS('width', '160px');
  await expect.poll(undoCount).toBe(before + 1);
  await expect(width).toBeFocused();
  const discard = page.getByRole('button', { name: 'Descartar alterações' });
  await tabTo(page, discard);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Descartar alterações' });
  await expect(dialog).toContainText('1 elemento');
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(discard).toBeFocused();
  await page.keyboard.press('Enter');
  await tabTo(page, dialog.getByRole('button', { name: 'Descartar alterações' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Ajeitar código' })).toHaveAttribute('aria-disabled', 'true');
});

test('Esc reverte o arraste numérico e mantém a edição anterior', async ({ page }) => {
  await openCanvas(page);
  await chooseLayer(page, 'Começar Agora', 'cta-btn');
  await editSelection(page);
  await page.locator('#ajeito-color-bg').fill('#047857');
  const layout = page.locator('[data-accordion-header="spacing"]');
  const label = page.locator('#ajeito-scrubber-padding .ajeito-scrubber-label');
  if (!await label.isVisible()) await layout.click();
  await label.evaluate((el) => { el.requestPointerLock = () => Promise.reject(new Error('sem pointer lock')); });
  await label.scrollIntoViewIfNeeded();
  const target = page.locator('#cta-btn');
  const padding = await target.evaluate((el) => getComputedStyle(el).paddingTop);
  const undoCount = () => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().getUndoCount());
  const before = await undoCount();
  const box = await label.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, { steps: 3 });
  await expect.poll(undoCount).toBeGreaterThan(before);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(target).toHaveCSS('padding-top', padding);
  await expect(target).toHaveCSS('background-color', 'rgb(4, 120, 87)');
  await expect.poll(undoCount).toBe(before);
});

test('revalida revisão ampla antes de enviar e escapa os valores da página', async ({ page, request }) => {
  await openCanvas(page);
  await page.evaluate(() => {
    const app = window.__AJEITO_INSTANCE__;
    const element = document.querySelector('#cta-btn');
    app.getSelectionEngine().selectElementProgrammatically(element);
    app.getStore().recordTextChange(element, element.textContent, '<img src=x onerror=alert(1)>');
    app.getStore().setElementTargetScope(element, 'component-definition');
  });
  const cta = page.getByRole('button', { name: 'Ajeitar código' });
  await cta.click();
  const dialog = page.getByRole('dialog', { name: 'Revisar alterações' });
  await expect(dialog).toContainText('Componente em todo o produto');
  await dialog.locator('summary').first().click();
  await expect(dialog).toContainText('<img src=x onerror=alert(1)>');
  await expect(dialog.locator('img')).toHaveCount(0);
  let posted = 0;
  page.on('request', (req) => { if (new URL(req.url()).pathname === '/apply' && req.method() === 'POST') posted++; });
  await page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().recordStyleChange(document.querySelector('#cta-btn'), 'color', '#cccccc'));
  const confirm = dialog.getByRole('button', { name: 'Confirmar envio' });
  await confirm.click();
  await expect(dialog).toContainText('O rascunho mudou');
  expect(posted).toBe(0);
  await confirm.click();
  const payload = await (await request.get(`${SERVER}/wait?timeout=5`)).json();
  expect(payload.modifications[0].targetScope).toBe('component-definition');
  expect(posted).toBe(1);
  await request.post(`${SERVER}/events`, { data: {
    event: 'apply-status', target: 'browser', data: { phase: 'done', attemptId: payload.attemptId },
  } });
});

function contrast(a, b) {
  const luminance = (css) => {
    const [r, g, blue] = css.match(/[\d.]+/g).map((value) => {
      const c = Number(value) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

test('contraste da barra atende texto e indicador de foco', async ({ page }) => {
  await openCanvas(page);
  await chooseLayer(page, 'Começar Agora', 'cta-btn');
  await editSelection(page);
  await page.locator('#ajeito-color-bg').fill('#047857');
  const cta = page.getByRole('button', { name: 'Ajeitar código' });
  await tabTo(page, cta);
  const values = await page.evaluate(() => {
    const root = document.querySelector('#ajeito-root').shadowRoot;
    const colors = (selector, pseudo) => {
      const element = root.querySelector(selector);
      const base = getComputedStyle(element);
      const text = getComputedStyle(element, pseudo).color;
      return { text, background: base.backgroundColor, outline: base.outlineColor, focus: element.matches(':focus-visible') };
    };
    return {
      active: colors('#ajeito-btn-mode'),
      apply: colors('#ajeito-btn-apply'),
      count: colors('#ajeito-btn-review'),
      placeholder: colors('#ajeito-input-notes', '::placeholder'),
    };
  });
  for (const value of Object.values(values)) expect(contrast(value.text, value.background)).toBeGreaterThanOrEqual(4.5);
  expect(values.apply.focus).toBeTruthy();
  expect(contrast(values.apply.outline, values.apply.background)).toBeGreaterThanOrEqual(3);
});
