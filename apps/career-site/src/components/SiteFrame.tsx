import type { ReactNode } from "react";
import type { Tenant } from "@careers/tenant-registry";
import type { Locale } from "@careers/tenant-schema";
import { Footer, Header } from "@careers/ui";
import type { Dictionary } from "../i18n/dictionaries";
import { otherLocale, pathFor, type SitePage } from "../i18n/routing";

export const MAIN_ID = "contenu";

interface SiteFrameProps {
  tenant: Tenant;
  locale: Locale;
  dict: Dictionary;
  page: SitePage;
  /** Aperçu seulement : ajouté à chaque lien interne (?tenant=<slug>) pour rester dans la même organisation. */
  linkQuery?: string;
  children: ReactNode;
}

/** En-tête, contenu principal et pied de page communs à toutes les pages d'une organisation. */
export function SiteFrame({ tenant, locale, dict, page, linkQuery = "", children }: SiteFrameProps) {
  const { config, logoSrc } = tenant;
  const brandName = config.brand.name[locale];
  return (
    <>
      <Header
        brandName={brandName}
        logoSrc={logoSrc}
        homeHref={pathFor(locale, { kind: "home" }) + linkQuery}
        navLabel={dict.nav.label}
        links={[{ href: pathFor(locale, { kind: "jobs" }) + linkQuery, label: dict.nav.jobs, current: page.kind === "jobs" }]}
        languageSwitch={{ href: pathFor(otherLocale(locale), page) + linkQuery, label: dict.languageSwitch.label, lang: dict.languageSwitch.lang }}
        skipLinkLabel={dict.skipLink}
        mainId={MAIN_ID}
      />
      <main id={MAIN_ID} tabIndex={-1}>
        {children}
      </main>
      <Footer
        brandName={brandName}
        contact={{
          heading: dict.footer.contact,
          email: config.contact.email,
          phone: config.contact.phone,
          emailLabel: dict.footer.email,
          phoneLabel: dict.footer.phone,
        }}
        social={{
          heading: dict.footer.social,
          links: config.social.map((link) => ({ href: link.url, label: dict.socialNetworks[link.network] })),
        }}
        legal={dict.footer.legal}
      />
    </>
  );
}
