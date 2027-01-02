# Character 3D production contract
X23 prototype: four articulated legs, chassis, face panel, emissive eyes, movement-facing orientation and procedural gait. Primitive meshes only; no IK, obstacle routing or final design approval. Mara: translucent capsule silhouette and head, floating animation. Replace with authored glTF models, PBR materials, skeletal rigs, idle/walk/turn/interact animation clips, LODs and collision proxies. X23 needs recovery from blocked routes and safe distance from player. Mara needs human anatomy, expression, spectral material and release dissolve. Verify browser execution and frame pacing before expanding. Procedural quadruped is a provisional design choice, not final canon.


## État v0.3
Cinq modèles glTF texturés remplacent les silhouettes procédurales. Textures cuites depuis une version haute définition : couleur, relief, occlusion, rugosité, métal.

| Modèle | Fichier | Particularités |
|---|---|---|
| 666, tenue de stase | `stase.glb` | pieds nus, jusqu'au vestiaire |
| 666, tenue de maintenance | `six.glb` | après le vestiaire |
| Mara Venn | `mara.glb` | blouse, matière spectrale, dissolution à la libération |
| Écorché | `ecorche.glb` | mâchoire articulée, posture selon l'état |
| X23-001 | `x23.glb` | pattes à deux segments résolues par cinématique inverse, écran expressif |

Le mobilier (`props_a.glb`, `props_b.glb`) et les matières des murs, sols et plafonds suivent la même chaîne.

- **Animation** : calculée (`GAME/3d/gait.mjs`), appliquée au squelette (`rig.mjs`). Pas de clips capturés, pas d'expressions faciales.
- **Fabrication** : scripts Blender dans `TOOLS/characters/`, reproductibles.
- **Remplacer un modèle** : changer le fichier dans `GAME/3d/assets.mjs`. Un squelette humain doit garder les noms d'os vérifiés par `TESTS/characters.test.mjs`.
- **Manque** : niveaux de détail, clips d'auteur, visage animé, validation du design par l'auteur.

### Provenance
Anatomie, morphologies et poids de squelette : maillage de base MakeHuman, publié en CC0. Vêtements, X23, Écorché, mobilier et matières : créés pour ce dépôt. Aucune image tierce. `GLTFLoader.js` et `BufferGeometryUtils.js` : Three.js 0.170.0, MIT.
