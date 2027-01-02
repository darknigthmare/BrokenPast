# Prologue jouable — plans et mesures
Le jeu lit `GAME/3d/level-data.mjs`, qui fait foi ; les plans ci-dessous en sont la copie commentée. Une case vaut 1,4 m, un couloir 2 cases (2,8 m, valeur de 14_JANUS).

## Rythme
| Étage | Le joueur apprend | Tension | Sortie |
|---|---|---|---|
| B6 Stase | regarder, ouvrir, revenir sur ses pas ; courant → console → sas | faible, seul dans le noir | vêtements et sas |
| B4 Robotique | porter un objet d'un lieu à l'autre ; X23 et sa lampe | repos | X23 réactivé |
| B5 Médical | enquêter, formuler une hypothèse, libérer | montée émotionnelle | départ de Mara |
| B3 Recherche | **la règle de l'Écorché derrière une vitre** ; première mesure contradictoire | curiosité inquiète | protocole en trois étapes, capsules |
| B2 Confinement | appliquer la règle sans protection | pic | badge |
| B1 Sécurité | choisir : ascenseur bruyant ou escalier discret | second pic, réglé par le joueur | l'une des deux sorties |
| B0 Surface | respirer, choisir une route | relâchement | belvédère |

Chaque règle est montrée sans danger, puis demandée sous pression. Le repos de B3 précède le pic de B2.

## L'Écorché, règle complète
Il n'a pas d'yeux. Il perçoit le **bruit**, qui contourne les murs et s'étouffe derrière les portes, et le **mouvement** proche.

| Le joueur | Bruit entendu jusqu'à | Mouvement senti jusqu'à |
|---|---|---|
| immobile | rien | rien |
| accroupi | 1,6 m | 3 m |
| marche | 6,4 m | 7 m |
| course | 16 m | 7 m |

- Il n'ouvre pas les portes : fermer derrière soi crée un abri. X23 referme ce qu'il franchit.
- Une capsule crie six secondes et prime sur vos pas si elle est plus forte à son oreille.
- S'arrêter net après une poursuite ne sauve pas avant 2,5 s.
- Poursuite 3,3 m/s, marche 2,4, course 4 mais le souffle s'épuise.
- Une blessure laisse quatre secondes de répit. À zéro, retour au dernier point sûr, sans perte d'objectif.

## Mesures
Joueur automatique omniscient, sans lecture ni hésitation (`npm run route`) :

| Conduite | Trajet | Temps | Santé minimale |
|---|---|---|---|
| prudente (accroupi en zone de menace) | 491–499 m | ~255 s | 100 |
| sans discrétion | 492–499 m | ~210 s | 65 |
| course | 493–501 m | ~162 s | 100 |

À retenir : la discrétion coûte du temps et protège, comme la règle le promet. Deux limites :
- **Durée.** L'objectif de 35–50 min (07_PROLOGUE) n'est pas atteint. Compter textes, recherche et déduction, l'estimation est de 12 à 20 min ; aucun joueur humain n'a été chronométré.
- **Course.** Un joueur qui connaît déjà le plan peut courir sans être touché. Acceptable pour une relecture ; à vérifier avec des débutants.

