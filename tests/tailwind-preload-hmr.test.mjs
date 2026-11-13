/**
 * Pré-carregamento das classes Tailwind (SessionStore REAL, elementos falsos):
 *  1. HMR: o snapshot de classes é invalidado e recalculado quando `className` muda, sem tocar nos
 *     overrides já gravados pelo usuário;
 *  2. variantes `focus-within:` e importância (`!p-4`, `hover:!p-4`, `p-4!`), com `tailwindIntent`
 *     íntegro;
 *  4. família tipográfica (`fontFamily`): intent `font-sans|serif|mono|[...]`, preload, undo, payload
 *     e persistência.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FakeEl, makeMemoryStorage, setupThemeStore } from './helpers/theme-store-harness.mjs';

let env;
let store;
let SessionStore;

function setup(opts) {
  env = setupThemeStore(opts);
  store = env.store;
  SessionStore = env.SessionStore;
}

const SANS = 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"';
const SERIF = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

describe('splitTailwindToken (variantes e importância)', () => {
  beforeEach(() => setup());

  it('separa variantes, utilitária e marcador `!` (v3 antes, v4 depois)', () => {
    const split = (t) => SessionStore.splitTailwindToken(t);
    assert.deepEqual(split('p-4'), { variants: [], utility: 'p-4', important: false });
    assert.deepEqual(split('!p-4'), { variants: [], utility: 'p-4', important: true });
    assert.deepEqual(split('p-4!'), { variants: [], utility: 'p-4', important: true });
    assert.deepEqual(split('hover:!p-4'), { variants: ['hover'], utility: 'p-4', important: true });
    assert.deepEqual(split('hover:bg-red-500!'), { variants: ['hover'], utility: 'bg-red-500', important: true });
    assert.deepEqual(split('!hover:p-4'), { variants: ['hover'], utility: 'p-4', important: true });
    assert.deepEqual(split('md:hover:p-4'), { variants: ['md', 'hover'], utility: 'p-4', important: false });
  });

  it('não corta em `:` dentro de colchetes/parênteses', () => {
    const t = SessionStore.splitTailwindToken('data-[state=open]:bg-[color:var(--x)]!');
    assert.deepEqual(t, { variants: ['data-[state=open]'], utility: 'bg-[color:var(--x)]', important: true });
    const f = SessionStore.splitTailwindToken("font-['Open_Sans',serif]");
    assert.deepEqual(f, { variants: [], utility: "font-['Open_Sans',serif]", important: false });
  });

  it('isImportantTailwindIntent / markTailwindImportant', () => {
    assert.equal(SessionStore.isImportantTailwindIntent('hover:!bg-red-500'), true);
    assert.equal(SessionStore.isImportantTailwindIntent('bg-red-500!'), true);
    assert.equal(SessionStore.isImportantTailwindIntent('bg-red-500'), false);
    assert.equal(SessionStore.isImportantTailwindIntent(undefined), false);
    assert.equal(SessionStore.markTailwindImportant('bg-red-500'), '!bg-red-500');
    assert.equal(SessionStore.markTailwindImportant('hover:p-4'), 'hover:!p-4');
    assert.equal(SessionStore.markTailwindImportant('data-[state=open]:p-4'), 'data-[state=open]:!p-4');
    assert.equal(SessionStore.markTailwindImportant('hover:!p-4'), 'hover:!p-4', 'já importante: não duplica');
    assert.equal(SessionStore.markTailwindImportant('p-4!'), 'p-4!', 'sufixo v4 preservado');
  });
});

describe('preload: focus-within, importância e variantes não lidas', () => {
  beforeEach(() => setup());

  it('focus-within: vira a aba Foco; focus e focus-visible vencem focus-within em qualquer ordem', () => {
    const only = store.ensureRecord(new FakeEl({ className: 'focus-within:bg-red-500' }));
    assert.equal(only.cascadeDiffs.focus.backgroundColor.after, '#ef4444');
    assert.equal(only.cascadeDiffs.focus.backgroundColor.tailwindIntent, 'focus-within:bg-red-500');
    assert.equal(only.cascadeDiffs.focus.backgroundColor.stateTarget, 'focus');

    const a = store.ensureRecord(new FakeEl({ className: 'focus-within:bg-red-500 focus:bg-blue-500' }));
    const b = store.ensureRecord(new FakeEl({ className: 'focus:bg-blue-500 focus-within:bg-red-500' }));
    assert.equal(a.cascadeDiffs.focus.backgroundColor.after, '#3b82f6', 'focus > focus-within');
    assert.equal(b.cascadeDiffs.focus.backgroundColor.after, '#3b82f6', 'a ordem das classes não muda o resultado');

    const c = store.ensureRecord(new FakeEl({ className: 'focus-visible:bg-green-500 focus:bg-blue-500' }));
    const d = store.ensureRecord(new FakeEl({ className: 'focus:bg-blue-500 focus-visible:bg-green-500' }));
    assert.equal(c.cascadeDiffs.focus.backgroundColor.after, '#22c55e', 'focus-visible > focus');
    assert.equal(d.cascadeDiffs.focus.backgroundColor.after, '#22c55e');
  });

  it('focus-within não vaza para a aba Padrão', () => {
    const rec = store.ensureRecord(new FakeEl({ className: 'p-2 focus-within:p-4' }));
    assert.equal(rec.cascadeDiffs.default.padding.after, '8px');
    assert.equal(rec.cascadeDiffs.focus.padding.after, '16px');
  });

  it('prefixo `!` (v3/v4), sufixo `!` (v4) e hover:!: valor lido e estado corretos', () => {
    const el = new FakeEl({ className: '!bg-red-500 text-white! hover:!p-4 focus:rounded-lg!' });
    const rec = store.ensureRecord(el);
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, '#ef4444');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.tailwindIntent, '!bg-red-500');
    assert.equal(rec.cascadeDiffs.default.color.after, '#ffffff');
    assert.equal(rec.cascadeDiffs.default.color.tailwindIntent, 'text-white!');
    assert.equal(rec.cascadeDiffs.hover.padding.after, '16px');
    assert.equal(rec.cascadeDiffs.hover.padding.tailwindIntent, 'hover:!p-4');
    assert.equal(rec.cascadeDiffs.hover.padding.stateTarget, 'hover');
    assert.equal(rec.cascadeDiffs.focus.borderRadius.after, '8px');
    assert.equal(rec.cascadeDiffs.default.padding, undefined, 'hover:!p-4 não vaza para o base');
  });

  it('classe importante vence a não importante da mesma propriedade/estado, em qualquer ordem', () => {
    const a = store.ensureRecord(new FakeEl({ className: '!bg-red-500 bg-blue-500' }));
    const b = store.ensureRecord(new FakeEl({ className: 'bg-blue-500 !bg-red-500' }));
    const c = store.ensureRecord(new FakeEl({ className: 'bg-red-500! bg-blue-500' }));
    const d = store.ensureRecord(new FakeEl({ className: 'hover:bg-blue-500 hover:!bg-red-500' }));
    for (const rec of [a, b, c]) assert.equal(rec.cascadeDiffs.default.backgroundColor.after, '#ef4444');
    assert.equal(d.cascadeDiffs.hover.backgroundColor.after, '#ef4444');
  });

  it('getEffectiveStyle: `!` do base vence hover sem `!`; hover com `!` vence normalmente', () => {
    const el = new FakeEl({ className: 'bg-red-500! hover:bg-blue-500' });
    store.ensureRecord(el);
    const hover = store.getEffectiveStyle(el, 'backgroundColor', 'hover');
    assert.equal(hover.value, '#ef4444', 'o !important do base vence a variante hover');
    assert.equal(hover.isInherited, true);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#ef4444');

    const el2 = new FakeEl({ className: 'bg-red-500! hover:bg-blue-500!' });
    store.ensureRecord(el2);
    const hover2 = store.getEffectiveStyle(el2, 'backgroundColor', 'hover');
    assert.equal(hover2.value, '#3b82f6');
    assert.equal(hover2.isInherited, false);

    const el3 = new FakeEl({ className: 'bg-red-500 hover:bg-blue-500' });
    store.ensureRecord(el3);
    assert.equal(store.getEffectiveStyle(el3, 'backgroundColor', 'hover').value, '#3b82f6', 'sem `!`: hover vence (regressão)');
  });

  it('variantes não lidas (md:, dark:, group-hover:, combinadas) são ignoradas sem quebrar', () => {
    const el = new FakeEl({
      className: 'p-2 md:p-8 dark:bg-black group-hover:bg-red-500 md:hover:p-6 hover:md:p-6 sm:!p-3 [&:hover]:p-9 bg-blue-500',
    });
    const rec = store.ensureRecord(el);
    assert.equal(rec.cascadeDiffs.default.padding.after, '8px');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, '#3b82f6');
    assert.deepEqual(Object.keys(rec.cascadeDiffs.hover), []);
    assert.deepEqual(Object.keys(rec.cascadeDiffs.focus), []);
  });

  it('tailwindIntent gerado herda o `!` da classe substituída (e só nesse caso)', () => {
    const el = new FakeEl({ className: '!bg-red-500 text-white' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#10b981', {});
    const rec = store.getRecord(el);
    assert.equal(rec.styleDiff.backgroundColor.tailwindIntent, '!bg-emerald-500', 'token oficial + !');
    store.recordStyleChange(el, 'backgroundColor', '#123456', {});
    assert.equal(rec.styleDiff.backgroundColor.tailwindIntent, '!bg-[#123456]');
    // propriedade cujo base NÃO era importante: intent normal
    store.recordStyleChange(el, 'color', '#000000', {});
    assert.equal(rec.styleDiff.color.tailwindIntent, 'text-black');
  });

  it('estado subordinado a um base importante também sai com `!` (senão o base venceria o estado)', () => {
    const el = new FakeEl({ className: 'bg-red-500!' });
    store.ensureRecord(el);
    store.setElementStateTarget(el, 'hover');
    store.recordStyleChange(el, 'backgroundColor', '#3b82f6', { stateTarget: 'hover' });
    const rec = store.getRecord(el);
    assert.equal(rec.styleDiff['hover:backgroundColor'].tailwindIntent, 'hover:!bg-blue-500');
  });

  it('intent informado pelo chamador nunca é reescrito; sem `!` nada muda', () => {
    const el = new FakeEl({ className: '!p-4' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'padding', '24px', { tailwindIntent: 'p-6' });
    assert.equal(store.getRecord(el).styleDiff.padding.tailwindIntent, 'p-6');
    const plain = new FakeEl({ className: 'p-4' });
    store.ensureRecord(plain);
    store.recordStyleChange(plain, 'padding', '24px', {});
    assert.equal(store.getRecord(plain).styleDiff.padding.tailwindIntent, 'p-6');
  });

  it('override do usuário em propriedade importante é escrito com prioridade important no preview', () => {
    const el = new FakeEl({ className: '!bg-red-500' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#10b981', {});
    assert.equal(el.style.backgroundColor, '#10b981');
    assert.equal(el.importantProps.backgroundColor, true, 'a classe ! da página venceria um inline comum');
    const normal = new FakeEl({ className: 'bg-red-500' });
    store.ensureRecord(normal);
    store.recordStyleChange(normal, 'backgroundColor', '#10b981', {});
    assert.equal(normal.importantProps.backgroundColor, undefined, 'sem `!` segue a atribuição simples');
  });
});

describe('HMR: snapshot de classes invalidado e recalculado', () => {
  beforeEach(() => setup());

  it('className mudou: default/hover recalculados na próxima leitura (getEffectiveStyle)', () => {
    const el = new FakeEl({ className: 'bg-red-500 hover:bg-blue-500' });
    store.ensureRecord(el);
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#ef4444');
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'hover').value, '#3b82f6');

    el.className = 'bg-green-500 hover:bg-amber-500 p-4'; // HMR
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#22c55e');
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'hover').value, '#f59e0b');
    assert.equal(store.getEffectiveStyle(el, 'padding', 'default').value, '16px');
    assert.equal(store.getRecord(el).originalClasses, 'bg-green-500 hover:bg-amber-500 p-4');
  });

  it('ensureRecord também recalcula (ex.: setElementStateTarget / recordStyleChange)', () => {
    const el = new FakeEl({ className: 'p-2' });
    const rec = store.ensureRecord(el);
    assert.equal(rec.cascadeDiffs.default.padding.after, '8px');
    el.className = 'p-6 focus:p-8';
    const again = store.ensureRecord(el);
    assert.equal(again, rec, 'mesmo registro (nada é recriado)');
    assert.equal(rec.cascadeDiffs.default.padding.after, '24px');
    assert.equal(rec.cascadeDiffs.focus.padding.after, '32px');
  });

  it('classe removida some do preload e o inline que o preview escreveu volta ao autoral', () => {
    const el = new FakeEl({ className: 'text-white p-2', style: 'color: orange' });
    store.ensureRecord(el);
    store.setElementStateTarget(el, 'default'); // preview escreve color/padding no inline
    assert.equal(el.style.color, '#ffffff');
    assert.equal(el.style.padding, '8px');

    el.className = 'p-2'; // HMR: text-white saiu
    assert.equal(store.refreshPreloadedClasses(el), true);
    const rec = store.getRecord(el);
    assert.equal(rec.cascadeDiffs.default.color, undefined);
    assert.equal(el.style.color, 'orange', 'inline autoral restaurado');
    assert.equal(el.style.padding, '8px');
  });

  it('NÃO sobrescreve override já gravado na sessão (preloaded é refeito, override fica)', () => {
    const el = new FakeEl({ className: 'bg-red-500 p-2 hover:bg-blue-500' });
    store.ensureRecord(el);
    store.recordStyleChange(el, 'backgroundColor', '#10b981', {}); // override do usuário no base
    store.recordStyleChange(el, 'backgroundColor', '#000000', { stateTarget: 'hover' }); // e no hover
    const before = store.getRecord(el).styleDiff.backgroundColor;

    el.className = 'bg-purple-500 p-4 hover:bg-pink-500'; // HMR muda tudo
    assert.equal(store.refreshPreloadedClasses(el), true);
    const rec = store.getRecord(el);
    assert.equal(rec.cascadeDiffs.default.backgroundColor.after, '#10b981', 'override do base preservado');
    assert.equal(rec.cascadeDiffs.default.backgroundColor.isPreloaded, false);
    assert.equal(rec.cascadeDiffs.hover.backgroundColor.after, '#000000', 'override do hover preservado');
    assert.equal(rec.styleDiff.backgroundColor, before, 'styleDiff intocado');
    assert.equal(rec.cascadeDiffs.default.padding.after, '16px', 'o que NÃO era override foi recalculado');
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'default').value, '#10b981');
    assert.equal(store.getEffectiveStyle(el, 'backgroundColor', 'hover').value, '#000000');
    // o payload continua com as duas edições
    const payload = store.buildPayload();
    assert.equal(payload.modifications.length, 1);
    assert.equal(payload.modifications[0].styleDiff.backgroundColor.after, '#10b981');
  });

  it('sem mudança de classes não recalcula (idempotente, sem custo)', () => {
    const el = new FakeEl({ className: 'bg-red-500' });
    store.ensureRecord(el);
    let calls = 0;
    // o método estático vive na classe-base da cadeia (tailwind-statics), não em SessionStore
    let Owner = SessionStore;
    while (!Object.prototype.hasOwnProperty.call(Owner, 'preloadExistingClasses')) Owner = Object.getPrototypeOf(Owner);
    const original = Owner.preloadExistingClasses;
    Owner.preloadExistingClasses = (...args) => {
      calls++;
      return original.apply(Owner, args);
    };
    try {
      for (let i = 0; i < 5; i++) {
        store.getEffectiveStyle(el, 'backgroundColor', 'default');
        store.ensureRecord(el);
      }
      assert.equal(store.refreshPreloadedClasses(el), false);
      assert.equal(calls, 0);
      el.className = 'bg-blue-500';
      store.getEffectiveStyle(el, 'backgroundColor', 'default');
      store.getEffectiveStyle(el, 'backgroundColor', 'default');
      assert.equal(calls, 1, 'recalculou uma vez só');
    } finally {
      Owner.preloadExistingClasses = original;
    }
  });

  it('elemento sem registro: refreshPreloadedClasses devolve false e não cria nada', () => {
    const el = new FakeEl({ className: 'p-2' });
    assert.equal(store.refreshPreloadedClasses(el), false);
    assert.equal(store.getRecord(el), undefined);
  });

  it('o preview reaplicado reflete as classes novas (inline do estado ativo)', () => {
    const el = new FakeEl({ className: 'hover:bg-blue-500' });
    store.ensureRecord(el);
    store.setElementStateTarget(el, 'hover');
    assert.equal(el.style.backgroundColor, '#3b82f6');
    el.className = 'hover:bg-amber-500';
    store.getEffectiveStyle(el, 'backgroundColor', 'hover');
    assert.equal(el.style.backgroundColor, '#f59e0b');
  });

  it('persistência: classes mudaram entre sessões -> preload recalculado, override restaurado preservado', () => {
    const storage = makeMemoryStorage();
    const first = new FakeEl({ className: 'bg-red-500 p-2' });
    setup({ elementsBySelector: { '#fake': first } });
    store.setStorageProvider(storage);
    store.enableAutoPersistence(true);
    store.recordStyleChange(first, 'color', '#10b981', {});
    assert.ok(storage.dump()['ajeito:session:/'], 'sessão gravada');

    // "reload": outro store, o elemento agora tem classes diferentes (HMR no meio)
    const reloaded = new FakeEl({ className: 'bg-blue-500 p-4' });
    setup({ elementsBySelector: { '#fake': reloaded } });
    store.setStorageProvider(storage);
    assert.equal(store.restoreFromLocalStorage(), true);
    const rec = store.getRecord(reloaded);
    assert.equal(rec.styleDiff.color.after, '#10b981', 'override restaurado');
    assert.equal(store.getEffectiveStyle(reloaded, 'backgroundColor', 'default').value, '#3b82f6');
    assert.equal(store.getEffectiveStyle(reloaded, 'padding', 'default').value, '16px');
    assert.equal(store.getEffectiveStyle(reloaded, 'color', 'default').value, '#10b981');
  });
});

describe('fontFamily: tailwindIntent', () => {
  beforeEach(() => setup());
  const intent = (value, state) => SessionStore.inferTailwindIntent('fontFamily', value, state);

  it('pilhas padrão do Tailwind -> font-sans / font-serif / font-mono', () => {
    assert.equal(intent(SANS), 'font-sans');
    assert.equal(intent(SERIF), 'font-serif');
    assert.equal(intent(MONO), 'font-mono');
  });

  it('o computed do navegador (aspas, caixa e espaços diferentes) também reconhece a pilha', () => {
    assert.equal(intent("ui-sans-serif,   system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'"), 'font-sans');
    assert.equal(intent('UI-SERIF, georgia, Cambria, "Times New Roman", times, SERIF'), 'font-serif');
    assert.equal(intent('ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace'), 'font-mono');
    assert.equal(intent('ui-sans-serif, system-ui, sans-serif'), 'font-sans', 'sans sem as fontes de emoji');
  });

  it('qualquer outra pilha -> font-[<valor>] com espaços escapados como _', () => {
    assert.equal(intent('Inter, sans-serif'), 'font-[Inter,sans-serif]');
    assert.equal(intent('"Open Sans", sans-serif'), 'font-["Open_Sans",sans-serif]');
    assert.equal(intent("'Playfair Display', Georgia, serif"), "font-['Playfair_Display',Georgia,serif]");
    assert.equal(intent('Roboto  Mono'), 'font-[Roboto_Mono]', 'espaços repetidos viram um só _');
    assert.equal(intent('my_font, serif'), 'font-[my\\_font,serif]', '_ literal é escapado');
    assert.equal(intent('var(--font-inter)'), 'font-[var(--font-inter)]');
    assert.equal(intent('sans-serif'), 'font-[sans-serif]', 'só a pilha padrão completa vira font-sans');
  });

  it('modificador do estado alvo e valor vazio', () => {
    assert.equal(intent(MONO, 'hover'), 'hover:font-mono');
    assert.equal(intent('Inter', 'focus'), 'focus:font-[Inter]');
    assert.equal(intent('Inter', 'open'), 'data-[state=open]:font-[Inter]');
    assert.equal(intent('   '), undefined);
  });

  it('fontWeight continua intacto (regressão)', () => {
    assert.equal(SessionStore.inferTailwindIntent('fontWeight', '700', 'default'), 'font-bold');
    assert.equal(SessionStore.inferTailwindIntent('fontWeight', '650', 'default'), 'font-[650]');
  });
});

describe('fontFamily: preload das classes font-*', () => {
  beforeEach(() => setup());

  it('font-sans / font-serif / font-mono -> pilhas padrão', () => {
    const rec = store.ensureRecord(new FakeEl({ className: 'font-sans hover:font-mono focus:font-serif' }));
    assert.equal(rec.cascadeDiffs.default.fontFamily.after, SANS);
    assert.equal(rec.cascadeDiffs.hover.fontFamily.after, MONO);
    assert.equal(rec.cascadeDiffs.focus.fontFamily.after, SERIF);
    assert.equal(rec.cascadeDiffs.default.fontFamily.tailwindIntent, 'font-sans');
    assert.equal(rec.cascadeDiffs.default.fontFamily.isPreloaded, true);
  });

  it('font-[...] arbitrário: lista, aspas, _ como espaço, dicas family-name:, var() e v4 font-(--x)', () => {
    const parse = (c) => SessionStore.parseTailwindUtility(c);
    assert.deepEqual(parse('font-[Inter,sans-serif]'), { fontFamily: 'Inter,sans-serif' });
    assert.deepEqual(parse("font-['Open_Sans',sans-serif]"), { fontFamily: "'Open Sans',sans-serif" });
    assert.deepEqual(parse('font-[Roboto_Mono]'), { fontFamily: 'Roboto Mono' });
    assert.deepEqual(parse('font-[my\\_font]'), { fontFamily: 'my_font' });
    assert.deepEqual(parse('font-[family-name:var(--f)]'), { fontFamily: 'var(--f)' });
    assert.deepEqual(parse('font-(family-name:--f)'), { fontFamily: 'var(--f)' });
    assert.deepEqual(parse('font-(--f)'), { fontFamily: 'var(--f)' });
  });

  it('peso continua sendo peso; dicas de outros tipos e famílias do config (font-display) ficam de fora', () => {
    const parse = (c) => SessionStore.parseTailwindUtility(c);
    assert.deepEqual(parse('font-[600]'), { fontWeight: '600' });
    assert.deepEqual(parse('font-[weight:650]'), { fontWeight: '650' });
    assert.deepEqual(parse('font-bold'), { fontWeight: '700' });
    assert.equal(parse('font-[length:12px]'), null);
    assert.equal(parse('font-display'), null);
    assert.equal(parse('font-'), null);
  });

  it('classe com sufixo importante e a mesma pilha lida pelo preload casam com o intent', () => {
    const rec = store.ensureRecord(new FakeEl({ className: 'font-mono!' }));
    const after = rec.cascadeDiffs.default.fontFamily.after;
    assert.equal(SessionStore.inferTailwindIntent('fontFamily', after, 'default'), 'font-mono');
  });
});

describe('fontFamily: store (payload, undo/redo, persistência)', () => {
  beforeEach(() => setup({ base: { fontFamily: 'Arial, sans-serif' } }));

  it('recordStyleChange grava no payload com tailwindIntent correto e aplica no preview', () => {
    const el = new FakeEl({ className: 'p-2' });
    store.recordStyleChange(el, 'fontFamily', MONO, {});
    assert.equal(el.style.fontFamily, MONO);
    const payload = store.buildPayload();
    assert.equal(payload.modifications.length, 1);
    const diff = payload.modifications[0].styleDiff.fontFamily;
    assert.equal(diff.after, MONO);
    assert.equal(diff.before, 'Arial, sans-serif');
    assert.equal(diff.tailwindIntent, 'font-mono');
    assert.equal(store.getEffectiveStyle(el, 'fontFamily', 'default').value, MONO);

    store.recordStyleChange(el, 'fontFamily', '"Open Sans", sans-serif', {});
    assert.equal(store.buildPayload().modifications[0].styleDiff.fontFamily.tailwindIntent, 'font-["Open_Sans",sans-serif]');
  });

  it('estado hover: intent com modificador e chave "hover:fontFamily"', () => {
    const el = new FakeEl({ className: '' });
    store.setElementStateTarget(el, 'hover');
    store.recordStyleChange(el, 'fontFamily', SERIF, { stateTarget: 'hover' });
    const rec = store.getRecord(el);
    assert.equal(rec.styleDiff['hover:fontFamily'].tailwindIntent, 'hover:font-serif');
    assert.equal(rec.cascadeDiffs.hover.fontFamily.after, SERIF);
  });

  it('undo restaura o inline anterior e remove o diff; redo reaplica', () => {
    const el = new FakeEl({ className: '', style: 'font-family: Georgia' });
    store.recordStyleChange(el, 'fontFamily', SANS, {});
    assert.equal(el.style.fontFamily, SANS);
    store.undoLastAction();
    assert.equal(el.style.fontFamily, 'Georgia');
    assert.equal(store.getRecord(el), undefined, 'registro vazio descartado');
    assert.equal(store.buildPayload().modifications.length, 0);
    store.redoLastAction();
    assert.equal(el.style.fontFamily, SANS);
    assert.equal(store.buildPayload().modifications[0].styleDiff.fontFamily.tailwindIntent, 'font-sans');
  });

  it('voltar manualmente ao valor original remove o diff (sem entrada before===after no payload)', () => {
    const el = new FakeEl({ className: '' });
    store.recordStyleChange(el, 'fontFamily', MONO, {});
    store.recordStyleChange(el, 'fontFamily', 'Arial, sans-serif', {});
    assert.equal(store.buildPayload().modifications.length, 0);
  });

  it('persiste e restaura (recarregar a página) preservando o intent', () => {
    const storage = makeMemoryStorage();
    const el = new FakeEl({ className: '' });
    setup({ elementsBySelector: { '#fake': el }, base: { fontFamily: 'Arial, sans-serif' } });
    store.setStorageProvider(storage);
    store.enableAutoPersistence(true);
    store.recordStyleChange(el, 'fontFamily', MONO, {});

    const reloaded = new FakeEl({ className: '' });
    setup({ elementsBySelector: { '#fake': reloaded }, base: { fontFamily: 'Arial, sans-serif' } });
    store.setStorageProvider(storage);
    assert.equal(store.restoreFromLocalStorage(), true);
    assert.equal(reloaded.style.fontFamily, MONO, 'estilo re-aplicado no DOM');
    const diff = store.buildPayload().modifications[0].styleDiff.fontFamily;
    assert.equal(diff.tailwindIntent, 'font-mono');
    assert.equal(diff.after, MONO);
    // o undo restaurado também enxerga a propriedade
    assert.equal(store.canUndo(), true);
    store.undoLastAction();
    assert.equal(reloaded.style.fontFamily, '');
  });

  it('no-op: valor idêntico ao já gravado não empilha undo', () => {
    const el = new FakeEl({ className: '' });
    store.recordStyleChange(el, 'fontFamily', MONO, {});
    store.recordStyleChange(el, 'fontFamily', MONO, {});
    assert.equal(store.getUndoCount(), 1);
  });
});
