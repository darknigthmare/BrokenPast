// Applique des rotations exprimées dans les axes du personnage à un squelette glTF quelconque.
import * as THREE from 'three';
import {humanPose} from './gait.mjs';
const E=new THREE.Euler(),DOWN=new THREE.Vector3();
export class HumanRig{
  /** `splay` : écart des bras au corps, en degrés, quand ils pendent. */
  constructor(root,{splay=7}={}){
    this.root=root;this.bones={};root.updateMatrixWorld(true);const inv=new THREE.Quaternion().copy(root.getWorldQuaternion(new THREE.Quaternion())).invert(),pos=b=>root.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
    root.traverse(o=>{if(!o.isBone)return;const rest=inv.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())),parent=inv.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion()));this.bones[o.name]={bone:o,pre:parent.clone().invert(),post:rest,now:new THREE.Quaternion(),frame:null,base:null};});
    const at=n=>pos(this.bones[n].bone),seg=(a,b)=>at(a).distanceTo(at(b));
    this.dims={thigh:seg('thighL','shinL'),shin:seg('shinL','footL'),ankle:at('footL').y};const hips=this.bones.hips;this.hip=hips.bone.position.clone();this.legTop=at('thighL').y-at('hips').y;this.restHip=at('hips');
    // Les bras de la pose de repos sont écartés : on les ramène le long du corps avant d'animer.
    for(const [s,sg] of [['L',1],['R',-1]]){const a=at('upperarm'+s),d=at('forearm'+s).sub(a).normalize(),q=new THREE.Quaternion().setFromUnitVectors(d,DOWN.set(sg*Math.sin(splay*Math.PI/180),-1,.06).normalize());this.bones['upperarm'+s].base=q;const inv2=q.clone().invert();
      // Redresse aussi l'avant-bras pour qu'il pende droit, puis exprime ses flexions dans les axes du corps.
      const f=at('hand'+s).sub(at('forearm'+s)).normalize().applyQuaternion(q),q2=new THREE.Quaternion().setFromUnitVectors(f,DOWN.set(sg*.03,-1,.1).normalize());this.bones['forearm'+s].base=q2;this.bones['forearm'+s].frame=inv2;
      const q3=q2.clone().multiply(q).invert();this.bones['hand'+s].frame=q3;for(const n in this.bones)if(n.startsWith('finger')&&n.endsWith(s))this.bones[n].frame=q3;}
    this.q=new THREE.Quaternion();this.q2=new THREE.Quaternion();
  }
  turn(name,r,k){const b=this.bones[name];if(!b)return;const q=this.q.setFromEuler(E.set(r[0],r[1],r[2],'YXZ'));if(b.base)q.multiply(b.base);if(b.frame)q.premultiply(b.frame).multiply(this.q2.copy(b.frame).invert());q.premultiply(b.pre).multiply(b.post);b.bone.quaternion.slerp(q,k);}
  apply(state,dt,smooth=14){
    const {pose,hip}=humanPose(state,this.dims),k=this.ready?1-Math.exp(-dt*smooth):1;
    for(const n in pose)this.turn(n,pose[n],k);
    const y=hip-this.legTop-this.restHip.y;this.y=this.ready?this.y+(y-this.y)*k:y;this.ready=true;
    // Le bassin est enfant de l'armature : on convertit le décalage vertical dans son repère.
    const b=this.bones.hips;b.bone.position.copy(this.hip).add(DOWN.set(0,this.y,0).applyQuaternion(b.pre));
  }
}
