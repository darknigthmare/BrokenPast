// Dossiers d'enquête rédigés. Format et méthode : GAME_BIBLE/25_CASE_DESIGN.md.
// clues : identifiants ; clueInfo[id] = {label,text,facts} ; questions : hypothèses à départager,
// chaque mauvaise hypothèse porte une réfutation tirée des preuves ; la dernière question est la conclusion.
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);Object.values(o).forEach(freeze);}return o;};

export const BP000=freeze({
  id:'BP000',title:'La dernière garde',place:'JANUS B5 — Chambre 04',chapter:2,territory:'JANUS',
  spirit:{name:'Mara Venn',role:'technicienne de nuit'},
  hook:'Elle vérifie les sangles d’un lit vide, encore et encore. « Ne partez pas. Il en reste un. »',
  clues:['registre','terminal','brancard','badge'],
  clueInfo:{
    registre:{label:'Registre de garde',text:'Nuit du 14. M. Venn, seule en poste. 03:02 — « Patient ch. 04 confié au convoi C. » Dernière signature : la sienne.',facts:['identite','transfert']},
    terminal:{label:'Terminal d’évacuation',text:'Convoi C : 11 départs, 11 arrivées. Ch. 04 : ARRIVÉ, 03:41. Badge VENN non scanné à la sortie.',facts:['transfert','mort']},
    brancard:{label:'Résonance du brancard',text:'Le métal garde la scène : deux silhouettes poussent le patient vers la lumière. La troisième fait demi-tour pour vérifier les lits. Puis le plafond.',facts:['transfert','mort']},
    badge:{label:'Badge dans la morgue',text:'VENN Mara, technicienne. Tiroir 2. Heure estimée : 03:09. Une main inconnue a écrit : « Elle est retournée compter. »',facts:['identite','mort']}
  },
  facts:{
    identite:'L’esprit est Mara Venn, seule en poste cette nuit-là.',
    transfert:'Le patient de la chambre 04 a quitté JANUS vivant.',
    mort:'Mara est morte en revenant vérifier les lits.'
  },
  questions:[
    {id:'qui',prompt:'Qui compte encore les lits ?',facts:['identite'],answer:'mara',options:[
      {id:'mara',text:'Mara Venn, la technicienne de garde'},
      {id:'patient',text:'Le patient de la chambre 04',rebuttal:'Le registre est signé par celle qui surveille, pas par celui qu’on transporte.'},
      {id:'medecin',text:'Un médecin du programme',rebuttal:'Aucun médecin n’était en poste : Mara était seule.'}]},
    {id:'patient',prompt:'Qu’est devenu le patient ?',facts:['transfert'],answer:'sauf',options:[
      {id:'enferme',text:'Il est toujours enfermé ici',rebuttal:'Le convoi C l’emmène à 03:02. Le lit est vide parce qu’il est parti.'},
      {id:'perdu',text:'Il s’est perdu pendant l’évacuation',rebuttal:'Le convoi C a perdu zéro passager.'},
      {id:'sauf',text:'Il est sorti vivant avec le convoi C'}]},
    {id:'conclusion',prompt:'Que faut-il dire à Mara ?',facts:['transfert','mort'],answer:'transfert-confirmé',options:[
      {id:'attendre',text:'« Continuez, les secours arrivent. »',rebuttal:'Elle se remet à compter. Ce mensonge la garde ici.'},
      {id:'faute',text:'« Vous avez abandonné votre poste. »',rebuttal:'Les sangles claquent. Tout prouve l’inverse : elle est revenue.'},
      {id:'transfert-confirmé',text:'« Il est arrivé. Vous êtes la seule à être restée. »'}]}
  ],
  answer:'transfert-confirmé',canKeep:false,
  release:{text:'« Onze départs, onze arrivées. » Elle pose son stylo. « Alors ma garde est finie. »',
    x23:'La pièce est intacte. Pourtant, mes mesures de stabilité ont diminué. Je conserve les deux résultats.',
    effects:{PELERINS:5,CONSERVATEURS:-5}}
});

