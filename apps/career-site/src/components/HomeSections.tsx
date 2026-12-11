import type { Tenant } from "@careers/tenant-registry";
import type { Locale } from "@careers/tenant-schema";
import { Button, Hero, JobList, ValuesGrid } from "@careers/ui";
import type { Dictionary } from "../i18n/dictionaries";
import { pathFor } from "../i18n/routing";
import { getJobs } from "../lib/jobs";
import { jobListLabels, mailto, toJobSummary } from "../lib/site";

interface HomeSectionsProps {
  tenant: Tenant;
  locale: Locale;
  dict: Dictionary;
  /** Aperçu seulement : ajouté à chaque lien interne (?tenant=<slug>). */
  linkQuery?: string;
}

/** Les sections de l'accueil, dans l'ordre et avec les variantes choisis par l'organisation. */
export function HomeSections({ tenant, locale, dict, linkQuery = "" }: HomeSectionsProps) {
  const { config, logoSrc } = tenant;
  const jobsPath = pathFor(locale, { kind: "jobs" }) + linkQuery;

  return config.sections.map((section) => {
    switch (section.type) {
      case "hero":
        return (
          <Hero
            key="hero"
            variant={section.variant}
            title={section.title[locale]}
            subtitle={section.subtitle[locale]}
            action={{ href: jobsPath, label: dict.hero.cta }}
            mediaSrc={logoSrc}
          />
        );
      case "jobList": {
        const jobs = getJobs(config.slug).slice(0, section.limit);
        return (
          <JobList
            key="jobList"
            variant={section.variant}
            title={section.title[locale]}
            jobs={jobs.map((job) => toJobSummary(job, locale, dict, linkQuery))}
            labels={jobListLabels(dict)}
            actions={
              <>
                <Button href={jobsPath}>{dict.jobList.seeAll}</Button>
                {config.features.jobAlerts && (
                  <Button href={mailto(config.contact.email, dict.jobList.alertsSubject)} variant="secondary">
                    {dict.jobList.alerts}
                  </Button>
                )}
              </>
            }
          />
        );
      }
      case "values":
        return (
          <ValuesGrid
            key="values"
            variant={section.variant}
            title={section.title[locale]}
            items={section.items.map((item) => ({ title: item.title[locale], text: item.text[locale] }))}
          />
        );
    }
  });
}
