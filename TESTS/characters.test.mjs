// Personnages et caméra : règles vérifiables sans navigateur.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {leg,hipHeight,humanPose,quadLeg,solveLeg} from '../GAME/3d/gait.mjs';
import {parseLevel,cameraArm,cellOf,walkable} from '../GAME/3d/grid.mjs';
import {levels} from '../GAME/3d/level-data.mjs';
const dims={thigh:.42,shin:.4,ankle:.08},R=Math.PI/180,phases=Array.from({length:60},(_,i)=>i/60);
const states=[{amount:1},{amount:1,run:1},{amount:1,crouch:1},{amount:0},{amount:1,hunch:46,reach:1,limp:1,crouch:.3}];
test('marche : au moins un pied au sol, aucun sous le sol',()=>{
  for(const s of states)for(const p of phases){const legs=[leg(p,s),leg((p+.5)%1,s)],h=hipHeight(legs,dims),y=legs.map(l=>h-dims.thigh*Math.cos(l.hip*R)-dims.shin*Math.cos((l.hip-l.knee)*R)-dims.ankle);assert.ok(Math.abs(Math.min(...y))<1e-9);assert.ok(Math.max(...y)>-1e-9);}
});
test('les genoux ne plient jamais à l’envers et la pose reste finie',()=>{
  for(const s of states)for(const p of phases){assert.ok(leg(p,{run:0,crouch:0,...s}).knee>=0);for(const r of Object.values(humanPose({...s,phase:p,t:p*9},dims).pose))assert.ok(r.length===3&&r.every(Number.isFinite));}
});
test('le cycle de marche boucle sans à-coup',()=>{for(const s of states){const a=leg(0,{...s}),b=leg(.9999,{...s});for(const k of ['hip','knee','foot'])assert.ok(Math.abs(a[k]-b[k])<.5,k);}});
test('X23 : le pied atteint la cible demandée, genou vers l’arrière',()=>{
  for(const f of [-.15,0,.16])for(const d of [.28,.37]){const s=solveLeg(f,d,.205,.205),x=.205*Math.sin(s.hip)+.205*Math.sin(s.hip+s.knee),y=.205*Math.cos(s.hip)+.205*Math.cos(s.hip+s.knee);assert.ok(Math.hypot(x-f,y-d)<1e-3);assert.ok(s.knee<0);}
  for(const p of phases)assert.ok(Number.isFinite(quadLeg(p,{amount:1}).hip));
});
test('caméra : jamais dans un mur, une porte close ou une vitre, à aucun étage',()=>{
  for(const [id,def] of Object.entries(levels)){const g=parseLevel(id,def),open=new Set();
    for(const row of g.cells)for(const c of row)if(walkable(g,c.x,c.z,{open})){const p={x:(c.x+.5)*1.4,z:(c.z+.5)*1.4};
      for(let a=0;a<16;a++){const dx=Math.sin(a*Math.PI/8),dz=Math.cos(a*Math.PI/8),d=cameraArm(g,p,dx,dz,1.95,open);assert.ok(d>=0&&d<=1.95);if(!d)continue;const [x,z]=cellOf({x:p.x+dx*d,z:p.z+dz*d}),t=g.cells[z][x];assert.ok(!['wall','window','vent'].includes(t.type)&&!(t.type==='door'&&g.def.doors[t.door].type!=='arc'),`${id} ${x},${z} ${t.type}`);}}}
});
/** Lit l'en-tête JSON d'un GLB sans dépendance. */
const glb=f=>{const b=readFileSync(new URL('../GAME/3d/assets/'+f,import.meta.url));assert.equal(b.toString('latin1',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length,'fichier tronqué');return JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));};
const names=j=>new Set(j.nodes.map(n=>n.name?.replace('.','')));
test('caméra : ne recule pas à travers la porte de l’ascenseur',()=>{
  const g=parseLevel('B5',levels.B5),n=g.nodes.find(n=>n.model==='lift'),[x,z]=n.cell,d=[[0,1],[1,0],[0,-1],[-1,0]].find(([a,b])=>walkable(g,x+a,z+b,{open:new Set()}));assert.ok(d);
  assert.ok(cameraArm(g,{x:n.x+d[0]*1.4,z:n.z+d[1]*1.4},-d[0],-d[1],1.95,new Set())<.7);
});
test('modèles : squelettes complets, textures embarquées, budget tenu',()=>{
  const need=['hips','chest','neck2','head','jaw',...['clavicle','upperarm','forearm','hand','thigh','shin','foot','toe'].flatMap(b=>[b+'L',b+'R'])];
  for(const f of ['stase.glb','six.glb','mara.glb','ecorche.glb']){const j=glb(f),n=names(j);for(const b of need)assert.ok(n.has(b),f+' : '+b);assert.equal(j.skins.length,1);assert.ok(j.materials.every(m=>m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture),f);}
  const x=names(glb('x23.glb'));for(const b of ['body','head',...['FL','FR','BL','BR'].flatMap(k=>['hip_'+k,'knee_'+k])])assert.ok(x.has(b),b);
  for(const f of readdirSync(new URL('../GAME/3d/assets/',import.meta.url)).filter(f=>f.endsWith('.glb'))){const j=glb(f);assert.ok((j.images??[]).every(i=>i.bufferView!==undefined),f+' : image externe');const tris=j.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+j.accessors[p.indices].count/3,0);assert.ok(tris<220000,`${f} ${tris}`);}
});
test('mobilier : chaque objet du décor a son modèle',()=>{
  const kit=new Set([...names(glb('props_a.glb')),...names(glb('props_b.glb'))]);assert.ok(kit.has('door')&&kit.has('capsule')&&kit.has('medkit'));const virtual=new Set(['spirit','echo','paper','pickup','cell']);
  for(const def of Object.values(levels))for(const n of Object.values(def.nodes))assert.ok(virtual.has(n.model)||kit.has(n.model),n.model);
});
test('surfaces : chaque matière murale a couleur, normale et ORM',()=>{
  for(const n of ['wall_a','wall_b','floor','ceiling','asphalt'])for(const k of ['color','normal','orm']){const b=readFileSync(new URL(`../GAME/3d/assets/${n}_${k}.webp`,import.meta.url));assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',n+k);assert.equal(b.readUInt32LE(4)+8,b.length);}
});
