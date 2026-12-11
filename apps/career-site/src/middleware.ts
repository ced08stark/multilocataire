import { NextResponse, type NextRequest } from "next/server";
import { isPreviewHost, registry } from "./lib/registry";
import { DEV_TENANT_COOKIE, routeRequest, TENANT_HEADER } from "./lib/route-request";

export const config = {
  // Runtime Node.js : le registre lit le stockage des configurations.
  runtime: "nodejs",
  matcher: ["/((?!_next/|_preview|favicon.ico).*)"],
};

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const decision = await routeRequest(
    {
      host,
      pathname: request.nextUrl.pathname,
      searchParams: request.nextUrl.searchParams,
      devTenantCookie: request.cookies.get(DEV_TENANT_COOKIE)?.value,
      tenantParamAllowed: process.env.NODE_ENV !== "production" || isPreviewHost(host),
    },
    registry.getTenantByHost,
  );

  switch (decision.type) {
    case "notFound":
      return new NextResponse("Not found", { status: 404 });
    case "redirect": {
      const response = NextResponse.redirect(new URL(decision.location, request.url));
      if (decision.devTenant !== undefined) {
        response.cookies.set(DEV_TENANT_COOKIE, decision.devTenant, { path: "/", httpOnly: true, sameSite: "lax" });
      }
      return response;
    }
    case "next":
    case "rewrite": {
      // L'en-tête est toujours écrasé : un client ne peut pas choisir l'organisation lui-même.
      const headers = new Headers(request.headers);
      headers.set(TENANT_HEADER, decision.slug);
      return decision.type === "next"
        ? NextResponse.next({ request: { headers } })
        : NextResponse.rewrite(new URL(decision.path, request.url), { request: { headers } });
    }
  }
}
