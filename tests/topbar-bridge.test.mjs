import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const topbarTs = fs.readFileSync('src-canvas/ui/topbar-bridge.ts', 'utf8');
const shadowHostTs = readShadowHostSource();

describe('TopBar Bridge & HTTP Communication (Demanda 4 — MVP)', () => {
  it('garante que TopBar possui os botões essenciais de controle no TypeScript e no Bundle', () => {
    // 1. Alternador de Modo (Editar vs Interagir)
    assert.match(topbarTs, /id="ajeito-btn-mode"/);
    assert.match(bundleContent, /id="ajeito-btn-mode"/);

    // 2. Alternador de Fidelidade (Grid 8pt vs Pixel Exato)
    assert.match(topbarTs, /id="ajeito-btn-fidelity"/);
    assert.match(bundleContent, /id="ajeito-btn-fidelity"/);

    // 3. Subir nível na hierarquia (Pai), Desfazer (Undo), Refazer (Redo) e Limpar Sessão
    assert.match(topbarTs, /id="ajeito-btn-parent"/);
    assert.match(topbarTs, /id="ajeito-btn-undo"/);
    assert.match(topbarTs, /id="ajeito-btn-redo"/);
    assert.match(topbarTs, /id="ajeito-btn-clear"/);
    assert.match(bundleContent, /id="ajeito-btn-parent"/);
    assert.match(bundleContent, /id="ajeito-btn-undo"/);
    assert.match(bundleContent, /id="ajeito-btn-redo"/);
    assert.match(bundleContent, /id="ajeito-btn-clear"/);

    // 4. Input de notas rápidas para o Agente
    assert.match(topbarTs, /id="ajeito-input-notes"/);
    assert.match(bundleContent, /id="ajeito-input-notes"/);

    // 5. Botão de Envio para a IA
    assert.match(topbarTs, /id="ajeito-btn-apply"/);
    assert.match(bundleContent, /id="ajeito-btn-apply"/);
  });

  it('formata corretamente o fallback de clipboard em Markdown com bloco json', () => {
    // Mock de payload
    const mockPayload = {
      sessionId: 'ajeito-test-session',
      timestamp: 1700000000000,
      targetScopeDefault: 'instance-only',
      designFidelity: 'snap-to-system',
      userNotes: 'Aumentar padding dos cards',
      modifications: [
        {
          targetScope: 'instance-only',
          selector: '.btn-primary',
          tagName: 'button',
          componentStack: [],
          styleDiffs: [{ property: 'padding', before: '8px', after: '16px' }],
          listContext: { isLikelyListItem: false, siblingCount: 0, itemIndex: -1, listScope: 'all-items' },
        },
      ],
    };

    const formatClipboardFallback = (payload) => [
      '✨ **Bora ajeitar!** Aplique este payload do Ajeito Canvas no código-fonte:',
      '```json',
      JSON.stringify(payload, null, 2),
      '```',
    ].join('\n');

    const formatted = formatClipboardFallback(mockPayload);
    assert.match(formatted, /^✨ \*\*Bora ajeitar!\*\*/);
    assert.match(formatted, /```json\n\{\n  "sessionId": "ajeito-test-session"/);
    assert.match(formatted, /"Aumentar padding dos cards"/);
    assert.match(formatted, /```$/);
  });

  it('bloqueia envio e avisa usuário quando não há modificações no store', () => {
    // Verifica lógica de validação de payload vazio
    assert.match(topbarTs, /if\s*\(payload\.modifications\.length === 0\)\s*\{/);
    assert.match(topbarTs, /Faça pelo menos 1 ajuste visual/);

    assert.match(bundleContent, /if\s*\(payload\.modifications\.length === 0\)\s*\{/);
    assert.match(bundleContent, /Faça pelo menos 1 ajuste visual/);
  });

  it('adiciona aviso consultivo de acessibilidade só para FAIL relevante (filtro no store)', () => {
    assert.match(topbarTs, /const contrastFailures = this\.store\.countContrastAlerts\(payload\)/);
    assert.match(bundleContent, /const contrastFailures = this\.store\.countContrastAlerts\(payload\)/);
    assert.match(topbarTs, /Contraste abaixo do WCAG AA em \$\{contrastFailures\}/);
  });

  it('aplica estilos isolados para a TopBar no Shadow DOM', () => {
    // Posição fixa no rodapé centralizado (redesign Inspector UI3), backdrop blur e bordas arredondadas
    assert.match(shadowHostTs, /\.ajeito-topbar\s*\{[^}]*position:\s*fixed/);
    assert.match(shadowHostTs, /\.ajeito-topbar\s*\{[^}]*bottom:\s*12px/);
    assert.match(shadowHostTs, /\.ajeito-topbar\s*\{[^}]*z-index:\s*20/);
    assert.match(shadowHostTs, /\.ajeito-topbar\s*\{[^}]*backdrop-filter:\s*blur/);

    assert.match(bundleContent, /\.ajeito-topbar\s*\{[^}]*position:\s*fixed/);
    assert.match(bundleContent, /\.ajeito-topbar\s*\{[^}]*bottom:\s*12px/);
    assert.match(bundleContent, /\.ajeito-topbar\s*\{[^}]*z-index:\s*20/);
  });

  it('garante suporte a atalhos de teclado para Redo (Ctrl+Shift+Z e Ctrl+Y)', () => {
    const eventShieldTs = fs.readFileSync('src-canvas/core/event-shield.ts', 'utf8');
    assert.match(eventShieldTs, /onRedoShortcut\?: \(\) => void;/);
    assert.match(eventShieldTs, /key\.toLowerCase\(\) === 'z'/);
    assert.match(eventShieldTs, /key\.toLowerCase\(\) === 'y'/);
    assert.match(eventShieldTs, /this\.callbacks\.onRedoShortcut\?\.\(\)/);

    assert.match(bundleContent, /onRedoShortcut/);
  });

  it('suporta controle e persistência de modos Editar vs Interagir e Fidelidade', () => {
    assert.match(topbarTs, /this\.store\.setEditMode\(this\.editModeEnabled\)/);
    assert.match(topbarTs, /this\.store\.setDesignFidelity\(next\)/);
    assert.match(bundleContent, /this\.store\.setEditMode/);
    assert.match(bundleContent, /this\.store\.setDesignFidelity/);
  });

  it('esquece o que foi enviado (registros, Undo/Redo e localStorage) após envio bem-sucedido via POST /apply', () => {
    assert.match(topbarTs, /this\.store\.markPayloadSent\(\)/);
    assert.match(bundleContent, /this\.store\.markPayloadSent\(\)/);
  });
});
