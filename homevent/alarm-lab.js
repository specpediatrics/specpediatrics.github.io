'use strict';
(()=>{
 const E=id=>document.getElementById(id);
 const scene=E('alarm-scene-canvas'), threshold=E('threshold-canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scenarios={
   normal:{title:'Normal support',pressure:'Near expected target',volume:'Near observed baseline',lung:'Gas reaches lungs',outcome:'No alarm in this illustrative baseline',explain:'Normal patient-circuit behavior still requires clinical observation. No alarm alone does not establish adequate gas exchange.',scale:1,flow:1,tag:'Connected airway',color:'normal'},
   obstruction:{title:'Airway obstruction',pressure:'Target may be maintained',volume:'Delivered or exhaled Vt may fall',lung:'Reduced flow to lungs',outcome:'Low Vt / MV may occur; high pressure may not',explain:'In pressure-targeted support, the ventilator may maintain the same pressure despite substantially less volume entering the lungs. Assess the patient and airway immediately; alarm behavior is model-specific.',scale:.12,flow:.18,tag:'Obstructed airway',color:'warning'},
   disconnect:{title:'Circuit disconnected',pressure:'Often falls',volume:'Measured or estimated Vt may fall or be misleading',lung:'No mechanical gas reaches lungs',outcome:'Disconnect / low pressure may occur',explain:'An open patient-end disconnection changes circuit flow and pressure. A device may detect it, but detection is not guaranteed. Clinical loss of support is an emergency.',scale:0,flow:0,tag:'Open circuit',color:'warning'},
   decann:{title:'Tube out of airway · still on circuit',pressure:'May persist through tube resistance',volume:'Residual estimate may look reassuring',lung:'No mechanical gas reaches lungs',outcome:'Some disconnect / low-MV alarms fail to activate',explain:'Gas can leave the displaced tube while none enters the patient. Narrow tube resistance and estimated residual flow can mask displacement. Do not wait for an alarm.',scale:0,flow:0,tag:'Displaced tracheostomy tube',color:'warning'},
   leak:{title:'Large variable leak',pressure:'May remain at target',volume:'Biased by leak / sensor position',lung:'Effective volume may fall',outcome:'High leak, low Vt / MV, or no alarm',explain:'Part of the inspired gas escapes around the interface. Passive circuits may compensate within limits; active circuit measurements may not capture distal leaks. Compensation is not an alarm guarantee.',scale:.42,flow:.5,tag:'Leak around airway',color:'warning'},
   hypovent:{title:'Low effective ventilation',pressure:'Target may still be reached',volume:'Apparent support may be maintained',lung:'Insufficient effective ventilation',outcome:'Alarm may remain silent despite rising CO₂',explain:'During sleep, backup or pressure-targeted breaths can continue without adequate effective ventilation. SpO₂ may be preserved on oxygen; compare clinical gas exchange, not the detected rate alone.',scale:.28,flow:.3,tag:'Small effective breaths',color:'warning'},
   autotrigger:{title:'False triggering',pressure:'Repeated pressure cycles',volume:'Machine detects more breaths',lung:'True patient effort / ventilation uncertain',outcome:'High rate / minute ventilation may occur',explain:'Leak or flow fluctuations can trigger breaths without true patient effort. A high displayed respiratory rate is not necessarily true patient effort or proof of adequate gas exchange.',scale:.65,flow:.65,tag:'Leak-related triggering',color:'warning'},
   power:{title:'Power or device failure',pressure:'Support may be lost',volume:'No reliable ventilation from failed device',lung:'No mechanical gas from failed device',outcome:'Power / inoperative alarm may occur',explain:'A power transfer to working battery may preserve support; this model depicts actual cessation of delivery. Follow the individualized emergency plan, trained backup support and urgent assistance.',scale:0,flow:0,tag:'Support stopped',color:'warning'}
 };
 const palette={paper:'#f1f8f5',ink:'#234a49',muted:'#5b7670',teal:'#187f74',mint:'#d9eae5',gold:'#b96d32',coral:'#ead1c8',danger:'#95543b',line:'#b8d2cb'};
 if(scene){
   const ctx=scene.getContext('2d');
   let key='normal',mode='pc',playing=!reduced,elapsed=0,last=0,raf=0,visible=true;
   const data=()=>key==='obstruction'&&mode==='vc'?{...scenarios.obstruction,pressure:'May rise toward pressure limit',volume:'Target volume may be limited',outcome:'High pressure and/or low Vt may occur',explain:'With volume-targeted delivery, resistance can increase pressure required to deliver a breath. Pressure limits may reduce delivered volume. Device and mode determine the actual alarm; promptly assess the patient.'}:scenarios[key];
   function box(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
   function text(text,x,y,size=17,col=palette.ink,align='center',weight=650){ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.fillStyle=col;ctx.textAlign=align;ctx.fillText(text,x,y)}
   function path(points,width,color,dash=[]){ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.setLineDash([])}
   function tube(points){path(points,24,'#a7c4bc');path(points,15,'#fcfefa');path(points,2,'#d4e8e1')}
   function particlePath(points,t,col,density=1){let lengths=[],total=0;for(let i=1;i<points.length;i++){const l=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);lengths.push(l);total+=l}
     const spacing=48/Math.max(.25,density);for(let d=(t*.11)%spacing;d<total;d+=spacing){let rem=d;for(let j=0;j<lengths.length;j++){if(rem<=lengths[j]){const a=points[j],b=points[j+1],f=rem/lengths[j];ctx.beginPath();ctx.arc(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),4.7,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();break}rem-=lengths[j]}}
   }
   function lobe(cx,cy,mirror,scale,fill){ctx.save();ctx.translate(cx,cy);ctx.scale(mirror*scale,scale);ctx.beginPath();ctx.moveTo(8,-62);ctx.bezierCurveTo(-19,-78,-49,-57,-61,-8);ctx.bezierCurveTo(-74,39,-64,62,-30,62);ctx.bezierCurveTo(-10,62,6,45,10,15);ctx.bezierCurveTo(15,-15,16,-48,8,-62);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#b98c84';ctx.stroke();ctx.restore()}
   function warningDot(x,y){ctx.beginPath();ctx.arc(x,y,15,0,2*Math.PI);ctx.fillStyle='#fff0d6';ctx.fill();ctx.strokeStyle=palette.gold;ctx.lineWidth=2;ctx.stroke();text('!',x,y+6,19,palette.danger)}
   function monitor(phase,powered){
     box(36,80,197,192,22,'#e0eee8','#aac7bd');box(53,98,162,76,11,powered?'#214842':'#475c5d');
     text(powered?'Ventilator':'No delivery',134,119,14,'#d8eee8');
     if(powered){const pts=[];for(let i=0;i<=140;i+=2){const frac=(i/43+phase*2)%1;let amp=key==='disconnect'?5:key==='obstruction'&&mode==='vc'?30:17;pts.push([64+i,153-(frac<.42?amp*Math.min(frac/.09,1):0)])}path(pts,2.2,'#9ee5ce')}
     else path([[68,147],[200,147]],2,'#a0b3b3');
     box(54,193,72,17,6,'#b9d8ce');box(137,193,78,17,6,'#b9d8ce');box(54,224,161,28,9,'#edf6ef','#b4cfc5');
     text('DEVICE',134,242,14,palette.muted);
   }
   function draw(){
     const d=data(),period=key==='autotrigger'?1300:2600,phase=(elapsed%period)/period,flowOn=phase<.55,visualPhase=phase;
     const expanding=phase<.55?phase/.55:Math.max(0,(1-phase)/.45);
     const noDelivery=key==='power',disconnected=key==='disconnect',decann=key==='decann',occluded=key==='obstruction',leaky=key==='leak'||key==='autotrigger';
     ctx.clearRect(0,0,1000,365);box(0,0,1000,365,12,palette.paper);
     text('Simulated circuit',345,38,18,palette.muted,'left');text('PATIENT AIRWAY & LUNGS',797,38,18,palette.ink);
     box(636,57,325,283,25,'#fffaf3','#d8e2d7');
     // The simulated airway and lobes are stylized, not anatomy or circuit assembly instructions.
     const trachX=787,stemY=111,splitY=208,port=[714,153];
     const exp=1+.07*d.scale*expanding;
     lobe(763,264,1,exp,d.scale===0?'#e2d9d5':'#efc2b8');
     lobe(813,264,-1,exp,d.scale===0?'#e2d9d5':'#efc2b8');
     path([[trachX,stemY],[trachX,splitY],[748,247]],18,'#cf9587');
     path([[trachX,stemY],[trachX,splitY],[828,247]],18,'#cf9587');
     path([[trachX,stemY],[trachX,splitY],[748,247]],8,'#f5d3c7');
     path([[trachX,stemY],[trachX,splitY],[828,247]],8,'#f5d3c7');
     if(!decann){path([[714,153],[trachX,153]],17,'#c1d6cb');path([[714,153],[trachX,153]],9,'#fbfdf8')}
     else{ctx.beginPath();ctx.arc(trachX,153,8,0,Math.PI*2);ctx.fillStyle='#fff1dc';ctx.fill();ctx.strokeStyle='#b97959';ctx.lineWidth=3;ctx.stroke();text('Stoma',817,149,16,palette.danger,'left')}
     monitor(visualPhase,!noDelivery);
     box(233,147,22,23,7,'#a3c2b9');
     let mainPath;
     if(disconnected){mainPath=[[250,158],[356,158],[435,135],[536,135]];tube(mainPath);tube([[604,153],[714,153]]);path([[549,137],[588,148]],2,palette.gold,[4,7]);warningDot(563,119);text('Circuit gap',564,93,17,palette.danger)}
     else if(decann){mainPath=[[250,158],[355,158],[445,135],[554,135],[578,104],[616,104]];tube(mainPath);warningDot(625,94);text('Tube outside airway',477,82,17,palette.danger);path([[616,104],[640,100],[660,72]],2,palette.gold,[5,7])}
     else{mainPath=[[250,158],[355,158],[445,135],[565,135],[612,153],[714,153]];tube(mainPath)}
     if(occluded){box(771,171,32,22,6,'#b97959','#93553c');path([[775,177],[799,188]],3,'#fff1dc');warningDot(815,164);text('Resistance',852,190,16,palette.danger,'left')}
     if(leaky){path([[738,153],[700,111],[673,79]],7,'#e7b381',[5,7]);warningDot(683,101);text('Escape / leak',545,68,17,palette.danger)}
     // Inspiration only. An expiration animation is deliberately omitted; different circuits exhale differently.
     const move=flowOn;
     if(!noDelivery&&move){
       particlePath(mainPath,elapsed,palette.teal,key==='autotrigger'?1.4:1);
       if(disconnected)particlePath([[536,135],[560,135],[583,116]],elapsed,palette.gold,.7);
       else if(decann)particlePath([[616,104],[640,100],[660,72]],elapsed,palette.gold,.85);
       else{
         const p=[[714,153],[787,153],[787,occluded?169:208]];
         particlePath(p,elapsed,palette.teal,1);
         if(!occluded){particlePath([[787,208],[748,247]],elapsed,palette.teal,d.flow);particlePath([[787,208],[828,247]],elapsed,palette.teal,d.flow)}
         else if(d.flow>0)particlePath([[787,198],[787,208],[748,247]],elapsed,palette.teal,.23);
         if(leaky)particlePath([[738,153],[700,111],[673,79]],elapsed,palette.gold,1)
       }
     }
     const label=key==='decann'||key==='disconnect'||key==='power'?'No mechanical delivery':key==='obstruction'?'Flow restricted':key==='leak'?'Some gas escapes':key==='hypovent'?'Small effective breaths':key==='autotrigger'?'Detected cycles ≠ effort':'Gas reaches lungs';
     text(d.tag,442,305,18,d.color==='warning'?palette.danger:palette.teal);
     box(651,306,295,26,10,d.color==='warning'?'#fff0d9':'#e4f2e9');
     text(label,798,325,16,d.color==='warning'?palette.danger:palette.teal);
     if(noDelivery)warningDot(252,103);
   }
   function loop(t){if(!playing)return;if(last)elapsed+=Math.min(75,t-last);last=t;if(visible)draw();raf=requestAnimationFrame(loop)}
   function update(){
     let d=data();E('alarm-scene-title').textContent=d.title;
     E('alarm-pressure').textContent=d.pressure;E('alarm-volume').textContent=d.volume;E('alarm-lung').textContent=d.lung;
     E('alarm-outcome').textContent=d.outcome;E('alarm-explanation').textContent=d.explain;
     E('alarm-possible').classList.toggle('warn',d.color==='warning');
     E('alarm-mode-control').hidden=key!=='obstruction';
     document.querySelectorAll('[data-alarm-scenario]').forEach(b=>{b.classList.toggle('selected',b.dataset.alarmScenario===key);b.setAttribute('aria-pressed',String(b.dataset.alarmScenario===key))});
     document.querySelectorAll('[data-alarm-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.alarmMode===mode);b.setAttribute('aria-pressed',String(b.dataset.alarmMode===mode))});
     draw()
   }
   function setPlaying(on){playing=on;last=0;cancelAnimationFrame(raf);E('alarm-animation-toggle').setAttribute('aria-pressed',String(on));E('alarm-animation-toggle').textContent=on?'Pause animation':'Play animation';draw();if(on)raf=requestAnimationFrame(loop)}
   document.querySelectorAll('[data-alarm-scenario]').forEach(b=>b.addEventListener('click',()=>{key=b.dataset.alarmScenario;elapsed=0;update()}));
   document.querySelectorAll('[data-alarm-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.alarmMode;elapsed=0;update()}));
   E('alarm-animation-toggle').addEventListener('click',()=>setPlaying(!playing));
   if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)draw()},{rootMargin:'120px'}).observe(scene);
   document.addEventListener('visibilitychange',()=>{if(document.hidden){last=0;setPlaying(false)}});
   update();setPlaying(playing);
 }
 if(threshold){
   const ctx=threshold.getContext('2d'), values=[9,9,7,8,6,5,6,4,3,4,8,9], limitEl=E('alarm-limit'), persistEl=E('alarm-persistence'), pause=E('threshold-pause');
   let pos=0,run=false,timer,first=true;
   const settings=()=>({limit:Number(limitEl.value),persistence:Number(persistEl.value)});
   function evaluate(n){const {limit,persistence}=settings();let count=0,firstAlarm=null;for(let i=0;i<n;i++){count=values[i]<=limit?count+1:0;if(count>=persistence&&firstAlarm===null)firstAlarm=i+1}return{count,firstAlarm,limit,persistence}}
   function draw(){
     const {limit,persistence,count,firstAlarm}=evaluate(pos);E('limit-value').textContent=limit;E('persistence-value').textContent=persistence;
     E('threshold-count').textContent=count+' / '+persistence;
     E('threshold-result').textContent=firstAlarm!==null?'First detected at sample '+firstAlarm:pos===0?'Ready to play':pos===values.length?'No event in this trace':'Not detected yet';
     E('threshold-result').classList.toggle('detected',firstAlarm!==null);
     ctx.clearRect(0,0,1000,300);ctx.fillStyle='#f5faf6';ctx.fillRect(0,0,1000,300);
     const left=86,right=968,top=23,base=252,step=(right-left)/values.length, y=v=>base-(base-top)*v/10;
     function tx(s,x,Y,size=17,color=palette.ink,align='center'){ctx.font='650 '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,Y)}
     ctx.lineWidth=1;ctx.strokeStyle='#d8e7e0';for(let v of [0,2,4,6,8,10]){ctx.beginPath();ctx.moveTo(left,y(v));ctx.lineTo(right,y(v));ctx.stroke();tx(String(v),left-15,y(v)+5,14,palette.muted,'right')}
     for(let i=0;i<values.length;i++){let v=values[i],x=left+i*step+step*.18,w=step*.64;let revealed=i<pos;ctx.fillStyle=!revealed?'#dce8e2':v<=limit?'#c8804d':'#258f7c';ctx.beginPath();ctx.roundRect(x,y(v),w,base-y(v),[5,5,0,0]);ctx.fill();if(revealed)tx(v,x+w/2,y(v)-7,15,palette.ink);tx(String(i+1),x+w/2,277,15,palette.muted);if(firstAlarm===i+1){ctx.strokeStyle='#8b4f2e';ctx.lineWidth=3;ctx.strokeRect(x-3,y(v)-3,w+6,base-y(v)+6)}}
     ctx.setLineDash([9,7]);ctx.strokeStyle='#995832';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(left,y(limit));ctx.lineTo(right,y(limit));ctx.stroke();ctx.setLineDash([]);tx('Lower limit',right-5,y(limit)-10,16,'#8c522d','right');
     tx('Signal index',10,16,14,palette.muted,'left');
   }
   function stop(){run=false;clearInterval(timer);pause.textContent='Play';pause.setAttribute('aria-pressed','false')}
   function start(reset=false){stop();if(reset||pos===values.length)pos=0;run=true;pause.textContent='Pause';pause.setAttribute('aria-pressed','true');draw();timer=setInterval(()=>{pos=Math.min(values.length,pos+1);draw();if(pos===values.length){stop()}},700)}
   E('threshold-replay').addEventListener('click',()=>start(true));pause.addEventListener('click',()=>run?stop():start());
   [limitEl,persistEl].forEach(e=>e.addEventListener('input',()=>{stop();pos=values.length;draw()}));
   if(reduced){pos=values.length;draw();stop()}
   else{draw();stop();if('IntersectionObserver'in window){new IntersectionObserver((entries,o)=>{if(entries[0].isIntersecting&&first){first=false;start(true);o.disconnect()}},{threshold:.2}).observe(threshold)}}
   document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 }
})();
