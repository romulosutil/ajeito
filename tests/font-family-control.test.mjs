/**
 * Controle de família tipográfica do HUD (Texto > Família): presets Sans/Serif/Mono do Tailwind,
 * "Padrão do elemento" e valor personalizado validado. Grava `fontFamily` pelo mesmo caminho dos demais
 * controles (applyEdit sobre o alvo capturado no render).
 *
 * (a) lógica pura (`floating-hud/font-family.ts`): presets, rótulos, classificação e validação;
 * (b) FloatingHUD real em DOM falso: markup/acessibilidade, gravação, reset, estados, multi-seleção,
 *     entrada inválida e isolamento A -> B (a matriz geral está em hud-edit-isolation.test.mjs).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { makeEvent } from './helpers/fake-dom.mjs';
import { loadPureModule } from './helpers/ts-modules.mjs';

const FF = await loadPureModule('src-canvas/ui/floating-hud/font-family.ts');
const preset = (key) => FF.FONT_FAMILY_PRESETS.find((p) => p.key === key);
const SERIF = preset('serif').value;
const MONO = preset('mono').value;

// ============================================================================================
// (a) lógica pura
// ============================================================================================
describe('font-family.ts: presets, rótulos e classificação', () => {
  it('expõe Sans, Serif e Mono com a pilha e a intenção Tailwind (font-sans|serif|mono)', () => {
    assert.deepEqual(FF.FONT_FAMILY_PRESETS.map((p) => [p.key, p.label, p.intent]), [
      ['sans', 'Sans', 'font-sans'],
      ['serif', 'Serif', 'font-serif'],
      ['mono', 'Mono', 'font-mono'],
    ]);
    assert.match(preset('sans').value, /^ui-sans-serif, system-ui, sans-serif/);
    assert.match(SERIF, /^ui-serif, Georgia/);
    assert.match(MONO, /^ui-monospace, SFMono-Regular/);
  });

  it('classifica a pilha pelo conteúdo (ignora aspas, caixa e espaços) e devolve null para o resto', () => {
    assert.equal(FF.classifyFontFamily(SERIF), 'serif');
    assert.equal(FF.classifyFontFamily(MONO.toUpperCase()), 'mono');
    assert.equal(FF.classifyFontFamily(SERIF.replace(/"/g, "'").replace(/, /g, ',')), 'serif');
    assert.equal(FF.classifyFontFamily('Inter, sans-serif'), null);
    assert.equal(FF.classifyFontFamily(''), null);
    assert.equal(FF.classifyFontFamily(undefined), null);
  });

  it('rótulo: padrão sem sobrescrita; preset por nome; 1ª família para valor próprio', () => {
    assert.equal(FF.fontFamilyLabel(SERIF, false), 'Padrão do elemento');
    assert.equal(FF.fontFamilyLabel(SERIF, true), 'Serif');
    assert.equal(FF.fontFamilyLabel('"Open Sans", Arial, sans-serif', true), 'Open Sans');
    assert.equal(FF.fontFamilyLabel("'Fira Code', monospace", true), 'Fira Code');
    assert.equal(FF.fontFamilyLabel('', true), 'Padrão do elemento');
  });

  it('divide a lista só por vírgulas fora de aspas e parênteses', () => {
    assert.deepEqual(FF.splitFontFamilyList('"A, B", var(--x, Inter), C'), ['"A, B"', 'var(--x, Inter)', 'C']);
  });
});

describe('font-family.ts: validação do valor personalizado', () => {
  const ok = (raw) => {
    const r = FF.validateFontFamilyInput(raw);
    assert.equal(r.ok, true, `deveria aceitar: ${raw}`);
    return r.value;
  };
  const bad = (raw, reason = 'invalid') => {
    const r = FF.validateFontFamilyInput(raw);
    assert.equal(r.ok, false, `deveria recusar: ${JSON.stringify(raw)}`);
    assert.equal(r.reason, reason);
    assert.equal(r.value, undefined);
    if (reason === 'invalid') assert.ok(r.message, 'recusa precisa de mensagem para o usuário');
    return r;
  };

  it('aceita listas de famílias válidas e normaliza o separador', () => {
    assert.equal(ok('Inter'), 'Inter');
    assert.equal(ok('Inter,sans-serif'), 'Inter, sans-serif');
    assert.equal(ok('  "Open Sans" ,  Arial , sans-serif '), '"Open Sans", Arial, sans-serif');
    assert.equal(ok("'Fira Code', monospace"), "'Fira Code', monospace");
    assert.equal(ok('Segoe UI, system-ui'), 'Segoe UI, system-ui');
    assert.equal(ok('var(--font-sans)'), 'var(--font-sans)');
    assert.equal(ok('var(--font-sans, Inter), serif'), 'var(--font-sans, Inter), serif');
    assert.equal(ok('Noto Sans JP, "Hiragino Sans", sans-serif'), 'Noto Sans JP, "Hiragino Sans", sans-serif');
  });

  it('vazio não é erro: nada a gravar (reason=empty)', () => {
    bad('', 'empty');
    bad('   ', 'empty');
    bad(undefined, 'empty');
    bad(null, 'empty');
    bad(42, 'empty');
  });

  it('recusa o que escaparia da declaração ou geraria CSS inválido', () => {
    bad('Inter; color: red');
    bad('Inter } body { display:none');
    bad('Inter { x');
    bad('url(http://evil/x.woff)');
    bad('Inter !important');
    bad('Inter\nArial');
    bad('<script>alert(1)</script>');
    bad('@import "x"');
    bad('Inter\\');
    bad('"Inter, sans-serif'); // aspas sem fechar
    bad('Inter,, serif'); // item vazio
    bad(',Inter');
    bad('Inter,');
    bad('123abc'); // nome sem aspas não pode começar com dígito
    bad('Inter 99, serif');
    bad('var(--x');
    bad('x'.repeat(201));
  });

  it('o aviso é uma frase curta em pt-BR', () => {
    const r = bad('a;b');
    assert.match(r.message, /nomes de fonte/i);
  });
});

// ============================================================================================
// (b) FloatingHUD real
// ============================================================================================
const triggerOf = (h) => h.find('[data-field-menu="fontFamily"]');
const valueText = (h) => triggerOf(h).querySelector('.ajeito-field-value').textContent;
const input = (h) => h.find('#ajeito-input-font-family');
const hint = (h) => h.find('#ajeito-font-family-hint');

/** Abre o menu da família e devolve o item pelo seletor de atributo. */
function menuItem(h, selector) {
  triggerOf(h).click();
  assert.equal(h.menuEl.hidden, false, 'menu Família deveria abrir');
  const item = h.menuEl.querySelector(selector);
  assert.ok(item, `item ${selector} não existe`);
  return item;
}
const pickPreset = (h, key) => {
  const item = menuItem(h, `[data-tw-intent="${preset(key).intent}"]`);
  h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
};
const pickReset = (h) => {
  const item = menuItem(h, '[data-font-family-reset="true"]');
  h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
};
const familyDiff = (h, el, state = 'default') => h.diffOf(el, 'fontFamily', state);

