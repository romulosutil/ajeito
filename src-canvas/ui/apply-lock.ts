import type { AjeitoPayload, ApplyStatusEvent, ApplyStatusPhase } from '../types/schema';
import type { InteractionLock } from '../core/interaction-lock';
import { buildApplyPlan, renderApplyPlanHtml } from './apply-plan';

type LockPhase = Extract<ApplyStatusPhase, 'queued' | 'delivered' | 'working'>;
type ReleaseReason = 'user' | 'done' | 'failed' | 'timeout';

export interface ApplyLockDeps {
  guard: InteractionLock;
  onToast: (message: string, variant: 'info' | 'success' | 'error', durationMs?: number) => void;
  onLockChange?: (locked: boolean) => void;
  onRelease?: (id: string) => void;
  now?: () => number;
}

const LOCK_PHASE_TITLES: Record<LockPhase, string> = {
  queued: 'Na fila',
  delivered: 'Agente recebeu · preparando',
  working: 'Aplicando no código',
};

const LOCK_STATUS: Record<LockPhase, string> = {
  queued: 'O pedido aguarda um agente.',
  delivered: 'O agente está lendo o pedido.',
  working: 'O agente está editando os arquivos.',
};

export function formatElapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Apresenta a tentativa acompanhada na barra e bloqueia a interação até liberar. */
export class ApplyLock {
  private state: { attemptId?: string; sessionId: string; startedAt: number; phase: LockPhase } | null = null;
  private root: HTMLElement | null = null;
  private tick: ReturnType<typeof setInterval> | undefined;
  private previousFocus: HTMLElement | null = null;

  constructor(private container: ShadowRoot | HTMLElement, private deps: ApplyLockDeps) {}

  public isLocked(): boolean {
    return this.state !== null;
  }

  public matches(id: string): boolean {
    return this.state?.attemptId === id;
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }

  public open(payload: AjeitoPayload, delivered?: number, startedAt = this.now()): void {
    if (this.state) return;
    this.state = { attemptId: payload.attemptId, sessionId: payload.sessionId, startedAt, phase: delivered === 0 ? 'queued' : 'delivered' };
    this.previousFocus = (this.container as ShadowRoot).activeElement as HTMLElement | null || document.activeElement as HTMLElement | null;
    const root = document.createElement('div');
    root.className = 'ajeito-apply-lock';
    root.setAttribute('data-ajeito-ignore', 'true');
    root.innerHTML = `
      <div class="ajeito-apply-lock-card" role="dialog" aria-modal="true" aria-labelledby="ajeito-apply-lock-title" aria-describedby="ajeito-apply-lock-status" tabindex="-1">
        <div class="ajeito-apply-lock-head">
          <span class="ajeito-apply-lock-spinner" aria-hidden="true"></span>
          <h2 class="ajeito-apply-lock-title" id="ajeito-apply-lock-title"></h2>
          <span class="ajeito-apply-lock-timer" role="timer" aria-label="Tempo decorrido"></span>
        </div>
        <p class="ajeito-apply-lock-status" id="ajeito-apply-lock-status" aria-live="polite"></p>
        <div class="ajeito-apply-lock-plan">
          <div class="ajeito-apply-lock-plan-label">Alterações enviadas</div>
          <ul class="ajeito-apply-plan-list" data-ajeito-scroll="true">${renderApplyPlanHtml(buildApplyPlan(payload))}</ul>
        </div>
        <p class="ajeito-apply-lock-help">Você pode liberar a tela enquanto o agente continua aplicando.</p>
        <div class="ajeito-apply-lock-actions">
          <button type="button" class="ajeito-btn ajeito-btn--lg ajeito-apply-lock-release" id="ajeito-apply-lock-release">Liberar tela</button>
        </div>
      </div>`;
    this.container.appendChild(root);
    this.root = root;
    root.querySelector('#ajeito-apply-lock-release')?.addEventListener('click', () => this.release('user'));
    const card = root.querySelector<HTMLElement>('.ajeito-apply-lock-card');
    if (card) {
      this.deps.guard.lock(card, () => this.release('user'));
      card.focus({ preventScroll: true });
    }
    this.renderState();
    this.tick = setInterval(() => this.renderTimer(), 1000);
    this.deps.onLockChange?.(true);
  }

  public handleApplyStatus(event: Partial<ApplyStatusEvent> | null | undefined): void {
    const current = this.state;
    if (!current || !event?.phase || event.attemptId !== current.attemptId) return;
    if (event.sessionId && event.sessionId !== current.sessionId) return;
    if (event.phase === 'failed' || event.phase === 'done') {
      this.release(event.phase, event.message);
      return;
    }
    if (current.phase === 'working' && event.phase !== 'working') return;
    current.phase = event.phase;
    this.renderState(event.message);
  }

  public release(reason: ReleaseReason, message?: string | null, toast = true): void {
    if (!this.state) return;
    const id = this.state.attemptId;
    this.state = null;
    clearInterval(this.tick);
    this.deps.guard.unlock();
    this.root?.remove();
    this.root = null;
    if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
    this.previousFocus = null;
    this.deps.onLockChange?.(false);
    if (id && reason === 'user') this.deps.onRelease?.(id);
    if (!toast) return;
    if (reason === 'done') this.deps.onToast(message || 'Código atualizado.', 'success', 4000);
    else if (reason === 'failed') this.deps.onToast(message || 'O agente não conseguiu aplicar.', 'error', 6000);
    else if (reason === 'user') this.deps.onToast('Tela liberada. O agente pode continuar aplicando.', 'info', 3500);
  }

  private renderState(message?: string): void {
    if (!this.state || !this.root) return;
    const phase = this.state.phase;
    this.root.setAttribute('data-phase', phase);
    const title = this.root.querySelector('.ajeito-apply-lock-title');
    if (title) title.textContent = LOCK_PHASE_TITLES[phase];
    const status = this.root.querySelector('.ajeito-apply-lock-status');
    if (status) status.textContent = message || LOCK_STATUS[phase];
    this.renderTimer();
  }

  private renderTimer(): void {
    const timer = this.root?.querySelector('.ajeito-apply-lock-timer');
    if (timer && this.state) timer.textContent = formatElapsed(this.now() - this.state.startedAt);
  }
}
