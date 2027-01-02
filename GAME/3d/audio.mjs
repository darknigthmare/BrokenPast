// Paysage sonore entièrement synthétisé. Bus : ambiance, effets, voix → limiteur → sortie.
export class AudioScape{
  constructor(){this.ctx=null;this.volumes={master:.8,ambience:.7,sfx:.9,voice:.8};}
  start(){
    if(this.ctx){this.ctx.resume();return;}
    const C=globalThis.AudioContext??globalThis.webkitAudioContext;if(!C)return;
    const c=this.ctx=new C();this.master=c.createGain();const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=12;this.master.connect(lim).connect(c.destination);
    this.bus={};for(const k of ['ambience','sfx','voice']){this.bus[k]=c.createGain();this.bus[k].connect(this.master);}
    const len=c.sampleRate*2,b=this.noise=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.03*w)/1.03;d[i]=w*.35+last*2;}
    // Nappe : deux graves légèrement désaccordés et un souffle de ventilation.
    this.drone=c.createGain();this.drone.gain.value=.05;this.drone.connect(this.bus.ambience);this.osc=[43,43.6,64.7].map(f=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=130;o.connect(q).connect(this.drone);o.start();return o;});
    const air=c.createBufferSource();air.buffer=b;air.loop=true;this.airF=c.createBiquadFilter();this.airF.type='bandpass';this.airF.frequency.value=320;this.airF.Q.value=.6;this.air=c.createGain();this.air.gain.value=.05;air.connect(this.airF).connect(this.air).connect(this.bus.ambience);air.start();
    this.setVolumes(this.volumes);
  }
  setVolumes(v){this.volumes={...this.volumes,...v};if(!this.ctx)return;const sq=x=>x*x;this.master.gain.value=sq(this.volumes.master);for(const k of ['ambience','sfx','voice'])this.bus[k].gain.value=sq(this.volumes[k]);}
  out(bus,at){if(!at)return this.bus[bus];const p=this.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=1.6;p.rolloffFactor=1.3;p.positionX.value=at.x;p.positionY.value=at.y??1;p.positionZ.value=at.z;p.connect(this.bus[bus]);setTimeout(()=>p.disconnect(),9000);return p;}
  burst({f=800,q=1,type='bandpass',dur=.12,gain=.3,at=null,bus='sfx',to=null,delay=0,attack=.004}={}){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource();s.buffer=this.noise;const l=c.createBiquadFilter();l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+dur);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+attack);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.connect(l).connect(g).connect(this.out(bus,at));s.start(t,Math.random());s.stop(t+dur+.05);}
  tone({f=440,to=null,dur=.2,gain=.12,type='sine',at=null,bus='sfx',delay=0,attack=.008}={}){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+attack);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g).connect(this.out(bus,at));o.start(t);o.stop(t+dur+.05);}
  play(id,at=null){
    const r=.92+Math.random()*.16;
    switch(id){
      case 'wake':this.burst({f:2400,to:300,dur:1.6,gain:.4});this.tone({f:60,dur:1.8,gain:.25});break;
      case 'power':this.tone({f:48,to:100,dur:1.6,gain:.3,type:'sawtooth'});[0,.35,.7,1].forEach(d=>this.burst({f:1800*r,dur:.07,gain:.35,delay:d}));break;
      case 'door':this.burst({f:500*r,to:180,dur:.55,gain:.35,at});this.burst({f:1500,dur:.06,gain:.3,at,delay:.5});break;
      case 'locked':this.tone({f:190,dur:.09,gain:.14,type:'square'});this.tone({f:150,dur:.14,gain:.14,type:'square',delay:.12});break;
      case 'pickup':this.burst({f:2200,dur:.06,gain:.2});this.tone({f:520,to:780,dur:.16,gain:.07});break;
      case 'arc':this.burst({f:4200,q:.5,dur:.35,gain:.4});break;
      case 'lift':this.tone({f:70,to:92,dur:2,gain:.22,type:'triangle'});this.burst({f:300,dur:1.6,gain:.22});break;
      case 'stairs':[0,.3,.6,.9].forEach(d=>this.burst({f:380*r,dur:.1,gain:.25,delay:d}));break;
      case 'generator':this.burst({f:160,dur:2.4,gain:.8,q:.7});this.tone({f:38,to:58,dur:3,gain:.4,type:'sawtooth'});break;
      case 'paTest':for(let i=0;i<6;i++)this.tone({f:900,to:1400,dur:.5,gain:.05,type:'square',delay:i*.6});break;
      case 'x23':[520,780,1040,880].forEach((f,i)=>this.tone({f:f*r,dur:.14,gain:.08,type:'triangle',bus:'voice',delay:i*.11}));break;
      case 'x23talk':for(let i=0;i<4;i++)this.tone({f:480+Math.random()*520,to:480+Math.random()*420,dur:.09,gain:.05,type:'triangle',bus:'voice',delay:i*.08,at});break;
      case 'resonance':[220,277,330,440].forEach((f,i)=>this.tone({f,dur:2.6,gain:.05,delay:i*.14,attack:.5}));break;
      case 'wrong':this.tone({f:130,to:92,dur:.9,gain:.18,type:'triangle'});this.burst({f:220,dur:.6,gain:.25});break;
      case 'right':this.tone({f:392,dur:1.1,gain:.06,attack:.06});this.tone({f:587,dur:1.4,gain:.05,attack:.06,delay:.16});break;
      case 'release':[196,247,294,392,494,587].forEach((f,i)=>this.tone({f,dur:5.5,gain:.055,attack:1.2,delay:i*.3,bus:'voice'}));this.burst({f:300,to:3200,dur:5,gain:.1,attack:2});this.tone({f:41,dur:7,gain:.2,delay:3.2,attack:1.5});break;
      case 'shift':this.burst({f:200,to:2600,dur:.9,gain:.25,attack:.3});break;
      case 'capsule':for(let i=0;i<12;i++)this.tone({f:1250,to:1700,dur:.22,gain:.16,type:'square',at,delay:i*.5});break;
      case 'hit':this.burst({f:140,dur:.5,gain:1,q:.5});this.burst({f:1900,to:400,dur:.4,gain:.5});break;
      case 'click':for(let i=0;i<4;i++)this.burst({f:2600*r,q:6,dur:.025,gain:.5,at,delay:i*.07+Math.random()*.03});break;
      case 'growl':this.tone({f:92*r,to:60,dur:.9,gain:.3,type:'sawtooth',at,attack:.1});this.burst({f:420,dur:.8,gain:.35,at,attack:.08});break;
      case 'scream':this.tone({f:420,to:980*r,dur:.7,gain:.2,type:'sawtooth',at});this.burst({f:1700,to:700,dur:.9,gain:.6,at,q:.8});break;
      case 'horror':this.burst({f:90+Math.random()*120,dur:1.8,gain:.5,q:3,at,attack:.3});break;
      case 'heart':this.tone({f:58,to:40,dur:.14,gain:.35});this.tone({f:52,to:38,dur:.14,gain:.25,delay:.19});break;
    }
  }
  step(kind,outdoor){const g={crouch:.05,walk:.16,sprint:.34}[kind];this.burst({f:(outdoor?900:420)*(.85+Math.random()*.3),q:.8,dur:.1,gain:g});this.burst({f:120,dur:.07,gain:g});}
  update(pos,yaw,{danger=false,outdoor=false,spectral=false,stress=0}={}){
    if(!this.ctx)return;const c=this.ctx,l=c.listener,t=c.currentTime;if(l.positionX){l.positionX.value=pos.x;l.positionY.value=1.6;l.positionZ.value=pos.z;l.forwardX.value=-Math.sin(yaw);l.forwardZ.value=-Math.cos(yaw);l.forwardY.value=0;}
    this.drone.gain.setTargetAtTime(danger?.16:.045+stress*.0004,t,.6);this.air.gain.setTargetAtTime(outdoor?.16:.05,t,1);this.airF.frequency.setTargetAtTime(spectral?900:outdoor?520:320,t,.5);this.osc[2].frequency.setTargetAtTime(danger?61:64.7,t,.4);
  }
}
