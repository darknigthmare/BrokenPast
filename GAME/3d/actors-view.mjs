import * as THREE from 'three';
import {faceTexture} from './textures.mjs';
import {mats} from './world-view.mjs';
const UNIT=new THREE.BoxGeometry(1,1,1),lerpAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const limb=(r,l,mat)=>{const g=new THREE.Group(),m=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,4,8),mat);m.position.y=-l/2;m.castShadow=true;g.add(m);return g;};
/** X23-001 : quadrupède compact, écran expressif, démarche diagonale à deux segments. */
export class X23View{
  constructor(scene){
    const g=this.group=new THREE.Group();scene.add(g);this.body=new THREE.Group();this.body.position.y=.44;g.add(this.body);
    const box=(p,mat,w,h,d,x,y,z)=>{const m=new THREE.Mesh(UNIT,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;p.add(m);return m;};
    const hull=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.34,6,14),mats.paint);hull.rotation.x=Math.PI/2;hull.scale.x=1.2;hull.castShadow=true;this.body.add(hull);
    box(this.body,mats.dark,.3,.1,.5,0,.16,.02);box(this.body,mats.yellow,.47,.03,.1,0,.02,.1);box(this.body,mats.dark,.12,.12,.16,0,.2,.22);
    this.head=new THREE.Group();this.head.position.set(0,.12,-.36);this.body.add(this.head);box(this.head,mats.dark,.4,.27,.18,0,0,0);box(this.head,mats.paint,.44,.05,.2,0,.15,0);
    this.face=faceTexture();this.face.set('calm');const screen=new THREE.Mesh(new THREE.PlaneGeometry(.35,.215),new THREE.MeshBasicMaterial({map:this.face.texture}));screen.position.z=-.095;screen.rotation.y=Math.PI;this.head.add(screen);
    for(const x of [-.16,.16]){const a=box(this.head,mats.steel,.015,.18,.015,x,.25,.04);a.rotation.z=-x;}
    this.lamp=new THREE.PointLight(0x9ff2e6,0,5,2);this.lamp.position.set(0,.1,-.5);this.body.add(this.lamp);
    this.legs=[];for(const x of [-.24,.24])for(const z of [-.22,.24]){const hip=limb(.045,.2,mats.steel);hip.position.set(x,.38,z);const knee=limb(.035,.18,mats.dark);knee.position.y=-.2;hip.add(knee);const foot=box(knee,mats.black,.09,.04,.13,0,-.2,-.02);foot.castShadow=false;g.add(hip);this.legs.push({hip,knee,phase:(x<0)===(z<0)?0:Math.PI});}
    this.phase=0;this.blink=3;this.yaw=0;
  }
  update(dt,t,sim,talking){
    const on=sim.has('x23'),shown=on||sim.floor==='B4';this.group.visible=shown;if(!shown)return;
    if(!on){const n=sim.grid.nodes.find(x=>x.id==='X');this.group.position.set(n.x,.12,n.z);this.face.set('sleep');this.lamp.intensity=0;this.body.position.y=.24;for(const l of this.legs){l.hip.rotation.x=1.2;l.knee.rotation.x=-2.2;}return;}
    const r=sim.robot;this.group.position.set(r.x,0,r.z);const look=Math.atan2(-(sim.pos.x-r.x),-(sim.pos.z-r.z));this.yaw=lerpAngle(this.yaw,r.moving?r.yaw??0:look,1-Math.exp(-dt*6));this.group.rotation.y=this.yaw;
    if(r.moving)this.phase+=dt*13;const crouch=sim.threatActive?.08:0;
    this.body.position.y=.44-crouch+Math.sin(r.moving?this.phase*2:t*1.6)*(r.moving?.014:.006);this.body.rotation.z=r.moving?Math.sin(this.phase)*.03:0;
    for(const l of this.legs){const s=r.moving?Math.sin(this.phase+l.phase):0,c=r.moving?Math.max(0,Math.cos(this.phase+l.phase)):0;l.hip.rotation.x=.35+s*.45;l.knee.rotation.x=-.7-c*.6;}
    this.head.rotation.x=talking?Math.sin(t*9)*.05:Math.sin(t*.7)*.04;this.head.rotation.y=Math.sin(t*.5)*.12;
    this.blink-=dt;if(this.blink<-.12)this.blink=2+Math.random()*4;this.face.set(sim.danger?'alert':this.blink<0?'blink':talking?'happy':'calm');
    this.lamp.intensity=sim.threatActive?.5:1.6;
  }
}
const ghostShader={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},dissolve:{value:0},tint:{value:new THREE.Color(0x8fd8ea)}},
  vertexShader:'varying vec3 n,v,w;uniform float t;void main(){vec3 p=position;p.x+=sin(p.y*7.+t*1.7)*.008;vec4 m=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec3 n,v,w;uniform float t,dissolve;uniform vec3 tint;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){float f=pow(1.-abs(dot(n,v)),1.7);float k=ns(w*9.+vec3(0,-t*.5,0));float edge=k-dissolve*1.25+.12;if(edge<0.)discard;float rim=smoothstep(.12,.0,edge)*step(.01,dissolve);float foot=smoothstep(.0,.55,w.y);gl_FragColor=vec4(mix(tint,vec3(1.,.9,.65),clamp(rim+dissolve*.7,0.,1.)),(f*.85+.1+rim)*foot*(.75+.25*k));}`};
