/**
 * Contraste WCAG 2.1 (critère 1.4.3) : luminance relative et ratio.
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */

export const WCAG_AA_MIN_RATIO = 4.5;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function channelToLinear(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Couleur invalide : « ${hex} » (format attendu : #RRGGBB)`);
  }
  const [r, g, b] = [1, 3, 5].map((start) => channelToLinear(parseInt(hex.slice(start, start + 2), 16)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** Ratio de contraste entre deux couleurs #RRGGBB, de 1 à 21. */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Vrai si le ratio atteint le minimum AA pour du texte normal (4,5:1). Aucun arrondi : 4,499 est refusé. */
export function isWcagAARatio(ratio: number): boolean {
  return ratio >= WCAG_AA_MIN_RATIO;
}

export function meetsWcagAA(foreground: string, background: string): boolean {
  return isWcagAARatio(contrastRatio(foreground, background));
}

/** « 3,2:1 » : tronqué à deux décimales pour ne jamais afficher 4,5 quand le ratio réel est 4,499. */
export function formatRatio(ratio: number): string {
  const truncated = Math.floor(ratio * 100) / 100;
  return `${new Intl.NumberFormat("fr-CA", { maximumFractionDigits: 2 }).format(truncated)}:1`;
}
