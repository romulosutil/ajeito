/**
 * Regressão (achada ao ligar o typecheck): `generateCssModuleRule` lia `geometryDiff.width.value`,
 * campo que não existe (o diff guarda `after`). O resultado era `width: undefinedpx;` — e, como o
 * mesmo resize também cai em `cascadeDiffs.default`, a propriedade saía duplicada.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const start = bundle.indexOf('function escapeHtml(');
const end = bundle.indexOf('class FloatingHUD');
assert.ok(start > 0 && end > start, 'trecho de funções puras do Dev Mode deve existir no bundle');
const { generateCssModuleRule } = new Function(`${bundle.slice(start, end)}\n return { generateCssModuleRule };`)();

const diff = (before, after) => ({ before, after });

describe('generateCssModuleRule — geometria (width/height)', () => {
  it('usa o valor de geometryDiff (after) e nunca emite "undefined"', () => {
    const r = generateCssModuleRule(
      { tagName: 'div', selectorPath: 'main > div', geometryDiff: { width: diff('100px', '320px'), height: diff('40px', '64px') } },
      'box'
    );
    assert.ok(!r.cleanCss.includes('undefined'), r.cleanCss);
    assert.match(r.cleanCss, /width: 320px;/);
    assert.match(r.cleanCss, /height: 64px;/);
    assert.match(r.rules, /\+ {2}width: 320px;/);
  });

  it('não duplica width/height quando o mesmo resize já está em cascadeDiffs.default', () => {
    const r = generateCssModuleRule(
      {
        tagName: 'div',
        selectorPath: 'main > div',
        cascadeDiffs: { default: { width: diff('100px', '320px'), height: diff('40px', '64px') } },
        geometryDiff: { width: diff('100px', '320px'), height: diff('40px', '64px') },
      },
      'box'
    );
    assert.ok(!r.cleanCss.includes('undefined'), r.cleanCss);
    assert.equal((r.cleanCss.match(/width:/g) || []).length, 1, r.cleanCss);
    assert.equal((r.cleanCss.match(/height:/g) || []).length, 1, r.cleanCss);
  });
});
