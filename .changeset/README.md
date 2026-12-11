# Changesets

Toute modification d'un paquet (`@careers/ui`, `@careers/tenant-schema`, `@careers/tenant-registry`)
s'accompagne d'un changeset : `pnpm changeset`.

- **patch** : correction sans effet sur les props (ex. le padding d'un bouton) ;
- **minor** : ajout compatible (ex. une nouvelle variante de bannière, offerte à toutes les organisations) ;
- **major** : changement incompatible des props publiques d'un composant.

La CI refuse une demande de fusion qui modifie un paquet sans changeset. Sur `main`, Changesets ouvre
la demande « Version Packages » qui calcule la version et met à jour `CHANGELOG.md`.