describe('HUD: markup e acessibilidade do field Família', () => {
  it('field-dropdown com rótulo, aria-haspopup/expanded e valor "Padrão do elemento"', () => {
    const h = createHudHarness();
    h.select(h.makeEl('A'));
    const t = triggerOf(h);
    assert.ok(t, 'gatilho do menu Família');
    assert.equal(t.tagName, 'BUTTON');
    assert.equal(t.getAttribute('type'), 'button');
    assert.equal(t.getAttribute('aria-haspopup'), 'menu');
    assert.equal(t.getAttribute('aria-expanded'), 'false');
    assert.equal(t.getAttribute('aria-label'), 'Família: Padrão do elemento');
    assert.equal(valueText(h), 'Padrão do elemento');
  });

  it('campo de valor personalizado: label associado, dica descrita por aria-describedby, sem erro inicial', () => {
    const h = createHudHarness();
    h.select(h.makeEl('A'));
    const i = input(h);
    assert.ok(i);
    assert.equal(i.getAttribute('type'), 'text');
    assert.equal(i.getAttribute('aria-invalid'), 'false');
    assert.equal(i.getAttribute('aria-describedby'), 'ajeito-font-family-hint');
    assert.equal(i.getAttribute('autocomplete'), 'off');
    assert.equal(i.getAttribute('spellcheck'), 'false');
    assert.ok(h.find('label[for="ajeito-input-font-family"]'), 'label for= ligado ao input');
    assert.equal(hint(h).getAttribute('role'), 'status');
    assert.equal(hint(h).hidden, true, 'dica escondida sem erro');
    assert.equal(i.value, '');
  });

  it('menu: "Padrão do elemento" + Sans/Serif/Mono como menuitemradio; o padrão é o corrente', () => {
    const h = createHudHarness();
    h.select(h.makeEl('A'));
    triggerOf(h).click();
    const items = h.menuEl.querySelectorAll('.ajeito-menu-item');
    assert.equal(items.length, 4);
    for (const it of items) assert.equal(it.getAttribute('role'), 'menuitemradio');
    const labels = items.map((it) => it.querySelector('.ajeito-menu-item-label').textContent);
    assert.deepEqual(labels, ['Padrão do elemento', 'Sans', 'Serif', 'Mono']);
    assert.deepEqual(items.map((it) => it.getAttribute('aria-checked')), ['true', 'false', 'false', 'false']);
    // Os presets carregam a pilha CSS e a intenção Tailwind
    const serif = h.menuEl.querySelector('[data-tw-intent="font-serif"]');
    assert.equal(serif.dataset.prop, 'fontFamily');
    assert.equal(serif.dataset.val, SERIF);
  });

  it('ordem na seção Texto: Família antes de Peso/Tamanho, em largura total', () => {
    const h = createHudHarness();
    h.select(h.makeEl('A'));
    const body = h.find('#ajeito-accordion-body-typography');
    const keys = body.querySelectorAll('[data-field-menu]').map((n) => n.dataset.fieldMenu);
    assert.deepEqual(keys, ['fontFamily', 'fontWeight', 'fontSize']);
    assert.equal(body.querySelectorAll('.ajeito-prop--wide').length, 2, 'Família e valor personalizado ocupam a linha toda');
  });
});

