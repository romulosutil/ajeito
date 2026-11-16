/**
 * Helpers compartilhados pelos testes de isolamento do Floating HUD (`tests/hud-edit-isolation-*.test.mjs`).
 */
import assert from 'node:assert/strict';
import { createHudHarness } from './hud-harness.mjs';
import { makeEvent } from './fake-dom.mjs';
import { loadPureModule } from './ts-modules.mjs';

export const tick = () => new Promise((r) => setTimeout(r, 0));

export function defer() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Ação do HUD. `begin` faz a parte contínua; `finish` é o evento TARDIO (pode vir após a troca de seleção). */
export const inputAction = (label, selector, first, final, expected, extraSetup) => ({
  label,
  kind: 'late',
  setup: extraSetup,
  expected: () => expected,
  begin(h) {
    const input = h.find(selector);
    assert.ok(input, `controle ${selector} não existe no HUD`);
    h.typeInput(input, first);
    return { input };
  },
  async finish(h, ctl) {
    h.commit(ctl.input, final);
  },
});

export const menuAction = (label, key, itemSelector, expected) => ({
  label,
  kind: 'menu',
  expected: () => expected,
  begin(h) {
    const trigger = h.find(`[data-field-menu="${key}"]`);
    assert.ok(trigger, `gatilho de menu ${key} não existe`);
    trigger.click();
    const item = h.menuEl.querySelector(itemSelector);
    assert.ok(item, `item ${itemSelector} não existe no menu ${key}`);
    return { trigger, item };
  },
  async finish(h, ctl) {
    // entrega do clique no item mesmo que o menu já tenha sido fechado/limpo
    h.menuEl.dispatchEvent(makeEvent('click', { target: ctl.item }));
  },
});

export const clickAction = (label, selector, expected, setup) => ({
  label,
  kind: 'late',
  setup,
  expected: typeof expected === 'function' ? expected : () => expected,
  begin(h) {
    const btn = h.find(selector);
    assert.ok(btn, `botão ${selector} não existe no HUD`);
    return { btn };
  },
  async finish(_h, ctl) {
    ctl.btn.click();
  },
});

export const paletteAction = (label, target, prop, twPrefix) => ({
  label,
  kind: 'late',
  setup(h) {
    h.hud.isPaletteOpen = true;
    h.hud.activePaletteTarget = target;
  },
  expected(ctl) {
    return { [prop]: ctl.hex };
  },
  begin(h) {
    const btn = h.findAll('[data-palette-hex]')[3];
    assert.ok(btn, 'paleta Tailwind deveria estar aberta');
    return { btn, hex: btn.dataset.paletteHex, token: btn.dataset.paletteToken, twPrefix };
  },
  async finish(_h, ctl) {
    ctl.btn.click();
  },
});

// Presets de família (lógica pura do HUD): valor CSS esperado de cada item do menu.
export const FONT_FAMILY = await loadPureModule('src-canvas/ui/floating-hud/font-family.ts');
export const SERIF_STACK = FONT_FAMILY.FONT_FAMILY_PRESETS.find((p) => p.key === 'serif').value;

