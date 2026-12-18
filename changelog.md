# Changelog

## 1.3.0 - 2026-12-19

- Douze thèmes de dix mots avec leurs métadonnées, dont les nouveaux thèmes Le verger et La musique.
- Cent vingt définitions courtes en français simple, affichées quand un mot est trouvé.
- Carnet de mots persistant, ouvert depuis le menu ou la fin d'une grille, avec Échap et focus restitués.
- Douze illustrations WebP locales 512 x 512 sous 50 Ko, vérifiées par OCR et revue visuelle.
- Validation automatique du contenu et des illustrations dans les tests Vitest.
- Crédits et mention « Graphismes et illustrations générés par IA » mis à jour, tests Playwright du lot 2.

## 1.2.0 - 2026-12-18

- Dix thèmes de dix mots et trois difficultés : Facile 7 x 7 sans diagonale et 3 indices, Moyen 7 x 7 tous les sens et 2 indices, Difficile 8 x 8 et 1 indice.
- Choix du thème et de la difficulté en partie libre, avec une graine différente à chaque partie.
- Indices comptés et désactivés à zéro, message avec la direction et surbrillance de la première lettre.
- Étoiles selon les indices et les erreurs, chrono mesuré par segments de visibilité et révélé seulement à la fin.
- Série des grilles du jour, bande des sept derniers jours, meilleure série et dix trophées.
- Sauvegarde version 2 migrée depuis la version 1, historique de 60 grilles du jour et reprise enrichie.
- Menu enrichi, dialogue de fin avec temps, indices, erreurs et trophées débloqués, styles du choix et mouvement réduit.
- Tests Vitest étendus, 29 tests Playwright et audits axe-core sur le menu, le choix, la partie avec indice et la fin.

## 1.1.0 - 2026-12-18

- Grille du jour comptée une seule fois par date, avec rejeu en entraînement sans statistique.
- Reprise automatique dès le lancement d'une grille, même avant le premier mot trouvé.
- Sélection en deux appuis au doigt, navigation aux flèches, Entrée pour valider et Échap pour annuler.
- Dialogue de fin accessible, piège de focus, fond inerte et Échap vers le menu.
- Mise en page paysage deux colonnes, fenêtres basses défilables jusqu'à 320 x 240 et portrait centré, cases d'au moins 44 px en paysage.
- Audits axe-core sur quatre tailles d'écran et tests Playwright des parcours tactiles, clavier et paysage.
- Retrait de Tailwind inutilisé et message d'erreur propre si une grille ne peut pas être préparée.

## 1.0.0 - 2026-12-15

- Première version complète de Mots à Plumer.
- Dix grilles thématiques déterministes, grille du jour et partie libre.
- Sélection au glisser tactile, au pointeur et au clavier.
- Indice, reprise de la grille en cours, statistiques et réglage du son sauvegardés.
- Tests Vitest et Playwright, CI GitHub Actions.
