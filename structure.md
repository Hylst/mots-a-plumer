# Structure de Mots à Plumer

```text
mots-a-plumer-game-development/
├── e2e/
│   ├── a11y.spec.ts                 # audits axe-core, dialogues, carnet, clavier, zoom et mouvement réduit
│   ├── helpers.ts                   # choix, glisser, placements lus dans le DOM et suivi des erreurs
│   ├── lot2.spec.ts                 # définitions, carnet depuis le menu et la fin de grille
│   ├── lot3.spec.ts                 # tracés, plumes, illustrations, refonte, partage et rejouer
│   ├── lot4.spec.ts                 # réglages audio, persistance, déblocage au geste et ambiances
│   ├── lot5.spec.ts                 # aide, chrono, réinitialisation, statistiques et raccourcis clavier
│   └── mots-a-plumer.spec.ts        # parcours, difficultés, indices, série, migration et mises en page
├── public/
│   ├── audio/                       # quatre ambiances MP3 locales (campagne, maison, mer, pluie)
│   ├── apple-touch-icon.png         # icône Apple 180 x 180
│   ├── favicon.png                  # favicon 32 x 32
│   ├── icon.webp                    # icône menu 128 x 128
│   ├── og-image.png                 # image Open Graph 1200 x 630
│   └── themes/                      # douze illustrations WebP 512 x 512 des thèmes
│       └── thumbs/                  # douze vignettes WebP 192 x 192 pour les affichages compacts
├── src/
│   ├── App.tsx                      # écrans, moteur de partie, chrono, audio, aide, réglages et sauvegarde
│   ├── components/
│   │   ├── EndDialog.tsx            # dialogue de fin, partage, rejouer et piège de focus
│   │   ├── Feathers.tsx             # gerbe de plumes et pluie de fin de grille
│   │   ├── GameScreen.tsx           # en-tête compact, grille, tracés, mots, indices et chrono optionnel
│   │   ├── HelpDialog.tsx           # aide complète, raccourcis, crédits et galerie des thèmes
│   │   ├── MenuScreen.tsx           # accueil refondu, carte du jour, reprise et outils
│   │   ├── Modal.tsx                # cadre de dialogue partagé, piège de focus et Échap
│   │   ├── SettingsDialog.tsx       # réglages Son, Ambiance, Volume, chrono et réinitialisation
│   │   ├── StatsScreen.tsx          # compteurs, semaine, progression par thème et trophées détaillés
│   │   ├── StatsSummary.tsx         # ligne de statistiques et bande des sept jours
│   │   ├── TraceLayer.tsx           # tracés colorés superposés à la grille
│   │   ├── ThemePicker.tsx          # choix du thème et de la difficulté
│   │   ├── TrophyList.tsx           # dix trophées, état et avancement N / cible
│   │   └── WordBookScreen.tsx       # carnet de mots et définitions découvertes
│   ├── game/
│   │   ├── audio.ts                 # moteur Web Audio, effets et ambiances locales
│   │   ├── audio.test.ts            # tests Vitest du moteur audio
│   │   ├── audioFiles.test.ts       # tests Vitest des quatre ambiances MP3
│   │   ├── brandAssets.test.ts      # tests Vitest des dimensions des images de marque
│   │   ├── content.ts               # douze thèmes, métadonnées, cent vingt définitions et URLs
│   │   ├── content.test.ts          # tests Vitest du contenu, des illustrations et des vignettes
│   │   ├── grid.ts                  # difficultés, générateur déterministe et tracés
│   │   ├── grid.test.ts             # tests Vitest des grilles
│   │   ├── progress.ts              # étoiles, série, trophées, avancement et enregistrement
│   │   ├── progress.test.ts         # tests Vitest de la progression
│   │   ├── save.ts                  # sauvegarde locale version 2, migration et réinitialisation
│   │   ├── save.test.ts             # tests Vitest de la sauvegarde
│   │   ├── share.ts                 # texte de partage et copie presse-papiers avec repli
│   │   ├── share.test.ts            # tests Vitest du partage
│   │   ├── trace.ts                 # géométrie et palette des tracés
│   │   └── trace.test.ts            # tests Vitest des tracés
│   ├── game.css                     # styles du menu, des dialogues, des statistiques, du carnet, du choix, de la grille et du paysage
│   ├── main.tsx                     # point d'entrée
│   └── useReducedMotion.ts          # détection du mouvement réduit
├── index.html                       # SEO complet et icônes
├── package.json
├── playwright.config.ts
├── vite.config.ts
└── vitest.config.mts
```
