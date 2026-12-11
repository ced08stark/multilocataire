import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalBlobContainer, createTenantRegistry, normalizeHost, type BlobContainerLike } from "../src";

const LOGO = '<svg xmlns="http://www.w3.org/2000/svg"/>';

function tenantJson(slug: string, overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    schemaVersion: 1,
    slug,
    domains: [`carrieres.${slug}.example`],
    defaultLocale: "fr",
    tokens: {
      color: { primary: "#0B5CAD", onPrimary: "#FFFFFF", surface: "#FFFFFF", text: "#1A1A1A" },
      font: { family: "inter" },
      radius: "md",
      density: "comfortable",
    },
    brand: { logo: "logo.svg", name: { fr: slug, en: slug } },
    contact: { email: `emplois@${slug}.example` },
    sections: [{ type: "hero", variant: "split", title: { fr: "T", en: "T" }, subtitle: { fr: "S", en: "S" } }],
    ...overrides,
  });
}

/** Conteneur en mémoire, avec la même interface qu'Azure Blob Storage, et un compteur de téléchargements. */
function memoryContainer(files: Record<string, string>) {
  const downloads = { count: 0 };
  const container: BlobContainerLike = {
    async *listBlobsFlat() {
      for (const name of Object.keys(files)) yield { name };
    },
    getBlobClient(name) {
      return {
        async downloadToBuffer() {
          downloads.count++;
          const content = files[name];
          if (content === undefined) throw new Error(`blob introuvable : ${name}`);
          return Buffer.from(content);
        },
      };
    },
  };
  return { container, files, downloads };
}

const twoTenants = () =>
  memoryContainer({
    "alpha/tenant.json": tenantJson("alpha"),
    "alpha/logo.svg": LOGO,
    "beta/tenant.json": tenantJson("beta", { domains: ["emplois.beta.example", "jobs.beta.example"] }),
    "beta/logo.svg": LOGO,
  });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe("normalizeHost", () => {
  it("ignore la casse, le port et le point final", () => {
    expect(normalizeHost("Carrieres.Alpha.EXAMPLE:3000")).toBe("carrieres.alpha.example");
    expect(normalizeHost("carrieres.alpha.example.")).toBe("carrieres.alpha.example");
  });
});

describe("getTenantByHost", () => {
  it("retrouve l'organisation par chacun de ses domaines", async () => {
    const registry = createTenantRegistry(twoTenants().container);
    expect((await registry.getTenantByHost("carrieres.alpha.example"))?.config.slug).toBe("alpha");
    expect((await registry.getTenantByHost("JOBS.beta.example:443"))?.config.slug).toBe("beta");
  });

  it("ne sert rien pour un domaine inconnu", async () => {
    const registry = createTenantRegistry(twoTenants().container);
    expect(await registry.getTenantByHost("inconnu.example")).toBeUndefined();
  });

  it("sert le logo en data URI (aucune URL ne contient le slug)", async () => {
    const tenant = await createTenantRegistry(twoTenants().container).getTenantBySlug("alpha");
    expect(tenant?.logoSrc).toBe(`data:image/svg+xml;base64,${Buffer.from(LOGO).toString("base64")}`);
  });
});

describe("mode développement", () => {
  it("sur localhost, sert l'organisation par défaut ou celle demandée", async () => {
    const registry = createTenantRegistry(twoTenants().container, { devMode: true, defaultDevSlug: "alpha" });
    expect((await registry.getTenantByHost("localhost:3000"))?.config.slug).toBe("alpha");
    expect((await registry.getTenantByHost("localhost:3000", "beta"))?.config.slug).toBe("beta");
  });

  it("n'accepte jamais ?tenant= en production, même sur localhost", async () => {
    const registry = createTenantRegistry(twoTenants().container, { devMode: false, defaultDevSlug: "alpha" });
    expect(await registry.getTenantByHost("localhost:3000", "beta")).toBeUndefined();
  });

  it("accepte ?tenant= sur un hôte d'aperçu (révision canary), même en production", async () => {
    const registry = createTenantRegistry(twoTenants().container, {
      isPreviewHost: (host) => host.includes("---canary."),
      defaultDevSlug: "alpha",
    });
    expect((await registry.getTenantByHost("app---canary.env.example", "beta"))?.config.slug).toBe("beta");
    expect(await registry.getTenantByHost("app.env.example", "beta")).toBeUndefined();
  });

  it("n'accepte ?tenant= que sur localhost", async () => {
    const registry = createTenantRegistry(twoTenants().container, { devMode: true, defaultDevSlug: "alpha" });
    expect(await registry.getTenantByHost("autre.example", "beta")).toBeUndefined();
  });
});

