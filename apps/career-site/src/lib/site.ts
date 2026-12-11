import { notFound } from "next/navigation";
import type { Locale } from "@careers/tenant-schema";
import type { JobSummary } from "@careers/ui";
import { getDictionary, type Dictionary } from "../i18n/dictionaries";
import { isLocale, pathFor } from "../i18n/routing";
import type { Job } from "./jobs";
import { registry } from "./registry";

export interface SiteParams {
  tenant: string;
  locale: string;
}

/** Charge l'organisation et la langue d'une page interne, ou répond 404. */
export async function loadSite(params: Promise<SiteParams>) {
  const { tenant: slug, locale } = await params;
  const tenant = await registry.getTenantBySlug(slug);
  if (!tenant || !isLocale(locale)) notFound();
  return { tenant, locale, dict: getDictionary(locale) };
}

export function formatDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(`${locale}-CA`, { dateStyle: "long", timeZone: "UTC" }).format(new Date(isoDate));
}

export function toJobSummary(job: Job, locale: Locale, dict: Dictionary, linkQuery = ""): JobSummary {
  return {
    id: job.id,
    title: job.title[locale],
    href: pathFor(locale, { kind: "job", jobId: job.id }) + linkQuery,
    location: job.location[locale],
    employmentType: dict.employmentTypes[job.employmentType],
    postedOn: formatDate(job.postedAt, locale),
  };
}

export function jobListLabels(dict: Dictionary) {
  const { seeAll: _seeAll, alerts: _alerts, alertsSubject: _subject, ...labels } = dict.jobList;
  return labels;
}

/** Lien courriel sans donnée personnelle : seule l'adresse générique de l'organisation y figure. */
export function mailto(email: string, subject: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
