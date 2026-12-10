/**
 * Ajeito — Floating HUD: listeners de navegação e cascata
 * Todos recebem `HudBindContext` (alvo capturado no render); funções com `this` = FloatingHUD.
 */

import type { InteractiveStateTarget, ListScopeMode, TargetScopeMode } from '../../types/schema';
import { bindDragStart, listenForDrag } from '../../core/drag-input';
import { SelectionEngine } from '../../core/selection-engine';
import { AjeitoIcons } from '../icons';
import { detectCssModuleClass, generateCssModuleRule, generateJsxDiffSnippet } from './code-generation';
import { ADVANCED_FLEX_PROPERTIES } from './flex-layout-controls';
import type { HudBindContext } from './hud-helpers';
import type { FloatingHUD } from '../floating-hud';

/** Fechar, accordions (clique/teclado), abas Design/Código e formato do Dev Mode. */
export function bindHeaderAndTabs(this: FloatingHUD, b: HudBindContext): void {
  const { el } = b;
  // Fechar HUD
  this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
    if (this.onClose) this.onClose();
    else this.showForElement(null);
  });
  this.hudEl.querySelector('#ajeito-hud-edit-text')?.addEventListener('click', () => {
    this.enableInlineTextEdit(el);
  });

  // Alternar Accordions (Clique e Acessibilidade por Teclado: Enter / Espaço)
  this.hudEl.querySelectorAll<HTMLElement>('.ajeito-accordion-header').forEach((header) => {
    const sectionId = header.dataset.accordionHeader;
    if (!sectionId) return;

    const toggle = () => {
      const item = this.hudEl.querySelector(`.ajeito-accordion-item[data-accordion-id="${sectionId}"]`) as HTMLElement | null;
      const body = item?.querySelector('.ajeito-accordion-body') as HTMLElement | null;
      const willBeOpen = !this.openSections.has(sectionId);

      if (willBeOpen) {
        this.openSections.add(sectionId);
        item?.classList.add('ajeito-accordion-item--open');
        header.setAttribute('aria-expanded', 'true');
        if (body) body.hidden = false;
      } else {
        this.openSections.delete(sectionId);
        item?.classList.remove('ajeito-accordion-item--open');
        header.setAttribute('aria-expanded', 'false');
        if (body) body.hidden = true;
        if (this.openMenu && body && body.contains(this.openMenu.trigger)) {
          this.closeFieldMenu();
        }
      }

      this.recordUserSectionOverride(el, sectionId, willBeOpen);
      if (willBeOpen && sectionId === 'variables') {
        this.renderContent();
        this.hudEl.querySelector<HTMLElement>('[data-accordion-header="variables"]')?.focus();
      }
    };

    // Ações no header (reverter, corrigir contraste) não alternam a seção
    const isHeaderAction = (target: EventTarget | null) =>
      Boolean((target as HTMLElement | null)?.closest?.('.ajeito-revert-btn, button'));

    header.addEventListener('click', (e) => {
      if (isHeaderAction(e.target)) {
        return;
      }
      toggle();
    });

    header.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (isHeaderAction(e.target)) {
          return;
        }
        e.preventDefault();
        toggle();
      }
    });
  });

  // Alternar Abas (Design vs Dev Mode)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-hud-tab]').forEach((btn) => {
    const activate = (tab: 'design' | 'dev') => {
      this.currentTab = tab;
      this.renderContent();
      this.hudEl.querySelector<HTMLElement>(`#ajeito-hud-tab-${tab}`)?.focus();
    };
    btn.addEventListener('click', () => activate(btn.dataset.hudTab === 'dev' ? 'dev' : 'design'));
    btn.addEventListener('keydown', (e) => {
      if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      activate(e.key === 'Home' ? 'design' : e.key === 'End' ? 'dev' : this.currentTab === 'design' ? 'dev' : 'design');
    });
  });

  // Alternar Formato no Dev Mode (Tailwind vs CSS Modules)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-dev-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      this.devModeFormat = (btn.dataset.devFormat as 'tailwind' | 'css-modules') || 'tailwind';
      this.renderContent();
    });
  });
}

