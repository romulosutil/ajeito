/**
 * Ajeito — Floating HUD: listeners do painel
 * Captura o alvo de edição (`ctx`) e delega cada grupo de controles aos módulos `bind-*`.
 */

import type { StyleChangeOptions } from '../../types/schema';
import { bindHeaderAndTabs, bindCodeCopy, bindMenusAndBreadcrumbs, bindDragAndCascadeContext, bindCascadeRevert } from './bind-chrome';
import { bindColorControls } from './bind-colors';
import { bindGridControls } from './grid-controls';
import { bindScrubberFields } from './bind-scrubber';
import { bindDimensionControls } from './dimension-controls';
import { bindLayoutActions } from './layout-actions';
import { bindDesignSystemControls } from './design-system-controls';
import { bindOpacityField, bindFlexControls, bindFontFamilyField } from './bind-fields';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

/**
 * Liga os controles do painel recém-renderizado.
 *
 * ALVO DAS EDIÇÕES: capturado AQUI, no render. Cada handler grava em `ctx` (snapshot), nunca
 * na seleção do momento do evento: `input`/`change` tardios do seletor de cor, scrub arrastado,
 * promessa do EyeDropper etc. continuam pertencendo ao elemento cujo painel os criou.
 */
export function bindHUDListeners(this: FloatingHUD, el: HTMLElement): void {
  const record = this.store.ensureRecord(el);

  const ctx = this.captureEditContext(el, record);
  this.renderEditCtx = ctx;
  // Painel ainda vigente? Falso = controle órfão: grava no alvo capturado, mas não toca no painel atual.
  const isLive = () => ctx.epoch === this.renderEpoch;
  const edit = (prop: string, val: string, options?: StyleChangeOptions) =>
    this.applyEdit(ctx, prop, val, options);
  const stateTargetNow = () => this.resolveEditStateTarget(ctx);
  const b: HudBindContext = { el, record, ctx, isLive, edit, stateTargetNow };

  bindHeaderAndTabs.call(this, b);
  bindCodeCopy.call(this, b);
  bindMenusAndBreadcrumbs.call(this, b);
  bindDragAndCascadeContext.call(this, b);
  bindGridControls.call(this, b);
  bindLayoutActions.call(this, b);
  bindDesignSystemControls.call(this, b);
  bindColorControls.call(this, b);
  bindCascadeRevert.call(this, b);
  bindOpacityField.call(this, b);
  bindScrubberFields.call(this, b);
  bindDimensionControls.call(this, b);
  bindFontFamilyField.call(this, b);
  bindFlexControls.call(this, b);
}
