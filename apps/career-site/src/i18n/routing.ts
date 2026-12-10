import { LOCALES, type Locale } from "@careers/tenant-schema";

/** Segment public de la liste des offres, traduit : /fr/offres, /en/jobs. */
export const JOBS_SEGMENT: Record<Locale, string> = { fr: "offres", en: "jobs" };

export type SitePage = { kind: "home" } | { kind: "jobs" } | { kind: "job"; jobId: string };

export function isLocale(value: string | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function otherLocale(locale: Locale): Locale {
  return locale === "fr" ? "en" : "fr";
}

/** Chemin public d'une page. Le slug de l'organisation n'y figure jamais. */
export function pathFor(locale: Locale, page: SitePage): string {
  switch (page.kind) {
    case "home":
      return `/${locale}`;
    case "jobs":
      return `/${locale}/${JOBS_SEGMENT[locale]}`;
    case "job":
      return `/${locale}/${JOBS_SEGMENT[locale]}/${page.jobId}`;
  }
}

/**
 * Chemin public → chemin interne de l'application (/sites/<slug>/<locale>/...).
 * Retourne undefined si le chemin ne correspond à aucune page.
 */
export function toInternalPath(slug: string, pathname: string): string | undefined {
  const [locale, segment, jobId, ...extra] = pathname.split("/").filter(Boolean);
  if (!isLocale(locale) || extra.length > 0) return undefined;
  if (segment === undefined) return `/sites/${slug}/${locale}`;
  if (segment !== JOBS_SEGMENT[locale]) return undefined;
  return jobId === undefined ? `/sites/${slug}/${locale}/jobs` : `/sites/${slug}/${locale}/jobs/${encodeURIComponent(jobId)}`;
}