/** Aba Código: copiar diff JSX, regra CSS Module, classes Tailwind e props. */
export function bindCodeCopy(this: FloatingHUD, b: HudBindContext): void {
  const { el, record } = b;
  const primaryFrame = record.componentStack[0] || {
    componentName: 'Unknown',
    atomicRole: 'atom',
    fileName: null,
  };

  // Copiar (aba Código): ícone vira "Copiado" por 1,5 s e volta ao estado original
  const flashCopied = (btn: HTMLElement | null) => {
    if (!btn) return;
    const idleHtml = btn.innerHTML;
    const idleLabel = btn.getAttribute('aria-label') || '';
    btn.classList.add('ajeito-copy-btn--done');
    btn.innerHTML = `${AjeitoIcons.check(12)}<span>Copiado</span>`;
    btn.setAttribute('aria-label', 'Copiado');
    setTimeout(() => {
      btn.classList.remove('ajeito-copy-btn--done');
      btn.innerHTML = idleHtml;
      btn.setAttribute('aria-label', idleLabel);
    }, 1500);
  };
  const copyToClipboard = async (text: string, btnSelector: string) => {
    const btn = this.hudEl.querySelector(btnSelector) as HTMLElement | null;
    try {
      if (!navigator.clipboard) throw new Error('clipboard indisponível');
      await navigator.clipboard.writeText(text);
      flashCopied(btn);
    } catch {
      this.onToast?.('Não foi possível copiar. Selecione o texto e copie manualmente.', 'error');
    }
  };

  // Copiar Diff JSX ao Vivo no Dev Mode
  this.hudEl.querySelector('#ajeito-copy-jsx')?.addEventListener('click', () => {
    const jsxDiff = generateJsxDiffSnippet(record, primaryFrame, this.devModeFormat, el);
    void copyToClipboard(jsxDiff.rawDiff, '#ajeito-copy-jsx');
  });

  // Copiar Regra CSS Module no Dev Mode
  this.hudEl.querySelector('#ajeito-copy-cssmodule')?.addEventListener('click', () => {
    const cssMod = detectCssModuleClass(record.originalClasses, primaryFrame.componentName, record.tagName);
    const rule = generateCssModuleRule(record, cssMod.className);
    void copyToClipboard(rule.cleanCss, '#ajeito-copy-cssmodule');
  });

  // Copiar classes Tailwind no Dev Mode
  this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', () => {
    const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
    void copyToClipboard(snippet, '#ajeito-copy-tw');
  });

  // Copiar Props do Componente no Dev Mode
  this.hudEl.querySelector('#ajeito-copy-props')?.addEventListener('click', () => {
    const snippet = this.hudEl.querySelector('#ajeito-props-snippet')?.textContent?.trim() || '';
    void copyToClipboard(snippet, '#ajeito-copy-props');
  });
}

/** Gatilhos dos menus de presets, breadcrumbs DOM/React, saltos pai/filho e anel de foco. */
export function bindMenusAndBreadcrumbs(this: FloatingHUD, b: HudBindContext): void {
  const { el, ctx, edit } = b;
  // Menus de presets: gatilhos (botão de chevron do field ou field-dropdown inteiro)
  this.hudEl.querySelectorAll<HTMLElement>('[data-field-menu]').forEach((trigger) => {
    const key = trigger.dataset.fieldMenu || '';
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleFieldMenu(key, trigger, ctx);
    });
    trigger.addEventListener('keydown', (e: KeyboardEvent) => {
      if (key === 'hudPosition') return;
      if (e.key === 'ArrowDown' && !(this.openMenu && this.openMenu.key === key)) {
        e.preventDefault();
        this.openFieldMenu(key, trigger, true, ctx);
      }
    });
  });

  // Trilha de uma linha: mantém o item atual visível (rolagem horizontal escondida)
  const trail = this.hudEl.querySelector('.ajeito-breadcrumbs-trail') as HTMLElement | null;
  if (trail) {
    trail.scrollLeft = trail.scrollWidth;
  }

  // Cliques nos Breadcrumbs DOM
  const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-ancestor-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.ancestorIdx || '0', 10);
      const targetAncestor = hierarchy[idx];
      if (targetAncestor && this.onSelectElement) {
        this.onSelectElement(targetAncestor);
      }
    });
  });

  // Cliques nos Breadcrumbs de Componentes React (Salto entre componentes React)
  const reactHierarchy = SelectionEngine.getReactComponentHierarchy(el, 5);
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-react-comp-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.reactCompIdx || '0', 10);
      const targetComp = reactHierarchy[idx];
      if (targetComp && targetComp.domElement && this.onSelectElement) {
        this.onSelectElement(targetComp.domElement);
      }
    });
  });

  // Botões de Ação Rápida de Salto na Barra de Breadcrumbs (Shift+Enter / Enter)
  this.hudEl.querySelector('#ajeito-jump-parent')?.addEventListener('click', () => {
    this.onJumpParent?.();
  });

  this.hudEl.querySelector('#ajeito-jump-child')?.addEventListener('click', () => {
    this.onJumpChild?.();
  });

  // Ação: Adicionar Estado de Foco (Borda / Ring)
  this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
    this.gridTrackEditor?.keepForSelection(null);
    this.store.setElementStateTarget(el, 'focus');
    edit('borderWidth', '2px', { stateTarget: 'focus' });
    edit('borderColor', '#38bdf8', { stateTarget: 'focus' });
    edit('borderStyle', 'solid', { stateTarget: 'focus' });
    this.renderContent();
    this.onUpdateOverlay();
  });
}

