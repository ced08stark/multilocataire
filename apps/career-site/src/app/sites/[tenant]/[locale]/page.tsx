import type { Metadata } from "next";
import { HomeSections } from "../../../../components/HomeSections";
import { SiteFrame } from "../../../../components/SiteFrame";
import { pathFor } from "../../../../i18n/routing";
import { loadSite, type SiteParams } from "../../../../lib/site";

type Props = { params: Promise<SiteParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, locale, dict } = await loadSite(params);
  return {
    title: `${dict.nav.jobs} · ${tenant.config.brand.name[locale]}`,
    alternates: { languages: { fr: pathFor("fr", { kind: "home" }), en: pathFor("en", { kind: "home" }) } },
  };
}

export default async function HomePage({ params }: Props) {
  const { tenant, locale, dict } = await loadSite(params);
  return (
    <SiteFrame tenant={tenant} locale={locale} dict={dict} page={{ kind: "home" }}>
      <HomeSections tenant={tenant} locale={locale} dict={dict} />
    </SiteFrame>
  );
}
