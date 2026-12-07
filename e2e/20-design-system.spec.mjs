import { SERVER, expect, openCanvas, test } from './helpers.mjs';

async function select(page, selector) {
  await page.evaluate((target) => window.__AJEITO_INSTANCE__.getSelectionEngine()
    .selectElementProgrammatically(document.querySelector(target)), selector);
}

async function openSection(page, name) {
  const header = page.locator(`[data-accordion-header="${name}"]`);
  if (await header.getAttribute('aria-expanded') !== 'true') await header.click();
}

function draft(page) {
  return page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().buildPayload());
}

test('variantes da instância, texto e visibilidade entram no histórico, na revisão e no envio', async ({ page, errors }) => {
  await openCanvas(page, '/design-system.html');
  await select(page, '#action [data-ajeito-slot="label"]');
  await openSection(page, 'component-variants');
  await page.getByRole('button', { name: 'Selecionar instância' }).click();
  await openSection(page, 'component-variants');
  const variants = page.locator('#ajeito-accordion-body-component-variants');
  await expect(variants.getByLabel('Evento', { exact: true })).toHaveCount(0);
  await variants.getByLabel('Tamanho', { exact: true }).selectOption('lg');
  await variants.getByLabel('Variante', { exact: true }).selectOption('outline');
  await page.getByLabel('Estado da instância').selectOption('pending');
  await page.getByLabel('Desativar instância').check();
  await page.getByLabel('Mostrar ícone').uncheck();
  await page.getByLabel('Rótulo', { exact: true }).fill('<Salvar agora>');
  await page.getByRole('button', { name: 'Aplicar Rótulo' }).click();

  const action = page.locator('#action');
  const label = action.locator('[data-ajeito-slot="label"]');
  await expect(action).toHaveCSS('padding-top', '14px');
  await expect(action).toHaveCSS('border-top-width', '3px');
  await expect(action).toHaveCSS('opacity', '0.6');
  await expect(action).toBeDisabled();
  await expect(action.locator('[data-ajeito-slot="icon"]')).toBeHidden();
  await expect(label).toHaveText('<Salvar agora>');
  await expect(page.locator('#other-action')).toHaveAttribute('data-size', 'md');

  await page.reload();
  await expect(label).toHaveText('<Salvar agora>');
  await expect(action).toHaveAttribute('data-size', 'lg');
  await page.locator('#ajeito-btn-undo').click();
  await expect(label).toHaveText('Salvar');
  await page.locator('#ajeito-btn-redo').click();
  await expect(label).toHaveText('<Salvar agora>');

  const payload = await draft(page);
  expect(payload.modifications).toHaveLength(1);
  expect(payload.modifications[0].componentPropsDiff).toEqual(expect.arrayContaining([
    { prop: 'size', type: 'choice', attribute: 'data-size', before: 'md', after: 'lg' },
    { prop: 'label', type: 'text', slot: 'label', before: 'Salvar', after: '<Salvar agora>' },
    { prop: 'showIcon', type: 'visibility', slot: 'icon', before: true, after: false },
  ]));

  await page.getByRole('button', { name: 'Ajeitar código' }).click();
  await page.getByText('Ver mudanças', { exact: true }).click();
  await expect(page.getByText('Componente · label · Salvar → <Salvar agora>', { exact: true })).toBeVisible();
  const request = page.waitForResponse((response) => response.url() === `${SERVER}/apply` && response.request().method() === 'POST');
  await page.getByRole('button', { name: /Confirmar envio|Substituir e enviar/ }).click();
  const sent = await request;
  expect(sent.ok()).toBe(true);
  expect(sent.request().postDataJSON().modifications[0].componentPropsDiff).toHaveLength(6);
  expect(errors).toEqual([]);
});

