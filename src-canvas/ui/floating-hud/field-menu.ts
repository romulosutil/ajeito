/**
 * Ajeito — Floating HUD: menu de presets dos fields
 * `position: fixed` no ui-layer, teclado ↑↓/Home/End/Enter/Esc. O preset grava no alvo capturado ao ABRIR o menu
 * (`openMenu.editCtx`), nunca na seleção do momento do clique. Funções com `this` = FloatingHUD.
 */

import type { EditTargetSnapshot } from '../../core/edit-target';
import type { FloatingHUD } from '../floating-hud';
import { restoreFocus } from '../overlay-a11y';

export const HUD_FIELD_MENU_ID = 'ajeito-hud-field-menu';

export function createFieldMenu(this: FloatingHUD): void {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  const menu = document.createElement('div');
  menu.id = HUD_FIELD_MENU_ID;
  menu.className = 'ajeito-menu ajeito-hud-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  this.uiLayer.appendChild(menu);
  this.menuEl = menu;

  // Rolar o corpo do HUD reposiciona o menu junto do field
  this.hudEl.addEventListener('scroll', () => this.positionFieldMenu(), true);

  menu.addEventListener('click', (e) => {
    const item = (e.target as HTMLElement | null)?.closest('.ajeito-menu-item') as HTMLElement | null;
    if (!item) return;
    e.preventDefault();
    const trigger = this.openMenu?.trigger || null;
    // O alvo é o capturado ao ABRIR o menu. Sem menu aberto (clique tardio num item que sobrou de
    // outra seleção) não há alvo: ignora em vez de adivinhar pela seleção atual.
    const editCtx = this.openMenu?.editCtx || null;
    this.closeFieldMenu();
    if (item.dataset.hudPosition) {
      const preset = item.dataset.hudPosition as 'auto' | 'right' | 'left' | 'bottom';
      this.setHudPositionPreset(preset);
      this.renderContent();
      (this.hudEl.querySelector('#ajeito-hud-position') as HTMLElement | null)?.focus?.();
      return;
    }
    if (!editCtx) return;
    this.applyPresetFromItem(item, editCtx);
    // Devolve o foco ao field equivalente após o re-render
    const key = trigger?.dataset.fieldMenu;
    if (key) {
      (this.hudEl.querySelector(`[data-field-menu="${key}"]`) as HTMLElement | null)?.focus?.();
    }
  });

  menu.addEventListener('keydown', (e: KeyboardEvent) => {
    const items = Array.from(menu.querySelectorAll<HTMLElement>('.ajeito-menu-item'));
    if (items.length === 0) return;
    const root = menu.getRootNode() as Document | ShadowRoot;
    const active = (root && root.activeElement) as HTMLElement | null;
    const idx = active ? items.indexOf(active) : -1;
    const focusAt = (i: number) => {
      const next = items[(i + items.length) % items.length];
      items.forEach((it) => it.classList.remove('ajeito-menu-item--focused'));
      next.classList.add('ajeito-menu-item--focused');
      next.focus({ preventScroll: true });
    };

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusAt(idx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusAt(idx <= 0 ? items.length - 1 : idx - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusAt(items.length - 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const trigger = this.openMenu?.trigger;
      this.closeFieldMenu();
      restoreFocus(trigger);
    } else if (e.key === 'Tab') {
      const trigger = this.openMenu?.trigger;
      restoreFocus(trigger);
      this.closeFieldMenu();
    }
  });
}

export function toggleFieldMenu(this: FloatingHUD, key: string, trigger: HTMLElement, editCtx: EditTargetSnapshot): void {
  if (this.openMenu && this.openMenu.key === key) {
    this.closeFieldMenu();
    return;
  }
  this.openFieldMenu(key, trigger, true, editCtx);
}

export function openFieldMenu(
  this: FloatingHUD,
  key: string,
  trigger: HTMLElement,
  focusItem = true,
  editCtx: EditTargetSnapshot | null = this.renderEditCtx
): void {
  const menu = this.menuEl;
  const html = this.fieldMenus.get(key);
  if (!menu || !html) return;

  if (this.openMenu && this.openMenu.trigger !== trigger) {
    this.openMenu.trigger.setAttribute('aria-expanded', 'false');
  }

  // Enquanto o menu está aberto, o Esc pertence a ele (o EventShield não limpa a seleção)
  let suppressedShield = this.openMenu?.suppressedShield || false;
  if (!suppressedShield && !this.activeInlineEdit) {
    this.shield.setInlineEditingText(true);
    suppressedShield = true;
  }

  if (menu.innerHTML !== html) menu.innerHTML = html;
  const menuLabel = trigger.getAttribute('aria-label')?.trim() || trigger.textContent?.trim() || key;
  menu.setAttribute('aria-label', menuLabel);
  menu.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  this.openMenu = { key, trigger, suppressedShield, editCtx };
  this.positionFieldMenu();

  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', this.boundMenuOutsidePointer, true);
    window.addEventListener('resize', this.boundMenuViewportChange);
  }

  if (focusItem) {
    const target =
      (menu.querySelector('.ajeito-menu-item--current') as HTMLElement | null) ||
      (menu.querySelector('.ajeito-menu-item') as HTMLElement | null);
    if (target) {
      target.classList.add('ajeito-menu-item--focused');
      target.focus?.({ preventScroll: true });
    }
  }
}

export function positionFieldMenu(this: FloatingHUD): void {
  const menu = this.menuEl;
  if (!menu || !this.openMenu || menu.hidden) return;
  const trigger = this.openMenu.trigger;
  const anchor = (trigger.closest('.ajeito-field') as HTMLElement | null) || trigger;
  if (typeof anchor.getBoundingClientRect !== 'function') return;
  const rect = anchor.getBoundingClientRect();
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  menu.style.minWidth = `${Math.round(Math.max(120, rect.width))}px`;
  const menuW = menu.offsetWidth || Math.max(120, rect.width);
  const menuH = menu.offsetHeight || 160;

  let left = rect.left;
  left = Math.max(8, Math.min(vw - menuW - 8, left));
  let top = rect.bottom + 4;
  if (top + menuH > vh - 8) {
    top = Math.max(8, rect.top - menuH - 4);
  }
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
}

export function handleMenuOutsidePointer(this: FloatingHUD, e: Event): void {
  if (!this.openMenu || !this.menuEl) return;
  const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
  if (path.includes(this.menuEl)) return;
  // Clique no próprio gatilho: o handler de click alterna (fecha)
  if (path.includes(this.openMenu.trigger)) return;
  this.closeFieldMenu();
}

export function closeFieldMenu(this: FloatingHUD): void {
  const state = this.openMenu;
  this.openMenu = null;
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', this.boundMenuOutsidePointer, true);
    window.removeEventListener('resize', this.boundMenuViewportChange);
  }
  if (this.menuEl) {
    this.menuEl.hidden = true;
    this.menuEl.removeAttribute('aria-label');
    this.menuEl.innerHTML = '';
  }
  if (state) {
    state.trigger.setAttribute('aria-expanded', 'false');
    if (state.suppressedShield && !this.activeInlineEdit) {
      this.shield.setInlineEditingText(false);
    }
  }
}

