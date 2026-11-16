/**
 * Ajeito — Toolbar & Ponte HTTP (`POST http://localhost:4747/apply`)
 * Cápsula flutuante no rodapé central (só ícones 32px, estilo Figma UI3) que controla:
 * 1. Marca + status do canal (ponto verde = agente escutando em `/wait`, âmbar = servidor conectado
 *    sem agente escutando, cinza = servidor desconectado) e status do agente acima da cápsula.
 * 2. Modo Editar / Interagir e Fidelidade (encaixar no grid 4/8 px vs pixel exato).
 * 3. Camadas e Selecionar pai.
 * 4. Desfazer, Refazer e Descartar alterações (com confirmação por segundo clique).
 * 5. Nota rápida para o agente (`userNotes`) e o primário `Ajeitar código`, que envia o
 *    `AjeitoPayload` via `POST /apply` (com fallback automático para a área de transferência).
 */

import type { AjeitoPayload, DesignFidelityMode } from '../types/schema';
import { SessionStore } from '../core/session-store';
import { AjeitoIcons } from './icons';

export type TopBarToastVariant = 'info' | 'success' | 'warning' | 'warn' | 'error';

export interface TopBarCallbacks {
  onToggleEditMode: (enabled: boolean) => void;
  onToggleLayers?: () => void;
  onSelectParent: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearSession?: () => void;
  onToast: (msg: string, variant?: TopBarToastVariant, durationMs?: number) => void;
  /**
   * `POST /apply` aceito pelo servidor (entregue a um agente ou na fila): abre o overlay de "aplicando".
   * `delivered`: `deliveredToListeners` da resposta (0 = fila; `undefined` = servidor antigo). Não é
   * chamado no fallback offline (área de transferência).
   */
  onApplyAccepted?: (payload: AjeitoPayload, delivered: number | undefined) => void;
}

/** Janela (ms) para o segundo clique confirmar o descarte das alterações. */
const CLEAR_CONFIRM_WINDOW_MS = 3000;

export class TopBarBridge {
  private uiLayer: HTMLElement;
  private store: SessionStore;
  private callbacks: TopBarCallbacks;
  private serverPort: number;

  private barEl: HTMLElement;
  private agentStatusEl: HTMLElement;
  private editModeEnabled = true;
  private layersDrawerOpen = false;
  private isSubmitting = false;
  /** Overlay de "aplicando" aberto: o Ajeitar código fica desabilitado até destravar. */
  private applyLocked = false;
  private sseConnected = false;
  /** Agentes aguardando em `GET /wait` (evento SSE `agent-listening`); `null` = desconhecido (servidor antigo). */
  private agentListeners: number | null = null;
  private agentStatusMsg: string | null = null;
  private clearArmed = false;
  private clearArmTimer: ReturnType<typeof setTimeout> | null = null;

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

    // Status do agente: linha discreta ACIMA da cápsula (fora dela, pois a cápsula rola na horizontal)
    this.agentStatusEl = document.createElement('div');
    this.agentStatusEl.className = 'ajeito-agent-status-badge';
    this.agentStatusEl.id = 'ajeito-agent-status-badge';
    this.agentStatusEl.setAttribute('role', 'status');
    this.agentStatusEl.setAttribute('aria-live', 'polite');
    this.uiLayer.appendChild(this.agentStatusEl);

    this.barEl = document.createElement('div');
    this.barEl.className = 'ajeito-topbar';
    this.barEl.setAttribute('role', 'toolbar');
    this.barEl.setAttribute('aria-label', 'Ajeito');
    this.uiLayer.appendChild(this.barEl);

    this.editModeEnabled = this.store.isEditMode();

