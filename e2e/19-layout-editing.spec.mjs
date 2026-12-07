import { test, expect, openCanvas, rectOf } from './helpers.mjs';

test.beforeEach(async ({ page }) => {
  await openCanvas(page, '/layout-editing.html');
});

async function select(page, selectors) {
  await page.evaluate((selectors) => {
    const engine = window.__AJEITO_INSTANCE__.getSelectionEngine();
    const items = selectors.map((selector) => document.querySelector(selector));
    engine.selectElementProgrammatically(items[0]);
    for (const item of items.slice(1)) engine.selectElementProgrammatically(item, true);
  }, typeof selectors === 'string' ? [selectors] : selectors);
}

async function accordion(page, id) {
  const header = page.locator(`[data-accordion-header="${id}"]`);
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
  return header;
}

test('preenchimento do Flexbox divide o espaço restante e desfaz o conjunto', async ({ page }) => {
  for (const target of ['#fill-a', '#fill-b']) {
    await select(page, target);
    await accordion(page, 'spacing');
    await page.locator('#ajeito-dimension-mode-width').selectOption('fill');
    await expect(page.locator('#ajeito-dimension-mode-width')).toHaveValue('fill');
  }
  await expect(page.locator('#fill-a')).toHaveCSS('width', '165px');
  await expect(page.locator('#fill-b')).toHaveCSS('width', '165px');
  await expect(page.locator('#fill-fixed')).toHaveCSS('width', '70px');
  await page.locator('#ajeito-btn-undo').click();
  await expect(page.locator('#fill-b')).toHaveCSS('width', '70px');
  await expect(page.locator('#fill-b')).toHaveCSS('flex-basis', 'auto');
  await expect(page.locator('#fill-b')).toHaveCSS('flex-grow', '0');
  await page.locator('#ajeito-btn-redo').click();
  await expect(page.locator('#fill-b')).toHaveCSS('width', '165px');
});

test('Grid redimensiona divisão com o ponteiro e move o item para outra célula', async ({ page }) => {
  await select(page, '#layout-grid');
  await accordion(page, 'grid');
  await page.getByRole('button', { name: 'Editar divisões no canvas' }).click();
  const line = page.getByRole('button', { name: 'Divisão 1 de colunas' });
  let box;
  await expect.poll(async () => {
    box = await line.boundingBox();
    return Boolean(box);
  }).toBe(true);
  await page.mouse.move(box.x + box.width / 2, box.y + 14);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 20, box.y + 14, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('#layout-grid')).toHaveCSS('grid-template-columns', '110px 100px 150px');
  await select(page, '#grid-mover');
  const grid = await rectOf(page, '#layout-grid');
  await page.mouse.move(grid.x + 28, grid.y + 26);
  await page.mouse.down();
  await page.mouse.move(grid.x + 160, grid.y + 78, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#grid-mover')).toHaveCSS('grid-column-start', '2');
  await expect(page.locator('#grid-mover')).toHaveCSS('grid-row-start', '2');
  await page.locator('#ajeito-btn-undo').click();
  await expect(page.locator('#grid-mover')).toHaveCSS('grid-column-start', '1');
  await expect(page.locator('#grid-mover')).toHaveCSS('grid-row-start', '1');
});

