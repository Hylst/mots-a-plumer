# À propos de Mots à Plumer

**Mots à Plumer** est un jeu de mots mêlés développé par **Geoffroy Streit** (alias **Hylst**), avec l'aide d'une IA.

## Le jeu

Chaque grille cache six ou huit mots d'un thème, placés dans toutes les
directions ou sans diagonale selon la difficulté. Trois niveaux sont
proposés : Facile en 7 x 7, Moyen en 7 x 7 et Difficile en 8 x 8. Le joueur
trace les mots au doigt, à la souris ou au clavier, avec des tracés colorés,
des indices comptés et une direction annoncée. Une grille du jour choisie par la
date, une partie libre à graine variable, des étoiles, une série, dix trophées,
un partage du résultat par copie et une reprise automatique de la grille en
cours complètent le tout. Le chrono est révélé seulement à la fin. Douze thèmes
illustrés réunissent cent vingt définitions courtes que le carnet de mots
conserve au fil des parties, avec plumes animées à la découverte et à la fin,
coupées si le mouvement est réduit.

Le son se règle dans une fenêtre Réglages ouverte depuis le menu ou la partie :
interrupteurs Son et Ambiance, curseur de volume de 0 à 100 %, fermeture par
Échap et focus restitué. Les effets sont synthétisés en Web Audio et quatre
ambiances locales en boucle (campagne, maison, mer, pluie) accompagnent le thème
avec un fondu de 400 ms. Le contexte audio n'est créé qu'au premier geste et
aucune requête audio ne part avant.

## Crédits

Graphismes et illustrations générés par IA, sous la direction de Geoffroy Streit (Hylst).
Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.

## Stack technique

- React 19 + TypeScript 5.9
- Vite 7 + vite-plugin-singlefile
- Générateur de grilles maison déterministe, Web Audio pour les sons, quatre MP3 locaux pour les ambiances
- Page statique unique sans service worker
- Sauvegarde locale version 2, migrée depuis la version 1 et défensive

## Contact

- Email : geoffroy.streit@ik.me
