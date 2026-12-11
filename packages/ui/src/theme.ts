import type { Density, FontFamily, Radius, TenantTokens } from "@careers/tenant-schema";

/**
 * Les seules valeurs de style du projet vivent ici, en TypeScript.
 * Les fichiers CSS des composants ne lisent que les variables produites par tokensToCssVariables().
 */

const RADIUS: Record<Radius, string> = { none: "0", sm: "0.25rem", md: "0.5rem", lg: "1rem" };

/** Unité d'espacement en rem ; la densité de l'organisation la fait varier. */
const SPACE_UNIT: Record<Density, number> = { compact: 0.1875, comfortable: 0.25 };
const SPACE_STEPS = [1, 2, 3, 4, 6, 8, 12, 16] as const;

/** Les polices sont chargées par l'application, qui expose --font-<famille>. */
const FONT_STACK: Record<FontFamily, string> = {
  inter: "var(--font-inter, system-ui), system-ui, sans-serif",
  merriweather: "var(--font-merriweather, Georgia), Georgia, serif",
  atkinson: "var(--font-atkinson, system-ui), system-ui, sans-serif",
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

/** Échelle commune à toutes les organisations (non personnalisable). */
const BASE: Record<string, string> = {
  "--font-size-sm": "0.875rem",
  "--font-size-md": "1rem",
  "--font-size-lg": "1.25rem",
  "--font-size-xl": "1.75rem",
  "--font-size-2xl": "2.5rem",
  "--font-weight-normal": "400",
  "--font-weight-bold": "700",
  // Hauteurs de ligne qui donnent des pixels entiers à chaque taille (14→21, 16→24, 20→25/30, 28→35, 40→50) :
  // aucune position fractionnaire, donc une région ne change pas de rendu quand le contenu au-dessus grandit.
  "--line-height-body": "1.5",
  "--line-height-heading": "1.25",
  "--border-width": "1px",
  "--hairline": "1px",
  "--focus-ring-width": "3px",
  "--focus-ring-offset": "2px",
  "--target-size": "2.75rem",
  "--logo-size": "3rem",
  "--hero-media-size": "10rem",
  "--content-max-width": "72rem",
  "--text-max-width": "40rem",
  "--card-min-width": "16rem",
  "--viewport-min-height": "100vh",
};

function mixHex(foreground: string, background: string, weight: number): string {
  const channel = (hex: string, index: number) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(channel(foreground, i) * weight + channel(background, i) * (1 - weight)));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export type CssVariables = Record<`--${string}`, string>;

/** Transforme les tokens d'une organisation en variables CSS. Pure : facile à tester et à mettre en cache. */
export function tokensToCssVariables(tokens: TenantTokens): CssVariables {
  const { color } = tokens;
  const unit = SPACE_UNIT[tokens.density];
  const spacing = Object.fromEntries(SPACE_STEPS.map((step) => [`--space-${step}`, `${unit * step}rem`]));
  return {
    ...BASE,
    ...spacing,
    "--color-primary": color.primary,
    "--color-on-primary": color.onPrimary,
    "--color-surface": color.surface,
    "--color-text": color.text,
    "--color-border": mixHex(color.text, color.surface, 0.35),
    "--color-focus": color.text,
    "--font-family": FONT_STACK[tokens.font.family],
    "--radius": RADIUS[tokens.radius],
  };
}
