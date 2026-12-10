import type { AjeitoPayload, ApplyStatusEvent } from '../types/schema';
import type { SessionStore } from '../core/session-store';
import { ApplyAttempts, APPLY_PHASE_LABELS } from './apply-attempts';
import type { ApplyAttempt, ApplyQueue } from './apply-attempts';
import { buildApplyPlan, renderApplyPlanHtml } from './apply-plan';
import { escapeHtmlLabel } from './html-escape';
import { AjeitoIcons } from './icons';

export type TopBarToastVariant = 'info' | 'success' | 'warning' | 'warn' | 'error';

export interface TopBarCallbacks {
  onToggleEditMode: (enabled: boolean) => void;
  onToggleLayers?: () => void;
  onToggleReferenceGuides?: () => void;
  areReferenceGuidesEnabled?: () => boolean;
  onScreenPreview?: () => void;
  onSelectParent: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearSession?: () => void;
  onToast: (msg: string, variant?: TopBarToastVariant, durationMs?: number) => void;
  onAnnounce?: (msg: string, politeness?: 'polite' | 'assertive') => void;
  getKeepToastsOpen?: () => boolean;
  onToggleKeepToastsOpen?: () => boolean;
  onApplyChange?: (attempt: ApplyAttempt) => void;
}

export const SELECT_ELEMENT_HINT = 'Clique em um elemento ou abra Camadas (Alt+L) para selecioná-lo.';

export class TopBarBridge {
  private barEl: HTMLElement;
  private statusEl: HTMLElement;
  private statusTextEl: HTMLSpanElement;
  private historyBtn: HTMLButtonElement;
  private moreEl: HTMLElement;
  private dialog: HTMLDialogElement;
  private dialogTrigger = '';
  private statusReady = false;
  private lastAnnouncedStatus = '';
  private editModeEnabled = true;
  private layersOpen = false;
  private multiSelectEnabled = false;
  private sseConnected = false;
  private agentListeners: number | null = null;
  private automatic = false;
  private agentMessage = '';
  private hasSelection = false;
  private submitting = false;
  private checkingQueue = false;
  private applyLocked = false;
  private tracker: ApplyAttempts;

  constructor(
    private uiLayer: HTMLElement,
    private store: SessionStore,
    private callbacks: TopBarCallbacks,
    serverUrl = 'http://localhost:4747',
  ) {
    this.statusEl = document.createElement('div');
    this.statusEl.className = 'ajeito-send-status';
    this.statusTextEl = document.createElement('span');
    this.statusTextEl.setAttribute('role', 'status');
    this.statusTextEl.setAttribute('aria-live', 'off');
    this.historyBtn = document.createElement('button');
    this.historyBtn.type = 'button';
    this.historyBtn.className = 'ajeito-btn';
    this.historyBtn.id = 'ajeito-apply-history';
    this.historyBtn.textContent = 'Envios';
    this.historyBtn.hidden = true;
    this.historyBtn.addEventListener('click', () => this.showHistory());
    this.statusEl.append(this.statusTextEl, this.historyBtn);
    this.barEl = document.createElement('div');
    this.barEl.className = 'ajeito-topbar';
    this.barEl.setAttribute('role', 'toolbar');
    this.barEl.setAttribute('aria-label', 'Ajeito');
    this.moreEl = document.createElement('div');
    this.moreEl.className = 'ajeito-send-more';
    this.moreEl.id = 'ajeito-more-actions';
    this.moreEl.hidden = true;
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'ajeito-send-dialog';
    this.dialog.setAttribute('aria-labelledby', 'ajeito-send-dialog-title');
    this.dialog.setAttribute('data-ajeito-scroll', 'true');
    this.dialog.addEventListener('close', () => this.focusControl(this.dialogTrigger));
    this.uiLayer.append(this.statusEl, this.barEl, this.moreEl, this.dialog);

    this.tracker = new ApplyAttempts(this.store, serverUrl, (attempt) => {
      this.render();
      if (attempt && (!this.submitting || attempt.phase === 'done' || attempt.phase === 'failed')) {
        this.callbacks.onApplyChange?.(attempt);
      }
    });
    this.store.onChange(() => this.render());
    window.visualViewport?.addEventListener('resize', () => this.positionToolbar());
    window.visualViewport?.addEventListener('scroll', () => this.positionToolbar());
    this.positionToolbar();
    this.render();
    this.statusReady = true;
  }

