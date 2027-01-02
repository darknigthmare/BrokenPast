import test from 'node:test';import assert from 'node:assert/strict';
import {cases} from '../GAME/core/cases.mjs';
import {validateCase,beginCase,collect,answerQuestion,openQuestions,keepSoul} from '../GAME/core/investigation.mjs';
import {createSession,dispatch,sessionView,caseState} from '../GAME/core/session.mjs';
import {containment,previewRelease,stages} from '../GAME/core/containment.mjs';
import {createWorld,status} from '../GAME/core/restoration.mjs';
import {encodeSave,decodeSave} from '../GAME/core/save.mjs';
import {createReality,unlock,transition,sustain} from '../GAME/core/reality.mjs';
const solve=(s,id)=>{const d=cases[id];for(const c of d.clues)s=dispatch(s,{type:'CLUE',caseId:id,id:c});for(const q of d.questions)s=dispatch(s,{type:'ANSWER',caseId:id,question:q.id,option:q.answer});return s;};
for(const d of Object.values(cases))test(`${d.id} : dossier recevable`,()=>assert.deepEqual(validateCase(d),[]));
for(const d of Object.values(cases))test(`${d.id} : chaque indice peut manquer sans bloquer`,()=>{
  for(const missing of d.clues){let s=beginCase(d);for(const c of d.clues)if(c!==missing)s=collect(d,s,c);for(const q of d.questions)s=answerQuestion(d,s,q.id,q.answer);assert.ok(s.solved,missing);}
});
test('le validateur détecte une source unique',()=>{const d=structuredClone(cases.BP002);d.clueInfo.bracelet.facts=[];assert.ok(validateCase(d).some(x=>x.includes('nom')));});
test('question fermée tant que les faits manquent',()=>{const d=cases.BP000,s=beginCase(d);assert.equal(openQuestions(d,s).length,0);assert.throws(()=>answerQuestion(d,s,'qui','mara'));});
test('erreur récupérable, vérité acquise conservée',()=>{
  const d=cases.BP000;let s=collect(d,beginCase(d),'registre');s=answerQuestion(d,s,'qui','patient');assert.equal(s.solved,false);
  s=answerQuestion(d,s,'qui','mara');assert.equal(answerQuestion(d,s,'qui','patient').answers.qui,'mara');});
test('maintien : résolu, non restauré, intégrité conservée, réversible',()=>{
  let s=dispatch(solve(createSession(),'BP002'),{type:'KEEP',caseId:'BP002'});
  assert.deepEqual([status(s.world).restoration,status(s.world).integrity],[0,100]);assert.equal(caseState(s,'BP002').outcome,'KEPT');
  s=dispatch(s,{type:'RELEASE',caseId:'BP002'});assert.equal(status(s.world).integrity,75);
  assert.throws(()=>keepSoul(cases.BP002,caseState(s,'BP002'),s.world));});
test('le dossier tutoriel ne propose pas de maintien',()=>assert.throws(()=>dispatch(solve(createSession(),'BP000'),{type:'KEEP'})));
test('paradoxe : restauration et confinement varient en sens inverse',()=>{
  let s=createSession(),prev=containment(s.world);assert.equal(prev.stage,'STABLE');
  for(const id of Object.keys(cases)){const p=previewRelease(s.world,id);s=dispatch(solve(s,id),{type:'RELEASE',caseId:id});const now=sessionView(s).containment;
    assert.ok(now.restoration>prev.restoration&&now.integrity<prev.integrity&&now.threat>=prev.threat);assert.deepEqual(p.after,now);prev=now;}
  assert.equal(prev.stage,'SEUIL');assert.equal(prev.convergence,false);});
test('paliers de confinement ordonnés',()=>{for(let i=1;i<stages.length;i++)assert.ok(stages[i].below<stages[i-1].below&&stages[i].threat>=stages[i-1].threat);});
test('dossiers inconnus et prototypes refusés',()=>{for(const id of ['BP999','constructor'])assert.throws(()=>dispatch(createSession(),{type:'CLUE',caseId:id,id:'x'}));});
test('temps réel : soixante secondes valent une minute',()=>{
  let s=createSession();for(let i=0;i<600;i++)s=dispatch(s,{type:'TICK',seconds:.1});assert.equal(s.clock.minutes,481);assert.ok(s.partialMinute<.01);
  assert.ok(Math.abs(s.robot.stress-dispatch(createSession(),{type:'TICK',minutes:1}).robot.stress)<1e-6);});
test('plan spectral : épuisé, il rend le plan matériel',()=>{const s=transition(unlock(createReality(),'SPECTRAL'),'SPECTRAL',{clearance:true});assert.ok(sustain(s,1).energy<s.energy);assert.equal(sustain(s,999).layer,'MATERIAL');});
test('sauvegarde complète aller-retour',()=>{const s=solve(createSession(),'BP001');assert.deepEqual(decodeSave(encodeSave(s)),JSON.parse(JSON.stringify(s)));});
test('migration du schéma 1',()=>{
  const old={world:{...createWorld(['BP000','BP001']),resolved:['BP000'],released:['BP000']},case:{id:'BP000',found:['registre','terminal'],solved:true,attempts:2}};
  const s=decodeSave(JSON.stringify({schema:1,state:old}));assert.equal(s.case,undefined);assert.equal(s.cases.BP000.outcome,'RELEASED');assert.ok(s.world.souls.includes('BP004'));assert.deepEqual(s.cases.BP000.found,['registre','terminal']);});
test('domaines corrompus refusés',()=>{
  const base=createSession();
  for(const bad of [{robot:{...base.robot,stress:900}},{survivor:{...base.survivor,health:null}},{reality:{...base.reality,layer:'INFERNAL'}},{cases:{BP000:{...base.cases.BP000,found:['faux']}}},{chapter:99}])
    assert.throws(()=>decodeSave(encodeSave({...base,...bad})));});
