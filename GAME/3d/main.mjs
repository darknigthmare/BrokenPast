import * as THREE from 'three';
import {Sim} from './sim.mjs';
import {cellOf,cellAt,lineOfSight,center,cameraArm} from './grid.mjs';
import {WorldView,mats} from './world-view.mjs';
import {PlayerView,X23View,MaraView,FlayedView,CapsuleView} from './actors-view.mjs';
import {loadModels,studio} from './assets.mjs';
import {AudioScape} from './audio.mjs';
import {Input} from './input.mjs';
import {UI,loadOptions} from './ui.mjs';
const $=s=>document.querySelector(s),KEY='brokenpast-3d-v1',canvas=$('#view'),debug=new URLSearchParams(location.search).has('debug');
const options=loadOptions(),audio=new AudioScape();
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch{$('.fine').textContent='WebGL est indisponible dans ce navigateur. Les dossiers textuels restent jouables dans GAME/prototype/.';$('#new').disabled=true;throw Error('WebGL indisponible');}
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const tiers={high:{ratio:2,shadows:true,map:1024},medium:{ratio:1.25,shadows:true,map:512},low:{ratio:.8,shadows:false,map:0}};
let auto='high',tier=tiers.high;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(options.fov,1,.05,400);camera.rotation.order='YXZ';scene.add(camera);
const torch=new THREE.SpotLight(0xfff1d6,0,24,.5,.55,1.4);torch.shadow.camera.near=.3;torch.shadow.camera.far=22;torch.shadow.bias=-.0015;scene.add(torch,torch.target);
const startButtons=[$('#new'),$('#continue')],label=$('#new').textContent;for(const b of startButtons)b.disabled=true;
let models,kit,skins;try{({models,kit,skins}=await loadModels(renderer,p=>{$('#new').textContent=`Chargement ${Math.round(p*100)} %`;}));}
catch(e){$('.fine').textContent='Les personnages n’ont pas pu être chargés. Vérifiez la connexion, puis rechargez la page.';throw e;}
for(const b of startButtons)b.disabled=false;$('#new').textContent=label;
const reflections=studio(renderer),reflect=(m,k)=>{m.envMap=reflections;m.envMapIntensity=k;};
for(const k in models)models[k].root.traverse(o=>{if(o.isMesh)reflect(o.material,.3);});for(const k in kit)reflect(kit[k].material,.3);for(const m of Object.values(mats))if(m.isMeshStandardMaterial)reflect(m,.25);for(const k in skins)for(const t of Object.values(skins[k]))renderer.initTexture(t);
const world=new WorldView(scene,kit,skins),player=new PlayerView(scene,models),x23=new X23View(scene,models),mara=new MaraView(scene,models),flayed=new FlayedView(scene,models),capsules=new CapsuleView(scene);
let sim,playing=false,paused=true,lamp=false,fade=0,trauma=0,stride=0,heart=0,clickTimer=2,eye=1.62,hurt=0,shownFloor=null,arm=0,shoulder=.42;
function setQuality(){const name=options.quality==='auto'?auto:options.quality;tier=tiers[name];renderer.shadowMap.enabled=tier.shadows;torch.castShadow=tier.shadows;if(tier.map&&torch.shadow.mapSize.x!==tier.map){torch.shadow.mapSize.set(tier.map,tier.map);torch.shadow.map?.dispose();torch.shadow.map=null;}resize();scene.traverse(o=>{if(o.material)for(const m of [o.material].flat())m.needsUpdate=true;});}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,tier.ratio));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=options.fov;camera.updateProjectionMatrix();}
const ui=new UI(options,{options:o=>{audio.setVolumes(o);if(sim)sim.options.intensity=o.intensity;if(tier&&renderer){const q=o.quality;if(q!==setQuality.last){setQuality.last=q;setQuality();}else if(camera.fov!==o.fov)resize();}},
  pause:p=>{paused=p;input?.enable(playing&&!p);if(playing&&!p){input.lock();canvas.focus?.();}},x23voice:()=>audio.play('x23talk')});
