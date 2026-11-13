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

  const v = buildHudViewModel.call(this, el);
  const { reopenMenuKey } = v;

  this.hudEl.innerHTML = `${renderHudHeader.call(this, v)}

      <div class="ajeito-hud-body">
      ${this.currentTab === 'dev' ? renderHudCodeTab.call(this, v) : renderHudDesignTab.call(this, v)}
      </div>
      ${SessionStore.generateTailwindColorDatalistHtml('ajeito-tailwind-palette')}
    `;

  bindHUDListeners.call(this, el);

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
          <button type="button" class="ajeito-icon-btn" id="ajeito-hud-close" aria-label="Fechar (Esc)" title="Fechar (Esc)">${AjeitoIcons.x(14)}</button>
        </div>

        ${
          this.allSelectedElements.length > 1
            ? `<div class="ajeito-hud-multi-banner">${AjeitoIcons.layers(12)}<span>${this.allSelectedElements.length} itens selecionados</span></div>`
            : ''
        }

        <!-- Abas: Design | Código -->
        <div class="ajeito-hud-tabs" role="tablist" aria-label="Painel">
          <button type="button" role="tab" class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === 'design' ? 'true' : 'false'}" data-hud-tab="design">Design</button>
          <button type="button" role="tab" class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" aria-selected="${this.currentTab === 'dev' ? 'true' : 'false'}" data-hud-tab="dev">Código</button>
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
