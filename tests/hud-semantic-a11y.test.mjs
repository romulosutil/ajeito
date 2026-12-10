/**
 * Testes de acessibilidade semântica do Floating HUD (WCAG 2.2 SC 4.1.2, 2.5.3, 2.1.1, 1.3.1):
 * - Chips de cor semânticos (<button type="button"> + <input type="color"> irmão, sem aninhamento interativo)
 * - Sincronização de `aria-label` com texto visível (token ou hex) no render inicial e após edições
 *   manuais, EyeDropper e auto-correção de contraste
 * - Cabeçalhos de accordion semânticos (.ajeito-accordion-header não-interativo + <button class="ajeito-accordion-trigger">
 *   + .ajeito-accordion-status irmão) sem botões aninhados
 * - Ausência de <datalist id="ajeito-tailwind-palette"> duplicado no HUD
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHudHarness } from './helpers/hud-harness.mjs';
import { bundleStyleCode } from './helpers/ts-modules.mjs';

const fieldControlsCode = bundleStyleCode('src-canvas/ui/floating-hud/field-controls.ts');
const { formatColorChipLabel } = new Function(
  'AjeitoIcons',
  'escapeHtml',
  'SCRUBBER_HINT',
  `${fieldControlsCode}\nreturn { formatColorChipLabel };`
)({}, (s) => s, '');

describe('Floating HUD — Primitivas Semânticas de Acessibilidade', () => {
  describe('formatColorChipLabel (WCAG 2.2 SC 2.5.3 Label in Name)', () => {
    it('inclui o nome do token visível e o hex entre parênteses quando há token', () => {
      const label = formatColorChipLabel({
        propertyLabel: 'Cor de fundo',
        hex: '#0f172a',
        token: 'slate-900',
      });
      assert.equal(label, 'Cor de fundo slate-900 (#0F172A)');
    });

    it('inclui token/alfa e opacidade quando há token com transparência', () => {
      const label = formatColorChipLabel({
        propertyLabel: 'Cor de fundo',
        hex: '#334155',
        token: 'slate-700',
        alphaPct: '50',
      });
      assert.equal(label, 'Cor de fundo slate-700/50 (#334155) com 50% de opacidade');
    });

    it('inclui hex e percentual visível quando não há token mas há transparência', () => {
      const label = formatColorChipLabel({
        propertyLabel: 'Cor de fundo',
        hex: '#123456',
        alphaPct: '40',
      });
      assert.equal(label, 'Cor de fundo #123456 40% com 40% de opacidade');
    });

    it('inclui indicação de herança quando inherited=true', () => {
      const label = formatColorChipLabel({
        propertyLabel: 'Cor de fundo',
        hex: '#0f172a',
        token: 'slate-900',
        inherited: true,
      });
      assert.equal(label, 'Cor de fundo slate-900 (#0F172A) (herdada)');
    });
  });

  describe('Chips de cor (#ajeito-chip-bg, #ajeito-chip-fg, #ajeito-chip-border)', () => {
    it('renderiza botão nativo <button type="button"> irmão de <input type="color"> sem aninhamento interativo', () => {
      const h = createHudHarness();
      const el = h.makeEl('card', {
        backgroundColor: 'rgb(15, 23, 42)',
        color: 'rgb(248, 250, 252)',
        borderColor: 'rgb(203, 213, 225)',
      });
      h.select(el);

      const pairs = [
        ['#ajeito-chip-bg', '#ajeito-color-bg'],
        ['#ajeito-chip-fg', '#ajeito-color-fg'],
        ['#ajeito-chip-border', '#ajeito-color-border'],
      ];

      for (const [chipSel, inputSel] of pairs) {
        const chip = h.find(chipSel);
        const input = h.find(inputSel);
        assert.ok(chip, `${chipSel} deve existir`);
        assert.ok(input, `${inputSel} deve existir`);
        assert.equal(chip.tagName, 'BUTTON', `${chipSel} deve ser <button>`);
        assert.equal(chip.getAttribute('type'), 'button');
        assert.equal(chip.getAttribute('role'), null, `${chipSel} não deve usar role="button"`);
        assert.equal(chip.querySelector('input'), null, `${chipSel} não deve aninhar <input>`);
        assert.equal(chip.parentElement, input.parentElement, `${chipSel} e ${inputSel} devem ser irmãos`);
        assert.ok(chip.parentElement.classList.contains('ajeito-color-chip-wrap'));
        assert.equal(input.getAttribute('list'), 'ajeito-tailwind-palette');
        assert.equal(input.getAttribute('tabindex'), '-1');
        assert.equal(input.getAttribute('aria-hidden'), 'true');
      }
    });

    it('mantém aria-label sincronizado com o token visível no render inicial e com o hex após edição manual', () => {
      const h = createHudHarness();
      h.store.readBaseComputed = (target, prop) => h.window.computedFor(target)[prop];
      const el = h.makeEl('card');
      el.computedBase = {
        backgroundColor: 'rgb(15, 23, 42)', // slate-900 (#0f172a)
        color: 'rgb(248, 250, 252)', // slate-50 (#f8fafc)
        borderColor: 'rgb(18, 52, 86)', // sem token (#123456)
      };
      h.select(el);

      const bgChip = h.find('#ajeito-chip-bg');
      const fgChip = h.find('#ajeito-chip-fg');
      const borderChip = h.find('#ajeito-chip-border');

      assert.ok(bgChip.getAttribute('aria-label').includes('slate-900'));
      assert.ok(bgChip.getAttribute('aria-label').toLowerCase().includes('fundo'));
      assert.ok(fgChip.getAttribute('aria-label').includes('slate-50'));
      assert.ok(borderChip.getAttribute('aria-label').includes('#123456'));

      // Edição manual via input de cor: remove token e sincroniza aria-label com o novo hex
      h.commit(h.find('#ajeito-color-bg'), '#ab12cd');
      assert.equal(bgChip.querySelector('.ajeito-token-pill'), null);
      assert.equal(bgChip.querySelector('.ajeito-swatch-hex').textContent, '#AB12CD');
      assert.equal(bgChip.getAttribute('aria-label'), 'Cor de fundo #AB12CD');

      h.commit(h.find('#ajeito-color-fg'), '#112233');
      assert.equal(fgChip.querySelector('.ajeito-token-pill'), null);
      assert.equal(fgChip.getAttribute('aria-label'), 'Cor do texto #112233');

      h.commit(h.find('#ajeito-color-border'), '#445566');
      assert.equal(borderChip.getAttribute('aria-label'), 'Cor da borda #445566');
    });

    it('sincroniza aria-label após EyeDropper e após auto-correção de contraste WCAG', async () => {
      const h = createHudHarness();
      h.window.EyeDropper = class {
        async open() {
          return { sRGBHex: '#224466' };
        }
      };
      const SessionStoreCtor = h.store.constructor;
      const origContrast = SessionStoreCtor.computeElementContrast;
      SessionStoreCtor.computeElementContrast = (_el, fg, bg) => ({
        contrastRatio: 2.1,
        wcagLevel: 'FAIL',
        canAutoFix: true,
        autoFixHex: '#f1f5f9',
        foregroundHex: fg || '#777777',
        backgroundHex: bg || '#888888',
        backgroundType: 'solid',
      });
      try {
        const el = h.makeEl('low-contrast', {
          style: 'background-color: rgb(136, 136, 136); color: rgb(119, 119, 119);',
        });
        h.select(el);

        h.find('#ajeito-eyedropper').click();
        await new Promise((r) => setTimeout(r, 0));
        assert.equal(h.find('#ajeito-chip-bg').getAttribute('aria-label'), 'Cor de fundo #224466');

        const autofixBtn = h.find('#ajeito-btn-autofix-color');
        assert.ok(autofixBtn);
        autofixBtn.click();
        assert.equal(h.find('#ajeito-color-fg').value, '#f1f5f9');
        assert.equal(h.find('#ajeito-chip-fg').getAttribute('aria-label'), 'Cor do texto #F1F5F9');
      } finally {
        SessionStoreCtor.computeElementContrast = origContrast;
      }
    });

    it('usa showPicker() quando disponível e faz fallback para click() quando ausente ou lança erro', () => {
      const h = createHudHarness();
      const el = h.makeEl('card');
      h.select(el);

      const bgInput = h.find('#ajeito-color-bg');
      const bgChip = h.find('#ajeito-chip-bg');

      let showPickerCalls = 0;
      let clickCalls = 0;
      const origClick = bgInput.click.bind(bgInput);
      bgInput.click = () => {
        clickCalls += 1;
        origClick();
      };

      // Caso 1: showPicker funciona
      bgInput.showPicker = () => {
        showPickerCalls += 1;
      };
      bgChip.click();
      assert.equal(showPickerCalls, 1);
      assert.equal(clickCalls, 0);

      // Caso 2: showPicker lança erro -> fallback para click()
      bgInput.showPicker = () => {
        throw new Error('NotAllowedError');
      };
      bgChip.click();
      assert.equal(clickCalls, 1);

      // Caso 3: showPicker ausente -> fallback para click()
      delete bgInput.showPicker;
      bgChip.click();
      assert.equal(clickCalls, 2);
    });
  });

  describe('Accordion headers semânticos e datalist único', () => {
    it('renderiza .ajeito-accordion-header não-interativo com <button class="ajeito-accordion-trigger"> irmão de .ajeito-accordion-status', () => {
      const h = createHudHarness();
      const el = h.makeEl('card', {
        backgroundColor: 'rgb(136, 136, 136)',
        color: 'rgb(119, 119, 119)',
      });
      h.select(el);
      // Entra no estado :hover e altera cor para exibir .ajeito-revert-btn em .ajeito-accordion-status
      h.find('[data-state-target="hover"]').click();
      h.commit(h.find('#ajeito-color-bg'), '#112233');
      h.hud.renderContent();

      const headers = h.findAll('.ajeito-accordion-header');
      assert.ok(headers.length >= 6);

      for (const header of headers) {
        assert.equal(header.getAttribute('role'), null, 'header não deve ter role="button"');
        assert.equal(header.getAttribute('tabindex'), null, 'header não deve ter tabindex');

        const trigger = header.querySelector('.ajeito-accordion-trigger');
        const status = header.querySelector('.ajeito-accordion-status');
        assert.ok(trigger, 'header deve conter .ajeito-accordion-trigger');
        assert.ok(status, 'header deve conter .ajeito-accordion-status');
        assert.equal(trigger.tagName, 'BUTTON');
        assert.equal(trigger.getAttribute('type'), 'button');
        assert.equal(trigger.parentElement, header);
        assert.equal(status.parentElement, header);
        assert.equal(trigger.querySelector('button, input, [role="button"]'), null, 'trigger não deve aninhar controles interativos');
      }

      // Clicar em .ajeito-revert-btn reverte sem alternar o accordion Cor
      const colorsTrigger = h.find('[data-accordion-header="colors"]');
      const wasExpanded = colorsTrigger.getAttribute('aria-expanded');
      const revertBtn = h.find('.ajeito-revert-btn[data-revert="colors"]');
      assert.ok(revertBtn, 'botão de reverter deve existir em .ajeito-accordion-status');
      assert.equal(colorsTrigger.contains(revertBtn), false, 'botão de reverter não pode estar dentro do trigger');

      revertBtn.click();
      assert.equal(h.find('[data-accordion-header="colors"]').getAttribute('aria-expanded'), wasExpanded);

      // Clicar diretamente no trigger alterna o accordion
      const nextTrigger = h.find('[data-accordion-header="colors"]');
      nextTrigger.click();
      assert.notEqual(nextTrigger.getAttribute('aria-expanded'), wasExpanded);
    });

    it('não injeta <datalist id="ajeito-tailwind-palette"> duplicado dentro do HUD', () => {
      const h = createHudHarness();
      const el = h.makeEl('card');
      h.select(el);
      assert.equal(h.find('#ajeito-tailwind-palette'), null);
    });
  });
});
