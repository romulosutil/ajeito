/**
 * Ajeito — Floating HUD (Inspector Visual estilo Figma/Linear)
 * Exibe os controles contextuais ao lado do elemento selecionado:
 * 1. Seletor de Escopo de Aplicação (`📍 Só nesta tela`, `🧩 Componente Base`, `🎨 DS + DESIGN.md`)
 * 2. Seletor de Escopo de Lista (`Todos os itens (N)` vs `Só este item (#X)`)
 * 3. Color Pickers (Fundo, Texto, Borda) + EyeDropper + Pílula de Contraste WCAG 2.1 ao vivo
 * 4. Espaçamento (Padding / Gap) e Border Radius com Presets do Grid 4pt/8pt + Input Numérico Livre
 *    (digitar qualquer número como `13px` marca automaticamente `exactValueRequested: true`).
 * 5. Edição de texto inline ao dar duplo clique.
 */

import type {
  InteractiveStateTarget,
  ListContextInfo,
  ListScopeMode,
  TargetScopeMode,
} from '../types/schema';
import { EventShield } from '../core/event-shield';
import { SessionStore } from '../core/session-store';

export class FloatingHUD {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private shield: EventShield;
  private onUpdateOverlay: () => void;

  private hudEl: HTMLElement;
  private activeElement: HTMLElement | null = null;
  private userDraggedPosition: { x: number; y: number } | null = null;

  constructor(
    uiLayer: HTMLElement,
    store: SessionStore,
    shield: EventShield,
    onUpdateOverlay: () => void
  ) {
    this.uiLayer = uiLayer;
    this.store = store;
    this.shield = shield;
    this.onUpdateOverlay = onUpdateOverlay;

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
    const primaryFrame = record.componentStack[0];
    const activeTarget = record.behaviorContext.activeStateTarget || 'default';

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
    const wcagIcon = wcagPass ? '✅' : '⚠️';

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

    this.hudEl.innerHTML = `
      <!-- Cabeçalho Arrastável -->
      <div class="ajeito-hud-header" id="ajeito-hud-drag">
        <div class="ajeito-hud-title">
          <span class="ajeito-role-pill ajeito-role-pill--${primaryFrame.atomicRole}">${primaryFrame.atomicRole}</span>
          <span>${primaryFrame.componentName}</span>
          <span style="color:#64748b;font-weight:400;">${primaryFrame.fileName ? primaryFrame.fileName.split('/').pop() : `<${record.tagName}>`}</span>
        </div>
        <button class="ajeito-chip-btn" id="ajeito-hud-close" title="Fechar (Esc)">✕</button>
      </div>

      <!-- 1. Seletor de Escopo de Aplicação (Tela vs Componente Base vs DESIGN.md) -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Onde aplicar a mudança?</span>
        </div>
        <div class="ajeito-segmented">
          <button class="ajeito-seg-btn ${record.targetScope === 'instance-only' ? 'ajeito-seg-btn--active' : ''}" data-scope="instance-only" title="Aplica override apenas nesta tela/página">
            📍 Só na Tela
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'component-definition' ? 'ajeito-seg-btn--active' : ''}" data-scope="component-definition" title="Edita o arquivo base do Átomo/Molécula para todo o app">
            🧩 Comp. Base
          </button>
          <button class="ajeito-seg-btn ${record.targetScope === 'design-system-and-docs' ? 'ajeito-seg-btn--active' : ''}" data-scope="design-system-and-docs" title="Atualiza Componente, Tokens CSS e documenta no DESIGN.md">
            🎨 DS + Docs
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
            🔁 Todos (${record.listContext.siblingCount})
          </button>
          <button class="ajeito-seg-btn ${record.listContext.listScope === 'single-item' ? 'ajeito-seg-btn--active' : ''}" data-list-scope="single-item">
            1️⃣ Só item #${record.listContext.itemIndex + 1}
          </button>
        </div>
      </div>
      `
          : ''
      }