/** Arrastar o HUD pelo título e botões de escopo, lista e estado da cascata. */
export function bindDragAndCascadeContext(this: FloatingHUD, b: HudBindContext): void {
  const { el } = b;
  // Arrastar HUD pela barra de título
  const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag') as HTMLElement | null;
  if (dragHeader) {
    bindDragStart(dragHeader, (e) => {
      if ((e.target as Element).closest('#ajeito-hud-close, #ajeito-hud-position')) return;
      e.preventDefault();
      const rect = this.hudEl.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      listenForDrag(e.pointerId, (moveEvt) => {
        if (!b.isLive()) return;
        this.hudDockPreset = 'auto';
        this.userDraggedPosition = { x: moveEvt.clientX - offsetX, y: moveEvt.clientY - offsetY };
        this.reposition();
      }, () => {});
    });
  }

  // Nudging do HUD por setas quando o botão "Posição do painel" está focado e o menu está fechado
  const posBtn = this.hudEl.querySelector('#ajeito-hud-position') as HTMLElement | null;
  posBtn?.addEventListener('keydown', (e: KeyboardEvent) => {
    if (this.openMenu && this.openMenu.key === 'hudPosition') return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const step = e.shiftKey ? 4 : 16;
    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
    const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
    this.nudgeHudPosition(dx, dy);
  });

  // Botões de Escopo (TargetScopeMode)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.dataset.scope as TargetScopeMode;
      this.store.setElementTargetScope(el, scope);
      this.renderContent();
      this.onUpdateOverlay();
    });
  });

  // Botões de Escopo de Lista (ListScopeMode)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-list-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const listScope = btn.dataset.listScope as ListScopeMode;
      this.store.setElementListScope(el, listScope);
      this.renderContent();
      // Recalcula os contornos das instâncias iguais ("Só este" os esconde em Esta tela).
      this.onUpdateOverlay();
    });
  });

  // Botões de Estado Alvo (InteractiveStateTarget: default, hover, focus, active, open)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-state-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.stateTarget as InteractiveStateTarget;
      if (target !== 'default') this.gridTrackEditor?.keepForSelection(null);
      this.store.setElementStateTarget(el, target);
      if (target === 'disabled') {
        this.openSections.add('disabled');
      }
      this.renderContent();
      this.onUpdateOverlay();
    });
  });
}

/** Reverter uma seção do estado ativo para o valor herdado do Padrão. */
export function bindCascadeRevert(this: FloatingHUD, b: HudBindContext): void {
  const { el, record } = b;
  // Botões de Reversão de Cascata (Voltar a herdar da base)
  this.hudEl.querySelectorAll<HTMLButtonElement>('[data-revert]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const section = btn.dataset.revert;
      const target = record.behaviorContext.activeStateTarget;
      if (target === 'default') return;

      if (section === 'colors') {
        this.store.removeStateStyleOverride(el, 'backgroundColor', target);
        this.store.removeStateStyleOverride(el, 'color', target);
      } else if (section === 'typography') {
        this.store.removeStateStyleOverride(el, 'fontFamily', target);
        this.store.removeStateStyleOverride(el, 'fontWeight', target);
        this.store.removeStateStyleOverride(el, 'fontSize', target);
      } else if (section === 'borders') {
        this.store.removeStateStyleOverride(el, 'borderWidth', target);
        this.store.removeStateStyleOverride(el, 'borderColor', target);
        this.store.removeStateStyleOverride(el, 'borderRadius', target);
      } else if (section === 'spacing') {
        this.store.removeStateStyleOverride(el, 'padding', target);
        this.store.removeStateStyleOverride(el, 'paddingTop', target);
        this.store.removeStateStyleOverride(el, 'gap', target);
        for (const prop of ADVANCED_FLEX_PROPERTIES) this.resetEditToOriginal(b.ctx, prop);
      } else if (section === 'opacity') {
        this.store.removeStateStyleOverride(el, 'opacity', target);
        this.store.removeStateStyleOverride(el, 'cursor', target);
      } else if (section === 'transitions') {
        this.store.removeStateStyleOverride(el, 'transitionProperty', target);
        this.store.removeStateStyleOverride(el, 'transitionDuration', target);
        this.store.removeStateStyleOverride(el, 'transitionTimingFunction', target);
      }

      this.renderContent();
      this.onUpdateOverlay();
    });
  });
}
