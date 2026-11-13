/**
 * Isolamento de alvo das edições do Floating HUD ("a cor/tipografia/tamanho vaza para o próximo
 * componente selecionado").
 *
 * Bug original: o seletor de cor nativo emite `input` contínuo e `change` ao fechar. Clicar noutro
 * componente seleciona-o SINCRONAMENTE (pointerdown em captura) antes do `change`; os handlers
 * resolviam o alvo NO DISPARO (`this.activeElement`), então o `change` gravava a cor no elemento
 * recém-selecionado (e em TODA a nova multi-seleção). O mesmo valia para opacidade, scrubbers,
 * menus, paleta, EyeDropper (depois do `await`) e scrub arrastado (listeners de window).
 *
 * Camadas:
 *   (a) invariante por análise de fonte (cobre TODOS os pontos de entrada de uma vez);
 *   (b) matriz executável: FloatingHUD REAL + SessionStore real em DOM falso (tests/helpers/fake-dom.mjs),
 *       ação x cenário (troca de seleção no meio da edição, multi-seleção, aba Hover, null, removido do DOM...);
 *   (c) propriedade/adversarial: sequências pseudoaleatórias DETERMINÍSTICAS + valores inválidos;
 *   (d) store/helper puro com fakes (null, desconectado, sem record fantasma).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { makeEvent } from './helpers/fake-dom.mjs';
import { loadPureModule } from './helpers/ts-modules.mjs';
import { readFloatingHudSource, readFloatingHudBindSource } from './helpers/floating-hud-source.mjs';

const HUD_SRC = readFloatingHudSource();
const tick = () => new Promise((r) => setTimeout(r, 0));

// ============================================================================================
// (a) INVARIANTE POR ANÁLISE DE FONTE
// ============================================================================================

/** Índice do `}` que fecha o `{` em `openIdx`, ignorando strings, templates (com `${}`) e comentários. */
function matchBrace(src, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) return -1;
    } else if (c === '/' && n === '*') {
      i = src.indexOf('*/', i) + 1;
    } else if (c === "'" || c === '"') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
    } else if (c === '`') {
      i = skipTemplate(src, i);
    } else if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function skipTemplate(src, start) {
  for (let i = start + 1; i < src.length; i++) {
    if (src[i] === '\\') i++;
    else if (src[i] === '`') return i;
    else if (src[i] === '$' && src[i + 1] === '{') i = matchBrace(src, i + 1);
  }
  return src.length;
}

/** Corpo `{...}` de um método de classe pelo cabeçalho (regex que termina ANTES do `{`). */
function methodBody(src, headerRe) {
  const m = headerRe.exec(src);
  assert.ok(m, `método não encontrado: ${headerRe}`);
  const open = src.indexOf('{', m.index + m[0].length - 1);
  const close = matchBrace(src, open);
  assert.ok(close > open, `chaves desbalanceadas em ${headerRe}`);
  return { text: src.slice(open, close + 1), start: open, end: close };
}

/**
 * Todos os métodos de 1º nível da classe (indentação de 2 espaços) e as funções de 1º nível dos módulos
 * `floating-hud/*` (`export function nome(this: FloatingHUD, ...)`) com faixa [start, end].
 */
