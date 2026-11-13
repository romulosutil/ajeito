/**
 * Ajeito — Canal SSE Bidirecional no Canvas (`src-canvas/core/sse-client.ts`)
 * Responsável por:
 * 1. Conectar via EventSource nativo em http://localhost:PORT/events?role=browser
 * 2. Receber mensagens do servidor/agente (agent-status, toast, reload, selection) em tempo real
 * 3. Enviar eventos upstream para o servidor via POST /events sem requisições pesadas ou websockets externos
 * 4. Manter reconexão resiliente e atualizar status visual na TopBar
 */

export interface SSEMessageEvent<T = unknown> {
  event: string;
  data: T;
  timestamp?: number;
  clientId?: string;
}

export type SSEEventListener<T = unknown> = (data: T, event: MessageEvent) => void;

export interface AjeitoSSEClientOptions {
  serverPort?: number;
  serverUrl?: string;
  role?: 'browser' | 'cli' | 'agent';
  onStatusChange?: (connected: boolean, clientId: string | null) => void;
}

export class AjeitoSSEClient {
  private eventSource: EventSource | null = null;
  private serverUrl: string;
  private role: string;
  private listeners: Map<string, Set<SSEEventListener>> = new Map();
  private isConnected: boolean = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts: number = 0;
  private clientId: string | null = null;
  private onStatusChange?: (connected: boolean, clientId: string | null) => void;
  private pageLifecycleBound: boolean = false;
  private suspendedByPageHide: boolean = false;

  constructor(options: AjeitoSSEClientOptions = {}) {
    const port = options.serverPort || 4747;
    this.serverUrl = options.serverUrl || `http://localhost:${port}`;
    this.role = options.role || 'browser';
    this.onStatusChange = options.onStatusChange;
  }

  public connect(): void {
    if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
      return;
    }

    if (this.eventSource) {
      this.disconnect();
    }

    this.bindPageLifecycle();

    try {
      const url = `${this.serverUrl}/events?role=${this.role}`;
      this.eventSource = new EventSource(url);

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        if (this.onStatusChange) {
          this.onStatusChange(true, this.clientId);
        }
      };

      this.eventSource.onerror = () => {
        const wasConnected = this.isConnected;
        this.isConnected = false;
        // O id do handshake pertence ao stream que caiu: não reaproveitar no onopen seguinte.
        this.clientId = null;
        if (wasConnected && this.onStatusChange) {
          this.onStatusChange(false, null);
        }
        if (this.eventSource && this.eventSource.readyState === EventSource.CLOSED) {
          this.scheduleReconnect();
        }
      };

      // Handshake inicial enviado pelo servidor
      this.registerNativeListener('handshake', (raw) => {
        const data = raw as { clientId?: string } | null;
        if (data && data.clientId) {
          this.clientId = data.clientId;
          if (this.onStatusChange) {
            this.onStatusChange(true, this.clientId);
          }
        }
      });

      // Heartbeat periódico (ping)
      this.registerNativeListener('ping', () => {
        // Mantém canal ativo
      });

      // Re-anexa quaisquer listeners previamente registrados (inclui 'handshake'/'ping':
      // os internos acima são separados, então não há duplicação de efeito).
      for (const eventName of this.listeners.keys()) {
        this.attachNativeListener(eventName);
      }
    } catch (err) {
      this.scheduleReconnect();
    }
  }

  /**
   * bfcache: o Chrome pode congelar a página no back/forward cache com o
   * EventSource ainda aberto, e o servidor segue contando um cliente "fantasma".
   * Fecha o stream no `pagehide` e reabre no `pageshow` restaurado (persisted).
   */
  private bindPageLifecycle(): void {
    if (this.pageLifecycleBound || typeof window.addEventListener !== 'function') return;
    this.pageLifecycleBound = true;

    window.addEventListener('pagehide', () => {
      if (!this.eventSource && !this.reconnectTimer) return;
      this.disconnect();
      this.suspendedByPageHide = true;
    });

    window.addEventListener('pageshow', (e: PageTransitionEvent) => {
      if (e && e.persisted && this.suspendedByPageHide) {
        this.suspendedByPageHide = false;
        this.connect();
      }
    });
  }

  private registerNativeListener(eventName: string, handler: (data: unknown) => void): void {
    if (!this.eventSource) return;
    this.eventSource.addEventListener(eventName, (e: MessageEvent) => {
      let data: unknown = e.data;
      try {
        data = JSON.parse(e.data);
      } catch {}
      handler(data);
    });
  }

  private attachNativeListener(eventName: string): void {
    if (!this.eventSource) return;
    this.eventSource.addEventListener(eventName, (e: MessageEvent) => {
      let data: unknown = e.data;
      try {
        data = JSON.parse(e.data);
      } catch {}
      const handlers = this.listeners.get(eventName);
      if (handlers) {
        for (const fn of handlers) {
          try {
            fn(data, e);
          } catch (err) {
            console.error(`[Ajeito SSE Listener Error on '${eventName}']`, err);
          }
        }
      }
    });
  }

  public on<T = unknown>(eventName: string, listener: SSEEventListener<T>): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
      if (this.eventSource) {
        this.attachNativeListener(eventName);
      }
    }
    this.listeners.get(eventName)!.add(listener as SSEEventListener);
    return () => this.off(eventName, listener);
  }

  public off<T = unknown>(eventName: string, listener: SSEEventListener<T>): void {
    const set = this.listeners.get(eventName);
    if (set) {
      set.delete(listener as SSEEventListener);
    }
  }

  /**
   * Envia evento upstream para o servidor via POST /events
   */
  public async emit(eventName: string, data: unknown = {}): Promise<boolean> {
    try {
      const res = await fetch(`${this.serverUrl}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: eventName,
          data,
          clientId: this.clientId,
          senderRole: this.role,
          timestamp: Date.now(),
        }),
      });
      return res.ok;
    } catch (err) {
      console.warn('[Ajeito SSE Upstream Error]:', err);
      return false;
    }
  }

  /** URL base do servidor local (ex.: http://localhost:4747), usada também para GET /tailwind-theme. */
  public getServerUrl(): string {
    return this.serverUrl;
  }

  public getConnected(): boolean {
    return this.isConnected;
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  public disconnect(): void {
    this.suspendedByPageHide = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    const wasConnected = this.isConnected;
    this.isConnected = false;
    this.clientId = null;
    if (wasConnected && this.onStatusChange) {
      this.onStatusChange(false, null);
    }
  }
}
