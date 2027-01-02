import {resolve,release} from './restoration.mjs';
import {BP000} from './cases.mjs';
// Une enquête progresse par FAITS, pas par objets ramassés : un même fait peut venir de plusieurs indices,
// donc aucun indice isolé n'est indispensable (contrat GAME_BIBLE/03 et 25).
export const tutorial=BP000;
export function beginCase(def){return {id:def.id,found:[],answers:{},solved:false,attempts:0,outcome:null};}
export function collect(def,state,clue){
  if(state.id!==def.id||!def.clues.includes(clue))throw Error('Invalid clue');
  return {...state,found:[...new Set([...state.found,clue])]};
}
export function knownFacts(def,state){return [...new Set(state.found.flatMap(id=>def.clueInfo[id].facts))];}
export function hasEvidence(def,state){const known=knownFacts(def,state);return Object.keys(def.facts).every(f=>known.includes(f));}
/** Une question n'est posable que lorsque les faits qui la fondent sont connus. */
export function openQuestions(def,state){
  const known=knownFacts(def,state);
  return def.questions.filter(q=>state.answers[q.id]!==q.answer&&q.facts.every(f=>known.includes(f)));
}
export function answerQuestion(def,state,questionId,optionId){
  if(state.id!==def.id)throw Error('Invalid case');
  const q=def.questions.find(x=>x.id===questionId);
  if(!q||!q.options.some(o=>o.id===optionId))throw Error('Invalid hypothesis');
  const known=knownFacts(def,state);
  if(!q.facts.every(f=>known.includes(f)))throw Error('Missing evidence');
  if(state.answers[q.id]===q.answer)return state; // une vérité établie ne se perd pas
  const answers={...state.answers,[q.id]:optionId};
  return {...state,answers,attempts:state.attempts+1,solved:state.solved||def.questions.every(x=>answers[x.id]===x.answer)};
}
/** Conclusion directe (interface textuelle minimale, tests). */
export function deduce(def,state,answer){
  if(state.id!==def.id||!hasEvidence(def,state))throw Error('Missing evidence');
  return {...state,solved:state.solved||answer===def.answer,attempts:state.attempts+1};
}
export function freeSoul(def,state,world){
  if(state.id!==def.id||!state.solved)throw Error('Case not solved');
  return release(resolve(world,def.id),def.id);
}
/** Maintien éclairé : le dossier est résolu, l'âme reste un ancrage, et la décision demeure réversible. */
export function keepSoul(def,state,world){
  if(state.id!==def.id||!state.solved)throw Error('Case not solved');
  if(!def.canKeep)throw Error('Keeping unavailable');
  if(world.released.includes(def.id))throw Error('Already released');
  return resolve(world,def.id);
}
/** Contrôle de production : renvoie la liste des défauts d'un dossier, vide s'il est recevable. */
export function validateCase(def){
  const issues=[],facts=Object.keys(def.facts);
  for(const id of def.clues)if(!def.clueInfo[id])issues.push(`indice ${id} sans contenu`);
  for(const id of Object.keys(def.clueInfo))if(!def.clues.includes(id))issues.push(`indice ${id} non listé`);
  for(const f of facts){
    const sources=def.clues.filter(id=>def.clueInfo[id]?.facts.includes(f));
    if(sources.length<2)issues.push(`fait ${f} : ${sources.length} source(s), deux attendues`);
    if(!def.questions.some(q=>q.facts.includes(f)))issues.push(`fait ${f} jamais utilisé`);
  }
  for(const id of def.clues)for(const f of def.clueInfo[id]?.facts??[])if(!facts.includes(f))issues.push(`fait ${f} inconnu`);
  for(const q of def.questions){
    if(!q.options.some(o=>o.id===q.answer))issues.push(`question ${q.id} sans bonne réponse`);
    if(q.options.length<3)issues.push(`question ${q.id} : trop peu d'hypothèses`);
    if(q.options.some(o=>o.id!==q.answer&&!o.rebuttal))issues.push(`question ${q.id} : erreur sans explication`);
    if(!q.facts.length||q.facts.some(f=>!facts.includes(f)))issues.push(`question ${q.id} : faits invalides`);
  }
  if(def.questions.at(-1)?.answer!==def.answer)issues.push('conclusion incohérente');
  if(!def.release?.text)issues.push('libération sans conséquence écrite');
  if(def.canKeep&&!def.keep?.text)issues.push('maintien sans conséquence écrite');
  return issues;
}