function classMethods(src) {
  const re = /^(?: {2}(?:public |private |protected |static )*|(?:export )?function )(?:async )?([A-Za-z_]\w*)\s*(?:<[^>\n]*>)?\([^\n]*$/gm;
  const out = [];
  let m;
  while ((m = re.exec(src))) {
    const lineEnd = src.indexOf('\n', m.index);
    // assinatura pode ocupar várias linhas: o `{` do corpo é o primeiro `{` seguido de quebra no nível 2
    const open = src.slice(m.index).search(/\)\s*(?::\s*[^{;]+)?\s*\{\s*\n/);
    if (open < 0) continue;
    const bodyOpen = src.indexOf('{', m.index + open);
    const close = matchBrace(src, bodyOpen);
    if (close < 0 || lineEnd < 0) continue;
    out.push({ name: m[1], start: m.index, end: close });
    re.lastIndex = close;
  }
  return out;
}

function enclosingMethod(methods, idx) {
  return methods.find((mm) => idx >= mm.start && idx <= mm.end)?.name ?? '(fora de método)';
}

/** Leituras de seleção VIVA permitidas, com justificativa. Qualquer outra posição é regressão. */
const ALLOWED_LIVE_SELECTION_READS = {
  showForElement: 'único escritor: troca a seleção e invalida os controles (renderEpoch)',
  captureEditContext: 'ÚNICO ponto que snapshota o alvo, chamado no render (bindHUDListeners) — nunca no disparo',
  renderContent: 'render lê o elemento para DESENHAR o painel; não grava estilo',
  renderHudHeader: 'template do cabeçalho lê a multi-seleção só para DESENHAR o banner "N itens"; não grava estilo',
  refresh: 'guarda "há elemento?" antes de re-renderizar; não grava estilo',
};

function liveSelectionReads(src) {
  const methods = classMethods(src);
  const reads = [];
  const re = /this\.(activeElement|allSelectedElements)\b/g;
  let m;
  while ((m = re.exec(src))) reads.push({ field: m[1], method: enclosingMethod(methods, m.index), idx: m.index });
  return reads;
}

describe('(a) invariante de fonte: nenhuma escrita de estilo resolve o alvo no disparo do evento', () => {
  it('this.activeElement / this.allSelectedElements só aparecem nos métodos da allowlist (render/captura/troca)', () => {
    const reads = liveSelectionReads(HUD_SRC);
    assert.ok(reads.length >= 4, 'a análise deveria achar as leituras legítimas (sanidade)');
    const offenders = reads.filter((r) => !(r.method in ALLOWED_LIVE_SELECTION_READS));
    assert.deepEqual(
      offenders.map((o) => `${o.method}: this.${o.field}`),
      [],
      'leitura da seleção VIVA fora da allowlist: o alvo precisa vir do snapshot capturado no render'
    );
  });

  it('bindHUDListeners (inclui bindScrubberField, EyeDropper, paleta, cores, opacidade, flex) não lê a seleção viva', () => {
    // Os listeners vivem nos módulos floating-hud/bind-*.ts (bind-listeners captura o alvo e delega).
    const body = readFloatingHudBindSource();
    for (const marker of ['bindScrubberField', '#ajeito-eyedropper', 'data-palette-hex', 'handleBgColorChange', 'handleOpacityInput', 'data-flex-center']) {
      assert.ok(body.includes(marker), `sanidade: o escopo analisado deveria conter ${marker}`);
    }
    assert.doesNotMatch(body, /this\.activeElement/);
    assert.doesNotMatch(body, /this\.allSelectedElements/);
  });

  it('applyPresetFromItem e o handler de clique do menu usam o alvo capturado ao ABRIR o menu', () => {
    const preset = methodBody(HUD_SRC, /export function applyPresetFromItem\([^)]*\): void \{/).text;
    assert.doesNotMatch(preset, /this\.(activeElement|allSelectedElements)/);
    const menu = methodBody(HUD_SRC, /export function createFieldMenu\(this: FloatingHUD\): void \{/).text;
    assert.doesNotMatch(menu, /this\.(activeElement|allSelectedElements)/);
  });

  it('nenhuma chamada de gravação recebe a seleção viva como alvo', () => {
    assert.doesNotMatch(HUD_SRC, /recordStyleChange\(\s*this\.(activeElement|allSelectedElements)/);
    assert.doesNotMatch(HUD_SRC, /applyStyleToSelection/, 'resolver o alvo no disparo (applyStyleToSelection) foi removido');
    // Toda escrita em lote passa pelo helper puro com o snapshot
    assert.match(HUD_SRC, /applyStyleToTargets\(\s*ctx\.targets/);
  });

  it('o escopo analisado casa com a classe inteira (o scanner de chaves não "perdeu" o fim do método)', () => {
    const methods = classMethods(HUD_SRC);
    const names = methods.map((m) => m.name);
    for (const n of ['showForElement', 'renderContent', 'bindHUDListeners', 'applyPresetFromItem', 'createFieldMenu']) {
      assert.ok(names.includes(n), `método ${n} não detectado pelo scanner`);
    }
    // bindHUDListeners (módulo bind-listeners) delega a todos os binders: o último deles precisa estar no corpo
    const bind = methods.filter((m) => m.name === 'bindHUDListeners').map((m) => HUD_SRC.slice(m.start, m.end));
    assert.ok(
      bind.some((text) => text.includes('bindFlexControls.call(this, b)')),
      'bindHUDListeners deve chamar todos os binders (o scanner não pode ter perdido o fim da função)'
    );
  });

  it('meta: o detector pega a regressão (handler aninhado que lê this.activeElement no disparo)', () => {
    const regressed = HUD_SRC.replace(
      /(const handleBgColorChange = \(\) => \{)/,
      '$1 this.store.recordStyleChange(this.activeElement, "backgroundColor", bgInput.value);'
    );
    assert.notEqual(regressed, HUD_SRC, 'o ponto de injeção da regressão sintética precisa existir');
    const offenders = liveSelectionReads(regressed).filter((r) => !(r.method in ALLOWED_LIVE_SELECTION_READS));
    assert.equal(offenders.length, 1);
    assert.equal(offenders[0].method, 'bindColorControls');
  });

  it('showForElement invalida os controles órfãos: fecha menu, encerra scrub e muda a geração', () => {
    const body = methodBody(HUD_SRC, /public showForElement\(/).text;
    assert.match(body, /renderEpoch/);
    assert.match(body, /closeFieldMenu\(\)/);
    assert.match(body, /activeScrub/);
  });
});

describe('(a) outros pontos de escrita: o alvo do gesto é capturado no INÍCIO, não relido a cada movimento', () => {
  const read = (rel) => fs.readFileSync(rel, 'utf8');

  it('SelectionOverlay: o redimensionamento (handleResizeMove / mouseup) usa o elemento capturado, não currentSelected', () => {
    const src = read('src-canvas/ui/selection-overlay.ts');
    const move = methodBody(src, /private handleResizeMove\(e: MouseEvent\): void \{/).text;
    assert.doesNotMatch(move, /this\.currentSelected/, 'selecionar outro elemento no meio do arraste redimensionaria o novo selecionado');
    assert.match(move, /this\.resizeTarget/);
    const start = methodBody(src, /private startResizeDrag\(e: MouseEvent, dir: ResizeDirection\): void \{/).text;
    assert.match(start, /this\.resizeTarget = el/);
    // o onUp também entrega o elemento redimensionado (não o selecionado de agora) para onAfterResize
    assert.match(start, /const resized = this\.resizeTarget/);
    assert.match(start, /this\.onAfterResize\(resized\)/);
  });

  it('GizmoHandles e DragEngine: o arraste captura `el` antes dos listeners de mousemove', () => {
    const gizmo = read('src-canvas/ui/gizmo-handles.ts');
    for (const header of [/private startRadiusDrag\([^)]*\): void \{/, /private startPaddingDrag\([^)]*\): void \{/]) {
      const body = methodBody(gizmo, header).text;
      assert.match(body, /const el = this\.selectedElement;/);
      // depois da captura, handlers de movimento/soltar não releem this.selectedElement
      const afterCapture = body.slice(body.indexOf('const el = this.selectedElement;') + 40);
      assert.doesNotMatch(afterCapture, /this\.selectedElement/, `${header} relê a seleção durante o gesto`);
    }
    const drag = read('src-canvas/ui/drag-engine.ts');
    const startDrag = methodBody(drag, /public startDrag\(startX: number, startY: number, mods: DragStartMods = \{\}\): void \{/).text;
    const after = startDrag.slice(startDrag.indexOf('const el = this.selectedElement;') + 40);
    assert.doesNotMatch(after, /this\.selectedElement/, 'startDrag relê a seleção depois de capturar el');
  });
});

// ============================================================================================
// (b) MATRIZ EXECUTÁVEL (HUD real, DOM falso)
// ============================================================================================

function defer() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Ação do HUD. `begin` faz a parte contínua; `finish` é o evento TARDIO (pode vir após a troca de seleção). */
const inputAction = (label, selector, first, final, expected, extraSetup) => ({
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

const menuAction = (label, key, itemSelector, expected) => ({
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

const clickAction = (label, selector, expected, setup) => ({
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

const paletteAction = (label, target, prop, twPrefix) => ({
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
const FONT_FAMILY = await loadPureModule('src-canvas/ui/floating-hud/font-family.ts');
const SERIF_STACK = FONT_FAMILY.FONT_FAMILY_PRESETS.find((p) => p.key === 'serif').value;

const ACTIONS = [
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

function arrange(action, mode = 'single') {
  const h = createHudHarness();
  const [A, B, C, D] = ['A', 'B', 'C', 'D'].map((n) => h.makeEl(n));
  action.setup?.(h);
  h.select(A, mode === 'multi' ? [A, C] : undefined);
  if (mode === 'hover') h.find('[data-state-target="hover"]').click();
  const ctl = action.begin(h);
  return { h, A, B, C, D, ctl, state: mode === 'hover' ? 'hover' : 'default' };
}

/** Fingerprint do que o HUD mostra para o elemento selecionado (detecta "infecção" visual do painel). */
function uiFingerprint(h) {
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

function assertUntouched(h, el, before, label) {
  assert.equal(h.snapshot(el), before.snapshot, `${label}: style inline/attrs/styleDiff/cascadeDiffs mudaram`);
  assert.deepEqual(h.writtenProps(el), [], `${label}: recebeu edição indevida`);
  assert.equal(h.payloadFor(el), undefined, `${label}: apareceu no payload enviado ao agente`);
}

function assertReceived(h, el, action, ctl, state, label) {
  for (const [prop, value] of Object.entries(action.expected(ctl))) {
    const diff = h.diffOf(el, prop, state);
    assert.ok(diff && !diff.isPreloaded, `${label}: ${prop} não foi gravado em ${state}`);
    assert.equal(diff.after, value, `${label}: ${prop} (${state})`);
  }
}

describe('(b) matriz: ação x cenário no FloatingHUD real', () => {
  for (const action of ACTIONS) {
    const late = action.kind === 'late';

    describe(action.label, () => {
      // (viii) controles negativos: sem troca de seleção a edição legítima continua funcionando
      it('controle negativo: sem troca, a edição vai para A (default)', async () => {
        const { h, A, B, ctl } = arrange(action);
        const bBefore = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'default', 'A');
        assert.ok(h.payloadFor(A), 'A deveria estar no payload');
        assert.equal(h.snapshot(B), bBefore.snapshot);
      });

      it('controle negativo: multi-seleção [A,C] sem troca aplica em A e C, nunca em B', async () => {
        const { h, A, B, C, ctl } = arrange(action, 'multi');
        const bBefore = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'default', 'A');
        assertReceived(h, C, action, ctl, 'default', 'C');
        assert.equal(h.snapshot(B), bBefore.snapshot);
      });

      it('controle negativo: aba Hover sem troca grava só no hover de A', async () => {
        const { h, A, ctl } = arrange(action, 'hover');
        await action.finish(h, ctl);
        assertReceived(h, A, action, ctl, 'hover', 'A');
        assert.ok(h.writtenProps(A).every((p) => p.startsWith('hover:')), `default de A foi tocado: ${h.writtenProps(A)}`);
      });

      // (i)(ii) o caso do relato
      it(`troca A -> B no meio da edição: B intacto (style, diffs, attrs, payload, painel); ${late ? 'A recebe o valor final' : 'menu fecha e ninguém recebe'}`, async () => {
        const { h, A, B, C, D, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B), ui: uiFingerprint(h) };
        const aBefore = h.snapshot(A);
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, C, { snapshot: h.snapshot(C) }, 'C');
        assertUntouched(h, D, { snapshot: h.snapshot(D) }, 'D');
        assert.equal(uiFingerprint(h), before.ui, 'o painel de B foi alterado pelo evento tardio de A');
        if (late) {
          assertReceived(h, A, action, ctl, 'default', 'A');
          assert.ok(h.payloadFor(A), 'A deveria estar no payload com o valor final');
        } else {
          assert.equal(h.snapshot(A), aBefore, 'menu fechado: nada deveria ser aplicado em A');
          assert.equal(h.menuEl.hidden, true, 'o menu de A deve fechar ao trocar a seleção');
        }
      });

      // (iii)
      it('undo/redo depois da troca afetam só A', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        const undone = [];
        for (let el = h.store.undoLastAction(); el; el = h.store.undoLastAction()) undone.push(el);
        assert.ok(undone.every((el) => el === A), 'undo atingiu elemento diferente de A');
        assert.equal(h.snapshot(B), before.snapshot, 'undo mexeu em B');
        assert.deepEqual(h.writtenProps(A), [], 'undo total deveria devolver A ao estado original');
        const redone = [];
        for (let el = h.store.redoLastAction(); el; el = h.store.redoLastAction()) redone.push(el);
        assert.ok(redone.every((el) => el === A), 'redo atingiu elemento diferente de A');
        assert.equal(h.snapshot(B), before.snapshot, 'redo mexeu em B');
        if (late) assertReceived(h, A, action, ctl, 'default', 'A (redo)');
      });

      // (iv)
      it('multi-seleção [A,C] -> B: B não recebe nada', async () => {
        const { h, A, B, C, D, ctl } = arrange(action, 'multi');
        h.select(B);
        const before = { snapshot: h.snapshot(B), ui: uiFingerprint(h) };
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, D, { snapshot: h.snapshot(D) }, 'D');
        assert.equal(uiFingerprint(h), before.ui);
        if (late) {
          assertReceived(h, A, action, ctl, 'default', 'A');
          assertReceived(h, C, action, ctl, 'default', 'C');
        } else {
          assert.deepEqual(h.writtenProps(A), []);
          assert.deepEqual(h.writtenProps(C), []);
        }
      });

      // (v)
      it('aba Hover ativa em A -> B: nada em B (nem hover nem default); A recebe no hover', async () => {
        const { h, A, B, ctl } = arrange(action, 'hover');
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        assertUntouched(h, B, before, 'B');
        if (late) {
          assertReceived(h, A, action, ctl, 'hover', 'A');
          assert.ok(h.writtenProps(A).every((p) => p.startsWith('hover:')), `o evento tardio caiu no default de A: ${h.writtenProps(A)}`);
        } else {
          assert.deepEqual(h.writtenProps(A), []);
        }
      });

      it('desselecionar (null) antes do evento tardio: sem exceção, ninguém é infectado', async () => {
        const { h, A, B, C, ctl } = arrange(action);
        h.select(B);
        h.select(null);
        const before = { snapshot: h.snapshot(B) };
        await assert.doesNotReject(() => action.finish(h, ctl));
        assertUntouched(h, B, before, 'B');
        assertUntouched(h, C, { snapshot: h.snapshot(C) }, 'C');
        if (late) assertReceived(h, A, action, ctl, 'default', 'A');
      });

      it('A removido do DOM antes do evento tardio: sem exceção, sem escrita no elemento morto, B intacto', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        A.remove();
        const before = { snapshot: h.snapshot(B) };
        const aBefore = h.snapshot(A);
        const stack = h.store.undoStack.length;
        await assert.doesNotReject(() => action.finish(h, ctl));
        assertUntouched(h, B, before, 'B');
        assert.equal(h.snapshot(A), aBefore, 'elemento removido não pode receber a escrita tardia');
        assert.equal(h.store.undoStack.length, stack, 'não pode empilhar undo de elemento morto');
      });

      it('evento tardio DUPLICADO depois da troca é idempotente e não toca em B', async () => {
        const { h, A, B, ctl } = arrange(action);
        h.select(B);
        const before = { snapshot: h.snapshot(B) };
        await action.finish(h, ctl);
        const stack = h.store.undoStack.length;
        const aSnap = h.snapshot(A);
        await action.finish(h, ctl);
        assert.equal(h.store.undoStack.length, stack, 'change duplicado empilhou undo extra');
        assert.equal(h.snapshot(A), aSnap);
        assertUntouched(h, B, before, 'B');
      });
    });
  }
});

describe('(b) cenários específicos do relato', () => {
  it('seletor de cor nativo: escolher cor para A e clicar em B antes do `change` não pinta B (relato do usuário)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    const B = h.makeEl('B');
    h.select(A);
    const bg = h.find('#ajeito-color-bg');
    h.find('#ajeito-chip-bg').click(); // abre o seletor nativo
    h.typeInput(bg, '#ff0000'); // arrastando no gradiente
    h.typeInput(bg, '#ee1111');
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#ee1111', 'A acompanha a cor ao vivo');
    h.select(B); // clique no canvas: seleção troca antes do `change`
    h.commit(bg, '#dd2222'); // usuário confirma o diálogo
    assert.deepEqual(h.writtenProps(B), [], 'B pegou a cor do seletor de A');
    assert.equal(B.getAttribute('style'), null);
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#dd2222', 'A recebe o valor final confirmado');
    assert.equal(h.find('#ajeito-color-bg').value, '#ffffff', 'o seletor de B continua mostrando a cor de B');
  });

  it('`change` sem `input` prévio (valor confirmado direto) após a troca: só A', () => {
    for (const sel of ['#ajeito-color-bg', '#ajeito-color-fg', '#ajeito-color-border']) {
      const h = createHudHarness();
      const [A, B] = [h.makeEl('A'), h.makeEl('B')];
      h.select(A);
      const input = h.find(sel);
      h.select(B);
      h.commit(input, '#123456');
      assert.deepEqual(h.writtenProps(B), [], sel);
      assert.ok(h.writtenProps(A).length > 0, `${sel}: A deveria receber o valor confirmado`);
    }
  });

  it('re-render do MESMO elemento (abrir paleta/aba) não desativa o evento tardio do seletor órfão', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    const bg = h.find('#ajeito-color-bg');
    h.typeInput(bg, '#101010');
    h.find('#ajeito-btn-toggle-palette').click(); // re-render: o input antigo fica órfão
    assert.notEqual(h.find('#ajeito-color-bg'), bg);
    h.commit(bg, '#202020');
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#202020');
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('A -> B -> A: controle antigo de A continua gravando em A, e só nele', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    const fg = h.find('#ajeito-color-fg');
    h.typeInput(fg, '#303030');
    h.select(B);
    h.select(A);
    h.commit(fg, '#404040');
    assert.equal(h.diffOf(A, 'color').after, '#404040');
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('EyeDropper cancelado (promessa rejeitada) depois da troca: sem exceção e sem escrita', async () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.dropper = defer();
    h.window.EyeDropper = class {
      open() {
        return h.dropper.promise;
      }
    };
    h.select(A);
    h.find('#ajeito-eyedropper').click();
    h.select(B);
    h.dropper.reject(new Error('AbortError'));
    await tick();
    assert.deepEqual(h.writtenProps(A), []);
    assert.deepEqual(h.writtenProps(B), []);
  });

  it('EyeDropper entrega valor inválido (não-hex): ignorado', async () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.dropper = defer();
    h.window.EyeDropper = class {
      open() {
        return h.dropper.promise;
      }
    };
    h.select(A);
    h.find('#ajeito-eyedropper').click();
    h.dropper.resolve({ sRGBHex: 'transparent' });
    await tick();
    assert.deepEqual(h.writtenProps(A), []);
  });

  it('selecionar outro componente com a paleta aberta não vaza a cor de um chip clicado em A', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.hud.isPaletteOpen = true;
    h.select(A);
    const chip = h.findAll('[data-palette-hex]')[5];
    h.select(B);
    chip.click();
    assert.deepEqual(h.writtenProps(B), []);
    assert.equal(h.diffOf(A, 'backgroundColor').after, chip.dataset.paletteHex);
  });
});

describe('(b)(vi) scrubber arrastado (pointer lock): trocar a seleção no meio do drag para o movimento', () => {
  function startScrub(h, field = 'padding') {
    const label = h.find(`#ajeito-scrubber-${field} .ajeito-scrubber-label`);
    assert.ok(label, `rótulo do scrubber ${field}`);
    h.document.body.style.cursor = 'text';
    h.fire(label, 'mousedown', { button: 0, clientX: 100 });
    return label;
  }
  const move = (h, dx, x) => h.window.dispatch('mousemove', { clientX: x, movementX: dx, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false });

  it('controle negativo: sem troca, o arraste altera A e termina limpo no mouseup', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    startScrub(h);
    move(h, 12, 112);
    assert.equal(h.diffOf(A, 'padding').after, '16px');
    move(h, 12, 124);
    assert.equal(h.diffOf(A, 'padding').after, '32px');
    h.window.dispatch('mouseup');
    assert.equal(h.window.listenerCount('mousemove'), 0);
    assert.equal(h.document.body.style.cursor, 'text', 'cursor restaurado');
    assert.deepEqual(h.writtenProps(B), []);
  });

  for (const next of ['B', 'null', 'multi']) {
    it(`troca de seleção (${next}) no meio do arraste: listeners removidos, cursor/pointer lock restaurados, B intacto`, () => {
      const h = createHudHarness();
      const [A, B, C] = [h.makeEl('A'), h.makeEl('B'), h.makeEl('C')];
      h.select(A);
      const label = startScrub(h);
      h.document.pointerLockElement = label;
      move(h, 12, 112);
      const aAfterFirst = h.diffOf(A, 'padding').after;
      assert.equal(aAfterFirst, '16px');

      if (next === 'B') h.select(B);
      else if (next === 'null') h.select(null);
      else h.select(B, [B, C]);

      assert.equal(h.window.listenerCount('mousemove'), 0, 'listener de mousemove da janela vazou');
      assert.equal(h.window.listenerCount('mouseup'), 0, 'listener de mouseup da janela vazou');
      assert.equal(h.document.body.style.cursor, 'text', 'cursor ew-resize ficou preso');
      assert.equal(h.document.pointerLockElement, null, 'pointer lock não foi liberado');

      const before = { snapshot: h.snapshot(B) };
      const beforeC = h.snapshot(C);
      const beforeA = h.snapshot(A);
      move(h, 40, 200);
      move(h, 40, 240);
      h.window.dispatch('mouseup');
      assertUntouched(h, B, before, 'B');
      assert.equal(h.snapshot(C), beforeC, 'C mudou após o fim do arraste');
      assert.equal(h.snapshot(A), beforeA, 'A continuou mudando depois que o arraste foi encerrado');
    });
  }

  it('Esc durante o arraste continua encerrando o scrub (comportamento atual preservado)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    startScrub(h);
    h.window.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.window.listenerCount('mousemove'), 0);
  });
});

describe('(b)(vii) menu de preset aberto em A e seleção trocada por teclado/fora do HUD', () => {
  it('menu fecha ao trocar a seleção e o item clicado depois não muda B', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    h.find('[data-field-menu="padding"]').click();
    assert.equal(h.menuEl.hidden, false);
    const item = h.menuEl.querySelector('[data-prop="padding"][data-val="24px"]');
    h.select(B); // Shift+Enter/Enter no teclado, breadcrumb, camadas...
    assert.equal(h.menuEl.hidden, true, 'o menu de A não pode ficar aberto sobre B');
    h.menuEl.dispatchEvent(makeEvent('click', { target: item }));
    assert.deepEqual(h.writtenProps(B), []);
    assert.deepEqual(h.writtenProps(A), []);
    // e o menu de B abre normalmente depois
    h.find('[data-field-menu="padding"]').click();
    h.menuEl.querySelector('[data-prop="padding"][data-val="8px"]').click();
    assert.equal(h.diffOf(B, 'padding').after, '8px');
    assert.deepEqual(h.writtenProps(A), []);
  });

  it('menu aberto e seleção trocada para null: fecha sem exceção', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.find('[data-field-menu="cursor"]').click();
    assert.doesNotThrow(() => h.select(null));
    assert.equal(h.menuEl.hidden, true);
  });

  it('re-selecionar o MESMO elemento não fecha o menu (sem regressão de UX)', () => {
    const h = createHudHarness();
    const A = h.makeEl('A');
    h.select(A);
    h.find('[data-field-menu="padding"]').click();
    h.select(A);
    assert.equal(h.menuEl.hidden, false);
  });
});

// ============================================================================================
// (c) PROPRIEDADE / ADVERSARIAL
// ============================================================================================

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Tipos de edição contínua do teste de propriedade: seletor, gerador de valores e o que cada `change` grava.
 * Os valores são ÚNICOS por tipo (contador): o store remove o diff quando o valor volta ao ORIGINAL
 * ("reverter manualmente = sem mudança a reportar"), então reusar valores tornaria o oracle ambíguo.
 */
const hex6 = (n) => `#${(0x201010 + n * 0x1357).toString(16).padStart(6, '0')}`;
const PROP_KINDS = {
  bg: { sel: '#ajeito-color-bg', gen: hex6, writes: (v) => ({ backgroundColor: v }), optional: ['backgroundImage'] },
  fg: { sel: '#ajeito-color-fg', gen: hex6, writes: (v) => ({ color: v }) },
  border: { sel: '#ajeito-color-border', gen: hex6, writes: (v) => ({ borderColor: v }), optional: ['borderStyle'] },
  opacity: { sel: '#ajeito-input-opacity', gen: (n) => String(1 + (n % 98)), writes: (v) => ({ opacity: String(Number(v) / 100) }) },
  padding: { sel: '#ajeito-input-padding', gen: (n) => String(5 + n), writes: (v) => ({ padding: `${v}px` }) },
  gap: { sel: '#ajeito-input-gap', gen: (n) => String(5 + n), writes: (v) => ({ gap: `${v}px` }) },
  radius: { sel: '#ajeito-input-radius', gen: (n) => String(5 + n), writes: (v) => ({ borderRadius: `${v}px` }) },
  size: { sel: '#ajeito-input-font-size', gen: (n) => String(17 + n), writes: (v) => ({ fontSize: `${v}px` }) },
  width: { sel: '#ajeito-input-border-width', gen: (n) => String(1 + n), writes: (v) => ({ borderWidth: `${v}px` }), optional: ['borderStyle'] },
};
const PROP_KIND_NAMES = Object.keys(PROP_KINDS);

function runRandomSession(seed, steps) {
  const rnd = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const h = createHudHarness();
  const els = ['E0', 'E1', 'E2', 'E3'].map((n) => h.makeEl(n));
  const alive = new Set(els);
  const originalStyle = new Map(els.map((e) => [e, e.getAttribute('style')]));
  // oracle[el][state][prop] = último valor gravado por um controle cujo alvo capturado incluía `el`
  const oracle = new Map(els.map((e) => [e, {}]));
  const optional = new Map(els.map((e) => [e, new Set()]));
  const targeted = new Set();
  const pending = [];
  const trace = [];
  const counters = Object.fromEntries(PROP_KIND_NAMES.map((n) => [n, 0]));
  let current = { primary: null, all: [] };
  let lateAfterSwitch = 0;
  let selections = 0;

  const note = (targets, state, writes, opt) => {
    for (const t of targets) {
      if (!alive.has(t)) continue;
      targeted.add(t);
      const byState = (oracle.get(t)[state] ??= {});
      Object.assign(byState, writes);
      for (const o of opt || []) optional.get(t).add(`${state}:${o}`);
    }
  };
  const stateOfPrimary = () => {
    const rec = current.primary && h.store.getRecordForElement(current.primary);
    return rec?.behaviorContext?.activeStateTarget || 'default';
  };

  for (let step = 0; step < steps; step++) {
    const r = rnd();
    if (r < 0.28) {
      const cands = els.filter((e) => alive.has(e));
      if (cands.length === 0) continue;
      const e = pick(cands);
      h.select(e);
      trace.push(`${step} select ${e.id}`);
      current = { primary: e, all: [e] };
      selections++;
    } else if (r < 0.36) {
      const cands = els.filter((e) => alive.has(e));
      if (cands.length < 2) continue;
      const a = pick(cands);
      const b = pick(cands.filter((e) => e !== a));
      h.select(a, [a, b]);
      trace.push(`${step} select ${a.id}+${b.id}`);
      current = { primary: a, all: [a, b] };
      selections++;
    } else if (r < 0.4) {
      h.select(null);
      trace.push(`${step} select null`);
      current = { primary: null, all: [] };
      selections++;
    } else if (r < 0.46) {
      if (current.primary && alive.has(current.primary)) {
        const st = pick(['hover', 'default', 'focus']);
        h.find(`[data-state-target="${st}"]`)?.click();
        trace.push(`${step} aba ${st} em ${current.primary.id}`);
      }
    } else if (r < 0.5) {
      const e = pick(els);
      if (alive.size > 2 && alive.has(e)) {
        e.remove();
        alive.delete(e);
        trace.push(`${step} remove ${e.id}`);
      }
    } else if (r < 0.75) {
      if (!current.primary) continue;
      const kind = pick(PROP_KIND_NAMES);
      const k = PROP_KINDS[kind];
      const input = h.find(k.sel);
      if (!input) continue;
      const v1 = k.gen(counters[kind]++);
      h.typeInput(input, v1);
      const state = stateOfPrimary();
      trace.push(`${step} input ${kind}=${v1} [${state}] alvo=${current.all.map((e) => e.id)}`);
      const targets = [...current.all];
      note(targets, state, k.writes(v1), k.optional);
      pending.push({ kind, input, targets, state, epochSel: selections });
    } else if (r < 0.95) {
      if (pending.length === 0) continue;
      const p = pick(pending);
      const k = PROP_KINDS[p.kind];
      const v2 = k.gen(counters[p.kind]++);
      h.commit(p.input, v2);
      trace.push(`${step} change ${p.kind}=${v2} [${p.state}] capturado=${p.targets.map((e) => e.id)} agora=${current.all.map((e) => e.id)}`);
      note(p.targets, p.state, k.writes(v2), k.optional);
      if (p.epochSel !== selections) lateAfterSwitch++;
      if (rnd() < 0.3) h.commit(p.input); // `change` duplicado
    } else {
      // clique imediato em controle capturado (direção do flex): vai para o alvo capturado. O botão
      // ignora o clique quando já está pressionado (aria-pressed), então só então não há escrita.
      if (!current.primary) continue;
      const btn = h.find('[data-flex-dir="column"]');
      if (!btn) continue;
      const state = stateOfPrimary();
      const targets = [...current.all];
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      btn.click();
      trace.push(`${step} flex-dir column [${state}] pressed=${pressed} alvo=${targets.map((e) => e.id)}`);
      if (!pressed) note(targets, state, { flexDirection: 'column' }, ['display']);
    }
  }
  return { h, els, alive, oracle, optional, targeted, originalStyle, lateAfterSwitch, trace };
}

describe('(c) propriedade: sequências aleatórias determinísticas (seed fixa) com trocas de seleção entre 4 elementos', () => {
  for (const seed of [1, 7, 42, 2026, 90210, 31337]) {
    it(`seed ${seed}: o estado final de cada elemento só reflete ações em que ele era o alvo CAPTURADO`, () => {
      const { h, els, oracle, optional, targeted, originalStyle, lateAfterSwitch, trace } = runRandomSession(seed, 500);
      const why = (el) => ['', `--- trace de ${el.id} ---`, ...trace.filter((l) => l.includes(el.id)).slice(-25)].join('\n');
      assert.ok(lateAfterSwitch >= 5, `a sequência precisa exercitar eventos tardios após troca (obteve ${lateAfterSwitch})`);
      for (const el of els) {
        const rec = h.store.getRecordForElement(el);
        const expected = oracle.get(el);
        if (!targeted.has(el)) {
          assert.deepEqual(h.writtenProps(el), [], `${el.id} nunca foi alvo mas recebeu edição`);
          assert.equal(el.getAttribute('style'), originalStyle.get(el), `${el.id}: style inline mudou sem ser alvo`);
          assert.equal(h.payloadFor(el), undefined, `${el.id} apareceu no payload sem ser alvo`);
          continue;
        }
        for (const state of Object.keys(rec?.cascadeDiffs || {})) {
          for (const [prop, diff] of Object.entries(rec.cascadeDiffs[state])) {
            if (diff.isPreloaded) continue;
            const want = expected[state]?.[prop];
            if (want === undefined) {
              assert.ok(optional.get(el).has(`${state}:${prop}`), `${el.id}: ${state}:${prop}=${diff.after} não foi pedido por nenhum controle capturado nele${why(el)}`);
              continue;
            }
            assert.equal(diff.after, want, `${el.id}: ${state}:${prop}`);
          }
        }
        for (const [state, props] of Object.entries(expected)) {
          for (const [prop, want] of Object.entries(props)) {
            const got = rec?.cascadeDiffs?.[state]?.[prop];
            // elementos removidos do DOM param de receber escritas: o oracle só registra enquanto vivo
            assert.ok(got && !got.isPreloaded, `${el.id}: ${state}:${prop} esperado ${want} mas ausente${why(el)}`);
            assert.equal(got.after, want, `${el.id}: ${state}:${prop} valor final`);
          }
        }
      }
    });
  }

  it('é determinística: a mesma seed reproduz exatamente o mesmo resultado', () => {
    const dump = (s) => {
      const { h, els } = runRandomSession(s, 200);
      return JSON.stringify(els.map((e) => h.writtenProps(e)));
    };
    assert.equal(dump(5), dump(5));
  });
});

describe('(c) adversarial: valores inválidos/vazios nunca são gravados e nunca vazam', () => {
  const COLOR_INPUTS = ['#ajeito-color-bg', '#ajeito-color-fg', '#ajeito-color-border'];
  const NUM_INPUTS = ['#ajeito-input-padding', '#ajeito-input-gap', '#ajeito-input-radius', '#ajeito-input-font-size', '#ajeito-input-border-width'];
  const BAD_COLORS = ['', 'transparent', 'NaN', '#GGG', '#12', 'rgb(1,2,3)', 'red', '#1234567', 'undefined'];
  const BAD_NUMBERS = ['', 'abc', 'NaN', '-5', '-0.0001', 'Infinity', '1e999', '--3'];

  for (const sel of COLOR_INPUTS) {
    it(`${sel}: cores inválidas são ignoradas (com A selecionado e depois da troca para B)`, () => {
      for (const bad of BAD_COLORS) {
        const h = createHudHarness();
        const [A, B] = [h.makeEl('A'), h.makeEl('B')];
        h.select(A);
        const input = h.find(sel);
        assert.doesNotThrow(() => h.typeInput(input, bad), `typeInput(${JSON.stringify(bad)})`);
        assert.doesNotThrow(() => h.commit(input, bad));
        assert.deepEqual(h.writtenProps(A), [], `valor inválido ${JSON.stringify(bad)} gravado em A`);
        h.select(B);
        assert.doesNotThrow(() => h.commit(input, bad));
        assert.deepEqual(h.writtenProps(B), [], `valor inválido ${JSON.stringify(bad)} vazou para B`);
        assert.deepEqual(h.writtenProps(A), []);
      }
    });
  }

  for (const sel of NUM_INPUTS) {
    it(`${sel}: números inválidos/negativos/infinitos são ignorados; nada vaza para B`, () => {
      for (const bad of BAD_NUMBERS) {
        const h = createHudHarness();
        const [A, B] = [h.makeEl('A'), h.makeEl('B')];
        h.select(A);
        const input = h.find(sel);
        assert.doesNotThrow(() => h.typeInput(input, bad));
        assert.doesNotThrow(() => h.commit(input, bad));
        assert.deepEqual(h.writtenProps(A), [], `valor inválido ${JSON.stringify(bad)} gravado em A`);
        h.select(B);
        assert.doesNotThrow(() => h.commit(input, bad));
        assert.deepEqual(h.writtenProps(B), [], `valor inválido ${JSON.stringify(bad)} vazou para B`);
      }
    });
  }

  it('opacidade fora de 0–100/NaN: ignorada e o campo restaura o valor REAL do elemento original (não o de B)', () => {
    for (const bad of ['', 'NaN', '-1', '101', '1e999']) {
      const h = createHudHarness();
      const [A, B] = [h.makeEl('A'), h.makeEl('B', { style: 'opacity: 0.3' })];
      h.select(A);
      const input = h.find('#ajeito-input-opacity');
      h.select(B);
      h.commit(input, bad);
      assert.deepEqual(h.writtenProps(A), [], bad);
      assert.deepEqual(h.writtenProps(B), [], bad);
      assert.equal(B.getAttribute('style'), 'opacity: 0.3;', 'B mantém o style original');
      assert.notEqual(h.find('#ajeito-input-opacity').value, '', 'o painel de B segue válido');
    }
  });

  it('valor inválido no change tardio não apaga um valor válido já aplicado em A', () => {
    const h = createHudHarness();
    const [A, B] = [h.makeEl('A'), h.makeEl('B')];
    h.select(A);
    const bg = h.find('#ajeito-color-bg');
    h.typeInput(bg, '#445566');
    h.select(B);
    h.commit(bg, '#GGG');
    assert.equal(h.diffOf(A, 'backgroundColor').after, '#445566');
    assert.deepEqual(h.writtenProps(B), []);
  });
});

// ============================================================================================
// (d) STORE e HELPER PURO com fakes
// ============================================================================================

describe('(d) store: recordStyleChange com null/desconectado não lança e não cria record fantasma', () => {
  it('null/undefined: no-op silencioso', () => {
    const h = createHudHarness();
    const before = h.store.getModificationCount();
    assert.doesNotThrow(() => h.store.recordStyleChange(null, 'color', '#123456'));
    assert.doesNotThrow(() => h.store.recordStyleChange(undefined, 'color', '#123456'));
    assert.equal(h.store.getModificationCount(), before);
    assert.equal(h.store.undoStack.length, 0);
  });

  it('elemento desconectado sem record: não cria record nem empilha undo', () => {
    const h = createHudHarness();
    const ghost = h.makeEl('ghost');
    ghost.remove();
    assert.doesNotThrow(() => h.store.recordStyleChange(ghost, 'backgroundColor', '#123456'));
    assert.equal(h.store.getRecordForElement(ghost), undefined, 'record fantasma criado para elemento desconectado');
    assert.equal(h.store.getModificationCount(), 0);
    assert.equal(h.store.undoStack.length, 0);
  });

  it('elemento com record que é removido depois: nova escrita é ignorada (record e undo intactos)', () => {
    const h = createHudHarness();
    const el = h.makeEl('x');
    h.store.recordStyleChange(el, 'backgroundColor', '#111111');
    el.remove();
    const snap = h.snapshot(el);
    const stack = h.store.undoStack.length;
    assert.doesNotThrow(() => h.store.recordStyleChange(el, 'backgroundColor', '#222222'));
    assert.equal(h.snapshot(el), snap);
    assert.equal(h.store.undoStack.length, stack);
  });

  it('undo/redo de elemento removido do DOM não lançam', () => {
    const h = createHudHarness();
    const el = h.makeEl('x');
    h.store.recordStyleChange(el, 'backgroundColor', '#111111');
    el.remove();
    assert.doesNotThrow(() => h.store.undoLastAction());
    assert.doesNotThrow(() => h.store.redoLastAction());
  });
});

const T = await loadPureModule('src-canvas/core/edit-target.ts');

describe('(d) edit-target (módulo puro)', () => {
  const fake = (id, connected = true) => ({ id, isConnected: connected });

  it('captureEditTargets: cópia defensiva, sem null/duplicados, primário sempre incluso', () => {
    const [a, b, c] = [fake('a'), fake('b'), fake('c')];
    const sel = [a, null, c, a, undefined];
    const snap = T.captureEditTargets(a, sel, 3, 'hover');
    assert.deepEqual(snap.targets.map((e) => e.id), ['a', 'c']);
    sel.push(b);
    sel[0] = b;
    assert.deepEqual(snap.targets.map((e) => e.id), ['a', 'c'], 'mutar o array original não pode alterar o snapshot');
    assert.equal(snap.epoch, 3);
    assert.equal(snap.stateTarget, 'hover');
    assert.equal(T.captureEditTargets(a, [], 0).stateTarget, 'default');
    assert.deepEqual(T.captureEditTargets(a, [b], 0, 'default').targets.map((e) => e.id), ['a', 'b']);
    assert.deepEqual(T.captureEditTargets(null, null, 0, 'default').targets, []);
  });

  it('selectionChanged: primário, tamanho e conjunto', () => {
    const [a, b, c] = [fake('a'), fake('b'), fake('c')];
    assert.equal(T.selectionChanged(a, [a], a, [a]), false);
    assert.equal(T.selectionChanged(a, [a, c], a, [c, a]), false, 'ordem não importa');
    assert.equal(T.selectionChanged(a, [a], b, [b]), true);
    assert.equal(T.selectionChanged(a, [a], a, [a, c]), true);
    assert.equal(T.selectionChanged(a, [a, c], a, [a, b]), true);
    assert.equal(T.selectionChanged(a, [a], null, []), true);
    assert.equal(T.selectionChanged(null, [], null, []), false);
  });

  it('applyStyleToTargets: grava só nos alvos fornecidos, pula null/desconectados, devolve a contagem', () => {
    const [a, c, dead] = [fake('a'), fake('c'), fake('dead', false)];
    const calls = [];
    const record = (el, prop, value, opts) => calls.push([el.id, prop, value, opts && opts.stateTarget]);
    const n = T.applyStyleToTargets([a, null, dead, c, undefined], 'color', '#fff', { stateTarget: 'hover' }, record);
    assert.equal(n, 2);
    assert.deepEqual(calls, [['a', 'color', '#fff', 'hover'], ['c', 'color', '#fff', 'hover']]);
    assert.equal(T.applyStyleToTargets(null, 'color', '#fff', {}, record), 0);
    assert.equal(T.applyStyleToTargets([], 'color', '#fff', {}, record), 0);
    assert.equal(calls.length, 2);
  });

  it('applyStyleToTargets não lança se o gravador lançar? (propaga: erro real não é engolido)', () => {
    assert.throws(() => T.applyStyleToTargets([fake('a')], 'x', 'y', {}, () => { throw new Error('boom'); }), /boom/);
  });

  it('isValidHexColor / isEditableTarget', () => {
    for (const ok of ['#fff', '#FFFF', '#112233', '#11223344', '#aBcDeF']) assert.equal(T.isValidHexColor(ok), true, ok);
    for (const bad of ['', '#GGG', '#12', '#12345', '#1234567', 'red', 'transparent', null, undefined, 12, '#fff ']) {
      assert.equal(T.isValidHexColor(bad), false, String(bad));
    }
    assert.equal(T.isEditableTarget(null), false);
    assert.equal(T.isEditableTarget(undefined), false);
    assert.equal(T.isEditableTarget(fake('a', false)), false);
    assert.equal(T.isEditableTarget(fake('a', true)), true);
    assert.equal(T.isEditableTarget({}), true, 'sem isConnected (fakes antigos) conta como utilizável');
  });
});
