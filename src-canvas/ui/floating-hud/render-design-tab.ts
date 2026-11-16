/**
 * Ajeito — Floating HUD: aba Design
 * Template HTML da aba Design: contexto (escopo/lista/estado) e grupo de accordions.
 */

import { AjeitoIcons } from '../icons';
import { escapeHtml, isSingleListItem, summarizeImpactNote } from './hud-helpers';
import type { HudViewModel } from './view-model';
import { renderLayoutSection, renderColorsSection, renderTypographySection, renderBordersSection, renderAppearanceSection, renderTransitionSection } from './render-design-sections';
import type { FloatingHUD } from '../floating-hud';

/** Contexto: `Aplicar em`, `Lista` e `Estado` da cascata (+ anel de foco vazio e aviso de impacto). */
export function renderHudContextSection(this: FloatingHUD, v: HudViewModel): string {
  const {
    record, activeTarget, winW, bpName, hasFocusState, stateDot, stateTitle, statePressed, impactNotes,
  } = v;
  // Instâncias iguais na página (contadas na seleção): "Esta tela" altera todas elas,
  // exceto com "Lista → Só este", que tem precedência e restringe ao item escolhido.
  const singleItem = isSingleListItem(record);
  const instances = !singleItem && record.pageInstances && record.pageInstances.count > 1 ? record.pageInstances.count : 0;
  const instanceTitle = singleItem
    ? 'Altera só este item nesta página'
    : instances
      ? `Altera as ${instances} instâncias iguais nesta página`
      : 'Altera só nesta página';
  const instanceLabel = instances ? `Esta tela · ${instances}` : 'Esta tela';
  return `<!-- A. Contexto: onde aplicar, lista e estado da cascata -->
      <div class="ajeito-section ajeito-section--behaviors ajeito-hud-context">
        <div class="ajeito-context-group">
          <span class="ajeito-context-label">Aplicar em</span>
          <div class="ajeito-segmented ajeito-hud-scope" role="group" aria-label="Aplicar em">
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'instance-only' ? 'true' : 'false'}" data-scope="instance-only" title="${instanceTitle}">${instanceLabel}</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'component-definition' ? 'true' : 'false'}" data-scope="component-definition" title="Altera o componente em todo o produto (inclui esta tela)">Componente</button>
            <button type="button" class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.targetScope === 'design-system-and-docs' ? 'true' : 'false'}" data-scope="design-system-and-docs" title="Altera tokens, componente e esta tela, e atualiza o DESIGN.md">Design system</button>
          </div>
        </div>

        ${
          record.listContext.isLikelyListItem
            ? `
        <div class="ajeito-context-group">
          <span class="ajeito-context-label">Lista</span>
          <div class="ajeito-segmented ajeito-segmented--2" role="group" aria-label="Lista">
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'all-items' ? 'true' : 'false'}" data-list-scope="all-items" title="Aplica nos ${record.listContext.siblingCount} itens da lista">Todos (${record.listContext.siblingCount})</button>
            <button type="button" class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${record.listContext.listScope === 'single-item' ? 'true' : 'false'}" data-list-scope="single-item" title="Só o item #${record.listContext.itemIndex + 1}">Só este</button>
          </div>
        </div>
        `
            : ''
        }

        <div class="ajeito-context-group" title="Cascata: ${activeTarget === 'default' ? 'Padrão' : `Padrão → :${activeTarget}`}">
          <div class="ajeito-context-label-row">
            <span class="ajeito-context-label">Estado</span>
            <span class="ajeito-badge ajeito-badge--mono ajeito-bp-chip" title="Breakpoint ativo">${bpName} · ${winW}</span>
          </div>
          <div class="ajeito-segmented ajeito-segmented--states ajeito-behavior-chips" role="group" aria-label="Estado">
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('default')}" data-state-target="default" title="Estilo base">Padrão</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('hover')}" data-state-target="hover" title="${stateTitle('Variante hover:', 'hover')}">Hover${stateDot('hover')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('focus')}" data-state-target="focus" title="${stateTitle('Variante focus: / focus-visible:', 'focus')}">Foco${stateDot('focus')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'disabled' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('disabled')}" data-state-target="disabled" title="${stateTitle('Variante disabled:', 'disabled')}">Desativado${stateDot('disabled')}</button>
            <button type="button" class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" aria-pressed="${statePressed('open')}" data-state-target="open" title="${stateTitle('Aberto / ativo (data-[state=open], active:)', 'open')}">Aberto${stateDot('open')}</button>
          </div>
        </div>

        ${
          activeTarget === 'focus' && !hasFocusState
            ? `
        <div class="ajeito-empty-row">
          <span>Sem estilo de foco.</span>
          <button type="button" class="ajeito-btn ajeito-btn--ghost" id="ajeito-action-add-focus" title="Adicionar Estado de Foco (anel acessível)">${AjeitoIcons.plus(12)}Adicionar anel</button>
        </div>
        `
            : ''
        }

        ${
          impactNotes.length > 0
            ? `
        <div class="ajeito-behavior-warning" title="${escapeHtml(impactNotes.join('\n'))}">
          <span class="ajeito-behavior-warning-icon" aria-hidden="true">${AjeitoIcons.alertTriangle(12)}</span>
          <span class="ajeito-behavior-warning-text">${escapeHtml(summarizeImpactNote(impactNotes[0]))}</span>
          ${impactNotes.length > 1 ? `<span class="ajeito-behavior-warning-more">+${impactNotes.length - 1}</span>` : ''}
        </div>
        `
            : ''
        }
      </div>`;
}

/** Grupo de accordions de propriedades subordinadas à cascata. */
export function renderHudAccordions(this: FloatingHUD, v: HudViewModel): string {
  return `<!-- B. Propriedades subordinadas à cascata (accordions) -->
      <div class="ajeito-accordion-group">
        <!-- 1. Layout -->
        ${renderLayoutSection.call(this, v)}

        <!-- 2. Cor -->
        ${renderColorsSection.call(this, v)}

        <!-- 3. Texto -->
        ${renderTypographySection.call(this, v)}

        <!-- 4. Borda -->
        ${renderBordersSection.call(this, v)}

        <!-- 5. Aparência -->
        ${renderAppearanceSection.call(this, v)}

        <!-- 6. Transição -->
        ${renderTransitionSection.call(this, v)}
      </div>`;
}

/** Aba Design: contexto da cascata + accordions de propriedades. */
export function renderHudDesignTab(this: FloatingHUD, v: HudViewModel): string {
  return `
      <!-- ================= ABA DESIGN ================= -->

      ${renderHudContextSection.call(this, v)}

      ${renderHudAccordions.call(this, v)}
      `;
}
