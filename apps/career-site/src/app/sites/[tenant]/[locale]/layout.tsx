import type { ReactNode } from "react";
import { ThemeProvider } from "@careers/ui";
import { loadSite, type SiteParams } from "../../../../lib/site";
import { fontVariables } from "../../../fonts";
import "../../../globals.css";

// Cache par organisation et par langue : le chemin interne /sites/<slug>/<langue>/… est la clé du cache (ISR).
export const revalidate = 300;
export function generateStaticParams(): SiteParams[] {
  return [];
}

export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<SiteParams> }) {
  const { tenant, locale } = await loadSite(params);
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <ThemeProvider tokens={tenant.config.tokens}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
