/**
 * Ajeito — Session Store (camada estática 1/2): contraste WCAG 2.1, amostragem de fundo
 * (sólido/gradiente/imagem), auto-correção de cor e utilitários de conversão de cor.
 * Só métodos estáticos; é a base da cadeia de herança que forma `SessionStore`.
 */

import type {
  AccessibilityContrastCheck,
} from '../../types/schema';
import {
  compositeLayers,
  parseCssColorToRgb,
  parseCssColorToRgba,
} from '../tailwind-colors';

export class SessionStoreContrast {
  /**
   * Calcula a taxa de contraste WCAG 2.1 entre a cor do texto (`color`)
   * e a cor de fundo efetiva (`backgroundColor`) do elemento ou de seus ancestrais.
   * Suporta amostragem de gradientes (linear/radial) e imagens, identificando o pior caso
   * de contraste (WCAG SC 1.4.3) e oferecendo sugestão matemática de auto-correção para 4.5:1.
   */
  public static computeElementContrast(
    el: HTMLElement,
    customFgHex?: string,
    customBgHex?: string
  ): AccessibilityContrastCheck {
    // Elementos com `transition-all`/`transition-colors`: logo após trocar a cor, o computed style
    // devolve o valor NO MEIO da animação (ex.: #e9d5ff em vez de #2e1065) e o payload ia com um
    // FAIL falso. Desliga a transição só durante a leitura e restaura o style inline intacto.
    const style: CSSStyleDeclaration | undefined = el?.style;
    if (!style || typeof style.setProperty !== 'function' || typeof style.cssText !== 'string') {
      return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
    }
    const savedCssText = style.cssText;
    try {
      style.setProperty('transition', 'none', 'important');
      return SessionStoreContrast.computeElementContrastNow(el, customFgHex, customBgHex);
    } finally {
      style.cssText = savedCssText;
    }
  }

  private static computeElementContrastNow(
    el: HTMLElement,
    customFgHex?: string,
    customBgHex?: string
  ): AccessibilityContrastCheck {
    const computed = window.getComputedStyle(el);
    const fgRgb =
      (customFgHex ? SessionStoreContrast.parseCssColorToRgb(customFgHex) : null) ||
      SessionStoreContrast.parseCssColorToRgb(computed.color) || [15, 23, 42];
    const fgHex = SessionStoreContrast.rgbToHex(fgRgb[0], fgRgb[1], fgRgb[2]);

    const sampling = SessionStoreContrast.resolveBackgroundSampling(el, customBgHex);
    const lumFg = SessionStoreContrast.relativeLuminance(fgRgb[0], fgRgb[1], fgRgb[2]);

    let minRatio = Infinity;
    let maxRatio = -Infinity;
    let worstBgHex = sampling.primaryHex;

    for (const bgHex of sampling.sampledBackgrounds) {
      const bgRgb = SessionStoreContrast.parseCssColorToRgb(bgHex) || [255, 255, 255];
      const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
      const brightest = Math.max(lumFg, lumBg);
      const darkest = Math.min(lumFg, lumBg);
      const ratio = (brightest + 0.05) / (darkest + 0.05);
      if (ratio < minRatio) {
        minRatio = ratio;
        worstBgHex = bgHex;
      }
      if (ratio > maxRatio) {
        maxRatio = ratio;
      }
    }

    if (minRatio === Infinity) {
      minRatio = 1.0;
      maxRatio = 1.0;
    }

    const fontSizePx = parseFloat(computed.fontSize || '16');
    const fontWeight = parseInt(computed.fontWeight || '400', 10);
    const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);

    let wcagLevel: AccessibilityContrastCheck['wcagLevel'] = 'FAIL';
    if (minRatio >= 7.0) {
      wcagLevel = 'AAA';
    } else if (minRatio >= 4.5) {
      wcagLevel = 'AA';
    } else if (minRatio >= 3.0 && isLargeText) {
      wcagLevel = 'AA-Large';
    }

