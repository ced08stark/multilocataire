import type { Metadata } from "next";
import { Button, JobList } from "@careers/ui";
import { SiteFrame } from "../../../../../components/SiteFrame";
import { pathFor } from "../../../../../i18n/routing";
import { getJobs } from "../../../../../lib/jobs";
import { jobListLabels, loadSite, mailto, toJobSummary, type SiteParams } from "../../../../../lib/site";

type Props = { params: Promise<SiteParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, locale, dict } = await loadSite(params);
  return {
    title: `${dict.jobsPage.title} · ${tenant.config.brand.name[locale]}`,
    description: dict.jobsPage.description,
    alternates: { languages: { fr: pathFor("fr", { kind: "jobs" }), en: pathFor("en", { kind: "jobs" }) } },
  };
}

export default async function JobsPage({ params }: Props) {
  const { tenant, locale, dict } = await loadSite(params);
  const { config } = tenant;
  const variant = config.sections.find((section) => section.type === "jobList")?.variant ?? "cards";
  return (
    <SiteFrame tenant={tenant} locale={locale} dict={dict} page={{ kind: "jobs" }}>
      <JobList
        variant={variant}
        title={dict.jobsPage.title}
        headingLevel={1}
        jobs={getJobs(config.slug).map((job) => toJobSummary(job, locale, dict))}
        labels={jobListLabels(dict)}
        actions={
          config.features.jobAlerts && (
            <Button href={mailto(config.contact.email, dict.jobList.alertsSubject)} variant="secondary">
              {dict.jobList.alerts}
            </Button>
          )
        }
      />
    </SiteFrame>
  );
}
