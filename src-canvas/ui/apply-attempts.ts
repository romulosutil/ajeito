import type { AjeitoPayload, ApplyStatusEvent, ApplyStatusPhase } from '../types/schema';
import type { SessionStore } from '../core/session-store';

const CONFIRMATION_MS = 10 * 60 * 1000;
const START_CONFIRMATION_MS = 30 * 1000;
const PHASE_ORDER: ApplyStatusPhase[] = ['queued', 'delivered', 'working', 'done', 'failed'];

export interface ApplyAttempt {
  id: string;
  sessionId: string;
  payload: AjeitoPayload | null;
  startedAt: number;
  acceptedAt?: number;
  deliveryAt?: number;
  workingAt?: number;
  phase: ApplyStatusPhase | 'sending' | 'uncertain';
  message?: string;
  expiresAt?: number;
  automatic?: boolean;
  released?: boolean;
}

export interface ApplyQueue {
  attemptId: string;
  expiresAt: number;
}

export const APPLY_PHASE_LABELS: Record<ApplyAttempt['phase'], string> = {
  sending: 'Enviando',
  queued: 'Na fila',
  delivered: 'Aguardando início da aplicação',
  working: 'Aplicando',
  done: 'Concluído',
  failed: 'Falhou',
  uncertain: 'Sem confirmação',
};

function confirmationDeadline(item: ApplyAttempt, phase = item.phase, expiresAt = item.expiresAt): number {
  switch (phase) {
    case 'queued': return expiresAt ?? item.startedAt + CONFIRMATION_MS;
    case 'delivered': return (item.deliveryAt ?? item.startedAt) + START_CONFIRMATION_MS;
    case 'working': return (item.workingAt ?? item.deliveryAt ?? item.startedAt) + CONFIRMATION_MS;
    default: return Infinity;
  }
}

function confirmationExpiredMessage(phase: ApplyAttempt['phase']): string {
  if (phase === 'delivered') {
    return 'O pedido chegou ao terminal, mas o agente ainda não confirmou o início. Você pode recuperar ou copiar o pedido.';
  }
  return 'O prazo de acompanhamento terminou. Você pode recuperar ou copiar o pedido.';
}

