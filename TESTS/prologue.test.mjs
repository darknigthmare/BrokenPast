import test from 'node:test';import assert from 'node:assert/strict';
import {levels,objectives} from '../GAME/3d/level-data.mjs';
import {criticalPath,floors} from '../GAME/3d/janus-layout.mjs';
import {parseLevel,walkable,search,cellOf,lineOfSight,soundDistance,center,findPath} from '../GAME/3d/grid.mjs';
import {Sim,TUNING} from '../GAME/3d/sim.mjs';
import {createBot,playPrologue} from '../GAME/3d/autoplay.mjs';
import {cases} from '../GAME/core/cases.mjs';
const grids=Object.fromEntries(Object.entries(levels).map(([id,d])=>[id,parseLevel(id,d)]));

test('cartes rectangulaires, closes et dotées d’une arrivée',()=>{
  for(const [id,g] of Object.entries(grids)){
    assert.ok(g.cells.every(r=>r.length===g.w),id+' largeur');assert.ok(g.spawn,id+' arrivée');
    for(let z=0;z<g.h;z++)for(let x=0;x<g.w;x++)if(!x||!z||x===g.w-1||z===g.h-1)assert.ok(!walkable(g,x,z,{crouch:true}),`${id} fuite en ${x},${z}`);
  }
});
test('chaque lettre et chaque porte déclarée existe sur la carte',()=>{
  for(const [id,g] of Object.entries(grids)){
    assert.deepEqual(g.nodes.map(n=>n.id).sort(),Object.keys(g.def.nodes).sort(),id);
    assert.deepEqual(g.doors.map(d=>d.id).sort(),Object.keys(g.def.doors).sort(),id);
  }
});
test('les escaliers suivent le chemin critique et chaque objectif est réalisable à son étage',()=>{
  for(let i=0;i<criticalPath.length-1;i++){
    assert.equal(floors.find(f=>f.id===criticalPath[i]).next,criticalPath[i+1]);
    assert.ok(Object.values(levels[criticalPath[i]].nodes).some(n=>n.travel===criticalPath[i+1]));
  }
  for(const o of objectives){if(['bp000','b0'].includes(o.done))continue;
    assert.ok(Object.values(levels[o.floor].nodes).some(n=>n.sets?.includes(o.done)),o.id);}
});
test('aucun verrou circulaire : exploration exhaustive étage par étage',()=>{
  const flags=new Set();let floor='B6';const seen=new Set();
  for(;;){
    const g=grids[floor];let progress=true,next=null;
    while(progress){progress=false;
      const open=new Set(g.doors.filter(d=>d.type==='arc'?flags.has(d.opens):(d.needs??[]).every(f=>flags.has(f))).map(d=>d.id));
      for(const n of g.nodes){if(seen.has(floor+n.id)||!(n.needs??[]).every(f=>flags.has(f)))continue;
        if(!search(g,cellOf(g.spawn),n.cell,(x,z)=>walkable(g,x,z,{open,crouch:true})?1:Infinity,{near:true}))continue;
        seen.add(floor+n.id);progress=true;(n.sets??[]).forEach(f=>flags.add(f));
        if(n.spirit)flags.add('bp000');if(n.travel&&!n.back)next=n.travel;}
    }
    const missed=g.nodes.filter(n=>!seen.has(floor+n.id)).map(n=>n.id);assert.deepEqual(missed,[],floor+' inaccessibles');
    if(!next)break;floor=next;
  }
  assert.equal(floor,'B0');
});
test('les indices de BP000 sur la carte correspondent au dossier',()=>assert.deepEqual(Object.values(levels.B5.nodes).filter(n=>n.clue).map(n=>n.clue).sort(),[...cases.BP000.clues].sort()));
test('vitre : on voit la créature, elle ne peut pas sortir',()=>{
  const g=grids.B3,c=center(20,4),p=center(18,7);
  assert.ok(lineOfSight(g,p,c,new Set()));assert.equal(findPath(g,c,p,{open:new Set(['1','2','3','4'])}),null);
});
test('une porte fermée étouffe le son',()=>{
  const g=grids.B2,a=center(3,5),b=center(2,2);
  assert.ok(soundDistance(g,a,b,new Set())>soundDistance(g,a,b,new Set(['1']))+5);
});
for(const exit of ['lift','stairs'])test(`prologue terminé par un joueur automatique (${exit})`,()=>{
  const sim=new Sim(),bot=createBot(sim);playPrologue(sim,bot,{exit});
  assert.ok(sim.has('route_quartiers'));assert.equal(sim.objective,null);assert.ok(sim.has('bp000'));
  assert.ok(sim.deaths<=2,'morts : '+sim.deaths);
});
test('deux indices complémentaires suffisent',()=>{
  const sim=new Sim(),bot=createBot(sim);playPrologue(sim,bot,{exit:'stairs',clues:['G','O']});assert.ok(sim.has('bp000'));
});
test('courir dans le confinement attire la créature, rester immobile à distance la perd',()=>{
  const sim=new Sim();for(const f of ['debout','x23','capsules'])sim.flag(f);sim.enter('B2');
  Object.assign(sim.creature,center(10,5));sim.pos=center(3,5);
  for(let i=0;i<60;i++)sim.step(.05,{yaw:Math.PI/2,z:-1,sprint:true});
  assert.notEqual(sim.session.creature.mode,'PATROL');
  sim.pos=center(25,13);for(let i=0;i<400;i++)sim.step(.05,{});
  assert.equal(sim.session.creature.mode,'PATROL');
});
test('capsule : la créature va au bruit, pas au joueur',()=>{
  const sim=new Sim();for(const f of ['debout','x23'])sim.flag(f);sim.enter('B2');
  sim.session={...sim.session,inventory:{...sim.session.inventory,items:[{id:'capsule',mass:.3,count:1}]}};
  Object.assign(sim.creature,center(10,12));sim.pos=center(1,13);
  assert.ok(sim.throwCapsule(-Math.PI/2));assert.equal(sim.count('capsule'),0);
  const at={...sim.noises[0]};for(let i=0;i<20;i++)sim.step(.05,{});
  assert.ok(Math.abs(sim.session.creature.lastKnown.x-at.x)<.01);
});
test('mort : retour au point sûr sans perdre la progression acquise',()=>{
  const sim=new Sim();for(const f of ['debout','x23'])sim.flag(f);sim.enter('B2');sim.flag('badge');sim.checkpoint();
  for(let i=0;i<4&&!sim.deaths;i++)sim.hit();
  assert.equal(sim.deaths,1);assert.ok(sim.has('badge'));assert.ok(sim.session.survivor.health>=70);
});
test('sauvegarde : reprise identique, position corrompue récupérée, fichier invalide refusé',()=>{
  const sim=new Sim();const bot=createBot(sim);for(const id of ['S','N','C','V','E','Q','L','X'])bot.use(id);
  const again=new Sim(sim.saved);assert.equal(again.floor,'B4');assert.ok(again.has('x23'));
  const data=JSON.parse(sim.saved);data.state.prologue.pos={x:-50,z:3};
  const fixed=new Sim(JSON.stringify(data));assert.ok(walkable(fixed.grid,...cellOf(fixed.pos)));
  data.state.prologue.floor='B9';assert.throws(()=>new Sim(JSON.stringify(data)));
  delete data.state.survivor;data.state.prologue.floor='B4';assert.throws(()=>new Sim(JSON.stringify(data)));
});
test('accès refusés : ils expliquent toujours où chercher',()=>{
  for(const [id,l] of Object.entries(levels))for(const n of [...Object.values(l.nodes),...Object.values(l.doors)])if(n.needs||n.type==='arc')assert.ok(n.locked?.length>20,`${id} ${n.label}`);
});
test('marche plus lente que la poursuite, course plus rapide',()=>{assert.ok(TUNING.walk<TUNING.creature.CHASE);assert.ok(TUNING.sprint>TUNING.creature.CHASE);});
test('chaque interaction est visable depuis une case voisine, dans les deux plans',()=>{
  for(const id of Object.keys(levels)){
    const sim=new Sim();sim.flag('debout');sim.enter(id);sim.open=new Set(sim.grid.doors.map(d=>d.id));
    for(const n of sim.grid.nodes){
      sim.session={...sim.session,reality:{...sim.session.reality,layer:n.layer??'MATERIAL'}};
      const seen=[[0,1],[1,0],[0,-1],[-1,0]].some(([dx,dz])=>{const [x,z]=[n.cell[0]+dx,n.cell[1]+dz];if(!walkable(sim.grid,x,z,{open:sim.open}))return false;
        sim.pos=center(x,z);sim.yaw=Math.atan2(-(n.x-sim.pos.x),-(n.z-sim.pos.z));return sim.target()?.ref.id===n.id;});
      assert.ok(seen,`${id}/${n.id} ${n.label}`);
    }
  }
});
