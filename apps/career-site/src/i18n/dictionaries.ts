import type { Locale, SocialNetwork } from "@careers/tenant-schema";
import type { EmploymentType } from "../lib/jobs";

/** Tous les textes de l'interface. Le type de `en` est celui de `fr` : une clé oubliée ne compile pas. */
const fr = {
  skipLink: "Aller au contenu principal",
  nav: { label: "Navigation principale", home: "Accueil", jobs: "Offres d'emploi" },
  languageSwitch: { label: "English", lang: "en" },
  hero: { cta: "Voir les offres" },
  jobList: {
    jobTitle: "Poste",
    location: "Lieu",
    employmentType: "Type de poste",
    postedOn: "Publiée le",
    viewJob: "Voir l'offre",
    empty: "Aucune offre pour le moment. Revenez bientôt !",
    seeAll: "Voir toutes les offres",
    alerts: "Recevoir les nouvelles offres par courriel",
    alertsSubject: "Alerte emploi",
  },
  jobsPage: { title: "Offres d'emploi", description: "Toutes nos offres d'emploi ouvertes." },
  jobPage: { back: "Retour aux offres", about: "Le poste", apply: "Postuler", applySubject: "Candidature" },
  employmentTypes: {
    fullTime: "Temps plein",
    partTime: "Temps partiel",
    contract: "Contrat",
    seasonal: "Saisonnier",
  } satisfies Record<EmploymentType, string>,
  footer: {
    contact: "Nous joindre",
    email: "Courriel :",
    phone: "Téléphone :",
    social: "Suivez-nous",
    legal: "Site carrière fictif, créé pour une démonstration.",
  },
  socialNetworks: {
    linkedin: "LinkedIn",
    facebook: "Facebook",
    instagram: "Instagram",
    youtube: "YouTube",
  } satisfies Record<SocialNetwork, string>,
  preview: {
    title: "Aperçu : trois organisations, une seule application",
    config: "Configuration (tenant.json)",
    otherLocale: "Voir en anglais",
  },
};

export type Dictionary = typeof fr;

const en: Dictionary = {
  skipLink: "Skip to main content",
  nav: { label: "Main navigation", home: "Home", jobs: "Job openings" },
  languageSwitch: { label: "Français", lang: "fr" },
  hero: { cta: "See open positions" },
  jobList: {
    jobTitle: "Position",
    location: "Location",
    employmentType: "Job type",
    postedOn: "Posted on",
    viewJob: "View job",
    empty: "No openings right now. Check back soon!",
    seeAll: "See all jobs",
    alerts: "Get new jobs by email",
    alertsSubject: "Job alert",
  },
  jobsPage: { title: "Job openings", description: "All our open positions." },
  jobPage: { back: "Back to jobs", about: "About the role", apply: "Apply", applySubject: "Application" },
  employmentTypes: {
    fullTime: "Full time",
    partTime: "Part time",
    contract: "Contract",
    seasonal: "Seasonal",
  },
  footer: {
    contact: "Contact us",
    email: "Email:",
    phone: "Phone:",
    social: "Follow us",
    legal: "Fictional career site, built for a demo.",
  },
  socialNetworks: fr.socialNetworks,
  preview: {
    title: "Preview: three organizations, one application",
    config: "Configuration (tenant.json)",
    otherLocale: "View in French",
  },
};

const dictionaries: Record<Locale, Dictionary> = { fr, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
