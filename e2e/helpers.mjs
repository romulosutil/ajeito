// Helpers compartilhados dos specs E2E.
import { test as base, expect } from '@playwright/test';

export const AJEITO_PORT = Number(process.env.AJEITO_E2E_SERVER_PORT || 4799);
export const SERVER = `http://127.0.0.1:${AJEITO_PORT}`;

/** Página alvo dos specs: fixture offline (e2e/fixtures/index.html), servida em `/`. */
export const TARGET_PATH = '/';

// O canvas tem a porta 4747 fixa (script tag do demo, TopBarBridge e SSE). Para não colidir com o
// servidor do usuário, todo tráfego para :4747 é redirecionado para o servidor de teste (:4799).
const DEFAULT_PORT_RE = /^http:\/\/(127\.0\.0\.1|localhost):4747\//;

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(DEFAULT_PORT_RE, (route) => {
      route.continue({ url: route.request().url().replace(':4747/', `:${AJEITO_PORT}/`) });
    });
    await use(context);
  },

  /** Erros de console/página acumulados (ignora falhas de rede de CDNs externas). */
  errors: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (/Failed to load resource|net::ERR_/.test(text)) return;
      errors.push(`console.error: ${text}`);
    });
    await use(errors);
  },
});

export { expect };

/** Abre a página alvo e espera o canvas montar (shadow host + barra superior). */
export async function openCanvas(page, path = TARGET_PATH) {
  await page.goto(path);
  await page.waitForSelector('#ajeito-root', { state: 'attached' });
  await expect(page.locator('#ajeito-btn-apply')).toBeVisible();
}

/** Centro de um elemento da página (coordenadas de viewport). */
export async function centerOf(page, selector) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Elemento sem caixa: ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function rectOf(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
}

/** Clique "de design": pointerdown + pointerup reais, sem movimento, via mouse do Playwright. */
export async function pressAt(page, selector, opts = {}) {
  const { x, y } = await centerOf(page, selector);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.up();
  return { x, y };
}

/** Quantas modificações a sessão tem hoje (lê o store exposto na instância global). */
export async function modificationCount(page) {
  return page.evaluate(() => window.__AJEITO_INSTANCE__.getStore().getModificationCount());
}

/** Seletor de elemento atualmente selecionado, via SelectionEngine. */
export async function selectedId(page) {
  return page.evaluate(() => {
    const el = window.__AJEITO_INSTANCE__.getSelectionEngine().getSelectedElement?.();
    return el ? el.id || el.tagName : null;
  });
}
