# ADR 0002 · Personnaliser par des design tokens, jamais par du code

- **Statut** : acceptée
- **Date** : 2026-12-10

## Contexte

Chaque organisation veut ses couleurs et ses ajustements. Si elle peut modifier un composant ou ajouter son CSS,
son site devient une branche à maintenir à part, et la prochaine version de la bibliothèque peut le casser.

## Décision

Une organisation personnalise son site par des **données validées**, en quatre niveaux :

1. **Identité visuelle** : tokens (`color`, `font.family`, `radius`, `density`) ;
2. **Contenu** : textes FR/EN, coordonnées, réseaux sociaux ;
3. **Mise en page** : ordre et présence des sections (`hero`, `jobList`, `values`), fonctions (`jobAlerts`) ;
4. **Variantes** : une valeur dans une liste fermée (`hero` : `split`, `centered`, `image`).

Un besoin que ces niveaux ne couvrent pas devient une **nouvelle variante de la bibliothèque**, offerte ensuite à tous.

Mise en œuvre :

- Le schéma Zod (`packages/tenant-schema`) est la source unique : il valide les fichiers, produit les types TypeScript et
  un JSON Schema pour l'éditeur. Les clés inconnues sont refusées (`strictObject`), les deux langues sont obligatoires,
  et les couples `onPrimary`/`primary` et `text`/`surface` doivent atteindre 4,5:1 (WCAG 2.1 AA).
- `ThemeProvider` (`packages/ui`) traduit les tokens en variables CSS (`--color-primary`, `--radius`, `--space-4`…)
  sur son élément racine. Les seules valeurs de style du projet vivent dans `packages/ui/src/theme.ts`.
- Les fichiers CSS des composants ne lisent que des variables : stylelint (`declaration-strict-value`, `color-no-hex`)
  refuse toute couleur ou taille codée en dur.

## Options écartées

- **CSS sur mesure par organisation** : la liberté totale, mais chaque version de la bibliothèque devient un risque pour chaque site.
- **Un thème compilé par organisation (Sass, Tailwind)** : un build par organisation, donc à nouveau cent artefacts.
- **CSS-in-JS** : une dépendance d'exécution pour ce que les variables CSS font nativement.

## Conséquences

- Moins de liberté, plus de stabilité : une organisation ne peut rien casser, et ne prend jamais de retard.
- Une configuration fautive est refusée avant le build (`pnpm tenants:validate`), et le registre ne sert jamais une
  configuration invalide (il garde la dernière version valide).
- Le contraste étant vérifié à la validation, l'accessibilité ne dépend pas du goût de chaque organisation.
- Les variantes et les listes fermées vivent dans le schéma partagé : en ajouter une est un changement de la bibliothèque,
  relu et versionné comme tel (Changesets, version mineure).
