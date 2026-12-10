import { readShadowHostSource } from './helpers/shadow-host-source.mjs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import { readFiberInspectorSource } from './helpers/fiber-inspector-source.mjs';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';

const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');
const schemaTs = fs.readFileSync('src-canvas/types/schema.ts', 'utf8');
const fiberInspectorTs = readFiberInspectorSource();
const sessionStoreTs = readSessionStoreSource();
const floatingHudTs = readFloatingHudSource();
const shadowHostTs = readShadowHostSource();
const selectionEngineTs = fs.readFileSync('src-canvas/core/selection-engine.ts', 'utf8');

// Extrai detectPreservedChildren do bundle
const detectPreservedMatch = bundleContent.match(/function detectPreservedChildren\(el(?:,\s*startFiber)?\) \{[\s\S]*?\n  \}/);
if (!detectPreservedMatch) {
  throw new Error('detectPreservedChildren não encontrado em scripts/ajeito-canvas.js');
}

const detectPreservedChildren = new Function(
  `function findReactFiberOnElement(el) { return el?.__reactFiber || null; }
   function getFiberComponentName(f) { return f?.type?.name || f?.type?.displayName || (typeof f?.type === 'string' ? f.type : null); }
   function isFrameworkInternalComponent() { return false; }
   ${detectPreservedMatch[0]};
   return detectPreservedChildren;`
)();

// Extrai detectInterpolations do bundle
const detectInterpMatch = bundleContent.match(/function detectInterpolations\(el(?:,\s*startFiber)?\) \{[\s\S]*?\n  \}/);
if (!detectInterpMatch) {
  throw new Error('detectInterpolations não encontrado em scripts/ajeito-canvas.js');
}

const detectInterpolations = new Function(
  `function findReactFiberOnElement(el) { return el?.__reactFiber || null; }
   ${detectInterpMatch[0]};
   return detectInterpolations;`
)();

// Extrai extractRichTextTags do bundle
const extractRichMatch = bundleContent.match(/function extractRichTextTags\(el\) \{[\s\S]*?\n  \}/);
if (!extractRichMatch) {
  throw new Error('extractRichTextTags não encontrado em scripts/ajeito-canvas.js');
}

const extractRichTextTags = new Function(
  `${extractRichMatch[0]};
   return extractRichTextTags;`
)();

