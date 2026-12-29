const clamp=n=>Math.max(0,Math.min(100,n));
export function createSurvivor(){return {health:100,stamina:100,hydration:100,food:100,load:0};}
export function advanceSurvival(s,{minutes=1,effort=0,rest=false}={}){if(![minutes,effort].every(Number.isFinite)||minutes<0||effort<0||effort>1)throw Error('Invalid survival input');const hydration=clamp(s.hydration-minutes*(.08+effort*.12)),food=clamp(s.food-minutes*(.04+effort*.06));return {...s,hydration,food,stamina:clamp(s.stamina+minutes*(rest?5:-effort*(2+s.load*.04))),health:clamp(s.health-minutes*(hydration===0||food===0?.1:0))};}
export function consume(s,type,amount){if(!['hydration','food','health'].includes(type)||!Number.isFinite(amount)||amount<=0)throw Error('Invalid consumable');return {...s,[type]:clamp(s[type]+amount)};}
