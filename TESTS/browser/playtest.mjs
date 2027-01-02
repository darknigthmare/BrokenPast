// Essai navigateur : vraies touches, vrais clics. Nécessite Playwright et Chromium.
//   node TESTS/browser/playtest.mjs [dossier de captures]
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join,normalize} from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=fileURLToPath(new URL('../../',import.meta.url)),shots=process.argv[2],types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp'};
const server=createServer(async(q,r)=>{try{let p=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname));if(p.endsWith('/'))p+='index.html';const b=await readFile(join(root,p));r.writeHead(200,{'content-type':types[extname(p)]??'application/octet-stream'}).end(b);}catch{r.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errors=[];
async function open(path){const page=await(await browser.newContext({viewport:{width:960,height:540}})).newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',q=>{if(!q.url().startsWith(base)&&!/^(data|blob):/.test(q.url()))errors.push('requête externe '+q.url());});await page.goto(base+path);return page;}
const ok=m=>console.log('ok  '+m);
async function game(){
  const p=await open('/GAME/3d/?debug'),shot=n=>shots&&p.screenshot({path:join(shots,n+'.png')});
  await p.evaluate(()=>localStorage.setItem('brokenpast-options',JSON.stringify({quality:'low'})));await p.reload();
  await p.waitForSelector('#new:not(:disabled)',{timeout:120000});ok('modèles chargés');await p.click('#new');await p.waitForFunction(()=>window.__bp);await p.keyboard.press('e');await p.waitForFunction(()=>__bp.sim.awake);ok('réveil à la touche E');
  const from=await p.evaluate(()=>({...__bp.sim.pos}));await p.keyboard.down('d');await p.waitForTimeout(700);await p.keyboard.up('d');assert.notDeepEqual(await p.evaluate(()=>({...__bp.sim.pos})),from);ok('déplacement clavier');
  assert.ok(await p.evaluate(()=>__bp.player.group.visible&&__bp.arm>.55));await shot('troisieme');await p.keyboard.press('v');await p.waitForTimeout(900);assert.ok(await p.evaluate(()=>!__bp.player.group.visible&&__bp.arm<.55));await shot('premiere');await p.keyboard.press('v');await p.waitForTimeout(900);assert.ok(await p.evaluate(()=>__bp.player.group.visible));ok('première et troisième personne');
  const place=(floor,node,flags=[])=>p.evaluate(([floor,node,flags])=>{const s=__bp.sim;s.flag(...flags);if(s.floor!==floor)s.enter(floor);const n=s.grid.nodes.find(x=>x.id===node);const free=[[0,1],[1,0],[0,-1],[-1,0]].map(([x,z])=>s.grid.cells[n.cell[1]+z]?.[n.cell[0]+x]).find(c=>c?.type==='floor');s.pos={x:(free.x+.5)*1.4,z:(free.z+.5)*1.4};return new Promise(r=>setTimeout(()=>{__bp.input.yaw=Math.atan2(-(n.x-s.pos.x),-(n.z-s.pos.z));setTimeout(r,400);},500));},[floor,node,flags]);
  await place('B4','X',['courant_b6','sas_b6','vetements','cellule','cellule_chargee']);assert.match(await p.textContent('#prompt'),/X23/);await p.keyboard.press('e');await p.waitForSelector('#panel .options button');await p.click('#panel .options button');await p.waitForFunction(()=>__bp.sim.has('nom_six'));ok('X23 réactivé, réponse choisie');
  await place('B5','G',['derivation_b5']);for(const id of ['G','T','H']){await place('B5',id);await p.keyboard.press('e');}await p.waitForFunction(()=>__bp.sim.session.cases.BP000.found.length===3);ok('trois indices relevés');
  await place('B5','M');await shot('mara');await p.keyboard.press('e');await p.waitForSelector('#panel .question');await shot('deduction');
  await p.click('text=Le patient de la chambre 04');assert.ok(await p.isVisible('.rebuttal'));ok('hypothèse fausse réfutée sans blocage');
  for(const t of ['Mara Venn, la technicienne','Il est sorti vivant','Il est arrivé. Vous êtes'])await p.click(`#panel button:has-text("${t}")`);
  await p.click('#panel .actions button >> nth=0');await p.waitForFunction(()=>__bp.sim.has('bp000'));await p.waitForTimeout(2200);await shot('liberation');ok('Mara libérée');
  await p.keyboard.press('Tab');await p.waitForSelector('#panel .measure');assert.match(await p.textContent('.legend'),/25 %.*75 %/);await shot('tablette');await p.keyboard.press('Tab');await p.waitForSelector('#panel',{state:'hidden'});ok('tablette : restauration 25, stabilité 75');
  await place('B5','E');await p.keyboard.press('e');await p.waitForFunction(()=>__bp.sim.floor==='B3');ok('changement d’étage par l’escalier');
  await p.reload();await p.waitForSelector('#continue:not(:disabled)',{timeout:120000});await p.click('#continue');await p.waitForFunction(()=>window.__bp?.sim.floor==='B3');assert.ok(await p.evaluate(()=>__bp.sim.has('bp000')&&__bp.sim.has('x23')));ok('rechargement : progression reprise');
  await p.keyboard.press('p');await p.waitForSelector('#panel .keys');await p.click('#panel button:has-text("Réglages")');await p.waitForSelector('#panel select');await shot('reglages');await p.keyboard.press('Escape');await p.waitForSelector('#panel .keys');await p.click('#panel button:has-text("Reprendre")');ok('pause, réglages et retour');
  await p.evaluate(()=>{__bp.sim.enter('B0');});await place('B0','B');await p.keyboard.press('e');await p.waitForSelector('#panel .options button');await p.click('#panel .options button');await p.waitForSelector('#panel-title:has-text("fin du prologue")',{timeout:15000});await shot('fin');ok('fin du prologue');
}
async function dossiers(){
  const p=await open('/GAME/prototype/');
  for(const [i,keep] of [[0,false],[1,false],[2,true],[3,false]]){
    await p.click(`#cases button >> nth=${i}`);while(await p.locator('#case button:has-text("Examiner")').count())await p.locator('#case button:has-text("Examiner")').first().click();
    for(let guard=0;guard<14&&!await p.locator('.decide').count();guard++){const open=p.locator('#case .stack button:not(:disabled)');await open.nth(guard%await open.count()).click();}
    await p.click(keep?'text=Lui demander de rester':'.decide button:has-text("Libérer")');}
  assert.match(await p.textContent('.legend'),/75 %.*25 %/);assert.match(await p.textContent('#case'),/Certains sont restés/);await p.reload();assert.match(await p.textContent('.legend'),/75 %/);
  if(shots)await p.screenshot({path:join(shots,'dossiers.png'),fullPage:true});await p.setViewportSize({width:390,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));ok('quatre dossiers, maintien, reprise, mobile');
}
try{await Promise.all([game(),dossiers()]);assert.deepEqual(errors,[]);ok('aucune erreur console, aucune requête externe');}finally{await browser.close();server.close();}
