import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@careers/ui";
import { SiteFrame } from "../../../../../../components/SiteFrame";
import { pathFor } from "../../../../../../i18n/routing";
import { getJob } from "../../../../../../lib/jobs";
import { formatDate, loadSite, mailto, type SiteParams } from "../../../../../../lib/site";
import styles from "./job.module.css";

type Props = { params: Promise<SiteParams & { jobId: string }> };

export const revalidate = 300;
export function generateStaticParams(): { jobId: string }[] {
  return [];
}

async function loadJob(params: Props["params"]) {
  const site = await loadSite(params);
  const job = getJob(site.tenant.config.slug, (await params).jobId);
  if (!job) notFound();
  return { ...site, job };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, locale, job } = await loadJob(params);
  return { title: `${job.title[locale]} · ${tenant.config.brand.name[locale]}` };
}

export default async function JobPage({ params }: Props) {
  const { tenant, locale, dict, job } = await loadJob(params);
  return (
    <SiteFrame tenant={tenant} locale={locale} dict={dict} page={{ kind: "job", jobId: job.id }}>
      <article className={styles.job}>
        <a href={pathFor(locale, { kind: "jobs" })}>{dict.jobPage.back}</a>
        <h1 className={styles.title}>{job.title[locale]}</h1>
        <dl className={styles.meta}>
          <dt>{dict.jobList.location}</dt>
          <dd>{job.location[locale]}</dd>
          <dt>{dict.jobList.employmentType}</dt>
          <dd>{dict.employmentTypes[job.employmentType]}</dd>
          <dt>{dict.jobList.postedOn}</dt>
          <dd data-volatile="">{formatDate(job.postedAt, locale)}</dd>
        </dl>
        <h2>{dict.jobPage.about}</h2>
        <p>{job.description[locale]}</p>
        <div>
          <Button href={mailto(tenant.config.contact.email, `${dict.jobPage.applySubject} ${job.id}`)}>{dict.jobPage.apply}</Button>
        </div>
      </article>
    </SiteFrame>
  );
}
