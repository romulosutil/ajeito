import { test, expect, openCanvas, centerOf, rectOf, selectedId, modificationCount } from './helpers.mjs';

// Ponto dentro do padding do card (o alvo do press é o próprio card, não um filho).
async function cardPadPoint(page, id) {
  const r = await rectOf(page, id);
  return { x: r.x + 10, y: r.y + 10 };
}

const order = (page) => page.evaluate(() => [...document.querySelectorAll('#cards > .card')].map((c) => c.id));
const opacityOf = (page, sel) => page.locator(sel).evaluate((el) => el.style.opacity);

async function pressAndDrag(page, from, to, { steps = 12, holdBeforeUp } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  if (holdBeforeUp) await holdBeforeUp();
}

test.describe('drag and drop', () => {
  test('press + arraste (>= 6px) num elemento NÃO selecionado o move e mantém a seleção', async ({ page, errors }) => {
    await openCanvas(page);
    expect(await order(page)).toEqual(['card-1', 'card-2', 'card-3']);
    const before = await rectOf(page, '#card-1');
    const from = await cardPadPoint(page, '#card-1');
    const card3 = await rectOf(page, '#card-3');
    // Solta no lado direito do 3º card => card-1 vai para o fim.
    await pressAndDrag(page, from, { x: card3.x + card3.width - 20, y: card3.y + 40 });
    await page.mouse.up();

    await expect.poll(() => order(page)).toEqual(['card-2', 'card-3', 'card-1']);
    await expect.poll(async () => (await rectOf(page, '#card-1')).x).toBeGreaterThan(before.x + 100);
    // Seleção preservada no elemento arrastado (não subiu para o pai) e o drag foi registrado.
    await expect.poll(() => selectedId(page)).toBe('card-1');
    expect(await modificationCount(page)).toBeGreaterThan(0);
    expect(await opacityOf(page, '#card-1')).not.toBe('0.55');
    expect(errors).toEqual([]);
  });

  test('arraste de um elemento JÁ selecionado o move sem perder a seleção', async ({ page }) => {
    await openCanvas(page);
    const from = await cardPadPoint(page, '#card-1');
    // 1º press+soltar: seleciona o card.
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => selectedId(page)).toBe('card-1');
    // Sai da janela de duplo clique (450ms) para o próximo press ser um press normal.
    await page.waitForTimeout(600);

    const before = await rectOf(page, '#card-1');
    const card2 = await rectOf(page, '#card-2');
    await pressAndDrag(page, from, { x: card2.x + card2.width - 20, y: card2.y + 40 });
    await page.mouse.up();

    await expect.poll(() => order(page)).toEqual(['card-2', 'card-1', 'card-3']);
    // O reorder anima (FLIP): espera o rect assentar na nova posição.
    await expect.poll(async () => (await rectOf(page, '#card-1')).x).toBeGreaterThan(before.x + 100);
    await expect.poll(() => selectedId(page)).toBe('card-1');
  });

  test('Esc durante o arraste cancela: nada é reordenado e a opacidade volta', async ({ page }) => {
    await openCanvas(page);
    const before = await rectOf(page, '#card-1');
    const from = await cardPadPoint(page, '#card-1');
    const card3 = await rectOf(page, '#card-3');

    await pressAndDrag(page, from, { x: card3.x + card3.width - 20, y: card3.y + 40 });
    // Arraste em andamento: o elemento fica translúcido (feedback visual do drag).
    await expect.poll(() => opacityOf(page, '#card-1')).toBe('0.55');

    await page.keyboard.press('Escape');
    await expect.poll(() => opacityOf(page, '#card-1')).not.toBe('0.55');

    // Continua movendo e solta: como o arraste foi cancelado, a ordem não muda.
    await page.mouse.move(card3.x + 40, card3.y + 60, { steps: 6 });
    await page.mouse.up();

    expect(await order(page)).toEqual(['card-1', 'card-2', 'card-3']);
    const after = await rectOf(page, '#card-1');
    expect(after).toEqual(before);
    expect(await modificationCount(page)).toBe(0);
  });

  test('clique sem movimento no selecionado sobe para o pai (regressão 1.17.1)', async ({ page }) => {
    await openCanvas(page);
    const title = await centerOf(page, '#card-1-title');

    await page.mouse.move(title.x, title.y);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    await page.waitForTimeout(600); // fora da janela de duplo clique

    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => selectedId(page)).toBe('card-1');
    // Sem arraste não há reorder nem edição.
    expect(await order(page)).toEqual(['card-1', 'card-2', 'card-3']);
    expect(await modificationCount(page)).toBe(0);
  });

  test('press que se move < 6px continua sendo clique (sobe para o pai)', async ({ page }) => {
    await openCanvas(page);
    const title = await centerOf(page, '#card-1-title');
    await page.mouse.move(title.x, title.y);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => selectedId(page)).toBe('card-1-title');
    await page.waitForTimeout(600);

    await page.mouse.down();
    await page.mouse.move(title.x + 3, title.y + 2, { steps: 3 });
    await page.mouse.up();
    await expect.poll(() => selectedId(page)).toBe('card-1');
  });
});

