/**
 * pnpm tenants:validate : valide toutes les configurations de tenants/ et échoue au premier refus.
 * En plus du schéma, vérifie ce qu'un fichier seul ne peut pas savoir :
 * le slug correspond au dossier, le logo existe, et aucun domaine n'est revendiqué deux fois.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { validateTenant } from "../src";

const root = resolve(process.argv[2] ?? "tenants");
const files = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => basename(file) === "tenant.json")
  .map((file) => join(root, file))
  .sort();

function refuse(file: string, errors: string[]): never {
  console.error(`\n✗ Configuration refusée : ${relative(process.cwd(), file)}`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

if (files.length === 0) refuse(root, ["Aucun fichier tenant.json trouvé"]);

const domainOwners = new Map<string, string>();

for (const file of files) {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    refuse(file, [`JSON illisible : ${(error as Error).message}`]);
  }

  const result = validateTenant(json);
  if (!result.ok) refuse(file, result.errors);

  const { config } = result;
  const folder = basename(dirname(file));
  if (config.slug !== folder) refuse(file, [`slug : « ${config.slug} » doit être identique au nom du dossier « ${folder} »`]);
  if (!existsSync(join(dirname(file), config.brand.logo))) refuse(file, [`brand.logo : fichier introuvable « ${config.brand.logo} »`]);
  for (const domain of config.domains) {
    const owner = domainOwners.get(domain);
    if (owner) refuse(file, [`domains : « ${domain} » appartient déjà à « ${owner} »`]);
    domainOwners.set(domain, config.slug);
  }
}

console.info(`✓ ${files.length} configurations valides (${domainOwners.size} domaines)`);
