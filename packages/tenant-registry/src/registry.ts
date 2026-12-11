import { validateTenant, type TenantConfig } from "@careers/tenant-schema";
import type { BlobContainerLike } from "./store";

export interface Tenant {
  config: TenantConfig;
  /** Logo en data URI : aucune URL de ressource ne contient le slug de l'organisation. */
  logoSrc: string;
}

export interface TenantRegistryOptions {
  /** Durée de vie du cache en mémoire, en millisecondes (0 : relire à chaque appel). */
  ttlMs?: number;
  /** En développement seulement : localhost sert une organisation par défaut, ou celle demandée par ?tenant=. */
  devMode?: boolean;
  defaultDevSlug?: string;
  /**
   * Hôtes d'aperçu (ex. URL de la révision « canary » d'Azure Container Apps) : comme localhost en développement,
   * ils servent l'organisation demandée par ?tenant=, pour vérifier les sites témoins avant de leur donner du trafic.
   */
  isPreviewHost?: (hostname: string) => boolean;
  now?: () => number;
}

interface TenantIndex {
  bySlug: Map<string, Tenant>;
  byDomain: Map<string, Tenant>;
}

const CONFIG_FILE = "/tenant.json";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** « Carrieres.Exemple.example:3000 » → « carrieres.exemple.example ». */
export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

export function createTenantRegistry(container: BlobContainerLike, options: TenantRegistryOptions = {}) {
  const { ttlMs = 60_000, devMode = false, defaultDevSlug, isPreviewHost = () => false, now = Date.now } = options;
  let cached: { index: Promise<TenantIndex>; loadedAt: number } | undefined;
  /** Dernière version valide de chaque fichier tenant.json. */
  const lastKnownGood = new Map<string, Tenant>();

  async function loadTenant(name: string): Promise<Tenant | undefined> {
    const raw = (await container.getBlobClient(name).downloadToBuffer()).toString("utf8");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      console.error(`[tenant-registry] configuration refusée (JSON illisible) : ${name}`);
      return undefined;
    }
    const result = validateTenant(json);
    if (!result.ok) {
      console.error(`[tenant-registry] configuration refusée : ${name}\n  - ${result.errors.join("\n  - ")}`);
      return undefined;
    }
    const folder = name.slice(0, -CONFIG_FILE.length);
    const logo = await container.getBlobClient(`${folder}/${result.config.brand.logo}`).downloadToBuffer();
    return { config: result.config, logoSrc: `data:image/svg+xml;base64,${logo.toString("base64")}` };
  }

  async function load(): Promise<TenantIndex> {
    const names: string[] = [];
    for await (const blob of container.listBlobsFlat()) {
      if (blob.name.endsWith(CONFIG_FILE)) names.push(blob.name);
    }
    names.sort();

    const loaded = await Promise.all(
      names.map((name) =>
        loadTenant(name).catch((error: Error) => {
          console.error(`[tenant-registry] configuration illisible : ${name} (${error.message})`);
          return undefined;
        }),
      ),
    );
    const index: TenantIndex = { bySlug: new Map(), byDomain: new Map() };

    names.forEach((name, position) => {
      const fresh = loaded[position];
      if (fresh) lastKnownGood.set(name, fresh);
      // Une nouvelle version invalide ne remplace jamais la dernière version valide déjà servie.
      const tenant = fresh ?? lastKnownGood.get(name);
      if (!tenant) return;
      if (index.bySlug.has(tenant.config.slug)) {
        console.error(`[tenant-registry] slug ${tenant.config.slug} en double : ${name} ignoré`);
        return;
      }
      index.bySlug.set(tenant.config.slug, tenant);
      for (const domain of tenant.config.domains) {
        const owner = index.byDomain.get(domain);
        if (owner) console.error(`[tenant-registry] domaine ${domain} déjà attribué à ${owner.config.slug} : ignoré pour ${tenant.config.slug}`);
        else index.byDomain.set(domain, tenant);
      }
    });
    return index;
  }

  function getIndex(): Promise<TenantIndex> {
    if (!cached || now() - cached.loadedAt >= ttlMs) {
      const index = load();
      cached = { index, loadedAt: now() };
      index.catch(() => (cached = undefined));
    }
    return cached.index;
  }

  return {
    /**
     * Retrouve l'organisation à partir du nom de domaine. Sur localhost (en développement seulement)
     * et sur un hôte d'aperçu, `devSlug` (issu de ?tenant=) ou l'organisation par défaut est servie.
     */
    async getTenantByHost(host: string, devSlug?: string): Promise<Tenant | undefined> {
      const index = await getIndex();
      const hostname = normalizeHost(host);
      const tenant = index.byDomain.get(hostname);
      if (tenant) return tenant;
      if ((devMode && LOCAL_HOSTS.has(hostname)) || isPreviewHost(hostname)) {
        const slug = devSlug ?? defaultDevSlug;
        return slug ? index.bySlug.get(slug) : undefined;
      }
      return undefined;
    },

    async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
      return (await getIndex()).bySlug.get(slug);
    },

    async listTenants(): Promise<Tenant[]> {
      return [...(await getIndex()).bySlug.values()];
    },

    /** Force la relecture au prochain appel (ex. après la publication d'une configuration). */
    invalidate(): void {
      cached = undefined;
    },
  };
}

export type TenantRegistry = ReturnType<typeof createTenantRegistry>;