      <!-- 3. CASCATA CSS: Comportamentos & Estados (Subordina Cores, Peso, Borda, Tamanho, Espaçamento, Usabilidade e Responsividade) -->
      <div class="ajeito-section ajeito-section--behaviors">
        <!-- Cabeçalho da Cascata -->
        <div class="ajeito-section-label">
          <div class="ajeito-cascade-breadcrumb">
            <span>⚡ Cascata: ${activeTarget === 'default' ? 'Base (Padrão)' : `Base ➔ :${activeTarget}`}</span>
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
              const icons: Record<string, string> = {
                clickable: '🖱️ Click',
                hoverable: '✨ Hover',
                focusable: '🎯 Foco',
                toggleable: '🔄 Toggle',
                collapsible: '📂 Expansível',
                stateful: '🧠 State',
                'form-control': '📝 Form',
                animated: '⚡ Motion',
              };
              return `<span class="ajeito-behavior-chip ajeito-behavior-chip--${t}">${icons[t] || t}</span>`;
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
            🟢 Padrão
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" data-state-target="hover" title="Edita variante hover:*">
            ✨ Hover
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" data-state-target="focus" title="Edita variante focus:* / focus-visible:*">
            🎯 Foco
          </button>
          <button class="ajeito-seg-btn ${activeTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado ativo/aberto (data-[state=open] / active:*)">
            📂 Aberto
          </button>
        </div>

        <!-- Barra de Contexto: Responsividade & Usabilidade subordinadas ao estado -->
        <div class="ajeito-cascade-context-bar">
          <span title="Breakpoint de tela ativo na cascata">📱 ${bpName} (${winW}px)</span>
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
          <span>🎨 Cores (${activeTarget === 'default' ? 'Base' : `:${activeTarget}`})</span>
          <div>${colorsStatusHtml}</div>
        </div>
        <div class="ajeito-row">
          <label class="ajeito-color-chip" title="Cor de Fundo (backgroundColor)">
            <input type="color" class="ajeito-color-input" id="ajeito-color-bg" value="${bgHex}" />
            <span>Fundo</span>
          </label>
          <label class="ajeito-color-chip" title="Cor do Texto (color)">
            <input type="color" class="ajeito-color-input" id="ajeito-color-fg" value="${fgHex}" />
            <span>Texto</span>
          </label>
          ${
            'EyeDropper' in window
              ? `<button class="ajeito-chip-btn" id="ajeito-eyedropper" title="Capturar cor da tela (EyeDropper)">💧</button>`
              : ''
          }
        </div>

