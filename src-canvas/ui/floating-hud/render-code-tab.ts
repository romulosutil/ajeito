/**
 * Ajeito — Floating HUD: aba Código
 * Template HTML da aba Código (Dev Mode).
 */

import { AjeitoIcons } from '../icons';
import { escapeHtml, scrollRegionAttrs } from './hud-helpers';
import type { HudViewModel } from './view-model';
import type { FloatingHUD } from '../floating-hud';

/** Aba Código: diff do JSX, classes Tailwind / regra CSS Module, arquivo, seletor, ambiente e props. */
export function renderHudCodeTab(this: FloatingHUD, v: HudViewModel): string {
  const {
    record, primaryFrame, compiledTailwindClasses, cssModFileName, jsxDiffResult, cssModHtml, propsCount,
    frameLine,
  } = v;
  return `
      <!-- ================= ABA CÓDIGO ================= -->
      <div class="ajeito-devmode-container">
        <div class="ajeito-devmode-tabs" role="group" aria-label="Formato">
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'tailwind' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'tailwind' ? 'true' : 'false'}" data-dev-format="tailwind">Tailwind</button>
          <button type="button" class="ajeito-devmode-tab-btn ${this.devModeFormat === 'css-modules' ? 'ajeito-devmode-tab-btn--active' : ''}" aria-pressed="${this.devModeFormat === 'css-modules' ? 'true' : 'false'}" data-dev-format="css-modules">CSS Modules</button>
        </div>

        <!-- Diff do JSX ao vivo -->
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Diff do JSX <span class="ajeito-live-badge" title="Atualiza a cada alteração"><span class="ajeito-live-dot" aria-hidden="true"></span>ao vivo</span></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-jsx" aria-label="Copiar JSX" title="Copiar JSX">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container ajeito-scroll-region" id="ajeito-jsx-diff-preview" ${scrollRegionAttrs({ ariaLabel: 'Diff do JSX' })}>
            ${jsxDiffResult.formattedHtml}
          </div>
        </div>

        ${
          this.devModeFormat === 'tailwind'
            ? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Classes Tailwind</span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-tw" aria-label="Copiar classes" title="Copiar classes">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet${compiledTailwindClasses.length > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-tw-classes-preview">${compiledTailwindClasses.length > 0 ? escapeHtml(compiledTailwindClasses.join(' ')) : '/* Nenhuma classe alterada */'}</div>
        </div>
        `
            : `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Regra CSS Module <code class="ajeito-code-block-sub" title="${escapeHtml(cssModFileName)}">${escapeHtml(cssModFileName)}</code></span>
            <button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-cssmodule" aria-label="Copiar CSS" title="Copiar CSS">${AjeitoIcons.copy(12)}</button>
          </div>
          <div class="ajeito-code-snippet ajeito-diff-container ajeito-scroll-region" id="ajeito-cssmodule-preview" ${scrollRegionAttrs({ ariaLabel: 'Regra CSS Module' })}>
            ${cssModHtml}
          </div>
        </div>
        <!-- Compatibilidade com seletores Tailwind existentes -->
        <div id="ajeito-tw-classes-preview" hidden>${escapeHtml(compiledTailwindClasses.join(' '))}</div>
        <button type="button" id="ajeito-copy-tw" hidden tabindex="-1" aria-hidden="true"></button>
        `
        }

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Arquivo</span>
          </div>
          <div class="ajeito-code-snippet">
            ${
              this.devModeFormat === 'css-modules'
                ? `${escapeHtml(primaryFrame.fileName || 'Component.tsx')} <span class="ajeito-code-arrow" aria-hidden="true">${AjeitoIcons.arrowRight(10)}</span> ${escapeHtml(cssModFileName)}`
                : escapeHtml(primaryFrame.fileName ? `${primaryFrame.fileName}${frameLine}` : 'Layout / HTML estático')
            }
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Seletor</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--muted">${escapeHtml(record.selectorPath || '')}</div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Ambiente & Renderização</span>
          </div>
          <div class="ajeito-code-snippet ajeito-code-env">
            <span class="ajeito-code-env-kind">${primaryFrame.isServerComponent ? `${AjeitoIcons.zap(12)} Server Component (RSC)` : `${AjeitoIcons.mousePointer(12)} Client Component`}</span>
            ${primaryFrame.rscReason ? `<span class="ajeito-code-env-reason">Origem: ${escapeHtml(primaryFrame.rscReason)}</span>` : ''}
          </div>
        </div>

        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Props do Componente <span class="ajeito-code-block-count">${propsCount}</span></span>
            ${propsCount > 0 ? `<button type="button" class="ajeito-icon-btn ajeito-copy-btn" id="ajeito-copy-props" aria-label="Copiar props" title="Copiar props (JSON)">${AjeitoIcons.copy(12)}</button>` : ''}
          </div>
          <div class="ajeito-code-snippet ajeito-code-snippet--scroll ajeito-scroll-region${propsCount > 0 ? '' : ' ajeito-code-snippet--empty'}" id="ajeito-props-snippet" ${scrollRegionAttrs({ ariaLabel: 'Props do Componente' })}>${propsCount > 0 ? escapeHtml(JSON.stringify(primaryFrame.props, null, 2)) : '/* Nenhuma prop capturada */'}</div>
        </div>

        ${
          record.layoutAction
            ? `
        <div class="ajeito-code-block">
          <div class="ajeito-code-block-header">
            <span class="ajeito-code-block-title">Reordenação <span class="ajeito-code-block-count">${record.layoutAction.isMapList ? '.map()' : 'posição no pai'}</span></span>
          </div>
          <div class="ajeito-code-snippet">${
            record.layoutAction.isMapList
              ? escapeHtml(`// Item #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1} no array do .map()${record.layoutAction.itemKey ? ` (key: "${record.layoutAction.itemKey}")` : ''}`)
              : escapeHtml(`// Nó JSX: posição #${record.layoutAction.previousIndex + 1} → #${record.layoutAction.newIndex + 1}`)
          }</div>
        </div>
        `
            : ''
        }
      </div>
      `;
}
