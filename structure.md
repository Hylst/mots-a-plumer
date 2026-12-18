# Structure de Mots à Plumer

```text
mots-a-plumer-game-development/
├── e2e/
│   ├── a11y.spec.ts                 # audits axe-core, dialogue, carnet et clavier
│   ├── helpers.ts                   # choix, glisser, placements lus dans le DOM et suivi des erreurs
│   ├── lot2.spec.ts                 # définitions, carnet depuis le menu et la fin de grille
│   └── mots-a-plumer.spec.ts        # parcours, difficultés, indices, série, migration et mises en page
├── public/
│   ├── apple-touch-icon.png         # icône Apple 180 x 180
│   ├── favicon.png                  # favicon 32 x 32
│   ├── icon.webp                    # icône menu 128 x 128
│   ├── og-image.png                 # image Open Graph 1200 x 630
│   └── themes/                      # douze illustrations WebP 512 x 512 des thèmes
├── src/
│   ├── App.tsx                      # écrans, moteur de partie, chrono et sauvegarde
│   ├── components/
│   │   ├── EndDialog.tsx            # dialogue de fin, carnet et piège de focus
│   │   ├── GameScreen.tsx           # grille, mots, indices et commandes
│   │   ├── MenuScreen.tsx           # accueil enrichi, reprise et carnet
│   │   ├── StatsSummary.tsx         # compteurs, série et bande des sept jours
│   │   ├── ThemePicker.tsx          # choix du thème et de la difficulté
│   │   ├── TrophyList.tsx           # dix trophées et état
│   │   └── WordBookScreen.tsx       # carnet de mots et définitions découvertes
│   ├── game/
│   │   ├── audio.ts                 # sons synthétisés en Web Audio
│   │   ├── content.ts               # douze thèmes, métadonnées et cent vingt définitions
│   │   ├── content.test.ts          # tests Vitest du contenu et des illustrations
│   │   ├── grid.ts                  # difficultés, générateur déterministe et tracés
│   │   ├── grid.test.ts             # tests Vitest des grilles
│   │   ├── progress.ts              # étoiles, série, trophées et enregistrement
│   │   ├── progress.test.ts         # tests Vitest de la progression
│   │   ├── save.ts                  # sauvegarde locale version 2 et migration
│   │   └── save.test.ts             # tests Vitest de la sauvegarde
│   ├── game.css                     # styles du menu, du carnet, du choix, de la grille et du paysage
│   └── main.tsx                     # point d'entrée
├── index.html                       # SEO complet et icônes
├── package.json
├── playwright.config.ts
├── vite.config.ts
└── vitest.config.mts
```
