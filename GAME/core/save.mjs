import {cases} from './cases.mjs';
import {layers} from './reality.mjs';
import {memories} from './memory.mjs';
import {beginCase} from './investigation.mjs';
export const SAVE_SCHEMA=2;
export function encodeSave(state){return JSON.stringify({schema:SAVE_SCHEMA,state});}
const pct=n=>Number.isFinite(n)&&n>=0&&n<=100;
const ids=(list,allowed)=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(x=>typeof x==='string'&&(!allowed||allowed.includes(x)));
function validateWorld(w){
  if(!w||!Array.isArray(w.souls)||!w.souls.length||new Set(w.souls).size!==w.souls.length||w.souls.some(x=>typeof x!=='string'||!x)||typeof w.guardian!=='boolean'||w.version!==1)throw Error('Invalid world');
  for(const key of ['resolved','released','anchors'])if(!ids(w[key],w.souls))throw Error('Invalid '+key);
  if(w.released.some(x=>!w.resolved.includes(x)))throw Error('Unresolved release');
}
// Chaque domaine présent est contrôlé ; un domaine absent est laissé à l'appelant.
const checks={
  cases:v=>v&&typeof v==='object'&&Object.entries(v).every(([id,c])=>Object.hasOwn(cases,id)&&c?.id===id&&ids(c.found,cases[id].clues)&&typeof c.solved==='boolean'&&Number.isSafeInteger(c.attempts)&&c.attempts>=0&&c.answers&&typeof c.answers==='object'&&Object.entries(c.answers).every(([q,a])=>cases[id].questions.some(x=>x.id===q&&x.options.some(o=>o.id===a)))&&[null,'RELEASED','KEPT'].includes(c.outcome)),
  flags:v=>ids(v),
  chapter:v=>Number.isInteger(v)&&v>=1&&v<=20,
  robot:v=>v&&typeof v.mode==='string'&&pct(v.battery)&&pct(v.stress)&&pct(v.trust),
  survivor:v=>v&&['health','stamina','hydration','food'].every(k=>pct(v[k]))&&Number.isFinite(v.load),
  inventory:v=>v&&Number.isFinite(v.capacity)&&v.capacity>0&&Array.isArray(v.items)&&v.items.every(i=>typeof i.id==='string'&&i.mass>0&&Number.isSafeInteger(i.count)&&i.count>0),
  reality:v=>v&&layers.includes(v.layer)&&ids(v.unlocked,layers)&&v.unlocked.includes(v.layer)&&pct(v.energy),
  memory:v=>v&&ids(v.unlocked,memories)&&ids(v.viewed,v.unlocked),
  clock:v=>v&&Number.isSafeInteger(v.minutes)&&v.minutes>=0,
  director:v=>v&&pct(v.tension)&&Number.isFinite(v.cooldown)&&v.cooldown>=0
};
function migrate1(state){
  const {case:legacy,...rest}=state;
  if(!legacy)return rest;
  const fresh=beginCase(cases.BP000);
  const found=Array.isArray(legacy.found)?legacy.found.filter(x=>cases.BP000.clues.includes(x)):[];
  const released=!!rest.world?.released?.includes('BP000');
  const souls=rest.world?.souls;
  return {...rest,flags:[],world:Array.isArray(souls)?{...rest.world,souls:[...new Set([...souls,...Object.keys(cases)])]}:rest.world,
    cases:{BP000:{...fresh,found,solved:legacy.solved===true,attempts:Number.isSafeInteger(legacy.attempts)?legacy.attempts:0,outcome:released?'RELEASED':null}}};
}
export function decodeSave(raw){
  const data=JSON.parse(raw);
  if(![1,2].includes(data?.schema)||!data.state||typeof data.state!=='object')throw Error('Unsupported save');
  const state=data.schema===1?migrate1(data.state):data.state;
  validateWorld(state.world);
  for(const [key,ok] of Object.entries(checks))if(state[key]!==undefined&&!ok(state[key]))throw Error('Invalid '+key);
  return state;
}
