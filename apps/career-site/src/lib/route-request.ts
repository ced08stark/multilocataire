import type { Tenant } from "@careers/tenant-registry";
import { toInternalPath } from "../i18n/routing";

export const TENANT_HEADER = "x-tenant-slug";
export const DEV_TENANT_COOKIE = "dev-tenant";

export type RouteDecision =
  | { type: "notFound" }
  | { type: "redirect"; location: string; devTenant?: string }
  | { type: "rewrite"; path: string; slug: string }
  | { type: "next"; slug: string };

export interface RouteInput {
  host: string;
  pathname: string;
  searchParams: URLSearchParams;
  devTenantCookie: string | undefined;
  /** Vrai en développement et sur un hôte d'aperçu : ?tenant= y choisit l'organisation. */
  tenantParamAllowed: boolean;
}

/**
 * Décide quoi faire d'une requête, à partir du nom de domaine. Fonction pure : le middleware ne fait que l'appliquer.
 * Le slug reste interne (réécriture) : il n'apparaît jamais dans l'URL publique.
 */
export async function routeRequest(
  { host, pathname, searchParams, devTenantCookie, tenantParamAllowed }: RouteInput,
  getTenantByHost: (host: string, devSlug?: string) => Promise<Tenant | undefined>,
): Promise<RouteDecision> {
  // Les chemins internes ne sont jamais accessibles directement.
  if (pathname === "/sites" || pathname.startsWith("/sites/")) return { type: "notFound" };

  // Développement et aperçu : ?tenant=slug est mémorisé dans un témoin, puis retiré de l'URL.
  const requested = searchParams.get("tenant");
  if (tenantParamAllowed && requested !== null) {
    const rest = new URLSearchParams(searchParams);
    rest.delete("tenant");
    const query = rest.size > 0 ? `?${rest}` : "";
    return { type: "redirect", location: `${pathname}${query}`, devTenant: requested };
  }

  const tenant = await getTenantByHost(host, tenantParamAllowed ? devTenantCookie : undefined);
  if (!tenant) return { type: "notFound" };
  const { slug, defaultLocale } = tenant.config;

  if (pathname.startsWith("/api/")) return { type: "next", slug };
  if (pathname === "/") return { type: "redirect", location: `/${defaultLocale}` };

  const path = toInternalPath(slug, pathname);
  return path ? { type: "rewrite", path, slug } : { type: "notFound" };
}
