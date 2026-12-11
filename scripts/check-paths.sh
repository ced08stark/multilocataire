#!/usr/bin/env bash
# Séparation du code et de la configuration : une demande de fusion ne modifie jamais à la fois
# la bibliothèque ou l'application (packages/, apps/) et la configuration des organisations (tenants/).
# Usage : scripts/check-paths.sh [référence de base, par défaut origin/main]
set -euo pipefail

BASE="${1:-origin/main}"
changed="$(git diff --name-only "$BASE"...HEAD)"
config="$(grep -E '^tenants/' <<<"$changed" || true)"
code="$(grep -E '^(packages|apps)/' <<<"$changed" || true)"

if [[ -n "$config" && -n "$code" ]]; then
  echo "✗ Cette demande de fusion modifie à la fois le code et la configuration des organisations."
  echo "  Séparez-la en deux : une mise à jour du code ne doit jamais changer la configuration d'une organisation."
  echo
  echo "  Code :"; sed 's/^/    /' <<<"$code"
  echo "  Configuration :"; sed 's/^/    /' <<<"$config"
  exit 1
fi

echo "✓ Code et configuration ne sont pas modifiés ensemble."