describe('HUD: gravar a família', () => {
  it('preset Serif grava fontFamily (pilha + font-serif) e o painel reflete o valor', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickPreset(h, 'serif');

    const diff = familyDiff(h, A);
    assert.ok(diff && !diff.isPreloaded);
    assert.equal(diff.after, SERIF);
    assert.equal(diff.tailwindIntent, 'font-serif');
    assert.equal(A.style.fontFamily, SERIF);
    assert.equal(valueText(h), 'Serif');
    assert.equal(triggerOf(h).getAttribute('aria-label'), 'Família: Serif');
    // menu reaberto marca Serif como corrente
    triggerOf(h).click();
    assert.equal(h.menuEl.querySelector('[data-tw-intent="font-serif"]').getAttribute('aria-checked'), 'true');
    assert.equal(h.menuEl.querySelector('[data-font-family-reset="true"]').getAttribute('aria-checked'), 'false');
    const mod = h.payloadFor(A);
    assert.ok(mod, 'A no payload');
    assert.equal(mod.styleDiff.fontFamily.after, SERIF);
  });

  it('Sans e Mono gravam a intenção correspondente', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickPreset(h, 'mono');
    assert.equal(familyDiff(h, A).tailwindIntent, 'font-mono');
    assert.equal(familyDiff(h, A).after, MONO);
    pickPreset(h, 'sans');
    assert.equal(familyDiff(h, A).tailwindIntent, 'font-sans');
  });

  it('valor personalizado válido: grava em `change`, atualiza o field no lugar e mantém o foco do input', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    const i = input(h);
    h.typeInput(i, 'Inter');
    assert.equal(familyDiff(h, A), undefined, 'digitar não grava (só change/Enter)');
    h.commit(i, 'Inter,sans-serif');

    const diff = familyDiff(h, A);
    assert.equal(diff.after, 'Inter, sans-serif');
    assert.equal(diff.exactValueRequested, true);
    assert.equal(A.style.fontFamily, 'Inter, sans-serif');
    assert.equal(input(h), i, 'o painel não é re-renderizado (foco/Tab preservados)');
    assert.equal(i.value, 'Inter, sans-serif');
    assert.equal(valueText(h), 'Inter');
    assert.equal(triggerOf(h).getAttribute('aria-label'), 'Família: Inter');
    assert.equal(i.getAttribute('aria-invalid'), 'false');
  });

  it('Enter confirma (e consome a tecla)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    const i = input(h);
    h.typeInput(i, '"Open Sans", sans-serif');
    const ok = h.fire(i, 'keydown', { key: 'Enter' });
    assert.equal(ok, false, 'preventDefault no Enter');
    assert.equal(familyDiff(h, A).after, '"Open Sans", sans-serif');
    assert.equal(valueText(h), 'Open Sans');
  });

  it('um valor personalizado igual a um preset aparece como o preset', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.commit(input(h), SERIF);
    assert.equal(valueText(h), 'Serif');
    triggerOf(h).click();
    assert.equal(h.menuEl.querySelector('[data-tw-intent="font-serif"]').getAttribute('aria-checked'), 'true');
  });

  it('o valor próprio reaparece no campo ao reselecionar o elemento', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    h.commit(input(h), 'Courier New, monospace');
    h.select(B);
    assert.equal(input(h).value, '');
    assert.equal(valueText(h), 'Padrão do elemento');
    h.select(A);
    assert.equal(input(h).value, 'Courier New, monospace');
    assert.equal(valueText(h), 'Courier New');
  });

  it('undo/redo da família pelo store', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickPreset(h, 'serif');
    h.store.undoLastAction();
    assert.equal(familyDiff(h, A), undefined);
    assert.equal(A.style.fontFamily, '');
    h.store.redoLastAction();
    assert.equal(familyDiff(h, A).after, SERIF);
  });
});

