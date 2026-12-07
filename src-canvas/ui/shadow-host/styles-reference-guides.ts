export const REFERENCE_GUIDE_STYLES = `
      .ajeito-reference-guides {
        position: absolute;
        inset: 0;
        overflow: clip;
        z-index: 5;
        pointer-events: none;
        --ajeito-reference-ink: #67e8f9;
      }
      .ajeito-reference-ruler {
        position: absolute;
        display: block;
        padding: 0;
        border: 0;
        background-color: var(--ajeito-bg-surface);
        background-repeat: repeat;
        color: var(--ajeito-text-secondary);
        font: var(--ajeito-text-xs)/1 var(--ajeito-font-mono);
        overflow: hidden;
        pointer-events: auto;
        touch-action: none;
        user-select: none;
      }
      .ajeito-reference-ruler--y {
        inset: 0 0 auto var(--ajeito-ruler-size);
        height: var(--ajeito-ruler-size);
        border-bottom: 1px solid var(--ajeito-border-default);
        background-image: linear-gradient(to right, var(--ajeito-text-secondary) 1px, transparent 1px);
        background-size: 10px 5px;
        background-position: var(--ajeito-ruler-position, 0px) bottom;
        background-repeat: repeat-x;
        cursor: ns-resize;
      }
      .ajeito-reference-ruler--x {
        inset: var(--ajeito-ruler-size) auto 0 0;
        width: var(--ajeito-ruler-size);
        border-right: 1px solid var(--ajeito-border-default);
        background-image: linear-gradient(to bottom, var(--ajeito-text-secondary) 1px, transparent 1px);
        background-size: 5px 10px;
        background-position: right var(--ajeito-ruler-position, 0px);
        background-repeat: repeat-y;
        cursor: ew-resize;
      }
      .ajeito-reference-ruler > span { position: absolute; inset: 0; pointer-events: none; }
      .ajeito-reference-ruler > span > span { position: absolute; }
      .ajeito-reference-ruler--y > span > span {
        top: 4px;
        left: var(--ajeito-ruler-position);
        padding-left: 3px;
        border-left: 1px solid currentColor;
      }
      .ajeito-reference-ruler--x > span > span {
        top: var(--ajeito-ruler-position);
        left: 4px;
        padding-top: 3px;
        border-top: 1px solid currentColor;
        writing-mode: vertical-rl;
      }
      .ajeito-reference-guide { position: absolute; }
      .ajeito-reference-guide--x {
        inset: 0 auto 0 var(--ajeito-guide-position);
        border-left: 1px dashed var(--ajeito-reference-ink);
        box-shadow: 1px 0 #0f172a80;
      }
      .ajeito-reference-guide--y {
        inset: var(--ajeito-guide-position) 0 auto 0;
        border-top: 1px dashed var(--ajeito-reference-ink);
        box-shadow: 0 1px #0f172a80;
      }
      .ajeito-reference-marker {
        position: absolute;
        inset: 0 auto auto 0;
        padding: 0;
        border: 0;
        border-radius: var(--ajeito-radius-sm);
        background: #164e63;
        color: var(--ajeito-reference-ink);
        touch-action: none;
        pointer-events: auto;
      }
      .ajeito-reference-guide--x .ajeito-reference-marker {
        width: 18px;
        height: var(--ajeito-ruler-size);
        transform: translateX(-50%);
        cursor: ew-resize;
      }
      .ajeito-reference-guide--y .ajeito-reference-marker {
        width: var(--ajeito-ruler-size);
        height: 18px;
        transform: translateY(-50%);
        cursor: ns-resize;
      }
      .ajeito-reference-marker::before {
        content: '';
        position: absolute;
        inset: 7px;
        background: currentColor;
      }
      .ajeito-reference-marker::after {
        content: attr(data-position-label);
        display: none;
        position: absolute;
        left: 100%;
        top: 100%;
        padding: 3px 5px;
        border-radius: var(--ajeito-radius-sm);
        background: #164e63;
        color: #ecfeff;
        white-space: nowrap;
        font: var(--ajeito-text-xs)/1 var(--ajeito-font-mono);
        pointer-events: none;
      }
      .ajeito-reference-marker:is(:hover, :focus-visible, [data-dragging])::after { display: block; }
      .ajeito-reference-guides button:focus-visible {
        outline: 2px solid var(--ajeito-reference-ink);
        outline-offset: -2px;
      }
`;
