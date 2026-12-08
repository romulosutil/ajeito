import { test, expect, openCanvas, SERVER, modificationCount } from './helpers.mjs';

function status(page) {
  return page.locator('.ajeito-send-status [role="status"]');
}

async function edit(page, color, note) {
  await page.evaluate(() => window.__AJEITO_INSTANCE__.getSelectionEngine()
    .selectElementProgrammatically(document.querySelector('#cta-btn')));
  await page.locator('#ajeito-color-bg').fill(color);
  if (note) await page.locator('#ajeito-input-notes').fill(note);
}

async function apply(page) {
  const response = page.waitForResponse((r) => /\/apply(?:\?|$)/.test(r.url()) && r.request().method() === 'POST');
  await page.locator('#ajeito-btn-apply').click();
  return response;
}

async function listen(page, request) {
  const result = request.get(`${SERVER}/wait?timeout=12`);
  await expect(page.locator('#ajeito-sse-status')).toHaveClass(/ajeito-sse-pill--connected/);
  await expect(page.locator('#ajeito-sse-status')).not.toHaveClass(/ajeito-sse-pill--idle/);
  return { result };
}

async function report(request, payload, phase, message) {
  const response = await request.post(`${SERVER}/events`, {
    data: { event: 'apply-status', target: 'browser', data: { attemptId: payload.attemptId, phase, message, at: Date.now() } },
  });
  expect(response.ok()).toBeTruthy();
}

async function openHistory(page) {
  await page.getByRole('button', { name: 'Envios', exact: true }).click();
  return page.getByRole('dialog', { name: 'Envios' });
}

test.beforeEach(async ({ request }) => {
  const response = await request.get(`${SERVER}/apply-status`);
  if ((await response.json()).queue) await request.get(`${SERVER}/wait?timeout=1`);
});

test('entrega imediata, falha correlacionada e recuperação com clipboard negado', async ({ page, request, errors }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.reject(new Error('permission denied')) },
  }));
  await openCanvas(page);
  await edit(page, '#ff0000', 'nota da primeira tentativa');
  const { result } = await listen(page, request);
  expect((await apply(page)).ok()).toBeTruthy();
  const payload = await (await result).json();
  expect(payload.attemptId).toMatch(/^[\w-]{16,100}$/);
  expect(payload.userNotes).toBe('nota da primeira tentativa');
  await expect(status(page)).toContainText('Aguardando início da aplicação');
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await report(request, payload, 'working');
  await expect(page.locator('.ajeito-apply-lock')).toBeVisible();
  await report(request, payload, 'failed', 'Falha simulada');
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await expect(status(page)).toContainText('Falhou');
  await expect(await modificationCount(page)).toBe(0);

  const history = await openHistory(page);
  await history.getByRole('button', { name: 'Copiar alterações' }).click();
  const text = page.getByRole('textbox', { name: 'Alterações para copiar' });
  await expect(text).toBeFocused();
  await expect(text).toHaveValue(new RegExp(payload.attemptId));
  expect(await text.evaluate((el) => el.selectionEnd - el.selectionStart)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Envios' })).toBeFocused();

  await (await openHistory(page)).getByRole('button', { name: 'Recuperar alterações' }).click();
  await expect.poll(() => modificationCount(page)).toBe(1);
  await expect(page.locator('#ajeito-input-notes')).toHaveValue('nota da primeira tentativa');
  expect(errors).toEqual([]);
});