describe('HUD: entrada inválida', () => {
  const invalidCases = ['Inter; color: red', 'a } b', 'url(x)', '"Inter', 'Inter,, serif', '123', 'x'.repeat(250)];

  for (const raw of invalidCases) {
    it(`recusa ${JSON.stringify(raw.length > 30 ? `${raw.slice(0, 12)}…(${raw.length})` : raw)}: nada é gravado, aviso acessível`, () => {
      const h = createHudHarness();
      const A = h.makeEl('A');
      h.select(A);
      const i = input(h);
      h.typeInput(i, raw); // validação ao vivo
      assert.equal(i.getAttribute('aria-invalid'), 'true');
      assert.equal(hint(h).hidden, false);
      assert.ok(hint(h).textContent.length > 0);
      h.commit(i);
      assert.equal(familyDiff(h, A), undefined, 'nada gravado');
      assert.deepEqual(h.writtenProps(A), []);
      assert.equal(h.store.getUndoCount(), 0, 'nenhuma entrada de undo');
      assert.equal(A.style.fontFamily, '');
      assert.equal(h.payloadFor(A), undefined);
      assert.equal(i.getAttribute('aria-invalid'), 'true', 'continua marcado até corrigir');
    });
  }

  it('corrigir o valor limpa o erro e grava', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    const i = input(h);
    h.typeInput(i, 'Inter;');
    assert.equal(i.getAttribute('aria-invalid'), 'true');
    h.typeInput(i, 'Inter');
    assert.equal(i.getAttribute('aria-invalid'), 'false');
    assert.equal(hint(h).hidden, true);
    assert.equal(hint(h).textContent, '');
    h.commit(i);
    assert.equal(familyDiff(h, A).after, 'Inter');
  });

  it('vazio: não grava nem acusa erro e devolve o valor do render', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.commit(input(h), 'Inter');
    const i = input(h);
    h.typeInput(i, '   ');
    assert.equal(i.getAttribute('aria-invalid'), 'false');
    h.commit(i);
    assert.equal(familyDiff(h, A).after, 'Inter', 'a família anterior permanece');
    assert.equal(h.store.getUndoCount(), 1);
  });

  it('evento tardio inválido de A depois de trocar para B: nada em B (nem aviso no painel de B)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    const staleInput = input(h);
    h.typeInput(staleInput, 'x;y');
    h.select(B);
    h.commit(staleInput);
    assert.deepEqual(h.writtenProps(A), []);
    assert.deepEqual(h.writtenProps(B), []);
    assert.equal(input(h).getAttribute('aria-invalid'), 'false');
    assert.equal(hint(h).hidden, true);
  });
});

