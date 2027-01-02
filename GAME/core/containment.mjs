import {status} from './restoration.mjs';
// Le paradoxe de BrokenPast rendu mécanique : chaque libération soigne un lieu et affaiblit le monde.
// Le jeu n'en ment jamais au joueur : il montre les deux mesures et laisse X23 constater, sans conclure.
export const stages=Object.freeze([
  {id:'STABLE',below:100.1,threat:1,line:'Stabilité nominale.'},
  {id:'FREMISSEMENT',below:100,threat:1.1,line:'La stabilité a légèrement baissé. Cause inconnue.'},
  {id:'FISSURES',below:70,threat:1.3,line:'La baisse suit vos libérations. Une corrélation n’est pas une cause. Pas encore.'},
  {id:'BRECHE',below:40,threat:1.6,line:'Je ne parviens plus à construire un modèle où ces deux courbes sont indépendantes.'},
  {id:'SEUIL',below:10,threat:2,line:'Il reste très peu de choses entre eux et nous.'}
].map(Object.freeze));
export function containment(world){
  const {integrity,restoration,convergence}=status(world);
  let stage=stages[0];for(const s of stages)if(integrity<s.below)stage=s;
  return {integrity,restoration,convergence,stage:stage.id,threat:stage.threat,line:stage.line};
}
/** Aperçu loyal avant une décision : ce que change cette libération, mesuré par les mêmes règles. */
export function previewRelease(world,id){
  if(!world.souls.includes(id))throw Error('Unknown soul');
  const after={...world,released:[...new Set([...world.released,id])]};
  return {before:containment(world),after:containment(after)};
}
