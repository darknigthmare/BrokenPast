// Dossiers jouables en texte : mêmes règles, mêmes données que le jeu 3D.
import {createSession,dispatch,caseState} from '../core/session.mjs';
import {cases} from '../core/cases.mjs';
import {knownFacts} from '../core/investigation.mjs';
import {containment,previewRelease} from '../core/containment.mjs';
import {encodeSave,decodeSave} from '../core/save.mjs';
const KEY='brokenpast-dossiers',$=id=>document.getElementById(id);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!=null));return e;};
let current='BP000',note=null,confirmReset=false;
let s=load();
function load(){for(const key of [KEY,'brokenpast-v2'])try{const raw=localStorage.getItem(key);if(raw)return {...createSession(),...decodeSave(raw)};}catch{$('notice').textContent='Une ancienne sauvegarde était illisible ; elle a été ignorée.';}return createSession();}
function act(event){s=dispatch(s,{caseId:current,...event});try{localStorage.setItem(KEY,encodeSave(s));}catch{$('notice').textContent='Le navigateur refuse de conserver la progression.';}}
const order=()=>s.world.released;
function measures(){
  const c=containment(s.world),n=s.world.souls.length,k=order().length,x=i=>10+i*580/n,y=v=>104-v*.92,line=f=>Array.from({length:k+1},(_,i)=>`${x(i)},${y(f(i))}`).join(' ');
  const box=$('measures');box.innerHTML=`<svg viewBox="0 0 600 112" role="img" aria-label="Restauration ${Math.round(c.restoration)} %, stabilité ${Math.round(c.integrity)} %"><line x1="10" x2="590" y1="104" y2="104" stroke="#33494a"/><polyline points="${line(i=>100*i/n)}" fill="none" stroke="#e9c98a" stroke-width="2.5"/><polyline points="${line(i=>100-100*i/n)}" fill="none" stroke="#7fc4c9" stroke-width="2.5" stroke-dasharray="8 5"/><circle cx="${x(k)}" cy="${y(c.restoration)}" r="5" fill="#e9c98a"/><rect x="${x(k)-4}" y="${y(c.integrity)-4}" width="8" height="8" fill="#7fc4c9"/></svg>`;
  box.append(el('div',{className:'legend'},el('span',{className:'r',textContent:`● Restauration ${Math.round(c.restoration)} %`}),el('span',{className:'s',textContent:`■ Stabilité ${Math.round(c.integrity)} %`}),el('span',{textContent:`X23 : « ${c.line} »`})));
}
const label={RELEASED:'Âme libérée',KEPT:'Maintenue, en connaissance de cause'};
function list(){$('cases').replaceChildren(...Object.values(cases).map(d=>{const st=caseState(s,d.id);const b=el('button',{onclick:()=>{current=d.id;note=null;render();$('case').focus();}},d.title,el('small',{textContent:label[st.outcome]??(st.solved?'Décision à prendre':st.found.length?`${st.found.length} indice${st.found.length>1?'s':''} sur ${d.clues.length}`:d.place)}));b.setAttribute('aria-current',d.id===current);return b;}));}
function caseView(){
  const d=cases[current],st=caseState(s,current),known=knownFacts(d,st),out=[el('h2',{textContent:d.title}),el('p',{className:'dim',textContent:`${d.place} · ${d.spirit.name}, ${d.spirit.role}`}),el('p',{className:'soul',textContent:d.hook})];
  if(st.outcome){const r=st.outcome==='RELEASED'?d.release:d.keep;out.push(el('h3',{textContent:label[st.outcome]}),el('p',{className:'soul',textContent:r.text}),el('p',{textContent:`X23 : « ${r.x23} »`}));}
  out.push(el('h3',{textContent:'Indices'}),...d.clues.filter(id=>st.found.includes(id)).map(id=>el('p',{className:'clue'},el('b',{textContent:d.clueInfo[id].label}),d.clueInfo[id].text)));
  const rest=d.clues.filter(id=>!st.found.includes(id));if(rest.length)out.push(el('div',{className:'stack'},...rest.map(id=>el('button',{textContent:'Examiner : '+d.clueInfo[id].label,onclick:()=>{act({type:'CLUE',id});note=null;render();}}))));
  if(!st.outcome&&st.found.length){out.push(el('h3',{textContent:'Hypothèses'}));for(const q of d.questions){
    const ready=q.facts.every(f=>known.includes(f)),right=st.answers[q.id]===q.answer;out.push(el('p',{textContent:q.prompt}));
    if(!ready)out.push(el('p',{className:'dim',textContent:'Il manque des preuves pour répondre.'}));
    else out.push(el('div',{className:'stack'},...q.options.map(o=>el('button',{textContent:o.text,disabled:right,className:right&&o.id===q.answer?'right':'',onclick:()=>{act({type:'ANSWER',question:q.id,option:o.id});note=o.rebuttal?{q:q.id,t:o.rebuttal}:null;render();}}))),note?.q===q.id?el('p',{className:'rebuttal',role:'alert',textContent:note.t}):'');}}
  if(st.solved&&st.outcome!=='RELEASED'){const p=previewRelease(s.world,current);out.push(el('h3',{textContent:'Votre décision'}),el('p',{textContent:`Libérer : restauration ${Math.round(p.before.restoration)} → ${Math.round(p.after.restoration)} %, stabilité ${Math.round(p.before.integrity)} → ${Math.round(p.after.integrity)} %.`}),
    el('div',{className:'decide'},el('button',{textContent:'Libérer',onclick:()=>{act({type:'RELEASE'});render();}}),d.canKeep&&!st.outcome?el('button',{textContent:'Lui demander de rester',onclick:()=>{act({type:'KEEP'});render();}}):null));
    if(st.outcome==='KEPT')out.push(el('p',{className:'dim',textContent:'Vous pouvez revenir sur cette décision.'}));}
  const all=Object.keys(cases).map(id=>caseState(s,id).outcome);
  if(all.every(Boolean))out.push(el('h3',{textContent:'Et maintenant'}),el('p',{className:'soul',textContent:all.every(o=>o==='RELEASED')?'Quatre lieux intacts. Plus personne pour tenir la porte.':'Certains sont restés. Le monde tient, et vous savez ce que cela leur coûte.'}));
  $('case').replaceChildren(...out);
}
function render(){measures();list();caseView();confirmReset=false;$('reset').textContent='Tout recommencer';}
$('reset').onclick=()=>{if(!confirmReset){confirmReset=true;$('reset').textContent='Confirmer : effacer ces quatre dossiers';return;}try{localStorage.removeItem(KEY);localStorage.removeItem('brokenpast-v2');}catch{/* stockage indisponible */}s=createSession();current='BP000';note=null;$('notice').textContent='';render();};
render();
