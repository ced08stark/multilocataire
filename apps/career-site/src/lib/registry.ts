import { resolve } from "node:path";
import { createLocalBlobContainer, createTenantRegistry } from "@careers/tenant-registry";

const isDev = process.env.NODE_ENV !== "production";
/** Marqueur des hôtes d'aperçu, ex. « ---canary. » (URL de l'étiquette canary d'Azure Container Apps). */
const previewMarker = process.env.PREVIEW_HOST_MARKER;

export function isPreviewHost(host: string): boolean {
  return !!previewMarker && host.toLowerCase().includes(previewMarker);
}

/**
 * Registre unique de l'application. Le stockage est simulé par le dossier tenants/ ;
 * en production Azure, un ContainerClient (@azure/storage-blob) a la même interface.
 */
export const registry = createTenantRegistry(createLocalBlobContainer(process.env.TENANTS_DIR ?? resolve(process.cwd(), "../../tenants")), {
  devMode: isDev,
  defaultDevSlug: process.env.DEV_DEFAULT_TENANT ?? "cssmontagne",
  isPreviewHost,
  ttlMs: isDev ? 0 : 60_000,
});
