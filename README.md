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
jusqu'à la grille, déplacez-vous avec les flèches bornées aux bords, validez
avec Entrée ou Espace, demandez un indice avec H et annulez avec Échap. Chaque
partie libre tire une graine différente, donc une nouvelle grille. La grille du
jour reste la même pour toute la journée. Tout est calculé hors ligne. Une gerbe
de plumes accompagne chaque mot trouvé et une pluie de plumes fête la fin de la
grille ; le mouvement réduit coupe ces animations.

- **Grille du jour** : un thème choisi par la date locale, en difficulté Moyen.
  Elle ne compte qu'une fois : la rejouer dans la journée lance un entraînement
  sans statistique.
- **Partie libre** : choisissez parmi douze thèmes illustrés (potager, poulailler,
  brocante, bord de mer, forêt, cuisine, grenier, montagne, marché, pluie, verger,
  musique) et trois difficultés. La grille suivante enchaîne sur le thème d'après,
  même difficulté, avec une nouvelle graine.
- **Carnet de mots** : chaque mot trouvé affiche sa définition et l'ajoute au
  carnet, ouvert depuis le menu, les statistiques ou la fin d'une grille. Les cent
  vingt définitions restent disponibles d'une partie à l'autre. Chaque thème porte
  sa vignette illustrée dans le menu, le choix, l'aide, les statistiques, le carnet
  et le panneau de fin.
- **Fin de grille** : le panneau récapitule les étoiles, le temps, les indices,
  les erreurs et la série. « Copier le résultat » prépare un court texte à
  coller, avec un repli si le presse-papiers est refusé. Sur la grille du jour,
  « Rejouer » relance la même grille en entraînement sans toucher aux
  statistiques.
- **Reprendre la grille** : retrouve la grille en cours dès son lancement, avec
  ses mots trouvés, ses indices, ses erreurs, sa difficulté et son temps actif,
  même sans mot trouvé.
- **Aide** : le bouton « Aide » du menu et de l'écran de jeu ouvre une fenêtre qui
  récapitule les règles, les gestes, les étoiles, les indices, la grille du jour
  et la série, le carnet, les raccourcis clavier, les crédits, la licence et la
  galerie des douze thèmes. Échap ferme la fenêtre et rend le focus au
  déclencheur.
- **Réglages** : le bouton « Réglages » du menu et de l'écran de jeu ouvre une
  fenêtre avec les interrupteurs Son et Ambiance, un curseur de volume de 0 à
  100 % par pas de 5 et l'interrupteur « Afficher le chrono », désactivé par
  défaut. Les réglages sont conservés dans la sauvegarde. Les effets sont
  synthétisés en Web Audio et quatre ambiances locales en boucle (campagne,
  maison, mer, pluie) suivent le thème choisi, avec un fondu de 400 ms. Le
  contexte audio naît au premier geste et rien n'est téléchargé avant.
- **Réinitialisation** : « Réinitialiser les statistiques » demande deux
  confirmations explicites, annonce l'effacement dans une zone `aria-live` et
  remet à zéro grilles, mots, séries, trophées, historique et carnet, sans
  toucher aux réglages ni à la date de la grille du jour.

Le bouton Indice affiche le nombre restant, désigne la première lettre d'un mot
non trouvé et donne sa direction. Il se désactive à zéro. Le temps est mesuré
par segments de visibilité ; quand « Afficher le chrono » est activé, un compteur
`m:ss` suit la partie en cours sans changer la mesure, le résultat ni le partage.
Sinon, le temps reste révélé seulement à la fin, avec les indices utilisés et
les erreurs. Les étoiles suivent le résultat : trois sans indice ni erreur, deux
avec au plus un indice et deux erreurs, une sinon.

## Progression

Le menu présente la date du jour en français, la carte du thème quotidien avec
sa vignette et la série en cours, puis les grilles terminées, les mots trouvés,
la meilleure série, une bande des sept derniers jours et dix trophées. La série
ne compte que les grilles du jour, une seule fois par date ; un rejeu passe en
entraînement et ne modifie aucune statistique. Les trophées suivent les grilles
terminées, les étoiles, les indices, la série, les thèmes, les mots et les
difficultés.

L'écran « Statistiques » détaille six compteurs (grilles terminées, mots
trouvés, série en cours, meilleure série, indices utilisés, erreurs commises),
la semaine et la série, la progression par thème avec le meilleur temps par
difficulté, l'accès au carnet de mots et les dix trophées avec leur avancement
`N / cible` et une barre de progression. Le focus arrive sur « Retour » et Échap
revient au menu.

## Sauvegarde

Les statistiques, les trophées, les réglages (son, ambiance, volume et affichage
du chrono), la progression par thème, les grilles du jour terminées et la grille
en cours (mots trouvés, indices, erreurs, difficulté, graine, temps actif) sont
conservés localement dans une sauvegarde version 2, tolérante aux données
abîmées. Une sauvegarde version 1 est migrée automatiquement. L'historique des
grilles du jour garde les 60 dernières dates. Le jeu est une page statique
unique, sans PWA ni service worker : les ambiances sont quatre MP3 locaux sous
`audio/`, chargés à la demande et jamais mis en cache par un worker.

## Accessibilité

Les commandes sont nommées et les états `aria-pressed` sont doublés d'un texte
visible. Les audits axe-core couvrent, sur 320 x 568, 390 x 844, 844 x 390 et
1440 x 900, le menu, l'aide, les réglages, la confirmation de réinitialisation,
les statistiques, le choix des thèmes, la partie avec indice et chrono affiché,
le carnet et le dialogue de fin. La grille se parcourt au clavier avec un seul
arrêt de tabulation et les flèches restent bornées aux bords. Les dialogues
piègent le focus, se ferment avec Échap et rendent le focus à leur déclencheur.
Les cibles principales atteignent 44 px, le focus est visible, le zoom et la
taille du texte à 200 % restent sans débordement, l'espacement respecte WCAG
1.4.12 et le mouvement réduit est appliqué aux plumes, aux tracés et aux
nouveaux écrans.

Lighthouse mobile 13.9.1 mesure 97 en performance sur le menu, 95 sur l'écran de
jeu et 95 sur le carnet, avec 100 en accessibilité, bonnes pratiques et SEO
partout, un LCP de 2,16 s sur le menu et 2,46 s ailleurs, et un CLS de 0.

Le build tient dans une page unique de moins de 300 Ko (environ 90 Ko compressé),
avec des vignettes 192 x 192 et quatre ambiances locales.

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
