/**
 * Ajeito — TopBar & Ponte HTTP (`POST http://localhost:4747/apply`)
 * Barra superior flutuante que controla:
 * 1. Alternância entre Modo de Edição (`✏️ Editar`) e Modo de Navegação Normal (`👆 Interagir`).
 * 2. Alternância de Fidelidade (`🧲 Padrão DS / Grid 8pt` vs `🎯 Pixel Exato`).
 * 3. Subir nível na árvore DOM (`⬆️ Pai`) e Desfazer (`↩️ Undo`).
 * 4. Campo de observação rápida (`userNotes`) para orientar o Agente.
 * 5. Botão principal `✨ Ajeitar Código (Pronto)` que envia o `AjeitoPayload` para o Claude Code
 *    via `POST /apply` (com fallback automático para a área de transferência).
 */

import type { AjeitoPayload, DesignFidelityMode } from '../types/schema';
import { SessionStore } from '../core/session-store';

export interface TopBarCallbacks {
  onToggleEditMode: (enabled: boolean) => void;
  onSelectParent: () => void;
  onUndo: () => void;
  onToast: (msg: string, variant?: 'info' | 'success' | 'warning') => void;
}

export class TopBarBridge {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private callbacks: TopBarCallbacks;
  private serverPort: number;

  private barEl: HTMLElement;
  private editModeEnabled = true;
  private isSubmitting = false;

  constructor(
    uiLayer: HTMLElement,
    store: SessionStore,
    callbacks: TopBarCallbacks,
    serverPort = 4747
  ) {
    this.uiLayer = uiLayer;
    this.store = store;
    this.callbacks = callbacks;
    this.serverPort = serverPort;

    this.barEl = document.createElement('div');
    this.barEl.className = 'ajeito-topbar';
    this.uiLayer.appendChild(this.barEl);

    this.store.onChange(() => this.render());
    this.render();
  }

  public isEditMode(): boolean {
    return this.editModeEnabled;
  }

  public render(): void {
    const modCount = this.store.getModificationCount();
    const fidelity = this.store.getDesignFidelity();

    const modeLabel = this.editModeEnabled ? '✏️ Editando' : '👆 Interagindo';
    const fidelityLabel =
      fidelity === 'snap-to-system' ? '🧲 Grid 8pt / DS' : '🎯 Pixel Exato';

    this.barEl.innerHTML = `
      <span style="font-weight:800;color:#38bdf8;letter-spacing:-0.02em;padding:0 4px;">
        🎨 Ajeito
      </span>

      <button class="ajeito-btn" id="ajeito-btn-mode" title="Alternar entre editar o canvas ou clicar normalmente na página">
        ${modeLabel}
      </button>

      <button class="ajeito-btn" id="ajeito-btn-fidelity" title="Alternar entre Snap no Grid 4pt/8pt do Design System ou forçar valores arbitrários exatos">
        ${fidelityLabel}
      </button>

      <button class="ajeito-btn" id="ajeito-btn-parent" title="Selecionar componente/container Pai (ou use Alt + Scroll)">
        ⬆️ Pai
      </button>

      <button class="ajeito-btn" id="ajeito-btn-undo" title="Desfazer última alteração (Ctrl+Z)">
        ↩️ Undo
      </button>

      <input
        type="text"
        class="ajeito-notes-input"
        id="ajeito-input-notes"
        placeholder="Nota p/ IA (opcional)..."
        value="${this.escapeAttr(this.store.getUserNotes())}"
      />

      <button
        class="ajeito-btn ajeito-btn--primary"
        id="ajeito-btn-apply"
        ${this.isSubmitting ? 'disabled' : ''}
        title="Enviar alterações para o Claude Code aplicar nos arquivos"
      >
        ${
          this.isSubmitting
            ? '⏳ Enviando...'
            : `✨ Ajeitar Código (${modCount})`
        }
      </button>
    `;

    this.bindEvents();
  }