/** Aplica o preset escolhido num item de menu (mesmos data-attrs dos antigos chips). */
export function applyPresetFromItem(this: FloatingHUD, item: HTMLElement, ctx: EditTargetSnapshot): void {
  const data = item.dataset;
  if (data.fontFamilyReset !== undefined) {
    // "Padrão do elemento": remove a sobrescrita de família de CADA alvo capturado (volta ao original)
    this.resetEditToOriginal(ctx, 'fontFamily');
  } else if (data.prop) {
    const prop = data.prop;
    const val = data.val || '';
    this.applyEdit(ctx, prop, val, {
      exactValueRequested: false,
      ...(data.twIntent ? { tailwindIntent: data.twIntent } : {}),
    });
    if (prop === 'borderWidth' && val !== '0px') {
      this.applyEdit(ctx, 'borderStyle', 'solid');
    }
  } else if (data.transitionProp !== undefined) {
    this.applyEdit(ctx, 'transitionProperty', data.transitionProp || 'none');
  } else if (data.transitionDuration !== undefined) {
    this.applyEdit(ctx, 'transitionDuration', data.transitionDuration || '200ms');
  } else if (data.transitionEase !== undefined) {
    this.applyEdit(ctx, 'transitionTimingFunction', data.transitionEase || 'ease-in-out');
  } else {
    return;
  }
  // Só redesenha o painel se ele ainda descreve o alvo do preset (senão pertence a outra seleção)
  if (ctx.epoch === this.renderEpoch) this.renderContent();
  this.onUpdateOverlay();
}