describe('HUD: "Padrão do elemento"', () => {
  it('remove a sobrescrita de família e devolve o estilo original (com undo)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickPreset(h, 'serif');
    assert.ok(familyDiff(h, A));
    pickReset(h);

    assert.equal(familyDiff(h, A), undefined, 'diff removido');
    assert.deepEqual(h.writtenProps(A), []);
    assert.equal(A.style.fontFamily, '', 'inline restaurado');
    assert.equal(valueText(h), 'Padrão do elemento');
    // desfazer o reset traz o Serif de volta
    h.store.undoLastAction();
    assert.equal(familyDiff(h, A).after, SERIF);
  });

  it('sem sobrescrita é inofensivo (nenhum registro nem undo)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickReset(h);
    assert.equal(h.store.getUndoCount(), 0);
    assert.equal(h.payloadFor(A), undefined);
  });

  it('multi-seleção: cada elemento volta ao SEU original', () => {
    const h = createHudHarness();
    const [A, B, C] = ['A', 'B', 'C'].map((n) => h.makeEl(n));
    const originals = { A: 'Arial, sans-serif', B: 'Verdana, sans-serif', C: 'Georgia, serif' };
    h.store.readBaseComputed = (el, prop) => (prop === 'fontFamily' ? originals[el.id] : '');
    h.select(A, [A, C]);
    pickPreset(h, 'mono');
    assert.equal(familyDiff(h, A).before, 'Arial, sans-serif');
    assert.equal(familyDiff(h, C).before, 'Georgia, serif');
    pickReset(h);
    assert.equal(familyDiff(h, A), undefined);
    assert.equal(familyDiff(h, C), undefined);
    assert.equal(A.style.fontFamily, '');
    assert.equal(C.style.fontFamily, '');
    assert.deepEqual(h.writtenProps(B), [], 'B nunca foi alvo');
  });

  it('só atinge os alvos capturados: reset de A depois de trocar para B não toca B', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    pickPreset(h, 'serif');
    h.select(B);
    pickPreset(h, 'mono'); // B com Mono
    h.select(A);
    triggerOf(h).click();
    const item = h.menuEl.querySelector('[data-font-family-reset="true"]');
    h.select(B); // troca no meio: o menu de A fecha
    h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
    assert.equal(familyDiff(h, A).after, SERIF, 'o clique tardio não executa (menu fechado)');
    assert.equal(familyDiff(h, B).after, MONO, 'B intacto');
  });

  it('aba Hover: grava só no hover e o reset remove só o override do hover', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    pickPreset(h, 'serif'); // default = Serif
    h.find('[data-state-target="hover"]').click();
    pickPreset(h, 'mono');
    assert.equal(familyDiff(h, A, 'hover').after, MONO);
    assert.equal(familyDiff(h, A, 'default').after, SERIF);
    pickReset(h);
    assert.equal(familyDiff(h, A, 'hover'), undefined, 'override do hover removido');
    assert.equal(familyDiff(h, A, 'default').after, SERIF, 'default intacto');
  });
});

describe('HUD: família não vaza entre componentes', () => {
  it('preset em A, troca para B no meio do menu aberto: B intacto', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    const item = menuItem(h, '[data-tw-intent="font-mono"]');
    h.select(B);
    h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
    assert.deepEqual(h.writtenProps(B), []);
    assert.deepEqual(h.writtenProps(A), []);
    assert.equal(valueText(h), 'Padrão do elemento');
  });

  it('valor personalizado de A confirmado depois de trocar para B grava só em A', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    const staleInput = input(h);
    h.typeInput(staleInput, 'Inter');
    h.select(B);
    h.commit(staleInput, 'Inter');
    assert.equal(familyDiff(h, A).after, 'Inter');
    assert.deepEqual(h.writtenProps(B), []);
    assert.equal(input(h).value, '', 'o painel de B não é tocado');
    assert.equal(valueText(h), 'Padrão do elemento');
  });
});
