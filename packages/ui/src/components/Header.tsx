import styles from "./Header.module.css";

export interface HeaderLink {
  href: string;
  label: string;
  current?: boolean;
}

export interface HeaderProps {
  brandName: string;
  /** Logo de l'organisation (URL ou data URI d'un SVG). Décoratif : le nom est affiché à côté. */
  logoSrc: string;
  homeHref: string;
  /** Nom accessible de la navigation principale. */
  navLabel: string;
  links: HeaderLink[];
  /** Lien vers la même page dans l'autre langue. */
  languageSwitch: { href: string; label: string; lang: string };
  skipLinkLabel: string;
  /** id du contenu principal, cible du lien d'évitement. */
  mainId: string;
}

export function Header({ brandName, logoSrc, homeHref, navLabel, links, languageSwitch, skipLinkLabel, mainId }: HeaderProps) {
  return (
    <header className={styles.header}>
      <a className={styles.skipLink} href={`#${mainId}`}>
        {skipLinkLabel}
      </a>
      <div className={styles.inner}>
        <a className={styles.brand} href={homeHref}>
          <img className={styles.logo} src={logoSrc} alt="" />
          <span>{brandName}</span>
        </a>
        <nav className={styles.nav} aria-label={navLabel}>
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} aria-current={link.current ? "page" : undefined}>
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a href={languageSwitch.href} lang={languageSwitch.lang} hrefLang={languageSwitch.lang}>
                {languageSwitch.label}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