  private bindEvents(): void {
    // 1. Toggle Modo Editar vs Interagir
    this.barEl.querySelector('#ajeito-btn-mode')?.addEventListener('click', () => {
      this.editModeEnabled = !this.editModeEnabled;
      this.callbacks.onToggleEditMode(this.editModeEnabled);
      this.render();
      this.callbacks.onToast(
        this.editModeEnabled
          ? '✏️ Modo de Edição ativo (cliques nativos bloqueados).'
          : '👆 Modo de Interação ativo (navegue livremente pela página).',
        'info'
      );
    });

    // 2. Toggle Fidelidade (Grid 8pt vs Pixel Exato)
    this.barEl.querySelector('#ajeito-btn-fidelity')?.addEventListener('click', () => {
      const next: DesignFidelityMode =
        this.store.getDesignFidelity() === 'snap-to-system'
          ? 'exact-pixel'
          : 'snap-to-system';
      this.store.setDesignFidelity(next);
      this.callbacks.onToast(
        next === 'snap-to-system'
          ? '🧲 Fidelidade: Seguindo Grid 4pt/8pt e Tokens do Design System.'
          : '🎯 Fidelidade: Pixel Exato ativado (valores arbitrários livres).',
        'info'
      );
    });

    // 3. Subir para elemento Pai
    this.barEl.querySelector('#ajeito-btn-parent')?.addEventListener('click', () => {
      this.callbacks.onSelectParent();
    });

    // 4. Desfazer (Undo)
    this.barEl.querySelector('#ajeito-btn-undo')?.addEventListener('click', () => {
      this.callbacks.onUndo();
    });

    // 5. Notas do usuário
    const notesInput = this.barEl.querySelector('#ajeito-input-notes') as HTMLInputElement | null;
    notesInput?.addEventListener('input', () => {
      this.store.setUserNotes(notesInput.value);
    });

    // 6. Enviar para o Agente (`POST /apply`)
    this.barEl.querySelector('#ajeito-btn-apply')?.addEventListener('click', () => {
      void this.submitPayloadToAgent();
    });
  }

  /**
   * Envia o `AjeitoPayload` para `http://localhost:4747/apply` e também copia
   * um fallback compacto para o clipboard caso o usuário queira colar manualmente.
   */
  public async submitPayloadToAgent(): Promise<void> {
    const payload = this.store.buildPayload();
    if (payload.modifications.length === 0) {
      this.callbacks.onToast('⚠️ Faça pelo menos 1 ajuste visual antes de clicar em Pronto!', 'warning');
      return;
    }

    // Alerta consultivo rápido se algum elemento ficou com contraste WCAG FAIL
    const failingContrast = payload.modifications.find(
      (m) => m.accessibilityCheck && m.accessibilityCheck.wcagLevel === 'FAIL'
    );
    if (failingContrast) {
      this.callbacks.onToast(
        `⚠️ Aviso WCAG: ${failingContrast.componentStack[0]?.componentName || failingContrast.tagName} está com contraste ${failingContrast.accessibilityCheck?.contrastRatio}:1. O Claude vai revisar!`,
        'warning'
      );
    }

    this.isSubmitting = true;
    this.render();

    const formattedClipboard = TopBarBridge.formatClipboardFallback(payload);
    try {
      await navigator.clipboard.writeText(formattedClipboard);
    } catch {
      // Ignora caso o documento não esteja com foco para clipboard
    }

    try {
      const response = await fetch(`http://localhost:${this.serverPort}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      this.callbacks.onToast(
        `✅ Enviado para o Claude Code! (${payload.modifications.length} componente(s) sendo ajeitados)`,
        'success'
      );
    } catch {
      this.callbacks.onToast(
        '📋 Servidor offline — Payload copiado! Dê Ctrl+V no chat do Claude Code.',
        'warning'
      );
    } finally {
      this.isSubmitting = false;
      this.render();
    }
  }

  public static formatClipboardFallback(payload: AjeitoPayload): string {
    return [
      '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
      '```json',
      JSON.stringify(payload, null, 2),
      '```',
    ].join('\n');
  }

  private escapeAttr(val: string): string {
    return val.replace(/"/g, '&quot;');
  }
}