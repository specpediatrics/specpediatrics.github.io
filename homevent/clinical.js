'use strict';
(()=>{
 const el=id=>document.getElementById(id), val=id=>{let e=el(id);return e.value.trim()===''?NaN:Number(e.value)}, check=id=>el(id).checked;
 // Demonstration calculation from Figure 1, Graham et al. CHEST Pulmonary 2026.
 function scoreAcres(v){
   if(![v.base,v.now,v.o2base,v.o2now,v.pip,v.peep].every(Number.isFinite)||[v.o2base,v.o2now,v.pip,v.peep].some(x=>x<0)||![0,1,2,3].includes(v.base)||![0,1,2,3].includes(v.now))return null;
   let points=[];
   if(v.base===3)points.push(['Continuous baseline ventilation',1]);
   if(v.now>v.base)points.push(['Increase in duration category',1]);
   if(v.o2now>=5)points.push(['Illness oxygen ≥5 L/min',2]);
   else if(v.o2now-v.o2base>=1-1e-9)points.push(['Oxygen increase ≥1 L/min; current flow below 5',1]);
   if(v.pip>=4)points.push(['PIP increase ≥4 cm H₂O',2]);
   if(v.peep>=2)points.push(['PEEP increase ≥2 cm H₂O',2]);
   let mild=[];
   if(v.pip>0&&v.pip<4)mild.push('PIP');
   if(v.peep>0&&v.peep<2)mild.push('PEEP');
   if(v.ps)mild.push('pressure support');
   if(v.rr)mild.push('mandatory rate');
   if(v.vt)mild.push('tidal volume');
   if(mild.length)points.push([mild.length===1?'One lower-range increase: '+mild.join(', '):'Multiple lower-range increases: '+mild.join(', '),mild.length===1?1:2]);
   return {points,total:points.reduce((s,p)=>s+p[1],0)};
 }
 if(el('acres')){
   let ids=['ac-base','ac-now','ac-o2base','ac-o2now','ac-pip','ac-peep','ac-ps','ac-rr','ac-vt'];
   function render(){
      const v={base:val(ids[0]),now:val(ids[1]),o2base:val(ids[2]),o2now:val(ids[3]),pip:val(ids[4]),peep:val(ids[5]),ps:check(ids[6]),rr:check(ids[7]),vt:check(ids[8])}, res=scoreAcres(v), list=el('ac-points');
      list.replaceChildren();
      if(!res){el('ac-score').textContent='—';el('ac-category').textContent='Incomplete or invalid inputs';el('ac-note').textContent='Complete all numeric fields using comparable nonnegative changes.';return}
      el('ac-score').textContent=res.total+' points';
      el('ac-category').textContent=(res.total>=4?'High severity (4–11)':'Low severity (0–3)')+' · study category';
      el('ac-category').classList.toggle('high',res.total>=4);
      for(const [desc,n] of res.points){let li=document.createElement('li');li.textContent=desc+' · '+n+' point'+(n===1?'':'s');list.append(li)}
      if(!res.points.length){let li=document.createElement('li');li.textContent='No listed score contributions in this example.';list.append(li)}
      el('ac-note').textContent='Research severity grouping only. This result is not a real-time triage or treatment instruction.';
   }
   function load(values){ids.forEach((id,i)=>{if(i>=6)el(id).checked=!!values[i];else el(id).value=values[i]});render()}
   ids.forEach(id=>el(id).addEventListener('input',render));el('ac-reset').addEventListener('click',()=>load([0,0,0,0,0,0,false,false,false]));
   el('ac-ex-low').addEventListener('click',()=>load([1,2,0,1,0,0,false,false,false]));
   el('ac-ex-high').addEventListener('click',()=>load([3,3,1,5,4,0,true,true,false]));
   render();
 }
 if(el('leak-sim')){
   function update(){const v=val('vol-in'),li=val('vol-li'),le=val('vol-le'),ok=[v,li,le].every(Number.isFinite)&&v>0&&li>=0&&le>=0&&li<=v&&le<=v-li;
      if(!ok){['lung-vt','pap-vt','flow-vt'].forEach(id=>el(id).textContent='—');el('lung-fill').style.width='0%';el('leak-fill').style.width='0%';el('vol-message').textContent='Use nonnegative volumes; inspiratory leak cannot exceed inspired volume, and expiratory leak cannot exceed lung volume.';return}
      const lung=v-li,exp=lung-le;
      el('lung-vt').textContent=lung.toFixed(1)+' mL';el('pap-vt').textContent=v.toFixed(1)+' mL';el('flow-vt').textContent=exp.toFixed(1)+' mL';
      el('lung-fill').style.width=100*lung/v+'%';el('lung-fill').textContent=lung+' mL';el('leak-fill').style.width=100*li/v+'%';el('leak-fill').textContent=li?li+' mL leak':'';
      el('vol-message').textContent='Idealized returned volume '+exp.toFixed(1)+' mL; '+le.toFixed(1)+' mL lost on expiration. Actual ventilator estimates and effective ventilation require clinical verification.';
   } ['vol-in','vol-li','vol-le'].forEach(id=>el(id).addEventListener('input',update));update();
 }
 if(el('hme-vt')){const h=()=>{const v=val('hme-vt'),d=val('hme-ds');el('hme-out').textContent=Number.isFinite(v)&&Number.isFinite(d)&&v>0&&d>=0?(d/v*100).toFixed(1)+'%':'—'};['hme-vt','hme-ds'].forEach(id=>el(id).addEventListener('input',h));h()}
 if(el('dec-canvas')){
   let canvas=el('dec-canvas'),ctx=canvas.getContext('2d'),out=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0,last=0;
   function txt(text,x,y,size=22,color='#23495a'){ctx.font='650 '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y)}
   function line(p,color,width,dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(...p[0]);p.slice(1).forEach(a=>ctx.lineTo(...a));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.setLineDash([])}
   function box(x,y,w,h,fill,stroke='#517583'){ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
   function particles(points,t,color){line(points,color,5);let lens=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lens.reduce((a,b)=>a+b,0);for(let d=(playing?t*.13%48:24);d<total;d+=48){let n=d;for(let j=0;j<lens.length;j++){if(n<=lens[j]){let p=points[j],q=points[j+1],f=n/lens[j];ctx.beginPath();ctx.arc(p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1]),5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();break}n-=lens[j]}}}
   function paint(t){ctx.fillStyle='#f1f7f9';ctx.fillRect(0,0,960,340);box(30,85,160,145,'#e4ecee');box(47,104,119,64,'#183a4e');txt('VENT',107,140,23,'#def4f5');txt('Pressure / flow',110,261,19);
      let airwayX=695,connection=out?568:677, tr=out?[[190,155],[440,155],[515,110],[connection,110]]:[[190,155],[450,155],[615,155],[connection,155]];line(tr,'#b2ccd0',24);line(tr,'#eaf4f5',13);particles(tr,t,'#087ea0');
      // Schematic trachea and lungs: no anatomical precision, no realistic patient.
      box(airwayX-26,60,52,161,'#ebc1bb','#8c615d');line([[airwayX,100],[airwayX,219],[644,250]],'#8c615d',8);line([[airwayX,219],[746,250]],'#8c615d',8);
      ctx.beginPath();ctx.ellipse(635,251,51,68,0,0,Math.PI*2);ctx.ellipse(755,251,51,68,0,0,Math.PI*2);ctx.fillStyle=out?'#dbdfe2':'#b9e1d9';ctx.fill();ctx.strokeStyle='#79908f';ctx.lineWidth=2;ctx.stroke();txt('Lungs',695,331,20);
      if(out){particles([[connection,110],[600,110],[628,74]],t,'#b56822');txt('Displaced tube',535,54,23,'#9a5420');txt('No mechanical flow',695,282,17,'#74322e');txt('Pressure/flow may persist',392,282,21,'#9c5829')}
      else{particles([[connection,155],[airwayX,155],[airwayX,219],[644,250]],t,'#087ea0');particles([[airwayX,219],[746,250]],t,'#087ea0');particles([[airwayX,155],[airwayX,73],[740,73]],t,'#b56822');txt('Uncuffed airway leak',810,46,20,'#9a5420');txt('Gas reaches lungs',421,282,21,'#11726d')}
      if(playing)raf=requestAnimationFrame(loop);
   }
   function loop(t){if(t-last<36){raf=requestAnimationFrame(loop);return}last=t;paint(t)}
   function refresh(){cancelAnimationFrame(raf);el('dec-normal').classList.toggle('selected',!out);el('dec-out').classList.toggle('selected',out);el('dec-normal').setAttribute('aria-pressed',String(!out));el('dec-out').setAttribute('aria-pressed',String(out));el('dec-pause').textContent=playing?'Pause':'Play';el('dec-msg').textContent=out?'Displaced tube remains connected; the lungs receive no mechanical ventilation through it. An alarm may not activate. Assess airway immediately.':'The tube is in the airway; some inspiratory flow can leak around an uncuffed tube while ventilation reaches the lung. Gas paths are conceptual, not quantitative.';paint(performance.now())}
   el('dec-normal').onclick=()=>{out=false;refresh()};el('dec-out').onclick=()=>{out=true;refresh()};el('dec-pause').onclick=()=>{playing=!playing;refresh()};refresh();
 }
 // Export no patient data; calculator remains browser-local.
})();
