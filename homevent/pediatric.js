/* Conceptual animation: aligned to the existing normalized waveform's cycle fractions. */
(function(){
 const canvas=document.querySelector('#wave-canvas'),toggle=document.querySelector('#breath-toggle');
 if(!canvas||!toggle)return;
 const marker=document.querySelector('#wave-marker'),lumi=document.querySelector('#breath-lumi'),phase=document.querySelector('#breath-phase');
 let running=false, elapsed=0, last=0, frame=0, previous='';
 function render(){
  const cycle=Math.min(3,Math.floor(elapsed/3000)), frac=(elapsed%3000)/3000;
  const mode=document.querySelector('[data-wave].active')?.dataset.wave||'st', ti=mode==='st'&&cycle===1?.32:.40;
  const inspiration=frac<ti;
  marker.style.left=(12.5+84*(cycle+frac)/4)+'%';marker.classList.add('shown');
  const focus=inspiration?'Inspiration · illustrative':'Expiration · illustrative';
  if(focus!==previous){phase.textContent=focus;previous=focus;}
  const expansion=inspiration?frac/ti:Math.exp(-(frac-ti)*5);
  lumi.style.transform='scale('+String(1+0.12*expansion)+')';
 }
 function tick(now){if(!running)return;if(last)elapsed=(elapsed+Math.min(100,now-last))%12000;last=now;render();frame=requestAnimationFrame(tick)}
 function pause(){running=false;last=0;cancelAnimationFrame(frame);toggle.setAttribute('aria-pressed','false');toggle.textContent='Play breathing animation'}
 toggle.addEventListener('click',()=>{if(running){pause();return;}running=true;last=0;toggle.setAttribute('aria-pressed','true');toggle.textContent='Pause animation';frame=requestAnimationFrame(tick)});
 document.querySelectorAll('[data-wave]').forEach(button=>button.addEventListener('click',()=>{elapsed=0;last=0;if(running||marker.classList.contains('shown'))render()}));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
})();