export class ApplyAttempts {
  public attempts: ApplyAttempt[] = [];
  public queue: ApplyQueue | null = null;
  private deadline: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private store: SessionStore,
    private serverUrl: string,
    private onChange: (attempt?: ApplyAttempt) => void,
  ) {}

  private get key(): string {
    return `${this.store.getStorageKey()}:envios`;
  }

  private save(attempts = this.attempts): boolean {
    try {
      sessionStorage.setItem(this.key, JSON.stringify(attempts));
      return true;
    } catch {
      return false;
    }
  }

  public restore(): void {
    try {
      const raw = JSON.parse(sessionStorage.getItem(this.key) || '[]');
      if (Array.isArray(raw)) this.attempts = raw.filter((item) => item && typeof item.id === 'string');
    } catch {
      // O rascunho continua disponível mesmo quando o histórico de envios está ilegível.
    }
    for (const attempt of this.attempts) {
      if (attempt.phase === 'sending') attempt.phase = 'uncertain';
    }
    this.changed();
  }

  private changed(attempt?: ApplyAttempt): void {
    this.save();
    this.onChange(attempt);
    clearTimeout(this.deadline);
    const next = Math.min(...this.attempts.map((item) => confirmationDeadline(item)));
    if (Number.isFinite(next)) {
      this.deadline = setTimeout(() => {
        const at = Date.now();
        for (const item of this.attempts) {
          if (at >= confirmationDeadline(item)) {
            this.markUncertain(item, confirmationExpiredMessage(item.phase));
          }
        }
      }, Math.max(0, next - Date.now()));
    }
  }

  private markUncertain(item: ApplyAttempt, message: string): void {
    if (item.phase === 'uncertain' && item.message === message) return;
    item.phase = 'uncertain';
    item.message = message;
    this.changed(item);
  }

  public handleStatus(event: Partial<ApplyStatusEvent>): boolean {
    if (event?.attemptId && event.phase === 'queued' && event.expiresAt && event.expiresAt > Date.now()) {
      this.queue = { attemptId: event.attemptId, expiresAt: event.expiresAt };
    } else if (event?.attemptId === this.queue?.attemptId) {
      this.queue = null;
    }
    const item = this.attempts.find((attempt) => attempt.id === event?.attemptId);
    const phase = event?.phase;
    if (!item || !phase || !PHASE_ORDER.includes(phase)) return false;
    if (event.sessionId && event.sessionId !== item.sessionId) return false;
    if (item.phase === 'done' || item.phase === 'failed') return true;
    if (PHASE_ORDER.indexOf(phase) < PHASE_ORDER.indexOf(item.phase as ApplyStatusPhase)) return true;
    if ((phase === 'queued' && (item.deliveryAt !== undefined || item.workingAt !== undefined)) ||
        (phase === 'delivered' && item.workingAt !== undefined)) return true;
    const now = Date.now();
    if (phase === 'delivered') item.deliveryAt ??= event.at ?? now;
    if (phase === 'working') item.workingAt ??= event.at ?? now;
    if (now >= confirmationDeadline(item, phase, event.expiresAt)) {
      this.markUncertain(item, confirmationExpiredMessage(phase));
      return true;
    }
    if (item.phase === phase && item.message === event.message && item.expiresAt === event.expiresAt && item.automatic === event.automatic) return true;
    item.phase = phase;
    item.message = event.message;
    item.expiresAt = event.expiresAt;
    item.automatic = event.automatic;
    if (phase === 'done') item.payload = null;
    if (phase !== 'queued' && this.queue?.attemptId === item.id) this.queue = null;
    this.changed(item);
    return true;
  }

  public release(id: string): void {
    const item = this.attempts.find((attempt) => attempt.id === id);
    if (!item) return;
    item.released = true;
    this.changed(item);
  }

  public async refresh(): Promise<ApplyQueue | null> {
    const pending = this.attempts.filter((item) => item.payload && item.phase !== 'failed');
    const ids = pending.map((item) => item.id);
    if (!ids.length) ids.push('');
    await Promise.all(ids.map(async (id, index) => {
      try {
        const response = await fetch(`${this.serverUrl}/apply-status?attemptId=${encodeURIComponent(id)}`, {
          signal: AbortSignal.timeout(2500),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (index === 0) this.queue = data.queue ?? null;
        if (data.status && data.status.attemptId === id) {
          const item = pending[index];
          this.handleStatus(data.status);
          if (item?.payload) this.onChange(item);
        }
        else {
          const item = pending[index];
          if (item && item.phase !== 'sending' && item.phase !== 'uncertain' && item.phase !== 'done' && item.phase !== 'failed') {
            this.markUncertain(item, 'O servidor não tem mais o resultado desta tentativa.');
          }
        }
      } catch {
        // O último estado conhecido continua visível durante a reconexão.
      }
    }));
    return this.queue?.expiresAt && this.queue.expiresAt > Date.now() ? this.queue : null;
  }

  public async submit(draft: AjeitoPayload, replace?: string): Promise<boolean> {
    if (this.attempts.some((item) => item.phase === 'sending')) return false;
    const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
    const payload: AjeitoPayload = JSON.parse(JSON.stringify({ ...draft, attemptId: id }));
    const item: ApplyAttempt = { id, payload, sessionId: payload.sessionId, startedAt: Date.now(), phase: 'sending' };
    const nextAttempts = [item, ...this.attempts.filter((entry) => entry.payload)];
    if (!this.save(nextAttempts)) return false;
    this.attempts = nextAttempts;
    this.store.detachApplyDraft(payload);
    this.changed(item);
    try {
      const url = new URL(`${this.serverUrl}/apply`);
      if (replace) url.searchParams.set('replace', replace);
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(2500),
      });
      if (response.ok) {
        item.acceptedAt = Date.now();
        this.save();
      }
      if (item.phase === 'done' || item.phase === 'failed') return true;
      if (!response.ok) {
        if (response.status >= 500) throw new Error('Resposta inconclusiva.');
        item.phase = 'failed';
        item.message = response.status === 409
          ? 'Já existe outro pedido na fila. Recupere este lote para revisar e confirmar a substituição.'
          : 'O servidor recusou o envio. Você pode recuperar ou copiar o pedido.';
        this.changed(item);
        return true;
      }
      const data = await response.json();
      if (data?.status?.attemptId === id && this.handleStatus(data.status)) return true;
      if (item.phase === 'sending') this.markUncertain(item, 'O servidor aceitou o pedido sem informar o identificador da tentativa.');
    } catch {
      if (item.phase === 'sending') {
        this.markUncertain(item, 'A resposta do envio não chegou. O agente pode ter recebido o pedido.');
        void this.refresh();
      }
    }
    return true;
  }
}
