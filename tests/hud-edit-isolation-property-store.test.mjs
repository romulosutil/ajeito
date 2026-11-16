/**
 * Isolamento de alvo das edições do Floating HUD — camadas (c) propriedade/adversarial e (d) store/edit-target.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { loadPureModule } from './helpers/ts-modules.mjs';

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
