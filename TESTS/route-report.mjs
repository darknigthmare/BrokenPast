// Mesure le chemin critique avec le joueur automatique : npm run route
import {Sim} from '../GAME/3d/sim.mjs';import {createBot,playPrologue} from '../GAME/3d/autoplay.mjs';
for(const [name,opt] of Object.entries({prudent:{},'sans discrétion':{crouchNearThreat:false},course:{crouchNearThreat:false,sprint:true}}))for(const exit of ['lift','stairs']){
  const sim=new Sim(),bot=createBot(sim,opt);playPrologue(sim,bot,{exit});const f=bot.stats;
  console.log(`${name.padEnd(16)} ${exit.padEnd(7)} ${Math.round(f.distance)} m  ${Math.round(f.seconds)} s  santé min ${f.minHealth}  morts ${sim.deaths}  `+Object.entries(f.perFloor).map(([k,v])=>`${k} ${Math.round(v.distance)}m/${Math.round(v.seconds)}s`).join('  '));
}
