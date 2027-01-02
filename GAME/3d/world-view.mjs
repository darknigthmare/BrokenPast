// Construit un étage à partir de la grille de simulation. Le décor n'a aucune autorité sur les règles.
import * as THREE from 'three';
import {CELL,props} from './level-data.mjs';
import {center,cellAt} from './grid.mjs';
import {wallTexture,floorTexture,screenTexture,signTexture,glowTexture,rng} from './textures.mjs';
const H=3.1,UNIT=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,14);
const std=(color,roughness=.75,metalness=.1,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
export const mats={
  steel:std(0x7f8b8c,.42,.75),dark:std(0x262d2f,.6,.5),paint:std(0xa9b5ae,.55,.15),teal:std(0x3c6a67,.55,.3),linen:std(0xb9b4a5,.95,0),skin:std(0x6b4a3c,.9,0),
  rust:std(0x6a4630,.9,.35),wood:std(0x5a4636,.85,0),yellow:std(0xb78f2c,.6,.2),red:std(0x7a241b,.6,.2),concrete:std(0x6d7270,.95,0),paper:std(0xd6cdb4,.95,0),black:std(0x0d1112,.35,.4),
  glass:new THREE.MeshStandardMaterial({color:0xa9d6d8,transparent:true,opacity:.16,roughness:.08,metalness:.1,depthWrite:false}),
  lampOn:new THREE.MeshBasicMaterial({color:0xf2fff9}),lampOff:std(0x30383a,.7,.2),green:new THREE.MeshBasicMaterial({color:0x6fffb0}),ember:new THREE.MeshBasicMaterial({color:0xff6a3c})
};
const TMP={m:new THREE.Matrix4(),q:new THREE.Quaternion(),p:new THREE.Vector3(),s:new THREE.Vector3(),e:new THREE.Euler()};
/** Regroupe toutes les pièces d'un même matériau en un seul appel de dessin. */
class Batch{
  constructor(){this.map=new Map();}
  add(mat,geo,x,y,z,w,h,d,yaw=0,ox=0,oz=0,pitch=0,roll=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);TMP.p.set(x+ox*c+oz*s,y,z-ox*s+oz*c);TMP.q.setFromEuler(TMP.e.set(pitch,yaw,roll,'YXZ'));TMP.s.set(w,h,d);
    const key=mat.uuid+geo.uuid;let b=this.map.get(key);if(!b)this.map.set(key,b={mat,geo,list:[]});b.list.push(new THREE.Matrix4().compose(TMP.p,TMP.q,TMP.s));
  }
  flush(group,shadows){for(const {mat,geo,list} of this.map.values()){const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((x,i)=>m.setMatrixAt(i,x));m.castShadow=m.receiveShadow=shadows&&!mat.transparent;m.computeBoundingSphere();group.add(m);}}
}
/** Mobilier : [matériau, largeur, hauteur, profondeur, x, y, z, tangage, roulis] dans le repère de l'objet. */
const M=mats,models={
  pod:[[M.dark,1,.35,1.3,0,.18,0],[M.paint,.9,.5,1.2,0,.6,0],[M.glass,.72,.24,1,0,.96,0],[M.teal,1,.08,.16,0,.86,-.58],[M.green,.06,.06,.02,.36,.7,.61]],
  bed:[[M.steel,.9,.06,1.3,0,.42,0],[M.linen,.84,.16,1.24,0,.54,0],[M.linen,.6,.1,.3,0,.67,-.44],[M.steel,.04,.84,.04,-.42,.42,-.62],[M.steel,.04,.84,.04,.42,.42,-.62],[M.steel,.04,.5,.04,-.42,.25,.62],[M.steel,.04,.5,.04,.42,.25,.62],[M.steel,.84,.04,.04,0,.84,-.62]],
  crate:[[M.teal,.95,.6,.95,0,.3,0],[M.dark,1,.07,1,0,.63,0],[M.yellow,.5,.12,.01,0,.34,.48],[M.rust,.6,.4,.6,.08,.87,-.05]],
  shelf:[[M.steel,.05,2.2,.05,-.6,1.1,-.25],[M.steel,.05,2.2,.05,.6,1.1,-.25],[M.steel,.05,2.2,.05,-.6,1.1,.25],[M.steel,.05,2.2,.05,.6,1.1,.25],...[.25,.9,1.55,2.15].map(y=>[M.dark,1.25,.04,.56,0,y,0]),[M.paint,.3,.34,.4,-.38,.44,0],[M.rust,.42,.28,.4,.24,1.08,0],[M.paper,.5,.2,.36,-.2,1.68,0],[M.teal,.22,.36,.3,.4,1.75,0]],
  desk:[[M.steel,1.3,.06,.8,0,.76,0],[M.dark,.06,.74,.7,-.58,.37,0],[M.dark,.4,.66,.7,.42,.37,0],[M.black,.5,.34,.04,-.2,1,-.1],[M.dark,.06,.16,.06,-.2,.82,-.1],[M.paper,.26,.02,.34,.3,.8,.1,0,0]],
  machine:[[M.dark,1.2,.3,1.1,0,.15,0],[M.paint,1.1,1.7,.9,0,1.15,0],[M.black,.6,.36,.03,0,1.5,.46],[M.yellow,1.12,.07,.92,0,.5,0],[M.steel,.2,.9,.2,.38,2.4,0],[M.ember,.05,.05,.02,-.4,1.2,.46]],
  rack:[[M.black,.95,2.2,1,0,1.1,0],...[.4,.7,1,1.3,1.6,1.9].map(y=>[M.dark,.82,.2,.03,0,y,.5]),...[.4,.7,1.3,1.9].map((y,i)=>[M.green,.04,.03,.02,-.3+i*.1,y,.53])],
  generator:[[M.dark,1.3,.25,1.2,0,.12,0],[M.yellow,1.2,1,1,0,.75,0],[M.steel,.3,1.4,.3,.35,1.9,0],[M.black,.7,.5,.04,-.1,.8,.52]],
  rubble:[[M.concrete,.8,.5,.7,-.1,.22,0,.2,.3],[M.concrete,.5,.4,.6,.35,.18,.3,.5,.1],[M.rust,.05,.05,1.3,.1,.55,0,.4,.3],[M.concrete,.4,.3,.3,-.4,.14,.45,.1,.8]],
  table:[[M.steel,.85,.05,1.3,0,.85,0],[M.steel,.1,.84,.1,0,.42,.3],[M.steel,.1,.84,.1,0,.42,-.3],[M.linen,.6,.26,1.1,0,1,0]],
  rail:[[M.steel,.08,1.1,.08,0,.55,-.65],[M.steel,.06,.06,1.4,0,1.1,0],[M.steel,.04,.04,1.4,0,.7,0],[M.steel,.04,.04,1.4,0,.35,0]],
  car:[[M.rust,1.3,.5,1.35,0,.5,0],[M.black,1.05,.4,.9,0,.92,-.05],[M.black,.2,.46,.46,-.62,.24,.45],[M.black,.2,.46,.46,.62,.24,.45]],
  console:[[M.dark,1.1,.85,.6,0,.42,-.1],[M.steel,1.16,.06,.7,0,.9,-.05,.18]],
  breaker:[[M.dark,.9,1.6,.3,0,1.2,-.5],[M.yellow,.94,.1,.32,0,2.02,-.5],[M.red,.12,.4,.14,0,1.25,-.28,.6],[M.ember,.06,.06,.02,.3,1.7,-.34]],
  locker:[[M.teal,.9,2,.6,0,1,-.2],[M.dark,.02,1.8,.02,0,1,.11],[M.steel,.05,.2,.05,.1,1.05,.13],[M.paper,.3,.1,.01,-.22,1.6,.11]],
  charger:[[M.dark,1.1,1.2,.7,0,.6,-.1],[M.steel,.5,.1,.5,0,1.24,0],[M.green,.3,.05,.02,0,.9,.26]],
  book:[[M.wood,1.1,.06,.7,0,.85,0],[M.wood,.08,.84,.6,-.48,.42,0],[M.wood,.08,.84,.6,.48,.42,0],[M.paper,.5,.05,.36,0,.9,.05,.06],[M.red,.52,.03,.38,0,.875,.05,.06]],
  morgue:[[M.steel,1.3,2.1,.9,0,1.05,-.1],...[.4,1.05,1.7].map(y=>[M.dark,1.1,.5,.04,0,y,.36]),[M.steel,1,.06,.9,0,.85,.6],[M.linen,.6,.14,.8,0,.95,.6]],
  panel:[[M.dark,.7,.9,.22,0,1.3,-.5],[M.steel,.1,1,.1,0,.5,-.5],[M.red,.16,.16,.1,0,1.3,-.36]],
  generatorCtl:[[M.dark,1.3,.3,1.2,0,.15,0],[M.yellow,1.2,1.2,1,0,.9,0],[M.black,.5,.4,.04,0,1,.52],[M.red,.08,.26,.08,.4,1.1,.56,.5],[M.steel,.34,1.4,.34,-.3,2.2,0]],
  overlook:[[M.steel,.5,1.05,.4,0,.52,0],[M.paint,.9,.05,.6,0,1.1,0,.3]],
  stairs:[[M.yellow,1.44,.12,.1,0,2.5,.62],[M.black,1.1,2.4,.1,0,1.2,.55],...[0,1,2,3].map(i=>[M.concrete,1,.16,.28,0,.1+i*.17,.66+(-i*.03)]),[M.green,.5,.14,.02,0,2.66,.64]],
  lift:[[M.steel,1.44,2.6,.16,0,1.3,.62],[M.dark,.62,2.2,.05,-.33,1.1,.72],[M.dark,.62,2.2,.05,.33,1.1,.72],[M.yellow,1.44,.14,.2,0,2.5,.64],[M.green,.1,.1,.02,0,2.72,.72]],
  podOpen:[[M.dark,1.1,.35,1.35,0,.18,0],[M.paint,1,.3,1.3,0,.5,0],[M.linen,.7,.1,1.1,0,.68,0],[M.teal,1.1,.1,.2,0,.72,-.6]],
  x23bay:[[M.dark,1.2,.2,1.2,0,.1,0],[M.steel,1.2,1.6,.15,0,.9,-.55],[M.yellow,1.2,.08,.2,0,1.7,-.5],[M.green,.06,.06,.02,.4,1.3,-.46]]
};
const screens={console:[[0,1.28,-.28],[.86,.54],-.22],book:null,overlook:null,generatorCtl:null,charger:null};
export class WorldView{
  constructor(scene){this.scene=scene;this.group=null;this.glow=glowTexture();this.pool=[];
    // Nombre de lumières constant : pas de recompilation de shaders en changeant d'étage.
    for(let i=0;i<7;i++){const l=new THREE.PointLight(0xffffff,0,12,1.7);scene.add(l);this.pool.push(l);}
    this.hemi=new THREE.HemisphereLight(0xffffff,0x1a1614,.5);scene.add(this.hemi);this.sun=new THREE.DirectionalLight(0xffc9a0,0);this.sun.position.set(30,24,-14);scene.add(this.sun,this.sun.target);
    this.restore=0;this.time=0;}
  dispose(){if(!this.group)return;this.scene.remove(this.group);const shared=new Set([...Object.values(mats),UNIT,CYL,this.glow]);
    this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();for(const m of [o.material].flat().filter(Boolean))if(!shared.has(m)){for(const k of ['map','bumpMap','roughnessMap'])if(m[k]&&!shared.has(m[k]))m[k].dispose();m.dispose();}});this.group=null;}
  build(sim,quality){
    this.dispose();const g=sim.grid,def=g.def,group=this.group=new THREE.Group();this.scene.add(group);this.sim=sim;this.nodes=new Map();this.doors=[];this.arcs=[];this.fixtures=[];
    const batch=new Batch(),r=rng(def.name.length*97+g.w),sky=!!def.mood.sky,tint=new THREE.Color(def.mood.tint);
    const inChamber=(x,z)=>def.chamber&&x>=def.chamber.x0-1&&x<=def.chamber.x1+1&&z>=def.chamber.z0-1&&z<=def.chamber.z1+1;
    const hex='#'+tint.clone().multiplyScalar(.62).getHexString();
    const wt=wallTexture({base:hex,seed:g.w,stripe:{B6:'#2f6f74',B5:'#4d7f62',B4:'#a97a2a',B3:'#4c4f8a',B2:'#8a2f22',B1:'#8a7a2f',B0:'#6a6a66'}[g.id]});
    const wallMat=std(0xffffff,.82,.05,{map:wt.map,bumpMap:wt.bump,bumpScale:2});
    const open=(x,z)=>{const c=cellAt(g,x,z);return c&&c.type!=='wall';};
    const walls=[],dirty=[];
    for(const row of g.cells)for(const c of row)if(c.type==='wall'){
      let near=false,indoor=false;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(open(c.x+dx,c.z+dz)){near=true;if(!cellAt(g,c.x+dx,c.z+dz).outdoor)indoor=true;}
      if(near){walls.push([c,indoor||!sky?H:1.05]);if(inChamber(c.x,c.z))dirty.push(c);}
    }
    const wm=new THREE.InstancedMesh(new THREE.BoxGeometry(CELL,1,CELL),wallMat,walls.length);
    walls.forEach(([c,h],i)=>{const p=center(c.x,c.z);wm.setMatrixAt(i,TMP.m.compose(TMP.p.set(p.x,h/2,p.z),TMP.q.identity(),TMP.s.set(1,h,1)));const v=.86+r()*.2;wm.setColorAt(i,new THREE.Color(v,v,v));});
    wm.castShadow=wm.receiveShadow=quality.shadows;wm.computeBoundingSphere();group.add(wm);
    const W=g.w*CELL,D=g.h*CELL,plane=(mat,y,up)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat);m.rotation.x=up?-Math.PI/2:Math.PI/2;m.position.set(W/2,y,D/2);m.receiveShadow=quality.shadows;group.add(m);return m;};
    const ft=floorTexture({base:sky?'#4a4846':'#'+tint.clone().multiplyScalar(.36).getHexString(),repeat:[g.w/2,g.h/2],seed:g.h,asphalt:sky});
    plane(std(0xffffff,.9,.1,{map:ft.map,bumpMap:ft.bump,bumpScale:1,roughnessMap:ft.rough}),0,true);
    if(!sky){const ct=floorTexture({base:'#39403f',repeat:[g.w/2,g.h/2],seed:31});plane(std(0xffffff,.95,0,{map:ct.map}),H,false);}
    else{const cells=g.cells.flat().filter(c=>!c.outdoor&&c.x<=7);for(const c of cells){const p=center(c.x,c.z);batch.add(M.concrete,UNIT,p.x,H+.06,p.z,CELL,.12,CELL);}this.buildSky(group,g,W,D);}
    if(dirty.length)this.buildChamber(group,def.chamber,dirty,quality);
    // Cellules particulières, mobilier, tuyaux.
    for(const c of g.cells.flat()){
      const p=center(c.x,c.z);
      if(c.type==='vent'){batch.add(wallMat,UNIT,p.x,(1.05+H)/2,p.z,CELL,H-1.05,CELL);batch.add(M.yellow,UNIT,p.x,1.03,p.z,CELL+.02,.06,CELL+.02);}
      if(c.type==='window'){const along=open(c.x-1,c.z)&&cellAt(g,c.x-1,c.z).type!=='window'||open(c.x+1,c.z)&&cellAt(g,c.x+1,c.z).type!=='window';const yaw=along?Math.PI/2:0;
        batch.add(M.dark,UNIT,p.x,.4,p.z,CELL,.8,.3,yaw);batch.add(M.dark,UNIT,p.x,H-.25,p.z,CELL,.5,.3,yaw);batch.add(M.steel,UNIT,p.x,1.7,p.z,.06,1.9,.2,yaw,-CELL/2);batch.add(M.glass,UNIT,p.x,1.7,p.z,CELL,1.9,.06,yaw);}
      if(c.type==='prop'){const free=[[0,1,0],[1,0,Math.PI/2],[0,-1,Math.PI],[-1,0,-Math.PI/2]].find(([dx,dz])=>{const n=cellAt(g,c.x+dx,c.z+dz);return n&&n.type==='floor';});
        const model=props[c.prop].model,yaw=(free?.[2]??0)+(model==='rubble'||model==='car'?r()*6:model==='crate'?(r()-.5)*.5:0);this.stamp(batch,model,p,model==='rail'?0:yaw);}
      if(!sky&&c.type==='floor'&&!open(c.x,c.z-1)){ // conduites sous plafond, le long des murs nord
        batch.add(M.rust,CYL,p.x,H-.22,p.z-CELL/2+.16,.11,CELL,.11,0,0,0,0,Math.PI/2);batch.add(M.steel,CYL,p.x,H-.4,p.z-CELL/2+.11,.06,CELL,.06,0,0,0,0,Math.PI/2);if(r()<.3)batch.add(M.dark,UNIT,p.x,H-.3,p.z-CELL/2+.15,.07,.36,.3);}
      if(c.type==='floor'&&!c.outdoor&&r()<(def.threat?.3:.16)){const a=r()*6;batch.add(r()<.5?M.paper:M.concrete,UNIT,p.x+(r()-.5),.012,p.z+(r()-.5),.1+r()*.2,.012+r()*.04,.1+r()*.16,a);}
    }
    for(const d of g.doors)this.buildDoor(group,batch,g,d);
    for(const n of g.nodes)this.buildNode(group,batch,g,n);
    // Signalétique : le code de l'étage face à l'arrivée.
    if(!sky){const s=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.65),new THREE.MeshStandardMaterial({map:signTexture(g.id,def.name.split('— ')[1]),roughness:.7}));this.sign(s,g);group.add(s);}
    def.lights.forEach((l,i)=>{if(i>=this.pool.length)return;const f={...l,light:this.pool[i],p:{x:l.x*CELL,z:l.z*CELL}};f.light.position.set(f.p.x,H-.45,f.p.z);f.light.color.set(l.c);f.light.distance=14;
      const tube=new THREE.Mesh(UNIT,new THREE.MeshBasicMaterial({color:l.c}));tube.scale.set(1.1,.06,.16);tube.position.set(f.p.x,H-.08,f.p.z);if(!(sky&&l.x>8))group.add(tube);f.tube=tube;
      const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:this.glow,color:l.c,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5}));halo.scale.setScalar(2.2);halo.position.set(f.p.x,H-.25,f.p.z);group.add(halo);f.halo=halo;this.fixtures.push(f);});
    for(let i=def.lights.length;i<this.pool.length;i++)this.pool[i].intensity=0;
    batch.flush(group,quality.shadows);
    this.hemi.color.copy(tint);this.hemi.intensity=def.mood.ambient;this.sun.intensity=sky?2.2:0;this.sun.target.position.set(W/2,0,D/2);
    this.fog=new THREE.FogExp2(sky?0x8d6a58:tint.clone().multiplyScalar(.13).getHex(),def.mood.fog);this.scene.fog=this.fog;this.scene.background=this.fog.color;
    this.restore=this.restoreGoal=sim.has('bp000')?1:0;this.applyRestore();
    this.motes(group,W,D,sky);
  }
  sign(mesh,g){ // premier pan de mur nord libre à proximité de l'arrivée
    const [sx,sz]=[Math.floor(g.spawn.x/CELL),Math.floor(g.spawn.z/CELL)];
    for(let d=2;d<9;d++)for(const x of [sx+d,sx-d]){for(let z=sz;z>0;z--){const a=cellAt(g,x,z);if(!a)break;if(a.type==='wall'){if([x-1,x+1].every(k=>cellAt(g,k,z)?.type==='wall'&&cellAt(g,k,z+1)?.type==='floor')){const p=center(x,z);mesh.position.set(p.x,2.25,p.z+CELL/2+.02);return;}break;}if(a.type!=='floor')break;}}
    mesh.visible=false;
  }
  stamp(batch,model,p,yaw){for(const [mat,w,h,d,x,y,z,pitch=0,roll=0] of models[model]??[])batch.add(mat,UNIT,p.x,y,p.z,w,h,d,yaw,x,z,pitch,roll);}
  buildDoor(group,batch,g,d){
    for(const [x,z] of d.cells){
      const p=center(x,z);
      if(d.type==='arc'){const arc=new THREE.Group();const mat=new THREE.LineBasicMaterial({color:0xbfe2ff});for(let k=0;k<3;k++){const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*12),3));arc.add(new THREE.Line(geo,mat));}arc.position.set(p.x,0,p.z);group.add(arc);this.arcs.push({d,arc});
        const pool=new THREE.Mesh(new THREE.CircleGeometry(.85,24),std(0x0c1a20,.05,.6));pool.rotation.x=-Math.PI/2;pool.position.set(p.x,.011,p.z);group.add(pool);continue;}
      const side=cellAt(g,x-1,z)?.type==='wall'&&cellAt(g,x+1,z)?.type==='wall',yaw=side?0:Math.PI/2;
      batch.add(M.dark,UNIT,p.x,(2.25+H)/2,p.z,CELL,H-2.25,.5,yaw);batch.add(M.yellow,UNIT,p.x,2.24,p.z,CELL,.05,.54,yaw);
      for(const s of [-1,1])batch.add(M.dark,UNIT,p.x,1.12,p.z,.1,2.25,.5,yaw,s*(CELL/2-.05));
      const leaf=new THREE.Group();const add=(mat,w,h,dd,X,Y,Z)=>{const m=new THREE.Mesh(UNIT,mat);m.scale.set(w,h,dd);m.position.set(X,Y,Z);m.castShadow=true;leaf.add(m);return m;};
      add(M.paint,CELL-.2,2.2,.1,0,1.1,0);add(M.teal,CELL-.2,.28,.12,0,1.05,0);add(M.dark,.5,.34,.13,0,1.75,0);add(M.steel,.08,.3,.2,.42,1.05,0);
      const light=new THREE.Mesh(UNIT,new THREE.MeshBasicMaterial());light.scale.set(.16,.05,.16);light.position.set(.42,1.3,0);leaf.add(light);
      leaf.rotation.y=yaw;leaf.position.set(p.x,0,p.z);group.add(leaf);this.doors.push({d,leaf,p,yaw,light,t:this.sim.open.has(d.id)?1:0});
    }
  }
  facing(g,n){const [x,z]=n.cell;const dirs=[[0,1,0],[1,0,Math.PI/2],[0,-1,Math.PI],[-1,0,-Math.PI/2]];return (dirs.find(([dx,dz])=>['floor','door'].includes(cellAt(g,x+dx,z+dz)?.type))??dirs[0])[2];}
  buildNode(group,batch,g,n){
    const yaw=this.facing(g,n),p=center(...n.cell),entry={n,yaw,p,objects:[]};this.nodes.set(n.id,entry);
    if(models[n.model])this.stamp(batch,n.model==='lift'||n.model==='stairs'?n.model:n.model,p,yaw);
    const obj=new THREE.Group();obj.position.set(p.x,0,p.z);obj.rotation.y=yaw;group.add(obj);entry.obj=obj;
    const box=(mat,w,h,d,x,y,z)=>{const m=new THREE.Mesh(UNIT,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;obj.add(m);return m;};
    if(screens[n.model]){const [pos,size,tilt]=screens[n.model];const s=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({map:screenTexture([n.label.slice(0,26),'','> EN ATTENTE'])}));s.position.set(...pos);s.rotation.x=tilt;obj.add(s);box(M.black,size[0]+.08,size[1]+.08,.05,0,pos[1],pos[2]-.04).rotation.x=tilt;entry.screen=s;}
    if(n.model==='podOpen'){const lid=new THREE.Group();lid.position.set(-.5,.75,0);const a=new THREE.Mesh(UNIT,M.glass);a.scale.set(1,.3,1.25);a.position.set(.5,.15,0);lid.add(a);const b=new THREE.Mesh(UNIT,M.steel);b.scale.set(1,.05,.08);b.position.set(.5,.3,.6);lid.add(b);obj.add(lid);entry.lid=lid;}
    if(n.model==='gurney'){const t=new THREE.Group();const add=(mat,w,h,d,x,y,z)=>{const m=new THREE.Mesh(UNIT,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;t.add(m);};add(M.steel,.7,.05,1.3,0,.75,0);add(M.linen,.62,.12,1.2,0,.83,0);for(const x of [-.3,.3])for(const z of [-.55,.55])add(M.steel,.04,.74,.04,x,.37,z);add(M.red,.72,.03,.1,0,.9,.2);obj.add(t);entry.gurney=t;}
    if(n.model==='paper'){box(M.paper,.3,.01,.22,0,.02,.35);}
    if(n.model==='pickup'||n.model==='cell'){if(n.model==='cell')this.stamp(batch,'crate',p,yaw);const y=n.model==='cell'?1.2:.16;box(n.heal?M.linen:M.yellow,.34,.2,.24,0,y,0);box(n.heal?M.red:M.green,.12,.04,.25,0,y+.1,0);entry.pick=true;}
    if(n.model==='echo'){const pts=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(Float32Array.from({length:900},()=>0),3)),new THREE.PointsMaterial({color:0x9fd8ff,size:.05,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));const a=pts.geometry.attributes.position,r=rng(3);for(let i=0;i<300;i++){const h=r()*1.7,w=h<1.2?.32:.16;a.setXYZ(i,(r()-.5)*w*2,h,(r()-.5)*w);}obj.add(pts);}
    // Repère discret, toujours au-dessus de l'objet : lisible sans dépendre de la couleur seule.
    const mark=new THREE.Sprite(new THREE.SpriteMaterial({map:this.glow,color:n.clue?0xffe2a0:0x9fffe0,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,opacity:0}));mark.scale.setScalar(.5);const out=n.model==='lift'||n.model==='stairs'?.9:0;mark.position.set(p.x+Math.sin(yaw)*out,1.25,p.z+Math.cos(yaw)*out);group.add(mark);entry.mark=mark;
  }
  buildChamber(group,ch,walls,quality){
    const wt=wallTexture({base:'#4a403a',stripe:'#3a1a14',seed:66,dirty:true});this.grimeMat=std(0xffffff,.95,0,{map:wt.map,bumpMap:wt.bump,bumpScale:5,transparent:true});
    const m=new THREE.InstancedMesh(new THREE.BoxGeometry(CELL+.012,H-.01,CELL+.012),this.grimeMat,walls.length);walls.forEach((c,i)=>{const p=center(c.x,c.z);m.setMatrixAt(i,TMP.m.makeTranslation(p.x,H/2,p.z));});m.computeBoundingSphere();m.receiveShadow=quality.shadows;group.add(m);this.grime=m;
    const w=(ch.x1-ch.x0+1)*CELL,d=(ch.z1-ch.z0+1)*CELL,cx=ch.x0*CELL+w/2,cz=ch.z0*CELL+d/2,ft=floorTexture({base:'#3a302b',seed:13,dirty:true,repeat:[2,2]});
    this.grimeFloor=new THREE.Mesh(new THREE.PlaneGeometry(w,d),std(0xffffff,.7,.1,{map:ft.map,transparent:true}));this.grimeFloor.rotation.x=-Math.PI/2;this.grimeFloor.position.set(cx,.008,cz);group.add(this.grimeFloor);
    this.debris=new THREE.Group();const r=rng(8);for(let i=0;i<26;i++){const b=new THREE.Mesh(UNIT,M.concrete);b.scale.set(.1+r()*.4,.05+r()*.25,.1+r()*.4);b.position.set(cx+(r()-.5)*w*.9,.08,cz+(r()-.5)*d*.9);b.rotation.set(r(),r()*6,r());this.debris.add(b);}group.add(this.debris);
    const n=900,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=cx+(r()-.5)*w;pos[i*3+1]=r()*H;pos[i*3+2]=cz+(r()-.5)*d;}
    this.sparks=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pos,3)),new THREE.PointsMaterial({map:this.glow,color:0xffe9b8,size:.09,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));group.add(this.sparks);
  }
  applyRestore(){if(!this.sim.grid.def.chamber)return;const t=this.restore,e=t*t*(3-2*t);this.grimeMat.opacity=1-e;this.grimeFloor.material.opacity=1-e;this.grime.visible=this.grimeFloor.visible=t<1;this.debris.position.y=-e*.5;this.debris.visible=t<1;
    const g=this.nodes.get('H')?.gurney;if(g){g.rotation.z=(1-e)*1.35;g.position.y=(1-e)*.32;}this.sparks.material.opacity=Math.sin(Math.PI*t)*.9;this.sparks.visible=t>0&&t<1;}
  buildSky(group,g,W,D){
    const dome=new THREE.Mesh(new THREE.SphereGeometry(160,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 p;uniform float t;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 v){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(v);v*=2.1;a*=.5;}return s;}
      void main(){float y=max(p.y,0.);vec3 c=mix(vec3(.58,.34,.22),vec3(.13,.13,.17),pow(y,.45));vec2 u=p.xz/(y+.18);float k=fbm(u*1.3+t*.01);c=mix(c,vec3(.07,.06,.07),smoothstep(.38,.75,k)*smoothstep(0.,.25,y));
      float a=atan(p.z,p.x);float crack=smoothstep(.035,.0,abs(a+.16+.05*fbm(vec2(y*14.,2.)) -.02))*smoothstep(.62,.0,y);c+=vec3(1.3,.28,.07)*crack;c+=vec3(.5,.12,.04)*exp(-abs(a+.14)*5.)*exp(-y*4.);gl_FragColor=vec4(c,1.);}`}));
    dome.position.set(W/2,-4,D/2);group.add(dome);this.dome=dome;
    const r=rng(77),n=420,city=new THREE.InstancedMesh(UNIT,new THREE.MeshStandardMaterial({color:0x2b2523,roughness:1}),n);
    for(let i=0;i<n;i++){const x=W+14+r()*95,z=D/2+(r()-.5)*190,h=3+Math.pow(r(),3)*34*(1-Math.abs(z-D/2)/170);city.setMatrixAt(i,TMP.m.compose(TMP.p.set(x,h/2-15,z),TMP.q.setFromEuler(TMP.e.set((r()-.5)*.05,r()*.3,(r()-.5)*(r()<.15?.4:.03))),TMP.s.set(3+r()*5,h+6,3+r()*5)));}city.computeBoundingSphere();group.add(city);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),std(0x2a2522,1,0));ground.rotation.x=-Math.PI/2;ground.position.set(W+130,-15,D/2);group.add(ground);
    const win=new THREE.Mesh(UNIT,new THREE.MeshBasicMaterial({color:0xffd58a,fog:false}));win.scale.set(.5,.7,.5);win.position.set(W+26,-6,D/2+2);group.add(win);const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:this.glow,color:0xffc870,fog:false,blending:THREE.AdditiveBlending,depthWrite:false}));halo.scale.setScalar(5);halo.position.copy(win.position);group.add(halo);
  }
  motes(group,W,D,sky){const n=sky?900:260,r=rng(5),pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=r()*(W+(sky?30:0));pos[i*3+1]=r()*(sky?9:H);pos[i*3+2]=r()*D;}this.dust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pos,3)),new THREE.PointsMaterial({color:sky?0xcbb6a6:0xcfe0da,size:sky?.05:.016,transparent:true,opacity:sky?.75:.45,depthWrite:false}));this.dustTop=sky?9:H;group.add(this.dust);}
  scan(ids){this.scanned={ids:new Set(ids),until:this.time+6};}
  update(dt,sim,{calm=false}={}){
    this.time+=dt;const t=this.time;
    for(const d of this.doors){const goal=sim.open.has(d.d.id)?1:0;d.t+=(goal-d.t)*(1-Math.exp(-dt*6));const o=d.t*(CELL-.12);d.leaf.position.set(d.p.x+Math.cos(d.yaw)*o,0,d.p.z-Math.sin(d.yaw)*o);d.light.material.color.set(sim.met(d.d.needs)?0x6fffb0:0xff5a3c);}
    for(const {d,arc} of this.arcs){arc.visible=!sim.open.has(d.id);if(arc.visible)for(const l of arc.children){const a=l.geometry.attributes.position;for(let i=0;i<12;i++){const k=i/11;a.setXYZ(i,(Math.random()-.5)*.5+(k-.5)*.8,H-.1-k*(H-.1),(Math.random()-.5)*.5);}a.needsUpdate=true;l.visible=calm||Math.random()>.25;}}
    for(const f of this.fixtures){let k=(!f.needs||sim.has(f.needs))&&(!f.until||!sim.has(f.until))?1:0;
      if(k&&f.pulse)k=.55+.45*Math.sin(t*2.2);if(k&&f.flicker&&!calm)k=Math.sin(t*13+f.x)+Math.sin(t*31)>-.9?1:.15;if(k&&f.flicker&&calm)k=.8;
      let c=f.c;if(f.chamber){c=this.restore>.5?0xffe6bd:f.c;k*=this.restore>.5?1.7:calm?.8:.6+.4*Math.sin(t*9);}
      f.light.intensity=f.i*3*k;f.light.color.set(c);f.tube.material.color.set(c).multiplyScalar(.1+.9*k);f.halo.material.opacity=.42*k;}
    for(const e of this.nodes.values()){
      const done=e.n.sets&&sim.met(e.n.sets)||e.n.clue&&sim.session.cases.BP000?.found.includes(e.n.clue),layer=!e.n.layer||sim.session.reality.layer===e.n.layer;
      if(e.pick)e.obj.visible=!done;if(e.n.layer)e.obj.visible=layer&&!done;
      if(e.lid)e.lid.rotation.z+=((sim.awake?1.9:0)-e.lid.rotation.z)*(1-Math.exp(-dt*2.5));
      if(e.screen)e.screen.material.color.setScalar(sim.met(e.n.needs)?1:.06);
      const scan=this.scanned&&this.scanned.until>t&&this.scanned.ids.has(e.n.id),d=Math.hypot(e.p.x-sim.pos.x,e.p.z-sim.pos.z);
      const near=!done&&layer&&!e.n.spirit&&!e.n.back&&d<4?(4-d)/4*.5:0;e.mark.material.opacity=scan?.95:near*(.7+.3*Math.sin(t*3));e.mark.material.depthTest=!scan;e.mark.scale.setScalar(scan?.8:.42);}
    this.restoreGoal=sim.has('bp000')?1:0;if(this.restore!==this.restoreGoal){this.restore=Math.min(1,this.restore+dt/4.5);this.applyRestore();if(this.sparks){this.sparks.position.y+=dt*.25;}}
    const a=this.dust.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*(this.dustTop>4?.35:.03);if(y<0)y=this.dustTop;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(t*.3+i)*dt*.03);}a.needsUpdate=true;
    if(this.dome)this.dome.material.uniforms.t.value=t;
  }
}
