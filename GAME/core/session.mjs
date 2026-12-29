import {createWorld} from './restoration.mjs';
import {tutorial,beginCase,collect,deduce,freeSoul} from './investigation.mjs';
import {createCompanion,tick} from './companion.mjs';
import {createTerritory,territoryStatus} from './territory.mjs';
import {createSurvivor,advanceSurvival} from './survival.mjs';
import {createInventory,add,remove,weight} from './inventory.mjs';
import {createClock,advanceClock} from './weather.mjs';
import {createMemory,unlockMemory} from './memory.mjs';
import {createReality,unlock,transition} from './reality.mjs';
import {createDirector,stepDirector} from './horror.mjs';
import {createCreature,perceive} from './perception.mjs';
import {createCommunity} from './factions.mjs';
import {createReputation,applyEvent} from './reputation.mjs';
import {createWallet} from './economy.mjs';
import {availableTopics} from './dialogue.mjs';
export function createSession(){return {schema:1,chapter:1,world:createWorld(['BP000','BP001']),case:beginCase(tutorial),robot:createCompanion(),territory:createTerritory('JANUS',[{id:'BP000',weight:1}]),survivor:createSurvivor(),inventory:add(createInventory(),{id:'water',mass:1}),clock:createClock(),memory:createMemory(),reality:createReality(),director:createDirector(),creature:createCreature(),community:createCommunity('REFUGE',0),reputation:createReputation(),wallet:createWallet(0)};}
export function dispatch(s,event){switch(event.type){
case 'CLUE':return {...s,case:collect(tutorial,s.case,event.id)};
case 'DEDUCE':return {...s,case:deduce(tutorial,s.case,event.answer)};
case 'RELEASE':{if(s.world.released.includes(tutorial.id))return s;return {...s,world:freeSoul(tutorial,s.case,s.world),memory:unlockMemory(s.memory,'M01',s.chapter),reality:unlock(s.reality,'SPECTRAL'),reputation:applyEvent(s.reputation,{id:'BP000-release',effects:{PELERINS:5,CONSERVATEURS:-5}})};}
case 'TICK':{const minutes=event.minutes;if(!Number.isSafeInteger(minutes)||minutes<0||minutes>60)throw Error('Invalid tick');const safe=event.safe===true,danger=event.danger===true;const robot=tick(s.robot,{seconds:minutes*60,safe,danger,dialogue:event.dialogue===true});const director=stepDirector(s.director,{seconds:minutes*60,safe,danger,stress:robot.stress/100,darkness:event.darkness??0,isolation:event.isolation??0});return {...s,clock:advanceClock(s.clock,minutes),robot,director:director.state,survivor:advanceSurvival({...s.survivor,load:weight(s.inventory)},{minutes,effort:event.effort??0,rest:safe&&!danger}),lastHorrorEvent:director.event};}
case 'SENSE':return {...s,creature:perceive(s.creature,event.input)};
case 'SHIFT':return {...s,reality:transition(s.reality,event.layer,{clearance:event.clearance===true})};
case 'DRINK':return {...s,inventory:remove(s.inventory,'water'),survivor:{...s.survivor,hydration:Math.min(100,s.survivor.hydration+25)}};
default:throw Error('Unknown event');}}
export function sessionView(s){return {territory:territoryStatus(s.territory,s.world),topics:availableTopics(s.chapter,s.robot.trust),mass:weight(s.inventory)};}
