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
    const computed = window.getComputedStyle(el);
    const primaryFrame = record.componentStack[0];
    const contrast = SessionStore.computeElementContrast(el);

    const bgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(computed.backgroundColor, true) || [255, 255, 255])
    );
    const fgHex = SessionStore.rgbToHex(
      ...(SessionStore.parseCssColorToRgb(computed.color) || [15, 23, 42])
    );

    const currentPadding = Math.round(parseFloat(computed.paddingTop || '0'));
    const currentRadius = Math.round(parseFloat(computed.borderRadius || '0'));
    const currentGap = Math.round(parseFloat(computed.gap || '0')) || 0;

    const wcagPass = contrast.wcagLevel !== 'FAIL';
    const wcagClass = wcagPass ? 'ajeito-wcag-badge--pass' : 'ajeito-wcag-badge--fail';
    const wcagIcon = wcagPass ? '✅' : '⚠️';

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

      <!-- 2. Seção: Comportamentos & Estados Interativos (Impacto CSS) -->
      ${
        record.behaviorContext?.hasBehaviors
          ? `
      <div class="ajeito-section ajeito-section--behaviors">
        <div class="ajeito-section-label">
          <span>⚡ Comportamentos & Estados</span>
          <span class="ajeito-behavior-status-badge">
            ${
              record.behaviorContext.detectedStates.length > 0
                ? record.behaviorContext.detectedStates[0]
                : record.behaviorContext.isInteractive
                  ? 'Interativo'
                  : 'Comportamento'
            }
          </span>
        </div>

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

        <!-- Seletor de Estado Alvo (Base vs Hover vs Foco vs Aberto) -->
        <div class="ajeito-state-selector-label">
          <span>Modificar Estado:</span>
          ${
            record.behaviorContext.activeStateTarget !== 'default'
              ? `<span style="color:#60a5fa;font-weight:700;">${record.behaviorContext.activeStateTarget.toUpperCase()}</span>`
              : '<span style="color:#94a3b8;">BASE</span>'
          }
        </div>
        <div class="ajeito-segmented ajeito-segmented--states">
          <button class="ajeito-seg-btn ${record.behaviorContext.activeStateTarget === 'default' ? 'ajeito-seg-btn--active' : ''}" data-state-target="default" title="Edita classes base/padrão">
            🟢 Padrão
          </button>
          <button class="ajeito-seg-btn ${record.behaviorContext.activeStateTarget === 'hover' ? 'ajeito-seg-btn--active' : ''}" data-state-target="hover" title="Edita variante hover:*">
            ✨ Hover
          </button>
          <button class="ajeito-seg-btn ${record.behaviorContext.activeStateTarget === 'focus' ? 'ajeito-seg-btn--active' : ''}" data-state-target="focus" title="Edita variante focus:* / focus-visible:*">
            🎯 Foco
          </button>
          ${
            record.behaviorContext.detectedStates.some(
              (s) => s.includes('open') || s.includes('expanded') || s.includes('active')
            )
              ? `
          <button class="ajeito-seg-btn ${record.behaviorContext.activeStateTarget === 'open' ? 'ajeito-seg-btn--active' : ''}" data-state-target="open" title="Edita variante de estado aberto (data-[state=open])">
            📂 Aberto
          </button>
          `
              : ''
          }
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
      </div>
      `
          : ''
      }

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

      <!-- 3. Cores & Pílula de Acessibilidade WCAG -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Cores (Fundo & Texto)</span>
          <span class="ajeito-wcag-badge ${wcagClass}" title="Contraste WCAG 2.1 entre texto (${contrast.foregroundHex}) e fundo (${contrast.backgroundHex})">
            ${contrast.wcagLevel} ${contrast.contrastRatio}:1 ${wcagIcon}
          </span>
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
      </div>

      <!-- 4. Espaçamento Interno (Padding) — Presets 8pt + Input Livre -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Padding (Grid 4/8pt ou Valor Exato)</span>
        </div>
        <div class="ajeito-row">
          <div class="ajeito-preset-chips">
            ${[0, 8, 12, 16, 24, 32]
              .map(
                (v) =>
                  `<button class="ajeito-chip-btn" data-prop="padding" data-val="${v}px" data-exact="false">${v}</button>`
              )
              .join('')}
          </div>
          <input type="number" class="ajeito-num-input" id="ajeito-input-padding" value="${currentPadding}" title="Digite qualquer valor em px (mesmo fora do múltiplo de 8, ex: 13)" />
        </div>
      </div>

      <!-- 5. Arredondamento de Borda (Border Radius) — Presets + Input Livre -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Arredondamento (Radius)</span>
        </div>
        <div class="ajeito-row">
          <div class="ajeito-preset-chips">
            ${[0, 4, 8, 12, 16, 9999]
              .map(
                (v) =>
                  `<button class="ajeito-chip-btn" data-prop="borderRadius" data-val="${v}px" data-exact="false">${v === 9999 ? 'Full' : v}</button>`
              )
              .join('')}
          </div>
          <input type="number" class="ajeito-num-input" id="ajeito-input-radius" value="${currentRadius}" title="Digite qualquer radius em px" />
        </div>
      </div>

      <!-- 6. Layout Flex & Gap Rápido -->
      <div class="ajeito-section">
        <div class="ajeito-section-label">
          <span>Layout Flex & Gap (px)</span>
        </div>
        <div class="ajeito-row">
          <button class="ajeito-chip-btn" data-flex-dir="row" title="Flex Row">↔ Row</button>
          <button class="ajeito-chip-btn" data-flex-dir="column" title="Flex Column">↕ Col</button>
          <button class="ajeito-chip-btn" data-flex-center="true" title="Centralizar itens">🎯 Center</button>
          <input type="number" class="ajeito-num-input" id="ajeito-input-gap" value="${currentGap}" placeholder="Gap" title="Espaçamento entre filhos (gap em px)" />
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
      const contrast = SessionStore.computeElementContrast(el);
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

    // Botões de Preset (Grid 4pt/8pt -> exactValueRequested: false)
    this.hudEl.querySelectorAll<HTMLButtonElement>('[data-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prop = btn.dataset.prop!;
        const val = btn.dataset.val!;
        this.store.recordStyleChange(el, prop, val, {
          exactValueRequested: false,
        });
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