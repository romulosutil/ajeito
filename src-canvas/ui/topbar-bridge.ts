/**
 * Ajeito — TopBar & Ponte HTTP (`POST http://localhost:4747/apply`)
 * Barra superior flutuante que controla:
 * 1. Alternância entre Modo de Edição (`Editar`) e Modo de Navegação Normal (`Interagir`).
 * 2. Alternância de Fidelidade (`Grid 8pt / DS` vs `Pixel Exato`).
 * 3. Subir nível na árvore DOM (`Pai`) e Desfazer (`Undo`).
 * 4. Campo de observação rápida (`userNotes`) para orientar o Agente.
 * 5. Botão principal `Ajeitar Código` que envia o `AjeitoPayload` para a IA
 *    via `POST /apply` (com fallback automático para a área de transferência).
 */

import type { AjeitoPayload, DesignFidelityMode } from '../types/schema';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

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

    const modeIcon = this.editModeEnabled ? AjeitoIcons.cursorClick(13) : AjeitoIcons.hand(13);
    const modeText = this.editModeEnabled ? 'Editando' : 'Interagindo';
    const ledClass = this.editModeEnabled ? 'ajeito-led-dot' : 'ajeito-led-dot ajeito-led-dot--inactive';

    const fidelityIcon =
      fidelity === 'snap-to-system' ? AjeitoIcons.magnet(13) : AjeitoIcons.crosshair(13);
    const fidelityText =
      fidelity === 'snap-to-system' ? 'Grid 8pt / DS' : 'Pixel Exato';

    const pulseClass = modCount > 0 ? 'ajeito-btn--pulse' : '';

    this.barEl.innerHTML = `
      <span style="font-weight:800;color:#38bdf8;letter-spacing:-0.02em;padding:0 4px;display:inline-flex;align-items:center;gap:5px;">
        ${AjeitoIcons.sparkles(15)} Ajeito
      </span>

      <div class="ajeito-divider"></div>

      <button class="ajeito-btn" id="ajeito-btn-mode" title="Alternar entre editar o canvas ou clicar normalmente na página">
        <span class="${ledClass}"></span>${modeIcon} ${modeText}
      </button>

      <button class="ajeito-btn" id="ajeito-btn-fidelity" title="Alternar entre Snap no Grid 4pt/8pt do Design System ou forçar valores arbitrários exatos">
        ${fidelityIcon} ${fidelityText}
      </button>

      <div class="ajeito-divider"></div>

      <button class="ajeito-btn" id="ajeito-btn-parent" title="Selecionar componente/container Pai (ou use Shift+Enter / Esc)">
        ${AjeitoIcons.cornerLeftUp(13)} Pai
      </button>

      <button class="ajeito-btn" id="ajeito-btn-undo" title="Desfazer última alteração (Ctrl+Z)">
        ${AjeitoIcons.rotateCcw(13)} Undo
      </button>

      <div class="ajeito-divider"></div>

      <input
        type="text"
        class="ajeito-notes-input"
        id="ajeito-input-notes"
        placeholder="Nota p/ IA (opcional)..."
        value="${this.escapeAttr(this.store.getUserNotes())}"
      />

      <button
        class="ajeito-btn ajeito-btn--primary ${pulseClass}"
        id="ajeito-btn-apply"
        ${this.isSubmitting ? 'disabled' : ''}
        title="Enviar alterações para a IA aplicar nos arquivos de código"
      >
        ${
          this.isSubmitting
            ? '<span>⏳ Enviando...</span>'
            : `${AjeitoIcons.wand2(14)} Ajeitar Código <span class="ajeito-badge-counter">(${modCount})</span>`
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
          ? 'Modo de Edição ativo (cliques nativos bloqueados).'
          : 'Modo de Interação ativo (navegue livremente pela página).',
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
          ? 'Fidelidade: Seguindo Grid 4pt/8pt e Tokens do Design System.'
          : 'Fidelidade: Pixel Exato ativado (valores arbitrários livres).',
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
   * Constrói e envia o payload para o servidor Ajeito local em `POST /apply`.
   * Se o servidor não responder, copia automaticamente em formato Markdown para a área de transferência.
   */
  public async submitPayloadToAgent(): Promise<void> {
    const payload = this.store.buildPayload();

    if (payload.modifications.length === 0) {
      this.callbacks.onToast(
        'Faça pelo menos 1 ajuste visual antes de ajeitar o código.',
        'warning'
      );
      return;
    }

    const hasAccessibilityWarnings = payload.modifications.some(
      (m) => m.accessibilityCheck && m.accessibilityCheck.wcagLevel === 'FAIL'
    );
    if (hasAccessibilityWarnings) {
      this.callbacks.onToast(
        'Aviso: Algumas alterações violam critérios WCAG 2.1 (contraste insuficiente). O payload foi enviado com alerta.',
        'warning',
        4000
      );
    }

    this.isSubmitting = true;
    this.render();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const response = await fetch(`http://localhost:${this.serverPort}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        this.callbacks.onToast(
          `Payload enviado para a IA com sucesso (${payload.modifications.length} elementos)!`,
          'success'
        );
      } else {
        throw new Error(`Servidor respondeu com status ${response.status}`);
      }
    } catch {
      // Fallback: copia para a área de transferência do usuário em bloco Markdown
      await this.copyPayloadToClipboard(payload);
    } finally {
      this.isSubmitting = false;
      this.render();
    }
  }

  private async copyPayloadToClipboard(payload: AjeitoPayload): Promise<void> {
    const markdown = [
      '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
      '```json',
      JSON.stringify(payload, null, 2),
      '```',
    ].join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
        this.callbacks.onToast(
          'Servidor local ausente. Payload copiado para a Área de Transferência (Ctrl+V no chat)!',
          'info',
          4500
        );
        return;
      }
    } catch {
      // fallback abaixo se permissão negada
    }

    const textarea = document.createElement('textarea');
    textarea.value = markdown;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      this.callbacks.onToast(
        'Payload copiado para a Área de Transferência (Ctrl+V no chat)!',
        'info',
        4500
      );
    } catch {
      this.callbacks.onToast('Não foi possível copiar automaticamente.', 'warning');
    } finally {
      textarea.remove();
    }
  }

  private escapeAttr(str: string): string {
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
}
