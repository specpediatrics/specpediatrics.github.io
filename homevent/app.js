'use strict';
const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>[...root.querySelectorAll(q)];
let safeStore={};
function get(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return safeStore[key]}}
function set(key,v){safeStore[key]=v;try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
let progress=get('spec-reviewed')||[];
function renderProgress(){
  const moduleCount=$$('.navlink').filter(a=>a.dataset.page!=='index').length;
  $('#progress-count').textContent=progress.length+' / '+moduleCount;
  $('#progress-fill').style.width=(Math.min(progress.length,moduleCount)/moduleCount*100)+'%';
  $$('.navlink').forEach(a=>$('.nav-check',a).textContent=progress.includes(a.dataset.page)?'✓':'');
  const b=$('#complete-page');if(b){const done=progress.includes(b.dataset.complete);b.textContent=done?'Reviewed ✓ · Undo':'Mark as reviewed';b.classList.toggle('done',done)}
}
renderProgress();
$('#complete-page')?.addEventListener('click',e=>{let s=e.currentTarget.dataset.complete;progress=progress.includes(s)?progress.filter(x=>x!==s):[...progress,s];set('spec-reviewed',progress);renderProgress()});
$('#menu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
document.addEventListener('click',e=>{if(innerWidth<=950&&!$('#sidebar').contains(e.target)&&!$('#menu').contains(e.target))$('#sidebar').classList.remove('open')});
$$('.checklist').forEach(el=>{let key='spec-list-'+el.dataset.list, checks=$$('input',el), saved=get(key)||[];checks.forEach((c,i)=>{c.checked=!!saved[i];c.addEventListener('change',()=>set(key,checks.map(x=>x.checked)))})});
let index=[];
fetch('search.json').then(r=>r.json()).then(v=>{index=v}).catch(()=>{index=$$('.navlink').map(a=>({slug:a.dataset.page,title:a.innerText,description:''}))});
const modal=$('#search-modal'), search=$('#search-input'), results=$('#search-results');
function renderSearch(){
 let q=search.value.trim().toLowerCase(), tokens=q.split(/\s+/).filter(Boolean);
 let ranked=index.map(p=>({p,n:tokens.reduce((n,t)=>n+(p.title.toLowerCase().includes(t)?4:0)+(p.description.toLowerCase().includes(t)?2:0)+((p.text||'').toLowerCase().includes(t)?1:0),0)})).filter(x=>!q||x.n>0).sort((a,b)=>b.n-a.n);
 results.replaceChildren();
 if(!ranked.length){let div=document.createElement('p');div.textContent='No matching modules. Try “leak”, “AVAPS” or “alarm”.';results.append(div)}
 ranked.forEach(({p})=>{let a=document.createElement('a');a.href=p.slug+'.html';a.className='search-item';let b=document.createElement('b');b.textContent=p.title;let d=document.createElement('small');d.textContent=p.description;a.append(b,d);results.append(a)})
}
function openSearch(){modal.showModal();search.value='';renderSearch();search.focus()}
$('#search-open').addEventListener('click',openSearch);$('#search-close').addEventListener('click',()=>modal.close());search.addEventListener('input',renderSearch);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!modal.open&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();openSearch()}});
$$('.quiz').forEach(q=>$$('.choice',q).forEach(b=>b.addEventListener('click',()=>{let good=b.dataset.i===q.dataset.answer; $$('.choice',q).forEach(x=>x.classList.remove('good','bad'));b.classList.add(good?'good':'bad');$('.feedback',q).textContent=(good?'Correct. ':'Not quite. ')+q.dataset.explanation})));
function valid(el,min,max){const x=Number(el?.value);return el?.value!==''&&Number.isFinite(x)&&x>=min&&x<=max?x:null}
function calc(){const v=valid($('#calc-vt'),1,2000),r=valid($('#calc-rr'),1,150),t=valid($('#calc-ti'),.1,5);$('#calc-out').textContent=v===null||r===null||t===null?'Enter valid values within the displayed ranges.':'Calculated MV: '+(v*r/1000).toFixed(2)+' L/min · Mean inspiratory flow: '+(v/1000/t*60).toFixed(1)+' L/min'}
function mix(){let o=valid($('#mix-o2'),0,50),t=valid($('#mix-total'),1,300);$('#mix-out').textContent=o===null||t===null||o>t?'Enter a total flow at least as large as oxygen supply.':'Ideal mixed concentration: '+(21+79*o/t).toFixed(1)+'%'}
function delay(){let rr=valid($('#delay-rr'),1,100),b=valid($('#delay-b'),1,15);$('#delay-out').textContent=rr===null||b===null||!Number.isInteger(b)?'Enter valid rate and whole breath count.':'Approximate interval: '+((b+1)*60/rr).toFixed(1)+' seconds'}
[['calc-vt','calc-rr','calc-ti',calc],['mix-o2','mix-total',mix],['delay-rr','delay-b',delay]].forEach(arr=>{let fn=arr.pop();if($('#'+arr[0])){arr.forEach(id=>$('#'+id).addEventListener('input',fn));fn()}})
const ink='#183748',teal='#16857f',orange='#d77d39',muted='#627e8c',light='#dce8eb';
function canvasCtx(id){let c=$(id);if(!c)return null;let ctx=c.getContext('2d');return{c,ctx}}
function rect(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function label(ctx,s,x,y,size=20,color=ink,align='center',weight='600'){ctx.font=weight+' '+size+'px system-ui';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y)}
function line(ctx,pts,col,width=5,dash=[]){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([])}
function arrow(ctx,x,y,dir,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x+dir*11,y);ctx.lineTo(x-dir*7,y-8);ctx.lineTo(x-dir*7,y+8);ctx.closePath();ctx.fill()}
const circuitInfo={
 passive:'Passive single limb: the intentional exhalation port remains open. The ventilator estimates patient flow from total circuit flow and leak; intentional and unintentional leak are not the same.',
 pap:'Active PAP: the expiratory valve opens during expiration. A proximal pressure line measures airway pressure. The inspired-volume estimate does not establish exhaled lung volume.',
 flow:'Active Flow: a proximal flow sensor near the patient measures bidirectional gas flow. Leak beyond the sensor is not directly captured. Valve and sensor arrangements are model-specific.',
 dual:'Dual limb: separate inspiratory and expiratory pathways return gas to the exhalation valve. Sensor location varies; leaks near the patient still affect the measured exhaled volume.'
};
function drawCircuit(type){const obj=canvasCtx('#circuit-canvas');if(!obj)return;const {c,ctx}=obj;ctx.clearRect(0,0,c.width,c.height);
 rect(ctx,35,83,180,160,20,'#dceae9','#9db9bb');rect(ctx,57,105,136,66,9,'#19384c');line(ctx,[[68,143],[88,143],[100,126],[116,153],[138,133],[154,143],[184,143]],'#70d7ce',3);label(ctx,'Ventilator',125,207,20);
 // Patient icon: round head and trach/interface at the left
 ctx.beginPath();ctx.ellipse(899,123,35,43,0,0,Math.PI*2);ctx.fillStyle='#e7bea4';ctx.fill();rect(ctx,858,170,82,82,35,'#a0c3cf');label(ctx,'Patient',899,290,20);ctx.fillStyle=ink;ctx.beginPath();ctx.arc(874,124,3,0,Math.PI*2);ctx.fill();
 line(ctx,[[215,125],[300,125],[415,125],[530,125],[710,125],[859,125]],teal,18);
 line(ctx,[[215,125],[300,125],[415,125],[530,125],[710,125],[859,125]],'#d1f0eb',4);
 arrow(ctx,370,125,1,ink);arrow(ctx,740,125,1,ink);label(ctx,'Inspiratory gas flow',480,85,20,teal);
 if(type==='dual'){line(ctx,[[860,150],[800,220],[220,220]],orange,16);arrow(ctx,590,220,-1,ink);label(ctx,'Expiratory limb to valve',510,258,19,orange);rect(ctx,226,190,42,49,5,'#f7e0cd',orange)}
 else if(type==='passive'){rect(ctx,675,107,44,36,6,'#f2d8c2',orange);line(ctx,[[699,146],[699,217]],orange,7,[9,7]);label(ctx,'Intentional leak port',690,252,20,orange);ctx.fillStyle=orange;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(683+i*10,229,3,0,6.3);ctx.fill()}}
 else{rect(ctx,635,100,62,51,8,'#f2d8c2',orange);line(ctx,[[666,152],[666,225]],orange,7,[9,7]);label(ctx,'Active expiratory valve',600,253,19,orange);if(type==='flow'){rect(ctx,757,101,46,48,7,'#dbe4fb','#496caa');label(ctx,'Proximal flow',782,64,19,'#496caa');label(ctx,'sensor',782,85,16,'#496caa');line(ctx,[[778,149],[778,190],[230,190],[230,165]],'#496caa',3,[7,6]);}else{line(ctx,[[814,126],[814,188],[231,188],[231,165]],'#496caa',3,[7,6]);label(ctx,'Proximal pressure line',477,213,17,'#496caa')}}
 label(ctx,'Conceptual schematic · not to scale',500,320,16,muted);
 $('#circuit-note').textContent=circuitInfo[type];
}
if($('#circuit-canvas')){drawCircuit('passive');$$('[data-circuit]').forEach(b=>b.addEventListener('click',()=>{$$('[data-circuit]').forEach(x=>x.classList.toggle('active',x===b));drawCircuit(b.dataset.circuit)}))}
function drawWave(mode){let obj=canvasCtx('#wave-canvas');if(!obj)return;let{c,ctx}=obj;ctx.clearRect(0,0,c.width,c.height);
 const start=125,end=965,w=end-start,baseP=151,baseF=279;
 [baseP,baseF].forEach(y=>line(ctx,[[start,y],[end,y]],'#b7cbd1',2,[5,6]));
 label(ctx,'Pressure',20,80,19,ink,'left');label(ctx,'Flow',20,218,19,ink,'left');label(ctx,'Time',end,365,18,muted,'right');
 for(let j=0;j<5;j++)line(ctx,[[start+j*w/4,20],[start+j*w/4,340]],'#e4edf0',1);
 const names={st:'Spontaneous and timed backup breaths',pc:'Assist-control pressure breaths',vc:'Assist-control volume breaths',simv:'Mandatory and spontaneous pressure-supported breaths',avaps:'Pressure adjustment across breaths toward target Vt'};
 const samplesP=[],samplesF=[];
 for(let x=0;x<=w;x+=2){let cycle=Math.min(3,Math.floor(x/(w/4))), frac=(x-cycle*w/4)/(w/4),mandatory=mode==='simv'?cycle%2===0:true;let height=mode==='avaps'?55+cycle*10:mode==='simv'&&!mandatory?48:88, ti=mode==='st'&&cycle===1?.32:.40;let p=0,f=0;if(frac<ti){p=mode==='vc'?height*(.22+.78*frac/ti):height*Math.min(frac/.07,1);f=mode==='vc'?55:60*Math.exp(-frac*4)+15}else{f=-48*Math.exp(-(frac-ti)*6)}samplesP.push([start+x,baseP-p]);samplesF.push([start+x,baseF-f]);}
 line(ctx,samplesP,teal,3.5);line(ctx,samplesF,orange,3.5);label(ctx,names[mode],start+5,20,19,teal,'left');
 for(let k=0;k<4;k++){let n=mode==='st'?(k===1?'Timed':'Spontaneous'):mode==='simv'?(k%2===0?'Mandatory':'Spontaneous'):mode==='avaps'?'Adaptive':'Assist / timed';label(ctx,n,start+(k+.5)*w/4,185,15,muted)}
 const notes={st:'Spontaneous breaths are patient-triggered and generally flow-cycled; timed backup breaths use the set timing.',pc:'Pressure is targeted; tidal volume varies as mechanics, effort and leak change.',vc:'Volume is targeted; pressure is a consequence of resistance and compliance.',simv:'Mandatory breaths plus spontaneous support. Not interchangeable with A/C.',avaps:'Pressure may adjust within limits over time toward a volume target. Illustrative progression only; actual adaptation is device-specific.'};
 $('#wave-note').textContent=notes[mode];
}
if($('#wave-canvas')){drawWave('st');$$('[data-wave]').forEach(b=>b.addEventListener('click',()=>{$$('[data-wave]').forEach(x=>x.classList.toggle('active',x===b));drawWave(b.dataset.wave)}))}
if($('#sleep-canvas')){const {c,ctx}=canvasCtx('#sleep-canvas'), min=30,max=70, x0=105,x1=960,y0=270,y1=35;const y=v=>y0-(v-min)*(y0-y1)/(max-min);[30,40,50,60,70].forEach(v=>{line(ctx,[[x0,y(v)],[x1,y(v)]],v===50?orange:'#dce8eb',v===50?2.5:1,v===50?[8,6]:[]);label(ctx,v+' mmHg',91,y(v)+6,16,muted,'right')});let vals=[40,44,52,57,63,65,61,55,43];line(ctx,vals.map((v,i)=>[x0+i*(x1-x0)/8,y(v)]),teal,4);vals.forEach((v,i)=>{ctx.beginPath();ctx.arc(x0+i*(x1-x0)/8,y(v),5,0,Math.PI*2);ctx.fillStyle=teal;ctx.fill();label(ctx,['22:00','23:00','00:00','01:00','02:00','03:00','04:00','05:00','06:00'][i],x0+i*(x1-x0)/8,302,15,muted)});label(ctx,'TcCO₂ (simulated)',x0,23,19,teal,'left');label(ctx,'50 mmHg reference',x1-5,y(50)-9,16,orange,'right')}
