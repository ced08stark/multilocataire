#!/usr/bin/env bash
# Livraison en une seule opération : une image, une révision, les 100 sites en même temps.
#   1. construire et pousser l'image vers Azure Container Registry ;
#   2. créer une révision sans trafic, étiquetée « canary » ;
#   3. vérifier les sites témoins (canary: true) sur l'URL de cette révision ;
#   4. basculer 100 % du trafic vers elle. Retour arrière : infra/azure/rollback.sh
# DRY_RUN=true (par défaut) affiche les commandes Azure sans les exécuter.
# Usage : infra/azure/deploy.sh <version, ex. le SHA du commit>
set -euo pipefail
source "$(dirname "$0")/lib.sh"

VERSION="${1:?Usage : deploy.sh <version>}"
SUFFIX="v${VERSION:0:7}"
IMAGE="${ACR}.azurecr.io/career-sites:${VERSION}"
NEW_REVISION="${APP}--${SUFFIX}"

echo "== Déploiement ${VERSION} (dry-run : ${DRY_RUN})"
PREVIOUS="$(current_revision)"
echo "Révision en production : ${PREVIOUS}"

echo "== 1. Image"
run az acr build --registry "$ACR" --image "career-sites:${VERSION}" --file infra/azure/Dockerfile .

echo "== 2. Nouvelle révision, sans trafic, étiquetée canary"
run az containerapp ingress traffic set -g "$RG" -n "$APP" --revision-weight "${PREVIOUS}=100"
run az containerapp update -g "$RG" -n "$APP" --image "$IMAGE" --revision-suffix "$SUFFIX"
run az containerapp revision label add -g "$RG" -n "$APP" --label canary --revision "$NEW_REVISION" --yes

echo "== 3. Vérification des sites témoins sur la révision canary"
ENV_DOMAIN="$(query "career-sites.exemple.canadacentral.azurecontainerapps.io" az containerapp show -g "$RG" -n "$APP" \
  --query properties.configuration.ingress.fqdn -o tsv | cut -d. -f2-)"
CANARY_URL="https://${APP}---canary.${ENV_DOMAIN}"
for slug in $(node -e '
  const fs = require("fs"), path = require("path");
  for (const dir of fs.readdirSync("tenants")) {
    const file = path.join("tenants", dir, "tenant.json");
    if (fs.existsSync(file) && JSON.parse(fs.readFileSync(file, "utf8")).canary) console.log(dir);
  }'); do
  if [[ "$DRY_RUN" == "true" ]]; then
    echo "+ curl -fsSL -c /tmp/canary-${slug} -b /tmp/canary-${slug} \"${CANARY_URL}/?tenant=${slug}\"  # attendu : 200"
  else
    status="$(curl -sSL -o /dev/null -w '%{http_code}' -c "/tmp/canary-${slug}" -b "/tmp/canary-${slug}" "${CANARY_URL}/?tenant=${slug}")"
    if [[ "$status" != "200" ]]; then
      echo "✗ Site témoin ${slug} : HTTP ${status}. Le trafic reste sur ${PREVIOUS}."
      exit 1
    fi
    echo "✓ Site témoin ${slug} : HTTP 200"
  fi
done
# Aucun nouveau message d'erreur dans les journaux de la révision canary.
ERRORS="$(query 0 bash -c "az containerapp logs show -g '$RG' -n '$APP' --revision '$NEW_REVISION' --tail 300 --format text | grep -c '\\[tenant-registry\\]\\|Error' || true")"
if [[ "$ERRORS" != "0" ]]; then
  echo "✗ ${ERRORS} erreur(s) dans les journaux de la révision canary. Le trafic reste sur ${PREVIOUS}."
  exit 1
fi

echo "== 4. 100 % du trafic vers la nouvelle révision"
run az containerapp ingress traffic set -g "$RG" -n "$APP" --revision-weight "${NEW_REVISION}=100"
run az containerapp revision label remove -g "$RG" -n "$APP" --label canary --yes
echo "✓ Les sites sont servis par ${NEW_REVISION}. Retour arrière : infra/azure/rollback.sh ${PREVIOUS}"