export const BP001=freeze({
  id:'BP001',title:'Dernière sonnerie',place:'Quartiers silencieux — École Jean-Macé',chapter:4,territory:'QUARTIERS',
  spirit:{name:'La classe de M. Aubin',role:'dix-neuf élèves et leur instituteur'},
  hook:'Derrière la porte, une classe récite la même phrase. Personne ne se lève : la cloche n’a pas sonné.',
  clues:['registre','horloge','annonce','dessins'],
  clueInfo:{
    registre:{label:'Cahier d’appel',text:'19 présents. En marge, d’une écriture pressée : « Personne ne sort avant la cloche. Ils ont moins peur assis. »',facts:['consigne','presents']},
    horloge:{label:'Horloge du préau',text:'Arrêtée à 16:24. La sonnerie était réglée pour 16:30. Le courant a été coupé entre les deux.',facts:['cloche']},
    annonce:{label:'Bande du secrétariat',text:'« … le car ne viendra plus. Monsieur Aubin, gardez-les en classe, le courant vient de… » Fin de bande.',facts:['cloche','consigne']},
    dessins:{label:'Dessins au mur',text:'Dix-neuf bonshommes et un grand se tiennent par la main. Au dos : « Maître a dit qu’on partait tous ensemble. »',facts:['presents']}
  },
  facts:{consigne:'Le maître leur a demandé d’attendre la cloche pour les rassurer.',cloche:'La sonnerie de 16:30 n’a jamais retenti.',presents:'Ils sont vingt, et veulent partir ensemble.'},
  questions:[
    {id:'qui',prompt:'Combien sont-ils à attendre ?',facts:['presents'],answer:'vingt',options:[
      {id:'un',text:'Un seul enfant, resté en arrière',rebuttal:'L’appel compte dix-neuf présents, aucun absent.'},
      {id:'vingt',text:'Vingt : la classe et son maître'},
      {id:'aucun',text:'Personne, c’est un enregistrement',rebuttal:'Un enregistrement ne répond pas quand on entre. Eux se taisent.'}]},
    {id:'conclusion',prompt:'Comment leur permettre de partir ?',facts:['consigne','cloche'],answer:'sonner',options:[
      {id:'ordonner',text:'Leur ordonner de sortir',rebuttal:'Dix-neuf regards se tournent vers le maître. Il secoue la tête : pas avant la cloche.'},
      {id:'separer',text:'Guider les enfants sans leur maître',rebuttal:'Ils ont promis de partir tous ensemble.'},
      {id:'sonner',text:'Faire sonner la cloche de 16:30'}]}
  ],
  answer:'sonner',canKeep:true,
  release:{text:'La cloche sonne avec des années de retard. Vingt chaises raclent le sol. Quelqu’un rit.',x23:'L’école est habitable. La rue voisine, en revanche, ne l’est plus tout à fait.',effects:{PELERINS:10,VEILLEURS:5,CONSERVATEURS:-10}},
  keep:{text:'Vous refermez doucement. La leçon reprend. M. Aubin vous a vu ; il a compris que vous saviez.',x23:'Ils semblent calmes. Je ne sais pas si calme est le mot juste.',effects:{CONSERVATEURS:10,PELERINS:-5}}
});

export const BP002=freeze({
  id:'BP002',title:'Chambre 309',place:'District médical — Hôpital Sainte-Odile',chapter:7,territory:'MEDICAL',
  spirit:{name:'Patient 309',role:'homme sans nom, admis sous X'},
  hook:'« Mon médecin passe demain. » Il le dit au même plafond depuis douze ans.',
  clues:['dossier','bracelet','dictaphone','tiroir'],
  clueInfo:{
    dossier:{label:'Dossier médical',text:'Admis sous X. Décès constaté à 05:50. Ligne suivante, autre encre : « Avertir la fille ? Pas de nom. »',facts:['deces','fille']},
    bracelet:{label:'Bracelet d’admission',text:'Sous le X, un prénom gravé à l’ongle : ÉLIAS.',facts:['nom']},
    dictaphone:{label:'Dictaphone',text:'« Elle s’appelle Nour. Si je ne me réveille pas, dites-lui qu’Élias a essayé de rentrer. »',facts:['nom','fille']},
    tiroir:{label:'Tiroir des effets',text:'Montre arrêtée à 05:50. Un billet de train pour deux, jamais composté, au nom de Nour.',facts:['deces','fille']}
  },
  facts:{nom:'Le patient s’appelle Élias.',deces:'Il est mort à 05:50, avant la visite.',fille:'Il rentrait retrouver sa fille, Nour.'},
  questions:[
    {id:'nom',prompt:'Quel nom lui rendre ?',facts:['nom'],answer:'elias',options:[
      {id:'x',text:'« X », comme au dossier',rebuttal:'Il détourne la tête. Ce n’est pas un nom, c’est une case vide.'},
      {id:'nour',text:'Nour',rebuttal:'Il sourit enfin, mais regarde la porte : il attend quelqu’un de ce nom.'},
      {id:'elias',text:'Élias'}]},
    {id:'conclusion',prompt:'Pourquoi ne part-il pas ?',facts:['deces','fille'],answer:'promesse',options:[
      {id:'peur',text:'Il refuse de mourir',rebuttal:'Il ignore être mort. On ne refuse pas ce qu’on ignore.'},
      {id:'promesse',text:'Il attend de pouvoir rentrer chez Nour'},
      {id:'soin',text:'Il attend un traitement',rebuttal:'La visite n’est qu’une étape. Sa valise est déjà faite.'}]}
  ],
  answer:'promesse',canKeep:true,
  release:{text:'« Élias », répète-t-il, comme on retrouve ses clés. Le lit est fait quand vous vous retournez.',x23:'J’ai enregistré son prénom. Il me semblait incorrect de le laisser sous X.',effects:{PELERINS:10,CONSERVATEURS:-10}},
  keep:{text:'Il demande si vous repasserez. Vous répondez oui. C’est la seule partie dont vous êtes sûr.',x23:'Je peux créer un rappel. Pour la visite.',effects:{CONSERVATEURS:10,PELERINS:-5}}
});

