import { test, expect, openCanvas, pressAt } from './helpers.mjs';

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="treeitem"]',
].join(', ');

/**
 * Audita todos os controles interativos visíveis dentro do Shadow DOM do Ajeito
 * contra WCAG 2.2 SC 2.5.8 Target Size (Minimum): >= 24×24 CSS px.
 */
async function auditTargetSizes(page, minPx = 24) {
  return page.evaluate(({ selector, minSize }) => {
    const root = document.querySelector('#ajeito-root')?.shadowRoot;
    if (!root) return { checked: 0, failures: [{ reason: 'missing shadowRoot' }] };

    const failures = [];
    let checked = 0;

    const nodes = Array.from(root.querySelectorAll(selector));
    for (const el of nodes) {
      if (el.hasAttribute('hidden')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (style.pointerEvents === 'none') continue;
      // Ignora elementos dentro de ancestrais ocultos (ex.: gaveta fechada com visibility: hidden)
      let ancestor = el.parentElement;
      let ancestorHidden = false;
      while (ancestor) {
        const aStyle = getComputedStyle(ancestor);
        if (aStyle.display === 'none' || aStyle.visibility === 'hidden') {
          ancestorHidden = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (ancestorHidden) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      checked++;
      if (rect.width < minSize - 0.5 || rect.height < minSize - 0.5) {
        failures.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className : '',
          ariaLabel: el.getAttribute('aria-label') || null,
          text: (el.textContent || '').trim().slice(0, 40),
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
        });
      }
    }
    return { checked, failures };
  }, { selector: INTERACTIVE_SELECTOR, minSize: minPx });
}

async function assertSelectorMinSize(page, selector, minPx = 24) {
  const results = await page.evaluate(({ sel, minSize }) => {
    const root = document.querySelector('#ajeito-root')?.shadowRoot;
    if (!root) return { count: 0, failures: [] };
    const els = Array.from(root.querySelectorAll(sel)).filter((el) => {
      if (el.hasAttribute('hidden')) return false;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 || r.height > 0;
    });
    const failures = [];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < minSize - 0.5 || r.height < minSize - 0.5) {
        failures.push({
          className: el.className,
          width: Math.round(r.width * 100) / 100,
          height: Math.round(r.height * 100) / 100,
        });
      }
    }
    return { count: els.length, failures };
  }, { sel: selector, minSize: minPx });

  expect(results.count, `Esperado ao menos 1 elemento visível para ${selector}`).toBeGreaterThan(0);
  expect(results.failures, `Controles abaixo de ${minPx}×${minPx}px para ${selector}`).toEqual([]);
}

