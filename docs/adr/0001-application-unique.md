# ADR 0001 · Une seule application multi-locataire

- **Statut** : acceptée
- **Date** : 2026-12-10

## Contexte

Cent organisations ont un site carrière bâti sur la même bibliothèque de composants. Aujourd'hui, chacune a sa copie :
une correction devient cent mises à jour, et les sites les plus personnalisés prennent du retard à chaque version.

## Décision

Une seule application Next.js (`apps/career-site`) sert toutes les organisations, à partir d'une seule image Docker.

- Le middleware lit l'en-tête `Host`, retrouve l'organisation dans le registre (`packages/tenant-registry`)
  et réécrit la requête vers un chemin interne `/sites/<slug>/<langue>/…`. Le slug ne figure jamais dans l'URL publique,
  et un accès direct à `/sites/…` répond 404.
- Ce qui diffère d'une organisation à l'autre est une **configuration validée** (`tenants/<slug>/tenant.json`),
  jamais une copie du code.
- Le chemin interne sert de clé de cache (organisation + langue) : les pages sont générées à la demande puis mises en cache (ISR, 5 min).

## Options écartées

- **Un déploiement par organisation, avec une version figée** : recrée exactement le problème (les versions divergent).
- **Un paquet npm installé par cent dépôts** : une mise à jour reste cent opérations, et chaque site décide quand il suit.
- **Le slug dans l'URL (`/cssmontagne/fr`)** : plus simple à tester, mais il expose l'organisation dans l'URL et rend
  les domaines personnalisés secondaires.

## Conséquences

- Une correction de la bibliothèque est livrée aux cent sites en **une** opération : il n'existe qu'une version en production.
- Le revers : une régression touche tout le monde en même temps. D'où les tests visuels par organisation (ADR 0003)
  et le déploiement progressif (révision `canary` vérifiée sur les sites témoins, puis 100 % du trafic, retour arrière en une commande).
- À 1 000 organisations, rien ne change dans le code : le registre indexe les domaines en mémoire (lecture en O(1)),
  et seules les configurations sont plus nombreuses.
