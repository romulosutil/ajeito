/**
 * Ajeito — Floating HUD: fields de opacidade e layout
 * Opacidade em %, direção do flex e centralização.
 */

import { isEditableTarget } from '../../core/edit-target';
import type { HudBindContext } from './hud-helpers';
import { classifyFontFamily, fontFamilyLabel, validateFontFamilyInput } from './font-family';
import { buildFontFamilyMenuHtml } from './field-menu-presets';
import { bindAdvancedFlexControls } from './flex-layout-controls';
import type { FloatingHUD } from '../floating-hud';

/** Opacidade digitada em % (0–100) -> opacity 0–1. */
export function bindOpacityField(this: FloatingHUD, b: HudBindContext): void {
  const { ctx, edit } = b;
  // Transições e presets (Grid 4pt/8pt -> exactValueRequested: false) vêm dos menus dos fields:
  // ver applyPresetFromItem(), que grava no alvo capturado ao abrir o menu (multi-seleção).

  // Opacidade digitada em % (0–100) -> opacity 0–1
  const opacityInput = this.hudEl.querySelector('#ajeito-input-opacity') as HTMLInputElement | null;
  if (opacityInput) {
    opacityInput.min = '0';
    opacityInput.max = '100';
    const handleOpacityInput = (evt: Event) => {
      const pct = parseFloat(opacityInput.value);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        if (evt.type === 'change' && isEditableTarget(ctx.primary)) {
          const current = parseFloat(window.getComputedStyle(ctx.primary).opacity);
          opacityInput.value = String(Math.round((Number.isNaN(current) ? 1 : current) * 100));
        }
        return;
      }
      edit('opacity', String(Math.round(pct) / 100), {
        exactValueRequested: true,
      });
      this.onUpdateOverlay();
    };
    opacityInput.addEventListener('input', handleOpacityInput);
    opacityInput.addEventListener('change', handleOpacityInput);
  }
}

/**
 * Família tipográfica personalizada: campo de texto com validação. Grava só em `change`/Enter (digitar
 * "Int" a cada tecla empilharia lixo no undo); enquanto digita só mostra o aviso de valor inválido.
 * Grava no alvo capturado (`edit`) e atualiza o field/menu da família NO LUGAR (sem re-render, para não
 * roubar o foco de quem confirma com Tab).
 */
export function bindFontFamilyField(this: FloatingHUD, b: HudBindContext): void {
  const { isLive, edit } = b;
  const input = this.hudEl.querySelector('#ajeito-input-font-family') as HTMLInputElement | null;
  if (!input) return;
  const hint = this.hudEl.querySelector('#ajeito-font-family-hint') as HTMLElement | null;
  const renderedValue = input.value;

  const setInvalid = (message: string) => {
    input.setAttribute('aria-invalid', 'true');
    if (hint) {
      hint.textContent = message;
      hint.hidden = false;
    }
  };
  const clearInvalid = () => {
    input.setAttribute('aria-invalid', 'false');
    if (hint) {
      hint.textContent = '';
      hint.hidden = true;
    }
  };

  input.addEventListener('input', () => {
    const result = validateFontFamilyInput(input.value);
    if (result.ok || result.reason === 'empty') clearInvalid();
    else setInvalid(result.message || 'Valor inválido.');
  });

  const commit = () => {
    const result = validateFontFamilyInput(input.value);
    if (!result.ok) {
      if (result.reason === 'empty') {
        // Vazio não grava nada: volta ao valor do render (use "Padrão do elemento" para remover)
        input.value = renderedValue;
        clearInvalid();
      } else {
        setInvalid(result.message || 'Valor inválido.');
      }
      return;
    }
    clearInvalid();
    const value = result.value as string;
    edit('fontFamily', value, { exactValueRequested: true });
    this.onUpdateOverlay();
    // Só atualiza o painel se ele ainda descreve o alvo desta gravação
    if (!isLive()) return;
    input.value = value;
    const label = fontFamilyLabel(value, true);
    const trigger = this.hudEl.querySelector('[data-field-menu="fontFamily"]') as HTMLElement | null;
    const valueEl = trigger?.querySelector('.ajeito-field-value') as HTMLElement | null;
    if (valueEl) valueEl.textContent = label;
    trigger?.setAttribute('aria-label', `Família: ${label}`);
    this.fieldMenus.set('fontFamily', buildFontFamilyMenuHtml(classifyFontFamily(value), false));
  };
  input.addEventListener('change', commit);
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    }
  });
}

/** Direção do flex e centralização. */
export function bindFlexControls(this: FloatingHUD, b: HudBindContext): void {
  const { isLive, edit } = b;
  bindAdvancedFlexControls.call(this, b);
  // Direção do flex (segmented com estado ativo real, lido do estilo computado no render)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-flex-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      const dir = btn.dataset.flexDir!;
      edit('display', 'flex');
      edit('flexDirection', dir);
      if (isLive()) this.renderContent();
      this.onUpdateOverlay();
    });
  });

  // Centralizar (toggle): liga centraliza nos dois eixos; desliga volta ao alinhamento padrão
  const centerBtn = this.hudEl.querySelector('[data-flex-center]') as HTMLButtonElement | null;
  centerBtn?.addEventListener('click', () => {
    const isOn = centerBtn.getAttribute('aria-pressed') === 'true';
    if (isOn) {
      edit('alignItems', 'normal');
      edit('justifyContent', 'normal');
    } else {
      edit('display', 'flex');
      edit('alignItems', 'center');
      edit('justifyContent', 'center');
    }
    if (isLive()) this.renderContent();
    this.onUpdateOverlay();
  });

  // Nudge de 4 direções por clique único (delega para handleKeyboardNudge)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-hud-nudge]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isLive()) return;
      const step = e.shiftKey ? 8 : 1;
      const dir = btn.dataset.hudNudge;
      const dx = dir === 'right' ? step : dir === 'left' ? -step : 0;
      const dy = dir === 'down' ? step : dir === 'up' ? -step : 0;
      this.onNudgeSelected?.(dx, dy, e.shiftKey);
    });
  });
}