        <!-- B. TIPOGRAFIA: PESO & TAMANHO -->
        <div class="ajeito-cascade-subhead">
          <span>🔤 Tipografia: Peso & Tamanho</span>
          <div>${typoStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Peso da Fonte (fontWeight) -->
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
          <!-- Tamanho da Fonte (fontSize) -->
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
            <input type="number" class="ajeito-num-input" id="ajeito-input-font-size" value="${currentFontSize}" title="Tamanho da fonte em px" />
          </div>
        </div>

        <!-- C. BORDAS & ARREDONDAMENTO -->
        <div class="ajeito-cascade-subhead">
          <span>🔲 Bordas & Raio</span>
          <div>${borderStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Espessura da Borda (borderWidth) e Cor da Borda -->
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
            <label class="ajeito-color-chip" style="flex:0 0 auto;padding:2px 4px;" title="Cor da Borda">
              <input type="color" class="ajeito-color-input" id="ajeito-color-border" value="${borderHex}" />
            </label>
          </div>
          <!-- Raio (Border Radius) -->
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
            <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Raio em px" />
          </div>
        </div>

        <!-- D. ESPAÇAMENTO & LAYOUT (Padding, Gap, Flex) -->
        <div class="ajeito-cascade-subhead">
          <span>📐 Espaçamento & Layout</span>
          <div>${spacingStatusHtml}</div>
        </div>
        <div class="ajeito-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <!-- Padding -->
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
            <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Padding em px" />
          </div>
          <!-- Flex & Gap -->
          <div class="ajeito-row" style="justify-content:space-between;">
            <div class="ajeito-preset-chips">
              <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">↔ Row</button>
              <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">↕ Col</button>
              <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">🎯 Center</button>
            </div>
            <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
          </div>
        </div>
      </div>
    `;

    this.bindHUDListeners(el);
  }

  private bindHUDListeners(el: HTMLElement): void {
    // Fechar HUD
    this.hudEl.querySelector('#ajeito-hud-close')?.addEventListener('click', () => {
      this.showForElement(null);
    });

    // Arrastar HUD pela barra de título
    const dragHeader = this.hudEl.querySelector('#ajeito-hud-drag') as HTMLElement | null;
    dragHeader?.addEventListener('mousedown', (e) => {
      if ((e.target as HTMLElement).id === 'ajeito-hud-close') return;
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

    // Função de atualização em tempo real do badge de acessibilidade WCAG (sem destruir o DOM do HUD)
    const updateWCAGBadge = () => {
      const bgVal = bgInput?.value;
      const fgVal = fgInput?.value;
      const contrast = SessionStore.computeElementContrast(el, fgVal, bgVal);
      const badge = this.hudEl.querySelector('.ajeito-wcag-badge') as HTMLElement | null;
      if (badge) {
        const wcagPass = contrast.wcagLevel !== 'FAIL';
        const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
        const wcagIcon = wcagPass ? '✅' : '⚠️';
        badge.className = `ajeito-wcag-badge ${wcagClass}`;
        badge.title = `Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})`;
        badge.textContent = `${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}`;
      }
    };

    // Pickers de Cor (atualiza em tempo real sem destruir os inputs para permitir arrastar na paleta)
    const bgInput = this.hudEl.querySelector('#ajeito-color-bg') as HTMLInputElement | null;
    const handleBgColorChange = () => {
      if (!bgInput) return;
      this.store.recordStyleChange(el, 'backgroundColor', bgInput.value);
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    bgInput?.addEventListener('input', handleBgColorChange);
    bgInput?.addEventListener('change', handleBgColorChange);

    const fgInput = this.hudEl.querySelector('#ajeito-color-fg') as HTMLInputElement | null;
    const handleFgColorChange = () => {
      if (!fgInput) return;
      this.store.recordStyleChange(el, 'color', fgInput.value);
      updateWCAGBadge();
      this.onUpdateOverlay();
    };
    fgInput?.addEventListener('input', handleFgColorChange);
    fgInput?.addEventListener('change', handleFgColorChange);

    // Cor da Borda (borderColor)
    const borderInput = this.hudEl.querySelector('#ajeito-color-border') as HTMLInputElement | null;
    const handleBorderColorChange = () => {
      if (!borderInput) return;
      this.store.recordStyleChange(el, 'borderColor', borderInput.value);
      this.store.recordStyleChange(el, 'borderStyle', 'solid');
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
          updateWCAGBadge();
          this.onUpdateOverlay();
        }
      } catch {
        // Usuário cancelou o EyeDropper com Esc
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

    // Inputs numéricos livres (qualquer valor digitado manualmente, mesmo fora de múltiplo de 8, marca exactValueRequested: true!)
    const bindExactNumberInput = (selector: string, cssProp: string) => {
      const input = this.hudEl.querySelector(selector) as HTMLInputElement | null;
      input?.addEventListener('change', () => {
        const num = parseFloat(input.value);
        if (!Number.isNaN(num)) {
          this.store.recordStyleChange(el, cssProp, `${num}px`, {
            exactValueRequested: true,
          });
          this.onUpdateOverlay();
        }
      });
    };

    bindExactNumberInput('#ajeito-input-padding', 'padding');
    bindExactNumberInput('#ajeito-input-radius', 'borderRadius');
    bindExactNumberInput('#ajeito-input-gap', 'gap');
    bindExactNumberInput('#ajeito-input-font-size', 'fontSize');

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