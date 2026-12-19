'use strict';
(()=>{
 const canvases=[...document.querySelectorAll('.atlas-canvas')];
 if(!canvases.length)return;
 const buttons=[...document.querySelectorAll('[data-atlas-mode]')], leak=document.getElementById('atlas-leak'), phaseEl=document.getElementById('atlas-phase');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let mode=reduced?'in':'play', lastPhase='in', start=performance.now(), lastPaint=0, raf=0;
 const c={ink:'#193e51',muted:'#607887',tube:'#c1d7df',in:'#087da9',out:'#b56822',wire:'#687f89',leak:'#9c479c'};
 function path(ctx, pts, color, width=4, dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.setLineDash([])}
 function label(ctx,text,x,y,size=21,color=c.ink,align='center'){ctx.font='600 '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,x,y)}
 function rect(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
 function circle(ctx,x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 function arrow(ctx,p,q,color){let a=Math.atan2(q[1]-p[1],q[0]-p[0]);ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(q[0]-18*Math.cos(a-.52),q[1]-18*Math.sin(a-.52));ctx.lineTo(q[0]-18*Math.cos(a+.52),q[1]-18*Math.sin(a+.52));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 function flow(ctx,pts,color,t,playing){path(ctx,pts,color,5);for(let i=1;i<pts.length;i++){let p=pts[i-1],q=pts[i];let len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len>25){let a=0.5;arrow(ctx,p,[p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*a],color)}}if(playing){let lens=pts.slice(1).map((q,i)=>Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1]));let sum=lens.reduce((a,b)=>a+b,0);for(let d=(t*0.15)%62;d<sum;d+=62){let left=d;for(let j=0;j<lens.length;j++){if(left<=lens[j]){const a=pts[j],b=pts[j+1],f=left/lens[j];circle(ctx,a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),4,'#fff');break}left-=lens[j]}}}}
 function tube(ctx,points){path(ctx,points,c.tube,25);path(ctx,points,'#e9f3f5',14);path(ctx,points,'#8cabb6',2,[5,6])}
 function dev(ctx,family,dual){rect(ctx,30,91,135,133,14,'#e6edf0','#506a79');rect(ctx,43,107,95,62,7,'#17394a');label(ctx,family,90,128,19,'#def3f3');label(ctx,'VENT',90,150,15,'#b2dce0');rect(ctx,48,183,54,12,4,'#a1b9c0');circle(ctx,147,137,11,'#7799a4');if(dual)circle(ctx,147,192,11,'#7799a4');label(ctx,'Ventilator',96,248,19,c.muted)}
 function interfaceIcon(ctx,x,y,mask=false,mpv=false){if(mpv){rect(ctx,x-20,y-14,44,28,8,'#e2eaf0','#527785');rect(ctx,x+22,y-8,19,16,6,'#f5fafc','#527785')}else if(mask){ctx.beginPath();ctx.moveTo(x-20,y);ctx.lineTo(x+14,y-29);ctx.quadraticCurveTo(x+31,y,x+14,y+29);ctx.closePath();ctx.fillStyle='#c5e7e8';ctx.fill();ctx.strokeStyle='#4f8a91';ctx.lineWidth=3;ctx.stroke()}else{rect(ctx,x-18,y-14,29,28,7,'#e7f4f6','#618b97');rect(ctx,x+9,y-19,17,38,5,'#d8e5e9','#618b97')}label(ctx,mpv?'Mouthpiece':mask?'Vented mask':'Interface',x,207,19,c.ink)}
 function valve(ctx,x,y,passive,phase){rect(ctx,x-22,y-20,44,40,8,passive?'#d8e8ec':'#d6eae7','#4b7883');circle(ctx,x,y+19,8,passive?'#698f9b':phase==='out'?'#b56822':'#435e69');label(ctx,passive?'Leak port':'Exhale valve',x,178,20);if(!passive)label(ctx,phase==='out'?'Open':'Closed',x,198,16,c.muted)}
 function sensor(ctx,x,y){rect(ctx,x-16,y-20,32,40,6,'#f1d8af','#9a752e');path(ctx,[[x-7,y-11],[x-7,y+11]],'#99702c',3);path(ctx,[[x+7,y-11],[x+7,y+11]],'#99702c',3);label(ctx,'Flow sensor',x,102,19,c.ink)}
 function draw(canvas,phase,t,playing,patientLeak){
   const ctx=canvas.getContext('2d'), type=canvas.dataset.atlas, tr=type.startsWith('tr-'), dual=type==='tr-dual', active=['tr-pap','tr-flow','voc-active'].includes(type), prox=['tr-flow','tr-dual','voc-active'].includes(type), passive=type.endsWith('passive'), mask=type==='voc-valveless', mpv=type.endsWith('mpv'), gas=phase==='in'?c.in:c.out;
   ctx.clearRect(0,0,780,330);ctx.fillStyle='#f3f8f9';ctx.fillRect(0,0,780,330);
   rect(ctx,19,14,193,40,10,phase==='in'?'#d6edf6':'#f7e6d3');label(ctx,phase==='in'?'Inspiration':'Expiration',115,34,21,gas);
   label(ctx,phase==='in'?'Gas toward patient':'Gas leaves patient',755,34,19,c.muted,'right');
   dev(ctx,tr?'TRILOGY':'VOCSN',dual);
   const Y=137, valveX=470, sensorX=569, endX=689;
   if(dual){
     tube(ctx,[[164,137],[230,137],[230,116],[475,116],[510,137],[669,137]]);
     tube(ctx,[[510,137],[475,192],[165,192]]);
     path(ctx,[[175,79],[510,79],[510,116]],c.wire,3,[8,5]);label(ctx,'Prox. pressure',365,67,18,c.muted);
     path(ctx,[[570,157],[570,265],[167,265],[167,213]],c.wire,3,[8,5]);label(ctx,'Flow sensor cable',370,281,18,c.muted);
     rect(ctx,157,173,38,38,7,'#e1eae8','#467d7b');label(ctx,'AEV',176,192,16,c.ink);
     circle(ctx,510,137,11,'#e6f1f2');label(ctx,'Y-piece',494,222,18,c.muted);sensor(ctx,570,137);interfaceIcon(ctx,endX,137);
     const inPts=[[166,137],[230,137],[230,116],[475,116],[510,137],[665,137]], outPts=[[665,137],[510,137],[475,192],[195,192],[175,192]];
     flow(ctx,phase==='in'?inPts:outPts,gas,t,playing);if(phase==='out')flow(ctx,[[175,192],[175,228],[220,228]],gas,t,playing);
     if(patientLeak)flow(ctx,[[635,137],[635,229],[660,229]],c.leak,t,playing);
     label(ctx,'AEV = dual limb valve',90,305,16,c.muted,'left');
     return;
   }
   tube(ctx,[[165,Y],[665,Y]]);
   if(active&&tr){
     path(ctx,[[164,100],[205,100],[205,61],[518,61],[518,117]],c.wire,3,[8,5]);label(ctx,'Proximal pressure line',376,48,18,c.muted);
     path(ctx,[[164,174],[223,174],[223,252],[470,252],[470,159]],c.wire,3,[8,5]);label(ctx,'Valve drive line',341,266,18,c.muted);
     if(prox){path(ctx,[[166,198],[203,198],[203,296],[569,296],[569,158]],'#8b6d44',3,[8,5]);label(ctx,'Flow sensor cable',384,310,17,'#80623e')}
   }else if(type==='voc-active'){
     path(ctx,[[165,184],[224,184],[224,274],[470,274],[470,157]],c.wire,7,[9,6]);label(ctx,'Multilumen drive / sense',358,293,18,c.muted);
   }
   if(active||passive)valve(ctx,valveX,Y,passive,phase);
   if(prox)sensor(ctx,sensorX,Y);
   interfaceIcon(ctx,endX,Y,mask,mpv);
   if(phase==='in'){
     flow(ctx,[[173,Y],[658,Y]],gas,t,playing);
     if(passive)flow(ctx,[[valveX,Y],[valveX,229]],c.in,t,playing);
     if(mask)flow(ctx,[[680,Y],[680,90],[731,90]],c.in,t,playing)
   }else{
     if(active||passive)flow(ctx,[[656,Y],[valveX,Y],[valveX,229]],c.out,t,playing);
     else if(mask)flow(ctx,[[696,Y],[680,Y],[680,90],[731,90]],c.out,t,playing);
     else flow(ctx,[[731,Y],[743,113],[743,82]],c.out,t,playing);
   }
   if(active||passive){label(ctx,'Room air',valveX,239,17,gas);if(active && phase==='in')label(ctx,'No exhaled flow',valveX,219,16,c.muted)}
   if(mask)label(ctx,'Mask leak',684,73,18,c.muted);
   if(mpv)label(ctx,'Open to room',659,71,17,c.muted);
   if(patientLeak&&!mpv){flow(ctx,[[649,Y],[649,235],[680,235]],c.leak,t,playing);label(ctx,'Unintended leak',670,256,16,c.leak)}
 }
 function paint(time){
   let playing=mode==='play',elapsed=time-start;
   const phase=playing?(elapsed%3900<1500?'in':'out'):mode==='pause'?lastPhase:mode;
   if(phase!==lastPhase||phaseEl.textContent==='Ready')phaseEl.textContent=phase==='in'?'Inspiration':'Expiration';
   lastPhase=phase;
   if(!playing||time-lastPaint>=45){canvases.forEach(el=>draw(el,phase,time,playing,leak.checked));lastPaint=time}
   if(playing)raf=requestAnimationFrame(paint);
 }
 function select(m){cancelAnimationFrame(raf);mode=m;start=performance.now();buttons.forEach(b=>{const on=b.dataset.atlasMode===m;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});paint(performance.now())}
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.atlasMode)));
 leak.addEventListener('change',()=>{if(mode!=='play')paint(performance.now())});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf)}else select(mode)});
 select(mode);
})();
