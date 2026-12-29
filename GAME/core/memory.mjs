export const memories=Object.freeze(Array.from({length:12},(_,i)=>'M'+String(i+1).padStart(2,'0')));
export function createMemory(){return {unlocked:[],viewed:[]};}
export function unlockMemory(s,id,chapter){const i=memories.indexOf(id);const minimum=[1,3,5,7,8,10,12,13,16,17,18,19];if(i<0||!Number.isInteger(chapter)||chapter<minimum[i])throw Error('Memory unavailable');return {...s,unlocked:[...new Set([...s.unlocked,id])]};}
export function viewMemory(s,id){if(!s.unlocked.includes(id))throw Error('Locked memory');return {...s,viewed:[...new Set([...s.viewed,id])]};}
