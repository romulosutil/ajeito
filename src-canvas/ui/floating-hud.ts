/**
 * Ajeito — Floating HUD (Inspector Visual estilo Figma UI3 / Linear Dark)
 * Exibe os controles contextuais ao lado do elemento selecionado:
 * 1. Abas de Modo: `Design` vs `Dev Mode`
 * 2. Trilha de Navegação Hierárquica (Breadcrumbs DOM: `ul > li > div.card > a`)
 * 3. Seletor de Escopo de Aplicação (`Só na Tela`, `Comp. Base`, `DS + Docs`)
 * 4. Seletor de Escopo de Lista (`Todos os itens` vs `Só este item`)
 * 5. CASCATA CSS: Estados e Comportamentos (`Padrão`, `Hover`, `Foco`, `Aberto`)
 *    + Ação explícita `+ Adicionar Foco (Borda / Ring)` para novos comportamentos
 * 6. Swatches de Cor Profissionais com Hex em fonte monoespaçada + EyeDropper + WCAG 2.1 ao vivo
 * 7. Scrubber Inputs Estilo Figma (arraste horizontal no label P, R, G, S com snap 4pt/8pt e Shift livre)
 * 8. Edição de texto inline ao dar duplo clique
 */

import type {
  InteractiveStateTarget,
  ListContextInfo,
  ListScopeMode,
  TargetScopeMode,
} from '../types/schema';
import { EventShield } from '../core/event-shield';
import { SelectionEngine } from '../core/selection-engine';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

export class FloatingHUD {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private shield: EventShield;
  private onUpdateOverlay: () => void;
  private onSelectElement?: (el: HTMLElement) => void;

  private hudEl: HTMLElement;
  private activeElement: HTMLElement | null = null;
  private userDraggedPosition: { x: number; y: number } | null = null;
  private currentTab: 'design' | 'dev' = 'design';

  constructor(
    uiLayer: HTMLElement,
    store: SessionStore,
    shield: EventShield,
    onUpdateOverlay: () => void,
    onSelectElement?: (el: HTMLElement) => void
  ) {
    this.uiLayer = uiLayer;
    this.store = store;
    this.shield = shield;
    this.onUpdateOverlay = onUpdateOverlay;
    this.onSelectElement = onSelectElement;

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'ajeito-hud';
    this.hudEl.style.display = 'none';
    this.hudEl.style.flexDirection = 'column';
    this.uiLayer.appendChild(this.hudEl);
  }

  public showForElement(el: HTMLElement | null, listContext: ListContextInfo | null = null): void {
    this.activeElement = el;
    if (!el) {
      this.hudEl.style.display = 'none';
      return;
    }

    this.store.ensureRecord(el, listContext);
    this.hudEl.style.display = 'flex';
    this.hudEl.style.flexDirection = 'column';
    this.renderContent();
    this.positionNearElement(el);
  }

  public refresh(): void {
    if (!this.activeElement) return;
    this.renderContent();
  }

  /**
   * Ativa edição de texto inline (`contentEditable`) ao dar duplo clique em um elemento de texto/botão.
   */
  public enableInlineTextEdit(el: HTMLElement): void {
    const originalText = el.textContent || '';
    this.shield.setInlineEditingText(true);
    el.contentEditable = 'true';
    el.focus();

    // Seleciona o texto para facilitar a digitação
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    const finishEdit = () => {
      el.contentEditable = 'false';
      this.shield.setInlineEditingText(false);
      const updatedText = el.textContent || '';
      this.store.recordTextChange(el, originalText, updatedText);
      this.onUpdateOverlay();
      el.removeEventListener('blur', finishEdit);
      el.removeEventListener('keydown', onKey);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        el.blur();
      } else if (e.key === 'Escape') {
        el.textContent = originalText;
        el.blur();
      }
    };

