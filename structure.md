# Structure de Mots à Plumer

```text
mots-a-plumer-game-development/
├── e2e/
│   ├── a11y.spec.ts                 # audits axe-core, dialogue et clavier
│   ├── helpers.ts                   # sélection, glisser et suivi des erreurs
│   └── mots-a-plumer.spec.ts        # parcours, grille du jour, reprise, mises en page
├── public/
│   ├── apple-touch-icon.png         # icône Apple 180 x 180
│   ├── favicon.png                  # favicon 32 x 32
│   ├── icon.webp                    # icône menu 128 x 128
│   └── og-image.png                 # image Open Graph 1200 x 630
├── src/
│   ├── App.tsx                      # écrans, sélection au doigt et au clavier, sauvegarde
│   ├── game/
│   │   ├── audio.ts                 # sons synthétisés en Web Audio
│   │   ├── grid.ts                  # thèmes, générateur déterministe et tracés
│   │   ├── grid.test.ts             # tests Vitest des grilles
│   │   ├── save.ts                  # sauvegarde locale versionnée (dailyDone, startedAt)
│   │   └── save.test.ts             # tests Vitest de la sauvegarde
│   ├── game.css                     # styles du menu, de la grille et du paysage
│   └── main.tsx                     # point d'entrée
├── index.html                       # SEO complet et icônes
├── package.json
├── playwright.config.ts
├── vite.config.ts
└── vitest.config.mts
```
