export function createClock(){return {minutes:480,weather:'CLEAR',anomaly:'NONE'};}
export function advanceClock(s,minutes){if(!Number.isSafeInteger(minutes)||minutes<0||!Number.isSafeInteger(s.minutes+minutes))throw Error('Invalid time');return {...s,minutes:s.minutes+minutes};}
export function daylight(s){const h=s.minutes%1440/60;return Math.max(0,Math.sin((h-6)*Math.PI/12));}
export function setWeather(s,weather,anomaly='NONE'){if(!['CLEAR','RAIN','FOG','SNOW','STORM'].includes(weather)||!['NONE','SPECTRAL_FOG','ASH','DIMENSIONAL_STORM'].includes(anomaly))throw Error('Unknown weather');return {...s,weather,anomaly};}