test('guias de container persistem por rota sem gerar diff de CSS', async ({ page }) => {
  await select(page, '#layout-grid');
  await accordion(page, 'container-guides');
  await page.getByLabel('Colunas', { exact: true }).fill('3');
  await page.getByLabel('Linhas', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Adicionar grade' }).click();
  await expect(page.locator('.ajeito-container-guide > i')).toHaveCount(6);
  await expect(page.locator('#ajeito-btn-review')).toHaveText('0');
  await page.reload();
  await expect(page.locator('.ajeito-container-guide > i')).toHaveCount(6);
  await select(page, '#layout-grid');
  await accordion(page, 'container-guides');
  await page.getByRole('button', { name: 'Remover grade' }).click();
  await expect(page.locator('.ajeito-container-guide')).toHaveCount(0);
});

test('Smart Selection alinha as bordas e iguala a distância entre caixas', async ({ page }) => {
  await select(page, ['#layout-a', '#layout-b', '#layout-c']);
  await accordion(page, 'smart-selection');
  await page.getByRole('button', { name: 'Alinhar ao topo' }).click();
  await page.getByRole('button', { name: 'Distribuir horizontalmente' }).click();
  const [a, b, c] = await Promise.all(['#layout-a', '#layout-b', '#layout-c'].map((selector) => rectOf(page, selector)));
  expect(b.y).toBe(a.y);
  expect(c.y).toBe(a.y);
  expect(b.x - a.x - a.width).toBe(c.x - b.x - b.width);
  await page.locator('#ajeito-btn-undo').click();
  await page.locator('#ajeito-btn-undo').click();
  expect((await rectOf(page, '#layout-b')).y).not.toBe(a.y);
});

test('Estrutura insere, duplica, envolve, move e remove, com replay e revisão', async ({ page }) => {
  await select(page, '#structure-source');
  await accordion(page, 'structure');
  await page.getByLabel('Elemento', { exact: true }).selectOption('p');
  await page.getByLabel('Texto (opcional)', { exact: true }).fill('Rascunho');
  await page.getByRole('button', { name: 'Inserir no container' }).click();
  await expect(page.locator('#structure-source > p')).toHaveCount(4);
  await accordion(page, 'structure');
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click();
  await expect(page.locator('#structure-source > p')).toHaveCount(5);
  await select(page, ['#structure-source > p:nth-child(1)', '#structure-source > p:nth-child(2)']);
  await accordion(page, 'structure');
  await page.getByRole('button', { name: 'Envolver em container' }).click();
  await expect(page.locator('#structure-source > div > p')).toHaveText(['Um', 'Dois']);
  await accordion(page, 'structure');
  await page.getByRole('button', { name: 'Mover para container…' }).click();
  await select(page, '#structure-dest');
  await expect(page.locator('#structure-dest > div > p')).toHaveText(['Um', 'Dois']);
  await select(page, '#structure-source > p:first-child');
  await accordion(page, 'structure');
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.locator('#structure-source > p')).toHaveText(['Rascunho', 'Rascunho']);
  await page.reload();
  await expect(page.locator('#structure-dest > div > p')).toHaveText(['Um', 'Dois']);
  await expect(page.locator('#structure-source > p')).toHaveText(['Rascunho', 'Rascunho']);
  const actions = await page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload()
    .modifications.flatMap((item) => item.structureActions || []).sort((a, b) => a.sequence - b.sequence).map((item) => item.type));
  expect(actions).toEqual(['insert', 'duplicate', 'wrap', 'move', 'remove']);
  await page.getByRole('button', { name: 'Ajeitar código' }).click();
  await expect(page.getByRole('dialog')).toContainText('inserir elemento');
  await page.keyboard.press('Escape');
  await page.locator('#ajeito-btn-undo').click();
  await expect(page.locator('#structure-source > p:first-child')).toHaveText('Três');
});

test('Estrutura recupera a remoção de um container com edições anteriores', async ({ page }) => {
  const result = await page.evaluate(() => {
    const store = window.__AJEITO_INSTANCE__.getStore();
    const parent = document.querySelector('#structure-source');
    store.recordStructureEdit({ type: 'insert', parent, tag: 'p', text: 'Novo' });
    store.recordStructureEdit({ type: 'remove', targets: [parent] });
    const submitted = store.buildPayload();
    store.detachApplyDraft(submitted);
    return store.recoverApplyDraft(submitted);
  });
  expect(result).toEqual({ restored: 2, skipped: 0 });
  await expect(page.locator('#structure-source')).toHaveCount(0);
  await page.locator('#ajeito-btn-undo').click();
  await expect(page.locator('#structure-source > p')).toHaveText(['Um', 'Dois', 'Três', 'Novo']);
});

test('Estrutura desfaz a remoção de irmãos selecionados em ordem inversa', async ({ page }) => {
  await select(page, ['#structure-source > p:nth-child(2)', '#structure-source > p:nth-child(1)']);
  await accordion(page, 'structure');
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.locator('#structure-source > p')).toHaveText(['Três']);
  await page.locator('#ajeito-btn-undo').click();
  await expect(page.locator('#structure-source > p')).toHaveText(['Um', 'Dois', 'Três']);
});

