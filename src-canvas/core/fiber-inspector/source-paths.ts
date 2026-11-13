/**
 * Ajeito — Fiber Inspector: normalização de caminhos de arquivo e parser de stack trace (React 19 / SSR / Vite / Webpack).
 */

/**
 * Normaliza caminhos de arquivos absolutos ou URLs do bundler (Vite/Webpack/Next.js)
 * para caminhos relativos limpos a partir da raiz do projeto (ex: "src/components/ui/button.tsx").
 */
export function normalizeSourceFilePath(rawPath: string | null | undefined): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;

  let cleaned = rawPath
    .trim()
    .replace(/^webpack-internal:\/\/\/(\([^)]+\)\/)?/, '')
    .replace(/^file:\/\/\//, '')
    .replace(/^https?:\/\/[^/]+\//, '')
    .replace(/\?.*$/, '')
    .replace(/\\/g, '/');

  // Garante que o caminho inicie com barra para casar marcadores no início da string
  const withLeadingSlash = cleaned.startsWith('/') ? cleaned : '/' + cleaned.replace(/^\.\//, '');

  // Remove prefixos comuns de pastas do sistema até encontrar marcadores típicos de projeto
  const projectMarkers = ['/src/', '/app/', '/pages/', '/components/', '/packages/', '/apps/'];
  for (const marker of projectMarkers) {
    const idx = withLeadingSlash.indexOf(marker);
    if (idx !== -1) {
      return withLeadingSlash.slice(idx + 1);
    }
  }

  return cleaned.replace(/^\/+/, '') || null;
}

/**
 * Extrai arquivo, linha e coluna de uma string de Error Stack do React 19 (`_debugStack.stack`).
 */
export function parseReact19DebugStack(stackString: string): {
  fileName: string | null;
  lineNumber: number | null;
  columnNumber: number | null;
} {
  const lines = stackString.split('\n');
  for (const line of lines) {
    // Ignora frames internos do node_modules ou chunks do próprio React
    if (
      line.includes('node_modules') ||
      line.includes('react-dom') ||
      line.includes('ajeito-canvas')
    ) {
      continue;
    }

    // Casa formatos: "at Button (http://localhost:3000/src/components/ui/button.tsx:18:11)"
    // ou "http://localhost:5173/src/App.tsx:42:7" ou Windows "at Button (C:\Users\...\Button.tsx:18:11)"
    const match = line.match(
      /(?:\(|at\s+)(https?:\/\/[^\s)]+|webpack-internal:\/\/\/[^\s)]+|file:\/\/\/[^\s)]+|[a-zA-Z]:[\\/][^\s)]+|\/[^\s)]+):(\d+):(\d+)\)?/
    );
    if (match) {
      const rawUrl = match[1];
      const lineNum = parseInt(match[2], 10);
      const colNum = parseInt(match[3], 10);
      return {
        fileName: normalizeSourceFilePath(rawUrl),
        lineNumber: Number.isNaN(lineNum) ? null : lineNum,
        columnNumber: Number.isNaN(colNum) ? null : colNum,
      };
    }
  }
  return { fileName: null, lineNumber: null, columnNumber: null };
}
