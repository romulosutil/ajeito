/**
 * Ajeito — Overlay "aplicando no código" (trava a tela enquanto o agente aplica o payload)
 * Abre logo depois que `POST /apply` responde OK (entregue a um agente ou na fila) e fica até o
 * `apply-status` `done`/`failed` (SSE), o timeout de segurança (10 min) ou o botão "Liberar tela".
 * Mostra a fase, a última mensagem do agente, o tempo decorrido e o PLANO (montado no cliente a partir
 * do payload, sem esperar o LLM). Enquanto aberto, a `InteractionLock` bloqueia ponteiro, roda e
 * teclado na página e no canvas. O estado vive em `sessionStorage` (`ajeito-apply-lock`): o agente
 * edita arquivos, o HMR/reload remonta o canvas e o overlay reaparece até o `done`.
 */

import type { AjeitoPayload, ApplyStatusEvent, ApplyStatusPhase } from '../types/schema';
import type { InteractionLock } from '../core/interaction-lock';
import type { ApplyPlan } from './apply-plan';
import { buildApplyPlan, renderApplyPlanHtml, sanitizeApplyPlan } from './apply-plan';

export const APPLY_LOCK_STORAGE_KEY = 'ajeito-apply-lock';
/** Sem `done`/`failed` em 10 min, a tela destrava sozinha (com aviso). */
export const APPLY_LOCK_TIMEOUT_MS = 10 * 60 * 1000;
/** `apply-status` que chega até 5 s ANTES da resposta do `/apply` (corrida do SSE) ainda vale. */
const EARLY_STATUS_WINDOW_MS = 5000;

export type ApplyLockPhase = Extract<ApplyStatusPhase, 'queued' | 'delivered' | 'working'>;
export type ApplyLockToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ApplyLockState {
  sessionId: string | null;
  startedAt: number;
  phase: ApplyLockPhase;
  lastMessage: string | null;
  plan: ApplyPlan;
}

export interface ApplyLockDeps {
  guard: InteractionLock;
  onToast: (msg: string, variant: ApplyLockToastVariant, durationMs?: number) => void;
  /** Avisado ao travar/destravar (a barra desabilita o "Ajeitar código"). */
  onLockChange?: (locked: boolean) => void;
  now?: () => number;
}

const PHASE_TITLES: Record<ApplyLockPhase, string> = {
  queued: 'Na fila: aguardando o agente',
  delivered: 'Agente recebeu · preparando',
  working: 'Aplicando no código',
};

const PHASE_DEFAULT_STATUS: Record<ApplyLockPhase, string> = {
  queued: 'O pedido está guardado no servidor até um agente pegar.',
  delivered: 'O agente está lendo o pedido.',
  working: 'O agente está editando os arquivos.',
};

const HELP_QUEUED = 'Nenhum agente em escuta. Peça no chat: aplica o ajeito.';
const HELP_DEFAULT = 'A tela fica travada para nada mudar no meio. Liberar não desfaz nada.';

