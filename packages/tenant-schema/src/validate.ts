import { z } from "zod";
import { tenantSchema, type TenantConfig } from "./schema";

export type ValidationResult = { ok: true; config: TenantConfig } | { ok: false; errors: string[] };

const french = z.locales.fr();

function formatPath(path: readonly PropertyKey[]): string {
  return path.length === 0 ? "(racine)" : path.map(String).join(".");
}

/** Valide une configuration brute ; les messages d'erreur sont en français et indiquent le champ fautif. */
export function validateTenant(json: unknown): ValidationResult {
  const result = tenantSchema.safeParse(json, { error: french.localeError });
  if (result.success) return { ok: true, config: result.data };
  return { ok: false, errors: result.error.issues.map((issue) => `${formatPath(issue.path)} : ${issue.message}`) };
}