test.describe('WCAG 2.2 SC 2.5.8 Target Size (Minimum) — 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('zero controles abaixo de 24x24px em todos os 5 estados e sem overflow horizontal', async ({ page, errors }) => {
    await openCanvas(page);

    // 1. Topbar
    const topbarAudit = await auditTargetSizes(page, 24);
    expect(topbarAudit.checked).toBeGreaterThan(0);
    expect(topbarAudit.failures, 'Falhas de tamanho mínimo na Topbar').toEqual([]);

    // 2. Layers Drawer
    await page.locator('#ajeito-btn-layers').click();
    await expect(page.locator('.ajeito-layers-drawer--open')).toBeVisible();
    await assertSelectorMinSize(page, '.ajeito-layer-caret', 24);
    await assertSelectorMinSize(page, '.ajeito-layer-btn', 24);
    const layersAudit = await auditTargetSizes(page, 24);
    expect(layersAudit.failures, 'Falhas de tamanho mínimo no Layers Drawer').toEqual([]);

    const drawerOverflow = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      const tree = root?.querySelector('.ajeito-layers-tree');
      const drawer = root?.querySelector('.ajeito-layers-drawer');
      return {
        drawerWidth: drawer ? Math.round(drawer.getBoundingClientRect().width) : 0,
        treeScrollW: tree ? tree.scrollWidth : 0,
        treeClientW: tree ? tree.clientWidth : 0,
      };
    });
    expect(drawerOverflow.drawerWidth).toBe(276);
    expect(drawerOverflow.treeScrollW).toBeLessThanOrEqual(drawerOverflow.treeClientW);

    // Fecha Layers Drawer antes de selecionar elemento na página
    await page.locator('#ajeito-btn-layers').click();

    // 3. Floating HUD — Design tab (com seção Cor e paleta abertas)
    await pressAt(page, '#card-1');
    await expect(page.locator('.ajeito-hud')).toBeVisible();

    // Expande seção Cor caso esteja recolhida e abre a paleta Tailwind
    const corHeader = page.locator('.ajeito-accordion-header', { hasText: 'Cor' }).first();
    if (await corHeader.isVisible()) {
      const expanded = await corHeader.getAttribute('aria-expanded');
      if (expanded !== 'true') await corHeader.click();
    }
    const paletteToggle = page.locator('#ajeito-btn-toggle-palette');
    await expect(paletteToggle).toBeVisible();
    await paletteToggle.click();
    await expect(page.locator('.ajeito-tailwind-palette-panel')).toBeVisible();

    await assertSelectorMinSize(page, '.ajeito-hud-tab', 24);
    await assertSelectorMinSize(page, '.ajeito-crumb-pill', 24);
    await assertSelectorMinSize(page, '.ajeito-seg-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-field-menu-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-select-badge-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-ratio-lock-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-palette-target-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-palette-family-btn', 24);
    await assertSelectorMinSize(page, '.ajeito-palette-swatch-btn', 24);

    const hudDesignAudit = await auditTargetSizes(page, 24);
    expect(hudDesignAudit.failures, 'Falhas de tamanho mínimo no HUD (Design)').toEqual([]);

    // Verifica que não há overflow horizontal no HUD
    const hudOverflow = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      const body = root?.querySelector('.ajeito-hud-body');
      return {
        scrollW: body ? body.scrollWidth : 0,
        clientW: body ? body.clientWidth : 0,
      };
    });
    expect(hudOverflow.scrollW).toBeLessThanOrEqual(hudOverflow.clientW);

    // Verifica hit areas ::before >= 24x24px nos gizmos do canvas (fine pointer)
    const gizmoFine = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      const dots = Array.from(root?.querySelectorAll('.ajeito-radius-dot') || []);
      const bars = Array.from(root?.querySelectorAll('.ajeito-padding-bar') || []);
      const measure = (el) => {
        const before = getComputedStyle(el, '::before');
        return {
          content: before.content,
          width: parseFloat(before.width),
          height: parseFloat(before.height),
        };
      };
      return {
        dots: dots.map(measure),
        bars: bars.map(measure),
      };
    });
    expect(gizmoFine.dots.length).toBeGreaterThan(0);
    expect(gizmoFine.bars.length).toBeGreaterThan(0);
    for (const g of [...gizmoFine.dots, ...gizmoFine.bars]) {
      expect(g.width).toBeGreaterThanOrEqual(24);
      expect(g.height).toBeGreaterThanOrEqual(24);
    }

    // 4. Floating HUD — Code tab
    await page.getByRole('tab', { name: 'Código' }).click();
    await assertSelectorMinSize(page, '.ajeito-devmode-tab-btn', 24);
    const hudCodeAudit = await auditTargetSizes(page, 24);
    expect(hudCodeAudit.failures, 'Falhas de tamanho mínimo no HUD (Código)').toEqual([]);

    // 5. More menu
    await page.locator('#ajeito-btn-more').click();
    await expect(page.locator('.ajeito-send-more')).toBeVisible();
    const moreAudit = await auditTargetSizes(page, 24);
    expect(moreAudit.failures, 'Falhas de tamanho mínimo no menu Mais').toEqual([]);

    expect(errors).toEqual([]);
  });
});

test.describe('WCAG 2.2 SC 2.5.5 Target Size (Enhanced) — coarse pointer', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 800 } });

  test('gizmos mantêm hit area de 44x44px em ponteiro grosso (touch)', async ({ page, errors }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1');
    await expect(page.locator('.ajeito-hud')).toBeVisible();

    const gizmoCoarse = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      const dots = Array.from(root?.querySelectorAll('.ajeito-radius-dot') || []);
      const bars = Array.from(root?.querySelectorAll('.ajeito-padding-bar') || []);
      const measure = (el) => {
        const before = getComputedStyle(el, '::before');
        return {
          width: parseFloat(before.width),
          height: parseFloat(before.height),
        };
      };
      return {
        dots: dots.map(measure),
        bars: bars.map(measure),
      };
    });
    expect(gizmoCoarse.dots.length).toBeGreaterThan(0);
    expect(gizmoCoarse.bars.length).toBeGreaterThan(0);
    for (const g of [...gizmoCoarse.dots, ...gizmoCoarse.bars]) {
      expect(g.width).toBeGreaterThanOrEqual(44);
      expect(g.height).toBeGreaterThanOrEqual(44);
    }

    expect(errors).toEqual([]);
  });
});
