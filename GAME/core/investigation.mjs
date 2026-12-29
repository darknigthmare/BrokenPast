import {resolve,release} from './restoration.mjs';
export const tutorial={id:'BP000',title:'La dernière garde',clues:['registre','terminal','brancard'],answer:'transfert-confirmé'};
export function beginCase(def){return {id:def.id,found:[],solved:false,attempts:0};}
export function collect(def,state,clue){if(state.id!==def.id||!def.clues.includes(clue))throw Error('Invalid clue');return {...state,found:[...new Set([...state.found,clue])]};}
export function deduce(def,state,answer){if(state.id!==def.id||!def.clues.every(x=>state.found.includes(x)))throw Error('Missing evidence');return {...state,solved:state.solved||answer===def.answer,attempts:state.attempts+1};}
export function freeSoul(def,state,world){if(state.id!==def.id||!state.solved)throw Error('Case not solved');return release(resolve(world,def.id),def.id);}
