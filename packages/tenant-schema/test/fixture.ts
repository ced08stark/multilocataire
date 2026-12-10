import type { TenantConfigInput } from "../src";

export function validTenant(): TenantConfigInput {
  return {
    schemaVersion: 1,
    slug: "exemple",
    domains: ["carrieres.exemple.example"],
    defaultLocale: "fr",
    tokens: {
      color: { primary: "#0B5CAD", onPrimary: "#FFFFFF", surface: "#FFFFFF", text: "#1A1A1A" },
      font: { family: "inter" },
      radius: "md",
      density: "comfortable",
    },
    brand: { logo: "logo.svg", name: { fr: "Organisation exemple", en: "Example organization" } },
    contact: { email: "carrieres@exemple.example" },
    sections: [
      { type: "hero", variant: "split", title: { fr: "Titre", en: "Title" }, subtitle: { fr: "Sous-titre", en: "Subtitle" } },
      { type: "jobList", variant: "cards", title: { fr: "Offres", en: "Jobs" } },
    ],
  };
}
