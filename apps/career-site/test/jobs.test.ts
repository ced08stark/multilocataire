import { describe, expect, it } from "vitest";
import { getDictionary } from "../src/i18n/dictionaries";
import { getJob, getJobs } from "../src/lib/jobs";

const today = new Date("2026-12-10T12:00:00Z");

describe("API d'offres simulée", () => {
  it("est déterministe et propre à chaque organisation", () => {
    expect(getJobs("cssmontagne", today)).toEqual(getJobs("cssmontagne", today));
    expect(getJobs("org-001", today)[0]?.id).not.toBe(getJobs("org-002", today)[0]?.id);
  });

  it("utilise des identifiants opaques, sans le slug", () => {
    for (const job of getJobs("cssmontagne", today)) {
      expect(job.id).toMatch(/^[0-9a-f]{8}$/);
      expect(job.id).not.toContain("cssmontagne");
    }
  });

  it("retrouve une offre par son identifiant, seulement dans son organisation", () => {
    const first = getJobs("epiceriesboreal", today)[0];
    expect(getJob("epiceriesboreal", first?.id ?? "", today)).toEqual(first);
    expect(getJob("cirquenord", first?.id ?? "", today)).toBeUndefined();
  });
});

describe("dictionnaires", () => {
  it("n'ont aucun texte vide, en français comme en anglais", () => {
    const leaves = (value: unknown): string[] =>
      typeof value === "string" ? [value] : Object.values(value as object).flatMap(leaves);
    for (const locale of ["fr", "en"] as const) {
      expect(leaves(getDictionary(locale)).every((text) => text.trim().length > 0)).toBe(true);
    }
  });
});
