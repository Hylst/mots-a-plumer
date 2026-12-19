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
touchez le début puis la fin. Un tracé coloré suit la sélection et reste sur
les mots trouvés, dont les cases prennent une teinte douce. Au clavier, tabulez
jusqu'à la grille, déplacez-vous avec les flèches, validez avec Entrée et
annulez avec Échap. Chaque partie libre tire une graine différente, donc une
nouvelle grille. La grille du jour reste la même pour toute la journée. Tout est
calculé hors ligne. Une gerbe de plumes accompagne chaque mot trouvé et une
pluie de plumes fête la fin de la grille ; le mouvement réduit coupe ces
animations.

- **Grille du jour** : un thème choisi par la date locale, en difficulté Moyen.
  Elle ne compte qu'une fois : la rejouer dans la journée lance un entraînement
  sans statistique.
- **Partie libre** : choisissez parmi douze thèmes illustrés (potager, poulailler,
  brocante, bord de mer, forêt, cuisine, grenier, montagne, marché, pluie, verger,
  musique) et trois difficultés. La grille suivante enchaîne sur le thème d'après,
  même difficulté, avec une nouvelle graine.
- **Carnet de mots** : chaque mot trouvé affiche sa définition et l'ajoute au
  carnet, ouvert depuis le menu ou la fin d'une grille. Les cent vingt définitions
  restent disponibles d'une partie à l'autre. Chaque thème porte sa vignette
  illustrée dans le menu, le choix, le carnet et le panneau de fin.
- **Fin de grille** : le panneau récapitule les étoiles, le temps, les indices,
  les erreurs et la série. « Copier le résultat » prépare un court texte à
  coller, avec un repli si le presse-papiers est refusé. Sur la grille du jour,
  « Rejouer » relance la même grille en entraînement sans toucher aux
  statistiques.
- **Reprendre la grille** : retrouve la grille en cours dès son lancement, avec
  ses mots trouvés, ses indices, ses erreurs, sa difficulté et son temps actif,
  même sans mot trouvé.
- **Réglages audio** : le bouton « Réglages » du menu et de l'écran de jeu
  ouvre une fenêtre avec les interrupteurs Son et Ambiance et un curseur de
  volume de 0 à 100 % par pas de 5. Les réglages sont conservés dans la
  sauvegarde. Les effets sont synthétisés en Web Audio et quatre ambiances
  locales en boucle (campagne, maison, mer, pluie) suivent le thème choisi,
  avec un fondu de 400 ms. Le contexte audio naît au premier geste et rien
  n'est téléchargé avant.

Le bouton Indice affiche le nombre restant, désigne la première lettre d'un mot
non trouvé et donne sa direction. Il se désactive à zéro. Le temps est mesuré
par segments de visibilité et révélé seulement à la fin, avec les indices
utilisés et les erreurs. Les étoiles suivent le résultat : trois sans indice ni
erreur, deux avec au plus un indice et deux erreurs, une sinon.

## Progression

Le menu présente la date du jour en français, la carte du thème quotidien avec
sa vignette et la série en cours, puis les grilles terminées, les mots trouvés,
la meilleure série, une bande des sept derniers jours et dix trophées.
La série ne compte que les grilles du jour, une seule fois par date ; un rejeu
passe en entraînement et ne modifie aucune statistique. Les trophées suivent
les grilles terminées, les étoiles, les indices, la série, les thèmes, les mots
et les difficultés.

## Sauvegarde

Les statistiques, les trophées, les réglages audio (son, ambiance et volume),
la progression par thème, les grilles du jour terminées et la grille en cours
(mots trouvés, indices, erreurs, difficulté, graine, temps actif) sont
conservés localement dans une sauvegarde version 2, tolérante aux données
abîmées. Une sauvegarde version 1 est migrée automatiquement. L'historique des
grilles du jour garde les 60 dernières dates. Le jeu est une page statique
unique, sans service worker : les ambiances sont quatre MP3 locaux sous
`audio/`, chargés à la demande et jamais mis en cache par un worker.

## Accessibilité

Les commandes sont nommées, la grille se parcourt au clavier avec un seul
arrêt de tabulation et les audits axe-core couvrent le menu enrichi, la
fenêtre Réglages, le carnet de mots, le choix des thèmes et des difficultés, la
partie avec un indice affiché et le dialogue de fin sur quatre tailles
d'écran. Le dialogue Réglages piège le focus, se ferme avec Échap et rend le
focus à son déclencheur. Le mouvement réduit est respecté, y compris pour les
plumes et les tracés.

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
illustrations générés par IA. Sons synthétisés en Web Audio. Ambiances
générées par IA et orchestrées localement.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.
