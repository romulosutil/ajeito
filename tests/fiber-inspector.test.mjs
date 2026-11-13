import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readSessionStoreSource } from './helpers/session-store-source.mjs';
import path from 'node:path';
import { readFloatingHudSource } from './helpers/floating-hud-source.mjs';
import { readFiberInspectorSource } from './helpers/fiber-inspector-source.mjs';

// Extrai e valida a função diretamente do bundle e do source
const bundleContent = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

// Extrai a implementação de normalizeSourceFilePath do bundle
const normalizeFnMatch = bundleContent.match(/function normalizeSourceFilePath\([\s\S]*?\n  \}/);
if (!normalizeFnMatch) {
  throw new Error('Não foi possível encontrar normalizeSourceFilePath em scripts/ajeito-canvas.js');
}
const normalizeSourceFilePath = new Function(`${normalizeFnMatch[0]}; return normalizeSourceFilePath;`)();

// Extrai parseReact19DebugStack do bundle
const parseStackMatch = bundleContent.match(/function parseReact19DebugStack\([\s\S]*?\n  \}/);
if (!parseStackMatch) {
  throw new Error('Não foi possível encontrar parseReact19DebugStack em scripts/ajeito-canvas.js');
}
const parseReact19DebugStack = new Function(
  `const normalizeSourceFilePath = ${normalizeFnMatch[0]}; ${parseStackMatch[0]}; return parseReact19DebugStack;`
)();

// Extrai classifyAtomicRole do bundle
const classifyRoleMatch = bundleContent.match(/function classifyAtomicRole\([\s\S]*?\n  \}/);
const classifyAtomicRole = new Function(
  `const ATOM_NAME_PATTERNS = /^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;
   const MOLECULE_NAME_PATTERNS = /(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;
   const ORGANISM_NAME_PATTERNS = /(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;
   const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;
   ${classifyRoleMatch[0]};
   return classifyAtomicRole;`
)();

// Extrai sanitizeComponentProps do bundle
const sanitizePropsMatch = bundleContent.match(/function sanitizeComponentProps\([\s\S]*?\n  \}/);
if (!sanitizePropsMatch) {
  throw new Error('Não foi possível encontrar sanitizeComponentProps em scripts/ajeito-canvas.js');
}
const sanitizeComponentProps = new Function(`${sanitizePropsMatch[0]}; return sanitizeComponentProps;`)();

// Extrai extractComponentProps do bundle
const extractPropsMatch = bundleContent.match(/function extractComponentProps\([\s\S]*?\n  \}/);
if (!extractPropsMatch) {
  throw new Error('Não foi possível encontrar extractComponentProps em scripts/ajeito-canvas.js');
}
const extractComponentProps = new Function(
  `${sanitizePropsMatch[0]}; ${extractPropsMatch[0]}; return extractComponentProps;`
)();

// Extrai detectRSC do bundle
const detectRscMatch = bundleContent.match(/function detectRSC\([\s\S]*?\n  \}/);
if (!detectRscMatch) {
  throw new Error('Não foi possível encontrar detectRSC em scripts/ajeito-canvas.js');
}
const KNOWN_HANDLERS_MATCH = bundleContent.match(/const KNOWN_EVENT_HANDLERS = \[[\s\S]*?\];/);
const getFiberNameMatch = bundleContent.match(/function getFiberComponentName\([\s\S]*?\n  \}/);
const serverInfoMatch = bundleContent.match(/function isServerComponentInfo\([\s\S]*?\n  \}/);
const detectRSC = new Function(
  `${KNOWN_HANDLERS_MATCH[0]}; ${getFiberNameMatch[0]}; ${serverInfoMatch[0]}; ${detectRscMatch[0]}; return detectRSC;`
)();

