import { test, expect, openCanvas, pressAt, SERVER } from './helpers.mjs';

test.describe('fluxo de aplicar (Ajeitar código)', () => {
  test('POST /apply entrega o payload ao agente via GET /wait', async ({ page, request, errors }) => {
    await openCanvas(page);

    // Estado inicial do botão: sem edição, o aplicar está desabilitado semanticamente.
    await expect(page.locator('#ajeito-btn-apply')).toHaveAttribute('aria-disabled', 'true');

    await pressAt(page, '#cta-btn');
    await page.locator('#ajeito-color-bg').fill('#ff0000');
    await expect.poll(() => page.locator('#cta-btn').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      'rgb(255, 0, 0)'
    );
    await page.locator('#ajeito-input-notes').fill('nota do teste e2e');
    await expect(page.locator('#ajeito-btn-apply')).not.toHaveAttribute('aria-disabled', 'true');

    const [applyResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/apply') && r.request().method() === 'POST'),
      page.locator('#ajeito-btn-apply').click(),
    ]);
    expect(applyResponse.status()).toBe(200);

    // O agente recebe o payload: o servidor o enfileira e o /wait devolve na hora.
    const wait = await request.get(`${SERVER}/wait`, { timeout: 10_000 });
    expect(wait.status()).toBe(200);
    const payload = await wait.json();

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

    // Sucesso => sessão local limpa (nada para restaurar em um novo carregamento).
    await expect
      .poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /ajeito/i.test(k)).length))
      .toBe(0);
    expect(errors).toEqual([]);
  });

  test('aplicar sem nenhuma edição não envia nada ao servidor', async ({ page }) => {
    await openCanvas(page);
    const requests = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/apply')) requests.push(r.url());
    });
    // aria-disabled="true" (sem edição): o Playwright não clica; `force` simula o clique do usuário.
    await page.locator('#ajeito-btn-apply').click({ force: true });
    await expect(page.locator('#ajeito-root').locator('.ajeito-toast').first()).toContainText(/ajuste visual/i);
    expect(requests).toHaveLength(0);
  });
});