  public getStatusElement(): HTMLElement {
    return this.statusEl;
  }

  private positionToolbar(): void {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const center = viewport.offsetLeft + viewport.width / 2;
    const offset = window.innerHeight - viewport.offsetTop - viewport.height;
    const touch = window.matchMedia?.('(any-pointer: coarse)').matches;
    const compact = viewport.width <= (touch ? 920 : 640);
    this.barEl.classList.toggle('ajeito-toolbar-compact', compact);
    this.moreEl.classList.toggle('ajeito-toolbar-compact', compact);
    for (const [el, bottom] of [[this.barEl, 12], [this.statusEl, 62], [this.moreEl, 116]] as const) {
      el.style.left = `${center}px`;
      el.style.bottom = `${bottom + Math.max(0, offset)}px`;
      el.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
    }
  }

  public restoreAttempts(): void {
    this.tracker.restore();
    if (this.sseConnected) void this.tracker.refresh();
  }

  public handleApplyStatus(event: Partial<ApplyStatusEvent>): void {
    if (this.tracker.handleStatus(event)) return;
    if (!event?.attemptId && (event?.phase === 'done' || event?.phase === 'failed') && event.message) {
      this.setAgentStatus(event.message);
    }
  }

  public ownsAttempt(id: string): boolean {
    return this.tracker.attempts.some((attempt) => attempt.id === id);
  }

  public releaseApply(id: string): void {
    this.tracker.release(id);
  }

  public isEditMode(): boolean {
    return this.editModeEnabled;
  }

  public isMultiSelectMode(): boolean {
    return this.editModeEnabled && this.multiSelectEnabled;
  }

  public setLayersOpen(open: boolean): void {
    this.layersOpen = open;
    this.barEl.querySelector('#ajeito-btn-layers')?.setAttribute('aria-pressed', String(open));
  }

  public setHasSelection(selected: boolean): void {
    if (selected === this.hasSelection) return;
    this.hasSelection = selected;
    this.renderStatus();
  }

  public setSSEStatus(connected: boolean): void {
    this.sseConnected = connected;
    if (!connected) {
      this.agentListeners = null;
      this.automatic = false;
    }
    else void this.tracker.refresh();
    this.syncConnection();
  }

  public setAgentListeners(count: number | null, automatic: boolean): void {
    this.agentListeners = count;
    this.automatic = automatic;
    this.syncConnection();
  }

  private syncConnection(): void {
    const brand = this.barEl.querySelector('#ajeito-sse-status');
    brand?.classList.toggle('ajeito-sse-pill--connected', this.sseConnected);
    brand?.classList.toggle('ajeito-sse-pill--idle', this.agentListeners === 0 && !this.automatic);
    this.renderStatus();
  }

  public setApplyLocked(locked: boolean): void {
    this.applyLocked = locked;
  }

  public isApplyLocked(): boolean {
    return this.applyLocked;
  }

  public canShowApplyOverlay(): boolean {
    return !this.dialog.open && this.moreEl.hidden && !this.submitting && !this.checkingQueue;
  }

  public setAgentStatus(msg: string | null): void {
    this.agentMessage = msg || '';
    this.renderStatus();
  }

  public dismissInner(): boolean {
    if (this.dialog.open) {
      this.dialog.close();
      return true;
    }
    if (!this.moreEl.hidden) {
      this.toggleMore(false);
      return true;
    }
    return false;
  }

