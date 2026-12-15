# Structure de Mots à Plumer

```text
mots-a-plumer-game-development/
├── e2e/mots-a-plumer.spec.ts        # tests Playwright (grilles, reprise, 320 px)
├── public/
│   ├── apple-touch-icon.png         # icône Apple 180 x 180
│   ├── favicon.png                  # favicon 32 x 32
│   ├── icon.webp                    # icône menu 128 x 128
│   └── og-image.png                 # image Open Graph 1200 x 630
├── src/
│   ├── App.tsx                      # écrans, sélection au doigt et sauvegarde
│   ├── game/
│   │   ├── audio.ts                 # sons synthétisés en Web Audio
│   │   ├── grid.ts                  # thèmes, générateur déterministe et tracés
│   │   ├── grid.test.ts             # tests Vitest des grilles
│   │   ├── save.ts                  # sauvegarde locale versionnée
│   │   └── save.test.ts             # tests Vitest de la sauvegarde
│   ├── game.css                     # styles du menu et de la grille
│   ├── index.css                    # import Tailwind
│   └── main.tsx                     # point d'entrée
├── index.html                       # SEO complet et icônes
├── package.json
├── playwright.config.ts
├── vite.config.ts
└── vitest.config.mts
```
