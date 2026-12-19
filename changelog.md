# Changelog

## 1.6.0 - 2026-12-19

- Fenêtre Aide depuis le menu et l'écran de jeu : règles, gestes, étoiles et indices, grille du jour et série, carnet de mots, raccourcis clavier, crédits, licence et galerie des douze thèmes. Piège de focus, fermeture par Échap et focus rendu au déclencheur.
- Réglages enrichis : interrupteur « Afficher le chrono », désactivé par défaut, chrono `m:ss` en jeu tant que la grille n'est pas terminée, et réinitialisation des statistiques en deux confirmations explicites, annoncée par une zone `aria-live`, sans toucher aux réglages ni à la date de la grille du jour.
- Écran Statistiques depuis le menu : six compteurs, semaine et série, progression par thème avec meilleurs temps par difficulté, accès au carnet de mots et dix trophées avec avancement `N / cible` et barres de progression. Focus initial sur Retour et Échap vers le menu.
- Raccourcis clavier complétés dans la grille : flèches bornées aux bordures, Entrée ou Espace pour sélectionner la case, H pour demander un indice, Échap pour annuler la sélection en cours ou fermer un dialogue. Tous listés dans l'aide.
- Accessibilité consolidée : audits axe-core sur 320 x 568, 390 x 844, 844 x 390 et 1440 x 900 pour tous les écrans et dialogues, noms accessibles, états `aria-pressed` doublés d'un texte visible, cibles de 44 px, focus visible, zoom et texte à 200 %, espacement WCAG 1.4.12, mouvement réduit.
- Vignettes légères 192 x 192 dans `public/themes/thumbs/` et chargement différé sur les listes : Lighthouse mobile 13.9.1 sur le menu 97 en performance, 100 en accessibilité, bonnes pratiques et SEO (LCP 2,16 s, CLS 0) ; écran de jeu 95 / 100 / 100 / 100 (LCP 2,46 s, CLS 0) ; carnet de mots 95 / 100 / 100 / 100 (LCP 2,46 s, CLS 0).
- 76 tests Vitest et 66 tests Playwright.

## 1.5.0 - 2026-12-19

- Moteur audio réécrit sur un seul contexte Web Audio créé au premier geste, avec effets synthétisés pour le clic, la sélection d'une case, le glissement, un mot déjà trouvé, l'erreur, l'indice, la victoire et la grille suivante.
- Quatre ambiances locales en boucle (campagne, maison, mer, pluie) dans `public/audio/`, MP3 96 kbps de 21 secondes, chargées à la demande selon le thème, fondu de 400 ms au changement.
- Fenêtre Réglages depuis le menu et l'écran de jeu : interrupteurs Son et Ambiance avec état visible, curseur Volume de 0 à 100 % par pas de 5, fermeture par Échap et focus restitué au déclencheur, arrière-plan inerte.
- Réglages audio conservés dans la sauvegarde version 2 (volume 60 par défaut, ambiance activée), sans casser les sauvegardes existantes.
- Ambiance coupée au menu, au carnet et quand l'onglet est masqué, reprise à la visibilité ; aucune requête audio avant le premier geste.
- Crédit audio visible dans le menu, 72 tests Vitest et 50 tests Playwright dont le dialogue Réglages audité par axe-core sur quatre tailles d'écran.

## 1.4.0 - 2026-12-19

- Tracés colorés superposés à la grille pour la sélection et les mots trouvés, avec teinte des cases et pastilles de mots.
- Plumes animées à la découverte d'un mot et pluie de plumes à la fin d'une grille, coupées en mouvement réduit.
- Illustrations des thèmes intégrées au menu, au choix des thèmes, au carnet de mots et au panneau de fin.
- Menu et écran de jeu refondus : carte du jour datée en français, série, ligne de statistiques, en-tête compact et pastilles avec coche.
- Panneau de fin avec partage du résultat par copie presse-papiers et bouton Rejouer pour la grille du jour en entraînement.
- Images de marque renouvelées : image Open Graph 1200 x 630, icône 128 x 128, icône Apple 180 x 180 et favicon 32 x 32.
- Tests Vitest des images de marque et du format de partage, 45 tests Playwright dont les cinq tailles d'écran de la refonte.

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
