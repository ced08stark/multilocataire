# Notes de l'agent

Ce fichier liste ce que l'agent de code IA a construit, les commandes pour tout rejouer, et les points à vérifier.
Il ne remplace pas le README (rédigé par Cédric).

- **Agent** : Claude Code (modèle Claude Opus 5.5), d'après le cahier des charges du 10 décembre 2026.
- **Environnement de construction** : Windows 11, Node.js 24, pnpm 9.15. Pas de Docker, de WSL ni de compte Azure.

## Ce qui a été fait (un commit par étape)

| Étape | Commit | Contenu |
| --- | --- | --- |
| 1. Socle | `chore: socle du monorepo` | pnpm + Turborepo, TypeScript strict, ESLint (typescript-eslint strict, jsx-a11y), stylelint, Vitest, licence MIT |
| 2. Schéma | `feat(tenant-schema)` | Schéma Zod strict, contraste WCAG 2.1, messages en français, JSON Schema pour l'éditeur |
| 3. Configurations | `feat(tenants)` | 3 organisations fictives, générateur déterministe de 100 configurations, `pnpm tenants:validate` |
| 4. Bibliothèque | `feat(ui)` | `ThemeProvider` + 7 composants, variables CSS uniquement, un test unitaire et un test axe par composant |
| 5. Registre | `feat(tenant-registry)` | Résolution par domaine, cache en mémoire, validation au chargement, interface Azure Blob simulée |
| 6. Application | `feat(career-site)` | Middleware, pages FR/EN, API d'offres simulée, cache ISR par organisation et langue, `/_preview` |
| 7. Tests | `test: tests visuels et d'accessibilité` | Playwright + axe, par organisation, page clé et région ; captures de référence |
| 8. CI/CD | `ci: pipeline GitHub Actions et déploiement Azure` | Workflows, Dockerfile, Bicep, déploiement canary en `dry-run`, Changesets, CODEOWNERS |
| 9. Démonstrations | `chore: script…` puis `docs: ADR…` | 4 branches de démonstration, 3 ADR, ces notes |

Tests unitaires : 17 (schéma) + 24 (bibliothèque) + 13 (registre) + 13 (application) = **67**.

## Commandes

```bash
pnpm install
pnpm dev                       # http://localhost:3000/_preview : les 3 organisations côte à côte
                               # http://localhost:3000/fr?tenant=cirquenord : une organisation (développement seulement)
pnpm tenants:validate          # valide les 103 configurations ; échoue au premier refus
pnpm tenants:generate          # régénère les 100 configurations (identiques : graine fixe)
pnpm lint                      # ESLint + stylelint (aucune valeur de style codée en dur)
pnpm typecheck && pnpm build && pnpm test
pnpm test:visual               # captures des 3 organisations réelles (construit puis démarre l'application)
pnpm test:a11y                 # axe-core, WCAG 2.1 A et AA
TENANTS=generated pnpm test:visual   # les 100 organisations générées (300 pages)
pnpm test:all                  # validation, lint, tests unitaires, tests visuels et d'accessibilité
bash infra/azure/deploy.sh <sha>     # affiche le déploiement Azure (DRY_RUN=true par défaut)
```

Rapport des différences : `playwright-report/index.html` (`pnpm exec playwright show-report`).

## Les 4 scénarios : une commande chacun

| Scénario | Commande | Résultat obtenu en local (Windows) |
| --- | --- | --- |
| A. Correction voulue | `git checkout demo/button-fix && pnpm test:visual` | Échec voulu. 103 organisations : 285 captures en échec, **toutes de région `main`**, aucune `header` ni `footer` ; les 24 pages sans bouton (ex. liste `table` sans alertes) restent identiques |
| B. Changement accidentel | `git checkout demo/accidental-change && pnpm test:visual` | Échec. En plus des captures `main`, **les 9 captures `footer`** (3 organisations × 3 pages) changent : différence inattendue, livraison bloquée |
| C. Configuration refusée | `git checkout demo/bad-contrast && pnpm tenants:validate` | Refusée : « tokens.color.onPrimary : Contraste insuffisant entre primary et onPrimary : 1,49:1 (minimum 4,5:1) » |
| D. Une organisation, son identité | `git checkout demo/tenant-only && pnpm test:visual` | Seules les 9 captures de **cssmontagne** changent (en-tête, contenu, pied de page) ; epiceriesboreal et cirquenord identiques, et **300/300** pages des 100 générées identiques |

