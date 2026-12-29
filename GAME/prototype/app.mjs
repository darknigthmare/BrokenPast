import {createSession,dispatch,sessionView} from '../core/session.mjs';
import {tutorial} from '../core/investigation.mjs';
import {encodeSave,decodeSave} from '../core/save.mjs';
const $=id=>document.getElementById(id);
const fresh=()=>({...createSession(),stage:0,message:''});
let s=fresh();
function action(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{try{fn();render()}catch(e){$('notice').textContent=e.message}};$('actions').append(b)}
function render(){const v=sessionView(s);$('actions').replaceChildren();$('scene').classList.toggle('restored',s.stage>=4);$('scene').textContent=['CAISSON 666','MAINTENANCE','CHAMBRE 04','CHAMBRE 04','CHAMBRE RESTAURÉE','SURFACE'][s.stage];$('heading').textContent=['Réveil','X23-001','La dernière garde','Déduction','Libération','Le monde extérieur'][s.stage];$('message').textContent=s.message||['Vous ouvrez les yeux dans un laboratoire abandonné.','Une unité robotique attend votre réponse.','Mara croit qu’un patient est encore enfermé.','Que démontrent les indices ?','La chambre a retrouvé son état normal.','La ville dévastée s’étend devant vous.'][s.stage];
$('telemetry').textContent='X23 : '+s.robot.mode+' | Stress : '+Math.round(s.robot.stress)+' | Âmes libérées : '+s.world.released.length+'/'+s.world.souls.length+' | Chambre : '+v.territory.restoration+'% | Plan : '+s.reality.layer+' | Endurance : '+Math.round(s.survivor.stamina)+'% | Eau : '+Math.round(s.survivor.hydration)+'% | Charge : '+v.mass+' kg';
if(s.stage===0)action('Ouvrir le caisson',()=>{s.stage=1;s.message='';s=dispatch(s,{type:'TICK',minutes:1,danger:true})});
if(s.stage===1)action('Réactiver X23',()=>{s.stage=2;s.message='X23 : Je suis avec vous.'});
if(s.stage===2){for(const [id,label,detail] of [['registre','Registre','Le patient a été transféré.'],['terminal','Terminal','Évacuation confirmée.'],['brancard','Brancard','Le souvenir confirme le départ.']])action((s.case.found.includes(id)?'Relire : ':'Examiner : ')+label,()=>{s=dispatch(s,{type:'CLUE',id});s.message=detail});if(s.case.found.length===3)action('Reconstituer les faits',()=>{s.stage=3;s.message=''})}
if(s.stage===3){for(const [answer,label] of [[tutorial.answer,'Le patient a été évacué'],['wrong','Le patient est toujours enfermé']])action(label,()=>{s=dispatch(s,{type:'DEDUCE',answer});s.message=s.case.solved?'Mara accepte la vérité.':'Cette hypothèse contredit les preuves.'});if(s.case.solved)action('Libérer Mara',()=>{s=dispatch(s,{type:'RELEASE'});s.stage=4;s.message='X23 : La pièce est intacte. Mes mesures de stabilité ont diminué.'})}
if(s.stage===4)action('Atteindre la surface',()=>{s.stage=5;s.message=''});
if(s.stage>=4){action('Changer de plan (simulation)',()=>{s=dispatch(s,{type:'SHIFT',layer:s.reality.layer==='MATERIAL'?'SPECTRAL':'MATERIAL',clearance:true});s.message='Plan actif : '+s.reality.layer});}
if(s.stage>=1&&s.inventory.items.some(x=>x.id==='water'))action('Boire',()=>{s=dispatch(s,{type:'DRINK'});s.message='Bouteille consommée.'});
if(s.stage>=1)action('Parler à X23',()=>{s=dispatch(s,{type:'TICK',minutes:1,safe:true,dialogue:true});s.message='X23 : Je reste à vos côtés.'});
}
$('save').onclick=()=>{try{localStorage.setItem('brokenpast-v2',encodeSave(s));$('notice').textContent='Sauvegarde enregistrée.'}catch(e){$('notice').textContent=e.message}};
$('load').onclick=()=>{try{const next=decodeSave(localStorage.getItem('brokenpast-v2'));if(!Number.isInteger(next.stage)||next.stage<0||next.stage>5||next.case?.id!==tutorial.id||!Array.isArray(next.case.found)||!next.robot||!Number.isFinite(next.robot.stress)||!next.territory||!next.inventory||!next.reality||!next.survivor||!next.clock||!next.director||!next.memory||!next.reputation)throw Error('Sauvegarde incompatible');s=next;render();$('notice').textContent='Partie reprise.'}catch(e){$('notice').textContent=e.message}};
$('reset').onclick=()=>{s=fresh();render();$('notice').textContent='Nouvelle partie.'};render();
