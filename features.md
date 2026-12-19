# Fonctionnalités de Mots à Plumer

## Version 1.6.0

- [x] Fenêtre Aide depuis le menu et l'écran de jeu : règles, gestes, étoiles, grille du jour, carnet, raccourcis, crédits et galerie des douze thèmes
- [x] Écran Statistiques depuis le menu : six compteurs, semaine et série, progression par thème, meilleurs temps par difficulté et accès au carnet
- [x] Dix trophées avec barre et texte d'avancement N / cible, état verrouillé ou débloqué non porté par la couleur seule
- [x] Fenêtre Réglages depuis le menu et l'écran de jeu : Son, Ambiance, Volume de 0 à 100 %, Affichage du chrono
- [x] Chrono masqué par défaut, affiché en jeu au format m:ss sur demande, sans changer la mesure ni le résultat
- [x] Réinitialisation des statistiques en deux confirmations, annoncée en aria-live, réglages conservés
- [x] Fermeture des dialogues par Échap et focus restitué au déclencheur, arrière-plan inerte
- [x] Règles audio persistantes dans la sauvegarde version 2, volume 60 par défaut
- [x] Effets synthétisés en Web Audio : sélection, glissement, mot trouvé, déjà trouvé, erreur, indice, victoire, grille suivante
- [x] Quatre ambiances locales en boucle (campagne, maison, mer, pluie) chargées à la demande et fondues sur 400 ms
- [x] Contexte audio créé au premier geste, aucune requête audio avant, coupure quand l'onglet est masqué
- [x] Douze thèmes illustrés de dix mots et trois difficultés : Facile 7 x 7 sans diagonale, Moyen 7 x 7 tous les sens, Difficile 8 x 8
- [x] Tracés colorés sur la grille pour la sélection et les mots trouvés, teinte des cases et pastilles avec coche
- [x] Plumes animées à la découverte et pluie de plumes en fin de grille, respect du mouvement réduit
- [x] Vignettes de thèmes dans le menu, le choix, l'aide, les statistiques, le carnet et le panneau de fin
- [x] Vignettes légères 192 x 192 et chargement différé des listes
- [x] Menu refondu avec carte du jour datée, série et ligne de statistiques, écran de jeu compact
- [x] Panneau de fin avec copie du résultat et bouton Rejouer pour la grille du jour en entraînement
- [x] Images de marque refaites : Open Graph 1200 x 630, icône 128 x 128, icône Apple 180 x 180, favicon 32 x 32
- [x] Cent vingt définitions courtes, affichées à la découverte d'un mot
- [x] Carnet de mots persistant, ouvert depuis le menu, les statistiques ou la fin d'une grille, avec Échap et focus restitués
- [x] Douze illustrations WebP locales 512 x 512, poids maîtrisé et vérification OCR
- [x] Choix du thème et de la difficulté en partie libre, graine différente à chaque partie
- [x] Générateur déterministe à retour arrière, placements dans huit directions ou lignes droites selon la difficulté
- [x] Sélection au glisser du doigt ou de la souris, validation dans les deux sens
- [x] Sélection au toucher en deux appuis, début puis fin
- [x] Grille parcourue au clavier aux flèches bornées, Entrée ou Espace pour sélectionner, H pour l'indice, Échap pour annuler
- [x] Indices comptés, bouton désactivé à zéro, direction annoncée et première lettre surlignée
- [x] Étoiles selon les indices et les erreurs, chrono par segments de visibilité révélé à la fin
- [x] Grille du jour choisie par la date locale, comptée une seule fois, rejeu en entraînement
- [x] Série des grilles du jour, bande des sept derniers jours, meilleure série et dix trophées
- [x] Dialogue de fin nommé avec temps, indices, erreurs et trophées débloqués, carnet de mots, piège de focus et Échap vers le menu
- [x] Reprise de la grille en cours avec difficulté, mots trouvés, indices et temps actif
- [x] Sauvegarde version 2 migrée depuis la version 1, historique de 60 grilles du jour, données abîmées tolérées
- [x] Menu enrichi en portrait et en paysage, cartes de thèmes en deux colonnes au-delà de 480 px, mouvement réduit
- [x] Audits axe-core sur 320 x 568, 390 x 844, 844 x 390 et 1440 x 900 pour tous les écrans et dialogues, noms accessibles, cibles de 44 px, focus visible
- [x] Zoom et texte à 200 % sans débordement, espacement WCAG 1.4.12 et mouvement réduit vérifiés
- [x] Lighthouse mobile : 97 en performance sur le menu, 95 sur le jeu et le carnet, 100 en accessibilité, bonnes pratiques et SEO partout
- [x] Ambiances et effets chargés localement, page statique unique sans PWA ni service worker
- [x] 76 tests Vitest, 66 tests Playwright, CI
- [x] Crédits visibles et mention « Graphismes et illustrations générés par IA »

## Pistes

- [ ] Nouvelles séries de thèmes
- [ ] Mode deux joueurs au tour par tour
- [ ] Vérification sur appareils iOS et Android réels
