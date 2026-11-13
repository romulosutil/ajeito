/**
 * Ajeito — Fiber Inspector: classificação de Design Atômico (atom / molecule / organism / page) e detecção de primitivos do Design System.
 */

import type { AtomicDesignRole } from '../../types/schema';

const ATOM_NAME_PATTERNS =
  /^(Button|IconButton|Badge|Tag|Input|TextInput|Textarea|Select|Checkbox|Radio|Switch|Toggle|Avatar|Icon|Label|Tooltip|Spinner|Skeleton|Separator|Divider|Chip|Link|Text|Heading)$/i;

const MOLECULE_NAME_PATTERNS =
  /(Card|Field|FormItem|InputGroup|SearchBar|MenuItem|NavItem|ListItem|Stat|Metric|Alert|Toast|Banner|Breadcrumb|Pagination|Tabs|Accordion|Dropdown|Popover|Dialog|Modal|EmptyState)/i;

const ORGANISM_NAME_PATTERNS =
  /(Header|Navbar|Footer|Sidebar|Hero|Pricing|Section|Table|DataGrid|Form|Feed|Timeline|Kanban|Dashboard|Carousel|Gallery|Auth|Checkout)/i;

const PAGE_NAME_PATTERNS = /(Page|View|Screen|Layout|Template|Route)$/i;

/**
 * Determina se um arquivo ou componente pertence à camada de primitivos / Design System.
 */
export function isPrimitivePathOrName(fileName: string | null, componentName: string): boolean {
  const lowerFile = (fileName || '').toLowerCase();
  if (
    lowerFile.includes('/ui/') ||
    lowerFile.includes('/atoms/') ||
    lowerFile.includes('/molecules/') ||
    lowerFile.includes('/primitives/') ||
    lowerFile.includes('/design-system/')
  ) {
    return true;
  }
  return ATOM_NAME_PATTERNS.test(componentName);
}

/**
 * Classifica o papel do componente dentro da arquitetura de Design Atômico
 * (`atom`, `molecule`, `organism`, `page`) combinando caminho do arquivo, nome e posição na pilha.
 */
export function classifyAtomicRole(
  fileName: string | null,
  componentName: string,
  stackDepthIndex: number
): AtomicDesignRole {
  const lowerFile = (fileName || '').toLowerCase();

  // 1. Verificação explícita por estrutura de pastas
  if (
    lowerFile.includes('/app/') ||
    lowerFile.includes('/pages/') ||
    lowerFile.includes('/routes/') ||
    lowerFile.includes('/views/')
  ) {
    if (
      lowerFile.endsWith('page.tsx') ||
      lowerFile.endsWith('page.jsx') ||
      lowerFile.endsWith('layout.tsx') ||
      PAGE_NAME_PATTERNS.test(componentName)
    ) {
      return 'page';
    }
  }

  if (lowerFile.includes('/atoms/') || lowerFile.includes('/ui/') || lowerFile.includes('/primitives/')) {
    return 'atom';
  }
  if (lowerFile.includes('/molecules/')) {
    return 'molecule';
  }
  if (lowerFile.includes('/organisms/') || lowerFile.includes('/sections/') || lowerFile.includes('/blocks/')) {
    return 'organism';
  }

  // 2. Verificação por nomenclatura semântica do componente
  if (PAGE_NAME_PATTERNS.test(componentName)) return 'page';
  if (ATOM_NAME_PATTERNS.test(componentName)) return 'atom';
  if (MOLECULE_NAME_PATTERNS.test(componentName)) return 'molecule';
  if (ORGANISM_NAME_PATTERNS.test(componentName)) return 'organism';

  // 3. Fallback heurístico pela profundidade na pilha de componentes
  if (stackDepthIndex === 0) return 'atom';
  if (stackDepthIndex === 1) return 'molecule';
  if (stackDepthIndex === 2) return 'organism';
  return 'page';
}
