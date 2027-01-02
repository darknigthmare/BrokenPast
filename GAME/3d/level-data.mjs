// Source éditable du prologue. Une case = 1,4 m (couloir de 2 cases = 2,8 m, cf. GAME_BIBLE/14).
//   #  mur        .  sol        ,  sol extérieur      W  vitre (bloque le corps, pas la vue)
//   n  passage bas (accroupi)   @  arrivée            &  arrivée en sens inverse
//   1-9 portes (doors)          A-Z interactions (nodes)   minuscules : mobilier (props)
export const CELL=1.4;
export const props=Object.freeze({
  p:{model:'pod',tall:false},b:{model:'bed',tall:false},c:{model:'crate',tall:false},s:{model:'shelf',tall:true},t:{model:'desk',tall:false},
  m:{model:'machine',tall:true},r:{model:'rack',tall:true},g:{model:'generator',tall:true},x:{model:'rubble',tall:false},o:{model:'table',tall:false},
  v:{model:'rail',tall:false},a:{model:'car',tall:false}
});
const hhmm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

export const levels=Object.freeze({
B6:{
  name:'B6 — Stase',chapter:1,mood:{fog:.05,ambient:.5,tint:0x9fc4cc},darkness:.6,isolation:.9,
  map:[
    '########################',
    '#p.p.p.p.#..#....r.#####',
    '#........#..#.C....#####',
    '#........1..2......#####',
    '#p.S@.p..#..#..tt..#####',
    '#........#..#......#####',
    '#p.p.p.p.#..############',
    '##########..#s.ss..#####',
    '#s.s...###..3....V.#####',
    '#......###..#......#####',
    '#.c....5....############',
    '#..J...###..#......#####',
    '#.N..c.###..4...&..E####',
    '#......###..#......#####',
    '########################'],
  lights:[{x:4,z:4,c:0x8fd6e0,i:9},{x:10.5,z:4,c:0xff6a4a,i:5,pulse:true},{x:15,z:3,c:0x9fe0c8,i:6},{x:15,z:9,c:0xffd9a0,i:5},{x:4,z:11,c:0xff6a4a,i:5,flicker:true},{x:10.5,z:12,c:0xff6a4a,i:5,pulse:true},{x:16,z:12,c:0xbfe6ff,i:6,needs:'courant_b6'}],
  doors:{1:{label:'Porte de la salle de stase'},2:{label:'Contrôle médical'},3:{label:'Vestiaire'},5:{label:'Annexe technique'},
    4:{label:'Sas de service',needs:['sas_b6'],locked:'Verrou magnétique. Le contrôle médical doit pouvoir le libérer.'}},
  nodes:{
    S:{label:'Harnais du caisson 666',model:'podOpen',sets:['debout'],trigger:'wake',text:'La vitre cède. L’air a un goût de métal. Sur votre poignet : 666. Sur l’horloge du caisson, deux dates se superposent.',again:'Votre caisson. L’intérieur de la vitre est griffé. Ce sont vos ongles.'},
    C:{label:'Console du contrôle médical',model:'console',needs:['courant_b6'],locked:'Écran mort. Un tracé rouge au sol mène du tableau à l’annexe technique, de l’autre côté du couloir.',sets:['sas_b6'],text:'SUJETS 660 À 665 : TRANSFÉRÉS. SUJET 666 : NE PAS RÉVEILLER. Vous libérez le verrou du sas.',again:'« NE PAS RÉVEILLER. » Aucune signature.'},
    N:{label:'Disjoncteur principal',model:'breaker',sets:['courant_b6'],trigger:'power',text:'Le courant revient, étage par étage, comme quelqu’un qui monte un escalier.',again:'Le disjoncteur tient. Pour l’instant.'},
    V:{label:'Casier 666',model:'locker',sets:['vetements'],text:'Une combinaison, des bottes à votre taille, une étiquette cousue. Le nom a été découpé avec soin.',again:'Le casier est vide. Le nom manque toujours.'},
    J:{label:'Photo sous une caisse',model:'paper',optional:true,sets:['photo_enfant'],text:'Une maison, un enfant flou, et derrière lui une silhouette que le photographe n’a pas remarquée.'},
    E:{label:'Escalier de service',model:'stairs',needs:['vetements'],locked:'Les marches sont couvertes de verre. Pas pieds nus. Le vestiaire est au milieu du couloir.',travel:'B4'}
  }},
B4:{
  name:'B4 — Robotique',chapter:2,mood:{fog:.045,ambient:.6,tint:0xb8c4b0},darkness:.45,isolation:.7,
  map:[
    '########################',
    '#m....m#s.s..s##m....m.#',
    '#......#......##.......#',
    '#..X...#..c...##..B....#',
    '#.t..t.#s...Q.##.t..t..#',
    '#......#......##.......#',
    '###1#######2#######3####',
    'D@....................&R',
    '#......................#',
    '####4###################',
    '#......#################',
    '#.L....#################',
    '#....m.#################',
    '########################'],
  lights:[{x:3.5,z:3,c:0xffe2b0,i:8},{x:10.5,z:3,c:0xffb070,i:5,flicker:true},{x:18.5,z:3,c:0x9fd0ff,i:7},{x:5,z:7.5,c:0xbfe6d8,i:6},{x:12,z:7.5,c:0xbfe6d8,i:4,flicker:true},{x:19,z:7.5,c:0xbfe6d8,i:6},{x:3.5,z:11,c:0x8ff0c0,i:6}],
  doors:{1:{label:'Atelier X23'},2:{label:'Stockage'},3:{label:'Banc de diagnostic'},4:{label:'Station de charge'}},
  nodes:{
    X:{label:'Unité X23-001',model:'x23bay',needs:['cellule_chargee'],locked:'Un robot de maintenance, replié comme un animal endormi. Son logement de cellule est vide.',sets:['x23'],trigger:'x23',
      text:'« Votre dossier ne contient aucun nom accessible. Puis-je vous appeler Six ? »',speaker:'X23',again:'Le berceau est vide. Quelqu’un y avait posé une couverture.',
      choices:[{id:'six',label:'« Six. D’accord. »',trust:6,sets:['nom_six'],text:'« Merci. C’est plus court. C’est aussi le premier mot que nous ayons en commun. »'},
        {id:'temps',label:'« Depuis combien de temps suis-je ici ? »',trust:3,sets:['nom_question'],text:'« Mes horloges ne sont pas d’accord. Je préfère ne pas inventer une réponse. »'},
        {id:'silence',label:'(Ne rien dire)',trust:1,sets:['nom_silence'],text:'« Je vais interpréter cela comme un peut-être. »'}]},
    Q:{label:'Cellule d’énergie',model:'cell',sets:['cellule'],trigger:'pickup',text:'Une cellule standard, déchargée. La station de charge est en face, de l’autre côté du couloir.',again:'Le support est vide.'},
    L:{label:'Station de charge',model:'charger',needs:['cellule'],locked:'La station attend une cellule. Le stockage doit en contenir.',sets:['cellule_chargee'],trigger:'power',text:'La cellule se remplit. Le voyant passe du rouge à un vert presque gai.',again:'Station libre.'},
    B:{label:'Banc de diagnostic',model:'console',optional:true,needs:['x23'],locked:'Le banc demande une unité X23 active.',sets:['directive'],trust:4,text:'DIRECTIVE 1 : ACCOMPAGNER. DIRECTIVE 0 : [VERROUILLÉE]. X23 a lu l’écran en même temps que vous. Il ne commente pas.'},
    D:{label:'Escalier vers B6',model:'stairs',travel:'B6',back:true},
    R:{label:'Monte-charge vers B5',model:'lift',needs:['x23'],locked:'La commande a été arrachée. Il faudrait quelqu’un capable de parler à la machine.',travel:'B5'}
  }},
B5:{
  name:'B5 — Médical',chapter:2,mood:{fog:.05,ambient:.5,tint:0xb0d0c4},darkness:.55,isolation:.8,
  chamber:{x0:20,z0:1,x1:24,z1:5,needs:'bp000'},
  map:[
    '##########################',
    '#b...b#s..s.s#t....#b...b#',
    '#.....#......#.....#.....#',
    '#.....#.T....#..G..W..M..#',
    '#b...b#s..s.s#.t...#.....#',
    '#.....#......#.....#b..H.#',
    '###1######2#####3#####4###',
    'D@................99.....#',
    '#.................99....&U',
    '###5#######6###########7##',
    '#s....#o.o..o#########...#',
    '#.....#......#########...#',
    '#.K...#o.O.o.#########.E.#',
    '##########################'],
  lights:[{x:3,z:3,c:0xffc890,i:5,flicker:true},{x:9.5,z:3,c:0x9fe0c8,i:6,needs:'derivation_b5'},{x:16,z:3,c:0xffe0b0,i:6},{x:22.5,z:3,c:0x8fd6ff,i:8,chamber:true},{x:5,z:7.5,c:0xff6a4a,i:5,pulse:true},{x:14,z:7.5,c:0xcfe8dd,i:5},{x:18.5,z:7.5,c:0x9fc8ff,i:10,flicker:true,until:'derivation_b5'},{x:10,z:11,c:0x9fd0ff,i:5}],
  doors:{1:{label:'Salle commune'},2:{label:'Pharmacie'},3:{label:'Poste infirmier'},4:{label:'Chambre 04'},5:{label:'Local électrique'},6:{label:'Morgue'},
    7:{label:'Cage d’escalier',needs:['bp000'],locked:'La poignée est froide. Des dizaines de voix comptent des lits derrière vous. Elle ne vous laissera pas partir sans réponse.'},
    9:{label:'Câble arraché',type:'arc',opens:'derivation_b5',locked:'Le câble fouette l’eau. Le local électrique est en face de la salle commune.'}},
  nodes:{
    G:{label:'Registre de garde',model:'book',clue:'registre'},
    T:{label:'Terminal d’évacuation',model:'console',clue:'terminal',needs:['derivation_b5'],locked:'Pas de courant dans la pharmacie.'},
    H:{label:'Brancard renversé — résonance',model:'gurney',clue:'brancard',trigger:'resonance'},
    O:{label:'Tiroir 2',model:'morgue',clue:'badge'},
    K:{label:'Tableau de dérivation',model:'breaker',sets:['derivation_b5'],trigger:'power',text:'Vous isolez le couloir et basculez le courant vers la pharmacie. Le grésillement s’arrête.',again:'Dérivation : PHARMACIE.'},
    M:{label:'Mara Venn',model:'spirit',spirit:'BP000'},
    D:{label:'Monte-charge vers B4',model:'lift',travel:'B4',back:true},
    U:{label:'Ascenseur condamné',model:'lift',optional:true,text:'Cabine bloquée entre deux étages. Quelqu’un a écrit sur la porte : PRENEZ LES MARCHES, NE COUREZ PAS.'},
    E:{label:'Escalier vers B3',model:'stairs',travel:'B3'}
  }},
B3:{
  name:'B3 — Recherche',chapter:2,mood:{fog:.04,ambient:.6,tint:0xb4b4dc},darkness:.4,isolation:.6,
  creature:{spawn:[21.5,3.5],patrol:[[19.5,2.5],[23.5,2.5],[23.5,5.5],[19.5,5.5]],caged:true},
  map:[
    '##########################',
    '#s.s.s.#m....m###........#',
    '#......#......#W........c#',
    '#..O...#..F...#W.........#',
    '#s.s.s.#......#W.........#',
    '#......#m....m###.......c#',
    '###1######2######WWWW#####',
    'D@..................U...&#',
    '#........................#',
    '#####3###########4########',
    '#........####......#######',
    '#..rr....####..A...#######',
    '#.....P..####......#######',
    '#..rr....####c....E#######',
    '##########################'],
  lights:[{x:3.5,z:3,c:0xffdca8,i:6},{x:10.5,z:3,c:0xa8b0ff,i:8},{x:20.5,z:3.5,c:0xff5a3c,i:9,pulse:true},{x:6,z:7.5,c:0xc8d4ff,i:5},{x:15,z:7.5,c:0xc8d4ff,i:5,flicker:true},{x:4.5,z:11.5,c:0x8fb8ff,i:7},{x:15.5,z:11.5,c:0xffe0b0,i:6}],
  doors:{1:{label:'Archives ORPHEUS'},2:{label:'Spectrométrie'},3:{label:'Salle JANUS'},
    4:{label:'Sas de descente',needs:['archive','mesure','test_acoustique'],locked:'Trois voyants rouges : ARCHIVE CONSULTÉE, MESURE DE PHASE, TEST ACOUSTIQUE. Le protocole ORPHEUS tient encore.'}},
  nodes:{
    O:{label:'Archives ORPHEUS',model:'book',sets:['archive'],text:'2019. « La signature persiste après la mort. Elle n’est pas un écho : elle répond. » La page suivante a été arrachée, puis recollée.'},
    F:{label:'Spectromètre de phase',model:'console',sets:['mesure'],trigger:'x23talk',text:'AVANT 03:09 — stabilité 100. APRÈS — stabilité 75. La courbe plonge à la minute exacte où Mara est partie.',again:'75. La valeur ne remonte pas.'},
    P:{label:'Maquette du portail',model:'console',optional:true,sets:['maquette'],text:'JANUS : deux visages, une seule porte. Sur la maquette, les âmes sont dessinées comme des clous.'},
    U:{label:'Test acoustique',model:'panel',sets:['test_acoustique'],trigger:'paTest',text:'Le haut-parleur de la cellule crie. La chose se jette dessus. Elle n’a pas tourné la tête vers vous : elle n’a pas d’yeux.',again:'Le haut-parleur crie encore. Elle revient encore.'},
    A:{label:'Capsules sonores',model:'pickup',sets:['capsules'],give:{id:'capsule',mass:.3,count:4},trigger:'pickup',text:'Quatre capsules sonores. G pour lancer : elles hurlent six secondes à l’endroit où elles tombent.',again:'La boîte est vide.'},
    D:{label:'Escalier vers B5',model:'stairs',travel:'B5',back:true},
    E:{label:'Descente de confinement vers B2',model:'stairs',needs:['capsules'],locked:'X23 bloque le passage : « La boîte, sur le bureau. Je préférerais que vous ayez de quoi faire du bruit ailleurs. »',travel:'B2'}
  }},
B2:{
  name:'B2 — Confinement',chapter:2,mood:{fog:.075,ambient:.34,tint:0xd09a90},darkness:.85,isolation:1,threat:true,
  creature:{spawn:[24.5,12.5],patrol:[[25.5,12.5],[25.5,5.5],[13.5,5.5],[13.5,12.5],[7.5,12.5],[19.5,12.5]]},
  map:[
    '############################',
    '#...#...#...##..........s..#',
    '#.b.#.b.#.b.##.....t..Y....#',
    '#...#...#...##.............#',
    '##1###2###3######4#####5####',
    '#..........................#',
    '#..........................#',
    '#..#####..#######..#####...#',
    '#..#.c.#..#.c...#..#...#...#',
    'D@.6...#..#...P.7..#.H.8...#',
    '#..#...#..#.c...#..#...#...#',
    '#..#####..#######..#####...#',
    '#..........................#',
    '#........................&.#',
    '#############9##############',
    '############....############',
    '############.L..R###########',
    '############################'],
  lights:[{x:2,z:9,c:0xff6a4a,i:6,pulse:true},{x:8.5,z:9,c:0xff5a3c,i:5,flicker:true},{x:17.5,z:9,c:0xff5a3c,i:5},{x:25,z:9,c:0xff6a4a,i:5,flicker:true},{x:19,z:2.5,c:0x9fe0c8,i:7},{x:13,z:13,c:0xffb080,i:5},{x:14,z:15.5,c:0xbfe6ff,i:6},{x:6,z:2.5,c:0xff3c28,i:4,flicker:true}],
  doors:{1:{label:'Cellule 1'},2:{label:'Cellule 2'},3:{label:'Cellule 3'},4:{label:'Observation ouest'},5:{label:'Observation est'},6:{label:'Local technique A'},7:{label:'Local technique B'},8:{label:'Local technique C'},
    9:{label:'Sas de sécurité',needs:['badge'],locked:'Lecteur de badge. Le poste d’observation domine les cellules, au nord.'}},
  nodes:{
    Y:{label:'Badge de sécurité',model:'pickup',sets:['badge'],trigger:'pickup',text:s=>`Le badge, et le journal des verrous : « Cellules 1 à 3 — OUVERTURE ${hhmm(s.releasedAt??480)}. » C’est l’heure à laquelle Mara est partie.`,again:'Le journal affiche toujours la même heure.'},
    P:{label:'Trousse médicale',model:'pickup',optional:true,sets:['trousse'],heal:50,trigger:'pickup',text:'Compresses, antiseptique. Vous vous soignez en silence.',again:'Vide.'},
    H:{label:'Empreinte de chaîne',model:'echo',optional:true,layer:'SPECTRAL',sets:['echo_b2'],trigger:'resonance',text:'Un homme assis dans le noir, mille fils tendus dans les mains. Il ne les tient pas prisonniers. Il les tient ensemble.'},
    L:{label:'Poste du gardien',model:'console',optional:true,sets:['note_garde'],text:'« Elles n’attaquent pas ce qui se tait. On dirait qu’elles écoutent si quelqu’un est encore là. »'},
    D:{label:'Escalier vers B3',model:'stairs',travel:'B3',back:true},
    R:{label:'Ascenseur de sécurité vers B1',model:'lift',travel:'B1'}
  }},
B1:{
  name:'B1 — Sécurité',chapter:2,mood:{fog:.055,ambient:.45,tint:0xc8c0a8},darkness:.6,isolation:.8,threat:true,
  creature:{spawn:[12.5,10.5],patrol:[[12.5,10.5],[12.5,7.5],[5.5,7.5],[20.5,7.5]],needs:'generateur',delay:7},
  map:[
    '############################',
    '#s....t.#......##g....g.####',
    '#.......#..c...##.......####',
    '#.V.....#....F.##...Z...####',
    '#....s..#c.....##g....g.####',
    '###1#######2######3###4#####',
    'D@........................R#',
    '#..........................#',
    '####5#######...########n####',
    '#......#####...####.......##',
    '#.c..P.#####...####.c..c..##',
    '#......############......E##',
    '############################'],
  lights:[{x:4,z:3,c:0x9fd0ff,i:7},{x:11.5,z:3,c:0xffc890,i:4,flicker:true},{x:20,z:3,c:0xffb070,i:7,needs:'generateur'},{x:5,z:6.5,c:0xff6a4a,i:5,pulse:true},{x:14,z:6.5,c:0xffe2b0,i:5},{x:24,z:6.5,c:0xbfe6ff,i:8,needs:'generateur'},{x:22.5,z:10,c:0xff9a60,i:4,flicker:true},{x:13,z:10,c:0xff3c28,i:3,flicker:true}],
  doors:{1:{label:'Contrôle'},2:{label:'Réserve'},3:{label:'Générateurs ouest'},4:{label:'Générateurs est'},5:{label:'Infirmerie de sécurité'}},
  nodes:{
    V:{label:'Console de sécurité',model:'console',sets:['code_escalier'],trigger:'x23talk',text:'Plan d’évacuation : ascenseur si le générateur tourne — il s’entendra dans tout l’étage. Sinon l’escalier d’urgence, derrière la gaine basse. Code : 0309.',again:'Code : 0309. Mara aussi avait cette heure-là.'},
    F:{label:'Fusible industriel',model:'cell',sets:['fusible'],trigger:'pickup',text:'Un fusible intact dans une boîte de douze. Les onze autres ont fondu la même nuit.',again:'Onze fusibles fondus.'},
    Z:{label:'Générateur',model:'generatorCtl',needs:['fusible'],locked:'Le porte-fusible est vide. La réserve, de l’autre côté du mur, doit en avoir.',sets:['generateur'],trigger:'generator',text:'Le moteur tousse, puis rugit. Au fond du couloir, quelque chose cesse de faire semblant de dormir.',again:'Le générateur tourne.'},
    P:{label:'Trousse médicale',model:'pickup',optional:true,sets:['trousse_b1'],heal:50,trigger:'pickup',text:'Une seconde trousse. Le nom « VENN » est inscrit au feutre.',again:'Vide.'},
    D:{label:'Ascenseur vers B2',model:'lift',travel:'B2',back:true},
    R:{label:'Ascenseur principal',model:'lift',needs:['generateur'],locked:'Sans courant. Un générateur, à deux pas, n’attend que vous — et tout l’étage l’entendra.',sets:['sortie_ascenseur'],travel:'B0'},
    E:{label:'Escalier d’urgence',model:'stairs',needs:['code_escalier'],locked:'Un clavier à quatre chiffres. La console de sécurité doit connaître le code.',sets:['sortie_escalier'],travel:'B0'}
  }},
B0:{
  name:'B0 — Surface',chapter:3,mood:{fog:.016,ambient:1.1,tint:0xd8c8b8,sky:true},darkness:.2,isolation:.5,safe:true,
  map:[
    '##############################',
    '#......#,,,,,,,,,,,,,,,,,,,,,v',
    '#.t....#,,a,,,,a,,,,,,,,,,,,,v',
    '#......#,,,,,,,,,,,,x,,,,,,,,v',
    'D@.....1,,,,,,,,,,,,,,,,,,,B,v',
    '#......#,,a,,,,x,,,,,,,,,,,,,v',
    '#.s..s.#,,,,,,,,,,,,,,,,,,,,,v',
    '#......#,,,,,a,,,,,,,,x,,,,,,v',
    '#......#,,,,,,,,,,,,,,,,,,T,,v',
    '##############################'],
  lights:[{x:3.5,z:4,c:0xbfe6ff,i:6},{x:7.5,z:4,c:0xffe0c0,i:5}],
  doors:{1:{label:'Porte du hall'}},
  nodes:{
    B:{label:'Belvédère — choisir une route',model:'overlook',sets:['route'],trigger:'ending',text:'La ville est encore là, mais elle ne fait plus semblant. Au nord, une école. Au sud, un hôpital. Entre les deux, une fenêtre allumée.',
      choices:[{id:'quartiers',label:'Les Quartiers silencieux : une cloche n’a jamais sonné',sets:['route_quartiers'],text:'« Dix-neuf signatures, et une vingtième qui les entoure. Je note : ils attendent. »'},
        {id:'medical',label:'Le District médical : un homme sans nom',sets:['route_medical'],text:'« Une seule signature. Elle répète une phrase au futur. »'},
        {id:'refuge',label:'La fenêtre allumée : quelqu’un de vivant',sets:['route_refuge'],text:'« Un vivant. Je recommande de frapper avant d’entrer. »'}]},
    T:{label:'Panneau d’évacuation',model:'panel',optional:true,sets:['panneau'],text:'« CONVOI C — REGROUPEMENT ICI. » Onze empreintes de bottes dans le béton frais, puis plus rien.'},
    D:{label:'Retour vers JANUS',model:'lift',travel:'B1',back:true}
  }}
});

