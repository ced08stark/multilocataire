import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

/**
 * Le sous-ensemble de `ContainerClient` (@azure/storage-blob) dont le registre a besoin.
 * En production, un vrai ContainerClient s'utilise tel quel ; en local, le dossier tenants/ le simule.
 */
export interface BlobContainerLike {
  listBlobsFlat(): AsyncIterable<{ name: string }>;
  getBlobClient(name: string): { downloadToBuffer(): Promise<Buffer> };
}

/** Simule un conteneur Azure Blob Storage à partir d'un dossier local. */
export function createLocalBlobContainer(rootDir: string): BlobContainerLike {
  return {
    async *listBlobsFlat() {
      const entries = await readdir(rootDir, { recursive: true, withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile()) yield { name: relative(rootDir, join(entry.parentPath, entry.name)).split(sep).join("/") };
      }
    },
    getBlobClient(name: string) {
      return { downloadToBuffer: () => readFile(join(rootDir, ...name.split("/"))) };
    },
  };
}
