import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

/**
 * Regressão: conexão SSE "fantasma" quando a página vai para o bfcache.
 *
 * Reproduzido no Chrome real: ao navegar para fora de uma página com o canvas,
 * o documento congelado no back/forward cache manteve o `EventSource` aberto
 * (o `/health` do servidor continuava contando o cliente por 60s+). Ao voltar,
 * a página era restaurada com o MESMO clientId. O cliente precisa fechar o
 * stream no `pagehide` e reabrir no `pageshow` com `persisted === true`.
 *
 * O teste roda a classe `AjeitoSSEClient` extraída do bundle versionado
 * (`scripts/ajeito-canvas.js`) dentro de `node:vm`, com `window`/`EventSource` falsos.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLE_PATH = path.resolve(__dirname, '..', 'scripts', 'ajeito-canvas.js');

function extractClassSource(code, className) {
  const start = code.indexOf(`class ${className} {`);
  assert.ok(start >= 0, `classe ${className} não encontrada no bundle`);
  let depth = 0;
  for (let i = code.indexOf('{', start); i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}') {
      depth--;
      if (depth === 0) return code.slice(start, i + 1);
    }
  }
  throw new Error(`fim da classe ${className} não encontrado`);
}

/** Monta um sandbox com `window` mínimo (listeners de página) e `EventSource` falso. */
function createSandbox() {
  const instances = [];
  const windowListeners = new Map();
  const timers = new Set();

  class FakeEventSource {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 2;
    constructor(url) {
      this.url = url;
      this.readyState = FakeEventSource.CONNECTING;
      this.closed = false;
      this.listeners = new Map();
      this.onopen = null;
      this.onerror = null;
      instances.push(this);
    }
    addEventListener(name, fn) {
      if (!this.listeners.has(name)) this.listeners.set(name, []);
      this.listeners.get(name).push(fn);
    }
    close() {
      this.closed = true;
      this.readyState = FakeEventSource.CLOSED;
    }
    // Helpers de teste
    simulateOpen() {
      this.readyState = FakeEventSource.OPEN;
      if (this.onopen) this.onopen({});
    }
    emit(name, data) {
      for (const fn of this.listeners.get(name) || []) fn({ data: JSON.stringify(data) });
    }
  }

  const fakeWindow = {
    EventSource: FakeEventSource,
    addEventListener(name, fn) {
      if (!windowListeners.has(name)) windowListeners.set(name, []);
      windowListeners.get(name).push(fn);
    },
    removeEventListener(name, fn) {
      const list = windowListeners.get(name) || [];
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatch(name, event) {
      for (const fn of [...(windowListeners.get(name) || [])]) fn(event);
    },
  };

  const sandbox = {
    window: fakeWindow,
    EventSource: FakeEventSource,
    console,
    setTimeout: (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    },
    clearTimeout: (id) => {
      timers.delete(id);
      clearTimeout(id);
    },
    fetch: async () => ({ ok: true }),
  };
  vm.createContext(sandbox);

  const code = fs.readFileSync(BUNDLE_PATH, 'utf8');
  const classSource = extractClassSource(code, 'AjeitoSSEClient');
  const AjeitoSSEClient = vm.runInContext(`(${classSource})`, sandbox);

  const open = () => instances.filter((es) => !es.closed);
  const cleanupTimers = () => {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  };

  return { AjeitoSSEClient, instances, open, fakeWindow, cleanupTimers };
}

describe('AjeitoSSEClient — ciclo de vida da página (bfcache)', () => {
  it('fecha o EventSource no pagehide para não deixar conexão fantasma no servidor', () => {
    const { AjeitoSSEClient, instances, open, fakeWindow, cleanupTimers } = createSandbox();
    try {
      const client = new AjeitoSSEClient();
      client.connect();
      assert.equal(instances.length, 1);
      instances[0].simulateOpen();
      assert.equal(client.getConnected(), true);

      // Navegação para fora: página entra no bfcache
      fakeWindow.dispatch('pagehide', { persisted: true });

      assert.equal(open().length, 0, 'nenhum EventSource deve ficar aberto após pagehide');
      assert.equal(client.getConnected(), false);
    } finally {
      cleanupTimers();
    }
  });

  it('reconecta uma única vez no pageshow vindo do bfcache (persisted=true)', () => {
    const { AjeitoSSEClient, instances, open, fakeWindow, cleanupTimers } = createSandbox();
    try {
      const statuses = [];
      const client = new AjeitoSSEClient({ onStatusChange: (c, id) => statuses.push([c, id]) });
      const received = [];
      client.on('toast', (data) => received.push(data.message));
      client.connect();
      instances[0].simulateOpen();
      instances[0].emit('handshake', { clientId: 'primeiro' });

      fakeWindow.dispatch('pagehide', { persisted: true });
      fakeWindow.dispatch('pageshow', { persisted: true });

      assert.equal(open().length, 1, 'exatamente um EventSource aberto após restaurar do bfcache');
      const restored = open()[0];
      assert.notEqual(restored, instances[0]);
      restored.simulateOpen();
      restored.emit('handshake', { clientId: 'segundo' });
      assert.equal(client.getClientId(), 'segundo');

      // Listeners de alto nível continuam funcionando sem duplicar
      restored.emit('toast', { message: 'oi' });
      assert.deepEqual(received, ['oi']);

      // Ciclos repetidos não acumulam conexões nem listeners de página
      for (let i = 0; i < 3; i++) {
        fakeWindow.dispatch('pagehide', { persisted: true });
        fakeWindow.dispatch('pageshow', { persisted: true });
      }
      assert.equal(open().length, 1);
    } finally {
      cleanupTimers();
    }
  });

  it('não reconecta no pageshow se o cliente foi desconectado explicitamente', () => {
    const { AjeitoSSEClient, open, fakeWindow, cleanupTimers } = createSandbox();
    try {
      const client = new AjeitoSSEClient();
      client.connect();
      client.disconnect();
      fakeWindow.dispatch('pagehide', { persisted: true });
      fakeWindow.dispatch('pageshow', { persisted: true });
      assert.equal(open().length, 0);
    } finally {
      cleanupTimers();
    }
  });

  it('pageshow de carga normal (persisted=false) não abre conexão extra', () => {
    const { AjeitoSSEClient, instances, open, fakeWindow, cleanupTimers } = createSandbox();
    try {
      const client = new AjeitoSSEClient();
      client.connect();
      fakeWindow.dispatch('pageshow', { persisted: false });
      assert.equal(instances.length, 1);
      assert.equal(open().length, 1);
    } finally {
      cleanupTimers();
    }
  });

  it('connect() repetido mantém uma única conexão aberta', () => {
    const { AjeitoSSEClient, instances, open, cleanupTimers } = createSandbox();
    try {
      const client = new AjeitoSSEClient();
      client.connect();
      client.connect();
      client.connect();
      assert.equal(instances.length, 3);
      assert.equal(open().length, 1);
    } finally {
      cleanupTimers();
    }
  });
});
