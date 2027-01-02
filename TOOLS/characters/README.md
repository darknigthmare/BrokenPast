# Fabrique de personnages et de mobilier
Blender en mode script : haute définition → cuisson → GLB dans `GAME/3d/assets/`. Le jeu n'en dépend pas à l'exécution.

```sh
python3 -m venv .venv && .venv/bin/pip install bpy==5.3.1 numpy pillow
git clone --depth 1 https://github.com/makehumancommunity/makehuman
export MAKEHUMAN_DATA=$PWD/makehuman/makehuman/data CHAR_TMP=/tmp/personnages
.venv/bin/python TOOLS/characters/six.py
```
| Script | Sortie |
|---|---|
| `stase.py`, `six.py`, `mara.py`, `flayed.py` | personnages humains (`flayed.py` → `ecorche.glb`) |
| `x23.py` | X23 |
| `props.py a`, `props.py b` | mobilier |
| `surfaces.py` | murs, sol, plafond raccordables (ne demande que numpy et pillow) |
| `lib.py`, `hard.py` | outils communs, non exécutables seuls |

`LOOK=1` rend un aperçu sans cuire ; `DRAFT=1` réduit la qualité ; `REUSE=1` reprend la dernière cuisson sans la recalculer ; `BAKE_SIZE` fixe la taille des textures (2048). Le drapé est mis en cache dans `CHAR_TMP` : effacer `drape_*.npy` après avoir modifié un vêtement.

Seules les données CC0 de MakeHuman sont lues ; aucun code MakeHuman n'est copié ici.
