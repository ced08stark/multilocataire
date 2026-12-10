import { z } from "zod";
import { contrastRatio, formatRatio, isWcagAARatio, WCAG_AA_MIN_RATIO } from "./contrast";

/** Listes fermées : ajouter une valeur ici est un changement de la bibliothèque, offert à toutes les organisations. */
export const LOCALES = ["fr", "en"] as const;
export const FONT_FAMILIES = ["inter", "merriweather", "atkinson", "system"] as const;
export const RADII = ["none", "sm", "md", "lg"] as const;
export const DENSITIES = ["compact", "comfortable"] as const;
export const HERO_VARIANTS = ["split", "centered", "image"] as const;
export const JOB_LIST_VARIANTS = ["cards", "table"] as const;
export const VALUES_VARIANTS = ["grid", "list"] as const;
export const SOCIAL_NETWORKS = ["linkedin", "facebook", "instagram", "youtube"] as const;
export const CURRENT_SCHEMA_VERSION = 1;

/** Deux couples de couleurs doivent respecter le contraste AA. */
export const CONTRAST_PAIRS = [
  { foreground: "onPrimary", background: "primary" },
  { foreground: "text", background: "surface" },
] as const;

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Couleur attendue au format #RRGGBB");

/** Tout texte visible existe dans les deux langues. */
export const localizedText = z.strictObject({
  fr: z.string().trim().min(1, "Le texte français est obligatoire"),
  en: z.string().trim().min(1, "Le texte anglais est obligatoire"),
});

const hostname = z
  .string()
  .regex(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, "Nom de domaine invalide (minuscules, sans protocole ni port)");

const colorTokens = z
  .strictObject({ primary: hexColor, onPrimary: hexColor, surface: hexColor, text: hexColor })
  .superRefine((colors, ctx) => {
    for (const { foreground, background } of CONTRAST_PAIRS) {
      const ratio = contrastRatio(colors[foreground], colors[background]);
      if (!isWcagAARatio(ratio)) {
        ctx.addIssue({
          code: "custom",
          path: [foreground],
          message: `Contraste insuffisant entre ${background} et ${foreground} : ${formatRatio(ratio)} (minimum ${formatRatio(WCAG_AA_MIN_RATIO)})`,
        });
      }
    }
  });

const heroSection = z.strictObject({
  type: z.literal("hero"),
  variant: z.enum(HERO_VARIANTS),
  title: localizedText,
  subtitle: localizedText,
});

const jobListSection = z.strictObject({
  type: z.literal("jobList"),
  variant: z.enum(JOB_LIST_VARIANTS),
  title: localizedText,
  limit: z.int().min(1).max(12).default(3),
});

const valuesSection = z.strictObject({
  type: z.literal("values"),
  variant: z.enum(VALUES_VARIANTS),
  title: localizedText,
  items: z.array(z.strictObject({ title: localizedText, text: localizedText })).min(1).max(6),
});

export const SECTION_TYPES = ["hero", "jobList", "values"] as const;

export const sectionSchema = z.discriminatedUnion("type", [heroSection, jobListSection, valuesSection], {
  error: (issue) =>
    issue.code === "invalid_union" ? `Section inconnue : types acceptés ${SECTION_TYPES.join(", ")}` : undefined,
});

export const tenantSchema = z.strictObject({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug attendu en minuscules, chiffres et tirets").max(40),
  canary: z.boolean().default(false),
  domains: z.array(hostname).min(1),
  defaultLocale: z.enum(LOCALES),
  tokens: z.strictObject({
    color: colorTokens,
    font: z.strictObject({ family: z.enum(FONT_FAMILIES) }),
    radius: z.enum(RADII),
    density: z.enum(DENSITIES),
  }),
  brand: z.strictObject({
    logo: z.string().regex(/^[a-z0-9-]+\.svg$/, "Logo attendu : un fichier .svg du dossier de l'organisation"),
    name: localizedText,
  }),
  contact: z.strictObject({
    email: z.email("Courriel invalide"),
    phone: z.string().regex(/^\+?[0-9 ()-]{7,20}$/, "Numéro de téléphone invalide").optional(),
  }),
  social: z.array(z.strictObject({ network: z.enum(SOCIAL_NETWORKS), url: z.url({ protocol: /^https$/ }) })).max(4).default([]),
  sections: z
    .array(sectionSchema)
    .min(1)
    .refine((sections) => new Set(sections.map((s) => s.type)).size === sections.length, "Chaque type de section ne peut apparaître qu'une fois"),
  features: z.strictObject({ jobAlerts: z.boolean().default(false) }).default({ jobAlerts: false }),
});

/** Configuration validée, avec les valeurs par défaut appliquées. */
export type TenantConfig = z.output<typeof tenantSchema>;
/** Configuration telle qu'écrite dans tenant.json. */
export type TenantConfigInput = z.input<typeof tenantSchema>;
export type TenantTokens = TenantConfig["tokens"];
export type TenantSection = TenantConfig["sections"][number];
export type Locale = (typeof LOCALES)[number];
export type LocalizedText = z.output<typeof localizedText>;
export type FontFamily = (typeof FONT_FAMILIES)[number];
export type Radius = (typeof RADII)[number];
export type Density = (typeof DENSITIES)[number];
export type HeroVariant = (typeof HERO_VARIANTS)[number];
export type JobListVariant = (typeof JOB_LIST_VARIANTS)[number];
export type ValuesVariant = (typeof VALUES_VARIANTS)[number];
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
