import { describe, expect, it } from "vitest";
import { validateTenant } from "../src";
import { validTenant } from "./fixture";

function errorsOf(json: unknown): string[] {
  const result = validateTenant(json);
  return result.ok ? [] : result.errors;
}

describe("validateTenant", () => {
  it("accepte une configuration valide et applique les valeurs par défaut", () => {
    const result = validateTenant(validTenant());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.canary).toBe(false);
      expect(result.config.features.jobAlerts).toBe(false);
      expect(result.config.sections[1]).toMatchObject({ type: "jobList", limit: 3 });
    }
  });

  it("refuse un contraste insuffisant, avec le ratio obtenu et le minimum", () => {
    const tenant = validTenant();
    tenant.tokens.color.primary = "#FFFFFF";
    tenant.tokens.color.onPrimary = "#CCCCCC";
    expect(errorsOf(tenant)).toEqual([
      "tokens.color.onPrimary : Contraste insuffisant entre primary et onPrimary : 1,6:1 (minimum 4,5:1)",
    ]);
  });

  it("vérifie aussi le texte sur la surface", () => {
    const tenant = validTenant();
    tenant.tokens.color.text = "#999999";
    expect(errorsOf(tenant)[0]).toMatch(/^tokens\.color\.text : Contraste insuffisant entre surface et text : 2,84:1/);
  });

  it("refuse une clé inconnue (faute de frappe)", () => {
    const tenant = { ...validTenant(), featurs: { jobAlerts: true } };
    const errors = errorsOf(tenant);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("featurs");
  });

  it("refuse une clé inconnue imbriquée", () => {
    const tenant = validTenant();
    Object.assign(tenant.tokens.color, { secondary: "#000000" });
    expect(errorsOf(tenant)[0]).toMatch(/^tokens\.color : .*secondary/);
  });

  it("refuse une traduction manquante", () => {
    const tenant = validTenant();
    tenant.brand.name = { fr: "Seulement en français" } as never;
    expect(errorsOf(tenant)).toEqual([expect.stringMatching(/^brand\.name\.en : /)]);
  });

  it("refuse une traduction vide", () => {
    const tenant = validTenant();
    tenant.brand.name = { fr: "Nom", en: "  " };
    expect(errorsOf(tenant)).toEqual(["brand.name.en : Le texte anglais est obligatoire"]);
  });

  it("refuse une valeur hors liste fermée (police, arrondi, variante)", () => {
    const tenant = validTenant();
    tenant.tokens.radius = "xl" as never;
    tenant.tokens.font.family = "comic-sans" as never;
    const errors = errorsOf(tenant);
    expect(errors.map((e) => e.split(" : ")[0]).sort()).toEqual(["tokens.font.family", "tokens.radius"]);
  });

  it("refuse une section inconnue", () => {
    const tenant = validTenant();
    tenant.sections.push({ type: "carousel" } as never);
    expect(errorsOf(tenant)).toEqual(["sections.2.type : Section inconnue : types acceptés hero, jobList, values"]);
  });

  it("exige schemaVersion", () => {
    const { schemaVersion: _omitted, ...rest } = validTenant();
    expect(errorsOf(rest)[0]).toMatch(/^schemaVersion : /);
  });

  it("refuse deux sections du même type", () => {
    const tenant = validTenant();
    tenant.sections.push({ ...tenant.sections[0], type: "hero" } as never);
    expect(errorsOf(tenant)).toEqual(["sections : Chaque type de section ne peut apparaître qu'une fois"]);
  });
});