describe('Edição Inline de Texto Pro — Preservação de Nós Filhos JSX e Rich-Text Básico', () => {
  describe('1. Contratos de Schema e Tipos TypeScript', () => {
    it('declara PreservedChildType e PreservedChildNodeInfo no schema', () => {
      assert.match(schemaTs, /export type PreservedChildType\s*=\s*'icon'\s*\|\s*'badge'\s*\|\s*'interpolation'\s*\|\s*'element'/);
      assert.match(schemaTs, /export interface PreservedChildNodeInfo/);
      assert.match(schemaTs, /type:\s*PreservedChildType/);
      assert.match(schemaTs, /tagName:\s*string/);
      assert.match(schemaTs, /outerHtmlSnippet:\s*string/);
      assert.match(schemaTs, /fiberComponentName\?:/);
    });

    it('declara RichTextFormatTag no schema com mapeamento para Tailwind', () => {
      assert.match(schemaTs, /export interface RichTextFormatTag/);
      assert.match(schemaTs, /tag:\s*'strong'\s*\|\s*'b'\s*\|\s*'em'\s*\|\s*'i'\s*\|\s*'u'\s*\|\s*'code'\s*\|\s*'s'/);
      assert.match(schemaTs, /text:\s*string/);
      assert.match(schemaTs, /tailwindClass\?:/);
    });

    it('estende TextContentDiff com suporte a nós preservados, rich-text e interpolações', () => {
      assert.match(schemaTs, /originalHtml\?:/);
      assert.match(schemaTs, /currentHtml\?:/);
      assert.match(schemaTs, /hasPreservedChildren\?:/);
      assert.match(schemaTs, /preservedChildren\?:/);
      assert.match(schemaTs, /hasInterpolations\?:/);
      assert.match(schemaTs, /interpolationHints\?:/);
      assert.match(schemaTs, /richTextTags\?:/);
      assert.match(schemaTs, /suggestedReplacement\?:/);
    });
  });

  describe('2. Preservação Cirúrgica de Nós Filhos JSX (detectPreservedChildren)', () => {
    it('detecta elemento <svg> filho como ícone a preservar', () => {
      const mockSvg = {
        nodeType: 1,
        tagName: 'SVG',
        className: 'mr-2 h-4 w-4 lucide-plus',
        outerHTML: '<svg class="mr-2 h-4 w-4 lucide-plus"><path d="..." /></svg>',
        getAttribute: () => null,
      };
      const mockButton = {
        childNodes: [
          mockSvg,
          { nodeType: 3, textContent: ' Criar Projeto' },
        ],
      };

      const preserved = detectPreservedChildren(mockButton);
      assert.equal(preserved.length, 1);
      assert.equal(preserved[0].type, 'icon');
      assert.equal(preserved[0].tagName, 'svg');
      assert.ok(preserved[0].className?.includes('lucide-plus'));
      assert.ok(preserved[0].outerHtmlSnippet.includes('<svg'));
    });

    it('detecta componente de ícone React Fiber filho (ex: PlusIcon, CheckIcon)', () => {
      const mockIconEl = {
        nodeType: 1,
        tagName: 'SPAN',
        className: '',
        outerHTML: '<span class="icon-wrapper"><svg></svg></span>',
        getAttribute: () => null,
        __reactFiber: {
          type: { name: 'PlusIcon' },
        },
      };
      const mockEl = {
        childNodes: [
          mockIconEl,
          { nodeType: 3, textContent: 'Salvar' },
        ],
      };

      const preserved = detectPreservedChildren(mockEl);
      assert.equal(preserved.length, 1);
      assert.equal(preserved[0].type, 'icon');
      assert.equal(preserved[0].fiberComponentName, 'PlusIcon');
    });

    it('detecta elemento badge ou chip filho', () => {
      const mockBadge = {
        nodeType: 1,
        tagName: 'SPAN',
        className: 'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 badge',
        outerHTML: '<span class="badge">Novo</span>',
        getAttribute: () => null,
      };
      const mockEl = {
        childNodes: [
          { nodeType: 3, textContent: 'Mensagens ' },
          mockBadge,
        ],
      };

      const preserved = detectPreservedChildren(mockEl);
      assert.equal(preserved.length, 1);
      assert.equal(preserved[0].type, 'badge');
    });

    it('não considera tags de formatação rich-text como widgets isolados', () => {
      const mockStrong = {
        nodeType: 1,
        tagName: 'STRONG',
        className: '',
        outerHTML: '<strong>importante</strong>',
        getAttribute: () => null,
      };
      const mockEl = {
        childNodes: [
          { nodeType: 3, textContent: 'Aviso ' },
          mockStrong,
        ],
      };

      const preserved = detectPreservedChildren(mockEl);
      assert.equal(preserved.length, 0); // tags de formatação pura são gerenciadas pelo motor de rich-text
    });
  });

  describe('3. Detecção Inteligente de Interpolações JSX (detectInterpolations)', () => {
    it('detecta valores dinâmicos passados via React Fiber memoizedProps.children', () => {
      const mockEl = {
        textContent: 'Itens no carrinho: 3',
        __reactFiber: {
          memoizedProps: {
            children: ['Itens no carrinho: ', 3],
          },
        },
      };

      const result = detectInterpolations(mockEl);
      assert.equal(result.hasInterpolations, true);
      assert.ok(result.interpolationHints.length > 0);
      assert.ok(result.interpolationHints[0].includes('{3}'));
    });

    it('detecta padrão de interpolação textual com chaves {user.name}', () => {
      const mockEl = {
        textContent: 'Olá, {user.firstName || "Visitante"}!',
      };

      const result = detectInterpolations(mockEl);
      assert.equal(result.hasInterpolations, true);
      assert.ok(result.interpolationHints.some((h) => h.includes('{user.firstName || "Visitante"}')));
    });

    it('retorna falso quando o texto é 100% estático sem props dinâmicas', () => {
      const mockEl = {
        textContent: 'Clique para continuar',
        __reactFiber: {
          memoizedProps: {
            children: 'Clique para continuar',
          },
        },
      };

      const result = detectInterpolations(mockEl);
      assert.equal(result.hasInterpolations, false);
      assert.equal(result.interpolationHints.length, 0);
    });
  });

  describe('4. Extração de Tags Rich-Text e Mapeamento Tailwind (extractRichTextTags)', () => {
    it('extrai tags strong e b mapeando para font-bold', () => {
      const mockEl = {
        querySelectorAll: (selector) => {
          if (selector.includes('strong')) {
            return [
              { tagName: 'STRONG', textContent: 'Destaque' },
              { tagName: 'B', textContent: 'Negrito' },
            ];
          }
          return [];
        },
      };

      const tags = extractRichTextTags(mockEl);
      assert.equal(tags.length, 2);
      assert.equal(tags[0].tag, 'strong');
      assert.equal(tags[0].tailwindClass, 'font-bold');
      assert.equal(tags[1].tag, 'b');
      assert.equal(tags[1].tailwindClass, 'font-bold');
    });

    it('extrai tags em/i mapeando para italic e u para underline', () => {
      const mockEl = {
        querySelectorAll: () => [
          { tagName: 'EM', textContent: 'itálico' },
          { tagName: 'U', textContent: 'sublinhado' },
        ],
      };

      const tags = extractRichTextTags(mockEl);
      assert.equal(tags.length, 2);
      assert.equal(tags[0].tailwindClass, 'italic');
      assert.equal(tags[1].tailwindClass, 'underline');
    });

    it('extrai tags code mapeando para font-mono', () => {
      const mockEl = {
        querySelectorAll: () => [{ tagName: 'CODE', textContent: 'npm install' }],
      };

      const tags = extractRichTextTags(mockEl);
      assert.equal(tags.length, 1);
      assert.equal(tags[0].tag, 'code');
      assert.ok(tags[0].tailwindClass?.includes('font-mono'));
    });
  });

  describe('5. SessionStore — Registro e Histórico Não-Destrutivo (Undo/Redo)', () => {
    it('SessionStore.recordTextChange aceita metadados cirúrgicos e gera suggestedReplacement', () => {
      assert.match(sessionStoreTs, /public recordTextChange\(/);
      assert.match(sessionStoreTs, /details\?: TextEditDetails/);
      assert.match(schemaTs, /export interface TextEditDetails[\s\S]*preservedChildren\?:[\s\S]*richTextTags\?:/);
      assert.match(sessionStoreTs, /suggestedReplacement/);
      assert.match(bundleContent, /recordTextChange\(el,\s*originalText,\s*newText/);
    });

    it('undoLastAction restaura previousHtml preservando nós filhos sem deletar SVG', () => {
      assert.match(sessionStoreTs, /if\s*\(typeof last\.previousHtml === 'string'\)\s*\{/);
      assert.match(sessionStoreTs, /last\.element\.innerHTML = last\.previousHtml;/);
      assert.match(bundleContent, /last\.element\.innerHTML = last\.previousHtml;/);
    });

    it('redoLastAction reaplica newHtml preservando nós filhos', () => {
      assert.match(sessionStoreTs, /if\s*\(typeof entry\.newHtml === 'string'\)\s*\{/);
      assert.match(sessionStoreTs, /entry\.element\.innerHTML = entry\.newHtml;/);
      assert.match(bundleContent, /entry\.element\.innerHTML = entry\.newHtml;/);
    });
  });

  describe('6. FloatingHUD e Barra de Ferramentas Flutuante de Rich-Text', () => {
    it('implementa seleção cirúrgica apenas do nó de texto em findFirstEditableTextNode', () => {
      assert.match(floatingHudTs, /findFirstEditableTextNode\(node/);
      assert.match(floatingHudTs, /nodeType === 3/);
      assert.match(floatingHudTs, /getAttribute\('contenteditable'\) === 'false'/);
      assert.match(bundleContent, /findFirstEditableTextNode/);
    });

    it('isola e protege nós filhos com contenteditable="false" temporário', () => {
      assert.match(floatingHudTs, /childEl\.setAttribute\('contenteditable',\s*'false'\)/);
      assert.match(floatingHudTs, /childEl\.setAttribute\('data-ajeito-preserved',\s*'true'\)/);
      assert.match(bundleContent, /childEl\.setAttribute\('contenteditable',\s*'false'\)/);
    });

    it('renderiza barra de ferramentas .ajeito-inline-toolbar com botões de formatação', () => {
      assert.match(floatingHudTs, /className = 'ajeito-inline-toolbar'/);
      assert.match(floatingHudTs, /data-cmd="bold"/);
      assert.match(floatingHudTs, /data-cmd="italic"/);
      assert.match(floatingHudTs, /data-cmd="underline"/);
      assert.match(floatingHudTs, /data-cmd="code"/);
      assert.match(floatingHudTs, /data-action="confirm"/);
      assert.match(floatingHudTs, /data-action="cancel"/);
      assert.match(bundleContent, /ajeito-inline-toolbar/);
    });

    it('suporta atalhos de teclado Ctrl+B, Ctrl+I, Ctrl+U e Escape para cancelar', () => {
      assert.match(floatingHudTs, /mod && e\.key\.toLowerCase\(\) === 'b'/);
      assert.match(floatingHudTs, /mod && e\.key\.toLowerCase\(\) === 'i'/);
      assert.match(floatingHudTs, /mod && e\.key\.toLowerCase\(\) === 'u'/);
      assert.match(floatingHudTs, /e\.key === 'Escape'/);
    });

    it('Shadow DOM possui estilos para a barra flutuante e badges de preservação', () => {
      assert.match(shadowHostTs, /\.ajeito-inline-toolbar\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-inline-badge--preserved\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-inline-badge--interp\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-inline-btn\[aria-pressed="true"\],\s*\n\s*\.ajeito-inline-btn--active\s*\{/);
      assert.match(shadowHostTs, /\.ajeito-scroll-region:focus-visible\s*\{[\s\S]*outline-offset:\s*-2px;/);
      assert.match(bundleContent, /\.ajeito-inline-toolbar/);
    });

    it('barra flutuante expõe aria-pressed nos 4 botões de formato, ativa via click e confirma no focusout', () => {
      assert.match(floatingHudTs, /data-cmd="bold"\s+aria-pressed="false"/);
      assert.match(floatingHudTs, /data-cmd="italic"\s+aria-pressed="false"/);
      assert.match(floatingHudTs, /data-cmd="underline"\s+aria-pressed="false"/);
      assert.match(floatingHudTs, /data-cmd="code"\s+aria-pressed="false"/);
      assert.match(floatingHudTs, /toolbar\.addEventListener\('click'/);
      assert.match(floatingHudTs, /toolbar\.addEventListener\('focusout'/);
      assert.match(floatingHudTs, /setPressed\('code',/);
    });

    it('aba Código aplica primitivo .ajeito-scroll-region nas 3 prévias roláveis', () => {
      assert.match(floatingHudTs, /id="ajeito-jsx-diff-preview"\s+\$\{scrollRegionAttrs\(/);
      assert.match(floatingHudTs, /id="ajeito-cssmodule-preview"\s+\$\{scrollRegionAttrs\(/);
      assert.match(floatingHudTs, /id="ajeito-props-snippet"\s+\$\{scrollRegionAttrs\(/);
    });
  });

  describe('7. SelectionEngine — Habilitação Inteligente de Duplo Clique', () => {
    it('permite edição de texto em elementos com até 6 filhos ou contendo nós inline', () => {
      assert.match(selectionEngineTs, /target\.children\.length <= 6/);
      assert.match(bundleContent, /target\.children\.length <= 6/);
    });
  });
});