    this.store.onChange(() => this.render());
    this.renderAgentStatus();
    this.render();
  }

  public isEditMode(): boolean {
    return this.editModeEnabled;
  }

  public setLayersOpen(open: boolean): void {
    this.layersDrawerOpen = open;
    const btn = this.barEl.querySelector('#ajeito-btn-layers') as HTMLElement | null;
    if (btn) {
      btn.classList.toggle('ajeito-icon-btn--active', open);
      btn.setAttribute('aria-pressed', String(open));
    }
  }

  public setSSEStatus(connected: boolean): void {
    this.sseConnected = connected;
    // A contagem pertence ao stream que caiu; o servidor reenvia o valor atual ao reconectar.
    if (!connected) this.agentListeners = null;
    this.syncBrandStatus();
  }

  /** Quantos agentes aguardam em `GET /wait` (evento SSE `agent-listening`). */
  public setAgentListeners(count: number | null): void {
    this.agentListeners = typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : null;
    this.syncBrandStatus();
  }

  private isAgentIdle(): boolean {
    return this.sseConnected && this.agentListeners === 0;
  }

  private syncBrandStatus(): void {
    const brand = this.barEl.querySelector('#ajeito-sse-status');
    if (!brand) return;
    brand.classList.toggle('ajeito-sse-pill--connected', this.sseConnected);
    brand.classList.toggle('ajeito-sse-pill--idle', this.isAgentIdle());
    const label = this.getBrandLabel();
    brand.setAttribute('title', label);
    brand.setAttribute('aria-label', label);
  }

  /** Tela travada pelo overlay de "aplicando" (ApplyLock): desabilita o Ajeitar código. */
  public setApplyLocked(locked: boolean): void {
    if (this.applyLocked === locked) return;
    this.applyLocked = locked;
    this.render();
  }

  public isApplyLocked(): boolean {
    return this.applyLocked;
  }

  public setAgentStatus(msg: string | null): void {
    this.agentStatusMsg = msg;
    this.renderAgentStatus();
  }

  private renderAgentStatus(): void {
    const msg = this.agentStatusMsg;
    this.agentStatusEl.classList.toggle('ajeito-agent-status-badge--visible', Boolean(msg));
    if (msg) {
      this.agentStatusEl.innerHTML = `<span class="ajeito-agent-status-icon" aria-hidden="true">${AjeitoIcons.bot(12)}</span><span class="ajeito-agent-status-text"></span>`;
      const text = this.agentStatusEl.querySelector('.ajeito-agent-status-text') as HTMLElement;
      text.textContent = msg;
      this.agentStatusEl.title = msg;
    } else {
      this.agentStatusEl.innerHTML = '';
      this.agentStatusEl.removeAttribute('title');
    }
  }

  private getBrandLabel(): string {
    if (!this.sseConnected) return 'Ajeito · servidor desconectado';
    if (this.agentListeners === null) return 'Ajeito · conectado ao servidor';
    return this.agentListeners > 0
      ? 'Ajeito · agente escutando'
      : 'Ajeito · agente fora de escuta (peça no chat)';
  }

  public render(): void {
    // A fonte da verdade é o store: o modo pode ter sido restaurado do localStorage depois
    // do construtor (antes, após reload em "Interagindo" a topbar mostrava "Editando").
    this.editModeEnabled = this.store.isEditMode();
    const modCount = this.store.getModificationCount();
    const fidelity = this.store.getDesignFidelity();
    const isSnap = fidelity === 'snap-to-system';
    const canClear = !(modCount === 0 && !this.store.canUndo() && !this.store.canRedo());
    if (!canClear) this.disarmClear(false);

    // Preserva foco (e seleção do campo de nota) entre re-renders via innerHTML
    const focusState = this.captureFocus();

    const brandLabel = this.getBrandLabel();
    const fidelityTitle = isSnap ? 'Encaixar no grid 4/8 px' : 'Valores livres (pixel exato)';
    const clearLabel = this.clearArmed ? 'Clique de novo para descartar' : 'Descartar alterações';
    const clearTitle = this.clearArmed
      ? 'Clique de novo para descartar'
      : 'Limpar todas as alterações e resetar sessão';
    const applyEmpty = modCount === 0;
    const applyTitle = this.applyLocked
      ? 'Ajeitar código · aguarde o agente terminar de aplicar'
      : applyEmpty
      ? 'Ajeitar código · faça um ajuste visual primeiro'
      : `Ajeitar código · enviar ${modCount} ${modCount === 1 ? 'elemento' : 'elementos'} ao agente`;

    this.barEl.innerHTML = `
      <span class="ajeito-topbar-brand ${this.sseConnected ? 'ajeito-sse-pill--connected' : ''} ${this.isAgentIdle() ? 'ajeito-sse-pill--idle' : ''}" id="ajeito-sse-status" role="img" aria-label="${brandLabel}" title="${brandLabel}">
        ${AjeitoIcons.sparkles(16)}
        <span class="ajeito-sse-dot" aria-hidden="true"></span>
      </span>

      <div class="ajeito-divider" aria-hidden="true"></div>

      <div class="ajeito-topbar-group" role="group" aria-label="Modo">
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-mode" aria-label="Editar" title="Editar elementos" aria-pressed="${this.editModeEnabled}">
          ${AjeitoIcons.cursorClick(16)}
        </button>
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-mode-interact" aria-label="Interagir" title="Interagir com a página" aria-pressed="${!this.editModeEnabled}">
          ${AjeitoIcons.hand(16)}
        </button>
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-fidelity" aria-label="Encaixar no grid 4/8 px" title="${fidelityTitle}" aria-pressed="${isSnap}">
          ${AjeitoIcons.magnet(16)}
        </button>
      </div>

      <div class="ajeito-divider" aria-hidden="true"></div>

      <div class="ajeito-topbar-group" role="group" aria-label="Navegação">
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg ${this.layersDrawerOpen ? 'ajeito-icon-btn--active' : ''}" id="ajeito-btn-layers" aria-label="Camadas" title="Camadas (Alt+L)" aria-pressed="${this.layersDrawerOpen}">
          ${AjeitoIcons.layers(16)}
        </button>
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-parent" aria-label="Selecionar elemento pai" title="Selecionar elemento pai">
          ${AjeitoIcons.cornerLeftUp(16)}
        </button>
      </div>

      <div class="ajeito-divider" aria-hidden="true"></div>

      <div class="ajeito-topbar-group" role="group" aria-label="Histórico">
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-undo" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" ${!this.store.canUndo() ? 'disabled' : ''}>
          ${AjeitoIcons.rotateCcw(16)}
        </button>
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-redo" aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)" ${!this.store.canRedo() ? 'disabled' : ''}>
          ${AjeitoIcons.rotateCw(16)}
        </button>
        <button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg ${this.clearArmed ? 'ajeito-topbar-clear--armed' : ''}" id="ajeito-btn-clear" aria-label="${clearLabel}" title="${clearTitle}" ${!canClear ? 'disabled' : ''}>
          ${AjeitoIcons.trash2(16)}
        </button>
      </div>

      <div class="ajeito-divider" aria-hidden="true"></div>

      <input
        type="text"
        class="ajeito-notes-input"
        id="ajeito-input-notes"
        placeholder="Nota para o agente"
        aria-label="Nota para o agente (opcional)"
        title="Nota para o agente (opcional)"
        value="${this.escapeAttr(this.store.getUserNotes())}"
      />

      <button
        type="button"
        class="ajeito-btn ajeito-btn--lg ajeito-btn--primary ajeito-topbar-apply"
        id="ajeito-btn-apply"
        ${this.isSubmitting ? 'disabled aria-busy="true"' : this.applyLocked ? 'disabled' : ''}
        ${applyEmpty && !this.isSubmitting ? 'aria-disabled="true"' : ''}
        title="${applyTitle}"
      >
        ${
          this.isSubmitting
            ? `<span class="ajeito-spin" aria-hidden="true">${AjeitoIcons.loader(14)}</span><span>Enviando…</span>`
            : `<span>Ajeitar código</span>${
                applyEmpty ? '' : `<span class="ajeito-badge-counter">${modCount}</span>`
              }`
        }
      </button>
    `;

    this.bindEvents();
    this.restoreFocus(focusState);
  }

  private captureFocus(): { id: string; start: number | null; end: number | null } | null {
    const root = this.barEl.getRootNode() as Document | ShadowRoot;
    const active = (root as ShadowRoot | Document).activeElement as HTMLElement | null;
    if (!active || !active.id || !this.barEl.contains(active)) return null;
    if (active instanceof HTMLInputElement) {
      return { id: active.id, start: active.selectionStart, end: active.selectionEnd };
    }
    return { id: active.id, start: null, end: null };
  }

  private restoreFocus(state: { id: string; start: number | null; end: number | null } | null): void {
    if (!state) return;
    const el = this.barEl.querySelector(`#${state.id}`) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    el.focus({ preventScroll: true });
    if (el instanceof HTMLInputElement && state.start !== null) {
      try {
        el.setSelectionRange(state.start, state.end ?? state.start);
      } catch {
        // input sem suporte a seleção: ignora
      }
    }
  }

  private setMode(enabled: boolean): void {
    if (enabled === this.editModeEnabled) return;
    this.editModeEnabled = enabled;
    this.store.setEditMode(this.editModeEnabled);
    this.callbacks.onToggleEditMode(this.editModeEnabled);
    this.render();
  }

  private disarmClear(rerender: boolean): void {
    if (this.clearArmTimer) {
      clearTimeout(this.clearArmTimer);
      this.clearArmTimer = null;
    }
    if (!this.clearArmed) return;
    this.clearArmed = false;
    if (rerender) this.render();
  }

  private bindEvents(): void {
    // 1. Modo Editar vs Interagir (estado visível no segmentado; sem toast de eco)
    this.barEl.querySelector('#ajeito-btn-mode')?.addEventListener('click', () => {
      this.setMode(true);
    });
    this.barEl.querySelector('#ajeito-btn-mode-interact')?.addEventListener('click', () => {
      this.setMode(false);
    });

    // 2. Fidelidade (Grid 4/8 px vs Pixel exato) — estado visível em aria-pressed
    this.barEl.querySelector('#ajeito-btn-fidelity')?.addEventListener('click', () => {
      const next: DesignFidelityMode =
        this.store.getDesignFidelity() === 'snap-to-system'
          ? 'exact-pixel'
          : 'snap-to-system';
      this.store.setDesignFidelity(next);
    });

    // 2.5 Alternar Gaveta de Camadas (Layers)
    this.barEl.querySelector('#ajeito-btn-layers')?.addEventListener('click', () => {
      this.callbacks.onToggleLayers?.();
    });

    // 3. Subir para elemento Pai
    this.barEl.querySelector('#ajeito-btn-parent')?.addEventListener('click', () => {
      this.callbacks.onSelectParent();
    });

    // 4. Desfazer (Undo)
    this.barEl.querySelector('#ajeito-btn-undo')?.addEventListener('click', () => {
      this.callbacks.onUndo();
    });

    // 4.5 Refazer (Redo)
    this.barEl.querySelector('#ajeito-btn-redo')?.addEventListener('click', () => {
      this.callbacks.onRedo();
    });

    // 4.8 Descartar alterações (localStorage) — exige segundo clique em até 3 s
    this.barEl.querySelector('#ajeito-btn-clear')?.addEventListener('click', () => {
      if (!this.clearArmed) {
        this.clearArmed = true;
        this.clearArmTimer = setTimeout(() => this.disarmClear(true), CLEAR_CONFIRM_WINDOW_MS);
        this.render();
        return;
      }
      this.disarmClear(false);
      if (this.callbacks.onClearSession) {
        this.callbacks.onClearSession();
      } else {
        this.store.clearSession(true);
        this.callbacks.onToast('Alterações descartadas.', 'info');
      }
      this.render();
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
   * Se o servidor aceitar mas nenhum agente estiver em `ajeito wait` (`deliveredToListeners: 0`), o
   * payload fica na fila do servidor: avisa (sem "Enviado"), copia como reserva e mantém o localStorage.
   */
  public async submitPayloadToAgent(): Promise<void> {
    if (this.isSubmitting || this.applyLocked) return;
    const payload = this.store.buildPayload();

    if (payload.modifications.length === 0) {
      this.callbacks.onToast(
        'Faça pelo menos 1 ajuste visual antes de ajeitar o código.',
        'warning'
      );
      return;
    }

    // Só conta FAIL relevante: elemento com texto direto ou com diff de cor/fundo/opacidade.
    const contrastFailures = this.store.countContrastAlerts(payload);
    if (contrastFailures > 0) {
      this.callbacks.onToast(
        `Contraste abaixo do WCAG AA em ${contrastFailures} ${
          contrastFailures === 1 ? 'elemento' : 'elementos'
        }. O agente recebe o alerta.`,
        'warning',
        4000
      );
    }

    this.isSubmitting = true;
    this.render();

    // `null` = servidor offline/erro HTTP; `undefined` = aceito sem o campo (servidor antigo ou corpo ilegível)
    let delivered: number | null | undefined = null;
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
        delivered = await this.readDeliveredCount(response);
      }
    } catch {
      delivered = null;
    }

    try {
      if (delivered === null) {
        // Fallback: copia para a área de transferência do usuário em bloco Markdown
        await this.copyPayloadToClipboard(payload, 'offline');
      } else if (delivered === 0) {
        // Ninguém em `ajeito wait`: o servidor enfileirou (TTL 15 min). Não é "Enviado" e o
        // localStorage fica, para o usuário não perder os ajustes se a fila expirar.
        this.setAgentListeners(0);
        await this.copyPayloadToClipboard(payload, 'queued');
        this.callbacks.onApplyAccepted?.(payload, 0);
      } else {
        // `delivered > 0`, ou servidor antigo sem o campo / corpo ilegível: sucesso como antes.
        const n = payload.modifications.length;
        this.callbacks.onToast(
          `Enviado ao agente · ${n} ${n === 1 ? 'elemento' : 'elementos'}`,
          'success'
        );
        // Entregue: esquece registros e Undo/Redo (sem reverter as prévias) e limpa o storage,
        // senão o próximo clique reenviava tudo com o contraste antigo.
        this.store.markPayloadSent();
        this.callbacks.onApplyAccepted?.(payload, delivered);
      }
    } finally {
      this.isSubmitting = false;
      this.render();
    }
  }

  /** Lê `deliveredToListeners` da resposta de `/apply`; `undefined` se ausente ou corpo ilegível. */
  private async readDeliveredCount(response: Response): Promise<number | undefined> {
    try {
      if (typeof response.json !== 'function') return undefined;
      const body = (await response.json()) as { deliveredToListeners?: unknown } | null;
      const n = body ? body.deliveredToListeners : undefined;
      return typeof n === 'number' && Number.isFinite(n) ? n : undefined;
    } catch {
      return undefined;
    }
  }

  private async copyPayloadToClipboard(
    payload: AjeitoPayload,
    reason: 'offline' | 'queued' = 'offline'
  ): Promise<void> {
    const markdown = [
      '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
      '```json',
      JSON.stringify(payload, null, 2),
      '```',
    ].join('\n');

    const queued = reason === 'queued';
    const offlineMsg = queued
      ? 'Nenhum agente escutando. Payload na fila (15 min) e copiado: peça no chat para aplicar o Ajeito ou cole.'
      : 'Servidor offline. Payload copiado — cole no chat.';
    const toastMs = queued ? 8000 : 4500;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
        this.callbacks.onToast(offlineMsg, 'warning', toastMs);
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
      const ok = document.execCommand('copy');
      if (!ok) throw new Error('execCommand copy falhou');
      this.callbacks.onToast(offlineMsg, 'warning', toastMs);
    } catch {
      this.callbacks.onToast(
        queued
          ? 'Nenhum agente escutando. Payload na fila (15 min): peça no chat para aplicar o Ajeito.'
          : 'Servidor offline e não deu para copiar. Inicie o servidor e tente de novo.',
        queued ? 'warning' : 'error',
        queued ? 8000 : 5000
      );
    } finally {
      textarea.remove();
    }
  }

  private escapeAttr(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;');
  }
}
