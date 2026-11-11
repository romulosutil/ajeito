import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
});
