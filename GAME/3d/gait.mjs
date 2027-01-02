// Démarches calculées : angles articulaires en degrés, sans rendu. Axes du personnage : Y haut, Z avant, X vers sa gauche.
const R=Math.PI/180,bump=(p,c,w)=>{const d=((p-c+1.5)%1)-.5;return Math.exp(-((d/w)**2));},lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/** Longueur d'un cycle (deux pas) : la foulée suit la distance parcourue, le pied ne patine pas. */
export const cycleLength={walk:1.75,sprint:2.75,crouch:1.05};
/** Hanche, genou, et inclinaison du pied par rapport au sol (positif : pointe relevée) ; `p` : fraction du cycle, 0 = pose du talon. */
export function leg(p,{run=0,crouch=0,amount=1}){
  const c=Math.cos(2*Math.PI*p),walk={hip:9+21*c,knee:4+14*bump(p,.14,.08)+56*bump(p,.72,.12),foot:17*bump(p,0,.06)-46*bump(p,.65,.1)},
    fast={hip:20+38*Math.cos(2*Math.PI*(p-.04)),knee:16+26*bump(p,.16,.1)+88*bump(p,.66,.15),foot:-58*bump(p,.5,.15)};
  const hip=lerp(lerp(2,walk.hip,amount),fast.hip,run*amount),knee=lerp(lerp(3,walk.knee,amount),fast.knee,run*amount),foot=lerp(walk.foot*amount,fast.foot,run*amount);
  return {hip:hip*(1-.35*crouch)+54*crouch,knee:knee*(1-.45*crouch)+86*crouch,foot:foot*(1-.5*crouch)-9*crouch};
}
/** Hauteur du bassin telle que le pied le plus bas touche le sol : aucun flottement, aucun enfoncement. */
export function hipHeight(legs,{thigh,shin,ankle}){return ankle+Math.max(...legs.map(l=>thigh*Math.cos(l.hip*R)+shin*Math.cos((l.hip-l.knee)*R)));}
/**
 * Pose complète. state : {phase, amount 0-1, run 0-1, crouch 0-1, t, look:{yaw,pitch}, hunch, reach, limp, bend}
 * Retourne des rotations [x,y,z] en radians par os.
 */
export function humanPose(s,dims){
  const {phase=0,amount=0,run=0,crouch=0,t=0,hunch=0,reach=0,limp=0,bend=0,look={yaw:0,pitch:0}}=s,L=leg(phase,{run,crouch,amount}),Rr=leg((phase+.5+limp*.07)%1,{run,crouch,amount:amount*(1-limp*.35)});
  const swing=Math.cos(2*Math.PI*phase)*amount,breath=Math.sin(t*(1.5+run*3))*(1-amount*.5),lean=5*amount+11*run*amount+30*crouch+hunch,sway=Math.sin(2*Math.PI*phase)*amount,pose={};
  const set=(n,x=0,y=0,z=0)=>{pose[n]=[x*R,y*R,z*R];};
  set('hips',lean*.25+bend*.25,-swing*(6+6*run),sway*2.2);
  const spine=(lean*.75+bend*.75)/4;for(const n of ['spine1','spine2','spine3'])set(n,spine*.9,swing*(2.5+2*run),-sway*.9);set('spine4',spine*.8+breath*.5,swing*3);set('chest',spine*.5-breath*.9,swing*2);
  const head=-(lean+bend*.45)/3;set('neck1',head+look.pitch/R*-.25,look.yaw/R*.3);set('neck2',head*.8+look.pitch/R*-.25,look.yaw/R*.3);set('head',head*.7+look.pitch/R*-.5,look.yaw/R*.4-swing*3);
  for(const [side,l,sg,k] of [['L',L,1,-1],['R',Rr,-1,1]]){
    // Les hanches compensent l'inclinaison du bassin : les jambes restent posées.
    const pel=lean*.25+bend*.25;set('thigh'+side,-l.hip-pel,0,sg*(1.5+3*crouch));set('shin'+side,l.knee);set('foot'+side,l.hip-l.knee-l.foot,sg*6);
    set('toe'+side,-26*bump((phase+(side==='R'?.5:0))%1,.56,.07)*amount);
    const a=k*swing;set('clavicle'+side,0,sg*a*3,sg*(breath*.5));
    set('upperarm'+side,-(a*(20+22*run))*(1-reach)+8*run*amount-22*crouch-reach*62,0,sg*(5+4*run+hunch*.14));set('forearm'+side,-(14+12*amount+62*run*amount+34*crouch+reach*28+Math.max(0,a)*14),0,0);set('hand'+side,-4,0,sg*-3);
    for(let f=1;f<=5;f++)for(let j=1;j<=3;j++)set(`finger${f}_${j}${side}`,0,0,f===1?0:-sg*(reach?8:13+14*run+(f-2)*2.5));
  }
  const h=hipHeight([L,Rr],dims);return {pose,hip:h};
}
/** Patte de X23 : trajectoire du pied puis cinématique inverse à deux segments (genou vers l'arrière). */
export function quadLeg(p,{amount=0,stride=.3,lift=.075,height=.37,upper=.205,lower=.205}){
  const duty=.58,stance=p<duty,u=stance?p/duty:(p-duty)/(1-duty),fwd=(stance?.5-u:-.5+u*u*(3-2*u))*stride*amount,up=stance?0:Math.sin(Math.PI*u)*lift*amount;
  return solveLeg(fwd,height-up,upper,lower);
}
export function solveLeg(fwd,down,a,b){
  const d=clamp(Math.hypot(fwd,down),.05,(a+b)*.9995),k=Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1)),q=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
  // hanche > 0 : cuisse vers l'avant (-Z) ; genou < 0 : tibia replié vers l'arrière.
  return {hip:Math.atan2(fwd,down)+q,knee:-(Math.PI-k)};
}
export const quadPhase=(front,left)=>front===left?0:.5;
