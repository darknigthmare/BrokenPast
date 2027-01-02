// Textures procédurales : aucune image externe, graine fixe, donc rendu identique d'une partie à l'autre.
import * as THREE from 'three';
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
function tex(c,{srgb=true,repeat=null}={}){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);}return t;}
function grain(g,w,h,r,n,lo,hi,alpha){for(let i=0;i<n;i++){const v=lo+r()*(hi-lo)|0;g.fillStyle=`rgba(${v},${v},${v},${alpha*r()})`;const s=1+r()*3;g.fillRect(r()*w,r()*h,s,s);}}
function stains(g,w,h,r,n,color,size){for(let i=0;i<n;i++){const x=r()*w,y=r()*h,s=size*(.3+r());const q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,color);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2);}}
/** Teinte le panneau mural cuit aux couleurs de l'étage ; `dirty` ajoute brûlures, sang séché et décompte des jours. */
export function wallTexture(image,{base='#8a9490',stripe='#3f6e6a',seed=1,dirty=false,tally=false}={}){
  const r=rng(seed);return tex(canvas(image.width,image.height,(g,W,H)=>{
    const band=(y0,y1,color)=>{g.save();g.beginPath();g.rect(0,y0*H,W,(y1-y0)*H);g.clip();g.globalCompositeOperation='multiply';g.fillStyle=color;g.fillRect(0,y0*H,W,(y1-y0)*H);g.restore();};
    g.drawImage(image,0,0);band(0,.611,base);band(.611,.641,stripe);band(.641,1,base);
    if(dirty){g.save();g.scale(W/512,H/1024);stains(g,512,1024,r,26,'rgba(18,8,6,.7)',150);
      for(let i=0;i<22;i++){const x=r()*512,y=r()*512,l=80+r()*420,q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,'rgba(52,12,8,.75)');q.addColorStop(1,'rgba(30,10,8,0)');g.fillStyle=q;g.fillRect(x,y,2+r()*9,l);}
      if(tally){g.fillStyle='rgba(190,178,158,.45)';for(let row=0;row<5;row++)for(let k=0;k<5;k++){const x=70+k*26+row%2*180,y=410+row*46;g.fillRect(x,y+(r()-.5)*6,2.5,30);if(k===4){g.save();g.translate(x-52,y+15);g.rotate(-.3);g.fillRect(-60,-1,124,2.5);g.restore();}}}g.restore();}
  }));
}
/** Asphalte et sol souillé : les seuls revêtements encore dessinés. */
export function floorTexture({base='#5b6463',seed=5,repeat=[1,1],dirty=false,asphalt=false}={}){
  const S=512,r=rng(seed);
  const c=canvas(S,S,g=>{
    g.fillStyle=base;g.fillRect(0,0,S,S);grain(g,S,S,r,asphalt?16000:8000,30,170,.2);
    if(!asphalt){g.fillStyle='rgba(12,16,16,.7)';for(const k of [0,S/2]){g.fillRect(k,0,4,S);g.fillRect(0,k,S,4);}}
    stains(g,S,S,r,asphalt?7:5,'rgba(10,12,12,.5)',120);if(dirty)stains(g,S,S,r,12,'rgba(46,10,6,.75)',130);
  });
  const rough=canvas(S,S,g=>{g.fillStyle=asphalt?'#f0f0f0':'#b4b4b4';g.fillRect(0,0,S,S);const q=rng(seed+9);stains(g,S,S,q,6,'rgba(30,30,30,.9)',110);});
  return {map:tex(c,{repeat}),bump:tex(c,{srgb:false,repeat}),rough:tex(rough,{srgb:false,repeat})};
}
export function screenTexture(lines,{color='#9ff0d8',bg='#071513',title='JANUS'}={}){
  return tex(canvas(512,320,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=color;g.font='bold 34px monospace';g.fillText(title,28,54);g.fillRect(28,70,w-56,3);g.font='24px monospace';lines.forEach((l,i)=>g.fillText(l,28,112+i*36));g.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,2);}));
}
export function signTexture(big,small,color='#dfe9e4',bg='#22302f'){
  return tex(canvas(1024,256,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=color;g.font='bold 150px "Arial Narrow",sans-serif';g.fillText(big,40,180);const x=70+g.measureText(big).width;g.font='54px "Arial Narrow",sans-serif';g.fillText(small.toUpperCase(),x,172);g.fillRect(40,214,w-80,6);}));
}
export function glowTexture(){return tex(canvas(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);}));}
/** Visage de X23 : un écran redessiné selon l'état du compagnon. */
export function faceTexture(){
  const c=document.createElement('canvas');c.width=256;c.height=160;const t=tex(c);let current='';
  return {texture:t,set(mood){if(mood===current)return;current=mood;const g=c.getContext('2d');g.fillStyle='#04100f';g.fillRect(0,0,256,160);g.strokeStyle=g.fillStyle=mood==='alert'?'#ffb27a':'#8ff6ec';g.lineWidth=12;g.lineCap='round';
    const eye=x=>{g.beginPath();if(mood==='happy'){g.arc(x,92,24,Math.PI*1.1,Math.PI*1.9);g.stroke();}else if(mood==='blink'||mood==='sleep'){g.moveTo(x-22,82);g.lineTo(x+22,82);g.stroke();}else if(mood==='alert'){g.arc(x,80,12,0,7);g.fill();}else{g.ellipse(x,80,17,26,0,0,7);g.fill();}};eye(78);eye(178);t.needsUpdate=true;}};
}
