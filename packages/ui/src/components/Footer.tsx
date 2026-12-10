import styles from "./Footer.module.css";

export interface FooterProps {
  brandName: string;
  /** Les libellés incluent leur ponctuation, propre à chaque langue (« Courriel : », « Email: »). */
  contact: { heading: string; email: string; phone?: string; emailLabel: string; phoneLabel: string };
  social: { heading: string; links: { href: string; label: string }[] };
  /** Mention en bas de page, déjà traduite. */
  legal: string;
}

export function Footer({ brandName, contact, social, legal }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.block}>
          <h2 className={styles.heading}>{contact.heading}</h2>
          <ul className={styles.list}>
            <li>
              <a href={`mailto:${contact.email}`}>
                {contact.emailLabel} {contact.email}
              </a>
            </li>
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}>
                  {contact.phoneLabel} {contact.phone}
                </a>
              </li>
            )}
          </ul>
        </div>
        {social.links.length > 0 && (
          <div className={styles.block}>
            <h2 className={styles.heading}>{social.heading}</h2>
            <ul className={styles.list}>
              {social.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className={styles.block}>
          {brandName} · {legal}
        </p>
      </div>
    </footer>
  );
}