test('Estrutura restaura o destino do refazer após mudanças posicionais', async ({ page }) => {
  await page.evaluate(() => {
    const store = window.__AJEITO_INSTANCE__.getStore();
    const source = document.querySelector('#structure-source');
    const destination = document.querySelector('#structure-dest');
    const first = source.firstElementChild;
    const before = source.lastElementChild;
    const item = destination.firstElementChild;
    store.recordStructureEdit({ type: 'move', targets: [first], parent: destination });
    store.recordStructureEdit({ type: 'move', targets: [item], parent: source, before });
    store.undoLastAction();
  });
  await page.reload();
  await expect(page.locator('#structure-source > p')).toHaveText(['Dois', 'Três']);
  await page.locator('#ajeito-btn-redo').click();
  await expect(page.locator('#structure-source > p')).toHaveText(['Dois', 'Destino', 'Três']);
});

test('Estrutura duplica um campo de formulário com referências internas próprias', async ({ page }) => {
  await page.evaluate(() => {
    const store = window.__AJEITO_INSTANCE__.getStore();
    const host = document.querySelector('#structure-source');
    const form = document.createElement('form');
    const field = document.createElement('div');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.id = 'structure-email';
    label.htmlFor = input.id;
    label.textContent = 'E-mail';
    label.dataset.ajeitoSlot = 'label';
    field.dataset.ajeitoProps = JSON.stringify({ label: { type: 'text', slot: 'label' } });
    field.dataset.ajeitoStateTarget = 'hover';
    field.append(label, input);
    form.append(field);
    host.append(form);
    store.recordStructureEdit({ type: 'duplicate', targets: [field] });
  });
  const fields = page.locator('#structure-source form > div');
  await expect(fields).toHaveCount(2);
  const copy = fields.nth(1);
  const originalId = await fields.nth(0).locator('input').getAttribute('id');
  const copiedId = await copy.locator('input').getAttribute('id');
  expect(copiedId).toBeTruthy();
  expect(copiedId).not.toBe(originalId);
  await expect(copy.locator('label')).toHaveAttribute('for', copiedId);
  await expect(copy.locator('label')).toHaveAttribute('data-ajeito-slot', 'label');
  await expect(copy).toHaveAttribute('data-ajeito-props', '{"label":{"type":"text","slot":"label"}}');
  await expect(copy).not.toHaveAttribute('data-ajeito-state-target', 'hover');
});

test('Estrutura mantém o texto e o CSS copiados depois de recarregar e refazer', async ({ page }) => {
  const copyDiffs = await page.evaluate(() => {
    const store = window.__AJEITO_INSTANCE__.getStore();
    const source = document.querySelector('#structure-source > p');
    source.innerHTML = '<strong>Editado</strong>';
    store.recordTextChange(source, 'Um', 'Editado', { originalHtml: 'Um', currentHtml: source.innerHTML });
    store.recordStyleChange(source.firstElementChild, 'color', 'rgb(12, 34, 56)');
    store.recordStructureEdit({ type: 'duplicate', targets: [source] });
    store.recordStyleChange(source.firstElementChild, 'color', 'rgb(65, 43, 21)');
    return store.buildPayload().modifications.filter((item) => item.selectorPath.startsWith('[data-ajeito-structure='));
  });
  expect(copyDiffs.some((item) => item.textDiff?.current === 'Editado')).toBe(true);
  expect(copyDiffs.some((item) => item.styleDiff.color?.after === 'rgb(12, 34, 56)')).toBe(true);

  const source = page.locator('#structure-source > p:first-child strong');
  const copy = page.locator('#structure-source > [data-ajeito-structure]');
  await page.reload();
  await expect(source).toHaveCSS('color', 'rgb(65, 43, 21)');
  await expect(copy.locator('strong')).toHaveText('Editado');
  await expect(copy.locator('strong')).toHaveCSS('color', 'rgb(12, 34, 56)');

  await page.locator('#ajeito-btn-undo').click();
  await page.locator('#ajeito-btn-undo').click();
  await expect(copy).toHaveCount(0);
  await page.reload();
  await page.locator('#ajeito-btn-redo').click();
  await expect(copy.locator('strong')).toHaveText('Editado');
  await expect(copy.locator('strong')).toHaveCSS('color', 'rgb(12, 34, 56)');
});

