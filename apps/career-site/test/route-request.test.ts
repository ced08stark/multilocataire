import { describe, expect, it } from "vitest";
import type { Tenant } from "@careers/tenant-registry";
import { routeRequest, type RouteInput } from "../src/lib/route-request";

const tenant = { config: { slug: "alpha", defaultLocale: "en" } } as Tenant;
const lookup = async (host: string, devSlug?: string) =>
  host === "carrieres.alpha.example" || (host === "localhost" && devSlug === "alpha") ? tenant : undefined;

const input = (overrides: Partial<RouteInput>): RouteInput => ({
  host: "carrieres.alpha.example",
  pathname: "/fr",
  searchParams: new URLSearchParams(),
  devTenantCookie: undefined,
  tenantParamAllowed: false,
  ...overrides,
});

describe("routeRequest", () => {
  it("réécrit vers l'organisation du nom de domaine, sans slug dans l'URL publique", async () => {
    expect(await routeRequest(input({ pathname: "/fr/offres" }), lookup)).toEqual({ type: "rewrite", path: "/sites/alpha/fr/jobs", slug: "alpha" });
  });

  it("redirige / vers la langue par défaut de l'organisation", async () => {
    expect(await routeRequest(input({ pathname: "/" }), lookup)).toEqual({ type: "redirect", location: "/en" });
  });

  it("répond 404 pour un domaine inconnu ou un chemin interne", async () => {
    expect(await routeRequest(input({ host: "inconnu.example" }), lookup)).toEqual({ type: "notFound" });
    expect(await routeRequest(input({ pathname: "/sites/alpha/fr" }), lookup)).toEqual({ type: "notFound" });
  });

  it("laisse passer l'API avec l'organisation résolue", async () => {
    expect(await routeRequest(input({ pathname: "/api/jobs" }), lookup)).toEqual({ type: "next", slug: "alpha" });
  });

  it("en développement ou en aperçu, mémorise ?tenant= puis le retire de l'URL", async () => {
    const decision = await routeRequest(input({ host: "localhost", pathname: "/fr", searchParams: new URLSearchParams("tenant=alpha&x=1"), tenantParamAllowed: true }), lookup);
    expect(decision).toEqual({ type: "redirect", location: "/fr?x=1", devTenant: "alpha" });
    expect(await routeRequest(input({ host: "localhost", devTenantCookie: "alpha", tenantParamAllowed: true }), lookup)).toMatchObject({ type: "rewrite" });
  });

  it("ailleurs en production, ignore ?tenant= et le témoin", async () => {
    const decision = await routeRequest(input({ host: "localhost", searchParams: new URLSearchParams("tenant=alpha"), devTenantCookie: "alpha" }), lookup);
    expect(decision).toEqual({ type: "notFound" });
  });
});
