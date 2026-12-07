export const LAYOUT_EDITOR_STYLES = `
      .ajeito-grid-lines { position: absolute; inset: 0; overflow: clip; z-index: 4; pointer-events: none; }
      .ajeito-grid-line {
        position: absolute; border: 0; padding: 0; background: transparent;
        color: var(--ajeito-reference-ink, #67e8f9); pointer-events: auto; touch-action: none;
      }
      .ajeito-grid-line::after { content: ''; position: absolute; background: currentColor; }
      .ajeito-grid-line:hover, .ajeito-grid-line:focus-visible { color: var(--ajeito-text-primary); }
      .ajeito-grid-line--column { width: 12px; margin-left: -6px; cursor: col-resize; }
      .ajeito-grid-line--column::after { inset: 0 5px; }
      .ajeito-grid-line--row { height: 12px; margin-top: -6px; cursor: row-resize; }
      .ajeito-grid-line--row::after { inset: 5px 0; }
      .ajeito-drop-line.ajeito-drop-line--cell {
        box-sizing: border-box; border: 2px solid #67e8f9; background: rgb(103 232 249 / 14%); box-shadow: none;
      }
      .ajeito-container-guide {
        position: fixed; display: grid; overflow: clip; pointer-events: none; z-index: 3;
      }
      .ajeito-container-guide > i { background-color: rgb(103 232 249 / 12%); outline: 1px solid rgb(103 232 249 / 55%); outline-offset: -1px; }
      .ajeito-layout-actions { display: flex; flex-wrap: wrap; gap: 6px; }
      .ajeito-design-fields { display: grid; gap: 8px; }
      .ajeito-design-fields .ajeito-prop { min-width: 0; }
      .ajeito-design-fields select { max-width: 100%; }
      .ajeito-design-form { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; align-items: end; }
      .ajeito-design-form textarea { min-height: var(--ajeito-control-h); resize: vertical; }
      .ajeito-design-checkbox { display: flex; align-items: center; gap: 6px; }
      .ajeito-screen-preview {
        position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: none; max-height: none;
        margin: 0; padding: 0; border: 0; display: grid; color: var(--ajeito-text-primary);
        grid-template-rows: auto minmax(0, 1fr); background: var(--ajeito-bg-surface); pointer-events: auto;
      }
      .ajeito-screen-preview-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 12px; }
      .ajeito-screen-preview-area { position: relative; overflow: auto; background: var(--ajeito-bg-base); }
      .ajeito-screen-preview-frame { display: block; height: 100%; border: 0; background: white; margin-inline: auto; }
      .ajeito-screen-preview:not([open]) { display: none; }
`;