Pour allonger, ajouter une phase qui change la façon de jouer (crise de stabilité en B5 après la libération, second Écorché à l'écoute différente en B2) plutôt que des couloirs.

## Garanties testées
Aucun verrou circulaire, tout objet atteignable et visable, les deux sorties finissables, dossier soluble avec deux indices, toute porte close explique où chercher, sauvegarde reprise même si une position devient invalide.

## Écarts assumés avec 07 et 14
- Réparation de l'ascenseur remplacée par le choix de B1.
- L'Écorché est en B2 et B1 au lieu de B1 seul, pour séparer l'apprentissage de l'épreuve.
- Mara conserve ses quatre indices, dont le badge de la morgue, ajouté pour la redondance.
- Troisième personne par défaut, première personne avec V. La caméra passe d'elle-même à la première personne dans les conduits et contre un mur ; les règles (bruit, vue, portée) sont identiques dans les deux vues.

## Plans
`#` mur · `.` sol · `W` vitre · `n` passage bas · `1-9` portes · majuscules : interactions · `@` arrivée · `&` arrivée en sens inverse · minuscules : mobilier

### B6 — Stase
```text
########################
#p.p.p.p.#..#....r.#####
#........#..#.C....#####
#........1..2......#####
#p.S@.p..#..#..tt..#####
#........#..#......#####
#p.p.p.p.#..############
##########..#s.ss..#####
#s.s...###..3....V.#####
#......###..#......#####
#.c....5....############
#..J...###..#......#####
#.N..c.###..4...&..E####
#......###..#......#####
########################
```
S Harnais du caisson 666 · C Console du contrôle médical · N Disjoncteur principal · V Casier 666 · J Photo sous une caisse (facultatif) · E Escalier de service

### B4 — Robotique
```text
########################
#m....m#s.s..s##m....m.#
#......#......##.......#
#..X...#..c...##..B....#
#.t..t.#s...Q.##.t..t..#
#......#......##.......#
###1#######2#######3####
D@....................&R
#......................#
####4###################
#......#################
#.L....#################
#....m.#################
########################
```
X Unité X23-001 · Q Cellule d’énergie · L Station de charge · B Banc de diagnostic (facultatif) · D Escalier vers B6 · R Monte-charge vers B5

### B5 — Médical
```text
##########################
#b...b#s..s.s#t....#b...b#
#.....#......#.....#.....#
#.....#.T....#..G..W..M..#
#b...b#s..s.s#.t...#.....#
#.....#......#.....#b..H.#
###1######2#####3#####4###
D@................99.....#
#.................99....&U
###5#######6###########7##
#s....#o.o..o#########...#
#.....#......#########...#
#.K...#o.O.o.#########.E.#
##########################
```
G Registre de garde · T Terminal d’évacuation · H Brancard renversé — résonance · O Tiroir 2 · K Tableau de dérivation · M Mara Venn · D Monte-charge vers B4 · U Ascenseur condamné (facultatif) · E Escalier vers B3

### B3 — Recherche
```text
##########################
#s.s.s.#m....m###........#
#......#......#W........c#
#..O...#..F...#W.........#
#s.s.s.#......#W.........#
#......#m....m###.......c#
###1######2######WWWW#####
D@..................U...&#
#........................#
#####3###########4########
#........####......#######
#..rr....####..A...#######
#.....P..####......#######
#..rr....####c....E#######
##########################
```
O Archives ORPHEUS · F Spectromètre de phase · P Maquette du portail (facultatif) · U Test acoustique · A Capsules sonores · D Escalier vers B5 · E Descente de confinement vers B2

### B2 — Confinement
```text
############################
#...#...#...##..........s..#
#.b.#.b.#.b.##.....t..Y....#
#...#...#...##.............#
##1###2###3######4#####5####
#..........................#
#..........................#
#..#####..#######..#####...#
#..#.c.#..#.c...#..#...#...#
D@.6...#..#...P.7..#.H.8...#
#..#...#..#.c...#..#...#...#
#..#####..#######..#####...#
#..........................#
#........................&.#
#############9##############
############....############
############.L..R###########
############################
```
Y Badge de sécurité · P Trousse médicale (facultatif) · H Empreinte de chaîne (facultatif) · L Poste du gardien (facultatif) · D Escalier vers B3 · R Ascenseur de sécurité vers B1

### B1 — Sécurité
```text
############################
#s....t.#......##g....g.####
#.......#..c...##.......####
#.V.....#....F.##...Z...####
#....s..#c.....##g....g.####
###1#######2######3###4#####
D@........................R#
#..........................#
####5#######...########n####
#......#####...####.......##
#.c..P.#####...####.c..c..##
#......############......E##
############################
```
V Console de sécurité · F Fusible industriel · Z Générateur · P Trousse médicale (facultatif) · D Ascenseur vers B2 · R Ascenseur principal · E Escalier d’urgence

### B0 — Surface
```text
##############################
#......#,,,,,,,,,,,,,,,,,,,,,v
#.t....#,,a,,,,a,,,,,,,,,,,,,v
#......#,,,,,,,,,,,,x,,,,,,,,v
D@.....1,,,,,,,,,,,,,,,,,,,B,v
#......#,,a,,,,x,,,,,,,,,,,,,v
#.s..s.#,,,,,,,,,,,,,,,,,,,,,v
#......#,,,,,a,,,,,,,,x,,,,,,v
#......#,,,,,,,,,,,,,,,,,,T,,v
##############################
```
B Belvédère — choisir une route · T Panneau d’évacuation (facultatif) · D Retour vers JANUS

