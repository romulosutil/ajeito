/**
 * Ajeito — Contorno das instâncias iguais (alcance do escopo "Esta tela")
 * Enquanto um elemento está selecionado, as OUTRAS instâncias iguais na página ganham uma borda
 * tracejada leve, desenhada no Shadow DOM (nada é escrito no DOM do app). Reposiciona junto com o
 * sync da `SelectionOverlay` (scroll/resize/edições) e só desenha o que está na viewport.
 */

/** Máximo de contornos desenhados ao mesmo tempo (o resto fica sem caixa, mas conta no HUD). */
const MAX_INSTANCE_OUTLINES = 120;

export class InstanceOutlines {
  private layer: HTMLElement;
  private elements: HTMLElement[] = [];
  private boxes: HTMLElement[] = [];

  constructor(layer: HTMLElement) {
    this.layer = layer;
  }

  /** Define as outras instâncias (sem o elemento selecionado). Lista vazia apaga os contornos. */
  public setElements(elements: HTMLElement[]): void {
    this.elements = elements.slice(0, 500);
    this.sync();
  }

  public getElements(): HTMLElement[] {
    return this.elements;
  }

  public measure(): DOMRect[] {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
    const rects: DOMRect[] = [];
    for (const el of this.elements) {
      if (rects.length >= MAX_INSTANCE_OUTLINES) break;
      if (!el || el.isConnected === false || typeof el.getBoundingClientRect !== 'function') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 && r.height <= 0) continue;
      if (vw && vh && (r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw)) continue;
      rects.push(r);
    }
    return rects;
  }

  public apply(rects: DOMRect[]): void {
    const used = rects.length;
    for (let i = 0; i < used; i++) {
      const r = rects[i];
      const box = this.boxAt(i);
      box.style.display = 'block';
      box.style.top = `${r.top}px`;
      box.style.left = `${r.left}px`;
      box.style.width = `${r.width}px`;
      box.style.height = `${r.height}px`;
    }
    for (let i = used; i < this.boxes.length; i++) this.boxes[i].style.display = 'none';
  }

  public sync(): void {
    this.apply(this.measure());
  }

  private boxAt(i: number): HTMLElement {
    let box = this.boxes[i];
    if (!box) {
      box = document.createElement('div');
      box.className = 'ajeito-instance-outline';
      box.setAttribute('aria-hidden', 'true');
      this.layer.appendChild(box);
      this.boxes[i] = box;
    }
    return box;
  }
}