const undoRedoCounts = (page) =>
  page.evaluate(() => {
    const st = window.__AJEITO_INSTANCE__.getStore();
    return { undo: st.getUndoCount(), redo: st.getRedoCount() };
  });
const inlineMargins = (page, sel) =>
  page.locator(sel).evaluate((el) => ({ mt: el.style.marginTop, ml: el.style.marginLeft, mr: el.style.marginRight, mb: el.style.marginBottom }));

test.describe('drag: nudge (Alt)', () => {
  test('Alt+arraste desloca o elemento (margens) e soltar CONFIRMA o ajuste', async ({ page }) => {
    await openCanvas(page);
    const before = await rectOf(page, '#card-1');
    const from = await cardPadPoint(page, '#card-1');

    await page.keyboard.down('Alt');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 24, { steps: 10 });
    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBeGreaterThan(before.y + 8);
    await page.mouse.up();
    await page.keyboard.up('Alt');

    const after = await rectOf(page, '#card-1');
    expect(after.y).toBeGreaterThan(before.y + 8);
    expect(await modificationCount(page)).toBeGreaterThan(0);
    expect((await undoRedoCounts(page)).undo).toBeGreaterThan(0);
  });

  test('Esc durante o Alt+arraste REVERTE o nudge: margens, store e undo/redo voltam ao início do gesto', async ({ page, errors }) => {
    await openCanvas(page);
    const before = await rectOf(page, '#card-1');
    const marginsBefore = await inlineMargins(page, '#card-1');
    const countsBefore = await undoRedoCounts(page);
    const from = await cardPadPoint(page, '#card-1');

    await page.keyboard.down('Alt');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 24, { steps: 10 });
    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBeGreaterThan(before.y + 8);
    expect(await modificationCount(page)).toBeGreaterThan(0);

    await page.keyboard.press('Escape');
    // Revertido: posição e margens originais, nenhum registro do nudge no store, sem lixo no undo/redo.
    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBe(before.y);
    expect(await rectOf(page, '#card-1')).toEqual(before);
    expect(await inlineMargins(page, '#card-1')).toEqual(marginsBefore);
    expect(await modificationCount(page)).toBe(0);
    expect(await undoRedoCounts(page)).toEqual(countsBefore);

    // O ponteiro não é mais rastreado e soltar não reaplica nada.
    await page.mouse.move(from.x + 200, from.y + 200, { steps: 10 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    expect(await rectOf(page, '#card-1')).toEqual(before);
    expect(await modificationCount(page)).toBe(0);
    expect(await undoRedoCounts(page)).toEqual(countsBefore);
    expect(errors).toEqual([]);
  });

  test('Esc reverte só o gesto cancelado: um nudge anterior confirmado permanece', async ({ page }) => {
    await openCanvas(page);
    const from = await cardPadPoint(page, '#card-1');

    // 1º gesto: confirmado.
    await page.keyboard.down('Alt');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 20, from.y + 12, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    const committed = await rectOf(page, '#card-1');
    const marginsCommitted = await inlineMargins(page, '#card-1');
    const countsCommitted = await undoRedoCounts(page);
    const modsCommitted = await modificationCount(page);
    expect(modsCommitted).toBeGreaterThan(0);
    await page.waitForTimeout(600); // fora da janela de duplo clique

    // 2º gesto: cancelado com Esc.
    const from2 = await cardPadPoint(page, '#card-1');
    await page.keyboard.down('Alt');
    await page.mouse.move(from2.x, from2.y);
    await page.mouse.down();
    await page.mouse.move(from2.x + 60, from2.y + 40, { steps: 8 });
    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBeGreaterThan(committed.y + 8);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.keyboard.up('Alt');

    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBe(committed.y);
    expect(await rectOf(page, '#card-1')).toEqual(committed);
    expect(await inlineMargins(page, '#card-1')).toEqual(marginsCommitted);
    expect(await modificationCount(page)).toBe(modsCommitted);
    expect(await undoRedoCounts(page)).toEqual(countsCommitted);
  });

  test('o redo não reaplica um nudge cancelado (Ctrl+Shift+Z é inofensivo depois do Esc)', async ({ page }) => {
    await openCanvas(page);
    const before = await rectOf(page, '#card-1');
    const from = await cardPadPoint(page, '#card-1');

    await page.keyboard.down('Alt');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y + 24, { steps: 10 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.keyboard.up('Alt');
    await expect.poll(async () => (await rectOf(page, '#card-1')).y).toBe(before.y);

    await page.keyboard.press('Control+Shift+z');
    expect(await rectOf(page, '#card-1')).toEqual(before);
    expect(await modificationCount(page)).toBe(0);
  });
});