Pour les 100 organisations générées, préfixer par `TENANTS=generated`.
**Sur macOS ou Linux, lancer d'abord `pnpm test:visual` sur `main`** : Playwright crée les références de votre système
(celles du dépôt sont `-win32` pour l'instant ; voir « À faire avant la remise »).

Les branches sont produites par `bash scripts/create-demo-branches.sh` (un commit chacune, au-dessus de `main`).

## Choix faits en cas de doute (règle 10)

- **Logo en data URI** plutôt qu'une URL `/tenants/<slug>/logo.svg` (exemple du cahier) : sinon le slug apparaîtrait dans une URL publique.
  Dans `tenant.json`, `brand.logo` est donc un nom de fichier du dossier de l'organisation (`"logo.svg"`).
- **Les textes des sections vivent dans chaque section** (`title`, `subtitle`, `items`) plutôt que dans un dictionnaire à part :
  l'union discriminée de Zod garantit alors qu'une section affichée a toujours son contenu, dans les deux langues.
  Les textes d'interface (boutons, libellés) sont dans `apps/career-site/src/i18n/dictionaries.ts` ; le type de `en`
  est celui de `fr`, une clé oubliée ne compile pas.
- **Ajouts au schéma** : `contact` (courriel générique et téléphone de l'organisation, jamais d'une personne), `social`,
  `canary`, et une variante `list` pour `values`. `$schema` n'est pas accepté dans `tenant.json` (clés inconnues refusées) :
  l'autocomplétion passe par `.vscode/settings.json`.
- **Listes fermées dans `tenant-schema`**, que la bibliothèque importe : le schéma reste la source unique de vérité.
- **Chemins traduits** : `/fr/offres` et `/en/jobs`. Les identifiants d'offres sont opaques (8 caractères hexadécimaux), sans slug.
- **Les pages lisent les offres directement** (`lib/jobs.ts`), la même fonction que `/api/jobs` : une page qui appelle
  sa propre API par HTTP ajoute un aller-retour sans rien apporter.
- **Middleware en runtime Node.js** (stable depuis Next.js 15.5) : le registre lit le stockage.
- **Captures par région** (en-tête, contenu, pied de page) plutôt que pleine page : sinon un bouton plus grand décale le
  pied de page, et le scénario A deviendrait indiscernable du scénario B.
- **Hauteurs de ligne 1,5 et 1,25** (pixels entiers) : avec 1,6, le texte du pied de page changeait d'anticrénelage dès que
  le contenu au-dessus grandissait d'un pixel (faux positif trouvé en préparant le scénario A).
- **`?tenant=` accepté aussi sur l'hôte de la révision canary** (`PREVIEW_HOST_MARKER="---canary."`) : sinon la révision sans
  trafic ne peut pas servir les sites témoins pendant la vérification. Ailleurs en production, il est ignoré.
- **`output: "standalone"` activé seulement par le Dockerfile** (`NEXT_OUTPUT=standalone`) : sous Windows sans le mode
  développeur, la copie de symlinks du mode standalone échoue.
- **Références visuelles** : seules celles des 3 organisations réelles sont dans le dépôt. Les 900 des organisations générées
  (25 Mo) seront produites sur Linux par la CI (voir plus bas).
- **Scénario D** : la branche ne contient que la configuration. La CI échoue seulement sur les captures de cssmontagne ;
  les 102 autres organisations passent. C'est la preuve demandée ; approuver = mettre à jour ces références.

## Défauts trouvés par les tests, et corrigés

1. **Contraste** (axe, 6 pages) : les liens-boutons héritaient la couleur du texte, car `.root a { color: inherit }` (0,1,1)
   l'emportait sur `.primary` (0,1,0). Les règles de base sont maintenant en `:where()` (spécificité nulle).
2. **Faux positif visuel** : voir les hauteurs de ligne ci-dessus.

## Points à vérifier

- [ ] **Relire les textes** des trois organisations fictives et des dictionnaires (ton, accords, écriture inclusive).
- [ ] **Les noms fictifs** (« CSS de la Montagne », « Épiceries Boréal », « Compagnie Cirque Nord ») ne ressemblent pas trop à de vraies organisations.
- [ ] `CODEOWNERS` désigne `@ced08stark` partout : dans une vraie organisation, deux équipes distinctes (commentaire dans le fichier).
- [ ] Le Bicep et les commandes `az` n'ont pas été exécutés (pas de compte Azure ici). Guide pas à pas : [DEPLOIEMENT-AZURE.md](DEPLOIEMENT-AZURE.md) ; valider d'abord avec `az bicep build`.
- [ ] Les workflows GitHub Actions n'ont pas encore tourné : à vérifier au premier envoi (voir ci-dessous).
- [ ] Les polices viennent de Google Fonts via `next/font` (téléchargées au build, puis servies par l'application) : le build demande Internet.
- [ ] `/_preview` répète les mêmes `id` (`hero-title`…) dans chaque colonne : page de développement seulement.

## À faire avant la remise (ordre important)

1. Créer le dépôt GitHub, puis `git push -u origin main`.
2. Lancer le workflow **« Mettre à jour les captures de référence »** sur `main` (choix `all`) : il produit les 927 références
   Linux et les pousse. Sans elles, la CI échoue au job 4 (« snapshot doesn't exist ») : c'est voulu.
3. `git pull`, puis `bash scripts/create-demo-branches.sh` et `git push -f origin 'demo/*'`.
4. Ouvrir une demande de fusion par branche de démonstration : A, B et D échouent au job 4 (rapport HTML en artefact),
   C échoue au job 1. `main` reste vert, déploiement en `dry-run` compris.
5. Optionnel : supprimer les références `-win32` une fois les références Linux en place.

## Captures pour le README et la vidéo

- `/_preview` en développement (`pnpm dev`) : les trois organisations côte à côte, et leur `tenant.json` dépliable.
- Rapport Playwright du scénario A (`pnpm exec playwright show-report`), onglet « Diff » d'une capture `main`.
- Rapport du scénario B : la capture `footer` en échec.
- Sortie de `pnpm tenants:validate` sur `demo/bad-contrast`.
- Sortie de `bash infra/azure/deploy.sh <sha>` (dry-run).
