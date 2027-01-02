# JANUS — Plan directeur
B6 stase : salle 666, contrôle médical, vestiaire, sas. B5 médical : chambre 04, morgue, pharmacie, poste infirmier. B4 robotique : atelier X23, recharge, stockage, banc de diagnostic. B3 recherche : archives ORPHEUS, spectrométrie, salle JANUS. B2 confinement : cellules, observation, sas redondants. B1 sécurité : contrôle, générateurs, escalier d'urgence. B0 surface : hall, parking, belvédère.
Chemin critique B6>B4 (escalier de service)>B5 (BP000)>B3>B2>B1>B0. Les niveaux revisités ouvrent raccourcis et indices optionnels. Les accès alternatifs ne contournent pas les révélations obligatoires.
## Blockout
Couloirs principaux 2,8 m, portes 1,2 m, salles de stase 12x9 m, chambre 04 5x6 m, atelier 9x8 m. Valeurs proposées, à valider avec capsule joueur et navigation X23. Prévoir volumes de streaming par étage, collision distincte par plan, points de récupération sûrs, éclairage de secours et acoustique par pièce.
## Chambre 04
Avant : murs fissurés, lumière instable, brancard renversé. Après : murs intacts, lumière stable, brancard remis en place; effets personnels conservés. Les trois preuves restent consultables. Transition sans déplacement forcé, vérifier capsule avant activation des collisions.
## Validation
Mesurer temps de parcours, visibilité des indices, accessibilité des portes, navigation du robot, reprise sauvegarde, absence de blocage après restauration. Les dimensions ne sont pas un modèle 3D.

## Version jouable
Les sept étages existent dans `GAME/3d/level-data.mjs`, mesurés et testés. Plans, rythme et écarts avec ce document : [26_PROLOGUE_JOUABLE](26_PROLOGUE_JOUABLE.md).
