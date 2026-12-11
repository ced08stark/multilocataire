#!/usr/bin/env bash
# Fonctions communes aux scripts de déploiement.
set -euo pipefail

DRY_RUN="${DRY_RUN:-true}"
RG="${AZ_RESOURCE_GROUP:-rg-careers}"
ACR="${AZ_ACR_NAME:-acrcareers}"
APP="${AZ_CONTAINER_APP:-career-sites}"

# Affiche la commande ; ne l'exécute que hors du mode dry-run.
run() {
  echo "+ $*"
  if [[ "$DRY_RUN" != "true" ]]; then "$@"; fi
}

# Lit une valeur auprès d'Azure ; en dry-run, retourne une valeur d'exemple.
query() {
  local example="$1"; shift
  if [[ "$DRY_RUN" == "true" ]]; then echo "$example"; else "$@"; fi
}

current_revision() {
  query "${APP}--precedente" az containerapp revision list -g "$RG" -n "$APP" \
    --query "[?properties.trafficWeight==\`100\`].name | [0]" -o tsv
}
