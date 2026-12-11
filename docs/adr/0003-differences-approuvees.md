# ADR 0003 · Les différences visuelles doivent être approuvées

- **Statut** : acceptée
- **Date** : 2026-12-10

## Contexte

Avec une seule application, une modification de la bibliothèque atteint toutes les organisations. Il faut prouver,
avant de livrer, qu'aucun site ne change par accident, y compris chez une organisation très personnalisée.

## Décision

Chaque organisation est photographiée, et toute différence fait échouer la CI tant qu'elle n'est pas approuvée.

- **Captures par organisation, par page clé et par région.** Pour chaque organisation : accueil FR, offres FR, accueil EN ;
  pour chaque page : en-tête, contenu principal et pied de page, capturés séparément. Un bouton plus grand décale tout
  ce qui le suit ; capturer la page entière rendrait ce décalage indiscernable d'un vrai changement du pied de page.
  Par région, le rapport montre directement **où** le changement a eu lieu.
- **Tolérance nulle** (`maxDiffPixels: 0`). Les zones qui changent seules (dates de publication) sont masquées
  (`data-volatile`) plutôt que de relever la tolérance pour toute la page.
- **Rendu stable** : les hauteurs de ligne donnent des pixels entiers, pour qu'une région ne change pas de rendu
  (anticrénelage) quand le contenu au-dessus d'elle grandit.
- **Accessibilité** : axe-core (WCAG 2.1 A et AA) sur les mêmes pages, zéro violation tolérée.
- **Approbation** : le relecteur ouvre le rapport HTML, vérifie que seules les régions attendues changent, puis met à jour
  les références dans la même demande de fusion (workflow « update-snapshots », sur Linux). Les PNG modifiés sont relus comme du code.
- Les 3 organisations réelles sont testées à chaque commit ; les 100 générées en 4 groupes parallèles (`--shard`).

## Options écartées

- **Une tolérance en pourcentage** : laisse passer les petits changements accidentels, justement ceux qu'on veut voir.
- **Des tests de composants isolés seulement** : ne montrent pas l'effet d'un composant dans la mise en page d'une organisation.
- **Un service de comparaison externe (Chromatic, Percy)** : efficace, mais une dépendance et des données hors d'Azure.

## Conséquences

- Coût : 103 organisations × 3 pages = 309 pages, 927 captures (environ 2 minutes par groupe en CI).
- Les références dépendent du système (rendu des polices) : elles sont produites sur Linux par la CI, jamais sur un poste.
  En local, Playwright crée celles qui manquent pour le système du développeur.
- À 1 000 organisations : ne tester à chaque demande de fusion que les pages qui utilisent les composants modifiés
  (graphe des dépendances), plus un échantillon représentatif de chaque combinaison de variantes, et un passage complet chaque nuit.
