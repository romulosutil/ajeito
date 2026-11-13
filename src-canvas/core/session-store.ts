/**
 * Ajeito — Session Store (ponto de entrada).
 * A implementação vive em `./session-store/*` (uma camada por responsabilidade; ver store.ts).
 * Este arquivo só reexporta a API pública, para que os imports existentes continuem válidos.
 */

export { SessionStore } from './session-store/store';
export type {
  SerializedSessionRecord,
  SerializedSessionState,
  SerializedUndoEntry,
  UndoEntry,
} from './session-store/base';
