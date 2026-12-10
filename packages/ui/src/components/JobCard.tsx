import { Button } from "./Button";
import { VisuallyHidden } from "./ThemeProvider";
import styles from "./JobCard.module.css";

export interface JobSummary {
  id: string;
  title: string;
  href: string;
  location: string;
  employmentType: string;
  /** Date déjà formatée dans la langue de la page. */
  postedOn: string;
}

export interface JobCardLabels {
  location: string;
  employmentType: string;
  postedOn: string;
  viewJob: string;
}

export interface JobCardProps {
  job: JobSummary;
  labels: JobCardLabels;
  /** Niveau du titre selon la page qui affiche la carte. */
  headingLevel?: 2 | 3;
}

export function JobCard({ job, labels, headingLevel = 3 }: JobCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className={styles.card}>
      <Heading className={styles.title}>{job.title}</Heading>
      <dl className={styles.meta}>
        <div>
          <dt>{labels.location}</dt>
          <dd>{job.location}</dd>
        </div>
        <div>
          <dt>{labels.employmentType}</dt>
          <dd>{job.employmentType}</dd>
        </div>
        <div>
          <dt>{labels.postedOn}</dt>
          {/* Zone dynamique : masquée dans les tests visuels. */}
          <dd data-volatile="">{job.postedOn}</dd>
        </div>
      </dl>
      <div className={styles.action}>
        <Button href={job.href} variant="secondary">
          {labels.viewJob}
          <VisuallyHidden> : {job.title}</VisuallyHidden>
        </Button>
      </div>
    </article>
  );
}
