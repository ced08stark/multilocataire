# Cent sites, une seule mise à jour

**Défi n° 5 (multi-locataire) · Candidature de Cédric Kaze Ngangue au poste de développeur·se senior front-end / full stack chez Relevance Studio (RS-2026-002)**

> **In short (EN).** One Next.js app serves every career site. What an organization can change is validated data (design tokens, content, layout, approved variants), never a copy of the code. A component fix ships to all 100 sites in a single deployment, and visual and accessibility tests on every organization block any change that was not intended.

🎥 **Vidéo de présentation :** [voir la vidéo sur Google Drive](https://drive.google.com/file/d/1a3HTXGUCyzME1hdWCC1RVZY_83vE4qPK/view)

## Démo en ligne

La version de production est déployée sur **Azure Container Apps** (région Canada Central). Trois sites à essayer, tous servis par la même application :

| Organisation | Lien |
| --- | --- |
| CSS de la Montagne | [Ouvrir le site](https://career-sites.bluegrass-adaebfc2.canadacentral.azurecontainerapps.io/?tenant=cssmontagne) |
| Cirque Nord | [Ouvrir le site](https://career-sites.bluegrass-adaebfc2.canadacentral.azurecontainerapps.io/?tenant=cirquenord) |
| Épiceries Boréal | [Ouvrir le site](https://career-sites.bluegrass-adaebfc2.canadacentral.azurecontainerapps.io/?tenant=epiceriesboreal) |

Les 100 autres organisations ont été **générées par un script** (`tenants/_generate.ts`) pour éprouver l'architecture à l'échelle du défi. Elles sont en ligne aussi : remplacez la fin du lien par `?tenant=org-001` jusqu'à `?tenant=org-100` (par exemple [org-042](https://career-sites.bluegrass-adaebfc2.canadacentral.azurecontainerapps.io/?tenant=org-042)).

> Le paramètre `?tenant=` sert seulement à la démo, faute de vrais noms de domaine : normalement, c'est le domaine qui détermine l'organisation. Le choix est mémorisé dans un cookie, donc un même navigateur affiche un seul site à la fois.

---

## 1. Le problème

Cent organisations, cent copies personnalisées de la même bibliothèque : chaque correction devient cent mises à jour, et les sites les plus personnalisés prennent du retard à chaque version.

Pour moi, la cause n'est pas le nombre de sites. C'est que **la personnalisation vit dans le code**. Tant qu'une organisation peut modifier un composant, son site devient une branche à maintenir à part.

## 2. D'où je pars

J'ai déjà travaillé avec cette logique sur **k-tika**, un écosystème de jeux en temps réel : plusieurs sites sur des sous-domaines, une API NestJS et des paquets partagés dans un monorepo, et un même porte-monnaie électronique pour tous. Ajouter un deuxième jeu ne nous a pas obligés à réécrire les comptes ni les paiements. J'applique ici le même principe aux sites carrières : **une seule base de code, et des différences qui sont des données**.

## 3. Ce que chaque organisation peut changer, et par quel moyen

| Niveau | Ce qui change | Moyen | Garde-fou |
| --- | --- | --- | --- |
| 1. Identité visuelle | Couleurs, police (liste fermée), logo, arrondis, densité | Design tokens dans `tenants/<slug>/tenant.json`, appliqués en variables CSS | Contraste WCAG 2.1 AA vérifié à la validation |
| 2. Contenu | Textes FR/EN, liens, coordonnées | Dictionnaires dans la configuration | Les deux langues sont obligatoires |
| 3. Mise en page | Ordre et présence des sections, fonctions activées | Liste `sections` | Seules les sections connues sont acceptées |
| 4. Variantes | Choisir une variante offerte (ex. bannière `split`, `centered`, `image`) | Champ `variant` | Liste fermée, définie dans la bibliothèque |
| Besoin spécial | Ce que les niveaux 1 à 4 ne couvrent pas | Une **nouvelle variante dans la bibliothèque**, offerte ensuite à tous | Jamais de CSS ni de code propre à une organisation |

Le schéma de configuration est écrit avec **Zod** (`packages/tenant-schema`). C'est la source unique de vérité : il valide les fichiers, génère les types TypeScript et refuse les clés inconnues, pour qu'une faute de frappe ne passe jamais en silence. Une configuration dont le contraste est insuffisant est refusée avec un message clair, par exemple : « Contraste insuffisant entre primary et onPrimary : 3,2:1 (minimum 4,5:1) ».

Les composants de `packages/ui` **ne contiennent aucune valeur de style codée en dur**. Une règle stylelint le vérifie : ils ne lisent que des variables CSS. Une organisation ne peut donc rien casser, et aucun site ne prend de retard.

## 4. Une version, cent sites, une seule opération

```
tenants/*.json ──▶ tenant-schema (validation) ──┐
                                                 ├──▶ apps/career-site (une seule app Next.js)
packages/ui (composants, variables CSS) ─────────┘            │
                                                              ▼
                                   Contrôles CI : tests visuels + accessibilité, 100 organisations
                                                              │ tout est vert
                                                              ▼
                                   Une image Docker ──▶ Azure Container Apps ──▶ 100 sites
```

- **Une seule application multi-locataire.** Un middleware lit le nom de domaine, retrouve l'organisation et applique son thème. Le slug de l'organisation n'apparaît jamais dans l'URL publique.
- **La bibliothèque est versionnée** avec Changesets, dans un monorepo pnpm + Turborepo.
- **Corriger un bouton** = un changement dans `packages/ui`, puis un seul déploiement : les 100 sites passent à la nouvelle version en même temps.
- **Code et configuration sont séparés.** Une demande de fusion ne peut pas modifier à la fois la bibliothèque et `tenants/` (CODEOWNERS + vérification des chemins en CI). Une mise à jour du code ne touche donc jamais la configuration d'une organisation.

## 5. La preuve qu'aucun site ne change par accident

| Contrôle | Ce qu'il détecte |
| --- | --- |
| Validation des configurations | Une configuration invalide ou un contraste insuffisant |
| Typage strict des composants | Une prop retirée ou modifiée qui casserait un usage |
| Tests visuels (Playwright) pour chaque organisation | Un pixel qui change ailleurs que dans la zone voulue |
| Tests d'accessibilité (axe-core) | Une nouvelle violation WCAG 2.1 AA |
| Déploiement progressif | Un problème non vu en test : sites témoins d'abord, retour arrière en une commande |

**Le principe : une différence doit être voulue et approuvée.** Corriger un bouton doit faire changer les captures, mais seulement à l'endroit du bouton. La CI échoue tant que les nouvelles captures ne sont pas approuvées. Le relecteur vérifie dans le rapport HTML que seul le bouton change, puis met à jour les références dans la même demande de fusion, où elles sont relues comme du code.

Quatre branches permettent de le vérifier :

| Branche | Ce qu'elle montre |
| --- | --- |
| `demo/button-fix` | Le padding du bouton change : le rapport montre ce seul changement, sur toutes les organisations |
| `demo/accidental-change` | Le pied de page change aussi : la livraison est bloquée |
| `demo/bad-contrast` | Une configuration au contraste trop faible est refusée avant même le build |
| `demo/tenant-only` | Une seule organisation change ses tokens : les captures des autres restent identiques |

## 6. Mes choix et mes compromis

- **Moins de liberté, plus de stabilité.** Interdire le CSS sur mesure frustrera parfois une organisation. En échange, il n'existe qu'une version en production, et personne ne prend de retard. Pour compenser, une demande de nouvelle variante a un parcours clair, et chaque nouvelle variante profite à tous.
- **Une application unique plutôt que 100 déploiements.** Cent déploiements avec une version figée par site recréent exactement le problème du défi. Je les ai écartés.
- **Le coût des tests visuels.** 100 organisations × 3 pages, ce sont 300 captures par passage. Je les répartis en groupes parallèles. À 1 000 organisations, je ne testerais à chaque demande de fusion que les pages qui utilisent les composants modifiés (graphe des dépendances), avec un passage complet chaque nuit.
- **Le bon niveau de tolérance.** Une tolérance à zéro pixel donne des faux positifs sur les zones qui changent seules (dates). Je les masque plutôt que d'augmenter la tolérance, pour que le test reste strict partout ailleurs.
- **Ce que je n'ai pas construit** : l'authentification des candidats, une vraie base de données, un éditeur visuel de thème, et les intégrations SAG ou clicSÉQUR. Ce sont des évolutions naturelles, en dehors de la question posée.

## 7. Outils utilisés

- **Next.js 15, React 19, TypeScript strict** : la stack de l'équipe.
- **Zod** : un seul schéma pour valider, typer et documenter les configurations.
- **pnpm + Turborepo + Changesets** : des paquets partagés, des builds en cache et des versions claires.
- **Playwright + axe-core** : tests visuels et d'accessibilité pour chaque organisation.
- **Docker + Azure Container Apps (Bicep)** : l'environnement de l'équipe est 100 % Azure. La production y est déployée, et le script de déploiement offre un mode `dry-run`, pour qu'il se lise sans compte Azure.
- **Agent de code IA (Claude Code)** : je l'ai utilisé pour générer une partie du code à partir de mon cahier des charges, et pour m'aider à rédiger ce README. J'ai relu, testé et ajusté chaque partie. Les choix d'architecture et les compromis ci-dessus sont les miens.

## 8. Lancer le projet

```bash
pnpm install
pnpm dev                 # http://localhost:3000/_preview : les 3 organisations côte à côte
pnpm test:all            # validation, tests unitaires, tests visuels et accessibilité
```

Pour voir un scénario : `git checkout demo/button-fix && pnpm test:visual`, puis ouvrir le rapport dans `playwright-report/`.

---

Cédric Kaze Ngangue · Montréal · [cedric-kaze.vercel.app](https://cedric-kaze.vercel.app) · [github.com/ced08stark](https://github.com/ced08stark)
