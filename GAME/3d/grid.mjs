// Géométrie pure : collisions, vue, son et chemins partagent la même grille que le rendu.
import {CELL,props} from './level-data.mjs';
export const center=(cx,cz)=>({x:(cx+.5)*CELL,z:(cz+.5)*CELL});
export const cellOf=p=>[Math.floor(p.x/CELL),Math.floor(p.z/CELL)];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const key=(x,z)=>x+','+z;
export function parseLevel(id,def){
  const h=def.map.length,w=def.map[0].length,nodes=[],doors=[];let spawn=null,back=null;
  const cells=def.map.map((row,z)=>[...row].map((ch,x)=>{
    const c={ch,x,z,type:'floor'};
    if(ch==='#')c.type='wall';
    else if(ch==='W')c.type='window';
    else if(ch==='n')c.type='vent';
    else if(ch===',')c.outdoor=true;
    else if(ch==='@')spawn=center(x,z);
    else if(ch==='&')back=center(x,z);
    else if(/[1-9]/.test(ch)){
      c.type='door';c.door=ch;
      const prior=doors.find(d=>d.id===ch);
      if(prior)prior.cells.push([x,z]);else doors.push({id:ch,cells:[[x,z]],...def.doors[ch]});
    }else if(/[A-Z]/.test(ch)){
      if(!def.nodes[ch])throw Error(`${id}: interaction ${ch} sans données`);
      c.type='node';c.node=ch;nodes.push({id:ch,cell:[x,z],...center(x,z),...def.nodes[ch]});
    }else if(props[ch]){c.type='prop';c.prop=ch;}
    else if(ch!=='.')throw Error(`${id}: symbole inconnu ${ch}`);
    return c;
  }));
  // Dédoublonnage : une lettre = une interaction.
  if(new Set(nodes.map(n=>n.id)).size!==nodes.length)throw Error(`${id}: interaction dupliquée`);
  return {id,def,w,h,cells,nodes,doors,spawn,back:back??spawn};
}
export const cellAt=(g,x,z)=>g.cells[z]?.[x]??null;
const passNode=new Set(['spirit','echo','pickup']);
/** `open` : Set des portes franchissables ; `crouch` : peut emprunter un passage bas. */
export function walkable(g,x,z,{open=new Set(),crouch=false}={}){
  const c=cellAt(g,x,z);if(!c)return false;
  if(c.type==='floor')return true;
  if(c.type==='door')return open.has(c.door);
  if(c.type==='vent')return crouch;
  if(c.type==='node')return passNode.has(g.def.nodes[c.node].model);
  return false;
}
export function opaque(g,x,z,open=new Set()){
  const c=cellAt(g,x,z);if(!c)return true;
  if(c.type==='wall'||c.type==='vent')return true;
  if(c.type==='door')return !open.has(c.door)&&g.def.doors[c.door].type!=='arc';
  if(c.type==='prop')return props[c.prop].tall;
  return false;
}
export function lineOfSight(g,a,b,open){
  const d=dist(a,b),steps=Math.max(1,Math.ceil(d/.18));
  for(let i=1;i<steps;i++){const t=i/steps;if(opaque(g,...cellOf({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}),open))return false;}
  return true;
}
/** Objets interactifs plus hauts que le regard : ils n'arrêtent pas la vue des créatures, mais la caméra ne doit pas les traverser. */
const tallNodes=new Set(['lift','stairs','rack','shelf','machine','generator','generatorCtl','breaker','locker','morgue','panel','console','x23bay']);
/**
 * Bras de caméra : distance libre derrière `p` dans la direction (dx,dz), avec une marge pour ne jamais voir à travers un mur.
 * Vitres et mobilier haut arrêtent aussi la caméra ; le mobilier bas la laisse passer au-dessus.
 */