const input=new Input(canvas,{options,onAction:act});
const persist=()=>{try{localStorage.setItem(KEY,sim.saved);return true;}catch{return false;}};
const readSave=()=>{try{return localStorage.getItem(KEY);}catch{return null;}};
function refreshTitle(){$('#continue').hidden=!readSave();}
function toTitle(){ui.close(true);playing=false;paused=true;input.enable(false);ui.clearSpeech();$('#hud').hidden=true;$('#title').hidden=false;refreshTitle();$(readSave()?'#continue':'#new').focus();}
function begin(save){
  audio.start();try{sim=new Sim(save);}catch(e){$('.fine').textContent=`Cette sauvegarde ne peut pas être reprise (${e.message}). Commencez une nouvelle partie.`;$('#continue').hidden=true;return;}
  sim.options.intensity=options.intensity;sim.seen={};shownFloor=null;capsules.clear();lamp=sim.has('x23');input.pitch=sim.awake?0:.5;input.crouchToggle=false;playing=true;$('#title').hidden=true;$('#hud').hidden=false;sync();ui.hooks.pause(false);
  if(!save){ui.say('Quelqu’un a gravé un chiffre sur la vitre, de l’intérieur.');ui.say('E pour défaire le harnais.');}
  if(debug)window.__bp={get sim(){return sim;},input,ui,renderer,world,camera,begin,persist,player,x23,mara,flayed,options,get arm(){return arm;},get fps(){return fps;}};
}
function act(a){
  if(!playing)return;
  if(ui.open){if(a==='pause'||a==='tablet'&&ui.kind==='tablet')ui.close();return;}
  if(a==='pause')return ui.pauseMenu({resume:()=>ui.close(),save:()=>{const ok=sim.save();ui.close();ui.toast(ok&&persist()?'Partie sauvegardée':ok?'Le navigateur refuse la sauvegarde':'Impossible tant qu’elle vous cherche');},title:toTitle});
  if(paused)return;
  if(a==='tablet'){if(!sim.danger)ui.tablet(sim);else ui.toast('Pas maintenant');return;}
  if(a==='view'){options.view=options.view==='third'?'first':'third';ui.apply();ui.toast(options.view==='third'?'Troisième personne':'Première personne');return;}
  if(a==='lamp'){if(sim.has('x23')){lamp=!lamp;audio.burst({f:3000,dur:.03,gain:.2});}else ui.say('Vous n’avez pas de lampe.');return;}
  if(a==='interact'){if(!sim.awake){ui.clearSpeech();sim.activate(sim.grid.nodes.find(n=>n.id==='S'));}else if(sim.interact())player.gesture();}
  if(a==='throw')sim.throwCapsule();if(a==='shift')sim.shift();if(a==='talk')sim.talk();if(a==='scan')sim.scan();if(a==='drink')sim.drink();
}
const bearing=p=>{const a=Math.atan2(p.x-sim.pos.x,-(p.z-sim.pos.z))+sim.yaw,d=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(d)<.6?'devant':Math.abs(d)>2.4?'derrière':d>0?'à droite':'à gauche';};
function sync(){if(shownFloor!==sim.grid){shownFloor=sim.grid;world.build(sim,tier);capsules.clear();input.yaw=sim.yaw;input.pitch=Math.min(input.pitch,0);fade=1;sim.seen[sim.floor]??=new Set();lastCell='';}}
function handle(events){for(const e of events)switch(e.type){
  case 'say':ui.say(e.text,e.speaker);break;
  case 'sound':audio.play(e.id,e.at);if(e.id==='x23')lamp=true;break;
  case 'clue':ui.toast(e.fresh?'Indice ajouté à la tablette':'Déjà consigné');break;
  case 'deduction':if(!sim.deduced){sim.deduced=true;ui.say('Tab ouvre la tablette : une hypothèse est possible.');}break;
  case 'spirit':ui.clearSpeech();ui.spirit(sim,e.caseId);break;
  case 'choices':setTimeout(()=>{if(playing&&!ui.open)ui.choices(sim,e.node,e.choices);},options.calm?0:900);break;
  case 'release':mara.release();audio.play('release');break;
  case 'layer':audio.play('shift');$('#veil').classList.toggle('spectral',e.layer==='SPECTRAL');break;
  case 'scan':world.scan(e.nodes);audio.play('x23',sim.robot);if(e.creature&&!sim.grid.def.creature?.caged)ui.cue('X23 : présence '+bearing(e.creature));break;
  case 'capsule':audio.play('capsule',e);capsules.add(e);break;
  case 'mode':if(sim.creature){audio.play(e.mode==='CHASE'?'scream':e.mode==='INVESTIGATE'?'growl':'click',sim.creature);if(!sim.grid.def.creature.caged)ui.cue({CHASE:'hurlement',INVESTIGATE:'elle a entendu quelque chose',SEARCH:'elle cherche',PATROL:'elle s’éloigne'}[e.mode]+', '+bearing(sim.creature));}break;
  case 'hit':audio.play('hit');trauma=1;hurt=1;ui.cue('choc '+bearing(e.from));break;
  case 'death':fade=1;ui.clearSpeech();break;
  case 'horror':{const a=Math.random()*6.28,p={x:sim.pos.x+Math.cos(a)*8,z:sim.pos.z+Math.sin(a)*8};audio.play('horror',p);ui.cue('bruit sourd, '+bearing(p));break;}
  case 'checkpoint':if(!persist())ui.toast('Progression non conservée : stockage refusé');else ui.toast('Progression conservée');break;
  case 'ending':setTimeout(()=>{if(playing)ui.ending(sim,toTitle);},5200);break;
}}
let lastCell='';
function reveal(){const k=cellOf(sim.pos).join();if(k===lastCell)return;lastCell=k;const s=sim.seen[sim.floor]??=new Set(),[cx,cz]=cellOf(sim.pos);for(let z=cz-8;z<=cz+8;z++)for(let x=cx-8;x<=cx+8;x++){const c=sim.grid.cells[z]?.[x];if(!c||s.has(x+','+z))continue;if(c.type!=='wall'&&lineOfSight(sim.grid,sim.pos,center(x,z),sim.open))for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dz===0&&dx===0||sim.grid.cells[z+dz]?.[x+dx]?.type!=='floor')s.add((x+dx)+','+(z+dz));}}
/** Épaule droite en troisième personne. Dans une gaine ou dos au mur, la vue revient d'elle-même aux yeux du personnage. */
function placeCamera(dt,bob,yaw,pitch){
  const s=Math.sin(yaw),c=Math.cos(yaw),third=options.view==='third'&&sim.awake&&cellAt(sim.grid,...cellOf(sim.pos))?.type!=='vent',cp=Math.cos(pitch);
  const side=third?cameraArm(sim.grid,sim.pos,c,-s,.46,sim.open):0;shoulder+=(side-shoulder)*(1-Math.exp(-dt*9));const px=sim.pos.x+c*shoulder,pz=sim.pos.z-s*shoulder;
  const want=third?cameraArm(sim.grid,{x:px,z:pz},s,c,1.95*Math.max(.35,cp),sim.open):0;arm=want<arm?want:arm+(want-arm)*(1-Math.exp(-dt*5));if(!third&&arm<.02)arm=0;
  const k=Math.min(1,arm/.6),y=eye+bob*(1-k)+(sim.crouching ? .12:-.04)*k-Math.tan(Math.max(-1.1,Math.min(.9,pitch)))*arm;
  camera.position.set(px+s*arm,Math.max(.22,Math.min(2.9,y)),pz+c*arm);
}
/** La lampe reste portée par le personnage : en troisième personne elle n'éclaire pas son dos. */
function aimTorch(yaw,pitch){
  const s=Math.sin(yaw),c=Math.cos(yaw),body=arm>.55,f=body?.34:-.1,r=body?.16:.22;torch.position.set(sim.pos.x-s*f+c*r,eye-(body?.3:.18),sim.pos.z-c*f-s*r);
  const cp=Math.cos(pitch);torch.target.position.set(sim.pos.x-s*cp*6,eye+Math.sin(pitch)*6,sim.pos.z-c*cp*6);
}
let last=performance.now(),fps=60,slow=0,frames=0;const idle={x:0,z:0};
renderer.setAnimationLoop(now=>{
  const raw=(now-last)/1000;last=now;const dt=Math.min(Math.max(raw,0),.1),t=now/1000;if(dt<=0)return;
  fps+=((1/Math.max(raw,.001))-fps)*.05;
  // Qualité automatique : on ne descend qu'après trois secondes lentes soutenues, jamais en yo-yo.
  if(playing&&options.quality==='auto'&&++frames>90){slow=fps<38?slow+dt:0;if(slow>3&&auto!=='low'){auto=auto==='high'?'medium':'low';slow=0;frames=0;setQuality();}}
  const move=input.read(dt)??idle;
  if(playing){
    if(!paused){
      // Pas fixe borné : une image lente ne traverse pas un mur et ne fait pas rater une perception.
      for(let left=dt;left>1e-5;left-=1/60)sim.step(Math.min(left,1/60),{...move,yaw:input.yaw,lamp});
      reveal();
    }
    handle(sim.drain());sync();ui.tick(dt);if(!paused)ui.hud(sim,sim.awake?sim.target():null);
    world.update(dt,sim,{calm:options.calm});x23.update(dt,t,sim,ui.speaking);mara.update(dt,t,sim);flayed.update(dt,t,sim,sim.spectral);capsules.update(dt,t);
    $('#veil').classList.toggle('spectral',sim.spectral);
    const moving=!paused&&sim.moving!=='still',rate={crouch:1.5,walk:1.9,sprint:2.9}[sim.moving]??0;if(moving){const before=Math.floor(stride);stride+=dt*rate;if(Math.floor(stride)!==before)audio.step(sim.moving,!!sim.grid.def.mood.sky);}
    eye+=((!sim.awake?.95:sim.crouching ? .88:1.62)-eye)*(1-Math.exp(-dt*7));trauma=Math.max(0,trauma-dt*1.3);hurt=Math.max(0,hurt-dt*.9);
    const shake=options.calm?0:trauma*trauma,bob=options.bob&&!options.calm&&moving?Math.sin(stride*Math.PI*2)*.018:0;
    const pitch=input.pitch+Math.sin(t*41)*.05*shake,yaw=input.yaw+Math.sin(t*37)*.05*shake;placeCamera(dt,bob,input.yaw,input.pitch);
    if(!sim.awake){const s=sim.grid.nodes.find(n=>n.id==='S');camera.position.set(s.x,.98,s.z);}
    camera.rotation.set(pitch,yaw,Math.sin(t*29)*.06*shake);aimTorch(input.yaw,input.pitch);
    player.update(dt,t,sim,{yaw:input.yaw,pitch:input.pitch,visible:arm>.55});
    torch.intensity=lamp&&sim.has('x23')?(sim.threatActive?38:60):0;$('#veil').classList.toggle('hurt',hurt>.1);
    fade=Math.max(0,fade-dt*1.4);$('#veil').classList.toggle('black',fade>.45);
    const stress=sim.session.robot.stress;heart-=dt;if(!paused&&(sim.danger||stress>75||sim.session.survivor.health<36)&&heart<=0){audio.play('heart');heart=sim.danger?.62:.95;}
    clickTimer-=dt;if(!paused&&sim.creature&&clickTimer<=0){audio.play('click',sim.creature);clickTimer=1.5+Math.random()*3;if(sim.threatActive&&Math.hypot(sim.creature.x-sim.pos.x,sim.creature.z-sim.pos.z)<11)ui.cue('claquements, '+bearing(sim.creature));}
    audio.update(sim.pos,sim.yaw,{danger:sim.danger,outdoor:!!sim.grid.def.mood.sky,spectral:sim.spectral,stress});
  }else if(sim){const a=t*.05;world.update(dt,sim,{calm:true});camera.position.set(sim.grid.spawn.x+2.2,1.5,sim.grid.spawn.z+2.5);camera.rotation.set(-.08,.35+Math.sin(a)*.12,0);player.group.visible=x23.group.visible=flayed.group.visible=mara.group.visible=false;}
  renderer.render(scene,camera);
});
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!ui.open)act('pause');});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(playing&&!ui.open)act('pause');ui.toast('Contexte graphique perdu. Rechargez la page : la progression est conservée.');});
$('#new').onclick=()=>{const old=readSave();if(old&&!$('#new').dataset.sure){$('#new').dataset.sure='1';$('#new').textContent='Effacer la partie et recommencer';return;}delete $('#new').dataset.sure;$('#new').textContent='Ouvrir les yeux';begin(null);persist();};
$('#continue').onclick=()=>begin(readSave());$('#title-options').onclick=()=>{ui.settings(()=>$('#title-options').focus());};
setQuality();sim=new Sim();sim.seen={};world.build(sim,tier);refreshTitle();
