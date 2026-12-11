import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { TenantConfigInput } from "@careers/tenant-schema";

/** Au-dessus de 15000 : sous Windows, Hyper-V/WSL peut réserver des ports plus bas (EACCES au démarrage). */
export const PORT = 23200;

/** Les pages clés comparées pour chaque organisation. */
export const KEY_PAGES = [
  { name: "home-fr", path: "/fr" },
  { name: "jobs-fr", path: "/fr/offres" },
  { name: "home-en", path: "/en" },
] as const;

/** Les régions comparées séparément : un changement dans le pied de page ne se cache pas dans un décalage du contenu. */
export const REGIONS = [
  { name: "header", role: "banner" },
  { name: "main", role: "main" },
  { name: "footer", role: "contentinfo" },
] as const;

export interface TestTenant {
  slug: string;
  url: (path: string) => string;
}

function readTenants(dir: string): TestTenant[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "generated")
    .map((entry) => JSON.parse(readFileSync(join(dir, entry.name, "tenant.json"), "utf8")) as TenantConfigInput)
    .map((config) => ({ slug: config.slug, url: (path: string) => `http://${config.domains[0]}:${PORT}${path}` }));
}

/**
 * TENANTS=real (par défaut) : les 3 organisations réelles, à chaque commit.
 * TENANTS=generated : les 100 générées, dans un job séparé et réparti (--shard).
 */
export function tenantsUnderTest(): TestTenant[] {
  const root = resolve("tenants"); // Playwright s'exécute depuis la racine du dépôt.
  return process.env.TENANTS === "generated" ? readTenants(join(root, "generated")) : readTenants(root);
}
