import { test, expect, openCanvas, centerOf, pressAt } from './helpers.mjs';

test.describe('acessibilidade por teclado (regiões roláveis, guards e barra inline)', () => {
  test('setas rolam a página sem seleção e aplicam nudge (1px / 8px com Shift) com elemento selecionado', async ({ page, errors }) => {
    await openCanvas(page);
    await page.evaluate(() => {
      document.body.style.minHeight = '2600px';
      window.scrollTo(0, 0);
    });
    // Garante foco no documento fora do HUD e sem seleção ativa
    await page.evaluate(() => {
      window.__AJEITO_INSTANCE__.getSelectionEngine().selectElementProgrammatically(null);
      (document.activeElement instanceof HTMLElement) && document.activeElement.blur();
      document.body.focus();
    });

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.evaluate(() => window.scrollTo(0, 0));
    await pressAt(page, '#card-1-title');
    await expect(page.locator('.ajeito-hud')).toBeVisible();

    const before = await page.locator('#card-1-title').evaluate((el) => ({
      mt: parseFloat(getComputedStyle(el).marginTop) || 0,
      ml: parseFloat(getComputedStyle(el).marginLeft) || 0,
      scrollY: window.scrollY,
    }));

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+ArrowRight');

    const after = await page.locator('#card-1-title').evaluate((el) => ({
      mt: parseFloat(getComputedStyle(el).marginTop) || 0,
      ml: parseFloat(getComputedStyle(el).marginLeft) || 0,
      scrollY: window.scrollY,
    }));

    expect(after.mt).toBe(before.mt + 1);
    expect(after.ml).toBe(before.ml + 8);
    expect(after.scrollY).toBe(before.scrollY);
    expect(errors).toEqual([]);
  });

  test('aba Código expõe regiões roláveis focáveis por teclado com anel interno', async ({ page, errors }) => {
    await openCanvas(page);
    await pressAt(page, '#card-1-title');
    await expect(page.locator('.ajeito-hud')).toBeVisible();

    await page.locator('#ajeito-hud-tab-dev').click();

    for (const id of ['#ajeito-jsx-diff-preview', '#ajeito-props-snippet']) {
      const el = page.locator(id);
      await expect(el).toHaveAttribute('tabindex', '0');
      await expect(el).toHaveAttribute('role', 'region');
      await expect(el).toHaveAttribute('data-ajeito-scroll', 'true');
      await expect(el).toHaveClass(/ajeito-scroll-region/);
      const label = await el.getAttribute('aria-label');
      expect(label && label.trim().length > 0).toBe(true);
    }

    // Força overflow no preview de diff do JSX e verifica foco por teclado + rolagem
    await page.locator('#ajeito-jsx-diff-preview').evaluate((el) => {
      el.innerHTML = Array.from({ length: 30 }, (_, i) => `<span class="ajeito-diff-line">linha ${i + 1}</span>`).join('');
      el.scrollTop = 0;
    });
    await page.locator('#ajeito-copy-jsx').focus();
    await page.keyboard.press('Tab');

    const activeInfo = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      const active = root?.activeElement;
      return {
        id: active?.id ?? null,
        outlineOffset: active ? getComputedStyle(active).outlineOffset : null,
      };
    });
    expect(activeInfo.id).toBe('ajeito-jsx-diff-preview');
    expect(activeInfo.outlineOffset).toBe('-2px');

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.locator('#ajeito-jsx-diff-preview').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    // Alterna para CSS Modules e verifica #ajeito-cssmodule-preview
    await page.locator('[data-dev-format="css-modules"]').click();
    const cssPreview = page.locator('#ajeito-cssmodule-preview');
    await expect(cssPreview).toHaveAttribute('tabindex', '0');
    await expect(cssPreview).toHaveAttribute('role', 'region');
    await expect(cssPreview).toHaveAttribute('data-ajeito-scroll', 'true');
    await expect(cssPreview).toHaveClass(/ajeito-scroll-region/);
    expect(errors).toEqual([]);
  });

  test('modal de aplicação permite focar e rolar .ajeito-apply-plan-list por teclado mantendo a página travada', async ({ page, errors }) => {
    await openCanvas(page);
    await page.evaluate(() => {
      document.body.style.minHeight = '2600px';
      window.scrollTo(0, 0);
      const mods = Array.from({ length: 6 }, (_, i) => ({
        id: `m-${i}`,
        tagName: 'div',
        targetScope: 'instance-only',
        componentStack: [{ componentName: `CardItem${i + 1}`, fileName: `src/Card${i + 1}.tsx`, lineNumber: 10 + i }],
        styleDiff: {
          paddingTop: { before: '8px', after: `${16 + i * 4}px` },
          marginBottom: { before: '4px', after: `${12 + i * 4}px` },
        },
      }));
      window.__AJEITO_INSTANCE__.applyLock.open({
        attemptId: 'e2e-scroll-test',
        sessionId: 'e2e-session',
        modifications: mods,
      });
    });

    const list = page.locator('.ajeito-apply-plan-list');
    await expect(list).toBeVisible();
    await expect(list).toHaveAttribute('tabindex', '0');
    await expect(list).toHaveAttribute('role', 'region');
    await expect(list).toHaveAttribute('aria-labelledby', 'ajeito-apply-plan-label');
    await expect(list).toHaveAttribute('data-ajeito-scroll', 'true');

    // Garante overflow na lista de plano
    await list.evaluate((el) => {
      el.style.maxHeight = '100px';
      el.scrollTop = 0;
    });

    // Tab do cartão do modal vai para a lista do plano
    await page.keyboard.press('Tab');
    const focusedClass = await page.evaluate(() => {
      const root = document.querySelector('#ajeito-root')?.shadowRoot;
      return root?.activeElement?.className ?? '';
    });
    expect(focusedClass).toContain('ajeito-apply-plan-list');

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    await page.keyboard.press('End');
    const atEnd = await list.evaluate((el) => el.scrollTop);
    expect(atEnd).toBeGreaterThan(0);

    await page.keyboard.press('Home');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);

    await page.keyboard.press('PageDown');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    // Página de fundo permanece completamente travada
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.locator('#ajeito-apply-lock-release').click();
    expect(errors).toEqual([]);
  });

  test('barra de edição inline funciona inteiramente por teclado e atualiza aria-pressed no botão code', async ({ page, errors }) => {
    await openCanvas(page);
    const para = page.locator('#card-1-text');
    const original = (await para.textContent()).trim();
    const { x, y } = await centerOf(page, '#card-1-text');

    await page.mouse.dblclick(x, y);
    const toolbar = page.locator('.ajeito-inline-toolbar');
    await expect(toolbar).toBeVisible();

    for (const cmd of ['bold', 'italic', 'underline', 'code']) {
      await expect(toolbar.locator(`[data-cmd="${cmd}"]`)).toHaveAttribute('aria-pressed', 'false');
    }

    // Tab sai do contenteditable para o primeiro botão da barra (bold)
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(toolbar.locator('[data-cmd="bold"]')).toHaveAttribute('aria-pressed', 'true');

    // Tab -> italic -> Space
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(toolbar.locator('[data-cmd="italic"]')).toHaveAttribute('aria-pressed', 'true');

    // Tab -> underline -> Enter
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(toolbar.locator('[data-cmd="underline"]')).toHaveAttribute('aria-pressed', 'true');

    // Tab -> code -> Enter (liga), Space (desliga), Enter (liga novamente)
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(toolbar.locator('[data-cmd="code"]')).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Space');
    await expect(toolbar.locator('[data-cmd="code"]')).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('Enter');
    await expect(toolbar.locator('[data-cmd="code"]')).toHaveAttribute('aria-pressed', 'true');

    // Tab -> confirm -> Enter confirma edição
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(toolbar).toHaveCount(0);
    await expect(para).not.toHaveAttribute('contenteditable');
    const htmlAfterConfirm = await para.innerHTML();
    expect(htmlAfterConfirm).toContain('<code>');

    // Testa cancelar via teclado (Tab até cancel + Enter)
    await page.mouse.dblclick(x, y);
    await expect(toolbar).toBeVisible();
    await page.keyboard.type('Descartar este texto');
    // Tab x6: bold(1), italic(2), underline(3), code(4), confirm(5), cancel(6)
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(toolbar).toHaveCount(0);
    expect(await para.innerHTML()).toBe(htmlAfterConfirm);
    expect((await para.textContent()).trim()).toBe(original);

    // Testa focusout ao passar com Tab depois do último botão (confirma edição)
    await page.mouse.dblclick(x, y);
    await expect(toolbar).toBeVisible();
    await page.keyboard.press('Control+a');
    await page.keyboard.type('Confirmado no focusout');
    for (let i = 0; i < 7; i++) await page.keyboard.press('Tab');
    await expect(toolbar).toHaveCount(0);
    await expect(para).toHaveText('Confirmado no focusout');
    expect(errors).toEqual([]);
  });
});
