import * as THREE from 'three';
import {faceTexture} from './textures.mjs';
import {HumanRig} from './rig.mjs';
import {facing} from './world-view.mjs';
import {cycleLength,quadLeg,quadPhase,solveLeg} from './gait.mjs';
const lerpAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k,ease=(a,b,dt,s)=>a+(b-a)*(1-Math.exp(-dt*s)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const materials=(root,f)=>root.traverse(o=>{if(o.isMesh)f(o.material,o);});
/** Distance réellement parcourue depuis l'image précédente : la foulée en dépend, pas de l'horloge. */
class Stride{constructor(){this.p=null;}step(p,dt){const d=this.p?Math.hypot(p.x-this.p.x,p.z-this.p.z):0;this.p={x:p.x,z:p.z};const jump=d>1.5;return {d:jump?0:d,v:jump||!dt?0:d/dt};}}
/** Sujet 666 : visible à la troisième personne. Combinaison de stase, puis tenue du vestiaire. */
export class PlayerView{
  constructor(scene,models){
    this.group=new THREE.Group();scene.add(this.group);this.outfits=['stase','six'].map(n=>{const m=models[n];this.group.add(m.holder);return {holder:m.holder,rig:new HumanRig(m.root)};});
    this.stride=new Stride();this.phase=this.amount=this.run=this.crouch=this.yaw=0;this.opacity=1;this.reach=0;
  }
  gesture(){this.reach=1;}
  update(dt,t,sim,{yaw,pitch,visible}){
    const {d,v}=this.stride.step(sim.pos,dt),on=sim.awake&&visible;this.group.visible=on;const moving=v>.15;
    this.amount=ease(this.amount,moving?clamp(v/1.6,.35,1):0,dt,10);this.run=ease(this.run,sim.moving==='sprint'?1:0,dt,7);this.crouch=ease(this.crouch,sim.crouching?1:0,dt,9);
    const len=this.crouch>.5?cycleLength.crouch:cycleLength.walk+(cycleLength.sprint-cycleLength.walk)*this.run;this.phase=(this.phase+d/len)%1;
    if(d>1e-4){const p=sim.pos;this.heading=Math.atan2(-(p.x-(this.last?.x??p.x)),-(p.z-(this.last?.z??p.z)));}this.last={...sim.pos};
    // Le corps suit la marche ; à l'arrêt il ne pivote que si le regard sort du champ du cou.
    const off=wrap(yaw-this.yaw),goal=moving?this.heading??yaw:Math.abs(off)>1.15||this.reach>.2?yaw:this.yaw;this.yaw=lerpAngle(this.yaw,goal,1-Math.exp(-dt*(moving?11:6)));
    this.reach=Math.max(0,this.reach-dt*1.7);if(!on)return;
    this.group.position.set(sim.pos.x,0,sim.pos.z);this.group.rotation.y=this.yaw;const which=sim.has('vetements')?1:0,hurt=1-clamp(sim.session.survivor.health/60,0,1);
    this.outfits.forEach((o,i)=>{o.holder.visible=i===which;if(i===which)o.rig.apply({phase:this.phase,amount:this.amount,run:this.run,crouch:this.crouch,t,limp:hurt,hunch:hurt*9+(sim.danger?6:0),reach:Math.sin(Math.PI*Math.min(1,this.reach))*.75,look:{yaw:clamp(wrap(yaw-this.yaw),-1.1,1.1),pitch:clamp(pitch,-.6,.6)}},dt);});
  }
}
/** X23-001 : coque rigide articulée ; les pieds suivent le sol par cinématique inverse. */
export class X23View{
  constructor(scene,models){
    const g=this.group=new THREE.Group();scene.add(g);g.add(models.x23.holder);this.n={};models.x23.root.traverse(o=>{if(o.name)this.n[o.name]??=o;});this.rest={body:this.n.body.position.clone()};
    this.face=faceTexture();this.face.set('calm');const screen=new THREE.Mesh(new THREE.PlaneGeometry(.2,.118),new THREE.MeshBasicMaterial({map:this.face.texture}));screen.position.set(0,.0245,-.1345);screen.rotation.y=Math.PI;this.n.head.add(screen);this.screen=screen;
    this.lamp=new THREE.PointLight(0x9ff2e6,0,5,2);this.lamp.position.set(0,.12,-.45);this.n.body.add(this.lamp);
    this.legs=['FL','FR','BL','BR'].map(k=>({hip:this.n['hip_'+k],knee:this.n['knee_'+k],phase:quadPhase(k[0]==='F',k[1]==='L')}));this.hipY=this.legs[0].hip.position.y;
    this.stride=new Stride();this.phase=0;this.amount=0;this.blink=3;this.yaw=0;this.h=this.hipY-.045;
  }
  update(dt,t,sim,talking){
    const on=sim.has('x23'),shown=on||sim.floor==='B4';this.group.visible=shown;if(!shown)return;const {n}=this;
    if(!on){const b=sim.grid.nodes.find(x=>x.id==='X');this.group.position.set(b.x,.2-this.hipY+.17,b.z);this.group.rotation.y=facing(sim.grid,b)+Math.PI;this.face.set('sleep');this.lamp.intensity=0;n.head.rotation.set(-.32,0,0);for(const l of this.legs){const s=solveLeg(.02,.17,.205,.205);l.hip.rotation.x=s.hip;l.knee.rotation.x=s.knee;}return;}
    const r=sim.robot,{d,v}=this.stride.step(r,dt),moving=v>.1,look=Math.atan2(-(sim.pos.x-r.x),-(sim.pos.z-r.z)),before=this.yaw;this.yaw=lerpAngle(this.yaw,r.moving?r.yaw??0:look,1-Math.exp(-dt*6));
    // Pivoter sur place fait aussi marcher les pattes.
    const turn=Math.abs(wrap(this.yaw-before))*.22;this.amount=ease(this.amount,moving||turn>.0015?1:0,dt,9);const stride=moving?clamp(v*.13,.14,.4):.12;this.phase=(this.phase+(d+turn)/(stride/.58))%1;
    const height=this.hipY-(sim.threatActive?.1:.04)+(moving?Math.sin(this.phase*4*Math.PI)*.006:Math.sin(t*1.6)*.004);this.h=ease(this.h,height,dt,8);this.group.position.set(r.x,this.h-this.hipY,r.z);this.group.rotation.y=this.yaw;
    for(const l of this.legs){const s=quadLeg((this.phase+l.phase)%1,{amount:this.amount,stride,height:this.h});l.hip.rotation.x=s.hip;l.knee.rotation.x=s.knee;}
    n.body.rotation.z=Math.sin(this.phase*2*Math.PI)*.022*this.amount;n.body.rotation.x=Math.cos(this.phase*4*Math.PI)*.008*this.amount;
    const dist=Math.hypot(sim.pos.x-r.x,sim.pos.z-r.z),up=clamp(Math.atan2((sim.crouching?.9:1.55)-.6,Math.max(.6,dist)),0,.75);n.head.rotation.x=ease(n.head.rotation.x,(moving?0:up)+(talking?Math.sin(t*9)*.05:Math.sin(t*.7)*.03),dt,5);n.head.rotation.y=Math.sin(t*.5)*.1;n.head.rotation.z=talking?Math.sin(t*2.2)*.09:0;
    this.blink-=dt;if(this.blink<-.12)this.blink=2+Math.random()*4;this.face.set(sim.danger?'alert':this.blink<0?'blink':talking?'happy':'calm');this.lamp.intensity=sim.threatActive?.5:1.6;
  }
}
/** Rend un matériau PBR spectral : translucide, bordé de lumière, dissoluble ; le visage et les plis restent lisibles. */
function spectral(mat){
  const u={t:{value:0},dissolve:{value:0}};Object.assign(mat,{transparent:true,depthWrite:true,metalness:0});
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform float t,dissolve;
float gh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <opaque_fragment>',`float k=gn(vW*9.+vec3(0,-t*.5,0)),edge=k-dissolve*1.25+.12;if(edge<0.)discard;
float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2),burn=smoothstep(.12,0.,edge)*step(.01,dissolve),foot=smoothstep(.02,.65,vW.y);
vec3 tone=vec3(.44,.78,.9);float lum=dot(diffuseColor.rgb,vec3(.3,.55,.15));float form=.35+.65*max(dot(normal,normalize(vec3(.35,.75,.55))),0.);outgoingLight=outgoingLight*.22+mix(tone*(pow(lum,1.2)*.36*form+.015),vec3(1.,.86,.6)*(lum+.25),dissolve)+tone*fres*.55+vec3(1.,.85,.5)*burn;
diffuseColor.a=clamp(.68+fres*.32+burn,0.,1.)*foot*(.82+.18*k);
#include <opaque_fragment>`);};
  return u;
}
/** Mara Venn : penchée sur un lit vide, elle se redresse quand on approche. */
export class MaraView{
  constructor(scene,models){
    const g=this.group=new THREE.Group();scene.add(g);g.add(models.mara.holder);this.rig=new HumanRig(models.mara.root,{splay:9});materials(models.mara.root,(m,o)=>{o.castShadow=false;this.u=spectral(m);});
    this.light=new THREE.PointLight(0x8fd8ea,0,5,2);this.light.position.set(0,1.3,-.5);g.add(this.light);this.leaving=-1;this.near=0;
  }
  release(){this.leaving=0;}
  update(dt,t,sim){
    const n=sim.grid.nodes.find(x=>x.spirit),gone=sim.has('bp000');if(!n||gone&&this.leaving<0){this.group.visible=false;this.light.intensity=0;return;}
    this.group.visible=true;this.u.t.value=t;const dx=sim.pos.x-n.x,dz=sim.pos.z-n.z,close=Math.hypot(dx,dz)<3.2||this.leaving>=0;this.near=ease(this.near,close?1:0,dt,1.8);
    if(this.leaving>=0){this.leaving+=dt/5;this.light.intensity=6*Math.max(0,1-this.leaving);this.light.color.set(0xffe2b0);if(this.leaving>1){this.leaving=-1;this.group.visible=false;return;}}
    else{this.light.color.set(0x8fd8ea);this.light.intensity=1.6+Math.sin(t*2)*.3;}
    this.u.dissolve.value=Math.max(0,this.leaving);this.group.position.set(n.x,.04+Math.sin(t*1.1)*.025+Math.max(0,this.leaving)*.18,n.z);
    const yaw=close?Math.atan2(-dx,-dz):Math.PI/2+Math.sin(t*.2)*.5;this.group.rotation.y=lerpAngle(this.group.rotation.y,yaw,1-Math.exp(-dt*2));const far=1-this.near;
    this.rig.apply({t,bend:far*34,reach:far*(.62+Math.sin(t*1.8)*.1),look:{yaw:far*Math.sin(t*.6)*.35,pitch:this.leaving>=0?.3:-far*.35}},dt,5);
  }
}
/** Écorché : trop grand, sans yeux, la tête qui cherche le son avant le corps. */
export class FlayedView{
  constructor(scene,models){const g=this.group=new THREE.Group();scene.add(g);g.add(models.ecorche.holder);this.rig=new HumanRig(models.ecorche.root,{splay:13});this.mats=[];materials(models.ecorche.root,m=>this.mats.push(m));this.stride=new Stride();this.phase=this.amount=this.run=this.yaw=0;this.hunch=20;this.reach=0;this.twitch=0;this.look={yaw:0,pitch:0};this.goal={yaw:0,pitch:0,roll:0};}
  update(dt,t,sim,seen){
    const c=sim.creature;this.group.visible=!!c;if(!c){this.stride.p=null;return;}const mode=sim.session.creature.mode,{d,v}=this.stride.step(c,dt),chase=mode==='CHASE';
    this.group.position.set(c.x,0,c.z);this.yaw=lerpAngle(this.yaw,c.yaw??0,1-Math.exp(-dt*5));this.group.rotation.y=this.yaw;
    this.amount=ease(this.amount,v>.1?clamp(v/1.4,.45,1):0,dt,8);this.run=ease(this.run,chase?.85:mode==='INVESTIGATE'?.35:0,dt,4);this.phase=(this.phase+d/(1.5+this.run*1.6))%1;
    this.hunch=ease(this.hunch,chase?46:mode==='INVESTIGATE'?34:c.stun>0?52:22,dt,4);this.reach=ease(this.reach,chase?.95:mode==='INVESTIGATE'?.4:.12,dt,4);
    this.twitch-=dt;if(this.twitch<0){this.twitch=.35+Math.random()*(mode==='PATROL'?2.6:.7);this.goal={yaw:(Math.random()-.5)*(chase?.5:1.9),pitch:(Math.random()-.4)*.6,roll:(Math.random()-.5)*.9};}
    for(const k of ['yaw','pitch'])this.look[k]=ease(this.look[k],this.goal[k],dt,15);this.roll=ease(this.roll??0,this.goal.roll,dt,15);
    this.rig.apply({phase:this.phase,amount:this.amount,run:this.run,crouch:.12+this.run*.1,t,hunch:this.hunch,reach:this.reach,limp:.55,look:this.look},dt,18);
    const k=1-Math.exp(-dt*12);this.rig.turn('neck2',[-.25,this.look.yaw*.3,this.roll],k);this.rig.turn('jaw',[(chase?.3:-.22)+Math.sin(t*3)*.05,0,Math.sin(t*1.3)*.04],k);
    for(const m of this.mats){m.emissive.set(seen?0x1a66aa:0);m.depthTest=!seen;}
  }
}
export class CapsuleView{constructor(scene){this.scene=scene;this.list=[];}
  add(p){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffc36a}));m.position.set(p.x,.08,p.z);this.scene.add(m);this.list.push({m,ttl:6});}
  clear(){for(const c of this.list)this.scene.remove(c.m);this.list=[];}
  update(dt,t){for(const c of this.list){c.ttl-=dt;c.m.scale.setScalar(1+.5*Math.abs(Math.sin(t*14)));if(c.ttl<=0){this.scene.remove(c.m);c.m.geometry.dispose();c.m.material.dispose();}}this.list=this.list.filter(c=>c.ttl>0);}}
