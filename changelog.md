# Changelog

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