test('Estrutura mantém as variantes e os slots da cópia independentes da origem', async ({ page }) => {
  const copyDiff = await page.evaluate(() => {
    const store = window.__AJEITO_INSTANCE__.getStore();
    const source = document.querySelector('#structure-variant');
    store.recordComponentChange(source, 'size', 'lg');
    store.recordComponentChange(source, 'label', 'Texto copiado');
    store.recordStructureEdit({ type: 'duplicate', targets: [source] });
    store.recordComponentChange(source, 'size', 'sm');
    store.recordComponentChange(source, 'label', 'Texto novo');
    return store.buildPayload().modifications.find((item) => item.selectorPath.startsWith('[data-ajeito-structure='));
  });
  expect(copyDiff.componentPropsDiff.map(({ prop, after }) => [prop, after])).toEqual([
    ['size', 'lg'], ['label', 'Texto copiado'],
  ]);

  const copy = page.locator('#structure-components > [data-ajeito-structure]');
  await page.reload();
  await expect(page.locator('#structure-variant')).toHaveAttribute('data-size', 'sm');
  await expect(copy).toHaveAttribute('data-size', 'lg');
  await expect(copy.locator('[data-ajeito-slot="label"]')).toHaveText('Texto copiado');

  for (let i = 0; i < 3; i++) await page.locator('#ajeito-btn-undo').click();
  await expect(copy).toHaveCount(0);
  await page.reload();
  await page.locator('#ajeito-btn-redo').click();
  await expect(copy).toHaveAttribute('data-size', 'lg');
  await expect(copy.locator('[data-ajeito-slot="label"]')).toHaveText('Texto copiado');
});

test('Presets mudam a viewport real e preservam o rascunho ao retornar', async ({ page }) => {
  await page.locator('#ajeito-btn-more').click();
  await page.getByRole('button', { name: 'Presets de tela' }).click();
  const frame = page.frameLocator('iframe[data-ajeito-screen-preview]');
  await expect(frame.locator('#screen-query')).toHaveCSS('color', 'rgb(29, 40, 51)');
  await expect(page.locator('.ajeito-screen-preview [role="status"]')).toHaveText('390 px · xs');
  await frame.locator('#screen-query').evaluate((el) => {
    window.__AJEITO_INSTANCE__.getStore().recordStyleChange(el, 'opacity', '0.75');
  });
  await page.getByRole('button', { name: 'Tablet', exact: true }).click();
  await expect(frame.locator('#screen-query')).toHaveCSS('color', 'rgb(64, 75, 86)');
  await expect(page.locator('.ajeito-screen-preview [role="status"]')).toHaveText('768 px · md');
  await frame.locator('#screen-query').evaluate((el) => {
    window.__AJEITO_INSTANCE__.getStore().recordStyleChange(el, 'color', 'rgb(12, 34, 56)');
  });
  await page.getByRole('button', { name: 'Desktop', exact: true }).click();
  await expect(page.locator('.ajeito-screen-preview [role="status"]')).toHaveText('1440 px · xl');
  await frame.locator('#screen-query').evaluate((el) => { el.tabIndex = 0; });
  await frame.locator('#screen-query').press('Shift+Escape');
  await expect(page.locator('#screen-query')).toHaveCSS('color', 'rgb(12, 34, 56)');
  await expect(page.locator('#ajeito-btn-more')).toBeFocused();
  const editedWidth = () => page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload()
    .modifications.find((record) => record.selectorPath === '#screen-query')?.computedContext.activeBreakpointWidth);
  await expect.poll(editedWidth).toBe(768);
  await page.locator('#ajeito-btn-undo').click();
  await expect.poll(editedWidth).toBe(390);
  await page.locator('#ajeito-btn-redo').click();
  await expect.poll(editedWidth).toBe(768);
});

test('Presets compartilham o rascunho quando a rota atual foi aberta pela SPA', async ({ page }) => {
  await page.evaluate(() => history.pushState({}, '', '/layout-preview-route'));
  await page.locator('#screen-query').evaluate((el) => {
    window.__AJEITO_INSTANCE__.getStore().recordStyleChange(el, 'color', 'rgb(12, 34, 56)');
  });

  await page.locator('#ajeito-btn-more').click();
  await page.getByRole('button', { name: 'Presets de tela' }).click();
  const frame = page.frameLocator('iframe[data-ajeito-screen-preview]');
  await expect(frame.locator('#screen-query')).toHaveCSS('color', 'rgb(12, 34, 56)');
  await frame.locator('#screen-query').evaluate((el) => {
    window.__AJEITO_INSTANCE__.getStore().recordStyleChange(el, 'color', 'rgb(35, 56, 78)');
  });

  await page.getByRole('button', { name: 'Voltar à tela atual' }).click();
  await expect(page.locator('#screen-query')).toHaveCSS('color', 'rgb(35, 56, 78)');
  await expect(page).toHaveURL(/\/layout-preview-route$/);
});
