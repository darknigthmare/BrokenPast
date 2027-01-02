// Interface : HUD discret, sous-titres, tablette d'enquête, dialogues, réglages.
import {getCase} from '../core/cases.mjs';
import {caseState} from '../core/session.mjs';
import {knownFacts} from '../core/investigation.mjs';
import {containment} from '../core/containment.mjs';
import {levels,objectives} from './level-data.mjs';
const $=s=>document.querySelector(s);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined));return e;};
export const defaults={master:.8,ambience:.7,sfx:.9,voice:.8,sensitivity:1,invertY:false,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,bob:true,captions:true,intensity:.6,text:1,quality:'auto',fov:70,view:'third'};
export function loadOptions(){let saved={};try{saved=JSON.parse(localStorage.getItem('brokenpast-options')??'{}');}catch{/* réglages illisibles : valeurs d'origine */}
  const o={...defaults};for(const k in defaults)if(typeof saved[k]===typeof defaults[k]&&(typeof saved[k]!=='number'||Number.isFinite(saved[k])))o[k]=saved[k];return o;}
export class UI{
  constructor(options,hooks){this.options=options;this.hooks=hooks;this.queue=[];this.current=null;this.log=[];this.stack=null;this.apply();$('#panel-close').onclick=()=>this.close();
    $('#panel').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...$('#panel').querySelectorAll('button:not(:disabled),input,select')];if(!f.length)return;const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();});}
  get open(){return !$('#panel').hidden;}
  get speaking(){return this.current?.speaker==='X23';}
  apply(){document.documentElement.style.setProperty('--scale',this.options.text);try{localStorage.setItem('brokenpast-options',JSON.stringify(this.options));}catch{/* stockage indisponible */}this.hooks.options?.(this.options);}
  say(text,speaker){if(this.current?.text===text||this.queue.some(q=>q.text===text))return;if(!speaker&&this.current&&!this.current.speaker)this.current.left=Math.min(this.current.left,.25);
    if(!speaker)this.queue=this.queue.filter(q=>q.speaker); // un nouveau texte examiné remplace le précédent
    this.queue.push({text,speaker,left:Math.min(11,1.8+text.length*.052)});if(this.queue.length>4)this.queue.splice(0,this.queue.length-4);this.log.push({text,speaker});if(this.log.length>40)this.log.shift();}
  tick(dt){if(this.current){this.current.left-=dt;if(this.current.left<=0)this.current=null;}if(!this.current&&this.queue.length){this.current=this.queue.shift();const p=el('p',{textContent:this.current.text,className:this.current.speaker==='X23'?'x23':this.current.speaker?'soul':''});$('#subtitles').replaceChildren(p);if(this.current.speaker==='X23')this.hooks.x23voice?.();}else if(!this.current&&$('#subtitles').firstChild)$('#subtitles').replaceChildren();
    if(this.cueLeft>0&&(this.cueLeft-=dt)<=0)$('#cue').textContent='';if(this.toastLeft>0&&(this.toastLeft-=dt)<=0)$('#toast').classList.remove('on');}
  clearSpeech(){this.queue=[];this.current=null;$('#subtitles').replaceChildren();}
  toast(t){$('#toast').textContent=t;$('#toast').classList.add('on');this.toastLeft=2.6;}
  cue(text){if(!this.options.captions)return;$('#cue').textContent='['+text+']';this.cueLeft=2.4;}
  hud(sim,target){
    const o=sim.objective,text=o?o.text:'';if(text!==this.objective){this.objective=text;$('#objective span').textContent=text;$('#objective').classList.add('fresh');setTimeout(()=>$('#objective').classList.remove('fresh'),3500);}
    const label=target?`${target.ref.type==='arc'?'Examiner':target.kind==='door'?(sim.open.has(target.ref.id)?'Fermer':'Ouvrir'):target.ref.travel?'Prendre':target.ref.spirit?'Parler à':target.ref.model==='pickup'||target.ref.model==='cell'?'Ramasser':'Examiner'} : ${target.label}`:'';
    if(label!==this.prompt){this.prompt=label;$('#prompt').replaceChildren(...label?[el('kbd',{textContent:'E'}),label]:[]);$('#aim').classList.toggle('on',!!label);}
    const v=sim.session.survivor,rows=[];if(v.health<99)rows.push(['Santé',v.health]);if(v.stamina<95)rows.push(['Souffle',v.stamina]);if(sim.session.robot.stress>30)rows.push(['Tension',sim.session.robot.stress,true]);if(sim.spectral)rows.push(['Voile',sim.session.reality.energy]);if(v.hydration<50)rows.push(['Eau',v.hydration]);
    const caps=sim.count('capsule'),sig=rows.map(r=>r[0]+Math.round(r[1]/2)).join()+caps;if(sig!==this.vsig){this.vsig=sig;$('#vitals').replaceChildren(...rows.map(([n,x,inv])=>{const b=el('b');b.style.width=x+'%';return el('div',{className:(inv?x>70:x<35)?'low':''},n,el('i',{},b));}),...caps?[el('div',{textContent:`Capsules (G) : ${caps}`})]:[]);}
  }
  show(title,body,{closable=true,kind='panel',onClose=null}={}){this.kind=kind;this.onClose=onClose;$('#panel-title').textContent=title;$('#panel-body').replaceChildren(...body);$('#panel').hidden=false;$('#panel-close').hidden=!closable;this.closable=closable;this.hooks.pause?.(true);($('#panel-body').querySelector('button:not(:disabled)')??$('#panel-close')).focus();$('.sheet').scrollTop=0;}
  close(force=false){if(!this.open||!this.closable&&!force)return;$('#panel').hidden=true;this.kind=null;const f=this.onClose;this.onClose=null;this.hooks.pause?.(false);f?.();}
  clues(sim,caseId){const def=getCase(caseId),s=caseState(sim.session,caseId);return def.clues.map(id=>{const k=s.found.includes(id),i=def.clueInfo[id];return el('div',{className:'clue'+(k?'':' missing')},el('b',{textContent:k?i.label:'Indice non trouvé'}),k?i.text:'');});}
  /** Le cœur du jeu : poser une hypothèse, lire pourquoi elle échoue, recommencer sans pénalité. */
  questions(sim,caseId,done){
    const def=getCase(caseId),box=el('div');
    const draw=(note=null)=>{const s=caseState(sim.session,caseId),known=knownFacts(def,s);box.replaceChildren(...def.questions.map(q=>{
      const ready=q.facts.every(f=>known.includes(f)),right=s.answers[q.id]===q.answer;
      if(!ready)return el('div',{className:'question'},el('p',{textContent:q.prompt}),el('span',{className:'fine',textContent:'Il manque des preuves pour répondre.'}));
      return el('div',{className:'question'},el('p',{textContent:q.prompt}),el('div',{className:'options'},...q.options.map(o=>el('button',{textContent:o.text,disabled:right,className:right&&o.id===q.answer?'right':'',onclick:()=>{const r=sim.answer(q.id,o.id,caseId);if(r.solved)return done();draw(r.ok?null:{q:q.id,t:r.rebuttal});box.querySelector('button:not(:disabled)')?.focus();}}))),note?.q===q.id?el('p',{className:'rebuttal',role:'alert',textContent:note.t}):null);}));};
    draw();return box;}
  /** Les deux mesures côte à côte : le jeu montre le paradoxe, il ne l'explique pas. */
  measures(sim){
    const w=sim.session.world,c=containment(w),n=w.souls.length,k=w.released.length,x=i=>30+i*(540/n),y=v=>112-v*.95;
    const pts=f=>Array.from({length:k+1},(_,i)=>`${x(i)},${y(f(i))}`).join(' '),svg=`<svg class="measure" viewBox="0 0 600 130" role="img" aria-label="Restauration ${Math.round(c.restoration)} %, stabilité ${Math.round(c.integrity)} %"><line x1="30" x2="570" y1="112" y2="112" stroke="#33494a"/><polyline points="${pts(i=>100*i/n)}" fill="none" stroke="#e9c98a" stroke-width="3"/><polyline points="${pts(i=>100-100*i/n)}" fill="none" stroke="#7fc4c9" stroke-width="3" stroke-dasharray="9 5"/><circle cx="${x(k)}" cy="${y(c.restoration)}" r="6" fill="#e9c98a"/><rect x="${x(k)-5}" y="${y(c.integrity)-5}" width="10" height="10" fill="#7fc4c9"/></svg>`;
    const d=el('div');d.innerHTML=svg;d.append(el('div',{className:'legend'},el('span',{className:'r',textContent:`● Restauration ${Math.round(c.restoration)} %`}),el('span',{className:'s',textContent:`■ Stabilité ${Math.round(c.integrity)} %`})));if(k&&sim.has('x23'))d.append(el('p',{textContent:`X23 : « ${c.line} »`}));return d;}
  map(sim){const g=sim.grid,px=Math.floor(sim.pos.x/1.4),pz=Math.floor(sim.pos.z/1.4),c=document.createElement('canvas'),S=14;c.width=g.w*S;c.height=g.h*S;c.className='measure';c.style.maxWidth=g.w*S+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Plan de '+g.def.name);const q=c.getContext('2d');
    const seen=sim.seen?.[g.id];for(const r of g.cells)for(const k of r){if(seen&&!seen.has(k.x+','+k.z))continue;q.fillStyle=k.type==='wall'?'#263738':k.type==='door'?'#e9c98a':k.type==='window'?'#4f8f96':k.type==='node'?(g.def.nodes[k.node].travel?'#7fc4c9':'#48696a'):k.type==='prop'?'#1e2c2d':'#3a5253';if(k.type==='node'&&g.def.nodes[k.node].layer)q.fillStyle='#3a5253';q.fillRect(k.x*S,k.z*S,S-1,S-1);}
    q.fillStyle='#fff';q.beginPath();q.arc((px+.5)*S,(pz+.5)*S,5,0,7);q.fill();return c;}
  tablet(sim){
    const started=sim.floor==='B5'||caseState(sim.session).found.length>0,def=getCase('BP000'),s=caseState(sim.session);
    const body=[el('div',{className:'cols'},el('div',{},el('h3',{textContent:sim.grid.def.name}),this.map(sim),el('p',{textContent:sim.objective?'Objectif : '+sim.objective.text:''})),el('div',{},el('h3',{textContent:'Mesures'}),this.measures(sim),el('h3',{textContent:'Journal'}),el('div',{className:'log'},...this.log.slice(-6).map(l=>el('p',{textContent:(l.speaker?l.speaker+' : ':'')+l.text})))))];
    if(started)body.push(el('h3',{textContent:`${def.id} — ${def.title}`}),el('div',{className:'cols'},...this.clues(sim,'BP000')),s.outcome==='RELEASED'?el('p',{className:'soul-line',textContent:def.release.text}):s.solved?el('p',{textContent:'Vous savez quoi lui dire. Retournez parler à Mara.'}):this.questions(sim,'BP000',()=>{this.close();this.say('Vous savez quoi lui dire.');}));
    this.show('Tablette',body,{kind:'tablet'});}
  spirit(sim,caseId){
    const def=getCase(caseId),s=caseState(sim.session,caseId);
    const release=()=>{this.close(true);sim.release(caseId);};
    if(s.solved)return this.show(def.spirit.name,[el('p',{className:'soul-line',textContent:'« Il en reste un. N’est-ce pas ? »'}),el('div',{className:'actions'},el('button',{textContent:def.questions.at(-1).options.find(o=>o.id===def.answer).text,onclick:release}),el('button',{className:'quiet',textContent:'Pas encore',onclick:()=>this.close()}))],{kind:'spirit'});
    this.show(def.spirit.name,[el('p',{className:'soul-line',textContent:def.hook}),el('div',{className:'cols'},...this.clues(sim,caseId)),this.questions(sim,caseId,()=>this.spirit(sim,caseId))],{kind:'spirit'});}
  choices(sim,node,list){const pick=c=>{this.close(true);sim.choose(node,c.id);};this.show('Répondre',[el('div',{className:'options'},...list.map(c=>el('button',{textContent:c.label,onclick:()=>pick(c)})))],{closable:false,kind:'choices'});}
  settings(back){
    const o=this.options,row=(name,input)=>{const id='o'+Math.random().toString(36).slice(2);input.id=id;return el('div',{className:'row'},el('label',{htmlFor:id,textContent:name}),input);};
    const range=(name,k,min,max,step)=>row(name,el('input',{type:'range',min,max,step,value:o[k],oninput:e=>{o[k]=+e.target.value;this.apply();}}));
    const check=(name,k)=>row(name,el('input',{type:'checkbox',checked:o[k],onchange:e=>{o[k]=e.target.checked;this.apply();}}));
    const select=(name,k,list)=>row(name,el('select',{onchange:e=>{o[k]=e.target.value;this.apply();}},...list.map(([v,t])=>el('option',{value:v,textContent:t,selected:o[k]===v}))));
    this.show('Réglages',[el('div',{className:'cols'},el('div',{},el('h3',{textContent:'Confort'}),check('Réduire flashs, vacillements et secousses','calm'),check('Balancement de la marche','bob'),check('Décrire les sons importants','captions'),range('Intensité de l’angoisse ambiante','intensity',0,1,.1),range('Taille du texte','text',.85,1.5,.05)),
      el('div',{},el('h3',{textContent:'Image et commandes'}),select('Caméra','view',[['third','Troisième personne'],['first','Première personne']]),select('Qualité','quality',[['auto','Automatique'],['high','Haute'],['medium','Moyenne'],['low','Légère']]),range('Champ de vision','fov',55,95,1),range('Sensibilité du regard','sensitivity',.3,2.5,.1),check('Inverser l’axe vertical','invertY'),el('h3',{textContent:'Son'}),range('Général','master',0,1,.05),range('Ambiance','ambience',0,1,.05),range('Effets','sfx',0,1,.05),range('Voix','voice',0,1,.05)))],{kind:'settings',onClose:back});}
  pauseMenu({resume,save,title}){const k=[['ZQSD / WASD','se déplacer'],['Maj','courir (bruyant)'],['C ou Ctrl','s’accroupir'],['E','interagir'],['Tab','tablette'],['F','lampe'],['X','scan de X23'],['T','parler à X23'],['G','lancer une capsule'],['R','voir l’autre plan'],['H','boire'],['V','changer de caméra'],['Flèches','regarder sans souris']];
    this.show('Pause',[el('div',{className:'actions'},el('button',{textContent:'Reprendre',onclick:resume}),el('button',{textContent:'Sauvegarder',onclick:save}),el('button',{textContent:'Réglages',onclick:()=>{this.onClose=null;this.settings(()=>this.pauseMenu({resume,save,title}));}}),el('button',{className:'quiet',textContent:'Écran titre',onclick:title})),el('h3',{textContent:'Commandes'}),el('ul',{className:'keys'},...k.map(([a,b])=>el('li',{},el('kbd',{textContent:a}),b)))],{kind:'pause',onClose:null});}
  ending(sim,title){const t=Math.round(sim.time/60),opt=Object.values(levels).flatMap(l=>Object.values(l.nodes)).filter(n=>n.optional&&n.sets),found=opt.filter(n=>sim.met(n.sets)).length;
    this.show('Éveil — fin du prologue',[el('p',{className:'soul-line',textContent:'Une âme libérée. Une chambre intacte. Et quelque part sous vos pieds, un fil de moins.'}),this.measures(sim),el('p',{textContent:`${Math.max(1,t)} minute${t>1?'s':''} de jeu. ${found} découverte${found>1?'s':''} facultative${found>1?'s':''} sur ${opt.length}.`}),el('p',{},'D’autres voix attendent : ',el('a',{href:'../prototype/',textContent:'ouvrir les dossiers suivants',style:'color:var(--heal)'}),'.'),el('div',{className:'actions'},el('button',{textContent:'Rester sur le belvédère',onclick:()=>this.close(true)}),el('button',{className:'quiet',textContent:'Écran titre',onclick:title}))],{closable:false,kind:'ending'});}
}
export const objectiveCount=objectives.length;
