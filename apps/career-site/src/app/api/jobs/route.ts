import { NextResponse, type NextRequest } from "next/server";
import { getDictionary } from "../../../i18n/dictionaries";
import { isLocale, pathFor } from "../../../i18n/routing";
import { getJobs } from "../../../lib/jobs";
import { registry } from "../../../lib/registry";
import { TENANT_HEADER } from "../../../lib/route-request";

/** API d'offres simulée : GET /api/jobs?locale=fr. L'organisation vient du nom de domaine (via le middleware). */
export async function GET(request: NextRequest) {
  const slug = request.headers.get(TENANT_HEADER);
  const tenant = slug ? await registry.getTenantBySlug(slug) : undefined;
  if (!tenant) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const requested = request.nextUrl.searchParams.get("locale") ?? undefined;
  const locale = isLocale(requested) ? requested : tenant.config.defaultLocale;
  const dict = getDictionary(locale);
  const jobs = getJobs(tenant.config.slug).map((job) => ({
    id: job.id,
    title: job.title[locale],
    location: job.location[locale],
    employmentType: dict.employmentTypes[job.employmentType],
    postedAt: job.postedAt,
    url: pathFor(locale, { kind: "job", jobId: job.id }),
  }));

  // Vary: Host : la réponse dépend de l'organisation, donc du nom de domaine.
  return NextResponse.json({ locale, jobs }, { headers: { "Cache-Control": "public, s-maxage=300", Vary: "Host" } });
}
