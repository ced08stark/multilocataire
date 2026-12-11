#!/usr/bin/env bash
# Retour arrière en une commande : réactive une révision précédente (toujours présente, mode Multiple).
# Usage : infra/azure/rollback.sh <révision>   (liste : az containerapp revision list -g <groupe> -n <app> -o table)
set -euo pipefail
source "$(dirname "$0")/lib.sh"

REVISION="${1:?Usage : rollback.sh <révision précédente>}"
run az containerapp revision activate -g "$RG" -n "$APP" --revision "$REVISION"
run az containerapp ingress traffic set -g "$RG" -n "$APP" --revision-weight "${REVISION}=100"
echo "✓ 100 % du trafic sur ${REVISION}"