export function cameraArm(g,p,dx,dz,max,open,pad=.22){
  const clear=(x,z)=>{const c=cellAt(g,...cellOf({x,z}));return !!c&&!opaque(g,c.x,c.z,open)&&c.type!=='window'&&!(c.type==='node'&&tallNodes.has(g.def.nodes[c.node].model));};
  const nx=-dz,nz=dx;let free=0;
  for(let d=.06;d<=max+1e-6;d+=.06){const x=p.x+dx*(d+pad),z=p.z+dz*(d+pad);if(!clear(x,z)||!clear(x+nx*pad,z+nz*pad)||!clear(x-nx*pad,z-nz*pad))break;free=d;}
  return Math.min(free,max);
}
function blockedCircle(g,x,z,r,opts){
  for(let cz=Math.floor((z-r)/CELL);cz<=Math.floor((z+r)/CELL);cz++)for(let cx=Math.floor((x-r)/CELL);cx<=Math.floor((x+r)/CELL);cx++){
    if(walkable(g,cx,cz,opts))continue;
    const nx=Math.max(cx*CELL,Math.min(x,(cx+1)*CELL)),nz=Math.max(cz*CELL,Math.min(z,(cz+1)*CELL));
    if((x-nx)**2+(z-nz)**2<r*r)return true;
  }
  return false;
}
/** Glissement le long des murs : chaque axe est testé séparément. */
export function moveCircle(g,p,dx,dz,r,opts){
  const out={x:p.x,z:p.z};
  if(!blockedCircle(g,out.x+dx,out.z,r,opts))out.x+=dx;
  if(!blockedCircle(g,out.x,out.z+dz,r,opts))out.z+=dz;
  return out;
}
const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
/** A* ; `cost(x,z)` renvoie Infinity si infranchissable, sinon le coût d'entrée de la case. */
export function search(g,from,to,cost,{near=false}={}){
  const s=key(...from),goal=key(...to),open=[{k:s,c:from,g:0,f:0}],best=new Map([[s,0]]),prev=new Map(),done=new Set();
  const heur=(x,z)=>{const a=Math.abs(x-to[0]),b=Math.abs(z-to[1]);return Math.max(a,b)+.414*Math.min(a,b);};
  while(open.length){
    let bi=0;for(let i=1;i<open.length;i++)if(open[i].f<open[bi].f)bi=i;
    const n=open.splice(bi,1)[0];if(done.has(n.k))continue;done.add(n.k);
    if(n.k===goal||near&&Math.max(Math.abs(n.c[0]-to[0]),Math.abs(n.c[1]-to[1]))<=1&&(n.c[0]===to[0]||n.c[1]===to[1])){
      const path=[n.c];let k=n.k;while(prev.has(k)){const p=prev.get(k);path.unshift(p.c);k=p.k;}
      return {path,cost:n.g};
    }
    for(const [dx,dz,len] of DIRS){
      const x=n.c[0]+dx,z=n.c[1]+dz,k=key(x,z);if(done.has(k))continue;
      const enter=cost(x,z);if(!Number.isFinite(enter))continue;
      if(dx&&dz&&(!Number.isFinite(cost(x,n.c[1]))||!Number.isFinite(cost(n.c[0],z))))continue;
      const total=n.g+len*enter;
      if(total<(best.get(k)??Infinity)){best.set(k,total);prev.set(k,{k:n.k,c:n.c});open.push({k,c:[x,z],g:total,f:total+heur(x,z)});}
    }
  }
  return null;
}
export const findPath=(g,from,to,opts={},near=false)=>search(g,cellOf(from),cellOf(to),(x,z)=>walkable(g,x,z,opts)?1:Infinity,{near})?.path??null;
/** Distance acoustique en mètres : le son contourne les murs et perd 7 m par porte close, 9 m par vitre. */
export function soundDistance(g,a,b,open){
  const r=search(g,cellOf(a),cellOf(b),(x,z)=>{
    const c=cellAt(g,x,z);if(!c||c.type==='wall')return Infinity;
    if(c.type==='door'&&!open.has(c.door)&&g.def.doors[c.door].type!=='arc')return 1+7/CELL;
    return c.type==='window'?1+9/CELL:1;
  });
  return r?r.cost*CELL:Infinity;
}
