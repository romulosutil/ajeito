// Guard de produção, Shadow DOM aberto, iframe opaco e dark mode — no Chrome real.
import fs from 'node:fs';
import { AJEITO_PORT, test, expect, openCanvas, pressAt, selectedId } from './helpers.mjs';

// O host público é simulado por page.route; o bundle é servido pela MESMA origem falsa (o Chrome
// bloqueia script de loopback em página pública via Private Network Access, o que mascararia o guard).
const BUNDLE = fs.readFileSync(new URL('../scripts/ajeito-canvas.js', import.meta.url), 'utf8');
function fakeHost(page, origin, tagAttrs) {
  return page.route(origin + '**', (route) => {
    if (route.request().url().endsWith('/ajeito-canvas.js')) {
      return route.fulfill({ status: 200, contentType: 'text/javascript', body: BUNDLE });
    }
    return route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!DOCTYPE html><html><head><script src="/ajeito-canvas.js" defer data-ajeito="true" ' + tagAttrs + '></script></head><body><h1 id="t">Host</h1></body></html>',
    });
  });
}

test.describe('guard de produção', () => {
  test('em host público o canvas não monta, não chama o servidor e avisa uma vez', async ({ page }) => {
    const PROD = 'http://ajeito-prod.example/';
    await fakeHost(page, PROD, '');
    const serverRequests = [];
    page.on('request', (req) => {
      const url = req.url();
      if (['4747', String(AJEITO_PORT)].includes(new URL(url).port)) serverRequests.push(url);
    });
    const warns = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().includes('[Ajeito]')) warns.push(msg.text());
    });

    await page.goto(PROD);
    await page.waitForFunction(() => window.__AJEITO_GUARD_WARNED__ === true);
    await page.waitForTimeout(500);

    expect(await page.locator('#ajeito-root').count()).toBe(0);
    expect(serverRequests, 'nenhum SSE/fetch ao servidor local').toEqual([]);
    expect(warns).toHaveLength(1);
    expect(warns[0]).toContain('ajeito clean');
    expect(await page.evaluate(() => window.__AJEITO_INSTANCE__?.blockedByRuntimeGuard)).toBe(true);
  });

  test('data-ajeito-allow-host libera um host customizado', async ({ page }) => {
    const HOST = 'http://dev-tunnel.example/';
    await fakeHost(page, HOST, 'data-ajeito-allow-host');
    await page.goto(HOST);
    await page.waitForSelector('#ajeito-root', { state: 'attached' });
    expect(await page.evaluate(() => window.__AJEITO_INSTANCE__.blockedByRuntimeGuard)).toBe(false);
  });
});

test.describe('fronteiras do DOM da app', () => {
  test('Shadow DOM aberto: seleciona o nó interno e Shift+Enter sobe ao host', async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() => {
      class E2ECard extends HTMLElement {
        constructor() {
          super();
          const root = this.attachShadow({ mode: 'open' });
          root.innerHTML =
            '<button id="inner-btn" style="display:block;width:160px;height:48px;margin:8px"><span id="inner-label">Dentro do shadow</span></button>';
        }
      }
      customElements.define('e2e-card', E2ECard);
      const host = document.createElement('e2e-card');
      host.id = 'e2e-wc';
      host.style.display = 'block';
      host.style.padding = '16px';
      document.querySelector('main').prepend(host);
    });

    await pressAt(page, '#inner-label');
    await expect.poll(() => selectedId(page)).toBe('inner-btn');
    const ctx = await page.evaluate(() => {
      const app = window.__AJEITO_INSTANCE__;
      const el = app.getSelectionEngine().getSelectedElement();
      return app.getStore().getRecord(el)?.boundaryContext;
    });
    expect(ctx.kind).toBe('shadow-dom');
    expect(ctx.shadowHostSelectors).toEqual(['#e2e-wc']);

    await page.keyboard.press('Shift+Enter');
    await expect.poll(() => selectedId(page)).toBe('e2e-wc');
  });

  test('iframe: hover/clique sobre o frame selecionam o <iframe> como caixa opaca, com aviso', async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() => {
      const frame = document.createElement('iframe');
      frame.id = 'e2e-frame';
      frame.srcdoc = '<button id="in-frame">no frame</button>';
      frame.style.width = '320px';
      frame.style.height = '160px';
      document.querySelector('main').prepend(frame);
    });
    await page.waitForFunction(() => document.getElementById('e2e-frame').contentDocument?.readyState === 'complete');

    await pressAt(page, '#e2e-frame');
    await expect.poll(() => selectedId(page)).toBe('e2e-frame');
    const ctx = await page.evaluate(() => {
      const app = window.__AJEITO_INSTANCE__;
      return app.getStore().getRecord(document.getElementById('e2e-frame'))?.boundaryContext;
    });
    expect(ctx.kind).toBe('iframe');
    expect(ctx.contentEditable).toBe(false);
    expect(ctx.sameOrigin).toBe(true);
    await expect(page.locator('#ajeito-root').getByText('caixa opaca').first()).toBeVisible();

    // Modo edição desligado: o iframe volta a receber eventos (style removido).
    await page.evaluate(() => window.__AJEITO_INSTANCE__.setEditMode(false));
    expect(await page.evaluate(() => Boolean(document.getElementById('ajeito-iframe-hit-testing')))).toBe(false);
  });
});

test.describe('dark mode', () => {
  test('editar cor com html.dark e classes dark: grava `dark:` e colorScheme', async ({ page }) => {
    await openCanvas(page);
    const result = await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      document.getElementById('card-1').classList.add('dark:bg-slate-800');
      const store = window.__AJEITO_INSTANCE__.getStore();
      const el = document.getElementById('card-2');
      store.ensureRecord(el);
      store.recordStyleChange(el, 'backgroundColor', '#0f172a', { tailwindIntent: 'bg-slate-900' });
      const diff = store.getRecord(el).styleDiff.backgroundColor;
      return { intent: diff.tailwindIntent, scheme: diff.colorScheme, payloadScheme: store.buildPayload().colorScheme };
    });
    expect(result).toEqual({ intent: 'dark:bg-slate-900', scheme: 'dark', payloadScheme: 'dark' });
  });
});
