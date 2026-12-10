// Produit le JSON Schema utilisé par l'éditeur pour l'autocomplétion de tenants/**/tenant.json.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { tenantSchema } from "../src/schema";

const target = fileURLToPath(new URL("../tenant.schema.json", import.meta.url));
const jsonSchema = z.toJSONSchema(tenantSchema, { io: "input", target: "draft-7" });
writeFileSync(target, `${JSON.stringify(jsonSchema, null, 2)}\n`);
console.info(`JSON Schema écrit : ${target}`);
