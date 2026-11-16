import { test, expect, openCanvas, pressAt, centerOf, selectedId, SERVER } from './helpers.mjs';

const ajeitoKeys = (page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => /ajeito/i.test(k)).length);

/** Faz 1 edição (fundo do CTA + nota) e deixa o botão "Ajeitar código" pronto. */
async function editCta(page) {
  // Estado inicial do botão: sem edição, o aplicar está desabilitado semanticamente.
  await expect(page.locator('#ajeito-btn-apply')).toHaveAttribute('aria-disabled', 'true');

  await pressAt(page, '#cta-btn');
  await page.locator('#ajeito-color-bg').fill('#ff0000');
  await expect.poll(() => page.locator('#cta-btn').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(255, 0, 0)'
  );
  await page.locator('#ajeito-input-notes').fill('nota do teste e2e');
  await expect(page.locator('#ajeito-btn-apply')).not.toHaveAttribute('aria-disabled', 'true');
}

function assertPayload(payload) {
  expect(payload.sessionId).toMatch(/^ajeito-/);
  expect(payload.userNotes).toBe('nota do teste e2e');
  expect(payload.url).toContain('127.0.0.1:4798');
  expect(Array.isArray(payload.modifications)).toBe(true);
  expect(payload.modifications).toHaveLength(1);

  const mod = payload.modifications[0];
  expect(mod.selectorPath).toBe('#cta-btn');
  expect(mod.tagName).toBe('button');
  expect(mod.styleDiff.backgroundColor).toBeTruthy();
  expect(mod.styleDiff.backgroundColor.after).toMatch(/#ff0000|rgb\(255, 0, 0\)/i);
  expect(mod.canvasActions.length).toBeGreaterThan(0);
  // #cta-btn: sem fiber e sem classe => só ele (campo opcional pageInstances, 1.22+)
  expect(mod.pageInstances).toEqual({ count: 1, matchStrategy: 'classes' });
}

test.describe('fluxo de aplicar (Ajeitar código)', () => {
  test('com agente em GET /wait: entrega o payload, diz "Enviado" e limpa a sessão local', async ({
    page,
    request,
    errors,
  }) => {
    await openCanvas(page);
    const status = page.locator('#ajeito-sse-status');

    // Agente entra em escuta ANTES do clique: o selo passa a "agente escutando" (ponto verde).
    const waitPromise = request.get(`${SERVER}/wait`, { timeout: 20_000 });
    await expect(status).toHaveAttribute('aria-label', 'Ajeito · agente escutando');
    await expect(status).not.toHaveClass(/ajeito-sse-pill--idle/);

    await editCta(page);
    const [applyResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/apply') && r.request().method() === 'POST'),
      page.locator('#ajeito-btn-apply').click(),
    ]);
    expect(applyResponse.status()).toBe(200);
    expect((await applyResponse.json()).deliveredToListeners).toBe(1);

    const wait = await waitPromise;
    expect(wait.status()).toBe(200);
    assertPayload(await wait.json());

    await expect(page.locator('#ajeito-root').locator('.ajeito-toast').filter({ hasText: /Enviado ao agente/ })).toHaveCount(1);
    // Sucesso => sessão local limpa (nada para restaurar em um novo carregamento).
    await expect.poll(() => ajeitoKeys(page)).toBe(0);
    // O agente saiu do /wait ao receber: o selo volta a "fora de escuta".
    await expect(status).toHaveAttribute('aria-label', 'Ajeito · agente fora de escuta (peça no chat)');
    expect(errors).toEqual([]);
  });

  test('sem agente escutando: não diz "Enviado", avisa, copia e mantém a sessão; o payload fica na fila', async ({
    page,
    context,
    request,
    errors,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4798' });
    await openCanvas(page);
    const status = page.locator('#ajeito-sse-status');
    await expect(status).toHaveAttribute('aria-label', 'Ajeito · agente fora de escuta (peça no chat)');
    await expect(status).toHaveClass(/ajeito-sse-pill--idle/);

    await editCta(page);
    const [applyResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/apply') && r.request().method() === 'POST'),
      page.locator('#ajeito-btn-apply').click(),
    ]);
    expect(applyResponse.status()).toBe(200);
    expect((await applyResponse.json()).deliveredToListeners).toBe(0);

    const toasts = page.locator('#ajeito-root').locator('.ajeito-toast');
    await expect(toasts.filter({ hasText: /Nenhum agente escutando/ })).toHaveCount(1);
    await expect(toasts.filter({ hasText: /Enviado/ })).toHaveCount(0);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('```json');
    // Sessão local preservada (se a fila expirar, os ajustes continuam no canvas).
    expect(await ajeitoKeys(page)).toBeGreaterThan(0);

    // O agente que rodar `ajeito wait` depois recebe o payload enfileirado na hora.
    const wait = await request.get(`${SERVER}/wait`, { timeout: 10_000 });
    expect(wait.status()).toBe(200);
    assertPayload(await wait.json());
    expect(errors).toEqual([]);
  });

  test('overlay de aplicando: trava a tela, sobrevive ao reload e fecha no apply-status done', async ({
    page,
    request,
    errors,
  }) => {
    await openCanvas(page);
    const waitPromise = request.get(`${SERVER}/wait`, { timeout: 20_000 });
    await expect(page.locator('#ajeito-sse-status')).toHaveAttribute('aria-label', 'Ajeito · agente escutando');

    await editCta(page);
    await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/apply') && r.request().method() === 'POST'),
      page.locator('#ajeito-btn-apply').click(),
    ]);
    expect((await waitPromise).status()).toBe(200);

    // Abre na hora, com o plano montado no cliente (sem esperar o agente)
    const lock = page.locator('.ajeito-apply-lock');
    await expect(lock).toBeVisible();
    await expect(page.locator('.ajeito-apply-lock-card')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('.ajeito-apply-lock-card')).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('.ajeito-apply-lock-title')).toHaveText(/Agente recebeu · preparando|Aplicando no código/);
    await expect(page.locator('.ajeito-apply-plan-item')).toHaveCount(1);
    await expect(page.locator('.ajeito-apply-plan-item')).toContainText('fundo');
    await expect(page.locator('#ajeito-apply-lock-release')).toBeVisible();
    await expect(page.locator('#ajeito-btn-apply')).toHaveAttribute('disabled', '');

    // Clique e atalho na página não chegam a ninguém (nem à captura do document)
    const before = await selectedId(page);
    await page.evaluate(() => {
      window.__ajeitoE2eClicks = 0;
      document.addEventListener('click', () => window.__ajeitoE2eClicks++, true);
    });
    // Ponto fora do cartão central do overlay (a marca no cabeçalho, canto superior esquerdo)
    const { x, y } = await centerOf(page, 'header .brand');
    await page.mouse.click(x, y);
    await page.mouse.wheel(0, 400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press('Alt+L');
    expect(await page.evaluate(() => window.__ajeitoE2eClicks)).toBe(0);
    expect(await selectedId(page)).toBe(before);
    await expect(page.locator('.ajeito-layers-drawer--open')).toHaveCount(0);

    // Reload (HMR do agente) no meio: o overlay volta até o done
    await page.reload();
    await page.waitForSelector('#ajeito-root', { state: 'attached' });
    await expect(lock).toBeVisible();

    await request.post(`${SERVER}/events`, {
      data: { event: 'apply-status', target: 'browser', data: { phase: 'working', message: 'Editando index.html', at: Date.now() } },
    });
    await expect(page.locator('.ajeito-apply-lock-title')).toHaveText('Aplicando no código');
    await expect(page.locator('.ajeito-apply-lock-status')).toHaveText('Editando index.html');

    await request.post(`${SERVER}/events`, {
      data: { event: 'apply-status', target: 'browser', data: { phase: 'done', message: 'Pronto: 1 arquivo.', at: Date.now() } },
    });
    await expect(lock).toHaveCount(0);
    await expect(page.locator('#ajeito-root').locator('.ajeito-toast').filter({ hasText: 'Pronto: 1 arquivo.' })).toHaveCount(1);
    await expect(page.locator('#ajeito-btn-apply')).not.toHaveAttribute('disabled', '');
    expect(await page.evaluate(() => sessionStorage.getItem('ajeito-apply-lock'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Esta tela conta as instâncias iguais e contorna as outras na página', async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() =>
      window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(document.getElementById('card-1'))
    );
    const scopeBtn = page.locator('button[data-scope="instance-only"]');
    await expect(scopeBtn).toHaveText('Esta tela · 3');
    await expect(scopeBtn).toHaveAttribute('title', 'Altera as 3 instâncias iguais nesta página');
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(2);
  });

  test('Lista → Só este restringe Esta tela ao item: sem "· N" e sem contornos', async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() =>
      window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(document.getElementById('card-2'))
    );
    const scopeBtn = page.locator('button[data-scope="instance-only"]');
    await expect(scopeBtn).toHaveText('Esta tela · 3');
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(2);

    await page.locator('button[data-list-scope="single-item"]').click();
    await expect(scopeBtn).toHaveText('Esta tela');
    await expect(scopeBtn).toHaveAttribute('title', 'Altera só este item nesta página');
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(0);

    // Componente vale para o produto todo: os contornos voltam mesmo com "Só este".
    await page.locator('button[data-scope="component-definition"]').click();
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(2);
    await page.locator('button[data-scope="instance-only"]').click();
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(0);

    await page.locator('button[data-list-scope="all-items"]').click();
    await expect(scopeBtn).toHaveText('Esta tela · 3');
    await expect(page.locator('.ajeito-instance-outline:visible')).toHaveCount(2);
  });

  test('aplicar sem nenhuma edição não envia nada ao servidor', async ({ page }) => {
    await openCanvas(page);
    const requests = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/apply')) requests.push(r.url());
    });
    // aria-disabled="true" (sem edição): o Playwright não clica; `force` simula o clique do usuário.
    await page.locator('#ajeito-btn-apply').click({ force: true });
    // Filtra pelo texto: o toast de boas-vindas ("Clique num elemento...") pode ainda ser o primeiro.
    await expect(
      page.locator('#ajeito-root').locator('.ajeito-toast').filter({ hasText: /ajuste visual/i })
    ).toHaveCount(1);
    expect(requests).toHaveLength(0);
  });
});
