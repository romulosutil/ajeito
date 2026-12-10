import type { AjeitoPayload, ApplyStatusEvent } from '../types/schema';
import type { InteractionLock } from '../core/interaction-lock';
import { buildApplyPlan, renderApplyPlanHtml } from './apply-plan';
import { openModalDialog, restoreFocus } from './overlay-a11y';

type ReleaseReason = 'user' | 'done' | 'failed' | 'timeout';

export interface ApplyLockDeps {
  guard: InteractionLock;
  onToast: (message: string, variant: 'info' | 'success' | 'error', durationMs?: number) => void;
  onLockChange?: (locked: boolean) => void;
  onRelease?: (id: string) => void;
  now?: () => number;
}

export function formatElapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Apresenta a tentativa acompanhada na barra e bloqueia a interação até liberar. */
export class ApplyLock {
  private state: { attemptId?: string; sessionId: string; startedAt: number } | null = null;
  private root: HTMLDialogElement | null = null;
  private closeModal: (() => void) | null = null;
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

  public open(payload: AjeitoPayload, startedAt = this.now()): void {
    if (this.state) return;
    this.state = { attemptId: payload.attemptId, sessionId: payload.sessionId, startedAt };
    this.previousFocus = (this.container as ShadowRoot).activeElement as HTMLElement | null || document.activeElement as HTMLElement | null;
    const root = document.createElement('dialog');
    root.className = 'ajeito-apply-lock';
    root.setAttribute('data-ajeito-ignore', 'true');
    root.setAttribute('aria-labelledby', 'ajeito-apply-lock-title');
    root.setAttribute('aria-describedby', 'ajeito-apply-lock-status');
    root.setAttribute('tabindex', '-1');
    root.innerHTML = `
      <div class="ajeito-apply-lock-card">
        <div class="ajeito-apply-lock-head">
          <span class="ajeito-apply-lock-spinner" aria-hidden="true"></span>
          <h2 class="ajeito-apply-lock-title" id="ajeito-apply-lock-title">Aplicando no código</h2>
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
    root.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.release('user');
    });
    root.querySelector('#ajeito-apply-lock-release')?.addEventListener('click', () => this.release('user'));
    this.closeModal = openModalDialog(root);
    this.deps.guard.lock(root, () => this.release('user'));
    root.focus({ preventScroll: true });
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
    if (event.phase === 'working') this.renderState(event.message);
  }

  public release(reason: ReleaseReason, message?: string | null, toast = true): void {
    if (!this.state) return;
    const id = this.state.attemptId;
    this.state = null;
    clearInterval(this.tick);
    this.deps.guard.unlock();
    this.closeModal?.();
    this.closeModal = null;
    this.root?.remove();
    this.root = null;
    restoreFocus(this.previousFocus);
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
    const status = this.root.querySelector('.ajeito-apply-lock-status');
    if (status) status.textContent = message || 'O agente está editando os arquivos.';
    this.renderTimer();
  }

  private renderTimer(): void {
    const timer = this.root?.querySelector('.ajeito-apply-lock-timer');
    if (timer && this.state) timer.textContent = formatElapsed(this.now() - this.state.startedAt);
  }
}
