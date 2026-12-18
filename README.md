# Mots à Plumer

**La grille qui picore les lettres.**

Joue sur : [games.hylst.fr/mots-a-plumer/](https://games.hylst.fr/mots-a-plumer/)

## Comment jouer

Une grille de sept cases sur sept cache six mots par thème, dans les huit
directions. Glissez du doigt de la première lettre à la dernière pour
tracer un mot, ou touchez le début puis la fin. Au clavier, tabulez jusqu'à
la grille, déplacez-vous avec les flèches, validez avec Entrée et annulez
avec Échap. Chaque grille est déterministe et calculée hors ligne. Le bouton
Indice désigne le début d'un mot encore caché.

- **Grille du jour** : un thème choisi par la date locale. Elle ne compte
  qu'une fois : la rejouer dans la journée lance un entraînement sans
  statistique.
- **Partie libre** : dix grilles thématiques à la suite (potager, poulailler,
  brocante, bord de mer, forêt, cuisine, grenier, montagne, marché, pluie).
- **Reprendre la grille** : retrouve la grille en cours dès son lancement,
  même sans mot trouvé.

La mise en page s'adapte au téléphone en portrait comme en paysage, aux
fenêtres basses jusqu'à 320 x 240 et au grand écran. Le dialogue de fin piège
le focus et Échap ramène au menu.

## Sauvegarde

Les statistiques, le réglage du son, les dates de grille du jour terminées et
la grille en cours (mots trouvés, heure de début) sont conservés localement
dans une sauvegarde versionnée tolérante aux données abîmées.

## Accessibilité

Les commandes sont nommées, la grille se parcourt au clavier avec un seul
arrêt de tabulation et les audits axe-core couvrent le menu, la partie et le
dialogue de fin sur quatre tailles d'écran.

## Commandes

```bash
npm ci
npm run dev
npm run build
npm run typecheck
npm test
npm run test:e2e
```

## Crédits

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés
par IA. Sons synthétisés en Web Audio.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
