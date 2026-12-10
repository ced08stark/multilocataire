import { describe, expect, it } from "vitest";
import { pathFor, toInternalPath } from "../src/i18n/routing";

describe("chemins publics et internes", () => {
  it("traduit le segment des offres", () => {
    expect(pathFor("fr", { kind: "jobs" })).toBe("/fr/offres");
    expect(pathFor("en", { kind: "job", jobId: "ab12" })).toBe("/en/jobs/ab12");
  });

  it("réécrit vers le chemin interne de l'organisation", () => {
    expect(toInternalPath("alpha", "/fr")).toBe("/sites/alpha/fr");
    expect(toInternalPath("alpha", "/fr/offres")).toBe("/sites/alpha/fr/jobs");
    expect(toInternalPath("alpha", "/en/jobs/ab12")).toBe("/sites/alpha/en/jobs/ab12");
  });

  it("refuse les chemins inconnus ou mal traduits", () => {
    expect(toInternalPath("alpha", "/de")).toBeUndefined();
    expect(toInternalPath("alpha", "/fr/jobs")).toBeUndefined();
    expect(toInternalPath("alpha", "/fr/offres/a/b")).toBeUndefined();
  });
});
