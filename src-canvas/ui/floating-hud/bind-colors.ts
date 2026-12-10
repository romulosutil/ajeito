/**
 * Ajeito — Floating HUD: controles de cor
 * `edit`/`stateTargetNow`/`isLive` vêm do contexto capturado no render: eventos tardios gravam no alvo original.
 */

import { isValidHexColor } from '../../core/edit-target';
import { SessionStore } from '../../core/session-store';
import { AjeitoIcons } from '../icons';
import { formatContrastBadgeText, formatContrastDetailsHtml, formatContrastAnnouncement } from './hud-helpers';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

/** API nativa EyeDropper (ainda fora do lib.dom do TS): abre o conta-gotas e resolve com a cor escolhida. */
interface EyeDropperLike {
  open: () => Promise<{ sRGBHex: string }>;
}

/** Cores: fundo/texto/borda (input nativo + chip), badge WCAG ao vivo, auto-correção, paleta Tailwind e EyeDropper. */
export function bindColorControls(this: FloatingHUD, b: HudBindContext): void {
  const { el, isLive, edit, stateTargetNow } = b;
  // Função de atualização em tempo real do badge de acessibilidade WCAG
  // Enquanto o fundo for herdado (transparente) e o usuário não escolher um novo,
  // o contraste é resolvido pelos ancestrais (inclui gradientes/imagens).
  let bgPicked = false;
  const getContrastBg = () =>
    bgPicked || bgInput?.closest('[data-bg-inherited="false"]') ? bgInput?.value : undefined;
  const announceContrastChange = (contrast: ReturnType<typeof SessionStore.computeElementContrast>) => {
    const pass = contrast.wcagLevel !== 'FAIL';
    const prev = this.lastContrastStatus;
    this.lastContrastStatus = { el, pass, level: contrast.wcagLevel };
    if (prev && prev.el === el && (prev.pass !== pass || prev.level !== contrast.wcagLevel)) {
      this.onAnnounce?.(formatContrastAnnouncement(contrast), {
        politeness: 'polite',
        debounceMs: 300,
        key: 'hud-contrast',
      });
    }
  };

  const wcagBadgeEl = this.hudEl.querySelector('.ajeito-wcag-badge') as HTMLButtonElement | null;
  const wcagDetailsEl = this.hudEl.querySelector('#ajeito-wcag-details') as HTMLElement | null;
  if (wcagBadgeEl && !this.lastContrastStatus) {
    const initialPass = wcagBadgeEl.classList.contains('ajeito-wcag-badge--pass');
    const initialLevel = initialPass ? (wcagBadgeEl.textContent?.includes('AAA') ? 'AAA' : 'AA') : 'FAIL';
    this.lastContrastStatus = { el, pass: initialPass, level: initialLevel };
  }
  wcagBadgeEl?.addEventListener('click', () => {
    this.isContrastDetailsOpen = !this.isContrastDetailsOpen;
    wcagBadgeEl.setAttribute('aria-expanded', String(this.isContrastDetailsOpen));
    if (wcagDetailsEl) wcagDetailsEl.hidden = !this.isContrastDetailsOpen;
  });

  const updateWCAGBadge = () => {
    const bgVal = getContrastBg();
    const fgVal = fgInput?.value;
    const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
    const badge = this.hudEl.querySelector('.ajeito-wcag-badge') as HTMLElement | null;
    if (badge) {
      const wcagPass = contrast.wcagLevel !== 'FAIL';
      const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
      const typeIcon =
        contrast.backgroundType === 'gradient'
          ? AjeitoIcons.palette(10)
          : contrast.backgroundType === 'image'
            ? AjeitoIcons.image(10)
            : '';
      badge.className = `ajeito-wcag-badge ${wcagClass}`;
      let tooltip = `Contraste WCAG 2.1: ${contrast.contrastRatio}:1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
      if (contrast.backgroundType && contrast.backgroundType !== 'solid') {
        tooltip += ` · fundo ${contrast.backgroundType === 'gradient' ? 'gradiente' : 'imagem'}: mín. ${contrast.minContrastRatio}:1 (${contrast.worstBackgroundHex}), máx. ${contrast.maxContrastRatio}:1 em ${contrast.sampledBackgrounds?.length || 0} pontos`;
      }
      badge.title = tooltip;
      badge.setAttribute('aria-expanded', String(this.isContrastDetailsOpen));
      badge.innerHTML = `${typeIcon}${formatContrastBadgeText(contrast)}`;
    }
    const details = this.hudEl.querySelector('#ajeito-wcag-details') as HTMLElement | null;
    if (details) {
      details.innerHTML = formatContrastDetailsHtml(contrast);
      details.hidden = !this.isContrastDetailsOpen;
    }
    announceContrastChange(contrast);

    // Atualiza botões de auto-correção (o do header só aparece com a seção recolhida, via CSS)
    const autofixBtn1 = this.hudEl.querySelector('#ajeito-action-autofix-contrast') as HTMLButtonElement | null;
    const autofixBtn2 = this.hudEl.querySelector('#ajeito-btn-autofix-color') as HTMLButtonElement | null;
    const shouldShow = Boolean(contrast.canAutoFix && contrast.autoFixHex);

    for (const btn of [autofixBtn1, autofixBtn2]) {
      if (!btn) continue;
      btn.hidden = !shouldShow;
      if (contrast.autoFixHex) {
        btn.title = `Corrigir contraste para 4.5:1 (${contrast.autoFixHex})`;
      }
    }
  };

  // Atualiza swatch/hex de um chip de cor no lugar (sem re-render: o input nativo continua aberto)
  const updateColorChip = (chip: Element | null, hex: string) => {
    if (!chip) return;
    const preview = chip.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
    const hexSpan = chip.querySelector('.ajeito-swatch-hex');
    if (preview) preview.style.setProperty('--swatch', hex);
    if (hexSpan) hexSpan.textContent = hex.toUpperCase();
    // Valor escolhido manualmente: deixa de ser token/herdado
    chip.querySelector('.ajeito-token-pill')?.remove();
    chip.querySelector('.ajeito-swatch-label')?.remove();
    chip.classList.remove('ajeito-color-chip--inherited', 'ajeito-color-chip--token');
  };

  // Handler do Botão de Auto-correção para 4.5:1 (WCAG AA)
  const handleAutoFix = () => {
    const currentContrast = SessionStore.computeElementContrast(el, fgInput?.value, getContrastBg());
    if (!currentContrast.autoFixHex) return;
    const targetHex = currentContrast.autoFixHex;

    this.store.recordStyleChange(el, 'color', targetHex, {
      actionType: 'wcag-autofix',
      exactValueRequested: true,
    });

    if (fgInput) fgInput.value = targetHex;
    updateColorChip(this.hudEl.querySelector('#ajeito-chip-fg'), targetHex);

    updateWCAGBadge();
    this.onUpdateOverlay();
    this.onToast?.(`Contraste corrigido · texto ${targetHex.toUpperCase()}`, 'success');
  };

  this.hudEl.querySelector('#ajeito-action-autofix-contrast')?.addEventListener('click', handleAutoFix);
  this.hudEl.querySelector('#ajeito-btn-autofix-color')?.addEventListener('click', handleAutoFix);

  // Pickers de Cor com Swatches
  const bgInput = this.hudEl.querySelector('#ajeito-color-bg') as HTMLInputElement | null;
  const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
  bgChip?.addEventListener('click', (e) => {
    this.activePaletteTarget = 'bg';
    if (e.target !== bgInput) bgInput?.click();
  });

  // Chips de cor são role="button": Enter/Espaço abrem o seletor nativo
  this.hudEl.querySelectorAll<HTMLElement>('.ajeito-color-chip[role="button"]').forEach((chip) => {
    chip.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        (chip.querySelector('.ajeito-color-input') as HTMLInputElement | null)?.click();
      }
    });
  });

  const handleBgColorChange = () => {
    if (!bgInput) return;
    // O seletor nativo entrega sempre #rrggbb; qualquer outra coisa (vazio, "transparent", "#GGG") é ruído.
    if (!isValidHexColor(bgInput.value)) return;
    bgPicked = true;
    const activeTarget = stateTargetNow();
    edit('backgroundColor', bgInput.value, { stateTarget: activeTarget });
    edit('backgroundImage', 'none', { stateTarget: activeTarget });
    updateColorChip(bgChip, bgInput.value);
    bgChip?.setAttribute('data-bg-inherited', 'false');
    // Órfão: o badge/botões de contraste que existem agora pertencem a OUTRO elemento
    if (isLive()) updateWCAGBadge();
    this.onUpdateOverlay();
  };
  bgInput?.addEventListener('input', handleBgColorChange);
  bgInput?.addEventListener('change', handleBgColorChange);

  const fgInput = this.hudEl.querySelector('#ajeito-color-fg') as HTMLInputElement | null;
  const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
  fgChip?.addEventListener('click', (e) => {
    this.activePaletteTarget = 'fg';
    if (e.target !== fgInput) fgInput?.click();
  });

  const handleFgColorChange = () => {
    if (!fgInput) return;
    if (!isValidHexColor(fgInput.value)) return;
    edit('color', fgInput.value, { stateTarget: stateTargetNow() });
    updateColorChip(fgChip, fgInput.value);
    if (isLive()) updateWCAGBadge();
    this.onUpdateOverlay();
  };
  fgInput?.addEventListener('input', handleFgColorChange);
  fgInput?.addEventListener('change', handleFgColorChange);

  // Cor da Borda (borderColor)
  const borderInput = this.hudEl.querySelector('#ajeito-color-border') as HTMLInputElement | null;
  const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
  borderChip?.addEventListener('click', (e) => {
    this.activePaletteTarget = 'border';
    if (e.target !== borderInput) borderInput?.click();
  });

  const handleBorderColorChange = () => {
    if (!borderInput) return;
    if (!isValidHexColor(borderInput.value)) return;
    const activeTarget = stateTargetNow();
    edit('borderColor', borderInput.value, { stateTarget: activeTarget });
    edit('borderStyle', 'solid', { stateTarget: activeTarget });
    updateColorChip(borderChip, borderInput.value);
    this.onUpdateOverlay();
  };
  borderInput?.addEventListener('input', handleBorderColorChange);
  borderInput?.addEventListener('change', handleBorderColorChange);

  // Toggle e Seleção da Paleta Oficial Tailwind CSS (tailwind.config)
  this.hudEl.querySelector('#ajeito-btn-toggle-palette')?.addEventListener('click', () => {
    this.isPaletteOpen = !this.isPaletteOpen;
    this.renderContent();
  });

  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      this.activePaletteTarget = (btn.dataset.paletteTarget as 'bg' | 'fg' | 'border') || 'bg';
      this.renderContent();
    });
  });

  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-family]').forEach((btn) => {
    btn.addEventListener('click', () => {
      this.selectedPaletteFamily = btn.dataset.paletteFamily || 'blue';
      this.renderContent();
    });
  });

  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-palette-hex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hex = btn.dataset.paletteHex!;
      const token = btn.dataset.paletteToken!;
      const target = this.activePaletteTarget;
      const prop = target === 'bg' ? 'backgroundColor' : target === 'fg' ? 'color' : 'borderColor';
      const twPrefix = target === 'bg' ? 'bg' : target === 'fg' ? 'text' : 'border';

      const activeTarget = stateTargetNow();
      const statePrefix = activeTarget !== 'default' ? `${activeTarget}:` : '';
      const fullTwClass = `${statePrefix}${twPrefix}-${token}`;

      edit(prop, hex, {
        tailwindIntent: fullTwClass,
        tokenName: token,
        exactValueRequested: false,
        stateTarget: activeTarget,
      });

      if (target === 'bg') {
        // Garante que gradiente/background-image não cubra a cor sólida selecionada
        edit('backgroundImage', 'none', {
          stateTarget: activeTarget,
        });
      }

      if (target === 'border') {
        edit('borderStyle', 'solid', { stateTarget: activeTarget });
      }

      if (target === 'bg' && bgInput) bgInput.value = hex;
      if (target === 'fg' && fgInput) fgInput.value = hex;
      if (target === 'border' && borderInput) borderInput.value = hex;

      // Sem toast: o swatch e o token atualizados no HUD já mostram o resultado
      if (isLive()) {
        if (target === 'bg' || target === 'fg') {
          announceContrastChange(SessionStore.computeElementContrast(
            el,
            target === 'fg' ? hex : fgInput?.value,
            target === 'bg' ? hex : getContrastBg()
          ));
        }
        this.renderContent();
      }
      this.onUpdateOverlay();
    });
  });

  // EyeDropper nativo do navegador
  this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
    try {
      const dropper = new (window as unknown as { EyeDropper: new () => EyeDropperLike }).EyeDropper();
      const result = await dropper.open();
      // A promessa resolve DEPOIS de o usuário clicar na tela (e a seleção pode ter mudado): o alvo é o
      // capturado ao renderizar o botão (`ctx`), nunca a seleção lida agora.
      if (result?.sRGBHex && isValidHexColor(result.sRGBHex)) {
        edit('backgroundColor', result.sRGBHex, {
          exactValueRequested: true,
          stateTarget: stateTargetNow(),
        });
        bgPicked = true;
        if (bgInput) bgInput.value = result.sRGBHex;
        updateColorChip(bgChip, result.sRGBHex);
        bgChip?.setAttribute('data-bg-inherited', 'false');
        if (isLive()) updateWCAGBadge();
        this.onUpdateOverlay();
      }
    } catch {
      // Cancelado pelo usuário
    }
  });
}
