// Ordre PHYSIQUE de B6 à B0 ; `next` suit le chemin critique de la bible (14) : B6 > B4 > B5 > B3 > B2 > B1 > B0.
export const floors=Object.freeze([
  {id:'B6',name:'Stase',next:'B4'},{id:'B5',name:'Médical',next:'B3'},{id:'B4',name:'Robotique',next:'B5'},
  {id:'B3',name:'Recherche',next:'B2'},{id:'B2',name:'Confinement',next:'B1'},{id:'B1',name:'Sécurité',next:'B0'},{id:'B0',name:'Surface',next:null}
]);
export const criticalPath=Object.freeze(['B6','B4','B5','B3','B2','B1','B0']);
export function canTravel(from,to,unlocked){return floors.some(f=>(f.id===from&&f.next===to||f.id===to&&f.next===from))&&unlocked.includes(to);}
