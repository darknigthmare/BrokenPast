export function createWorld(souls){if(!Array.isArray(souls)||!souls.length||souls.some(x=>typeof x!=='string'||!x)||new Set(souls).size!==souls.length)throw Error('Invalid IDs');return {version:1,souls:[...souls],resolved:[],released:[],anchors:[],guardian:false};}
export function status(w){const n=w.souls.length,m=w.released.filter(x=>!w.anchors.includes(x)).length;return {restoration:100*w.released.length/n,integrity:100*(n-m)/n,convergence:w.guardian&&m===n};}
export function resolve(w,id){if(!w.souls.includes(id))throw Error('Unknown soul');return {...w,resolved:[...new Set([...w.resolved,id])]};}
export function release(w,id){if(!w.resolved.includes(id))throw Error('Unresolved');return {...w,released:[...new Set([...w.released,id])]};}
export function replaceAnchor(w,id){if(!w.guardian||!w.souls.includes(id)||status(w).convergence)throw Error('Unavailable');return {...w,anchors:[...new Set([...w.anchors,id])]};}
export function inherit(w){return {...w,guardian:true};}
