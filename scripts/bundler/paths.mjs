/**
 * Ajeito Bundler — caminhos padrão (raiz do repo, entrada e saída do bundle).
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(__dirname, '..', '..');
export const DEFAULT_ENTRY = path.join(ROOT_DIR, 'src-canvas', 'index.ts');
export const DEFAULT_OUTPUT = path.join(ROOT_DIR, 'scripts', 'ajeito-canvas.js');
