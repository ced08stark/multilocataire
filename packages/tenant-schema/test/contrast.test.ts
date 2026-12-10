import { describe, expect, it } from "vitest";
import { contrastRatio, formatRatio, isWcagAARatio, meetsWcagAA } from "../src";

describe("contrastRatio", () => {
  it("donne 21:1 pour noir sur blanc et 1:1 pour une couleur sur elle-même", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#0B5CAD", "#0B5CAD")).toBe(1);
  });

  it("est symétrique", () => {
    expect(contrastRatio("#0B5CAD", "#FFFFFF")).toBe(contrastRatio("#FFFFFF", "#0B5CAD"));
  });

  it("refuse une couleur mal formée", () => {
    expect(() => contrastRatio("#FFF", "#000000")).toThrow(/#RRGGBB/);
  });
});

describe("seuil AA (4,5:1)", () => {
  it("refuse 4,49 et accepte 4,5", () => {
    expect(isWcagAARatio(4.49)).toBe(false);
    expect(isWcagAARatio(4.4999)).toBe(false);
    expect(isWcagAARatio(4.5)).toBe(true);
  });

  it("s'applique aux vraies couleurs de part et d'autre du seuil", () => {
    // #777777 sur blanc : 4,48:1 ; #767676 sur blanc : 4,54:1
    expect(meetsWcagAA("#777777", "#FFFFFF")).toBe(false);
    expect(meetsWcagAA("#767676", "#FFFFFF")).toBe(true);
  });

  it("affiche le ratio à la française, sans jamais l'arrondir vers le haut", () => {
    expect(formatRatio(3.2)).toBe("3,2:1");
    expect(formatRatio(4.4999)).toBe("4,49:1");
    expect(formatRatio(4.5)).toBe("4,5:1");
  });
});
