# BrokenPast — Subject 666
Survival horror narratif, enquête paranormale et exploration post-apocalyptique.

Le sujet 666, amnésique, sort d'un caisson de stase avec X23-001, compagnon robotique. Il peut libérer les âmes prisonnières : chaque libération restaure un lieu, et desserre ce qui contient l'Enfer.

## Jouer
```sh
npm start        # puis http://localhost:8000/GAME/3d/
```
- **Prologue 3D** : `/GAME/3d/` — ZQSD ou WASD, souris, E pour interagir, Tab pour la tablette, V pour passer de la troisième à la première personne. Toutes les commandes sont dans le menu Pause (P).
- **Dossiers textuels** : `/GAME/prototype/` — quatre enquêtes, sans WebGL.

Aucune installation ni connexion : Three.js est inclus dans le dépôt.

## Développer
| Commande | Effet |
|---|---|
| `npm test` | règles, dossiers, niveaux, prologue terminé par un joueur automatique |
| `npm run playtest` | essai dans Chromium (Playwright requis) |
| `npm run route` | distances, durées et dégâts du chemin critique |

- `GAME/core/` : règles pures, partagées par les deux versions.
- `GAME/3d/level-data.mjs` : plans, objets, objectifs et textes du prologue.
- `GAME/core/cases.mjs` : dossiers d'enquête.
- `GAME_BIBLE/` : commencer par [24_CONCEPT](GAME_BIBLE/24_CONCEPT.md). La bible décrit une ambition ; ce qui existe est dans [ROADMAP/STATUS](ROADMAP/STATUS.md).