test('fila sobrevive ao reload e só o done do próprio lote consome as pendências', async ({ page, request }) => {
  await openCanvas(page);
  await edit(page, '#ee0000');
  const response = await apply(page);
  expect((await response.json()).deliveredToListeners).toBe(0);
  await expect(status(page)).toContainText('Na fila');
  await page.reload();
  await expect(status(page)).toContainText('Na fila');
  const history = await openHistory(page);
  await expect(history.getByText('No chat do projeto, envie')).toContainText('aplica o ajeito');
  await page.keyboard.press('Escape');
  const payload = await (await request.get(`${SERVER}/wait?timeout=5`)).json();
  await expect(status(page)).toContainText('Aguardando início da aplicação');
  await report(request, { attemptId: 'another-unrelated-attempt' }, 'done', 'Evento de outro lote');
  await expect(status(page)).toContainText('Aguardando início da aplicação');
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await report(request, payload, 'working', 'Editando index.html');
  await expect(page.locator('.ajeito-apply-lock-status')).toHaveText('Editando index.html');
  await report(request, payload, 'done', 'Pronto');
  await report(request, payload, 'failed', 'Duplicata tardia');
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await expect(status(page)).toContainText('Concluído');
  await expect((await openHistory(page)).getByRole('button', { name: 'Copiar alterações' })).toHaveCount(0);
});

test('backup bloqueado mantém o histórico concluído e o próximo rascunho', async ({ page, request }) => {
  await openCanvas(page);
  await edit(page, '#ff0000');
  const { result } = await listen(page, request);
  expect((await apply(page)).ok()).toBeTruthy();
  const payload = await (await result).json();
  await report(request, payload, 'done');
  await expect(status(page)).toContainText('Concluído');

  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage && key.endsWith(':envios')) {
        throw new DOMException('Limite de armazenamento atingido', 'QuotaExceededError');
      }
      return setItem.call(this, key, value);
    };
  });
  await edit(page, '#008800', 'rascunho novo');
  await page.locator('#ajeito-btn-apply').click();
  await expect(page.getByRole('textbox', { name: 'Alterações para copiar' })).toHaveValue(/rascunho novo/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#ajeito-input-notes')).toHaveValue('rascunho novo');
  await expect.poll(() => modificationCount(page)).toBe(1);
  await expect((await openHistory(page)).getByRole('heading', { name: /^Concluído/ })).toBeVisible();
  expect((await (await request.get(`${SERVER}/apply-status`)).json()).queue).toBeNull();
});

test('terminal antes da resposta HTTP preserva edição posterior no mesmo alvo', async ({ page, request }) => {
  let finishPost;
  const gate = new Promise((resolve) => { finishPost = resolve; });
  await page.route(/\/apply(?:\?|$)/, async (route) => {
    const response = await route.fetch({ url: `${SERVER}/apply` });
    await gate;
    await route.fulfill({ response });
  });
  try {
    await openCanvas(page);
    await edit(page, '#ff0000', 'nota enviada');
    const { result } = await listen(page, request);
    const accepted = apply(page);
    const payload = await (await result).json();
    await edit(page, '#008800', 'nota recente');
    await report(request, payload, 'failed');
    await expect(status(page)).toContainText('Falhou');
    finishPost();
    await accepted;

    await (await openHistory(page)).getByRole('button', { name: 'Recuperar alterações' }).click();
    await expect(page.locator('#cta-btn')).toHaveCSS('background-color', 'rgb(0, 136, 0)');
    await expect(page.locator('#ajeito-input-notes')).toHaveValue('nota recente');
    await expect.poll(() => modificationCount(page)).toBe(1);
    await expect((await openHistory(page)).getByRole('button', { name: 'Copiar alterações' })).toBeVisible();
  } finally {
    finishPost();
  }
});

test('timeout mantém o lote em Sem confirmação e nunca reenvia sozinho', async ({ page, request }) => {
  let requests = 0;
  await page.route(/\/apply(?:\?|$)/, async (route) => {
    requests++;
    // A requisição fica aberta até o AbortSignal do canvas.
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.abort();
  });
  await openCanvas(page);
  await edit(page, '#ff0000');
  await page.locator('#ajeito-btn-apply').click();
  await expect(status(page)).toContainText('Sem confirmação', { timeout: 8000 });
  await page.reload();
  await expect(status(page)).toContainText('Sem confirmação');
  await expect((await openHistory(page)).getByRole('button', { name: 'Recuperar alterações' })).toBeVisible();
  expect(requests).toBe(1);
  expect((await (await request.get(`${SERVER}/apply-status`)).json()).queue).toBeNull();
});

