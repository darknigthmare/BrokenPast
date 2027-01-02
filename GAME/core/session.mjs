import {createWorld} from './restoration.mjs';
import {beginCase,collect,deduce,answerQuestion,freeSoul,keepSoul} from './investigation.mjs';
import {cases,getCase} from './cases.mjs';
import {containment} from './containment.mjs';
import {createCompanion,tick} from './companion.mjs';
import {createTerritory,territoryStatus} from './territory.mjs';
import {createSurvivor,advanceSurvival} from './survival.mjs';
import {createInventory,add,remove,weight} from './inventory.mjs';
import {createClock,advanceClock} from './weather.mjs';
import {createMemory,unlockMemory} from './memory.mjs';
import {createReality,unlock,transition,recover,sustain} from './reality.mjs';
import {createDirector,stepDirector} from './horror.mjs';
import {createCreature,perceive} from './perception.mjs';
import {createCommunity} from './factions.mjs';
import {createReputation,applyEvent} from './reputation.mjs';
import {createWallet} from './economy.mjs';
import {availableTopics} from './dialogue.mjs';
export function createSession(){
  return {schema:2,chapter:1,flags:[],world:createWorld(Object.keys(cases)),cases:{BP000:beginCase(getCase('BP000'))},
    robot:createCompanion(),territory:createTerritory('JANUS',[{id:'BP000',weight:1}]),survivor:createSurvivor(),
    inventory:add(createInventory(),{id:'water',mass:1}),clock:createClock(),partialMinute:0,memory:createMemory(),reality:createReality(),
    director:createDirector(),creature:createCreature(),community:createCommunity('REFUGE',0),reputation:createReputation(),wallet:createWallet(0)};
}
export const caseState=(s,id='BP000')=>s.cases[id]??beginCase(getCase(id));
const withCase=(s,id,next)=>({...s,cases:{...s.cases,[id]:next}});
/** Temps réel (`seconds`) ou ellipse (`minutes`) : mêmes règles, une seule implémentation. */
function advance(s,event){
  const realtime=event.seconds!==undefined;
  const seconds=realtime?event.seconds:event.minutes*60;
  if(realtime?!Number.isFinite(seconds)||seconds<0||seconds>60:!Number.isSafeInteger(event.minutes)||event.minutes<0||event.minutes>60)throw Error('Invalid tick');
  const safe=event.safe===true,danger=event.danger===true;
  const robot=tick(s.robot,{seconds,safe,danger,dialogue:event.dialogue===true,order:event.order??'FOLLOW'});
  const intensity=Math.min(1,(event.intensity??.6)*containment(s.world).threat);
  const director=stepDirector(s.director,{seconds,safe,danger,stress:robot.stress/100,darkness:event.darkness??0,isolation:event.isolation??0,intensity});
  const elapsed=(s.partialMinute??0)+seconds,whole=Math.floor(elapsed/60+1e-9);
  return {...s,clock:advanceClock(s.clock,whole),partialMinute:Math.max(0,elapsed-whole*60),robot,director:director.state,
    survivor:advanceSurvival({...s.survivor,load:weight(s.inventory)},{minutes:seconds/60,effort:event.effort??0,rest:safe&&!danger}),
    reality:s.reality.layer==='MATERIAL'?recover(s.reality,seconds*1.5):sustain(s.reality,seconds),lastHorrorEvent:director.event};
}
export function dispatch(s,event){
  const id=event.caseId??'BP000';
  switch(event.type){
    case 'CLUE':return withCase(s,id,collect(getCase(id),caseState(s,id),event.id));
    case 'DEDUCE':return withCase(s,id,deduce(getCase(id),caseState(s,id),event.answer));
    case 'ANSWER':return withCase(s,id,answerQuestion(getCase(id),caseState(s,id),event.question,event.option));
    case 'RELEASE':{
      if(s.world.released.includes(id))return s;
      const def=getCase(id),state=caseState(s,id);
      const next={...withCase(s,id,{...state,outcome:'RELEASED'}),world:freeSoul(def,state,s.world),
        reputation:applyEvent(s.reputation,{id:id+'-release',effects:def.release.effects})};
      if(id!=='BP000')return next;
      return {...next,releasedAt:s.clock.minutes,memory:unlockMemory(s.memory,'M01',s.chapter),reality:unlock(s.reality,'SPECTRAL')};
    }
    case 'KEEP':{
      const def=getCase(id),state=caseState(s,id);
      if(state.outcome==='KEPT')return s;
      return {...withCase(s,id,{...state,outcome:'KEPT'}),world:keepSoul(def,state,s.world),
        reputation:applyEvent(s.reputation,{id:id+'-keep',effects:def.keep?.effects??{}})};
    }
    case 'FLAG':{
      if(typeof event.id!=='string'||!event.id)throw Error('Invalid flag');
      return s.flags.includes(event.id)?s:{...s,flags:[...s.flags,event.id]};
    }
    case 'TRUST':{
      if(!Number.isFinite(event.amount)||Math.abs(event.amount)>20)throw Error('Invalid trust');
      return {...s,robot:{...s.robot,trust:Math.max(0,Math.min(100,s.robot.trust+event.amount))}};
    }
    case 'TICK':return advance(s,event);
    case 'SENSE':return {...s,creature:perceive(s.creature,event.input)};
    case 'SHIFT':return {...s,reality:transition(s.reality,event.layer,{clearance:event.clearance===true,cost:event.layer==='MATERIAL'?0:10})};
    case 'DRINK':return {...s,inventory:remove(s.inventory,'water'),survivor:{...s.survivor,hydration:Math.min(100,s.survivor.hydration+25)}};
    default:throw Error('Unknown event');
  }
}
export function sessionView(s){return {territory:territoryStatus(s.territory,s.world),containment:containment(s.world),topics:availableTopics(s.chapter,s.robot.trust),mass:weight(s.inventory)};}
