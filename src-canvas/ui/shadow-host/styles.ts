/**
 * Ajeito — Shadow DOM Host: composição da folha de estilos isolada.
 * A ORDEM dos fragmentos importa (cascata CSS): tokens/base -> overlays/HUD -> accordions/paleta
 * -> Dev Mode/toolbar/toasts -> ferramentas do canvas -> overlay de "aplicando".
 */

import { BASE_STYLES } from './styles-base';
import { OVERLAYS_HUD_STYLES } from './styles-overlays-hud';
import { ACCORDIONS_PALETTE_STYLES } from './styles-accordions-palette';
import { DEVMODE_TOOLBAR_TOASTS_STYLES } from './styles-devmode-toolbar-toasts';
import { CANVAS_TOOLS_STYLES } from './styles-canvas-tools';
import { APPLY_LOCK_STYLES } from './styles-apply-lock';
import { REFERENCE_GUIDE_STYLES } from './styles-reference-guides';
import { LAYOUT_EDITOR_STYLES } from './styles-layout-editor';

export function composeIsolatedStylesheet(): string {
  // Cada fragmento começa com uma quebra de linha (legibilidade do fonte) que é descartada aqui.
  const parts = [
    BASE_STYLES,
    OVERLAYS_HUD_STYLES,
    ACCORDIONS_PALETTE_STYLES,
    DEVMODE_TOOLBAR_TOASTS_STYLES,
    CANVAS_TOOLS_STYLES,
    REFERENCE_GUIDE_STYLES,
    LAYOUT_EDITOR_STYLES,
    APPLY_LOCK_STYLES,
  ];
  return '\n' + parts.map((part) => part.slice(1)).join('') + '    ';
}