/** Objectifs dans l'ordre. `done` est un drapeau ; `hint` est l'aide que X23 donne sur demande. */
export const objectives=Object.freeze([
  {id:'eveil',floor:'B6',done:'debout',text:'Ouvrir le caisson',hint:'Le harnais, devant vous.'},
  {id:'courant',floor:'B6',done:'courant_b6',text:'Rétablir le courant',hint:'L’annexe technique, à l’ouest du couloir, tout au sud.'},
  {id:'sas',floor:'B6',done:'sas_b6',text:'Libérer le sas depuis le contrôle médical',hint:'La console du contrôle médical, face à la salle de stase.'},
  {id:'vetements',floor:'B6',done:'vetements',text:'Trouver de quoi s’habiller',hint:'Le vestiaire, au milieu du couloir.'},
  {id:'cellule',floor:'B4',done:'cellule',text:'Trouver une cellule d’énergie',hint:'Le stockage, à côté de l’atelier.'},
  {id:'charge',floor:'B4',done:'cellule_chargee',text:'Charger la cellule',hint:'La station de charge, en face de l’atelier.'},
  {id:'x23',floor:'B4',done:'x23',text:'Réactiver l’unité X23-001',hint:'L’atelier, à l’ouest.'},
  {id:'derivation',floor:'B5',done:'derivation_b5',text:'Couper l’arc électrique du couloir',hint:'Le local électrique est derrière nous, côté sud.'},
  {id:'mara',floor:'B5',done:'bp000',text:'Comprendre qui compte les lits (Tab : tablette)',hint:'Registre, terminal, brancard, morgue. Deux sources valent mieux qu’une. Ensuite, parlez-lui.'},
  {id:'archive',floor:'B3',done:'archive',text:'Consulter les archives ORPHEUS',hint:'Première porte au nord. Le protocole exige une lecture avant toute mesure.'},
  {id:'mesure',floor:'B3',done:'mesure',text:'Relever la mesure de phase',hint:'La spectrométrie, au nord du couloir.'},
  {id:'acoustique',floor:'B3',done:'test_acoustique',text:'Effectuer le test acoustique',hint:'Le panneau, devant la grande vitre. Elle ne peut pas sortir.'},
  {id:'capsules',floor:'B3',done:'capsules',text:'Prendre les capsules sonores',hint:'Sur le bureau, dans le sas de descente.'},
  {id:'badge',floor:'B2',done:'badge',text:'Trouver un badge sans vous faire entendre',hint:'Le poste d’observation, au nord. Accroupi, vous êtes presque inaudible. Immobile, vous n’existez pas.'},
  {id:'sortie',floor:'B1',done:'b0',text:'Quitter JANUS : ascenseur bruyant ou escalier discret',hint:'Le générateur alimente l’ascenseur, mais il s’entend. La console donne le code de l’escalier.'},
  {id:'route',floor:'B0',done:'route',text:'Atteindre le belvédère',hint:'Droit vers l’est. Prenez votre temps.'}
]);

export const chatter=Object.freeze({
  B4:['J’ai dormi à côté de vous pendant des années, semble-t-il. Nous n’avons pas été présentés.','Vous respirez vite. Je peux marcher plus lentement, si cela aide.'],
  B5:['Je confirme les données. Je ne conclurai pas à votre place.','Elle ne nous voit pas comme des intrus. Elle nous compte.'],
  B3:['Deux courbes qui bougent ensemble. Je déteste quand elles font cela.','Je n’ai pas accès à mes propres archives. C’est une sensation étrange, pour une machine.'],
  B2:['Je passe en mode discret. Mes ventilateurs aussi.','Elle écoute. Parlons plus tard.'],
  B1:['Deux sorties. Aucune n’est mauvaise. L’une est seulement plus polie que l’autre.'],
  B0:['C’est donc cela, dehors. Mes archives promettaient des oiseaux.','Je n’ai pas de modèle pour ce ciel.']
});
