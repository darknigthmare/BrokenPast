# Prologue 3D
Lancer `npm start` à la racine, ouvrir `/GAME/3d/`. Ajouter `?debug` pour exposer `window.__bp`.

| Fichier | Rôle |
|---|---|
| `level-data.mjs` | contenu éditable : plans, portes, objets, objectifs, répliques |
| `grid.mjs` | collisions, vue, son, chemins |
| `sim.mjs` | simulation complète, sans rendu |
| `world-view.mjs`, `actors-view.mjs`, `textures.mjs` | rendu Three.js r170, entièrement procédural |
| `audio.mjs`, `input.mjs`, `ui.mjs` | son synthétisé, commandes, interface |
| `autoplay.mjs` | joueur automatique pour les tests, jamais chargé par le jeu |

Le rendu ne décide d'aucune règle. Pour modifier un étage : éditer sa carte, puis `npm test`, qui signale tout objet inaccessible ou verrou circulaire.
`vendor/` contient Three.js 0.170.0 (licence MIT jointe).