    el.addEventListener('blur', finishEdit);
    el.addEventListener('keydown', onKey);
  }

  private positionNearElement(el: HTMLElement): void {
    if (this.userDraggedPosition) {
      this.hudEl.style.left = `${this.userDraggedPosition.x}px`;
      this.hudEl.style.top = `${this.userDraggedPosition.y}px`;
      return;
    }

    const rect = el.getBoundingClientRect();
    const hudWidth = 320;
    const hudHeight = 380;
    const margin = 14;

    // Tenta posicionar à direita do elemento; se não couber, posiciona à esquerda ou abaixo
    let left = rect.right + margin;
    if (left + hudWidth > window.innerWidth - 12) {
      left = rect.left - hudWidth - margin;
    }
    if (left < 12) {
      left = Math.min(window.innerWidth - hudWidth - 12, Math.max(12, rect.left));
    }

    let top = Math.max(64, Math.min(rect.top, window.innerHeight - hudHeight - 16));

    this.hudEl.style.left = `${Math.round(left)}px`;
    this.hudEl.style.top = `${Math.round(top)}px`;
  }

  private renderContent(): void {
    const el = this.activeElement;
    if (!el) return;

    const record = this.store.ensureRecord(el);
    const primaryFrame = record.componentStack[0] || {
      componentName: `<${record.tagName}>`,
      atomicRole: 'atom',
      fileName: null,
    };
    const activeTarget = record.behaviorContext.activeStateTarget || 'default';

    // Borda temática por escopo no HUD
    this.hudEl.dataset.scope = record.targetScope;

    // Lê estilos efetivos com base na cascata CSS (Base -> Pseudo-classes/Estados)
    const bgStyle = this.store.getEffectiveStyle(el, 'backgroundColor', activeTarget);
    const fgStyle = this.store.getEffectiveStyle(el, 'color', activeTarget);
    const weightStyle = this.store.getEffectiveStyle(el, 'fontWeight', activeTarget);
    const sizeStyle = this.store.getEffectiveStyle(el, 'fontSize', activeTarget);
    const borderWidthStyle = this.store.getEffectiveStyle(el, 'borderWidth', activeTarget);
    const borderColorStyle = this.store.getEffectiveStyle(el, 'borderColor', activeTarget);
    const radiusStyle = this.store.getEffectiveStyle(el, 'borderRadius', activeTarget);
    const paddingStyle = this.store.getEffectiveStyle(el, 'paddingTop', activeTarget);
    const gapStyle = this.store.getEffectiveStyle(el, 'gap', activeTarget);

    const bgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(bgStyle.value, true) || [255, 255, 255])
    );
    const fgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(fgStyle.value) || [15, 23, 42])
    );
    const borderHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(borderColorStyle.value, true) || [203, 213, 225])
    );

    const contrast = SessionStore.computeElementContrast(el, fgHex, bgHex);
    const wcagPass = contrast.wcagLevel !== 'FAIL';
    const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
    const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);

    const currentPadding = Math.round(parseFloat(paddingStyle.value || '0'));
    const currentRadius = Math.round(parseFloat(radiusStyle.value || '0'));
    const currentGap = Math.round(parseFloat(gapStyle.value || '0')) || 0;
    const currentFontSize = Math.round(parseFloat(sizeStyle.value || '16'));
    const currentFontWeight = weightStyle.value ? weightStyle.value.toString().toLowerCase() : '400';
    const currentBorderWidth = Math.round(parseFloat(borderWidthStyle.value || '0'));

    // Detecção de Breakpoint para responsividade na cascata
    const winW = window.innerWidth;
    const bpName =
      winW < 640
        ? 'Mobile (xs)'
        : winW < 768
          ? 'sm (<768px)'
          : winW < 1024
            ? 'md (Tablet)'
            : winW < 1280
              ? 'lg (Desktop)'
              : 'xl (Wide)';

    // Helpers de status de herança vs sobrescrita para a cascata
    const renderInheritanceBadge = (isOverridden: boolean, revertKey: string) => {
      if (activeTarget === 'default') {
        return '<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited">Base</span>';
      }
      if (isOverridden) {
        return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--overridden">Sobrescrito em :${activeTarget}</span> <button class="ajeito-revert-btn" data-revert="${revertKey}" title="Voltar a herdar o valor da base">↩ Herdar</button>`;
      }
      return `<span class="ajeito-inheritance-tag ajeito-inheritance-tag--inherited" title="Herdado do estado padrão (Base)">Herdado da Base</span>`;
    };

    const colorsStatusHtml = renderInheritanceBadge(!bgStyle.isInherited || !fgStyle.isInherited, 'colors');
    const typoStatusHtml = renderInheritanceBadge(!weightStyle.isInherited || !sizeStyle.isInherited, 'typography');
    const borderStatusHtml = renderInheritanceBadge(!borderWidthStyle.isInherited || !borderColorStyle.isInherited || !radiusStyle.isInherited, 'borders');
    const spacingStatusHtml = renderInheritanceBadge(!paddingStyle.isInherited || !gapStyle.isInherited, 'spacing');

    // Trilha hierárquica (Breadcrumbs DOM)
    const hierarchy = SelectionEngine.getElementHierarchy(el, 5);
    const breadcrumbsHtml = hierarchy
      .slice()
      .reverse()
      .map((ancestor) => {
        const isCurrent = ancestor === el;
        const tag = ancestor.tagName.toLowerCase();
        const firstCls = ancestor.classList[0] ? `.${ancestor.classList[0]}` : '';
        const name = `${tag}${firstCls}`;
        const cls = isCurrent ? 'ajeito-crumb-pill ajeito-crumb-pill--current' : 'ajeito-crumb-pill';
        return `<button class="${cls}" data-ancestor-idx="${hierarchy.indexOf(ancestor)}" title="Selecionar <${tag}>">${name}</button>`;
      })
      .join('<span style="color:#64748b;font-size:10px;">›</span>');

    // Verifica se elemento possui estado de foco
    const hasFocusState =
      record.behaviorContext.detectedStates.includes('focus') ||
      record.behaviorContext.detectedStates.includes('focus-visible') ||
      (record.cascadeDiffs && record.cascadeDiffs.focus && Object.keys(record.cascadeDiffs.focus).length > 0);

    // Lista de classes do Tailwind compiladas para o Dev Mode
    const compiledTailwindClasses: string[] = [];
    if (record.cascadeDiffs) {
      for (const [st, branch] of Object.entries(record.cascadeDiffs)) {
        if (!branch) continue;
        for (const diff of Object.values(branch)) {
          if (diff?.tailwindIntent) {
            compiledTailwindClasses.push(diff.tailwindIntent);
          }
        }
      }
    }

    this.hudEl.innerHTML = `
      <!-- Cabeçalho Arrastável com Ícones SVG -->
      <div class="ajeito-hud-header" id="ajeito-hud-drag">
        <div class="ajeito-hud-title">
          <span class="ajeito-role-pill ajeito-role-pill--${primaryFrame.atomicRole}">${primaryFrame.atomicRole}</span>
          <span style="font-weight:700;">${primaryFrame.componentName}</span>
          <span style="color:#64748b;font-weight:400;font-size:11px;">${primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() : `<${record.tagName}>`}</span>
        </div>
        <button class="ajeito-chip-btn" id="ajeito-hud-close" title="Fechar (Esc)">${AjeitoIcons.x(13)}</button>
      </div>

      <!-- Abas de Modo: Design vs Dev Mode -->
      <div class="ajeito-hud-tabs">
        <button class="ajeito-hud-tab ${this.currentTab === 'design' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="design">
          ${AjeitoIcons.sliders(12)} Design
        </button>
        <button class="ajeito-hud-tab ${this.currentTab === 'dev' ? 'ajeito-hud-tab--active' : ''}" data-hud-tab="dev">
          ${AjeitoIcons.code(12)} Dev Mode
        </button>
      </div>

      <!-- Trilha de Navegação Ancestral (Breadcrumbs) -->
      <div class="ajeito-breadcrumbs-trail">
        <span style="font-size:10px;color:#64748b;margin-right:2px;">DOM:</span>
        ${breadcrumbsHtml}
      </div>

      ${
        this.currentTab === 'dev'
          ? `
      <!-- ================= DEV MODE ================= -->
      <div class="ajeito-devmode-container">
        <div class="ajeito-section-label">
          <span>Classes Tailwind Geradas</span>
          <button class="ajeito-chip-btn" id="ajeito-copy-tw" title="Copiar classes">${AjeitoIcons.copy(11)} Copiar</button>
        </div>
        <div class="ajeito-code-snippet" id="ajeito-tw-classes-preview">
          ${compiledTailwindClasses.length > 0 ? compiledTailwindClasses.join(' ') : '/* Nenhuma classe utilitária alterada ainda */'}
        </div>

        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Arquivo de Origem</span>
        </div>
        <div class="ajeito-code-snippet" style="color:#a78bfa;">
          ${primaryFrame.fileName || 'Layout / HTML Estático'}
        </div>

        <div class="ajeito-section-label" style="margin-top:6px;">
          <span>Seletor Determinístico</span>
        </div>
        <div class="ajeito-code-snippet" style="color:#94a3b8;font-size:9px;">
          ${record.selectorPath}
        </div>
      </div>
      `
          : `
      <!-- ================= DESIGN MODE ================= -->

      <!-- 1. Seletor de Escopo de Aplicação (Tela vs Componente Base vs DESIGN.md) -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Onde aplicar a mudança?</span>
        </div>
        <div class="ajeito-segmented">
          <button class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" data-scope="instance-only" title="Aplica override apenas nesta tela/página">
            ${AjeitoIcons.mapPin(11)} Só na Tela
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" data-scope="component-definition" title="Edita o arquivo base do Átomo/Molécula para todo o app">
            ${AjeitoIcons.component(11)} Comp. Base
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" data-scope="design-system-and-docs" title="Atualiza Componente, Tokens CSS e documenta no DESIGN.md">
            ${AjeitoIcons.bookOpen(11)} DS + Docs
          </button>
        </div>
      </div>

      <!-- 2. Seletor de Lista (.map) se detectado -->
      ${
        record.listContext.isLikelyListItem
          ? `
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Item de Lista (${record.listContext.siblingCount} irmãos)</span>
        </div>
        <div class="ajeito-segmented" style="grid-template-columns: 1fr 1fr;">
          <button class="ajeito-seg-btn ${record.listContext.listScope === 'all-items' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="all-items">
            ${AjeitoIcons.layers(11)} Todos (${record.listContext.siblingCount})
          </button>
          <button class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="single-item">
            1️⃣ Só item #${record.listContext.itemIndex + 1}
          </button>
        </div>
      </div>
      `
          : ''
      }

      <!-- 3. CASCATA CSS: Comportamentos & Estados -->
      <div class="ajeito-section ajeito-section--behaviors">
        <div class="ajeito-section-label">
          <div class="ajeito-cascade-breadcrumb">
            <span>Cascata: ${activeTarget === 'default' ? 'Base (Padrão)' : `Base ➔ :${activeTarget}`}</span>
          </div>
          <span class="ajeito-behavior-status-badge">
            ${
              record.behaviorContext.detectedStates.length > 0
                ? record.behaviorContext.detectedStates[0]
                : record.behaviorContext.isInteractive
                  ? 'Interativo'
                  : 'CSS Cascade'
            }
          </span>
        </div>

        ${
          record.behaviorContext.types.length > 0 || record.behaviorContext.eventHandlers.length > 0
            ? `
        <div class="ajeito-behavior-chips">
          ${record.behaviorContext.types
            .map((t) => {
              const iconsMap: Record<string, string> = {
                clickable: `${AjeitoIcons.mousePointer(10)} Click`,
                hoverable: `${AjeitoIcons.sparkles(10)} Hover`,
                focusable: `${AjeitoIcons.focus(10)} Foco`,
                toggleable: `${AjeitoIcons.rotateCcw(10)} Toggle`,
                collapsible: `${AjeitoIcons.layers(10)} Expansível`,
                stateful: `${AjeitoIcons.activity(10)} State`,
                'form-control': `${AjeitoIcons.sliders(10)} Form`,
                animated: `${AjeitoIcons.zap(10)} Motion`,
              };
              return `<span class="ajeito-behavior-chip ajeito-behavior-chip--${t}">${iconsMap[t] || t}</span>`;
            })
            .join('')}
          ${record.behaviorContext.eventHandlers
            .slice(0, 3)
            .map((h) => `<span class="ajeito-behavior-chip ajeito-behavior-chip--handler">${h}</span>`)
            .join('')}
        </div>
        `
            : ''
        }

        <!-- Seletor de Nível da Cascata (Modificar Estado Alvo) -->
        <div class="ajeito-state-selector-label">
          <span>Modificar Estado:</span>
          ${
            activeTarget !== 'default'
              ? `<span style="color:#60a5fa;font-weight:700;">:${activeTarget.toUpperCase()}</span>`
              : '<span style="color:#94a3b8;">BASE</span>'
          }
        </div>
        <div class="ajeito-segmented ajeito-segmented--states">
          <button class="ajeito-seg-btn ${activeTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" data-state-target="default" title="Edita classes base/padrão">
            Padrão
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" data-state-target="hover" title="Edita variante hover:*">
            Hover
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" data-state-target="focus" title="Edita variante focus:* / focus-visible:*">
            Foco
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado ativo/aberto (data-[state=open] / active:*)">
            Aberto
          </button>
        </div>

        <!-- Se o componente não possui foco configurado, oferece adicionar comportamento -->
        ${
          !hasFocusState
            ? `
        <button class="ajeito-btn-add-focus" id="ajeito-action-add-focus" title="Adiciona estado de foco acessível (:focus / :focus-visible) com anel/borda">
          ${AjeitoIcons.plus(12)} Adicionar Estado de Foco (Borda / Ring)
        </button>
        `
            : ''
        }

        <!-- Barra de Contexto: Responsividade & Usabilidade subordinadas ao estado -->
        <div class="ajeito-cascade-context-bar">
          <span title="Breakpoint de tela ativo na cascata">${bpName} (${winW}px)</span>
          <span class="ajeito-wcag-badge ${wcagClass}" title="Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex}) no estado ${activeTarget}">
            ${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}
          </span>
        </div>

        ${
          record.behaviorContext.cssImpactNotes.length > 0
            ? `
        <div class="ajeito-behavior-warning" title="${record.behaviorContext.cssImpactNotes.join('\n')}">
          💡 <strong>Impacto CSS:</strong> ${record.behaviorContext.cssImpactNotes[0]}
        </div>
        `
            : ''
        }

        <!-- PROPRIEDADES SUBORDINADAS À CASCATA -->

        <!-- A. CORES (Fundo & Texto) -->
        <div class="ajeito-cascade-subhead">
          <span>${AjeitoIcons.palette(12)} Cores (${activeTarget === 'default' ? 'Base' : `:${activeTarget}`})</span>
          <div>${colorsStatusHtml}</div>
        </div>
        <div class="ajeito-row">
          <div class="ajeito-color-chip" id="ajeito-chip-bg" title="Cor de Fundo (backgroundColor)">
            <div class="ajeito-swatch-preview" style="background:${bgHex};"></div>
            <span class="ajeito-swatch-hex">${bgHex.toUpperCase()}</span>
            <span class="ajeito-swatch-label">Fundo</span>
            <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgHex}" />
          </div>
          <div class="ajeito-color-chip" id="ajeito-chip-fg" title="Cor do Texto (color)">
            <div class="ajeito-swatch-preview" style="background:${fgHex};"></div>
            <span class="ajeito-swatch-hex">${fgHex.toUpperCase()}</span>
            <span class="ajeito-swatch-label">Texto</span>
            <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" />
          </div>
          ${
            'EyeDropper' in window
              ? `<button class="ajeito-chip-btn" id="ajeito-eyedropper" title="Capturar cor da tela (EyeDropper)">${AjeitoIcons.pipette(13)}</button>`
              : ''
          }
        </div>

        <!-- B. TIPOGRAFIA: PESO & TAMANHO -->
        <div class="ajeito-cascade-subhead">
          <span>Tipografia</span>
          <div>${typoStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Peso da Fonte -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <span style="font-size:10px;color:#94a3b8;width:34px;">Peso:</span>
            <div class="ajeito-preset-chips">
              ${[
                { val: '400', label: 'Regular' },
                { val: '500', label: 'Médio' },
                { val: '600', label: 'Semi' },
                { val: '700', label: 'Bold' },
              ]
                .map(
                  (w) =>
                    `<button class="ajeito-chip-btn ${currentFontWeight === w.val ? 'ajeito-chip-btn--active' : ''}" data-prop="fontWeight" data-val="${w.val}" title="Font Weight ${w.label}">${w.label}</button>`
                )
                .join('')}
            </div>
          </div>
          <!-- Tamanho da Fonte com Scrubber -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <span style="font-size:10px;color:#94a3b8;width:34px;">Tam:</span>
            <div class="ajeito-preset-chips">
              ${[12, 14, 16, 18, 20, 24]
                .map(
                  (s) =>
                    `<button class="ajeito-chip-btn ${currentFontSize === s ? 'ajeito-chip-btn--active' : ''}" data-prop="fontSize" data-val="${s}px" title="${s}px">${s}</button>`
                )
                .join('')}
            </div>
            <div class="ajeito-scrubber-field" id="ajeito-scrubber-font-size">
              <span class="ajeito-scrubber-label" title="Arraste para ajustar tamanho">S</span>
              <input type="number" class="ajeito-num-input" id="ajeito-input-font-size" value="${currentFontSize}" title="Tamanho da fonte em px" />
              <span class="ajeito-scrubber-unit">px</span>
            </div>
          </div>
        </div>

        <!-- C. BORDAS & ARREDONDAMENTO -->
        <div class="ajeito-cascade-subhead">
          <span>Bordas & Raio</span>
          <div>${borderStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Espessura da Borda e Cor -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <span style="font-size:10px;color:#94a3b8;width:34px;">Borda:</span>
            <div class="ajeito-preset-chips">
              ${[0, 1, 2, 4]
                .map(
                  (bw) =>
                    `<button class="ajeito-chip-btn ${currentBorderWidth === bw ? 'ajeito-chip-btn--active' : ''}" data-prop="borderWidth" data-val="${bw}px" title="Borda ${bw}px">${bw === 0 ? '0' : bw + 'px'}</button>`
                )
                .join('')}
            </div>
            <div class="ajeito-color-chip" id="ajeito-chip-border" style="flex:0 0 auto;padding:2px 6px;" title="Cor da Borda">
              <div class="ajeito-swatch-preview" style="background:${borderHex};width:14px;height:14px;"></div>
              <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" />
            </div>
          </div>
          <!-- Raio (Border Radius) com Scrubber -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <span style="font-size:10px;color:#94a3b8;width:34px;">Raio:</span>
            <div class="ajeito-preset-chips">
              ${[0, 4, 8, 12, 16, 9999]
                .map(
                  (v) =>
                    `<button class="ajeito-chip-btn ${currentRadius === (v === 9999 ? 9999 : v) ? 'ajeito-chip-btn--active' : ''}" data-prop="borderRadius" data-val="${v}px">${v === 9999 ? 'Full' : v}</button>`
                )
                .join('')}
            </div>
            <div class="ajeito-scrubber-field" id="ajeito-scrubber-radius">
              <span class="ajeito-scrubber-label" title="Arraste para ajustar radius">R</span>
              <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Raio em px" />
              <span class="ajeito-scrubber-unit">px</span>
            </div>
          </div>
        </div>

        <!-- D. ESPAÇAMENTO & LAYOUT (Padding, Gap, Flex) -->
        <div class="ajeito-cascade-subhead">
          <span>Espaçamento & Layout</span>
          <div>${spacingStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Padding com Scrubber -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <span style="font-size:10px;color:#94a3b8;width:34px;">Pad:</span>
            <div class="ajeito-preset-chips">
              ${[0, 8, 12, 16, 24, 32]
                .map(
                  (v) =>
                    `<button class="ajeito-chip-btn ${currentPadding === v ? 'ajeito-chip-btn--active' : ''}" data-prop="padding" data-val="${v}px">${v}</button>`
                )
                .join('')}
            </div>
            <div class="ajeito-scrubber-field" id="ajeito-scrubber-padding">
              <span class="ajeito-scrubber-label" title="Arraste para ajustar padding">P</span>
              <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Padding em px" />
              <span class="ajeito-scrubber-unit">px</span>
            </div>
          </div>
          <!-- Flex & Gap com Scrubber -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <div class="ajeito-preset-chips">
              <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">${AjeitoIcons.arrowRight(11)} Row</button>
              <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">${AjeitoIcons.arrowDown(11)} Col</button>
              <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">${AjeitoIcons.alignCenter(11)} Center</button>
            </div>
            <div class="ajeito-scrubber-field" id="ajeito-scrubber-gap">
              <span class="ajeito-scrubber-label" title="Arraste para ajustar gap">G</span>
              <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
              <span class="ajeito-scrubber-unit">px</span>
            </div>
          </div>
        </div>
      </div>
      `
      }
    `;

    this.bindHUDListeners(el);
  }

  private bindHUDListeners(el: HTMLElement): void {
    const record = this.store.ensureRecord(el);

    // Fechar HUD
    this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
      this.showForElement(null);
    });

    // Alternar Abas (Design vs Dev Mode)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-hud-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.currentTab = (btn.dataset.hudTab as 'design' | 'dev') || 'design';
        this.renderContent();
      });
    });

    // Copiar classes Tailwind no Dev Mode
    this.hudEl.querySelector('#ajeito-copy-tw')?.addEventListener('click', async () => {
      const snippet = this.hudEl.querySelector('#ajeito-tw-classes-preview')?.textContent?.trim() || '';
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(snippet);
        }
      } catch {}
    });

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

    // Ação: Adicionar Estado de Foco (Borda / Ring)
    this.hudEl.querySelector('#ajeito-action-add-focus')?.addEventListener('click', () => {
      this.store.setElementStateTarget(el, 'focus');
      this.store.recordStyleChange(el, 'borderWidth', '2px', { stateTarget: 'focus' });
      this.store.recordStyleChange(el, 'borderColor', '#38bdf8', { stateTarget: 'focus' });
      this.store.recordStyleChange(el, 'borderStyle', 'solid', { stateTarget: 'focus' });
      this.renderContent();
      this.onUpdateOverlay();
    });

    // Arrastar HUD pela barra de título
    const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag') as HTMLElement | null;
    dragHeader?.addEventListener('mousedown', (e) => {
      if ((e.target as HTMLElement).closest('#ajeito-hud-close')) return;
      e.preventDefault();
      const rect = this.hudEl.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      const onMove = (moveEvt: MouseEvent) => {
        const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, moveEvt.clientX - offsetX));
        const y = Math.max(8, Math.min(window.innerHeight - rect.height - 8, moveEvt.clientY - offsetY));
        this.userDraggedPosition = { x, y };
        this.hudEl.style.left = `${x}px`;
        this.hudEl.style.top = `${y}px`;
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove, true);
        window.removeEventListener('mouseup', onUp, true);
      };
      window.addEventListener('mousemove', onMove, true);
      window.addEventListener('mouseup', onUp, true);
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
      });
    });

    // Botões de Estado Alvo (InteractiveStateTarget: default, hover, focus, active, open)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-state-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stateTarget as InteractiveStateTarget;
        this.store.setElementStateTarget(el, target);
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Função de atualização em tempo real do badge de acessibilidade WCAG
    const updateWCAGBadge = () => {
      const bgVal = bgInput?.value;
      const fgVal = fgInput?.value;
      const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
      const badge = this.hudEl.querySelector('.ajeito-wcag-badge') as HTMLElement | null;
      if (badge) {
        const wcagPass = contrast.wcagLevel !== 'FAIL';
        const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
        const wcagIcon = wcagPass ? AjeitoIcons.checkCircle2(11) : AjeitoIcons.alertTriangle(11);
        badge.className = `ajeito-wcag-badge ${wcagClass}`;
        badge.title = `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
        badge.innerHTML = `${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}`;
      }
    };

    // Pickers de Cor com Swatches
    const bgInput = this.hudEl.querySelector('#ajeito-color-bg') as HTMLInputElement | null;
    const bgChip = this.hudEl.querySelector('#ajeito-chip-bg');
    bgChip?.addEventListener('click', (e) => {
      if (e.target !== bgInput) bgInput?.click();
    });

    const handleBgColorChange = () => {
      if (!bgInput) return;
      this.store.recordStyleChange(el, 'backgroundColor', bgInput.value);
      const preview = bgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.background = bgInput.value;
      if (hexSpan) hexSpan.textContent = bgInput.value.toUpperCase();
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    bgInput?.addEventListener('input', handleBgColorChange);
    bgInput?.addEventListener('change', handleBgColorChange);

    const fgInput = this.hudEl.querySelector('#ajeito-color-fg') as HTMLInputElement | null;
    const fgChip = this.hudEl.querySelector('#ajeito-chip-fg');
    fgChip?.addEventListener('click', (e) => {
      if (e.target !== fgInput) fgInput?.click();
    });

    const handleFgColorChange = () => {
      if (!fgInput) return;
      this.store.recordStyleChange(el, 'color', fgInput.value);
      const preview = fgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      const hexSpan = fgChip?.querySelector('.ajeito-swatch-hex');
      if (preview) preview.style.background = fgInput.value;
      if (hexSpan) hexSpan.textContent = fgInput.value.toUpperCase();
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    fgInput?.addEventListener('input', handleFgColorChange);
    fgInput?.addEventListener('change', handleFgColorChange);

    // Cor da Borda (borderColor)
    const borderInput = this.hudEl.querySelector('#ajeito-color-border') as HTMLInputElement | null;
    const borderChip = this.hudEl.querySelector('#ajeito-chip-border');
    borderChip?.addEventListener('click', (e) => {
      if (e.target !== borderInput) borderInput?.click();
    });

    const handleBorderColorChange = () => {
      if (!borderInput) return;
      this.store.recordStyleChange(el, 'borderColor', borderInput.value);
      this.store.recordStyleChange(el, 'borderStyle', 'solid');
      const preview = borderChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
      if (preview) preview.style.background = borderInput.value;
      this.onUpdateOverlay();
    };
    borderInput?.addEventListener('input', handleBorderColorChange);
    borderInput?.addEventListener('change', handleBorderColorChange);

    // EyeDropper nativo do navegador
    this.hudEl.querySelector('#ajeito-eyedropper')?.addEventListener('click', async () => {
      try {
        const dropper = new (window as any).EyeDropper();
        const result = await dropper.open();
        if (result?.sRGBHex) {
          this.store.recordStyleChange(el, 'backgroundColor', result.sRGBHex, {
            exactValueRequested: true,
          });
          if (bgInput) bgInput.value = result.sRGBHex;
          const preview = bgChip?.querySelector('.ajeito-swatch-preview') as HTMLElement | null;
          const hexSpan = bgChip?.querySelector('.ajeito-swatch-hex');
          if (preview) preview.style.background = result.sRGBHex;
          if (hexSpan) hexSpan.textContent = result.sRGBHex.toUpperCase();
          updateWCAGBadge();
          this.onUpdateOverlay();
        }
      } catch {
        // Cancelado pelo usuário
      }
    });

    // Botões de Reversão de Cascata (Voltar a herdar da base)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-revert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const section = btn.dataset.revert;
        const target = record.behaviorContext.activeStateTarget;
        if (target === 'default') return;

        if (section === 'colors') {
          this.store.removeStateStyleOverride(el, 'backgroundColor', target);
          this.store.removeStateStyleOverride(el, 'color', target);
        } else if (section === 'typography') {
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
        }

        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Botões de Preset (Grid 4pt/8pt -> exactValueRequested: false)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prop = btn.dataset.prop!;
        const val = btn.dataset.val!;
        this.store.recordStyleChange(el, prop, val, {
          exactValueRequested: false,
        });
        if (prop === 'borderWidth' && val !== '0px') {
          this.store.recordStyleChange(el, 'borderStyle', 'solid');
        }
        this.renderContent();
        this.onUpdateOverlay();
      });
    });

    // Helper: Scrubber Inputs Estilo Figma (arrastar horizontal no label ou digitar)
    const bindScrubberField = (
      containerSelector: string,
      inputSelector: string,
      cssProp: string,
      gridStep: number
    ) => {
      const container = this.hudEl.querySelector(containerSelector) as HTMLElement | null;
      const input = this.hudEl.querySelector(inputSelector) as HTMLInputElement | null;
      const label = container?.querySelector('.ajeito-scrubber-label') as HTMLElement | null;
      if (!input) return;

      // Evento de digitação direta (atualiza instantaneamente em 'input' e em 'change')
      const handleInputOrChange = () => {
        const num = parseFloat(input.value);
        if (!Number.isNaN(num)) {
          this.store.recordStyleChange(el, cssProp, `${num}px`, {
            exactValueRequested: true,
          });
          this.onUpdateOverlay();
        }
      };
      input.addEventListener('input', handleInputOrChange);
      input.addEventListener('change', handleInputOrChange);

      // Micro-interação de Arraste Horizontal no Label
      label?.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const startX = e.clientX;
        const initialVal = parseFloat(input.value) || 0;
        let lastApplied = initialVal;

        const onMove = (moveEvt: MouseEvent) => {
          const dx = moveEvt.clientX - startX;
          const isExact = moveEvt.shiftKey || this.store.getDesignFidelity() === 'exact-pixel';
          const step = isExact ? 1 : gridStep;
          const rawNext = initialVal + Math.round(dx / 3) * step;
          const nextVal = Math.max(0, rawNext);

          if (nextVal !== lastApplied) {
            lastApplied = nextVal;
            input.value = String(nextVal);
            this.store.recordStyleChange(el, cssProp, `${nextVal}px`, {
              exactValueRequested: isExact,
            });
            this.onUpdateOverlay();
          }
        };

        const onUp = () => {
          window.removeEventListener('mousemove', onMove, true);
          window.removeEventListener('mouseup', onUp, true);
          this.renderContent();
        };

        window.addEventListener('mousemove', onMove, true);
        window.addEventListener('mouseup', onUp, true);
      });
    };

    bindScrubberField('#ajeito-scrubber-padding', '#ajeito-input-padding', 'padding', 4);
    bindScrubberField('#ajeito-scrubber-radius', '#ajeito-input-radius', 'borderRadius', 2);
    bindScrubberField('#ajeito-scrubber-gap', '#ajeito-input-gap', 'gap', 4);
    bindScrubberField('#ajeito-scrubber-font-size', '#ajeito-input-font-size', 'fontSize', 2);

    // Botões rápidos de Flexbox
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-flex-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.flexDir!;
        this.store.recordStyleChange(el, 'display', 'flex');
        this.store.recordStyleChange(el, 'flexDirection', dir);
        this.onUpdateOverlay();
      });
    });

    this.hudEl.querySelector('[data-flex-center]')?.addEventListener('click', () => {
      this.store.recordStyleChange(el, 'display', 'flex');
      this.store.recordStyleChange(el, 'alignItems', 'center');
      this.store.recordStyleChange(el, 'justifyContent', 'center');
      this.onUpdateOverlay();
    });
  }
}