/** Mara Venn : silhouette humaine lisible (blouse, chignon, mains), penchée sur un lit vide. */
export class MaraView{
  constructor(scene){
    const g=this.group=new THREE.Group();scene.add(g);const mat=this.mat=new THREE.ShaderMaterial(ghostShader);
    const coat=new THREE.Mesh(new THREE.LatheGeometry([[.27,.28],[.25,.6],[.17,.95],[.19,1.15],[.2,1.3],[.12,1.4],[.055,1.43],[.055,1.5]].map(p=>new THREE.Vector2(...p)),24),mat);coat.scale.z=.68;
    this.torso=new THREE.Group();this.torso.add(coat);const head=new THREE.Mesh(new THREE.SphereGeometry(.115,20,16),mat);head.scale.set(.88,1.12,1);head.position.y=1.61;const bun=new THREE.Mesh(new THREE.SphereGeometry(.042,12,10),mat);bun.position.set(0,1.74,.07);this.torso.add(head,bun);
    this.arms=[];for(const s of [-1,1]){const a=limb(.04,.3,mat);a.position.set(s*.21,1.3,0);const f=limb(.032,.28,mat);f.position.y=-.32;a.add(f);const h=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),mat);h.position.y=-.33;f.add(h);this.torso.add(a);this.arms.push({a,f});}
    for(const s of [-1,1]){const l=limb(.06,.5,mat);l.position.set(s*.09,.6,0);this.torso.add(l);}g.add(this.torso);
    this.light=new THREE.PointLight(0x8fd8ea,0,5,2);this.light.position.y=1.3;g.add(this.light);this.leaving=-1;
  }
  release(){this.leaving=0;}
  update(dt,t,sim){
    const n=sim.grid.nodes.find(x=>x.spirit),gone=sim.has('bp000');if(!n||gone&&this.leaving<0){this.group.visible=false;this.light.intensity=0;return;}
    this.group.visible=true;this.group.position.set(n.x,Math.sin(t*1.1)*.03,n.z);this.mat.uniforms.t.value=t;
    if(this.leaving>=0){this.leaving+=dt/5;this.mat.uniforms.dissolve.value=this.leaving;this.torso.rotation.x*=1-dt*2;this.light.intensity=6*Math.max(0,1-this.leaving);this.light.color.set(0xffe2b0);for(const {a,f} of this.arms){a.rotation.x*=1-dt*2;f.rotation.x*=1-dt*2;}if(this.leaving>1){this.leaving=-1;this.group.visible=false;}return;}
    this.mat.uniforms.dissolve.value=0;this.light.color.set(0x8fd8ea);this.light.intensity=3+Math.sin(t*2)*.6;
    const near=Math.hypot(sim.pos.x-n.x,sim.pos.z-n.z)<3.2,yaw=near?Math.atan2(-(sim.pos.x-n.x),-(sim.pos.z-n.z)):Math.PI/2+Math.sin(t*.2)*.5;this.group.rotation.y=lerpAngle(this.group.rotation.y,yaw,1-Math.exp(-dt*2));
    const bend=near?-.05:-.42;this.torso.rotation.x+=(bend-this.torso.rotation.x)*(1-Math.exp(-dt*2));this.arms.forEach(({a,f},i)=>{a.rotation.x=near?.1:1.1+Math.sin(t*1.8+i*2)*.25;f.rotation.x=near?.5:.5;});
  }
}
/** Écorché : trop grand, sans yeux, la tête qui cherche le son avant le corps. */
export class FlayedView{
  constructor(scene){
    const g=this.group=new THREE.Group();scene.add(g);const flesh=this.flesh=new THREE.MeshStandardMaterial({color:0x6e2a22,roughness:.34,metalness:.05,emissive:0x1a0402}),bone=new THREE.MeshStandardMaterial({color:0xa8937c,roughness:.6});
    this.spine=new THREE.Group();this.spine.position.y=1.08;g.add(this.spine);
    const add=(p,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;p.add(m);return m;};
    add(this.spine,new THREE.CapsuleGeometry(.14,.3,6,12),flesh,0,.1,0,1.1,1,.75);this.chest=new THREE.Group();this.chest.position.y=.34;this.spine.add(this.chest);add(this.chest,new THREE.CapsuleGeometry(.19,.22,6,14),flesh,0,.14,0,1.25,1,.8);
    for(let i=0;i<5;i++)for(const s of [-1,1]){const rib=add(this.chest,new THREE.TorusGeometry(.17-i*.008,.012,5,12,2.1),bone,s*.06,.28-i*.075,-.02);rib.rotation.set(1.4,0,s>0?-.5:2.1);}
    for(let i=0;i<8;i++)add(i<4?this.spine:this.chest,new THREE.ConeGeometry(.02,.09,5),bone,0,i<4?-.05+i*.1:-.02+(i-4)*.1,.15).rotation.x=1.3;
    this.neck=new THREE.Group();this.neck.position.set(0,.4,-.04);this.chest.add(this.neck);add(this.neck,new THREE.CapsuleGeometry(.05,.16,4,8),flesh,0,.07,0);this.head=new THREE.Group();this.head.position.y=.22;this.neck.add(this.head);add(this.head,new THREE.SphereGeometry(.12,18,14),flesh,0,.06,-.02,.82,1.25,1);this.jaw=new THREE.Group();this.jaw.position.set(0,-.01,-.02);this.head.add(this.jaw);add(this.jaw,new THREE.SphereGeometry(.075,12,8),flesh,0,-.05,-.06,.9,.6,1);
    for(let i=0;i<7;i++)add(this.head,new THREE.ConeGeometry(.009,.05,4),bone,-.045+i*.015,-.03,-.125).rotation.x=Math.PI;
    this.arms=[];this.legs=[];for(const s of [-1,1]){const a=limb(.048,.5,flesh);a.position.set(s*.27,.28,0);const f=limb(.036,.56,flesh);f.position.y=-.52;a.add(f);for(let k=0;k<4;k++){const c=add(f,new THREE.ConeGeometry(.013,.24,5),bone,-.03+k*.02,-.66,0);c.rotation.x=Math.PI;}this.chest.add(a);this.arms.push({a,f,s});
      const l=limb(.065,.46,flesh);l.position.set(s*.11,1.05,0);const k=limb(.045,.46,flesh);k.position.y=-.5;l.add(k);g.add(l);this.legs.push({l,k,s});}
    this.phase=0;this.yaw=0;this.twitch=0;
  }
  update(dt,t,sim,spectral){
    const c=sim.creature;this.group.visible=!!c;if(!c)return;const mode=sim.session.creature.mode;this.group.position.set(c.x,0,c.z);this.yaw=lerpAngle(this.yaw,c.yaw??0,1-Math.exp(-dt*5));this.group.rotation.y=this.yaw;
    const speed={PATROL:1,SEARCH:1.3,INVESTIGATE:2.2,CHASE:3.3}[mode];if(c.moving)this.phase+=dt*(2.2+speed*2.4);const s=Math.sin(this.phase),hunch=mode==='CHASE'?-.85:mode==='INVESTIGATE'?-.6:-.34;
    this.spine.rotation.x+=(hunch-this.spine.rotation.x)*(1-Math.exp(-dt*4));this.spine.position.y=1.08+(c.moving?Math.abs(s)*.05:Math.sin(t*1.4)*.015);
    for(const {l,k,s:d} of this.legs){const q=c.moving?Math.sin(this.phase+(d>0?0:Math.PI)):.1*d;l.rotation.x=.15+q*.55;k.rotation.x=-.45-Math.max(0,-q)*.7;}
    for(const {a,f,s:d} of this.arms){a.rotation.x=(mode==='CHASE'?1.3:.55)+(c.moving?Math.sin(this.phase+(d>0?Math.PI:0))*.4:Math.sin(t+d)*.06);a.rotation.z=d*.16;f.rotation.x=.35;}
    this.twitch-=dt;if(this.twitch<0){this.twitch=.4+Math.random()*(mode==='PATROL'?2.4:.7);this.tilt=(Math.random()-.5)*1.5;this.turn=(Math.random()-.5)*1.3;}
    this.neck.rotation.z+=((this.tilt??0)-this.neck.rotation.z)*(1-Math.exp(-dt*16));this.neck.rotation.y+=((this.turn??0)-this.neck.rotation.y)*(1-Math.exp(-dt*12));this.neck.rotation.x=-hunch*.8;this.jaw.rotation.x=mode==='CHASE'?.7:.15+Math.sin(t*3)*.08;
    this.flesh.emissive.set(spectral?0x3aa6ff:0x1a0402);this.flesh.depthTest=!spectral;
  }
}
export class CapsuleView{constructor(scene){this.scene=scene;this.list=[];}
  add(p){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffc36a}));m.position.set(p.x,.08,p.z);this.scene.add(m);this.list.push({m,ttl:6});}
  clear(){for(const c of this.list)this.scene.remove(c.m);this.list=[];}
  update(dt,t){for(const c of this.list){c.ttl-=dt;c.m.scale.setScalar(1+.5*Math.abs(Math.sin(t*14)));if(c.ttl<=0){this.scene.remove(c.m);c.m.geometry.dispose();c.m.material.dispose();}}this.list=this.list.filter(c=>c.ttl>0);}}