  private renderStatus(): void {
    const attempt = this.tracker.attempts[0];
    const connection = !this.sseConnected
      ? 'Servidor desconectado'
      : !this.automatic && this.agentListeners === 0 && attempt?.phase !== 'delivered' && attempt?.phase !== 'working'
        ? 'Agente fora de escuta' : '';
    const empty = this.store.getModificationCount() === 0;
    const hint = this.editModeEnabled && empty && !attempt
      ? this.hasSelection ? 'Faça um ajuste para habilitar o envio.'
        : `${SELECT_ELEMENT_HINT} Faça um ajuste para enviar.`
      : '';
    const phase = attempt ? APPLY_PHASE_LABELS[attempt.phase] : '';
    const agentMsg = this.agentMessage && !attempt ? this.agentMessage : '';
    const nextText = [phase, connection, agentMsg, hint].filter(Boolean).join(' · ');
    const hasHistory = this.tracker.attempts.length > 0;

    if (this.statusTextEl.textContent !== nextText) {
      this.statusTextEl.textContent = nextText;
    }
    this.historyBtn.hidden = !hasHistory;

    const announceText = [phase, connection, agentMsg].filter(Boolean).join(' · ');
    if (this.statusReady && announceText && announceText !== this.lastAnnouncedStatus) {
      this.lastAnnouncedStatus = announceText;
      this.callbacks.onAnnounce?.(announceText, attempt?.phase === 'failed' ? 'assertive' : 'polite');
    } else if (!this.statusReady) {
      this.lastAnnouncedStatus = announceText;
    }
  }

  public render(): void {
    this.editModeEnabled = this.store.isEditMode();
    const count = this.store.getModificationCount();
    const active = this.getActive();
    const focusId = active && this.barEl.contains(active) ? active.id : '';
    const noteSelection = active instanceof HTMLInputElement ? [active.selectionStart, active.selectionEnd] : null;
    this.barEl.innerHTML = `
      <span class="ajeito-topbar-brand" id="ajeito-sse-status" aria-hidden="true">${AjeitoIcons.sparkles(16)}<span class="ajeito-sse-dot"></span></span>
      <div class="ajeito-topbar-group" role="group" aria-label="Modo">
        <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode" aria-pressed="${this.editModeEnabled}">Editar</button>
        <button type="button" class="ajeito-btn ajeito-mode-btn" id="ajeito-btn-mode-interact" aria-pressed="${!this.editModeEnabled}">Interagir</button>
      </div>
      ${this.iconButton('layers', 'Camadas', AjeitoIcons.layers(16), `aria-pressed="${this.layersOpen}"`)}
      ${this.editModeEnabled ?
        `<button type="button" class="ajeito-btn" id="ajeito-btn-multi-select" aria-label="Selecionar vários elementos"
          aria-pressed="${this.multiSelectEnabled}">Selecionar vários</button>` : ''}
      <div class="ajeito-topbar-group ajeito-topbar-secondary">${this.secondaryButtons()}</div>
      <input type="text" class="ajeito-notes-input ajeito-topbar-secondary" id="ajeito-input-notes" placeholder="Nota para o agente"
        aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
      <button type="button" class="ajeito-btn" id="ajeito-btn-more" aria-expanded="${!this.moreEl.hidden}" aria-controls="ajeito-more-actions">Mais</button>
      <button type="button" class="ajeito-btn ajeito-badge-counter" id="ajeito-btn-review" aria-label="Revisar alterações (${count})"
        title="Revisar alterações" aria-disabled="${count === 0}">${count}</button>
      <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-btn--primary ajeito-topbar-apply" id="ajeito-btn-apply"
        aria-disabled="${count === 0 || this.submitting}" aria-busy="${this.submitting}">Ajeitar código</button>`;
    this.bindSecondary(this.barEl);
    this.onClick('mode', () => this.setMode(true));
    this.onClick('mode-interact', () => this.setMode(false));
    this.onClick('layers', () => this.callbacks.onToggleLayers?.());
    this.onClick('multi-select', () => {
      this.multiSelectEnabled = !this.multiSelectEnabled;
      this.barEl.querySelector('#ajeito-btn-multi-select')?.setAttribute('aria-pressed', String(this.multiSelectEnabled));
    });
    this.onClick('more', () => this.toggleMore(this.moreEl.hidden));
    this.onClick('review', () => this.requestReview(true));
    this.onClick('apply', () => this.requestReview(false));
    this.syncConnection();
    const next = this.focusControl(focusId);
    if (next instanceof HTMLInputElement && noteSelection) next.setSelectionRange(noteSelection[0], noteSelection[1]);
  }

