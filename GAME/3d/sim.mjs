// Simulation complète du prologue, sans rendu ni DOM : jouable par le navigateur ou par un test.
import {createSession,dispatch,caseState} from '../core/session.mjs';
import {getCase} from '../core/cases.mjs';
import {openQuestions} from '../core/investigation.mjs';
import {containment} from '../core/containment.mjs';
import {decodeSave,encodeSave} from '../core/save.mjs';
import {add,remove} from '../core/inventory.mjs';
import {consume} from '../core/survival.mjs';
import {createCreature} from '../core/perception.mjs';
import {levels,objectives,chatter} from './level-data.mjs';
import {canTravel} from './janus-layout.mjs';
import {parseLevel,center,cellOf,dist,walkable,lineOfSight,moveCircle,findPath,soundDistance} from './grid.mjs';

export const TUNING=Object.freeze({
  radius:.32,walk:2.4,sprint:4,crouch:1.2,reach:2.3,
  noise:{still:0,crouch:.1,walk:.4,sprint:1},hearing:16,sight:7,crouchSight:3,
  creature:{PATROL:1,SEARCH:1.3,INVESTIGATE:2.6,CHASE:3.3},contact:.85,damage:35,stun:4,
  capsuleRange:9,capsuleTime:6,robotGap:1.9
});
const sum=s=>s.inventory.items;
export class Sim{
  constructor(save=null){
    this.events=[];this.time=0;this.deaths=0;this.options={intensity:.6};
    this.session=createSession();this.unlocked=['B6'];
    if(save)this.restore(save);else{this.enter('B6');this.checkpoint(false);}
  }
  emit(type,data={}){this.events.push({type,...data});}
  say(text,speaker=null){if(text)this.emit('say',{text:typeof text==='function'?text(this.session):text,speaker});}
  drain(){const e=this.events;this.events=[];return e;}
  has(flag){return flag==='bp000'?this.session.world.released.includes('BP000'):this.session.flags.includes(flag);}
  met(needs=[]){return needs.every(f=>this.has(f));}
  flag(...ids){for(const id of ids)this.session=dispatch(this.session,{type:'FLAG',id});}
  get objective(){return objectives.find(o=>!this.has(o.done))??null;}
  get awake(){return this.has('debout');}
  get spectral(){return this.session.reality.layer==='SPECTRAL';}
  count(id){return sum(this.session).find(i=>i.id===id)?.count??0;}

  enter(floor,{back=false}={}){
    this.floor=floor;this.grid=parseLevel(floor,levels[floor]);
    this.open=new Set(this.grid.doors.filter(d=>d.type==='arc'&&this.has(d.opens)).map(d=>d.id));
    const p=back?this.grid.back:this.grid.spawn;
    this.pos={...p};this.yaw=this.spawnYaw(back);this.crouching=false;this.moving='still';
    this.robot={...p,path:null,moving:false,repath:0};this.noises=[];this.creature=null;this.think=0;this.grace=0;
    const def=this.grid.def;if(!this.unlocked.includes(floor))this.unlocked.push(floor);
    this.session={...this.session,chapter:Math.max(this.session.chapter,def.chapter)};
    if(floor==='B0')this.flag('b0');
    this.spawnTimer=def.creature&&(!def.creature.needs||this.has(def.creature.needs))?0:null;
    if(this.spawnTimer===0)this.spawnCreature();
    this.emit('floor',{floor,name:def.name});
  }
  spawnYaw(back){return this.floor==='B6'&&!back?0:back?Math.PI/2:-Math.PI/2;}
  spawnCreature(){
    const [x,z]=this.grid.def.creature.spawn;this.session={...this.session,creature:createCreature()};
    this.creature={...center(x-.5,z-.5),wp:0,path:null,repath:0,stun:0,moving:false,yaw:0};this.spawnTimer=null;this.emit('creature');
  }
  travel(to){
    const back=levels[this.floor].nodes&&Object.values(levels[this.floor].nodes).some(n=>n.travel===to&&n.back);
    if(!back&&!this.unlocked.includes(to))this.unlocked.push(to);
    if(!canTravel(this.floor,to,this.unlocked))throw Error('Accès verrouillé');
    this.enter(to,{back});this.checkpoint();
  }

