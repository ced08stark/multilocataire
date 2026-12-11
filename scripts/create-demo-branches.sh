#!/usr/bin/env bash
# (Re)crée les 4 branches de démonstration, chacune = un seul commit au-dessus de main.
# À relancer après toute mise à jour de main (par exemple après les références Linux produites par la CI).
# Usage : bash scripts/create-demo-branches.sh   puis   git push -f origin 'demo/*'
set -euo pipefail

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "✗ Des modifications ne sont pas validées : committez-les ou mettez-les de côté avant de recréer les branches."
  exit 1
fi

BASE="$(git rev-parse --abbrev-ref HEAD)"
[[ "$BASE" == "main" ]] || { echo "✗ Lancez ce script depuis main."; exit 1; }
trap 'git switch -q main' EXIT

BUTTON=packages/ui/src/components/Button.module.css
FOOTER=packages/ui/src/components/Footer.module.css
TENANT=tenants/cssmontagne/tenant.json

button_fix() {
  # Une seule ligne de la bibliothèque : le padding du bouton.
  sed -i.bak 's/^  padding: var(--space-2) var(--space-4);$/  padding: var(--space-3) var(--space-6);/' "$BUTTON" && rm "$BUTTON.bak"
  cat > .changeset/button-padding.md <<'MD'
---
"@careers/ui": patch
---

Button : padding augmenté, pour une cible plus confortable au toucher.
MD
}

# Modifie le texte de tenant.json sans le reformater : le diff ne montre que ce qui change.
edit_tenant() {
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    let text = fs.readFileSync(file, "utf8");
    const replace = (from, to) => {
      if (!text.includes(from)) throw new Error("introuvable : " + from);
      text = text.replace(from, to);
    };
    eval(process.argv[2]);
    fs.writeFileSync(file, text);
  ' "$TENANT" "$1"
}

commit_branch() {
  local branch="$1" message="$2"
  git add -A
  git commit -q -m "$message"
  echo "✓ $branch : $(git log -1 --format=%s)"
}

# A. Correction voulue : seul le bouton change.
git switch -q -C demo/button-fix main
button_fix
commit_branch demo/button-fix "fix(ui): augmenter le padding de Button

Scénario A : la CI doit échouer, et le rapport ne montrer que des régions « main » qui contiennent un bouton."

# B. Changement accidentel : le même correctif, plus l'espacement du pied de page modifié par mégarde.
git switch -q -C demo/accidental-change main
button_fix
sed -i.bak '0,/^  padding: var(--space-6);$/s//  padding: var(--space-8) var(--space-6);/' "$FOOTER" && rm "$FOOTER.bak"
commit_branch demo/accidental-change "fix(ui): augmenter le padding de Button

Scénario B : l'espacement du Footer a aussi changé, par accident. Le rapport doit le montrer
(captures « footer » en échec) : la livraison est bloquée."

# C. Configuration refusée : onPrimary gris clair sur primary blanc.
git switch -q -C demo/bad-contrast main
edit_tenant 'replace(`"primary": "#0B5CAD", "onPrimary": "#FFFFFF"`, `"primary": "#FFFFFF", "onPrimary": "#D3D3D3"`);'
commit_branch demo/bad-contrast "config(cssmontagne): bouton gris clair sur fond blanc

Scénario C : pnpm tenants:validate doit refuser, avec le ratio obtenu et le minimum de 4,5:1."

# D. Une organisation, son identité : seulement tokens et sections dans une configuration.
git switch -q -C demo/tenant-only main
edit_tenant '
  replace(`"primary": "#0B5CAD"`, `"primary": "#5B2A86"`);
  replace(`"family": "inter"`, `"family": "atkinson"`);
  replace(`"radius": "md"`, `"radius": "lg"`);
  replace(`"variant": "split"`, `"variant": "centered"`);
  // Les valeurs passent avant la liste des offres.
  const jobs = text.indexOf(`    {\n      "type": "jobList"`);
  const values = text.indexOf(`    {\n      "type": "values"`);
  const end = text.indexOf(`\n  ],\n  "features"`);
  if (jobs < 0 || values < jobs || end < values) throw new Error("sections introuvables");
  const jobBlock = text.slice(jobs, values).replace(/,\n$/, "");
  const valuesBlock = text.slice(values, end);
  text = text.slice(0, jobs) + valuesBlock + ",\n" + jobBlock + text.slice(end);
'
commit_branch demo/tenant-only "config(cssmontagne): nouvelle identité (couleur, arrondi, police, ordre des sections)

Scénario D : seules les captures de cssmontagne changent ; celles des 102 autres organisations restent identiques."
