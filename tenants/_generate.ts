/**
 * Génère 100 configurations fictives, valides et variées, dans tenants/generated/.
 * Déterministe (graine fixe) : relancer le script produit exactement les mêmes fichiers.
 * Usage : pnpm tenants:generate
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DENSITIES,
  FONT_FAMILIES,
  HERO_VARIANTS,
  JOB_LIST_VARIANTS,
  RADII,
  VALUES_VARIANTS,
  meetsWcagAA,
  validateTenant,
  type LocalizedText,
  type TenantConfigInput,
} from "@careers/tenant-schema";

const COUNT = 100;
const OUTPUT_DIR = fileURLToPath(new URL("./generated", import.meta.url));

/** PRNG mulberry32 : simple et reproductible. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = createRandom(20261210);
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
const shuffle = <T>(items: readonly T[]): T[] =>
  items
    .map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

const toHex = (value: number) => Math.round(value).toString(16).padStart(2, "0").toUpperCase();

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return `#${toHex(channel(0))}${toHex(channel(8))}${toHex(channel(4))}`;
}

/** Une couleur primaire assez foncée pour du texte blanc, ou assez claire pour du texte presque noir. */
function primaryPair(): { primary: string; onPrimary: string } {
  const hue = Math.floor(random() * 360);
  const dark = random() < 0.75;
  const onPrimary = dark ? "#FFFFFF" : "#141414";
  for (let lightness = dark ? 0.42 : 0.62; lightness > 0.05 && lightness < 0.95; lightness += dark ? -0.02 : 0.02) {
    const primary = hslToHex(hue, 0.65, lightness);
    if (meetsWcagAA(onPrimary, primary)) return { primary, onPrimary };
  }
  throw new Error("Aucune couleur primaire valide trouvée");
}

const SURFACES = [
  { surface: "#FFFFFF", text: "#1A1A1A" },
  { surface: "#FAFAF7", text: "#222222" },
  { surface: "#F5F8FC", text: "#14213D" },
  { surface: "#111418", text: "#F2F2F2" },
] as const;

const SECTORS: { fr: string; en: string; jobs: LocalizedText }[] = [
  { fr: "Coopérative agricole", en: "Farm cooperative", jobs: { fr: "nos fermes et nos entrepôts", en: "our farms and warehouses" } },
  { fr: "Municipalité", en: "Municipality", jobs: { fr: "nos services aux citoyens", en: "our public services" } },
  { fr: "Clinique vétérinaire", en: "Veterinary clinic", jobs: { fr: "nos cliniques", en: "our clinics" } },
  { fr: "Transport régional", en: "Regional transit", jobs: { fr: "nos lignes et nos garages", en: "our routes and garages" } },
  { fr: "Musée", en: "Museum", jobs: { fr: "nos salles et nos ateliers", en: "our galleries and workshops" } },
  { fr: "Collège", en: "College", jobs: { fr: "nos campus", en: "our campuses" } },
  { fr: "Studio de jeux", en: "Game studio", jobs: { fr: "nos équipes de production", en: "our production teams" } },
  { fr: "Fromagerie", en: "Cheese dairy", jobs: { fr: "nos fromageries", en: "our dairies" } },
];
const PLACES = ["Boréal", "Littoral", "Érablière", "Rivière", "Plateau", "Archipel", "Prairie", "Estuaire", "Cap", "Vallée"];

const VALUE_ITEMS: { title: LocalizedText; text: LocalizedText }[] = [
  { title: { fr: "Assurances collectives", en: "Group insurance" }, text: { fr: "Dès le premier jour.", en: "From day one." } },
  { title: { fr: "Télétravail possible", en: "Remote work available" }, text: { fr: "Selon le poste.", en: "Depending on the role." } },
  { title: { fr: "Formation payée", en: "Paid training" }, text: { fr: "Pour progresser à votre rythme.", en: "To grow at your own pace." } },
  { title: { fr: "Régime de retraite", en: "Pension plan" }, text: { fr: "Avec contribution de l'employeur.", en: "With employer contributions." } },
  { title: { fr: "Équipe bienveillante", en: "A caring team" }, text: { fr: "L'entraide avant tout.", en: "Mutual support comes first." } },
];

function logoSvg(primary: string, onPrimary: string, shape: number): string {
  const shapes = [
    `<circle cx="32" cy="32" r="16" fill="${onPrimary}"/>`,
    `<rect x="16" y="16" width="32" height="32" fill="${onPrimary}"/>`,
    `<path d="M32 12 54 52H10z" fill="${onPrimary}"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img"><rect width="64" height="64" rx="10" fill="${primary}"/>${shapes[shape % shapes.length]}</svg>\n`;
}

function generateTenant(index: number): { config: TenantConfigInput; logo: string } {
  const slug = `org-${String(index).padStart(3, "0")}`;
  const sector = pick(SECTORS);
  const place = pick(PLACES);
  const colors = { ...primaryPair(), ...pick(SURFACES) };
  const name: LocalizedText = { fr: `${sector.fr} ${place} ${index}`, en: `${place} ${sector.en} ${index}` };

  const sections = shuffle([
    {
      type: "jobList" as const,
      variant: pick(JOB_LIST_VARIANTS),
      title: { fr: "Offres d'emploi", en: "Job openings" },
      limit: 1 + Math.floor(random() * 6),
    },
    {
      type: "values" as const,
      variant: pick(VALUES_VARIANTS),
      title: { fr: "Nos avantages", en: "Our benefits" },
      items: shuffle(VALUE_ITEMS).slice(0, 2 + Math.floor(random() * 3)),
    },
  ]).filter((_, position) => position === 0 || random() < 0.7);

  const config: TenantConfigInput = {
    schemaVersion: 1,
    slug,
    canary: false,
    domains: [`carrieres.${slug}.example`],
    defaultLocale: random() < 0.8 ? "fr" : "en",
    tokens: {
      color: colors,
      font: { family: pick(FONT_FAMILIES) },
      radius: pick(RADII),
      density: pick(DENSITIES),
    },
    brand: { logo: "logo.svg", name },
    contact: { email: `emplois@${slug}.example` },
    social: [],
    sections: [
      {
        type: "hero",
        variant: pick(HERO_VARIANTS),
        title: { fr: `Travailler chez ${name.fr}`, en: `Work at ${name.en}` },
        subtitle: { fr: `Rejoignez ${sector.jobs.fr}.`, en: `Join ${sector.jobs.en}.` },
      },
      ...sections,
    ],
    features: { jobAlerts: random() < 0.5 },
  };

  const result = validateTenant(config);
  if (!result.ok) throw new Error(`${slug} invalide :\n${result.errors.join("\n")}`);
  return { config, logo: logoSvg(colors.primary, colors.onPrimary, index) };
}

rmSync(OUTPUT_DIR, { recursive: true, force: true });
for (let index = 1; index <= COUNT; index++) {
  const { config, logo } = generateTenant(index);
  const dir = join(OUTPUT_DIR, config.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "tenant.json"), `${JSON.stringify(config, null, 2)}\n`);
  writeFileSync(join(dir, "logo.svg"), logo);
}
console.info(`${COUNT} configurations générées dans ${OUTPUT_DIR}`);