test('variantes preservam atributos autorais, texto multilinha e nós do framework', async ({ page }) => {
  await openCanvas(page, '/design-system.html');
  const owner = page.locator('#variant-edge');
  const label = owner.locator('[data-ajeito-slot="label"]');
  const text = page.getByRole('textbox', { name: 'Texto literal', exact: true });
  await select(page, '#variant-edge [data-ajeito-slot="label"]');
  await openSection(page, 'typography');
  await page.getByRole('button', { name: 'Editar texto', exact: true }).click();
  await expect(text).toBeFocused();
  await expect(label).not.toHaveAttribute('contenteditable');

  const choice = page.getByLabel('Tamanho opcional');
  await expect(choice.locator('option:checked')).toHaveText('Valor vazio');
  await choice.selectOption('');
  await expect(owner).not.toHaveAttribute('data-size');
  expect((await draft(page)).modifications[0].componentPropsDiff[0]).toMatchObject({ before: '', after: null });

  await expect(text).toHaveValue('Linha 1\nLinha 2');
  await text.fill('Novo texto\nSegunda linha');
  await page.getByRole('button', { name: 'Aplicar Texto literal' }).click();
  expect(await label.textContent()).toBe('Novo texto\nSegunda linha');
  expect(await label.evaluate((element) => element.firstChild.nodeType)).toBe(8);

  await page.getByLabel('Carregando').uncheck();
  await expect(owner).not.toHaveAttribute('data-loading');
  await page.reload();
  await expect(owner).not.toHaveAttribute('data-loading');
  await page.locator('#ajeito-btn-undo').click();
  await expect(owner).toHaveAttribute('data-loading', 'true');
  await page.locator('#ajeito-btn-undo').click();
  expect(await label.textContent()).toBe('Linha 1\nLinha 2');
  expect(await label.evaluate((element) => element.firstChild.nodeType)).toBe(8);

  await owner.evaluate((element) => element.setAttribute('data-ajeito-props', JSON.stringify({
    size: { type: 'boolean', label: 'Usar tamanho especial', attribute: 'data-size' },
  })));
  await select(page, '#variant-edge');
  await openSection(page, 'component-variants');
  await page.getByLabel('Usar tamanho especial').check();
  expect((await draft(page)).modifications[0].componentPropsDiff).toEqual([
    { prop: 'size', type: 'boolean', attribute: 'data-size', before: false, after: true },
  ]);
});

test('coleções organizam tokens e o vínculo acompanha seletores de tema e media queries', async ({ page, errors }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openCanvas(page, '/design-system.html');
  await select(page, '#action');
  await openSection(page, 'variables');
  const mode = page.getByLabel('Modo da página');
  const collection = page.getByLabel('Coleção', { exact: true });
  const token = page.getByLabel('Variável', { exact: true });
  await expect(token.locator('option[value="--space-control"]')).toHaveCount(0);
  await token.selectOption('--color-accent');
  await page.getByLabel('Destino da variável').fill('Marca');
  await page.getByRole('button', { name: 'Mover variável' }).click();
  await expect(collection).toHaveValue('Marca');
  expect((await draft(page)).modifications).toHaveLength(0);

  await mode.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#media-sample')).toHaveCSS('color', 'rgb(225, 226, 227)');
  await token.selectOption('--color-accent');
  await page.getByRole('button', { name: 'Vincular', exact: true }).click();
  const action = page.locator('#action');
  await expect(action).toHaveCSS('background-color', 'rgb(119, 178, 253)');
  const { styleDiff } = (await draft(page)).modifications[0];
  expect(styleDiff.backgroundColor).toMatchObject({ after: 'var(--color-accent)', tokenName: '--color-accent' });
  expect(styleDiff.backgroundColor.colorScheme).toBeUndefined();

  await mode.selectOption('alto-contraste');
  await expect(action).toHaveCSS('background-color', 'rgb(251, 150, 19)');
  await mode.selectOption('');
  await expect(action).toHaveCSS('background-color', 'rgb(34, 83, 205)');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#media-sample')).toHaveCSS('color', 'rgb(26, 27, 28)');

  await page.reload();
  await select(page, '#action');
  await openSection(page, 'variables');
  await collection.selectOption('Marca');
  await expect(token).toHaveValue('--color-accent');
  await page.getByRole('button', { name: 'Remover vínculo' }).click();
  await expect(action).toHaveCSS('background-color', 'rgb(210, 211, 212)');
  await page.locator('#ajeito-btn-undo').click();
  await expect(action).toHaveCSS('background-color', 'rgb(34, 83, 205)');
  expect(errors).toEqual([]);
});
