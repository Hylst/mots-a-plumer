# Mots à Plumer

**La grille qui picore les lettres.**

Joue sur : [games.hylst.fr/mots-a-plumer/](https://games.hylst.fr/mots-a-plumer/)

## Comment jouer

Choisissez un thème et une difficulté, puis tracez les mots cachés du doigt,
à la souris ou au clavier. Trois difficultés sont proposées :

- **Facile** : grille de 7 cases sur 7, 6 mots, sans diagonale, 3 indices.
- **Moyen** : grille de 7 cases sur 7, 6 mots, tous les sens, 2 indices.
- **Difficile** : grille de 8 cases sur 8, 8 mots, tous les sens, 1 indice.

Glissez du doigt de la première lettre à la dernière pour tracer un mot, ou
touchez le début puis la fin. Au clavier, tabulez jusqu'à la grille, déplacez-vous
avec les flèches, validez avec Entrée et annulez avec Échap. Chaque
partie libre tire une graine différente, donc une nouvelle grille. La grille du
jour reste la même pour toute la journée. Tout est calculé hors ligne.

- **Grille du jour** : un thème choisi par la date locale, en difficulté Moyen.
  Elle ne compte qu'une fois : la rejouer dans la journée lance un entraînement
  sans statistique.
- **Partie libre** : choisissez parmi douze thèmes illustrés (potager, poulailler,
  brocante, bord de mer, forêt, cuisine, grenier, montagne, marché, pluie, verger,
  musique) et trois difficultés. La grille suivante enchaîne sur le thème d'après,
  même difficulté, avec une nouvelle graine.
- **Carnet de mots** : chaque mot trouvé affiche sa définition et l'ajoute au
  carnet, ouvert depuis le menu ou la fin d'une grille. Les cent vingt définitions
  restent disponibles d'une partie à l'autre.
- **Reprendre la grille** : retrouve la grille en cours dès son lancement, avec
  ses mots trouvés, ses indices, ses erreurs, sa difficulté et son temps actif,
  même sans mot trouvé.

Le bouton Indice affiche le nombre restant, désigne la première lettre d'un mot
non trouvé et donne sa direction. Il se désactive à zéro. Le temps est mesuré
par segments de visibilité et révélé seulement à la fin, avec les indices
utilisés et les erreurs. Les étoiles suivent le résultat : trois sans indice ni
erreur, deux avec au plus un indice et deux erreurs, une sinon.

## Progression

Le menu affiche les grilles terminées, les mots trouvés, la série de grilles du
jour, la meilleure série, une bande des sept derniers jours et dix trophées.
La série ne compte que les grilles du jour, une seule fois par date ; un rejeu
passe en entraînement et ne modifie aucune statistique. Les trophées suivent
les grilles terminées, les étoiles, les indices, la série, les thèmes, les mots
et les difficultés.

## Sauvegarde

Les statistiques, les trophées, le réglage du son, la progression par thème,
les grilles du jour terminées et la grille en cours (mots trouvés, indices,
erreurs, difficulté, graine, temps actif) sont conservés localement dans une
sauvegarde version 2, tolérante aux données abîmées. Une sauvegarde version 1
est migrée automatiquement. L'historique des grilles du jour garde les 60
dernières dates.

## Accessibilité

Les commandes sont nommées, la grille se parcourt au clavier avec un seul
arrêt de tabulation et les audits axe-core couvrent le menu enrichi, le carnet
de mots, le choix des thèmes et des difficultés, la partie avec un indice
affiché et le dialogue de fin sur quatre tailles d'écran. Le mouvement réduit
est respecté.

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

Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes et
illustrations générés par IA. Sons synthétisés en Web Audio.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
