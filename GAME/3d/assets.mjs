// Chargement des personnages. Un seul point d'entrée : remplacer un fichier ou une ligne suffit à changer un modèle.
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
/** `yaw` ramène l'avant du modèle sur l'avant du jeu (-Z). */
export const manifest=Object.freeze({
  stase:{file:'stase.glb',yaw:Math.PI},six:{file:'six.glb',yaw:Math.PI},mara:{file:'mara.glb',yaw:Math.PI},ecorche:{file:'ecorche.glb',yaw:Math.PI},x23:{file:'x23.glb',yaw:0}
});
/** Matières raccordables : couleur neutre (teintée par étage), normale, ORM (occlusion, rugosité, métal). */
const surfaces=['wall_a','wall_b','floor','ceiling','asphalt'];
const kits=['props_a.glb','props_b.glb'];
export async function loadModels(renderer,onProgress=()=>{}){
  const loader=new GLTFLoader(),names=Object.keys(manifest),total=names.length+kits.length+surfaces.length,models={},kit={},skins={};let done=0;
  const open=async file=>{const g=(await loader.loadAsync(new URL('./assets/'+file,import.meta.url).href)).scene;
    g.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;for(const k of ['map','normalMap','roughnessMap'])if(o.material[k])o.material[k].anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());});onProgress(++done/total);return g;};
  const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()),pic=(n,k)=>new THREE.TextureLoader().loadAsync(new URL(`./assets/${n}_${k}.webp`,import.meta.url).href).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(k==='color')t.colorSpace=THREE.SRGBColorSpace;return t;});
  await Promise.all([...names.map(async n=>{const g=await open(manifest[n].file),holder=new THREE.Group();g.rotation.y=manifest[n].yaw;holder.add(g);models[n]={holder,root:g};}),
    ...surfaces.map(async n=>{const [map,normal,orm]=await Promise.all(['color','normal','orm'].map(k=>pic(n,k)));skins[n]={map,normal,orm};onProgress(++done/total);}),
    ...kits.map(async f=>(await open(f)).traverse(o=>{if(o.isMesh)kit[o.name]={geometry:o.geometry,material:o.material};}))]);
  return {models,kit,skins};
}
/** Petite pièce sombre à tubes froids : des reflets crédibles sur le métal et la chair mouillée, sans image externe. */
export function studio(renderer){
  const s=new THREE.Scene(),box=(c,w,h,d,x,y,z,k=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m);};
  box(0x1a2224,10,5,14,0,1,0);box(0x0c0d0d,10,.1,14,0,-1.4,0);for(const z of [-4,0,4])box(0xcfe8ea,2.4,.05,.25,0,3.3,z,14);box(0xffb070,.05,1.2,.5,4.8,.6,-3,5);box(0x8fc4d0,.05,2,1.2,-4.8,.8,2,2.5);
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.03).texture;p.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return t;
}
