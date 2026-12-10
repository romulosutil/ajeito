/**
 * Ajeito — Floating HUD: render do painel
 * Orquestra view-model + templates (cabeçalho, aba Código, aba Design) e religa os listeners.
 */

import { SessionStore } from '../../core/session-store';
import { AjeitoIcons } from '../icons';
import { escapeHtml } from './hud-helpers';
import { buildHudViewModel } from './view-model';
import type { HudViewModel } from './view-model';
import { renderHudCodeTab } from './render-code-tab';
import { renderHudDesignTab } from './render-design-tab';
import { bindHUDListeners } from './bind-listeners';
import type { FloatingHUD } from '../floating-hud';

/**
 * Redesenha o painel do elemento selecionado (`activeElement`) e religa os listeners. O alvo das edições é
 * capturado em `bindHUDListeners`, nunca lido dos handlers.
 */
export function renderContent(this: FloatingHUD): void {
  const el = this.activeElement;
  if (!el) return;

  const targets = this.allSelectedElements.length ? this.allSelectedElements : [el];
  const v = buildHudViewModel.call(this, el, targets);
  const { reopenMenuKey } = v;
  const sameTarget = this.renderEditCtx?.primary === el;
  const active = (this.hudEl.getRootNode() as Document | ShadowRoot).activeElement;
  const control = sameTarget && active instanceof HTMLElement && this.hudEl.contains(active) ? active : null;
  const identity = control && ['id', 'data-hud-tab', 'data-accordion-header', 'data-scope', 'data-list-scope',
    'data-state-target', 'data-field-menu', 'data-palette-family', 'data-palette-target', 'data-palette-token',
    'data-flex-dir', 'data-dev-format', 'data-ajeito-reorder', 'data-hud-nudge']
    .map((attr) => [attr, control.getAttribute(attr)] as const).find(([, value]) => value);
  const openDetails = sameTarget ? Array.from(this.hudEl.querySelectorAll('details[open][id]'), (detail) => detail.id) : [];
  const panelId = `#ajeito-hud-panel-${this.currentTab}`;
  const scrollTop = sameTarget ? this.hudEl.querySelector(panelId)?.scrollTop || 0 : 0;

  this.hudEl.innerHTML = `${renderHudHeader.call(this, v)}

      <div class="ajeito-hud-body" role="tabpanel" id="ajeito-hud-panel-${this.currentTab}" aria-labelledby="ajeito-hud-tab-${this.currentTab}">
      ${this.currentTab === 'dev' ? renderHudCodeTab.call(this, v) : renderHudDesignTab.call(this, v)}
      </div>
      <div role="tabpanel" id="ajeito-hud-panel-${this.currentTab === 'dev' ? 'design' : 'dev'}" aria-labelledby="ajeito-hud-tab-${this.currentTab === 'dev' ? 'design' : 'dev'}" hidden></div>
      ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
    `;

  for (const id of openDetails) this.hudEl.querySelector<HTMLDetailsElement>(`#${id}`)?.setAttribute('open', '');
  bindHUDListeners.call(this, el);
  const panel = this.hudEl.querySelector(panelId);
  if (panel) panel.scrollTop = scrollTop;
  if (identity) {
    const [attr, value] = identity;
    const next = this.hudEl.querySelector<HTMLElement>(`[${attr}="${CSS.escape(value!)}"]`);
    next?.focus({ preventScroll: true });
  }
  this.reposition();

  // Mantém o menu de presets aberto sobre o field equivalente; fecha se o field sumiu
  if (reopenMenuKey) {
    const nextTrigger = this.hudEl.querySelector(`[data-field-menu="${reopenMenuKey}"]`) as HTMLElement | null;
    if (nextTrigger && this.fieldMenus.has(reopenMenuKey)) {
      this.openFieldMenu(reopenMenuKey, nextTrigger, false);
    } else {
      this.closeFieldMenu();
    }
  }
}