/** mm:ss (minutos podem passar de 59). */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function storage(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

function isLockPhase(v: unknown): v is ApplyLockPhase {
  return v === 'queued' || v === 'delivered' || v === 'working';
}

export class ApplyLock {
  private container: ShadowRoot | HTMLElement;
  private deps: ApplyLockDeps;
  private state: ApplyLockState | null = null;
  private rootEl: HTMLElement | null = null;
  private cardEl: HTMLElement | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private deadlineTimer: ReturnType<typeof setTimeout> | null = null;
  private previousFocus: HTMLElement | null = null;
  /** Último `apply-status` recebido com a tela livre (pode chegar antes da resposta do `/apply`). */
  private earlyStatus: { evt: Partial<ApplyStatusEvent>; at: number } | null = null;

  constructor(container: ShadowRoot | HTMLElement, deps: ApplyLockDeps) {
    this.container = container;
    this.deps = deps;
  }

  private now(): number {
    return this.deps.now ? this.deps.now() : Date.now();
  }

  public isLocked(): boolean {
    return this.state !== null;
  }

  public getState(): ApplyLockState | null {
    return this.state ? { ...this.state, plan: { ...this.state.plan, items: [...this.state.plan.items] } } : null;
  }

  /**
   * Abre o overlay para o payload aceito pelo servidor. `delivered`: `deliveredToListeners` do `/apply`
   * (0 = fila; `undefined` = servidor antigo, tratado como entregue).
   */
  public open(payload: AjeitoPayload, delivered?: number): void {
    const phase: ApplyLockPhase = delivered === 0 ? 'queued' : 'delivered';
    this.start({
      sessionId: typeof payload?.sessionId === 'string' ? payload.sessionId : null,
      startedAt: this.now(),
      phase,
      lastMessage: null,
      plan: buildApplyPlan(payload),
    });
    const early = this.earlyStatus;
    this.earlyStatus = null;
    if (early && this.now() - early.at <= EARLY_STATUS_WINDOW_MS && isLockPhase(early.evt.phase)) {
      this.handleApplyStatus(early.evt);
    }
  }

  /** Restaura o overlay salvo (reload/HMR no meio da aplicação). Devolve true se reabriu. */
  public restore(): boolean {
    const store = storage();
    if (!store) return false;
    let raw: string | null = null;
    try {
      raw = store.getItem(APPLY_LOCK_STORAGE_KEY);
    } catch {
      return false;
    }
    if (!raw) return false;
    let data: Partial<ApplyLockState> | null = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
    const startedAt = data && typeof data.startedAt === 'number' ? data.startedAt : NaN;
    const age = this.now() - startedAt;
    if (!data || !Number.isFinite(startedAt) || age < 0 || age >= APPLY_LOCK_TIMEOUT_MS || !isLockPhase(data.phase)) {
      this.clearStorage();
      return false;
    }
    this.start({
      sessionId: typeof data.sessionId === 'string' ? data.sessionId : null,
      startedAt,
      phase: data.phase,
      lastMessage: typeof data.lastMessage === 'string' ? data.lastMessage : null,
      plan: sanitizeApplyPlan(data.plan),
    });
    return true;
  }

  /** Evento SSE `apply-status`. */
  public handleApplyStatus(evt: Partial<ApplyStatusEvent> | null | undefined): void {
    if (!evt || typeof evt !== 'object') return;
    const phase = evt.phase;
    const message = typeof evt.message === 'string' && evt.message.trim() ? evt.message.trim() : null;
    if (!this.state) {
      if (isLockPhase(phase)) this.earlyStatus = { evt, at: this.now() };
      return;
    }
    // Status de outra sessão (outra aba) não mexe neste overlay.
    if (evt.sessionId && this.state.sessionId && evt.sessionId !== this.state.sessionId) return;
    if (phase === 'done') {
      this.release('done', message);
      return;
    }
    if (phase === 'failed') {
      this.release('failed', message);
      return;
    }
    if (!isLockPhase(phase)) return;
    // `queued`/`delivered` atrasados não fazem a fase voltar depois que o agente começou a trabalhar.
    if (!(this.state.phase === 'working' && phase !== 'working')) this.state.phase = phase;
    if (message) this.state.lastMessage = message;
    this.persist();
    this.renderState();
  }

  /** Evento legado `agent-status {message}`: só atualiza a linha de status. */
  public handleAgentStatus(message: string | null | undefined): void {
    if (!this.state || typeof message !== 'string' || !message.trim()) return;
    this.state.lastMessage = message.trim();
    this.persist();
    this.renderState();
  }

  /** Toast legado `kind: 'applied'` (verify antigo): vale como `done`. O toast já foi exibido. */
  public handleLegacyApplied(): void {
    if (this.state) this.release('done', null, false);
  }

  /** Destrava (o que já foi aplicado fica; nada é desfeito). */
  public release(
    reason: 'user' | 'done' | 'failed' | 'timeout',
    message: string | null = null,
    toast = true
  ): void {
    if (!this.state) return;
    this.state = null;
    this.clearTimers();
    this.clearStorage();
    this.deps.guard.unlock();
    this.rootEl?.remove();
    this.rootEl = null;
    this.cardEl = null;
    this.restoreFocus();
    this.deps.onLockChange?.(false);
    if (!toast) return;
    if (reason === 'done') this.deps.onToast(message || 'Código atualizado.', 'success', 4000);
    else if (reason === 'failed') this.deps.onToast(message || 'O agente não conseguiu aplicar.', 'error', 6000);
    else if (reason === 'timeout')
      this.deps.onToast('O agente não respondeu em 10 min. Tela liberada.', 'warning', 6000);
    else this.deps.onToast('Tela liberada. O agente pode continuar aplicando.', 'info', 3500);
  }

  private start(state: ApplyLockState): void {
    if (this.state) this.release('user', null, false);
    this.state = state;
    this.persist();
    this.mount();
    this.renderState();
    this.scheduleTimers();
    this.deps.onLockChange?.(true);
  }

  private mount(): void {
    const doc = typeof document !== 'undefined' ? document : null;
    if (!doc) return;
    const root = doc.createElement('div');
    root.className = 'ajeito-apply-lock';
    root.setAttribute('data-ajeito-ignore', 'true');
    root.innerHTML = `
      <div class="ajeito-apply-lock-card" role="dialog" aria-modal="true" aria-labelledby="ajeito-apply-lock-title" aria-describedby="ajeito-apply-lock-status" tabindex="-1">
        <div class="ajeito-apply-lock-head">
          <span class="ajeito-apply-lock-spinner" aria-hidden="true"></span>
          <h2 class="ajeito-apply-lock-title" id="ajeito-apply-lock-title"></h2>
          <span class="ajeito-apply-lock-timer" role="timer" aria-label="Tempo decorrido">00:00</span>
        </div>
        <p class="ajeito-apply-lock-status" id="ajeito-apply-lock-status" aria-live="polite"></p>
        <div class="ajeito-apply-lock-plan">
          <div class="ajeito-apply-lock-plan-label">O que vai mudar</div>
          <ul class="ajeito-apply-plan-list" data-ajeito-scroll="true"></ul>
        </div>
        <p class="ajeito-apply-lock-help"></p>
        <div class="ajeito-apply-lock-actions">
          <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-apply-lock-release" id="ajeito-apply-lock-release">Liberar tela</button>
        </div>
      </div>`;
    this.container.appendChild(root);
    this.rootEl = root;
    this.cardEl = root.querySelector('.ajeito-apply-lock-card') as HTMLElement | null;

    const list = root.querySelector('.ajeito-apply-plan-list') as HTMLElement | null;
    const planHtml = this.state ? renderApplyPlanHtml(this.state.plan) : '';
    if (list) list.innerHTML = planHtml;
    const planBox = root.querySelector('.ajeito-apply-lock-plan') as HTMLElement | null;
    if (planBox && !planHtml) planBox.hidden = true;

    root.querySelector('#ajeito-apply-lock-release')?.addEventListener('click', () => this.release('user'));

    if (this.cardEl) {
      this.deps.guard.lock(this.cardEl);
      this.previousFocus = this.findActiveElement();
      this.cardEl.focus?.({ preventScroll: true });
    }
  }

  private findActiveElement(): HTMLElement | null {
    const docActive = (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null;
    const shadowActive = (this.container as ShadowRoot).activeElement as HTMLElement | null | undefined;
    return shadowActive || docActive || null;
  }

  private restoreFocus(): void {
    const prev = this.previousFocus;
    this.previousFocus = null;
    try {
      if (prev && prev.isConnected !== false && typeof prev.focus === 'function') prev.focus({ preventScroll: true });
    } catch {
      // foco anterior sumiu: ignora
    }
  }

  private renderState(): void {
    const s = this.state;
    const root = this.rootEl;
    if (!s || !root) return;
    root.setAttribute('data-phase', s.phase);
    const title = root.querySelector('.ajeito-apply-lock-title') as HTMLElement | null;
    if (title) title.textContent = PHASE_TITLES[s.phase];
    const status = root.querySelector('.ajeito-apply-lock-status') as HTMLElement | null;
    const statusText = s.lastMessage || PHASE_DEFAULT_STATUS[s.phase];
    if (status && status.textContent !== statusText) status.textContent = statusText;
    const help = root.querySelector('.ajeito-apply-lock-help') as HTMLElement | null;
    if (help) help.textContent = s.phase === 'queued' ? HELP_QUEUED : HELP_DEFAULT;
    this.renderTimer();
  }

  private renderTimer(): void {
    if (!this.state || !this.rootEl) return;
    const timer = this.rootEl.querySelector('.ajeito-apply-lock-timer') as HTMLElement | null;
    if (timer) timer.textContent = formatElapsed(this.now() - this.state.startedAt);
  }

  private scheduleTimers(): void {
    this.clearTimers();
    if (!this.state) return;
    const remaining = Math.max(0, APPLY_LOCK_TIMEOUT_MS - (this.now() - this.state.startedAt));
    this.deadlineTimer = setTimeout(() => this.release('timeout'), remaining);
    this.tickTimer = setInterval(() => {
      if (!this.state) return;
      if (this.now() - this.state.startedAt >= APPLY_LOCK_TIMEOUT_MS) {
        this.release('timeout');
        return;
      }
      this.renderTimer();
    }, 1000);
  }

  private clearTimers(): void {
    if (this.tickTimer !== null) clearInterval(this.tickTimer);
    if (this.deadlineTimer !== null) clearTimeout(this.deadlineTimer);
    this.tickTimer = null;
    this.deadlineTimer = null;
  }

  private persist(): void {
    const store = storage();
    if (!store || !this.state) return;
    try {
      store.setItem(APPLY_LOCK_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // quota/modo privado: o overlay só não sobrevive ao reload
    }
  }

  private clearStorage(): void {
    const store = storage();
    if (!store) return;
    try {
      store.removeItem(APPLY_LOCK_STORAGE_KEY);
    } catch {
      // ignora
    }
  }
}
