// Joueur automatique : parcourt le prologue par ses vraies commandes (marcher, ouvrir, interagir).
// Sert de test de complétude et d'outil de mesure ; n'est jamais chargé par le jeu.
import {center,cellOf,dist,search,walkable,cellAt} from './grid.mjs';
import {getCase} from '../core/cases.mjs';
const DT=1/20;
export function createBot(sim,{crouchNearThreat=true,sprint=false,log=()=>{}}={}){
  const stats={distance:0,seconds:0,perFloor:{},minHealth:100};
  const step=input=>{
    const before={...sim.pos},floor=sim.floor;sim.step(DT,{yaw:sim.yaw,...input});
    const f=stats.perFloor[floor]??={distance:0,seconds:0};f.seconds+=DT;stats.seconds+=DT;
    if(sim.floor===floor){const d=dist(before,sim.pos);if(d<1){f.distance+=d;stats.distance+=d;}}
    stats.minHealth=Math.min(stats.minHealth,sim.session.survivor.health);
  };
  const face=p=>{sim.yaw=Math.atan2(-(p.x-sim.pos.x),-(p.z-sim.pos.z));};
  /** Traite les portes ouvrables comme franchissables, puis les ouvre en arrivant devant. */
  function goTo(target,limit=240){
    const floor=sim.floor,end=sim.time+limit;let deaths=sim.deaths,way=null;
    while(sim.time<end){
      if(sim.floor!==floor)return true;
      if(sim.deaths!==deaths){deaths=sim.deaths;log('mort');}
      const d=dist(sim.pos,target);if(d<1.75&&sim.reachable(target))return true;
      const usable=new Set(sim.grid.doors.filter(x=>x.type==='arc'?sim.open.has(x.id):sim.met(x.needs)).map(x=>x.id));
      const r=search(sim.grid,cellOf(sim.pos),cellOf(target),(x,z)=>walkable(sim.grid,x,z,{open:usable,crouch:true})?1:Infinity,{near:true});
      if(!r)return false;
      const next=r.path[1]??r.path[0],c=cellAt(sim.grid,...next),p=center(...next);
      if(c.type==='door'&&!sim.open.has(c.door)){way=null;face(p);sim.interact({kind:'door',ref:sim.grid.doors.find(x=>x.id===c.door)});step({});continue;}
      const threat=sim.threatActive&&crouchNearThreat,near=threat&&dist(sim.creature,sim.pos);
      // Règle observable du bestiaire : ce qui ne bouge pas n'existe pas.
      if(threat&&near<4&&sim.session.creature.mode!=='CHASE'){step({crouch:true});continue;}
      // On rejoint un centre de case avant de replanifier, sinon les diagonales oscillent contre les angles.
      if(!way||dist(sim.pos,way)<.15||dist(sim.pos,way)>2.2)way=p;
      face(way);
      const flee=threat&&sim.session.creature.mode==='CHASE';
      step({z:-1,crouch:c.type==='vent'||cellAt(sim.grid,...cellOf(sim.pos)).type==='vent'||threat&&!flee,sprint:flee||sprint});
    }
    return false;
  }
  function use(id){
    const n=sim.grid.nodes.find(x=>x.id===id);if(!n)throw Error(`${sim.floor}: ${id} introuvable`);
    if(!goTo(n))throw Error(`${sim.floor}/${id} (${n.label}) inatteignable depuis ${cellOf(sim.pos)}`);
    face(n);const t=sim.target();
    if(t?.ref.id!==id&&!(dist(n,sim.pos)<.6))throw Error(`${sim.floor}/${id} visé comme ${t?.ref.id??'rien'}`);
    const ok=sim.activate(n);log(`${sim.floor} ${id} ${ok}`);step({});return ok;
  }
  function solve(caseId='BP000'){
    for(const q of getCase(caseId).questions)sim.answer(q.id,q.answer,caseId);
    return sim.release(caseId);
  }
  return {stats,step,goTo,use,solve,wait(s){for(let t=0;t<s;t+=DT)step({});}};
}
export function playPrologue(sim,bot,{exit='lift',clues=['G','T','H','O'],pause=0}={}){
  const use=id=>{const r=bot.use(id);if(!r)throw Error(`${sim.floor}/${id} refusé`);if(pause)bot.wait(pause);};
  use('S');use('N');use('C');use('V');use('E');
  use('Q');use('L');use('X');sim.choose('X','six');use('R');
  use('K');clues.forEach(use);use('M');if(!bot.solve())throw Error('Mara non libérée');use('E');
  use('O');use('F');use('U');use('A');use('E');
  use('Y');use('R');
  if(exit==='lift'){use('F');use('Z');use('R');}else{use('V');use('E');}
  use('B');sim.choose('B','quartiers');
  return sim;
}