describe('Fiber Inspector & Source Map Normalization', () => {
  describe('normalizeSourceFilePath', () => {
    it('normaliza URLs do Vite mantendo src/', () => {
      assert.equal(
        normalizeSourceFilePath('http://localhost:5173/src/components/Card.tsx'),
        'src/components/Card.tsx'
      );
      assert.equal(
        normalizeSourceFilePath('http://localhost:3000/src/components/ui/button.tsx?v=123'),
        'src/components/ui/button.tsx'
      );
    });

    it('normaliza URLs do Next.js App Router', () => {
      assert.equal(
        normalizeSourceFilePath('http://localhost:3000/app/pricing/page.tsx'),
        'app/pricing/page.tsx'
      );
    });

    it('normaliza caminhos absolutos do Windows com drive letter e backslashes', () => {
      assert.equal(
        normalizeSourceFilePath('C:\\Users\\sutil\\dev\\proj\\src\\components\\Card.tsx'),
        'src/components/Card.tsx'
      );
      assert.equal(
        normalizeSourceFilePath('file:///C:/Users/sutil/dev/proj/src/components/Card.tsx'),
        'src/components/Card.tsx'
      );
    });

    it('normaliza caminhos com webpack-internal', () => {
      assert.equal(
        normalizeSourceFilePath('webpack-internal:///(app-pages-browser)/./src/app/page.tsx'),
        'src/app/page.tsx'
      );
    });

    it('retorna null para caminhos vazios ou inválidos', () => {
      assert.equal(normalizeSourceFilePath(''), null);
      assert.equal(normalizeSourceFilePath(null), null);
      assert.equal(normalizeSourceFilePath(undefined), null);
    });
  });

  describe('parseReact19DebugStack (Suporte Windows e URLs)', () => {
    it('parseia stack trace tradicional do navegador com http://', () => {
      const stack = `Error\n    at renderWithHooks (react-dom.development.js:123)\n    at Button (http://localhost:3000/src/components/ui/button.tsx:18:11)`;
      const res = parseReact19DebugStack(stack);
      assert.equal(res.fileName, 'src/components/ui/button.tsx');
      assert.equal(res.lineNumber, 18);
      assert.equal(res.columnNumber, 11);
    });

    it('parseia stack trace no Windows com caminho C:\\ (Regressão Bug 2)', () => {
      const stack = `Error\n    at Button (C:\\Users\\sutil\\dev\\app\\src\\components\\Button.tsx:25:7)`;
      const res = parseReact19DebugStack(stack);
      assert.equal(res.fileName, 'src/components/Button.tsx');
      assert.equal(res.lineNumber, 25);
      assert.equal(res.columnNumber, 7);
    });

    it('parseia stack trace do Vite sem parênteses', () => {
      const stack = `Error\n    at http://localhost:5173/src/App.tsx:42:5`;
      const res = parseReact19DebugStack(stack);
      assert.equal(res.fileName, 'src/App.tsx');
      assert.equal(res.lineNumber, 42);
      assert.equal(res.columnNumber, 5);
    });

    it('ignora frames internos do node_modules e react-dom', () => {
      const stack = `Error\n    at internal (http://localhost:3000/node_modules/react/index.js:1:1)\n    at Card (http://localhost:3000/src/Card.tsx:10:2)`;
      const res = parseReact19DebugStack(stack);
      assert.equal(res.fileName, 'src/Card.tsx');
      assert.equal(res.lineNumber, 10);
    });
  });

  describe('classifyAtomicRole', () => {
    it('classifica Átomos por pasta (/ui/, /atoms/) ou nome', () => {
      assert.equal(classifyAtomicRole('src/components/ui/button.tsx', 'Button', 0), 'atom');
      assert.equal(classifyAtomicRole('src/atoms/Badge.tsx', 'Badge', 0), 'atom');
      assert.equal(classifyAtomicRole(null, 'Button', 0), 'atom');
    });

    it('classifica Moléculas por pasta (/molecules/) ou nome', () => {
      assert.equal(classifyAtomicRole('src/components/molecules/SearchBar.tsx', 'SearchBar', 1), 'molecule');
      assert.equal(classifyAtomicRole(null, 'Card', 1), 'molecule');
      assert.equal(classifyAtomicRole(null, 'FormItem', 1), 'molecule');
    });

    it('classifica Organismos por pasta (/organisms/, /sections/) ou nome', () => {
      assert.equal(classifyAtomicRole('src/components/organisms/Hero.tsx', 'Hero', 2), 'organism');
      assert.equal(classifyAtomicRole(null, 'Navbar', 2), 'organism');
      assert.equal(classifyAtomicRole(null, 'PricingTable', 2), 'organism');
    });

    it('classifica Páginas por rota ou sufixo', () => {
      assert.equal(classifyAtomicRole('src/app/pricing/page.tsx', 'PricingPage', 3), 'page');
      assert.equal(classifyAtomicRole('src/pages/index.tsx', 'Index', 3), 'page');
    });
  });

  describe('Leitura e Higienização de Props (memoizedProps)', () => {
    it('preserva tipos primitivos (string, número, booleano, null)', () => {
      const raw = {
        variant: 'destructive',
        size: 'lg',
        count: 42,
        active: true,
        disabled: false,
        extra: null,
      };
      const clean = sanitizeComponentProps(raw);
      assert.equal(clean.variant, 'destructive');
      assert.equal(clean.size, 'lg');
      assert.equal(clean.count, 42);
      assert.equal(clean.active, true);
      assert.equal(clean.disabled, false);
      assert.equal(clean.extra, null);
    });

    it('ignora propriedades internas do React (__self, __source, key, ref)', () => {
      const raw = {
        __self: {},
        __source: {},
        key: 'item-1',
        ref: { current: null },
        title: 'Título Válido',
      };
      const clean = sanitizeComponentProps(raw);
      assert.equal(clean.__self, undefined);
      assert.equal(clean.__source, undefined);
      assert.equal(clean.key, undefined);
      assert.equal(clean.ref, undefined);
      assert.equal(clean.title, 'Título Válido');
    });

    it('representa funções de forma segura sem quebrar JSON', () => {
      const raw = {
        onClick: () => {},
        handleCustom: function onSaveItem() {},
      };
      const clean = sanitizeComponentProps(raw);
      assert.equal(clean.onClick, '[Function: onClick]');
      assert.equal(clean.handleCustom, '[Function: onSaveItem]');
    });

    it('trata a prop children preservando texto ou simplificando elementos complexos', () => {
      const textChild = { children: 'Salvar Alterações' };
      assert.equal(sanitizeComponentProps(textChild).children, 'Salvar Alterações');

      const arrayChildren = { children: [{ id: 1 }, { id: 2 }, { id: 3 }] };
      assert.equal(sanitizeComponentProps(arrayChildren).children, '[ReactNode x3]');

      const elementChild = {
        children: {
          $$typeof: Symbol.for('react.element'),
          type: { displayName: 'CustomIcon' },
        },
      };
      assert.equal(sanitizeComponentProps(elementChild).children, '[ReactNode: <CustomIcon>]');
    });

    it('protege contra referências circulares sem estourar pilha de recursão', () => {
      const circularObj = { name: 'Parent' };
      circularObj.self = circularObj;
      const clean = sanitizeComponentProps(circularObj);
      assert.equal(clean.name, 'Parent');
      assert.equal(clean.self, '[Circular]');
    });

    it('extrai props a partir de nós React Fiber via memoizedProps ou pendingProps', () => {
      const mockFiber = {
        memoizedProps: {
          variant: 'outline',
          size: 'sm',
          className: 'px-3 py-1 font-mono',
        },
      };
      const extracted = extractComponentProps(mockFiber);
      assert.equal(extracted.variant, 'outline');
      assert.equal(extracted.size, 'sm');
      assert.equal(extracted.className, 'px-3 py-1 font-mono');
    });

    it('extrai props a partir de instâncias de componentes Vue 3', () => {
      const mockVueComp = {
        props: {
          color: 'emerald',
          isFullWidth: true,
        },
      };
      const extracted = extractComponentProps(mockVueComp);
      assert.equal(extracted.color, 'emerald');
      assert.equal(extracted.isFullWidth, true);
    });
  });

  describe('Detecção de React Server Components (RSC)', () => {
    it('detecta RSC através de React 19 _debugInfo com env: Server', () => {
      const fiber = {
        _debugInfo: [{ name: 'PricingPage', env: 'Server' }],
        type: function PricingPage() {},
      };
      const result = detectRSC(fiber, 'src/app/pricing/page.tsx');
      assert.equal(result.isRSC, true);
      assert.equal(result.renderEnv, 'server');
      assert.ok(result.reason.includes('_debugInfo: Server'));
    });

    it('detecta Client Component através de React 19 _debugInfo com env: Client', () => {
      const fiber = {
        _debugInfo: [{ name: 'InteractiveCounter', env: 'Client' }],
        type: function InteractiveCounter() {},
      };
      const result = detectRSC(fiber, 'src/components/counter.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('_debugInfo: Client'));
    });

    it('não marca como RSC um Client Component apenas porque um Server Component o renderizou', () => {
      const fiber = {
        _debugInfo: [{ name: 'PricingPage', env: 'Server' }],
        type: function PricingToggle() {},
        memoizedState: null,
      };
      const result = detectRSC(fiber, 'src/components/pricing-toggle.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
    });

    it('atribui RSC a elementos host produzidos diretamente por um Server Component (_debugInfo)', () => {
      const fiber = {
        _debugInfo: [
          { name: 'RootLayout', env: 'Server' },
          { name: 'PricingPage', env: 'Server' },
        ],
        type: 'section',
      };
      const result = detectRSC(fiber, null);
      assert.equal(result.isRSC, true);
      assert.equal(result.renderEnv, 'server');
      assert.ok(result.reason.includes('PricingPage'));
    });

    it('detecta fronteira de Client Reference ("use client") pelo $$typeof', () => {
      const fiber = { type: { $$typeof: Symbol.for('react.client.reference') } };
      const result = detectRSC(fiber, 'src/app/page.tsx');
      assert.equal(result.isRSC, false);
      assert.ok(result.reason.includes('use client'));
    });

    it('detecta RSC pela convenção de arquivo .server.tsx', () => {
      const result = detectRSC(null, 'src/components/UserList.server.tsx');
      assert.equal(result.isRSC, true);
      assert.equal(result.renderEnv, 'server');
      assert.ok(result.reason.includes('.server'));
    });

    it('detecta Client Component pela convenção de arquivo .client.tsx', () => {
      const result = detectRSC(null, 'src/components/ThemeToggle.client.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('.client'));
    });

    it('detecta funções assíncronas como Server Components (Async Server Component do React 19)', () => {
      const asyncFn = async function AsyncDataFeed() {};
      const fiber = { type: asyncFn };
      const result = detectRSC(fiber, 'src/app/feed.tsx');
      assert.equal(result.isRSC, true);
      assert.equal(result.renderEnv, 'server');
      assert.ok(result.reason.includes('Async Server Component'));
    });

    it('classifica como Client Component quando o Fiber possui hooks de estado (useState)', () => {
      const fiber = {
        memoizedState: { memoizedState: 'current-value', next: null },
        type: function StatefulInput() {},
      };
      const result = detectRSC(fiber, 'src/app/form/page.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('hooks de estado'));
    });

    it('classifica como Client Component quando o Fiber possui event handlers cliente (onClick)', () => {
      const fiber = {
        memoizedProps: { onClick: () => {} },
        memoizedState: null,
        type: function ActionButton() {},
      };
      const result = detectRSC(fiber, 'src/app/page.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('onClick'));
    });

    it('sem Fiber, páginas Next.js App Router (/app/**/page.tsx) são RSC por convenção (confiança média)', () => {
      const result = detectRSC(null, 'src/app/dashboard/page.tsx');
      assert.equal(result.isRSC, true);
      assert.equal(result.renderEnv, 'server');
      assert.equal(result.confidence, 'medium');
      assert.ok(result.reason.includes('Next.js App Router'));
    });

    it('um componente com Fiber no cliente nunca é RSC, mesmo em /app/**/page.tsx (Server Components não geram Fiber)', () => {
      const fiber = {
        memoizedProps: { title: 'Dashboard' },
        memoizedState: null,
        type: function Page() {},
      };
      const result = detectRSC(fiber, 'src/app/dashboard/page.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('Fiber no cliente'));
    });

    it('elemento host cujo _debugOwner é um Server Component (sem Fiber) é RSC', () => {
      const fiber = { type: 'h2', _debugOwner: { name: 'ServerCard', env: 'Server' } };
      const result = detectRSC(fiber, null);
      assert.equal(result.isRSC, true);
      assert.ok(result.reason.includes('_debugOwner'));
      assert.ok(result.reason.includes('ServerCard'));
    });

    it('elemento host cujo dono é um Client Component (Fiber) não é marcado como RSC', () => {
      const fiber = {
        type: 'button',
        _debugOwner: { tag: 0, type: function ClientBadge() {}, _debugOwner: { name: 'ServerCard', env: 'Server' } },
      };
      const result = detectRSC(fiber, null);
      assert.equal(result.isRSC, false);
    });

    it('classifica rotas do Pages Router (/pages/**) como Client Component (SSR clássico)', () => {
      const fiber = {
        memoizedProps: {},
        memoizedState: null,
        type: function Index() {},
      };
      const result = detectRSC(fiber, 'src/pages/index.tsx');
      assert.equal(result.isRSC, false);
      assert.equal(result.renderEnv, 'client');
      assert.ok(result.reason.includes('Pages Router'));
    });
  });

  describe('Cadeia de Server Components (_debugOwner do React 19)', () => {
    const collectMatch = bundleContent.match(/function collectServerOwners\([\s\S]*?\n  \}/);
    const collectServerOwners = new Function(
      `${serverInfoMatch[0]}; ${collectMatch[0]}; return collectServerOwners;`
    )();

    it('coleta ServerCard e Page a partir de um elemento host dono de servidor', () => {
      const page = { name: 'Page', env: 'Server', owner: null };
      const card = { name: 'ServerCard', env: 'Server', owner: page };
      const owners = collectServerOwners({ type: 'h2', _debugOwner: card });
      assert.deepEqual(owners.map((o) => o.name), ['ServerCard', 'Page']);
    });

    it('atravessa Fibers de Client Components (ClientButton < ServerCard < Page)', () => {
      const page = { name: 'Page', env: 'Server', owner: null };
      const card = { name: 'ServerCard', env: 'Server', owner: page };
      const clientFiber = { tag: 0, type: function ClientButton() {}, _debugOwner: card };
      const owners = collectServerOwners({ type: 'button', _debugOwner: clientFiber });
      assert.deepEqual(owners.map((o) => o.name), ['ServerCard', 'Page']);
    });

    it('não entra em loop com owners circulares e ignora owners de cliente', () => {
      const a = { name: 'A', env: 'Server' };
      a.owner = a;
      assert.equal(collectServerOwners({ _debugOwner: a }).length, 1);
      assert.equal(collectServerOwners({ _debugOwner: { name: 'X', env: 'Client' } }).length, 0);
    });

    it('extractComponentStack inclui frames de servidor e filtra ruído do router do Next', () => {
      const src = readFiberInspectorSource();
      assert.ok(src.includes('pushServerFrames()'));
      assert.ok(src.includes('LayoutRouterContext'));
      assert.ok(bundleContent.includes('function collectServerOwners'));
    });
  });

  describe('Integração UI e Shadow DOM para RSC e Props', () => {
    it('Shadow DOM possui classes .ajeito-rsc-pill e variantes server/client', () => {
      assert.ok(bundleContent.includes('.ajeito-rsc-pill'));
      assert.ok(bundleContent.includes('.ajeito-rsc-pill--server'));
      assert.ok(bundleContent.includes('.ajeito-rsc-pill--client'));
      assert.ok(bundleContent.includes('.ajeito-behavior-chip--rsc'));
    });

    it('FloatingHUD contém seção de Props do Componente e botão de cópia no Dev Mode', () => {
      assert.ok(bundleContent.includes('Props do Componente'));
      assert.ok(bundleContent.includes('id="ajeito-copy-props"'));
      assert.ok(bundleContent.includes('id="ajeito-props-snippet"'));
      assert.ok(bundleContent.includes('Ambiente & Renderização'));
    });

    it('HUD escapa props, motivo RSC e nome do componente antes de injetar no innerHTML', () => {
      const hud = readFloatingHudSource();
      assert.ok(hud.includes('escapeHtml(JSON.stringify(primaryFrame.props'));
      assert.ok(hud.includes('escapeHtml(primaryFrame.rscReason'));
      assert.ok(hud.includes("escapeHtml(primaryFrame.fileName ? primaryFrame.fileName.split('/').pop()"), 'fallback <tag> do cabeçalho deve ser escapado');
      assert.ok(!/[⚡💻]/u.test(hud.slice(hud.indexOf('Ambiente & Renderização'), hud.indexOf('Props do Componente'))));
    });

    it('buildPayload envia props sem o alias memoizedProps duplicado', () => {
      const store = readSessionStoreSource();
      assert.ok(store.includes('slimRecordForPayload'));
      assert.ok(/const { memoizedProps: _alias, ...rest } = frame;/.test(store));
      assert.ok(bundleContent.includes('slimRecordForPayload'));
    });

    it('SelectionOverlay renderiza pílula RSC quando isServerComponent for true', () => {
      assert.ok(bundleContent.includes('rscPill'));
      assert.ok(bundleContent.includes('ajeito-rsc-pill--server'));
    });
  });
});
