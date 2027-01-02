export const layers=Object.freeze(['MATERIAL','SPECTRAL','MEMORY','INFERNAL']);
export function createReality(){return {layer:'MATERIAL',unlocked:['MATERIAL'],energy:100};}
export function unlock(s,layer){if(!layers.includes(layer))throw Error('Unknown layer');return {...s,unlocked:[...new Set([...s.unlocked,layer])]};}
export function transition(s,layer,{clearance=false,cost=10}={}){if(!layers.includes(layer)||!s.unlocked.includes(layer)||!Number.isFinite(cost)||cost<0)throw Error('Unavailable layer');if(layer===s.layer)return s;if(!clearance||s.energy<cost)throw Error('Unsafe transition');return {...s,layer,energy:s.energy-cost};}
export function recover(s,amount){if(!Number.isFinite(amount)||amount<0)throw Error('Invalid recovery');return {...s,energy:Math.min(100,s.energy+amount)};}
/** Maintien d'un plan : l'énergie s'épuise et ramène au plan matériel, jamais de blocage dans un autre plan. */
export function sustain(s,seconds,rate=4){if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid duration');if(s.layer==='MATERIAL')return s;const energy=Math.max(0,s.energy-seconds*rate);return {...s,energy,layer:energy===0?'MATERIAL':s.layer};}
