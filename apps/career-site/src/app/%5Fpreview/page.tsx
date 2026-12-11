import { notFound } from "next/navigation";
import { ThemeProvider } from "@careers/ui";
import { HomeSections } from "../../components/HomeSections";
import { SiteFrame } from "../../components/SiteFrame";
import { getDictionary } from "../../i18n/dictionaries";
import { isLocale, otherLocale } from "../../i18n/routing";
import { registry } from "../../lib/registry";
import styles from "./preview.module.css";
import type { TenantTokens } from "@careers/tenant-schema";

const NEUTRAL: TenantTokens = {
  color: { primary: "#1A1A1A", onPrimary: "#FFFFFF", surface: "#FFFFFF", text: "#1A1A1A" },
  font: { family: "system" },
  radius: "none",
  density: "compact",
};

export const dynamic = "force-dynamic";
export const metadata = { title: "Aperçu · Sites carrières" };

/** Développement seulement : les organisations témoins côte à côte, avec leur configuration. */
export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ locale?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const requested = (await searchParams).locale;
  const locale = isLocale(requested) ? requested : "fr";
  const dict = getDictionary(locale);
  const tenants = (await registry.listTenants()).filter((tenant) => tenant.config.canary);

  return (
    <ThemeProvider tokens={NEUTRAL}>
    <main className={styles.page} lang={locale}>
      <div className={styles.bar}>
        <h1>{dict.preview.title}</h1>
        <a href={`?locale=${otherLocale(locale)}`}>{dict.preview.otherLocale}</a>
      </div>
      <div className={styles.columns}>
        {tenants.map((tenant) => {
          // Chaque lien d'une colonne emporte son organisation ; le middleware la mémorise puis la retire de l'URL.
          const linkQuery = `?tenant=${tenant.config.slug}`;
          return (
          <section key={tenant.config.slug} className={styles.column} aria-label={tenant.config.brand.name[locale]}>
            <ThemeProvider tokens={tenant.config.tokens}>
              <SiteFrame tenant={tenant} locale={locale} dict={dict} page={{ kind: "home" }} linkQuery={linkQuery}>
                <HomeSections tenant={tenant} locale={locale} dict={dict} linkQuery={linkQuery} />
              </SiteFrame>
            </ThemeProvider>
            <details className={styles.config}>
              <summary>{dict.preview.config}</summary>
              <pre>{JSON.stringify(tenant.config, null, 2)}</pre>
            </details>
          </section>
          );
        })}
      </div>
    </main>
    </ThemeProvider>
  );
}
