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
cours complètent le tout. Le chrono est révélé seulement à la fin, ou suivi en
jeu si l'option « Afficher le chrono » est activée. Douze thèmes illustrés
réunissent cent vingt définitions courtes que le carnet de mots conserve au fil
des parties, avec plumes animées à la découverte et à la fin, coupées si le
mouvement est réduit.

Une fenêtre Aide ouverte depuis le menu ou la partie récapitule les règles, les
gestes, les étoiles et indices, la grille du jour et la série, le carnet, les
raccourcis clavier, les crédits, la licence AGPL-3.0-or-later et les douze
thèmes illustrés. L'écran Statistiques détaille les compteurs, la semaine, la
progression par thème et les dix trophées avec leur avancement `N / cible`.

Le son se règle dans une fenêtre Réglages ouverte depuis le menu ou la partie :
interrupteurs Son et Ambiance, curseur de volume de 0 à 100 %, et
réinitialisation des statistiques en deux confirmations, sans toucher aux
réglages. La fermeture par Échap restitue le focus au déclencheur. Les effets
sont synthétisés en Web Audio et quatre ambiances locales en boucle (campagne,
maison, mer, pluie) accompagnent le thème avec un fondu de 400 ms. Le contexte
audio n'est créé qu'au premier geste et aucune requête audio ne part avant.

## Accessibilité

Les audits axe-core couvrent tous les écrans et dialogues sur quatre tailles
d'écran (320 x 568, 390 x 844, 844 x 390 et 1440 x 900). Les commandes sont
nommées, les cibles principales font au moins 44 px, le focus est visible, la
grille se parcourt au clavier avec les flèches, Entrée ou Espace pour
sélectionner, H pour un indice et Échap pour annuler ou fermer un dialogue. Le
zoom et la taille du texte à 200 %, l'espacement WCAG 1.4.12 et le mouvement
réduit sont vérifiés. Lighthouse mobile mesure 97 en performance sur le menu,
95 sur le jeu et le carnet, et 100 en accessibilité, bonnes pratiques et SEO.

## Crédits

Graphismes et illustrations générés par IA, sous la direction de Geoffroy Streit (Hylst).
Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.

## Stack technique

- React 19 + TypeScript 5.9
- Vite 7 + vite-plugin-singlefile, minification Terser
- Générateur de grilles maison déterministe, Web Audio pour les sons, quatre MP3 locaux pour les ambiances
- Page statique unique sans PWA ni service worker, décision explicite pour garder un build léger et un cache maîtrisé par l'hébergeur
- Sauvegarde locale version 2, migrée depuis la version 1 et défensive
- Vignettes 192 x 192 sous `public/themes/thumbs/` pour les affichages compacts

## Contact

- Email : geoffroy.streit@ik.me