/** Cabeçalho fixo: papel · nome · arquivo, abas `Design | Código` e trilha de breadcrumbs. */
export function renderHudHeader(this: FloatingHUD, v: HudViewModel): string {
  const {
    record, primaryFrame, breadcrumbsHtml, hasReactHierarchy, reactBreadcrumbsHtml, fileTooltip, roleKey,
    roleLabel,
  } = v;
  return `
      <div class="ajeito-hud-sticky-header">
        <!-- Linha de título (arrastável) -->
        <div class="ajeito-hud-header" id="ajeito-hud-drag">
          <div class="ajeito-hud-title">
            <span class="ajeito-badge ajeito-hud-role ajeito-hud-role--${roleKey}" title="Papel no Design Atômico">${escapeHtml(roleLabel)}</span>
            ${primaryFrame.isServerComponent ? `<span class="ajeito-badge ajeito-badge--accent ajeito-rsc-pill--server" title="${escapeHtml(primaryFrame.rscReason || 'React Server Component')}">RSC</span>` : ''}
            <span class="ajeito-hud-name" title="${escapeHtml(primaryFrame.componentName)}">${escapeHtml(primaryFrame.componentName)}</span>
            <span class="ajeito-hud-file" title="${escapeHtml(fileTooltip)}">${escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() || '' : `<${record.tagName}>`)}</span>
          </div>
          <div class="ajeito-hud-header-actions">
            <button type="button" class="ajeito-icon-btn" id="ajeito-hud-position" data-field-menu="hudPosition" aria-haspopup="menu" aria-expanded="false" aria-label="Posição do painel" title="Posição do painel · clique para menu ou use as setas">${AjeitoIcons.move(14)}</button>
            <button type="button" class="ajeito-icon-btn" id="ajeito-hud-close" aria-label="Fechar (Esc)" title="Fechar (Esc)">${AjeitoIcons.x(14)}</button>
          </div>
        </div>

        ${
          this.allSelectedElements.length > 1
            ? `<div class="ajeito-hud-multi-banner"><span>${this.allSelectedElements.length} itens selecionados · Primário: ${escapeHtml(primaryFrame.componentName)}${this.activeElement?.id ? ` #${escapeHtml(this.activeElement.id)}` : ''}. Estilos editam o conjunto. Texto, dimensões e alcance editam o primário. Estado escolhe a variante dos estilos do conjunto.</span></div>`
            : ''
        }

        <!-- Abas: Design | Código -->
        <div class="ajeito-hud-tabs" role="tablist" aria-label="Painel">
          ${(['design', 'dev'] as const).map((tab) => `<button type="button" role="tab" id="ajeito-hud-tab-${tab}" aria-controls="ajeito-hud-panel-${tab}" tabindex="${this.currentTab === tab ? 0 : -1}" class="ajeito-hud-tab ${this.currentTab === tab ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === tab}" data-hud-tab="${tab}">${tab === 'design' ? 'Design' : 'Código'}</button>`).join('')}
        </div>

        <!-- Trilha única (React quando existir; senão DOM) + saltos pai/filho -->
        <div class="ajeito-breadcrumbs-section">
          ${
            hasReactHierarchy
              ? `<nav class="ajeito-breadcrumbs-trail ajeito-breadcrumbs-trail--react" aria-label="Componentes React" title="Componentes React">${reactBreadcrumbsHtml}</nav>`
              : `<nav class="ajeito-breadcrumbs-trail" aria-label="Hierarquia DOM" title="Hierarquia DOM">${breadcrumbsHtml}</nav>`
          }
          <div class="ajeito-breadcrumbs-actions">
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-parent" aria-label="Selecionar pai (Shift+Enter)" title="Selecionar pai (Shift+Enter)">${AjeitoIcons.arrowUp(14)}</button>
            <button type="button" class="ajeito-icon-btn" id="ajeito-jump-child" aria-label="Selecionar filho (Enter)" title="Selecionar filho (Enter)">${AjeitoIcons.arrowDown(14)}</button>
          </div>
        </div>
      </div>`;
}
