/**
 * Ajeito — Biblioteca de Ícones SVG Vetoriais Inline (Estilo Lucide / Figma UI3)
 * Substitui 100% dos emojis da interface visual por SVGs inline limpos,
 * com espessura de traço consistente (stroke-width: 1.75 - 2px) e tamanho uniforme.
 */

export const AjeitoIcons = {
  svg(inner: string, size = 14, strokeWidth = 1.75): string {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="ajeito-icon" style="vertical-align:middle;flex-shrink:0;">${inner}</svg>`;
  },

  sparkles(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
      size
    );
  },

  layers(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/>',
      size
    );
  },

  cursorClick(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="m13 13 6 6"/>',
      size
    );
  },

  hand(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
      size
    );
  },

  magnet(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m6 15-4-4 6.7-6.7a7.07 7.07 0 0 1 10 0l4.7 4.7-4 4"/><path d="m9 12 3 3"/><path d="m15 6 3 3"/>',
      size
    );
  },

  crosshair(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
      size
    );
  },

  cornerLeftUp(size = 14): string {
    return AjeitoIcons.svg(
      '<polyline points="14 9 9 4 4 9"/><path d="M20 20h-7a4 4 0 0 1-4-4V4"/>',
      size
    );
  },

  rotateCcw(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
      size
    );
  },

  rotateCw(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.99 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
      size
    );
  },

  trash2(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
      size
    );
  },

  mapPin(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
      size
    );
  },

  component(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M5.5 8.5 9 12l-3.5 3.5L2 12l3.5-3.5Z"/><path d="m12 2 3.5 3.5L12 9 8.5 5.5 12 2Z"/><path d="M18.5 8.5 22 12l-3.5 3.5L15 12l3.5-3.5Z"/><path d="m12 15 3.5 3.5L12 22l-3.5-3.5L12 15Z"/>',
      size
    );
  },

  bookOpen(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
      size
    );
  },

  palette(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
      size
    );
  },

  pipette(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m14 7 3 3"/><path d="M7.7 13.3 2 19l3 3 5.7-5.7a6.02 6.02 0 0 0 8.5-8.5l-3-3a6 6 0 0 0-8.5 8.5z"/>',
      size
    );
  },

  arrowRight(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      size
    );
  },

  arrowLeft(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
      size
    );
  },

  move(size = 14): string {
    return AjeitoIcons.svg(
      '<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/>',
      size
    );
  },

  arrowUp(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
      size
    );
  },

  arrowDown(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
      size
    );
  },

  alignCenter(size = 14): string {
    return AjeitoIcons.svg(
      '<line x1="21" x2="3" y1="6" y2="6"/><line x1="17" x2="7" y1="12" y2="12"/><line x1="19" x2="5" y1="18" y2="18"/>',
      size
    );
  },

  check(size = 14): string {
    return AjeitoIcons.svg('<polyline points="20 6 9 17 4 12"/>', size);
  },

  checkCircle2(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
      size
    );
  },

  alertTriangle(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
      size
    );
  },

  wand2(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
      size
    );
  },

  sliders(size = 14): string {
    return AjeitoIcons.svg(
      '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="1" x2="7" y1="14" y2="14"/><line x1="9" x2="15" y1="8" y2="8"/><line x1="17" x2="23" y1="16" y2="16"/>',
      size
    );
  },

  code(size = 14): string {
    return AjeitoIcons.svg(
      '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
      size
    );
  },

  plus(size = 14): string {
    return AjeitoIcons.svg(
      '<line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>',
      size
    );
  },

  info(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
      size
    );
  },

  alertCircle(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
      size
    );
  },

  x(size = 14): string {
    return AjeitoIcons.svg(
      '<line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/>',
      size
    );
  },

  chevronRight(size = 12): string {
    return AjeitoIcons.svg('<polyline points="9 18 15 12 9 6"/>', size);
  },

  chevronDown(size = 12): string {
    return AjeitoIcons.svg('<polyline points="6 9 12 15 18 9"/>', size);
  },

  type(size = 14): string {
    return AjeitoIcons.svg(
      '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
      size
    );
  },

  copy(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
      size
    );
  },

  activity(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
      size
    );
  },

  zap(size = 14): string {
    return AjeitoIcons.svg(
      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
      size
    );
  },

  mousePointer(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>',
      size
    );
  },

  focus(size = 14): string {
    return AjeitoIcons.svg(
      '<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
      size
    );
  },

  lock(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      size
    );
  },

  unlock(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
      size
    );
  },

  grid(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
      size
    );
  },

  image(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
      size
    );
  },

  eye(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
      size
    );
  },

  eyeOff(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
      size
    );
  },

  box(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
      size
    );
  },

  refreshCw(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      size
    );
  },

  search(size = 14): string {
    return AjeitoIcons.svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', size);
  },

  messageSquare(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      size
    );
  },

  loader(size = 14): string {
    return AjeitoIcons.svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>', size);
  },

  bot(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
      size
    );
  },

  anchor(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>',
      size
    );
  },

  // --- HUD: barra de edição inline e prefixos dos fields ---
  bold(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
      size
    );
  },

  italic(size = 14): string {
    return AjeitoIcons.svg(
      '<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>',
      size
    );
  },

  underline(size = 14): string {
    return AjeitoIcons.svg('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>', size);
  },

  gap(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="6" height="16" x="3" y="4" rx="1"/><rect width="6" height="16" x="15" y="4" rx="1"/><path d="M12 9v6"/>',
      size
    );
  },

  padding(size = 14): string {
    return AjeitoIcons.svg(
      '<rect width="18" height="18" x="3" y="3" rx="2"/><rect width="8" height="8" x="8" y="8" rx="1"/>',
      size
    );
  },

  aLargeSmall(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M21 14h-5"/><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"/><path d="M4.5 13h6"/><path d="m3 16 4.5-9 4.5 9"/>',
      size
    );
  },

  square(size = 14): string {
    return AjeitoIcons.svg('<rect width="18" height="18" x="3" y="3" rx="2"/>', size);
  },

  radius(size = 14): string {
    return AjeitoIcons.svg('<path d="M4 20v-8a8 8 0 0 1 8-8h8"/>', size);
  },

  droplet(size = 14): string {
    return AjeitoIcons.svg(
      '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
      size
    );
  },
};
