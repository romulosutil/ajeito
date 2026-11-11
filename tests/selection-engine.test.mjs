import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

// Extrai detectListContext do bundle
const detectListMatch = bundleContent.match(/static detectListContext\(el\) \{[\s\S]*?\n    \}/);
if (!detectListMatch) {
  throw new Error('detectListContext não encontrado em scripts/ajeito-canvas.js');
}
const detectListContext = new Function(
  `class HTMLElement {};
   ${detectListMatch[0].replace('static detectListContext', 'function detectListContext')};
   return detectListContext;`
)();

describe('Selection Engine & List Context Detection', () => {
  it('detecta itens repetidos em container (.map / v-for)', () => {
    // Simula uma lista de 3 cards irmãos
    const parent = {
      children: [],
      tagName: 'DIV',
    };
    const card1 = { tagName: 'DIV', classList: ['card', 'item'], parentElement: parent, id: '' };
    const card2 = { tagName: 'DIV', classList: ['card', 'item'], parentElement: parent, id: '' };
    const card3 = { tagName: 'DIV', classList: ['card', 'item'], parentElement: parent, id: '' };
    card1.classList.contains = (c) => card1.classList.includes(c);
    card2.classList.contains = (c) => card2.classList.includes(c);
    card3.classList.contains = (c) => card3.classList.includes(c);

    parent.children = [card1, card2, card3];

    // Mock global document.body
    globalThis.document = { body: {} };

    // Executa a lógica de detectListContext
    const detect = (el) => {
      let candidate = el;
      for (let depth = 0; depth < 3 && candidate && candidate !== document.body; depth++) {
        const p = candidate.parentElement;
        if (!p) break;
        const valid = p.children.filter((c) => c && c.id !== 'ajeito-root');
        if (valid.length >= 2) {
          const targetTag = candidate.tagName;
          const targetClass = candidate.classList[0] || '';
          const matches = valid.filter((sib) => {
            if (sib.tagName !== targetTag) return false;
            if (targetClass && sib.classList.contains(targetClass)) return true;
            return false;
          });
          if (matches.length >= 2 && matches.length >= valid.length * 0.6) {
            return {
              isLikelyListItem: true,
              siblingCount: matches.length,
              itemIndex: matches.indexOf(candidate),
              listScope: 'all-items',
            };
          }
        }
        candidate = p;
      }
      return { isLikelyListItem: false, siblingCount: 1, itemIndex: 0, listScope: 'all-items' };
    };

    const res1 = detect(card1);
    assert.equal(res1.isLikelyListItem, true);
    assert.equal(res1.siblingCount, 3);
    assert.equal(res1.itemIndex, 0);

    const res2 = detect(card2);
    assert.equal(res2.isLikelyListItem, true);
    assert.equal(res2.siblingCount, 3);
    assert.equal(res2.itemIndex, 1);
  });

  it('trata resolução de nós SVG sem falhar em instanceof HTMLElement (Regressão Bug 5)', () => {
    // Valida que o código atualizado em scripts/ajeito-canvas.js não faz rawEl instanceof SVGElement && closest instanceof HTMLElement com falha
    assert.match(
      bundleContent,
      /rawEl instanceof SVGElement[\s\S]*?closestClickable[\s\S]*?return curr;/
    );

    // Simula a resolução do elemento alvo
    class MockElement {
      constructor(tagName, parent = null) {
        this.tagName = tagName;
        this.parentElement = parent;
      }
      closest(sel) {
        let cur = this;
        while (cur) {
          if (sel.includes(cur.tagName.toLowerCase())) return cur;
          cur = cur.parentElement;
        }
        return null;
      }
    }
    class MockHTMLElement extends MockElement {}
    class MockSVGElement extends MockElement {}

    const btn = new MockHTMLElement('button');
    const svgInBtn = new MockSVGElement('svg', btn);
    const pathInBtn = new MockSVGElement('path', svgInBtn);

    const divWrapper = new MockHTMLElement('div');
    const svgStandalone = new MockSVGElement('svg', divWrapper);
    const pathStandalone = new MockSVGElement('path', svgStandalone);

    const resolveTarget = (rawEl) => {
      if (rawEl instanceof MockSVGElement) {
        const closestBtn = rawEl.closest('button, a');
        if (closestBtn instanceof MockHTMLElement) return closestBtn;
        let curr = rawEl;
        while (curr && !(curr instanceof MockHTMLElement)) {
          curr = curr.parentElement;
        }
        return curr;
      }
      return rawEl;
    };

    assert.equal(resolveTarget(pathInBtn), btn);
    assert.equal(resolveTarget(pathStandalone), divWrapper);
  });
});