export const BP004=freeze({
  id:'BP004',title:'Quelqu’un à l’étage',place:'Quartiers silencieux — 12, rue des Tilleuls',chapter:4,territory:'QUARTIERS',
  spirit:{name:'Inès Caron',role:'mère de famille'},
  hook:'Deux voix identiques vous appellent. L’une vient de l’étage, l’autre du placard sous l’escalier.',
  clues:['photos','voix','empreintes','verrou'],
  clueInfo:{
    photos:{label:'Photos du couloir',text:'Inès, deux enfants. Sur chaque cliché elle porte un appareil auditif à gauche.',facts:['ines']},
    voix:{label:'Comparaison des voix',text:'X23 superpose les voix. Celle du placard répond à côté quand on lui parle à gauche. Celle de l’étage imite aussi vos pas.',facts:['ines','imitateur']},
    empreintes:{label:'Empreintes spectrales',text:'Sur les marches, des pas qui montent. Aucun qui descend. Ils ont sept orteils.',facts:['imitateur','piege']},
    verrou:{label:'Verrou du placard',text:'Fermé de l’intérieur. Gravé dans le bois : « Il prend ma voix. N’allez pas en haut. »',facts:['ines','piege']}
  },
  facts:{ines:'La vraie Inès se cache sous l’escalier.',imitateur:'À l’étage, quelque chose copie les voix.',piege:'L’imitateur attire les visiteurs vers le haut.'},
  questions:[
    {id:'ou',prompt:'Où est Inès ?',facts:['ines'],answer:'placard',options:[
      {id:'etage',text:'À l’étage',rebuttal:'La voix de l’étage entend parfaitement des deux côtés. Pas Inès.'},
      {id:'placard',text:'Dans le placard sous l’escalier'},
      {id:'absente',text:'Nulle part, les deux voix mentent',rebuttal:'L’une des deux vous met en garde. Un piège ne prévient pas.'}]},
    {id:'conclusion',prompt:'Comment la délivrer ?',facts:['imitateur','piege'],answer:'taire',options:[
      {id:'monter',text:'Monter affronter l’imitateur',rebuttal:'L’escalier s’allonge sous vos pas. C’est exactement ce qu’il veut.'},
      {id:'taire',text:'Cesser de lui répondre, et ne parler qu’à elle'},
      {id:'crier',text:'Appeler Inès plus fort',rebuttal:'Deux voix répondent, parfaitement synchronisées. Vous venez de lui donner la vôtre.'}]}
  ],
  answer:'taire',canKeep:true,
  release:{text:'Sans réponse, la voix de l’étage s’éteint mot après mot. Le verrou tourne. « C’est fini ? » Oui.',x23:'L’imitateur est parti. Je préfère le mot « parti » à « détruit ». Je n’ai pas de preuve pour détruit.',effects:{PELERINS:5,VEILLEURS:10,CONSERVATEURS:-10}},
  keep:{text:'Elle garde le verrou tiré, et sa main posée dessus. Tant qu’elle le tient, rien ne descend.',x23:'Elle retient quelque chose. Je ne l’avais pas mesuré jusqu’ici.',effects:{CONSERVATEURS:15,VEILLEURS:5}}
});

export const cases=Object.freeze({BP000,BP001,BP002,BP004});
export function getCase(id){if(!Object.hasOwn(cases,id))throw Error('Unknown case');return cases[id];}