test('liberar tela mantém o acompanhamento e isola resultados entre abas', async ({ page, context, request }) => {
  await openCanvas(page);
  const other = await context.newPage();
  await openCanvas(other);
  await edit(page, '#ff0000');
  const firstWait = await listen(page, request);
  await apply(page);
  const first = await (await firstWait.result).json();
  await report(request, first, 'working');
  await page.locator('#ajeito-apply-lock-release').click();
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await expect(status(page)).toContainText('Aplicando');
  await edit(page, '#008800');
  await edit(other, '#0033cc');
  const otherWait = await listen(other, request);
  await apply(other);
  const second = await (await otherWait.result).json();
  await report(request, second, 'working');
  expect(second.attemptId).not.toBe(first.attemptId);
  await report(request, first, 'done');
  await expect(status(page)).toContainText('Concluído');
  await expect(other.locator('.ajeito-apply-lock')).toBeVisible();
  await page.reload();
  await expect(page.locator('#cta-btn')).toHaveCSS('background-color', 'rgb(0, 136, 0)');
  await report(request, second, 'failed');
  await expect(status(other)).toContainText('Falhou');
  await expect(status(page)).toContainText('Concluído');
});

test('entrega a um wait sem confirmação mantém o canvas livre e o lote recuperável após recarregar', async ({ page, request }) => {
  await page.clock.install();
  await openCanvas(page);
  await edit(page, '#ff0000', 'lote recebido pelo terminal');
  const { result } = await listen(page, request);
  expect((await apply(page)).ok()).toBeTruthy();
  const payload = await (await result).json();
  await expect(status(page)).toContainText('Aguardando início da aplicação');
  await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
  await page.getByRole('button', { name: 'Interagir', exact: true }).click();
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  await page.clock.fastForward(31_000);
  await expect(status(page)).toContainText('Sem confirmação');

  await page.reload();
  await expect(status(page)).toContainText('Sem confirmação');
  const history = await openHistory(page);
  await expect(history).toContainText('não confirmou o início');
  await history.getByRole('button', { name: 'Recuperar alterações' }).click();
  await expect(page.locator('#ajeito-input-notes')).toHaveValue('lote recebido pelo terminal');
  await expect(page.locator('#cta-btn')).toHaveCSS('background-color', 'rgb(255, 0, 0)');
  await report(request, payload, 'failed');
});

test('payload de um slot Vue aponta para o componente que declarou o nó', async ({ page, request }) => {
  await openCanvas(page);
  await page.evaluate(() => {
    const node = document.querySelector('#cta-btn');
    const owner = { type: { __name: 'InboxView', __file: 'src/views/InboxView.vue' } };
    node.__vnode = { ctx: owner };
    node.__vueParentComponent = {
      type: { __name: 'MediaComposer', __file: 'src/components/MediaComposer.vue' },
      parent: owner,
    };
  });
  await edit(page, '#ff0000');
  const { result } = await listen(page, request);
  await apply(page);
  const payload = await (await result).json();
  expect(payload.modifications[0].componentStack[0]).toMatchObject({
    componentName: 'InboxView',
    fileName: 'src/views/InboxView.vue',
  });
  await report(request, payload, 'done');
});

test('confirmação explícita de substituição deixa o primeiro lote recuperável', async ({ page, request }) => {
  await openCanvas(page);
  await edit(page, '#ff0000');
  expect((await apply(page)).ok()).toBeTruthy();
  await expect(status(page)).toContainText('Na fila');
  await edit(page, '#0033cc');
  await page.locator('#ajeito-btn-apply').click();
  const review = page.getByRole('dialog', { name: 'Revisar alterações' });
  await expect(review).toContainText('substitui o pedido');
  await review.getByRole('button', { name: 'Substituir e enviar' }).click();
  await expect(status(page)).toContainText('Na fila');
  await expect((await openHistory(page)).getByText('Pedido substituído na fila por outro envio.')).toBeVisible();
  const last = await (await request.get(`${SERVER}/wait?timeout=5`)).json();
  expect(last.modifications[0].styleDiff.backgroundColor.after).toBe('#0033cc');
  await report(request, last, 'done');
});