  private iconButton(id: string, label: string, icon: string, attrs = '', prefix = ''): string {
    return `<button type="button" class="ajeito-icon-btn ajeito-icon-btn--lg" id="ajeito-btn-${prefix}${id}"
      aria-label="${label}" title="${label}" ${attrs}>${icon}</button>`;
  }

  private secondaryButtons(prefix = ''): string {
    const snap = this.store.getDesignFidelity() === 'snap-to-system';
    const undo = this.store.canUndo();
    const redo = this.store.canRedo();
    const clear = undo || redo || this.store.getModificationCount() > 0;
    const rows = [
      ['fidelity', 'Encaixar no grid 4/8 px', AjeitoIcons.magnet(16), `aria-pressed="${snap}"`],
      ['parent', 'Selecionar elemento pai', AjeitoIcons.cornerLeftUp(16), ''],
      ['undo', 'Desfazer', AjeitoIcons.rotateCcw(16), undo ? '' : 'disabled'],
      ['redo', 'Refazer', AjeitoIcons.rotateCw(16), redo ? '' : 'disabled'],
      ['clear', 'Descartar alterações', AjeitoIcons.trash2(16), `aria-disabled="${!clear}"`],
    ];
    return rows.map(([id, label, icon, attrs]) => prefix
      ? `<button type="button" class="ajeito-btn" id="ajeito-btn-${prefix}${id}" ${attrs}>${label}</button>`
      : this.iconButton(id, label, icon, attrs)).join('');
  }

  private onClick(id: string, listener: () => void, root = this.barEl): void {
    root.querySelector(`#ajeito-btn-${id}`)?.addEventListener('click', listener);
  }

  private bindSecondary(root: HTMLElement, prefix = ''): void {
    const bind = (id: string, fn: () => void) => this.onClick(prefix + id, fn, root);
    bind('fidelity', () => {
      const snap = this.store.getDesignFidelity() === 'snap-to-system';
      this.store.setDesignFidelity(snap ? 'exact-pixel' : 'snap-to-system');
      root.querySelector(`#ajeito-btn-${prefix}fidelity`)?.setAttribute('aria-pressed', String(!snap));
    });
    bind('parent', () => this.callbacks.onSelectParent());
    bind('undo', () => { this.callbacks.onUndo(); if (prefix) this.toggleMore(false); });
    bind('redo', () => { this.callbacks.onRedo(); if (prefix) this.toggleMore(false); });
    bind('clear', () => this.confirmDiscard(`ajeito-btn-${prefix}clear`));
    const notes = root.querySelector<HTMLInputElement>(`#ajeito-input-${prefix}notes`);
    notes?.addEventListener('input', () => this.store.setUserNotes(notes.value));
  }

