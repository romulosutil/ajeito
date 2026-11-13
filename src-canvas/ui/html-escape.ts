/**
 * Ajeito — Escape de rótulos vindos da página do usuário (id, classes, displayName de componentes)
 * antes de interpolá-los em `innerHTML` no Shadow DOM do canvas.
 *
 * Regressão (QA 1.16.4): um elemento com `id='x"><img src=x onerror=...>'` executava o handler
 * ao ser selecionado, pois o rótulo do badge/HUD/camadas era montado via template string crua.
 */
export function escapeHtmlLabel(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