    const autoFixResult = SessionStoreContrast.calculateAutoFixColor(
      fgHex,
      sampling.sampledBackgrounds,
      4.5,
      isLargeText
    );
    const reportedMin = Math.floor(minRatio * 100) / 100;

    return {
      foregroundHex: fgHex,
      backgroundHex: worstBgHex,
      contrastRatio: reportedMin,
      wcagLevel,
      isLargeText,
      backgroundType: sampling.backgroundType,
      sampledBackgrounds: sampling.sampledBackgrounds,
      minContrastRatio: reportedMin,
      maxContrastRatio: Math.floor(maxRatio * 100) / 100,
      worstBackgroundHex: worstBgHex,
      autoFixHex: autoFixResult.autoFixHex,
      canAutoFix: minRatio < 4.5 && autoFixResult.achievedRatio >= 4.5,
    };
  }

  /**
   * Resolve a amostragem de fundo do elemento analisando hierarquia DOM,
   * CSS gradients (linear, radial, conic), URLs de imagem de fundo e tags <img> sobrepostas.
   * A subida pelos ancestrais para no primeiro background-color opaco: o que fica acima dele
   * (gradiente, imagem ou <img> de um ancestral mais externo) está coberto e não conta.
   */
  public static resolveBackgroundSampling(
    el: HTMLElement,
    customBgHex?: string
  ): {
    backgroundType: 'solid' | 'gradient' | 'image';
    primaryHex: string;
    sampledBackgrounds: string[];
    worstBackgroundHex: string;
    gradientCss?: string;
  } {
    if (customBgHex) {
      const hex = customBgHex.startsWith('#') ? customBgHex : `#${customBgHex}`;
      return {
        backgroundType: 'solid',
        primaryHex: hex,
        sampledBackgrounds: [hex],
        worstBackgroundHex: hex,
      };
    }

    let curr: HTMLElement | null = el;
    let foundGradientStr: string | null = null;
    let foundImageUrl: string | null = null;
    let foundImageEl: HTMLElement | null = null;
    let foundSolidRgb: [number, number, number] | null = null;
    let foundGradientEl: HTMLElement | null = null;

    while (curr) {
      if (typeof window !== 'undefined' && window.getComputedStyle) {
        const comp = window.getComputedStyle(curr);
        const bgImg = comp.backgroundImage || '';
        if (bgImg && bgImg !== 'none') {
          if (/gradient/i.test(bgImg)) {
            if (!foundGradientStr) {
              foundGradientStr = bgImg;
              foundGradientEl = curr;
            }
          } else if (/url\(/i.test(bgImg)) {
            if (!foundImageUrl) foundImageUrl = bgImg;
          }
        }

        // Detecta <img> ou <picture> próximo atuando como camada de fundo
        if (!foundImageEl && curr.querySelector) {
          const img = curr.querySelector('img, picture');
          if (img && img instanceof HTMLElement && img !== el && !img.contains(el)) {
            try {
              const imgRect = img.getBoundingClientRect();
              const elRect = el.getBoundingClientRect();
              if (
                imgRect.width > 20 &&
                imgRect.height > 20 &&
                elRect.left >= imgRect.left - 10 &&
                elRect.right <= imgRect.right + 10 &&
                elRect.top >= imgRect.top - 10 &&
                elRect.bottom <= imgRect.bottom + 10
              ) {
                foundImageEl = img;
              }
            } catch {
              // noop
            }
          }
        }

        if (!foundSolidRgb) {
          const parsed = SessionStoreContrast.parseCssColorToRgb(comp.backgroundColor, true);
          if (parsed) foundSolidRgb = parsed;
        }

        if (foundGradientStr || foundImageUrl || foundImageEl) {
          break;
        }

        // Barreira opaca: um background-color sólido (alfa 1) cobre tudo o que está atrás dele.
        // Gradiente/url()/<img> de ancestrais ACIMA (ex.: seção com gradiente em volta de um card
        // branco) não aparecem sob o texto; o fallback sólido compõe até esta camada. O gradiente
        // ou a imagem do PRÓPRIO elemento opaco já foram tratados acima (estão por cima da cor).
        const ownRgba = parseCssColorToRgba(comp.backgroundColor || '');
        if (ownRgba && ownRgba[3] >= 1) {
          break;
        }
      }
      curr = curr.parentElement;
    }

    // 1. Caso Fundo com Gradiente
    if (foundGradientStr) {
      // Fundo sob o gradiente = background-color do próprio elemento + ancestrais (alpha blending)
      const backdrop = foundGradientEl
        ? SessionStoreContrast.compositeSolidBackground(foundGradientEl) || [255, 255, 255]
        : null;
      const extractedRgb = SessionStoreContrast.extractColorsFromCssString(foundGradientStr, backdrop as [number, number, number] | null);
      if (extractedRgb.length > 0) {
        const hexList = Array.from(
          new Set(extractedRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2])))
        );
        return {
          backgroundType: 'gradient',
          primaryHex: hexList[0],
          sampledBackgrounds: hexList,
          worstBackgroundHex: hexList[0],
          gradientCss: foundGradientStr,
        };
      }
    }

    // 2. Caso Fundo com Imagem
    if (foundImageUrl || foundImageEl) {
      const sampledRgb = SessionStoreContrast.sampleImageBackground(foundImageEl || el);
      const hexList = sampledRgb.map((c) => SessionStoreContrast.rgbToHex(c[0], c[1], c[2]));
      if (hexList.length === 0) {
        const fallbackHex = foundSolidRgb
          ? SessionStoreContrast.rgbToHex(foundSolidRgb[0], foundSolidRgb[1], foundSolidRgb[2])
          : '#1e293b';
        hexList.push(fallbackHex);
      }
      return {
        backgroundType: 'image',
        primaryHex: hexList[0],
        sampledBackgrounds: Array.from(new Set(hexList)),
        worstBackgroundHex: hexList[0],
      };
    }

    // 3. Caso Fundo Sólido Padrão (com composição alfa de camadas translúcidas, ex.: bg-slate-800/60)
    const composited = SessionStoreContrast.compositeSolidBackground(el);
    const solidRgb = composited || foundSolidRgb;
    const solidHex = solidRgb
      ? SessionStoreContrast.rgbToHex(solidRgb[0], solidRgb[1], solidRgb[2])
      : '#ffffff';

    return {
      backgroundType: 'solid',
      primaryHex: solidHex,
      sampledBackgrounds: [solidHex],
      worstBackgroundHex: solidHex,
    };
  }

  /**
   * Compõe (alpha blending "source-over") os background-color translúcidos do elemento
   * e de seus ancestrais até encontrar uma camada opaca (ou o branco do canvas do navegador).
   * Retorna null se nenhuma camada tiver cor visível.
   */
  public static compositeSolidBackground(
    el: HTMLElement,
    ownColor?: string | null
  ): [number, number, number] | null {
    if (typeof window === 'undefined' || !window.getComputedStyle) return null;
    const layers: Array<[number, number, number, number]> = [];
    let curr: HTMLElement | null = el;
    // `ownColor`: valor de background-color da ABA ativa do HUD (ex.: pré-carregado
    // rgba(51, 65, 85, 0.5)); sem ele, usa o computed real do elemento.
    let useOwnColor = Boolean(ownColor);
    while (curr) {
      const bg = useOwnColor ? String(ownColor) : window.getComputedStyle(curr).backgroundColor || '';
      useOwnColor = false;
      const c = parseCssColorToRgba(bg);
      if (c && c[3] > 0) {
        layers.push([c[0], c[1], c[2], Math.min(1, c[3])]);
        if (c[3] >= 1) break;
      }
      curr = curr.parentElement;
    }
    return compositeLayers(layers);
  }

  /**
   * Amostra pixels de um elemento <img> ou imagem de fundo via Canvas 2D offscreen.
   */
  public static sampleImageBackground(
    imgOrEl: HTMLElement,
    textRect?: DOMRect
  ): [number, number, number][] {
    if (typeof document === 'undefined') return [];
    try {
      const img =
        imgOrEl instanceof HTMLImageElement
          ? imgOrEl
          : (imgOrEl.querySelector('img') as HTMLImageElement | null);

      if (img && img.complete && img.naturalWidth > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, 64, 64);
          const coords = [
            [8, 8],
            [56, 8],
            [32, 32],
            [8, 56],
            [56, 56],
          ];
          const samples: [number, number, number][] = [];
          for (const [x, y] of coords) {
            const px = ctx.getImageData(x, y, 1, 1).data;
            if (px[3] > 20) {
              samples.push([px[0], px[1], px[2]]);
            }
          }
          if (samples.length > 0) return samples;
        }
      }
    } catch {
      // Ignora silenciosamente em caso de restrição de segurança CORS
    }
    return [];
  }

  /**
   * Extrai e interpola pontos de cor a partir de definições de gradiente CSS
   * (linear-gradient, radial-gradient, conic-gradient) para amostragem fiel.
   */
  public static extractColorsFromCssString(
    cssStr: string,
    backdrop?: [number, number, number] | null
  ): [number, number, number][] {
    if (!cssStr) return [];
    const colors: [number, number, number][] = [];

    // 1. Cores RGBA / RGB
    const rgbRegex = /rgba?\(\s*\d+\s*[,\s]+\s*\d+\s*[,\s]+\s*\d+(?:\s*[,/\s]+\s*[\d.]+%?\s*)?\)/gi;
    let rgbMatch: RegExpExecArray | null;
    while ((rgbMatch = rgbRegex.exec(cssStr)) !== null) {
      // Paradas translúcidas (ex.: from-slate-800/80) são compostas sobre o fundo REAL por baixo
      // do gradiente (backdrop), não sobre branco — antes, card escuro virava #a5a9b1 e FAIL falso.
      if (backdrop) {
        const m = rgbMatch[0].match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+%?))?\s*\)/i);
        if (m && m[4] !== undefined) {
          const alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
          if (Number.isFinite(alpha) && alpha < 1) {
            const a = Math.max(0, alpha);
            colors.push([
              Math.round(parseInt(m[1], 10) * a + backdrop[0] * (1 - a)),
              Math.round(parseInt(m[2], 10) * a + backdrop[1] * (1 - a)),
              Math.round(parseInt(m[3], 10) * a + backdrop[2] * (1 - a)),
            ]);
            continue;
          }
        }
      }
      const parsed = SessionStoreContrast.parseCssColorToRgb(rgbMatch[0]);
      if (parsed) colors.push(parsed);
    }

    // 2. Cores Hex (#fff, #ffffff, #ffffffff)
    const hexRegex = /#(?:[0-9a-fA-F]{3,8})\b/g;
    let hexM: RegExpExecArray | null;
    while ((hexM = hexRegex.exec(cssStr)) !== null) {
      const parsed = SessionStoreContrast.parseCssColorToRgb(hexM[0]);
      if (parsed) colors.push(parsed);
    }

    // 3. Cores HSL
    const hslRegex = /hsla?\(\s*[\d.]+\s*(?:deg)?[,\s]+[\d.]+%[,\s]+[\d.]+(?:%|\s*[,/\s]+[\d.]+%?)?\)/gi;
    let hslM: RegExpExecArray | null;
    while ((hslM = hslRegex.exec(cssStr)) !== null) {
      const parsed = SessionStoreContrast.parseCssColorToRgb(hslM[0]);
      if (parsed) colors.push(parsed);
    }

    // Se houver 2 ou mais paradas, interpola pontos intermediários (50%) para amostragem contínua
    if (colors.length >= 2) {
      const interpolated: [number, number, number][] = [];
      for (let i = 0; i < colors.length - 1; i++) {
        const c1 = colors[i];
        const c2 = colors[i + 1];
        interpolated.push(c1);
        interpolated.push([
          Math.round((c1[0] + c2[0]) / 2),
          Math.round((c1[1] + c2[1]) / 2),
          Math.round((c1[2] + c2[2]) / 2),
        ]);
      }
      interpolated.push(colors[colors.length - 1]);
      return interpolated;
    }

    return colors;
  }

  /**
   * Calcula matematicamente o ajuste mínimo de tom/luminosidade na cor do texto
   * para atingir o contraste alvo WCAG (4.5:1 AA por padrão), preservando o matiz
   * (Hue) e saturação da identidade visual do design original.
   */
  public static calculateAutoFixColor(
    fgHex: string,
    backgroundHexes: string | string[],
    targetRatio = 4.5,
    isLargeText = false
  ): {
    autoFixHex: string;
    targetRatio: number;
    achievedRatio: number;
    worstBackgroundHex: string;
  } {
    const bgList = Array.isArray(backgroundHexes) ? backgroundHexes : [backgroundHexes];
    const safeBgList = bgList.length > 0 ? bgList : ['#ffffff'];

    const bgRgbList: [number, number, number][] = safeBgList.map((bg) => {
      return SessionStoreContrast.parseCssColorToRgb(bg) || [255, 255, 255];
    });

    const fgRgb = SessionStoreContrast.parseCssColorToRgb(fgHex) || [15, 23, 42];
    const [h, s, origL] = SessionStoreContrast.rgbToHsl(fgRgb[0], fgRgb[1], fgRgb[2]);

    const evalContrastAgainstAll = (testRgb: [number, number, number]) => {
      const lumFg = SessionStoreContrast.relativeLuminance(testRgb[0], testRgb[1], testRgb[2]);
      let minRatio = Infinity;
      let worstHex = safeBgList[0];
      for (let i = 0; i < bgRgbList.length; i++) {
        const bgRgb = bgRgbList[i];
        const lumBg = SessionStoreContrast.relativeLuminance(bgRgb[0], bgRgb[1], bgRgb[2]);
        const brightest = Math.max(lumFg, lumBg);
        const darkest = Math.min(lumFg, lumBg);
        const ratio = (brightest + 0.05) / (darkest + 0.05);
        if (ratio < minRatio) {
          minRatio = ratio;
          worstHex = safeBgList[i];
        }
      }
      return { minRatio, worstHex };
    };

    // Se a cor atual já atinge o contraste exigido, preserva
    const currentEval = evalContrastAgainstAll(fgRgb);
    if (currentEval.minRatio >= targetRatio) {
      return {
        autoFixHex: fgHex,
        targetRatio,
        achievedRatio: currentEval.minRatio,
        worstBackgroundHex: currentEval.worstHex,
      };
    }

    // Calcula luminância média do fundo para priorizar escurecer vs clarear
    const avgBgLum =
      bgRgbList.reduce((acc, c) => acc + SessionStoreContrast.relativeLuminance(c[0], c[1], c[2]), 0) /
      bgRgbList.length;

    // 1. Busca por Escurecimento (diminuir Lightness mantendo Tom/Saturação)
    let bestDarkenL: number | null = null;
    let bestDarkenRatio = 0;
    for (let l = origL; l >= 0; l--) {
      const rgb = SessionStoreContrast.hslToRgb(h, s, l);
      const { minRatio } = evalContrastAgainstAll(rgb);
      if (minRatio >= targetRatio) {
        bestDarkenL = l;
        bestDarkenRatio = minRatio;
        break; // Maior L que atinge targetRatio (menor alteração visual)
      }
    }

    // 2. Busca por Clareamento (aumentar Lightness mantendo Tom/Saturação)
    let bestLightenL: number | null = null;
    let bestLightenRatio = 0;
    for (let l = origL; l <= 100; l++) {
      const rgb = SessionStoreContrast.hslToRgb(h, s, l);
      const { minRatio } = evalContrastAgainstAll(rgb);
      if (minRatio >= targetRatio) {
        bestLightenL = l;
        bestLightenRatio = minRatio;
        break; // Menor L que atinge targetRatio (menor alteração visual)
      }
    }

    let chosenRgb: [number, number, number] | null = null;
    if (avgBgLum >= 0.179) {
      // Fundo predominantemente claro: prioriza escurecer
      if (bestDarkenL !== null) {
        chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
      } else if (bestLightenL !== null) {
        chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
      }
    } else {
      // Fundo predominantemente escuro: prioriza clarear
      if (bestLightenL !== null) {
        chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestLightenL);
      } else if (bestDarkenL !== null) {
        chosenRgb = SessionStoreContrast.hslToRgb(h, s, bestDarkenL);
      }
    }

    // Se mantendo a saturação ainda não alcança (ex: amarelo muito vivo ou fundo misto), desatura para preto ou branco
    if (!chosenRgb) {
      const blackEval = evalContrastAgainstAll([0, 0, 0]);
      const whiteEval = evalContrastAgainstAll([255, 255, 255]);
      chosenRgb = blackEval.minRatio >= whiteEval.minRatio ? [0, 0, 0] : [255, 255, 255];
    }

    const finalEval = evalContrastAgainstAll(chosenRgb);
    const autoFixHex = SessionStoreContrast.rgbToHex(chosenRgb[0], chosenRgb[1], chosenRgb[2]);

    return {
      autoFixHex,
      targetRatio,
      achievedRatio: finalEval.minRatio,
      worstBackgroundHex: finalEval.worstHex,
    };
  }

  public static rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
          break;
        case gn:
          h = ((bn - rn) / d + 2) * 60;
          break;
        case bn:
          h = ((rn - gn) / d + 4) * 60;
          break;
      }
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  public static hslToRgb(h: number, s: number, l: number): [number, number, number] {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = Math.max(0, Math.min(100, s)) / 100;
    const ln = Math.max(0, Math.min(100, l)) / 100;

    if (sn === 0) {
      const val = Math.round(ln * 255);
      return [val, val, val];
    }

    const hue2rgb = (p: number, q: number, t: number) => {
      let tc = t;
      if (tc < 0) tc += 1;
      if (tc > 1) tc -= 1;
      if (tc < 1 / 6) return p + (q - p) * 6 * tc;
      if (tc < 1 / 2) return q;
      if (tc < 2 / 3) return p + (q - p) * (2 / 3 - tc) * 6;
      return p;
    };

    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const r = Math.round(hue2rgb(p, q, hn + 1 / 3) * 255);
    const g = Math.round(hue2rgb(p, q, hn) * 255);
    const b = Math.round(hue2rgb(p, q, hn - 1 / 3) * 255);

    return [r, g, b];
  }

  private static resolveEffectiveBackgroundRgb(el: HTMLElement): [number, number, number] {
    let curr: HTMLElement | null = el;
    while (curr) {
      const bg = window.getComputedStyle(curr).backgroundColor;
      const parsed = SessionStoreContrast.parseCssColorToRgb(bg, true);
      if (parsed) return parsed;
      curr = curr.parentElement;
    }
    return [255, 255, 255];
  }

  public static parseCssColorToRgb(
    cssColor: string | null | undefined,
    ignoreTransparent = false
  ): [number, number, number] | null {
    return parseCssColorToRgb(cssColor, ignoreTransparent);
  }

  /**
   * Cor CSS com alfa (`[r, g, b, a]`): rgb/hsl/hex/nomes e oklab/oklch/lab/lch/color()/color-mix().
   */
  public static parseCssColorToRgba(
    cssColor: string | null | undefined
  ): [number, number, number, number] | null {
    return parseCssColorToRgba(cssColor);
  }

  public static rgbToHex(r: number, g: number, b: number): string {
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  private static relativeLuminance(r: number, g: number, b: number): number {
    const [rs, gs, bs] = [r, g, b].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  }
}
