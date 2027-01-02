// Clavier par position physique (ZQSD et WASD sans réglage), souris, manette.
export class Input{
  constructor(canvas,{onAction,options}){
    this.canvas=canvas;this.keys=new Set();this.onAction=onAction;this.options=options;this.yaw=0;this.pitch=0;this.enabled=false;this.pad={};this.crouchToggle=false;
    const acts={KeyE:'interact',Enter:'interact',KeyF:'lamp',KeyG:'throw',KeyR:'shift',KeyT:'talk',KeyX:'scan',KeyH:'drink',Tab:'tablet',Escape:'pause',KeyP:'pause',KeyM:'tablet',KeyV:'view'};
    addEventListener('keydown',e=>{
      if(e.code==='Tab'&&this.enabled)e.preventDefault();
      if(this.enabled&&['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
      if(!e.repeat&&acts[e.code]&&(this.enabled||['tablet','pause'].includes(acts[e.code])&&!/INPUT|SELECT/.test(e.target.tagName)))onAction(acts[e.code],e);
      if(!e.repeat&&e.code==='KeyC'&&this.enabled)this.crouchToggle=!this.crouchToggle;
      if(this.enabled)this.keys.add(e.code);});
    addEventListener('keyup',e=>this.keys.delete(e.code));addEventListener('blur',()=>this.keys.clear());
    const turn=(dx,dy)=>{const k=.0021*options.sensitivity;this.yaw-=dx*k;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-dy*k*(options.invertY?-1:1)));};
    addEventListener('mousemove',e=>{if(this.enabled&&(document.pointerLockElement===canvas||this.dragging))turn(e.movementX,e.movementY);});
    // Sans capture du pointeur (refusée ou indisponible), on regarde en glissant.
    canvas.addEventListener('mousedown',()=>{if(!this.enabled)return;if(document.pointerLockElement===canvas)onAction('interact');else{this.dragging=true;this.lock();}});addEventListener('mouseup',()=>this.dragging=false);
    document.addEventListener('pointerlockchange',()=>{
      // La capture est asynchrone : accordée après l'ouverture d'un panneau, elle confisquerait la souris.
      if(document.pointerLockElement&&!this.enabled){document.exitPointerLock();return;}
      if(!document.pointerLockElement&&this.enabled&&this.wasLocked)onAction('pause');this.wasLocked=!!document.pointerLockElement;});
  }
  lock(){try{const p=this.canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch{/* capture indisponible : glisser pour regarder */}}
  enable(on){this.enabled=on;this.keys.clear();if(!on){this.wasLocked=false;if(document.pointerLockElement)document.exitPointerLock();}}
  read(dt){
    const k=c=>this.keys.has(c)?1:0;let x=k('KeyD')-k('KeyA'),z=k('KeyS')-k('KeyW'),sprint=!!(k('ShiftLeft')||k('ShiftRight')),crouch=!!(k('ControlLeft')||k('Space'))||this.crouchToggle;
    const look=1.9*dt*this.options.sensitivity;this.yaw+=(k('ArrowLeft')-k('ArrowRight'))*look;z+=k('ArrowDown')-k('ArrowUp');
    const p=[...(navigator.getGamepads?.()??[])].find(Boolean);
    if(p){const dz=v=>Math.abs(v)<.16?0:v;x+=dz(p.axes[0]);z+=dz(p.axes[1]);if(this.enabled){this.yaw-=dz(p.axes[2]??0)*2.6*dt*this.options.sensitivity;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch-dz(p.axes[3]??0)*1.8*dt*(this.options.invertY?-1:1)));}
      const b=i=>p.buttons[i]?.pressed;sprint||=b(10)||b(7);crouch||=b(6);for(const [i,a] of [[0,'interact'],[3,'lamp'],[5,'throw'],[4,'shift'],[2,'talk'],[12,'scan'],[13,'drink'],[8,'tablet'],[9,'pause'],[11,'view']]){const on=b(i);if(on&&!this.pad[i]&&(this.enabled||a==='tablet'||a==='pause'))this.onAction(a);this.pad[i]=on;}
      if(b(1)&&!this.pad[1]&&this.enabled)this.crouchToggle=!this.crouchToggle;this.pad[1]=b(1);
      if(!this.enabled)this.menuPad(p);}
    return {x:Math.max(-1,Math.min(1,x)),z:Math.max(-1,Math.min(1,z)),sprint,crouch};
  }
  menuPad(p){const b=i=>p.buttons[i]?.pressed,items=[...document.querySelectorAll('.layer:not([hidden]) button:not(:disabled),.layer:not([hidden]) input,.layer:not([hidden]) select')].filter(e=>e.offsetParent);const i=items.indexOf(document.activeElement);
    if(b(13)&&!this.pad.d)items[(i+1)%items.length]?.focus();if(b(12)&&!this.pad.u)items[(i-1+items.length)%items.length]?.focus();if(b(0)&&!this.pad.a)document.activeElement?.click?.();this.pad.d=b(13);this.pad.u=b(12);this.pad.a=b(0);}
}