describe("validation au chargement", () => {
  it("ne sert jamais une configuration invalide", async () => {
    const { container } = memoryContainer({
      "alpha/tenant.json": tenantJson("alpha"),
      "alpha/logo.svg": LOGO,
      "gris/tenant.json": tenantJson("gris", {
        tokens: {
          color: { primary: "#FFFFFF", onPrimary: "#D3D3D3", surface: "#FFFFFF", text: "#1A1A1A" },
          font: { family: "inter" },
          radius: "md",
          density: "comfortable",
        },
      }),
      "gris/logo.svg": LOGO,
      "casse/tenant.json": "{ pas du json",
    });
    const registry = createTenantRegistry(container);
    expect((await registry.listTenants()).map((t) => t.config.slug)).toEqual(["alpha"]);
    expect(await registry.getTenantByHost("carrieres.gris.example")).toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("Contraste insuffisant"));
  });

  it("garde la dernière version valide quand une mise à jour est invalide", async () => {
    const { container, files } = twoTenants();
    const registry = createTenantRegistry(container, { ttlMs: 0 });
    expect((await registry.getTenantBySlug("alpha"))?.config.tokens.radius).toBe("md");

    files["alpha/tenant.json"] = tenantJson("alpha", { featurs: {} });
    expect((await registry.getTenantBySlug("alpha"))?.config.tokens.radius).toBe("md");

    files["alpha/tenant.json"] = tenantJson("alpha", { tokens: { ...JSON.parse(tenantJson("alpha")).tokens, radius: "lg" } });
    expect((await registry.getTenantBySlug("alpha"))?.config.tokens.radius).toBe("lg");
  });

  it("refuse qu'une organisation prenne le domaine d'une autre", async () => {
    const { container } = memoryContainer({
      "alpha/tenant.json": tenantJson("alpha"),
      "alpha/logo.svg": LOGO,
      "zeta/tenant.json": tenantJson("zeta", { domains: ["carrieres.alpha.example"] }),
      "zeta/logo.svg": LOGO,
    });
    const registry = createTenantRegistry(container);
    expect((await registry.getTenantByHost("carrieres.alpha.example"))?.config.slug).toBe("alpha");
  });
});

describe("cache en mémoire", () => {
  it("ne relit pas le stockage avant la fin du délai, puis le relit", async () => {
    let time = 0;
    const { container, downloads } = twoTenants();
    const registry = createTenantRegistry(container, { ttlMs: 1000, now: () => time });

    await registry.getTenantByHost("carrieres.alpha.example");
    const afterFirstLoad = downloads.count;
    await Promise.all([registry.getTenantByHost("carrieres.alpha.example"), registry.getTenantBySlug("beta")]);
    expect(downloads.count).toBe(afterFirstLoad);

    time = 1000;
    await registry.listTenants();
    expect(downloads.count).toBe(afterFirstLoad * 2);
  });
});

describe("dossier tenants/ du dépôt", () => {
  it("charge les 3 organisations réelles et les 100 générées", async () => {
    const root = fileURLToPath(new URL("../../../tenants", import.meta.url));
    const registry = createTenantRegistry(createLocalBlobContainer(root));
    const tenants = await registry.listTenants();
    expect(tenants).toHaveLength(103);
    expect(tenants.filter((t) => t.config.canary).map((t) => t.config.slug).sort()).toEqual(["cirquenord", "cssmontagne", "epiceriesboreal"]);
    expect((await registry.getTenantByHost("carrieres.cssmontagne.example"))?.config.slug).toBe("cssmontagne");
    expect(console.error).not.toHaveBeenCalled();
  });
});