  /* ---- Interactions ---- */
  visibleNodes(){return this.grid.nodes.filter(n=>{
    if(n.layer&&(n.layer!==this.session.reality.layer||this.has(n.sets?.[0])))return false;
    if(n.spirit&&this.session.world.released.includes(n.spirit))return false;
    return !(n.model==='pickup'&&this.has(n.sets?.[0]));
  });}
  /** Cible la plus proche du regard, à portée et non masquée. */
  target(){
    const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);let best=null,score=-Infinity;
    const consider=(kind,ref,p)=>{
      const d=dist(this.pos,p);if(d>TUNING.reach)return;
      const dot=d<.7?.56:((p.x-this.pos.x)*fx+(p.z-this.pos.z)*fz)/d;if(dot<.55)return;
      const s=dot*2-d*.35;if(s>score&&this.reachable(p)){score=s;best={kind,ref,label:ref.label,x:p.x,z:p.z};}
    };
    for(const n of this.visibleNodes())consider('node',n,n);
    for(const d of this.grid.doors)for(const c of d.cells)if(!(d.type==='arc'&&this.open.has(d.id)))consider('door',d,center(...c));
    return best;
  }
  reachable(p){ // la case visée peut être opaque (porte, étagère) : on vise son bord
    const d=dist(this.pos,p);if(d<1.1)return true;const t=(d-.95)/d;
    return lineOfSight(this.grid,this.pos,{x:this.pos.x+(p.x-this.pos.x)*t,z:this.pos.z+(p.z-this.pos.z)*t},this.open);
  }
  interact(t=this.target()){
    if(!t)return false;
    if(t.kind==='door')return this.useDoor(t.ref);
    return this.activate(t.ref);
  }
  useDoor(d){
    if(d.type==='arc'){this.say(d.locked);this.emit('sound',{id:'arc'});return false;}
    if(!this.met(d.needs)){this.say(d.locked);this.emit('sound',{id:'locked'});return false;}
    if(this.open.has(d.id)){
      const busy=[this.pos,this.robot,this.creature].filter(Boolean).some(p=>d.cells.some(c=>dist(p,center(...c))<1.05));
      if(busy){this.say('Le passage est occupé.');return false;}
      this.open.delete(d.id);
    }else this.open.add(d.id);
    this.emit('sound',{id:'door',at:center(...d.cells[0])});this.makeNoise(this.pos,this.crouching ? .15:.35,.3);return true;
  }
  activate(n){
    if(n.id!=='S'&&!this.awake&&this.floor==='B6')return false;
    if(!this.met(n.needs)){this.say(n.locked,n.locked?.startsWith('X23')?null:undefined);this.emit('sound',{id:'locked'});return false;}
    if(n.travel){if(n.sets)this.flag(...n.sets);this.emit('sound',{id:n.model==='lift'?'lift':'stairs'});this.travel(n.travel);return true;}
    if(n.spirit){this.emit('spirit',{caseId:n.spirit});return true;}
    if(n.clue){
      const def=getCase('BP000'),known=caseState(this.session).found.includes(n.clue);
      this.session=dispatch(this.session,{type:'CLUE',id:n.clue});
      this.say(def.clueInfo[n.clue].text);this.emit('clue',{id:n.clue,label:def.clueInfo[n.clue].label,fresh:!known});
      if(n.trigger)this.emit('sound',{id:n.trigger});
      if(!known&&openQuestions(def,caseState(this.session)).length)this.emit('deduction');
      return true;
    }
    const again=n.sets&&this.met(n.sets);
    this.say(again&&n.again?n.again:n.text,n.speaker??null);
    if(!again){
      if(n.give)this.session={...this.session,inventory:add(this.session.inventory,{id:n.give.id,mass:n.give.mass},n.give.count)};
      if(n.heal)this.session={...this.session,survivor:consume(this.session.survivor,'health',n.heal)};
      if(n.trust)this.session=dispatch(this.session,{type:'TRUST',amount:n.trust});
      if(n.sets)this.flag(...n.sets);
      if(n.trigger)this.emit('sound',{id:n.trigger});
      for(const d of this.grid.doors)if(d.type==='arc'&&this.has(d.opens))this.open.add(d.id);
      if(n.choices)this.emit('choices',{node:n.id,choices:n.choices});
      if(n.id==='X'&&this.floor==='B4'){Object.assign(this.robot,center(...n.cell));this.robot.z+=1.4;this.checkpoint();}
      if(n.trigger==='generator'){this.makeNoise(n,1,30,44);this.spawnTimer=this.grid.def.creature.delay;this.checkpoint();}
      if(['badge','courant_b6','derivation_b5','test_acoustique'].some(f=>n.sets?.includes(f)))this.checkpoint();
    }
    if(n.trigger==='paTest')this.makeNoise({x:center(20,2).x,z:center(20,4).z},1,6,30);
    return true;
  }
  choose(nodeId,choiceId){
    const n=this.grid.nodes.find(x=>x.id===nodeId),c=n?.choices?.find(x=>x.id===choiceId);
    if(!c||n.choices.some(x=>this.met(x.sets)))return false;
    this.flag(...c.sets);if(c.trust)this.session=dispatch(this.session,{type:'TRUST',amount:c.trust});
    this.say(c.text,'X23');this.checkpoint();
    if(n.trigger==='ending')this.emit('ending',{route:c.id});
    return true;
  }
  answer(question,option,caseId='BP000'){
    const before=caseState(this.session,caseId);
    this.session=dispatch(this.session,{type:'ANSWER',caseId,question,option});
    const q=getCase(caseId).questions.find(x=>x.id===question),ok=q.answer===option;
    if(!ok)this.emit('sound',{id:'wrong'});else if(before.answers[question]!==option)this.emit('sound',{id:'right'});
    return {ok,rebuttal:q.options.find(o=>o.id===option).rebuttal??null,solved:caseState(this.session,caseId).solved};
  }
  release(caseId='BP000'){
    if(this.session.world.released.includes(caseId))return false;
    const def=getCase(caseId);this.checkpoint(false);
    this.session=dispatch(this.session,{type:'RELEASE',caseId});
    this.say(def.release.text,def.spirit.name);this.say(def.release.x23,'X23');this.emit('release',{caseId});this.checkpoint();return true;
  }
  talk(){
    if(!this.has('x23'))return false;
    const o=this.objective,lines=chatter[this.floor]??[];this.chat=(this.chat??-1)+1;
    const danger=this.danger;
    if(danger){this.say('Plus tard. Elle écoute.','X23');return true;}
    const stage=containment(this.session.world);
    const pool=[o?.floor===this.floor?o.hint:null,...lines,stage.stage==='STABLE'?null:stage.line].filter(Boolean);
    this.say(pool[this.chat%pool.length],'X23');
    if(!this.threatActive)this.session=dispatch(this.session,{type:'TICK',seconds:4,safe:true,dialogue:true});
    return true;
  }
  scan(){
    if(!this.has('x23')||(this.scanReady??0)>this.time)return false;
    this.scanReady=this.time+12;const o=this.objective;
    const marks=this.visibleNodes().filter(n=>dist(n,this.robot)<11&&!(n.sets&&this.met(n.sets))&&!n.back);
    this.emit('scan',{nodes:marks.map(n=>n.id),creature:this.creature?{x:this.creature.x,z:this.creature.z}:null});
    if(o?.floor===this.floor)this.say(o.hint,'X23');return true;
  }
  shift(){
    const layer=this.spectral?'MATERIAL':'SPECTRAL';
    if(!this.session.reality.unlocked.includes('SPECTRAL'))return false;
    try{this.session=dispatch(this.session,{type:'SHIFT',layer,clearance:true});this.emit('layer',{layer});return true;}catch{this.say('Trop épuisé pour franchir le voile.');return false;}
  }
  drink(){try{this.session=dispatch(this.session,{type:'DRINK'});this.say('L’eau est tiède. Elle est parfaite.');this.emit('sound',{id:'pickup'});return true;}catch{this.say('Plus d’eau.');return false;}}
  throwCapsule(yaw=this.yaw){
    if(!this.count('capsule'))return false;
    let land={...this.pos};
    for(let d=.3;d<=TUNING.capsuleRange;d+=.2){
      const p={x:this.pos.x-Math.sin(yaw)*d,z:this.pos.z-Math.cos(yaw)*d};
      if(!walkable(this.grid,...cellOf(p),{open:this.open,crouch:true}))break;land=p;
    }
    this.session={...this.session,inventory:remove(this.session.inventory,'capsule')};
    this.makeNoise(land,1,TUNING.capsuleTime);this.emit('capsule',land);return true;
  }
  makeNoise(p,loud,ttl,range=TUNING.hearing){this.noises.push({x:p.x,z:p.z,loud,ttl,range});}

  /* ---- Boucle ---- */
  get threatActive(){return !!this.creature&&!this.grid.def.creature?.caged;}
  get danger(){return this.threatActive&&(this.session.creature.mode==='CHASE'||this.session.creature.mode==='INVESTIGATE'&&dist(this.creature,this.pos)<8);}
  step(dt,input={}){
    if(!(dt>0))return;dt=Math.min(dt,.1);this.time+=dt;
    if(Number.isFinite(input.yaw))this.yaw=input.yaw;
    this.movePlayer(dt,input);
    for(const n of this.noises)n.ttl-=dt;
    if(this.spawnTimer>0){this.spawnTimer-=dt;if(this.spawnTimer<=0)this.spawnCreature();}
    this.moveRobot(dt);if(this.creature)this.moveCreature(dt);
    this.noises=this.noises.filter(n=>n.ttl>0);
    const lit=input.lamp?.5:1;
    this.session=dispatch(this.session,{type:'TICK',seconds:dt,safe:!this.threatActive&&(this.grid.def.safe||this.has('x23')&&this.moving==='still'),danger:this.danger,
      effort:this.moving==='sprint'?1:0,darkness:this.grid.def.darkness*lit,isolation:this.has('x23')?this.grid.def.isolation*.6:this.grid.def.isolation,intensity:this.options.intensity});
    // Le souffle revient en marchant ; seule la course le consomme.
    if(this.moving!=='sprint'){const v=this.session.survivor;this.session={...this.session,survivor:{...v,stamina:Math.min(100,v.stamina+dt*(this.moving==='still'?14:8))}};}
    else{const v=this.session.survivor;this.session={...this.session,survivor:{...v,stamina:Math.max(0,v.stamina-dt*11)}};}
    if(this.session.lastHorrorEvent)this.emit('horror',{id:this.session.lastHorrorEvent});
  }
  movePlayer(dt,{x=0,z=0,sprint=false,crouch=false}){
    if(!this.awake){this.moving='still';return;}
    this.crouching=crouch||touchesVent(this.grid,this.pos);
    const len=Math.hypot(x,z);if(len<.05){this.moving='still';return;}
    const sv=this.session.survivor;if(sv.stamina<1)this.winded=true;if(sv.stamina>25)this.winded=false;
    const run=sprint&&!this.crouching&&!this.winded;
    this.moving=this.crouching?'crouch':run?'sprint':'walk';
    const v=TUNING[this.moving]*Math.min(1,len)*dt/len,s=Math.sin(this.yaw),c=Math.cos(this.yaw);
    this.pos=moveCircle(this.grid,this.pos,(x*c+z*s)*v,(z*c-x*s)*v,TUNING.radius,{open:this.open,crouch:this.crouching});
  }
  follow(a,goal,speed,dt,opts,r,stop){
    a.repath-=dt;
    if(a.repath<=0||!a.path){a.repath=.4;a.path=findPath(this.grid,a,goal,opts,true);if(a.path)a.path.shift();}
    a.moving=false;if(!a.path||dist(a,goal)<=stop)return dist(a,goal)<=stop;
    while(a.path.length&&dist(a,center(...a.path[0]))<.2)a.path.shift();
    if(!a.path.length)return true;
    const t=center(...a.path[0]),d=dist(a,t),k=Math.min(1,speed*dt/d),dx=(t.x-a.x)*k,dz=(t.z-a.z)*k;
    const next=moveCircle(this.grid,a,dx,dz,r,opts);a.moving=dist(next,a)>1e-4;
    if(!a.moving)a.repath=0;a.yaw=Math.atan2(-dx,-dz);a.x=next.x;a.z=next.z;return false;
  }
  moveRobot(dt){
    if(!this.has('x23')||this.danger){this.robot.moving=false;return;}
    const d=dist(this.robot,this.pos);if(d<TUNING.robotGap){this.robot.moving=false;return;}
    // X23 franchit les portes déverrouillées et les referme : un abri reste un abri.
    const usable=new Set(this.grid.doors.filter(x=>x.type==='arc'?this.open.has(x.id):this.met(x.needs)).map(x=>x.id));
    this.follow(this.robot,this.pos,d>5?4.2:2.5,dt,{open:usable,crouch:true},.28,TUNING.robotGap);
  }
  moveCreature(dt){
    const c=this.creature,caged=this.grid.def.creature.caged;
    if(c.stun>0){c.stun-=dt;c.moving=false;return;}
    this.think-=dt;
    if(this.think<=0){
      const step=.2;this.think=step;
      const d=dist(c,this.pos),moving=this.moving!=='still';
      const sightRange=this.moving==='crouch'?TUNING.crouchSight:TUNING.sight;
      const felt=!caged&&moving&&d<=sightRange&&lineOfSight(this.grid,c,this.pos,this.open);
      let best=null;
      for(const n of [...this.noises,{...this.pos,loud:caged?0:TUNING.noise[this.moving],range:TUNING.hearing}]){
        if(!n.loud)continue;const sd=soundDistance(this.grid,c,n,this.open),margin=n.range*n.loud-sd;
        if(margin>=0&&(!best||margin>best.margin))best={margin,sd,...n};
      }
      const before=this.session.creature.mode;
      this.session=dispatch(this.session,{type:'SENSE',input:{seconds:step,distance:felt?d:best?best.sd:100,visible:felt,noise:felt?0:best?.loud??0,
        position:felt?{...this.pos}:best?{x:best.x,z:best.z}:null,hearingRange:best?.range??TUNING.hearing,sightRange}});
      const mode=this.session.creature.mode;if(mode!==before)this.emit('mode',{mode,from:before});
    }
    const {mode,lastKnown}=this.session.creature,opts={open:this.open},speed=TUNING.creature[mode];
    if(mode==='CHASE')this.follow(c,this.pos,speed,dt,opts,.35,.5);
    else if(mode!=='PATROL'&&lastKnown)this.follow(c,lastKnown,speed,dt,opts,.35,.6);
    else{const pts=this.grid.def.creature.patrol,p=center(...pts[c.wp].map(Math.floor));if(this.follow(c,p,speed,dt,opts,.35,.5)||!c.path){c.wp=(c.wp+1)%pts.length;c.path=null;}}
    // Immobile, on n'existe pas — sauf si elle vient de vous poursuivre : s'arrêter net ne sauve pas.
    if(mode==='CHASE')this.committed=this.time+2.5;
    const known=this.moving!=='still'||(this.committed??0)>this.time;
    if(!caged&&dist(c,this.pos)<TUNING.contact)known?this.hit():this.emit('brush');
  }
  hit(){
    this.creature.stun=TUNING.stun;this.committed=0;const s=this.session;
    this.session={...s,survivor:{...s.survivor,health:Math.max(0,s.survivor.health-TUNING.damage)},robot:{...s.robot,stress:Math.min(100,s.robot.stress+25)},creature:{...s.creature,suspicion:0,mode:'SEARCH'}};
    this.emit('hit',{from:{x:this.creature.x,z:this.creature.z}});
    if(this.session.survivor.health<=0){this.deaths++;const n=this.deaths,save=this.saved;this.restore(save);this.deaths=n;this.emit('death');this.say('Vous rouvrez les yeux un peu plus tôt. X23 : « Vous étiez parti. Je n’ai pas aimé cela. »');}
  }

  /* ---- Persistance : on ne sauvegarde qu'aux points sûrs, jamais face à une menace ---- */
  checkpoint(notify=true){
    // On repart toujours avec de quoi encaisser une erreur, et la menace à sa position initiale.
    const s=this.session;
    const session={...s,survivor:{...s.survivor,health:Math.max(70,s.survivor.health)},creature:createCreature(),reality:{...s.reality,layer:'MATERIAL'}};
    this.saved=encodeSave({...session,prologue:{floor:this.floor,pos:this.pos,yaw:this.yaw,open:[...this.open],unlocked:[...this.unlocked]}});
    if(notify)this.emit('checkpoint');return this.saved;
  }
  save(){if(this.threatActive&&this.session.creature.mode!=='PATROL')return null;return this.checkpoint();}
  restore(raw){
    const {prologue:p,...session}=decodeSave(raw);
    if(!p||!Object.hasOwn(levels,p.floor)||!Array.isArray(p.unlocked)||!p.unlocked.every(f=>Object.hasOwn(levels,f))||!Array.isArray(p.open)||![p.pos?.x,p.pos?.z,p.yaw].every(Number.isFinite))throw Error('Sauvegarde incompatible');
    const fresh=createSession();if(Object.keys(fresh).some(k=>session[k]===undefined))throw Error('Sauvegarde incomplète');
    this.session=session;this.unlocked=[...p.unlocked];this.enter(p.floor);
    this.open=new Set(p.open.filter(id=>this.grid.doors.some(d=>d.id===id&&(d.type==='arc'?this.has(d.opens):this.met(d.needs)))));
    // Une position invalide (niveau modifié entre deux versions) ramène à l'arrivée au lieu de bloquer.
    if(walkable(this.grid,...cellOf(p.pos),{open:this.open,crouch:true})){this.pos={x:p.pos.x,z:p.pos.z};this.yaw=p.yaw;this.robot.x=p.pos.x;this.robot.z=p.pos.z;}
    if(this.creature&&!this.grid.def.creature.caged&&dist(this.creature,this.pos)<8){const far=this.grid.def.creature.patrol.map(c=>center(...c.map(Math.floor))).sort((a,b)=>dist(b,this.pos)-dist(a,this.pos))[0];Object.assign(this.creature,far);}
    if(this.floor==='B1'&&this.has('generateur')&&!this.creature)this.spawnCreature();
    this.saved=raw;
  }
}
// Tant que le corps chevauche la gaine on reste accroupi : se relever trop tôt coincerait le joueur.
function touchesVent(g,p){
  const r=TUNING.radius;
  return [[-r,-r],[r,-r],[-r,r],[r,r]].some(([dx,dz])=>{const [x,z]=cellOf({x:p.x+dx,z:p.z+dz});return g.cells[z]?.[x]?.type==='vent';});
}
