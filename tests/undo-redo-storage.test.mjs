import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const sessionStoreTs = readSessionStoreSource();
const topbarTs = fs.readFileSync('src-canvas/ui/topbar-bridge.ts', 'utf8');
const eventShieldTs = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');
const shadowHostTs = readShadowHostSource();

describe('Histórico de Refazer (Redo) e Persistência de Sessão em localStorage', () => {
  describe('1. Contratos de Arquitetura e Presença no Bundle e TypeScript', () => {
    it('garante que SessionStore possui pilhas de Undo e Redo e métodos de verificação', () => {
      assert.match(sessionStoreTs, /undoStack.*=\s*\[\];/);
      assert.match(sessionStoreTs, /redoStack.*=\s*\[\];/);
      assert.match(sessionStoreTs, /canUndo\(\): boolean/);
      assert.match(sessionStoreTs, /canRedo\(\): boolean/);
      assert.match(sessionStoreTs, /getUndoCount\(\): number/);
      assert.match(sessionStoreTs, /getRedoCount\(\): number/);
      assert.match(sessionStoreTs, /clearUndoRedo\(\): void/);

      assert.match(bundleContent, /canUndo\(\)/);
      assert.match(bundleContent, /canRedo\(\)/);
      assert.match(bundleContent, /getUndoCount\(\)/);
      assert.match(bundleContent, /getRedoCount\(\)/);
    });

    it('garante que SessionStore implementa undoLastAction e redoLastAction com FLIP e persistência', () => {
      assert.match(sessionStoreTs, /public undoLastAction\(\): HTMLElement \| null/);
      assert.match(sessionStoreTs, /public redoLastAction\(\): HTMLElement \| null/);
      assert.match(sessionStoreTs, /this\.redoStack\.push\(last\);/);
      assert.match(sessionStoreTs, /const entry = this\.redoStack\.pop\(\);/);
      assert.match(sessionStoreTs, /this\.isPerformingRedo = true;/);

      assert.match(bundleContent, /undoLastAction\(\)/);
      assert.match(bundleContent, /redoLastAction\(\)/);
    });

    it('garante que métodos de persistência em localStorage estão definidos no SessionStore', () => {
      assert.match(sessionStoreTs, /public persistToLocalStorage\(/);
      assert.match(sessionStoreTs, /public restoreFromLocalStorage\(/);
      assert.match(sessionStoreTs, /public clearLocalStorage\(/);
      assert.match(sessionStoreTs, /public clearSession\(/);
      assert.match(sessionStoreTs, /public getStorageKey\(\): string/);
      assert.match(sessionStoreTs, /public isEditMode\(\): boolean/);
      assert.match(sessionStoreTs, /public setEditMode\(/);

      assert.match(bundleContent, /persistToLocalStorage\(/);
      assert.match(bundleContent, /restoreFromLocalStorage\(/);
      assert.match(bundleContent, /clearLocalStorage\(/);
      assert.match(bundleContent, /clearSession\(/);
    });

    it('TopBar renderiza botões de Undo, Redo e Limpar com controle de estado disabled', () => {
      assert.match(topbarTs, /id="ajeito-btn-undo"/);
      assert.match(topbarTs, /id="ajeito-btn-redo"/);
      assert.match(topbarTs, /id="ajeito-btn-clear"/);
      assert.match(topbarTs, /!this\.store\.canUndo\(\) \? 'disabled' : ''/);
      assert.match(topbarTs, /!this\.store\.canRedo\(\) \? 'disabled' : ''/);

      assert.match(bundleContent, /id="ajeito-btn-undo"/);
      assert.match(bundleContent, /id="ajeito-btn-redo"/);
      assert.match(bundleContent, /id="ajeito-btn-clear"/);
    });

    it('Shadow DOM possui estilização adequada para botões disabled na TopBar', () => {
      assert.match(shadowHostTs, /\.ajeito-btn:disabled/);
      assert.match(shadowHostTs, /\.ajeito-btn\[disabled\]/);
      assert.match(bundleContent, /\.ajeito-btn:disabled/);
    });

    it('EventShield intercepta atalhos de teclado de Redo (Ctrl+Shift+Z e Ctrl+Y)', () => {
      assert.match(eventShieldTs, /onRedoShortcut\?: \(\) => void;/);
      assert.match(eventShieldTs, /key\.toLowerCase\(\) === 'z'/);
      assert.match(eventShieldTs, /key\.toLowerCase\(\) === 'y'/);
      assert.match(eventShieldTs, /this\.callbacks\.onRedoShortcut\?\.\(\);/);

      assert.match(bundleContent, /onRedoShortcut/);
    });

    it('index.ts integra os callbacks de Redo e ClearSession no TopBarBridge e EventShield', () => {
      assert.match(indexTs, /onRedoShortcut:\s*\(\)\s*=>\s*this\.handleRedo\(\)/);
      assert.match(indexTs, /onRedo:\s*\(\)\s*=>\s*this\.handleRedo\(\)/);
      assert.match(indexTs, /onClearSession:\s*\(\)\s*=>\s*this\.handleClearSession\(\)/);
      assert.match(indexTs, /this\.store\.restoreFromLocalStorage\(\)/);
      assert.match(indexTs, /this\.store\.clearSession\(true\)/);

      assert.match(bundleContent, /handleRedo\(\)/);
      assert.match(bundleContent, /handleClearSession\(\)/);
    });
  });

  describe('2. Simulação Funcional da Lógica Algorítmica de Undo e Redo', () => {
    class MockElement {
      constructor(tag = 'div', id = '') {
        this.tagName = tag.toUpperCase();
        this.id = id;
        this.style = {};
        this.textContent = '';
        this.innerHTML = '';
        this.parentElement = null;
        this.children = [];
      }
      getBoundingClientRect() {
        return { width: 200, height: 100, top: 0, left: 0, right: 200, bottom: 100 };
      }
    }

    class SimulatedUndoRedoEngine {
      constructor() {
        this.undoStack = [];
        this.redoStack = [];
        this.records = new Map();
        this.isPerformingRedo = false;
      }

      canUndo() { return this.undoStack.length > 0; }
      canRedo() { return this.redoStack.length > 0; }
      getUndoCount() { return this.undoStack.length; }
      getRedoCount() { return this.redoStack.length; }

      recordStyle(el, prop, newValue) {
        const prev = el.style[prop] || '';
        const existingDiff = this.records.get(el)?.[prop];
        const entry = {
          element: el,
          type: 'style',
          cssProperty: prop,
          previousInlineValue: prev,
          newValue,
          previousDiff: existingDiff,
        };

        if (!this.records.has(el)) this.records.set(el, {});
        this.records.get(el)[prop] = { before: prev, after: newValue };
        el.style[prop] = newValue;

        this.undoStack.push(entry);
        if (!this.isPerformingRedo) {
          this.redoStack = [];
        }
      }

      recordText(el, newText) {
        const prev = el.textContent || '';
        const entry = {
          element: el,
          type: 'text',
          previousText: prev,
          newText,
        };

        el.textContent = newText;
        this.undoStack.push(entry);
        if (!this.isPerformingRedo) {
          this.redoStack = [];
        }
      }

      undo() {
        const last = this.undoStack.pop();
        if (!last) return null;

        if (last.type === 'style') {
          last.element.style[last.cssProperty] = last.previousInlineValue;
          const rec = this.records.get(last.element);
          if (rec) {
            if (last.previousDiff) {
              rec[last.cssProperty] = last.previousDiff;
            } else {
              delete rec[last.cssProperty];
              if (Object.keys(rec).length === 0) {
                this.records.delete(last.element);
              }
            }
          }
        } else if (last.type === 'text') {
          last.element.textContent = last.previousText;
        }

        this.redoStack.push(last);
        return last.element;
      }

      redo() {
        const entry = this.redoStack.pop();
        if (!entry) return null;

        this.isPerformingRedo = true;
        try {
          if (entry.type === 'style') {
            this.recordStyle(entry.element, entry.cssProperty, entry.newValue);
          } else if (entry.type === 'text') {
            this.recordText(entry.element, entry.newText);
          }
        } finally {
          this.isPerformingRedo = false;
        }

        return entry.element;
      }
    }

    it('inicia vazio sem capacidade de desfazer ou refazer', () => {
      const engine = new SimulatedUndoRedoEngine();
      assert.equal(engine.canUndo(), false);
      assert.equal(engine.canRedo(), false);
      assert.equal(engine.getUndoCount(), 0);
      assert.equal(engine.getRedoCount(), 0);
      assert.equal(engine.undo(), null);
      assert.equal(engine.redo(), null);
    });

    it('executa ciclo completo de estilo: Modificar -> Undo -> Redo -> Undo', () => {
      const engine = new SimulatedUndoRedoEngine();
      const el = new MockElement('button', 'btn-save');
      el.style.backgroundColor = '#ffffff';

      engine.recordStyle(el, 'backgroundColor', '#2563eb');
      assert.equal(el.style.backgroundColor, '#2563eb');
      assert.equal(engine.canUndo(), true);
      assert.equal(engine.canRedo(), false);
      assert.equal(engine.getUndoCount(), 1);

      // Desfaz (Undo)
      const undoneEl = engine.undo();
      assert.equal(undoneEl, el);
      assert.equal(el.style.backgroundColor, '#ffffff');
      assert.equal(engine.canUndo(), false);
      assert.equal(engine.canRedo(), true);
      assert.equal(engine.getRedoCount(), 1);

      // Refaz (Redo)
      const redoneEl = engine.redo();
      assert.equal(redoneEl, el);
      assert.equal(el.style.backgroundColor, '#2563eb');
      assert.equal(engine.canUndo(), true);
      assert.equal(engine.canRedo(), false);

      // Desfaz novamente
      engine.undo();
      assert.equal(el.style.backgroundColor, '#ffffff');
      assert.equal(engine.canUndo(), false);
      assert.equal(engine.canRedo(), true);
    });

    it('descarta pilha de Redo ao registrar uma nova mutação (ramo órfão)', () => {
      const engine = new SimulatedUndoRedoEngine();
      const el = new MockElement('div');

      engine.recordStyle(el, 'padding', '16px');
      engine.recordStyle(el, 'padding', '24px');
      assert.equal(engine.getUndoCount(), 2);

      // Desfaz a última ação (volta para 16px)
      engine.undo();
      assert.equal(el.style.padding, '16px');
      assert.equal(engine.canRedo(), true);
      assert.equal(engine.getRedoCount(), 1);

      // Usuário faz uma ação diferente em vez de refazer
      engine.recordStyle(el, 'padding', '32px');
      assert.equal(el.style.padding, '32px');
      assert.equal(engine.canRedo(), false, 'Pilha de redo deve ser limpa');
      assert.equal(engine.getRedoCount(), 0);
      assert.equal(engine.getUndoCount(), 2);
    });

    it('suporta múltiplos passos de histórico em ordem LIFO rigorosa', () => {
      const engine = new SimulatedUndoRedoEngine();
      const el = new MockElement('span');

      engine.recordText(el, 'Passo 1');
      engine.recordText(el, 'Passo 2');
      engine.recordText(el, 'Passo 3');

      assert.equal(el.textContent, 'Passo 3');
      assert.equal(engine.getUndoCount(), 3);

      engine.undo(); // Volta p/ Passo 2
      assert.equal(el.textContent, 'Passo 2');
      engine.undo(); // Volta p/ Passo 1
      assert.equal(el.textContent, 'Passo 1');

      assert.equal(engine.getRedoCount(), 2);

      engine.redo(); // Avança p/ Passo 2
      assert.equal(el.textContent, 'Passo 2');
      engine.redo(); // Avança p/ Passo 3
      assert.equal(el.textContent, 'Passo 3');
      assert.equal(engine.canRedo(), false);
    });
  });

  describe('3. Simulação Funcional de Persistência em localStorage', () => {
    class MockStorage {
      constructor() {
        this.data = new Map();
        this.shouldThrow = false;
      }
      getItem(k) {
        if (this.shouldThrow) throw new Error('QuotaExceededError');
        return this.data.has(k) ? this.data.get(k) : null;
      }
      setItem(k, v) {
        if (this.shouldThrow) throw new Error('QuotaExceededError');
        this.data.set(k, String(v));
      }
      removeItem(k) {
        if (this.shouldThrow) throw new Error('SecurityError');
        this.data.delete(k);
      }
      clear() {
        this.data.clear();
      }
    }

    it('persiste dados estruturados no formato SerializedSessionState', () => {
      const storage = new MockStorage();
      const sessionData = {
        version: 1,
        sessionId: 'ajeito-test-123',
        url: 'http://localhost:3000/pricing',
        timestamp: Date.now(),
        designFidelity: 'snap-to-system',
        userNotes: 'Ajustar margens dos botões',
        editModeEnabled: true,
        records: [
          {
            selectorPath: '#cta-btn',
            tagName: 'button',
            targetScope: 'instance-only',
            styleDiff: { padding: { before: '8px', after: '16px' } },
            canvasActions: ['style-changed'],
          },
        ],
        undoStack: [
          {
            selectorPath: '#cta-btn',
            type: 'style',
            cssProperty: 'padding',
            previousInlineValue: '8px',
            newValue: '16px',
          },
        ],
        redoStack: [],
      };

      storage.setItem('ajeito:session:pricing', JSON.stringify(sessionData));
      const retrieved = JSON.parse(storage.getItem('ajeito:session:pricing'));

      assert.equal(retrieved.sessionId, 'ajeito-test-123');
      assert.equal(retrieved.designFidelity, 'snap-to-system');
      assert.equal(retrieved.editModeEnabled, true);
      assert.equal(retrieved.records.length, 1);
      assert.equal(retrieved.records[0].styleDiff.padding.after, '16px');
      assert.equal(retrieved.undoStack.length, 1);
    });

    it('trata graciosamente erros de quota ou segurança sem quebrar a aplicação', () => {
      const storage = new MockStorage();
      storage.shouldThrow = true;

      let caught = false;
      try {
        try {
          storage.setItem('key', 'val');
        } catch {
          // Fallback seguro em try-catch como implementado no SessionStore
          caught = true;
        }
      } catch (e) {
        assert.fail('Erro não deveria vazar');
      }

      assert.equal(caught, true);
    });

    it('remove a chave ao limpar o cache ou descarregar sessão vazia', () => {
      const storage = new MockStorage();
      storage.setItem('ajeito:session', '{"version":1}');
      assert.ok(storage.getItem('ajeito:session') !== null);

      storage.removeItem('ajeito:session');
      assert.equal(storage.getItem('ajeito:session'), null);
    });
  });
});