export const ACTIONS = [
  // --- cores (seletor nativo: `input` contínuo + `change` ao fechar) -------------------------
  inputAction('cor de fundo', '#ajeito-color-bg', '#112233', '#445566', { backgroundColor: '#445566' }),
  inputAction('cor do texto', '#ajeito-color-fg', '#223344', '#556677', { color: '#556677' }),
  inputAction('cor da borda', '#ajeito-color-border', '#334455', '#667788', { borderColor: '#667788', borderStyle: 'solid' }),
  inputAction('opacidade', '#ajeito-input-opacity', '70', '40', { opacity: '0.4' }),
  // --- scrubbers numéricos (digitação direta) -----------------------------------------------
  inputAction('tamanho da fonte', '#ajeito-input-font-size', '20', '24', { fontSize: '24px' }),
  // --- família personalizada (texto livre validado; grava só em `change`) --------------------
  inputAction('família da fonte (valor personalizado)', '#ajeito-input-font-family', 'Inter', 'Inter, sans-serif', { fontFamily: 'Inter, sans-serif' }),
  inputAction('padding', '#ajeito-input-padding', '8', '12', { padding: '12px' }),
  inputAction('gap', '#ajeito-input-gap', '6', '10', { gap: '10px' }),
  inputAction('raio', '#ajeito-input-radius', '5', '9', { borderRadius: '9px' }),
  inputAction('largura da borda', '#ajeito-input-border-width', '2', '3', { borderWidth: '3px', borderStyle: 'solid' }),
  // --- menus de preset (peso, cursor, transição...) -----------------------------------------
  menuAction('peso da fonte (menu)', 'fontWeight', '[data-prop="fontWeight"][data-val="700"]', { fontWeight: '700' }),
  menuAction('família da fonte (menu Serif)', 'fontFamily', '[data-prop="fontFamily"][data-tw-intent="font-serif"]', { fontFamily: SERIF_STACK }),
  menuAction('cursor (menu)', 'cursor', '[data-prop="cursor"][data-val="pointer"]', { cursor: 'pointer' }),
  menuAction('opacidade (preset)', 'opacity', '[data-prop="opacity"][data-val="0.5"]', { opacity: '0.5' }),
  menuAction('padding (preset)', 'padding', '[data-prop="padding"][data-val="16px"]', { padding: '16px' }),
  menuAction('largura da borda (preset)', 'borderWidth', '[data-prop="borderWidth"][data-val="2px"]', { borderWidth: '2px', borderStyle: 'solid' }),
  menuAction('duração da transição (menu)', 'transitionDuration', '[data-transition-duration="300ms"]', { transitionDuration: '300ms' }),
  menuAction('propriedade da transição (menu)', 'transitionProperty', '[data-transition-prop="opacity"]', { transitionProperty: 'opacity' }),
  // --- cliques imediatos ---------------------------------------------------------------------
  clickAction('direção do flex', '[data-flex-dir="column"]', { flexDirection: 'column' }),
  clickAction('centralizar', '[data-flex-center]', { alignItems: 'center', justifyContent: 'center' }),
  // --- paleta Tailwind (chips) nos três alvos -----------------------------------------------
  paletteAction('chip Tailwind -> fundo', 'bg', 'backgroundColor', 'bg'),
  paletteAction('chip Tailwind -> texto', 'fg', 'color', 'text'),
  paletteAction('chip Tailwind -> borda', 'border', 'borderColor', 'border'),
  // --- EyeDropper: promessa resolvida DEPOIS da troca ----------------------------------------
  {
    label: 'conta-gotas (EyeDropper)',
    kind: 'late',
    setup(h) {
      h.dropper = defer();
      h.window.EyeDropper = class {
        open() {
          return h.dropper.promise;
        }
      };
    },
    expected: () => ({ backgroundColor: '#abcdef' }),
    begin(h) {
      const btn = h.find('#ajeito-eyedropper');
      assert.ok(btn, 'conta-gotas deveria existir com window.EyeDropper');
      btn.click();
      return { btn };
    },
    async finish(h) {
      h.dropper.resolve({ sRGBHex: '#abcdef' });
      await tick();
    },
  },
];

export function arrange(action, mode = 'single') {
  const h = createHudHarness();
  const [A, B, C, D] = ['A', 'B', 'C', 'D'].map((n) => h.makeEl(n));
  action.setup?.(h);
  h.select(A, mode === 'multi' ? [A, C] : undefined);
  if (mode === 'hover') h.find('[data-state-target="hover"]').click();
  const ctl = action.begin(h);
  return { h, A, B, C, D, ctl, state: mode === 'hover' ? 'hover' : 'default' };
}

/** Fingerprint do que o HUD mostra para o elemento selecionado (detecta "infecção" visual do painel). */
export function uiFingerprint(h) {
  const pick = (s) => h.find(s)?.value ?? null;
  return JSON.stringify({
    bg: pick('#ajeito-color-bg'),
    fg: pick('#ajeito-color-fg'),
    border: pick('#ajeito-color-border'),
    opacity: pick('#ajeito-input-opacity'),
    padding: pick('#ajeito-input-padding'),
    gap: pick('#ajeito-input-gap'),
    radius: pick('#ajeito-input-radius'),
    size: pick('#ajeito-input-font-size'),
    family: pick('#ajeito-input-font-family'),
    familyLabel: h.find('[data-field-menu="fontFamily"] .ajeito-field-value')?.textContent ?? null,
    familyInvalid: h.find('#ajeito-input-font-family')?.getAttribute('aria-invalid') ?? null,
    bw: pick('#ajeito-input-border-width'),
    bgHex: h.find('#ajeito-chip-bg .ajeito-swatch-hex')?.textContent ?? null,
    fgHex: h.find('#ajeito-chip-fg .ajeito-swatch-hex')?.textContent ?? null,
    wcag: h.find('.ajeito-wcag-badge')?.title ?? null,
  });
}

export function assertUntouched(h, el, before, label) {
  assert.equal(h.snapshot(el), before.snapshot, `${label}: style inline/attrs/styleDiff/cascadeDiffs mudaram`);
  assert.deepEqual(h.writtenProps(el), [], `${label}: recebeu edição indevida`);
  assert.equal(h.payloadFor(el), undefined, `${label}: apareceu no payload enviado ao agente`);
}

export function assertReceived(h, el, action, ctl, state, label) {
  for (const [prop, value] of Object.entries(action.expected(ctl))) {
    const diff = h.diffOf(el, prop, state);
    assert.ok(diff && !diff.isPreloaded, `${label}: ${prop} não foi gravado em ${state}`);
    assert.equal(diff.after, value, `${label}: ${prop} (${state})`);
  }
}
