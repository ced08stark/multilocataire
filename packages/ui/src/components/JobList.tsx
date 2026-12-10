import type { ReactNode } from "react";
import type { JobListVariant } from "@careers/tenant-schema";
import { JobCard, type JobCardLabels, type JobSummary } from "./JobCard";
import { VisuallyHidden } from "./ThemeProvider";
import styles from "./JobList.module.css";

export interface JobListLabels extends JobCardLabels {
  jobTitle: string;
  empty: string;
}

export interface JobListProps {
  variant: JobListVariant;
  title: string;
  jobs: JobSummary[];
  labels: JobListLabels;
  /** `h1` sur la page des offres, `h2` dans une section de l'accueil. */
  headingLevel?: 1 | 2;
  /** Actions sous la liste (ex. « Voir toutes les offres »). */
  actions?: ReactNode;
}

export function JobList({ variant, title, jobs, labels, headingLevel = 2, actions }: JobListProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const headingId = `job-list-title`;
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div className={styles.inner}>
        <Heading id={headingId} className={styles.title}>
          {title}
        </Heading>
        {jobs.length === 0 ? (
          <p className={styles.empty}>{labels.empty}</p>
        ) : variant === "cards" ? (
          <ul className={styles.cards}>
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} labels={labels} headingLevel={headingLevel === 1 ? 2 : 3} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <caption>
                <VisuallyHidden>{title}</VisuallyHidden>
              </caption>
              <thead>
                <tr>
                  <th scope="col">{labels.jobTitle}</th>
                  <th scope="col">{labels.location}</th>
                  <th scope="col">{labels.employmentType}</th>
                  <th scope="col">{labels.postedOn}</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <th scope="row">
                      <a href={job.href}>{job.title}</a>
                    </th>
                    <td>{job.location}</td>
                    <td>{job.employmentType}</td>
                    <td data-volatile="">{job.postedOn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {actions && <div className={styles.footer}>{actions}</div>}
      </div>
    </section>
  );
}