  private getActive(): HTMLElement | null {
    return (this.uiLayer.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null;
  }

  public focusControl(id: string): HTMLElement | null {
    if (!id) return null;
    const control = this.uiLayer.querySelector<HTMLElement>(`#${id}`);
    if (!control || control instanceof HTMLButtonElement && control.disabled || !control.getClientRects().length) return null;
    control.focus({ preventScroll: true });
    return control;
  }

  private setMode(enabled: boolean): void {
    if (this.editModeEnabled === enabled) return;
    if (!enabled) this.multiSelectEnabled = false;
    this.store.setEditMode(enabled);
    this.callbacks.onToggleEditMode(enabled);
  }

  private toggleMore(open: boolean): void {
    this.moreEl.hidden = !open;
    this.barEl.querySelector('#ajeito-btn-more')?.setAttribute('aria-expanded', String(open));
    if (!open) {
      this.render();
      this.focusControl('ajeito-btn-more');
      return;
    }
    this.moreEl.innerHTML = `
      <div class="ajeito-compact-actions">
        <input type="text" class="ajeito-notes-input" id="ajeito-input-more-notes" placeholder="Nota para o agente"
          aria-label="Nota para o agente (opcional)" value="${escapeHtmlLabel(this.store.getUserNotes())}">
        ${this.secondaryButtons('more-')}
      </div>
      ${this.editModeEnabled && this.callbacks.onToggleReferenceGuides ? `<button type="button" class="ajeito-btn" id="ajeito-btn-reference-guides"
        aria-pressed="${Boolean(this.callbacks.areReferenceGuidesEnabled?.())}">Guias de régua</button>` : ''}
      ${this.callbacks.onScreenPreview ? '<button type="button" class="ajeito-btn" id="ajeito-btn-screen-preview">Presets de tela</button>' : ''}
      ${this.callbacks.onToggleKeepToastsOpen ? `<button type="button" class="ajeito-btn" id="ajeito-btn-keep-toasts"
        aria-pressed="${Boolean(this.callbacks.getKeepToastsOpen?.())}">Manter notificações abertas</button>` : ''}
      <button type="button" class="ajeito-btn" id="ajeito-btn-shortcuts">Ações e atalhos</button>
      <button type="button" class="ajeito-btn" id="ajeito-btn-more-close">Fechar</button>`;
    this.bindSecondary(this.moreEl, 'more-');
    this.onClick('reference-guides', () => {
      this.callbacks.onToggleReferenceGuides?.();
      this.toggleMore(false);
    }, this.moreEl);
    this.onClick('screen-preview', () => {
      this.toggleMore(false);
      this.callbacks.onScreenPreview?.();
    }, this.moreEl);
    this.onClick('keep-toasts', () => {
      const keep = Boolean(this.callbacks.onToggleKeepToastsOpen?.());
      this.moreEl.querySelector('#ajeito-btn-keep-toasts')?.setAttribute('aria-pressed', String(keep));
      this.callbacks.onAnnounce?.(
        keep ? 'Notificações mantidas abertas.' : 'Fechamento automático de notificações reativado.',
        'polite'
      );
    }, this.moreEl);
    this.onClick('more-close', () => this.toggleMore(false), this.moreEl);
    this.onClick('shortcuts', () => {
      this.toggleMore(false);
      this.showDialog('Ações e atalhos', `<ul>
        <li>Alt+L abre ou fecha Camadas. Use setas para navegar e Enter ou Espaço para selecionar.</li>
        <li>Selecionar vários permite adicionar ou remover itens no canvas e em Camadas. Shift+clique e Shift+Enter em Camadas também funcionam.</li>
        <li>Duplo clique edita texto. Enter confirma e Esc cancela.</li>
        <li>No canvas, Shift+Enter seleciona o pai, Enter seleciona o filho e as setas ajustam a posição.</li>
        <li>Ctrl+Z ou Cmd+Z desfaz. Adicione Shift para refazer.</li>
        <li>Em Mais → Guias de régua, arraste da borda superior ou esquerda para criar uma guia. Com a régua focada, Enter também cria. No marcador, use as setas para mover e Delete para remover.</li>
        <li>No HUD → Grid, ative a edição de divisões e arraste ou use as setas. Para mover um item entre células, ative o modo no Grid do item.</li>
        <li>No HUD → Estrutura, escolha Mover para container e selecione o destino no canvas ou em Camadas.</li>
      </ul>`, 'ajeito-btn-more');
    }, this.moreEl);
    const first = this.moreEl.querySelector<HTMLElement>('#ajeito-input-more-notes');
    (first?.getClientRects().length ? first : this.moreEl.querySelector<HTMLElement>('#ajeito-btn-reference-guides, #ajeito-btn-shortcuts'))?.focus();
  }

  private showDialog(title: string, body: string, trigger: string): void {
    this.dialogTrigger = trigger;
    this.dialog.innerHTML = `<h2 id="ajeito-send-dialog-title">${escapeHtmlLabel(title)}</h2>${body}
      <button type="button" class="ajeito-btn" data-close>Cancelar</button>`;
    this.dialog.querySelector('[data-close]')?.addEventListener('click', () => this.dialog.close());
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.querySelector<HTMLElement>('[data-close]')?.focus();
  }

  private confirmDiscard(trigger: string): void {
    const count = this.store.getModificationCount();
    if (!count && !this.store.canUndo() && !this.store.canRedo()) return;
    const pending = this.tracker.attempts.some((item) => item.payload && item.phase !== 'failed');
    this.showDialog('Descartar alterações', `<p>Descartar o rascunho de ${count} ${count === 1 ? 'elemento' : 'elementos'}?</p>
      ${pending ? '<p>O envio em curso continua no agente.</p>' : ''}
      <button type="button" class="ajeito-btn" data-confirm>Descartar alterações</button>`, trigger);
    this.dialog.querySelector('[data-confirm]')?.addEventListener('click', () => {
      this.dialog.close();
      if (this.callbacks.onClearSession) this.callbacks.onClearSession();
      else this.store.clearSession(true);
    });
  }

  private requestReview(explicit: boolean): void {
    if (this.submitting || this.checkingQueue || this.applyLocked || !this.store.getModificationCount()) return;
    const payload = structuredClone(this.store.buildPayload());
    if (!payload.modifications.length) return;
    if (explicit || payload.modifications.some((mod) => mod.targetScope !== 'instance-only' || mod.structureActions?.length || mod.componentPropsDiff?.length)) {
      const queue = this.tracker.queue;
      this.review(payload, explicit ? 'ajeito-btn-review' : 'ajeito-btn-apply',
        queue && queue.expiresAt > Date.now() ? queue : undefined);
    } else {
      void this.confirmSend(payload, 'ajeito-btn-apply');
    }
  }

  private fingerprint(payload: AjeitoPayload): string {
    const { timestamp: _timestamp, ...changes } = payload;
    return JSON.stringify(changes);
  }

  private review(payload: AjeitoPayload, trigger: string, queue?: ApplyQueue, updated = false): void {
    const plan = buildApplyPlan(payload, true);
    this.showDialog('Revisar alterações', `
      ${updated ? '<p>O rascunho mudou. Confira a versão atual.</p>' : ''}
      ${queue ? '<p>Já existe um pedido na fila. Enviar este lote substitui o pedido que aguarda o agente.</p>' : ''}
      <p>${plan.items.length} ${plan.items.length === 1 ? 'elemento com alterações' : 'elementos com alterações'}</p>
      ${payload.userNotes ? `<p>Nota para o agente · ${escapeHtmlLabel(payload.userNotes)}</p>` : ''}
      ${plan.items.length > 1 ? '<button type="button" class="ajeito-btn" data-expand>Mostrar todos os detalhes</button>' : ''}
      <ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(plan)}</ul>
      <button type="button" class="ajeito-btn ajeito-btn--primary" data-confirm>${queue ? 'Substituir e enviar' : 'Confirmar envio'}</button>`, trigger);
    if (updated) {
      this.callbacks.onAnnounce?.('O rascunho mudou. Confira a versão atual.', 'polite');
    }
    this.dialog.querySelector('[data-confirm]')?.addEventListener('click', () => void this.confirmSend(payload, trigger, queue));
    this.dialog.querySelector('[data-expand]')?.addEventListener('click', () => {
      for (const details of this.dialog.querySelectorAll('details')) details.open = true;
    });
  }

  private async confirmSend(reviewed: AjeitoPayload, trigger: string, replacement?: ApplyQueue): Promise<void> {
    if (this.submitting || this.checkingQueue) return;
    this.checkingQueue = true;
    const dialogWasOpen = this.dialog.open;
    const queue = await this.tracker.refresh();
    this.checkingQueue = false;
    if (dialogWasOpen && !this.dialog.open) return;
    const current = structuredClone(this.store.buildPayload());
    if (!current.modifications.length) {
      if (this.dialog.open) this.dialog.close();
      return;
    }
    const changed = this.fingerprint(reviewed) !== this.fingerprint(current);
    if (changed || queue && queue.attemptId !== replacement?.attemptId) {
      this.review(current, trigger, queue ?? undefined, changed);
      return;
    }
    if (this.dialog.open) this.dialog.close();
    const alerts = this.store.countContrastAlerts(current);
    if (alerts) this.callbacks.onToast(`Contraste abaixo de AA em ${alerts} ${alerts === 1 ? 'elemento' : 'elementos'}.`, 'warning', 4000);
    this.submitting = true;
    this.render();
    try {
      if (!await this.tracker.submit(current, replacement?.attemptId)) {
        this.callbacks.onToast('O navegador não conseguiu guardar uma cópia recuperável do pedido.', 'error');
        this.showCopy(current, trigger);
      }
    } finally {
      this.submitting = false;
      this.render();
      const latest = this.tracker.attempts[0];
      if (latest) this.callbacks.onApplyChange?.(latest);
    }
  }

  public submitPayloadToAgent(): void {
    this.requestReview(false);
  }

  private showHistory(): void {
    const trigger = 'ajeito-apply-history';
    this.showDialog('Envios', this.tracker.attempts.map((item, i) => `<section class="ajeito-send-entry">
      <h3>${APPLY_PHASE_LABELS[item.phase]} · ${escapeHtmlLabel(new Date(item.startedAt).toLocaleTimeString('pt-BR'))}</h3>
      ${item.message ? `<p>${escapeHtmlLabel(item.message)}</p>` : ''}
      ${item.expiresAt ? `<p>Fila até ${escapeHtmlLabel(new Date(item.expiresAt).toLocaleTimeString('pt-BR'))}</p>` : ''}
      ${item.phase === 'queued' && !item.automatic ? '<p>No chat do projeto, envie <strong>aplica o ajeito</strong> para retomar este envio.</p>' : ''}
      ${item.payload ? `<button type="button" class="ajeito-btn" data-copy="${i}">Copiar alterações</button>
        ${['uncertain', 'failed'].includes(item.phase) ? `<button type="button" class="ajeito-btn" data-recover="${i}">Recuperar alterações</button>` : ''}
        <details><summary>Ver alterações</summary><ul class="ajeito-apply-plan-list">${renderApplyPlanHtml(buildApplyPlan(item.payload, true))}</ul></details>` : ''}
      </section>`).join(''), trigger);
    const snapshots = [...this.tracker.attempts];
    for (const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-copy], [data-recover]')) {
      const item = snapshots[Number(button.dataset.copy ?? button.dataset.recover)];
      button.addEventListener('click', () => {
        if (!item.payload) return;
        if (button.dataset.copy !== undefined) void this.copy(item.payload, trigger);
        else {
          const result = this.store.recoverApplyDraft(item.payload);
          this.dialog.close();
          this.callbacks.onToast(result.skipped
            ? 'Os ajustes mais recentes foram preservados. O lote original segue disponível em Envios.'
            : 'Alterações recuperadas no rascunho.', 'info', 5000);
        }
      });
    }
  }

  private copyText(payload: AjeitoPayload): string {
    return ['Aplique este payload do Ajeito no código-fonte.', '```json', JSON.stringify(payload, null, 2), '```'].join('\n');
  }

  private async copy(payload: AjeitoPayload, trigger: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.copyText(payload));
      this.callbacks.onToast('Alterações copiadas.', 'success');
    } catch {
      this.showCopy(payload, trigger);
    }
  }

  private showCopy(payload: AjeitoPayload, trigger: string): void {
    this.showDialog('Copiar alterações', '<p>Selecione o texto abaixo e use Ctrl+C ou Cmd+C.</p><textarea readonly aria-label="Alterações para copiar"></textarea>', trigger);
    const text = this.dialog.querySelector('textarea');
    if (!text) return;
    text.value = this.copyText(payload);
    text.focus();
    text.select();
  }
}
