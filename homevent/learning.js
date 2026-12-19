'use strict';
(function(){
 const E=id=>document.getElementById(id);
 const node=(tag,text,cls)=>{let x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x};
 const models=window.SPEC_PLATFORMS||[];
 const a=E('platform-a'),b=E('platform-b'),result=E('platform-compare');
 function showModel(m){
  const card=node('article',null,'platform-col'),ph=node('div',null,'platform-photo');
  if(m.img){const im=node('img');im.src='assets/'+m.img;im.alt=m.title+' manufacturer photograph';ph.append(im)}else ph.append(node('p','Photo not verified'));
  const body=node('div',null,'platform-card-body');body.append(node('span',m.brand,'platform-brand'),node('h3',m.title));
  const dl=node('dl');
  for(const [label,value] of [['Circuit options',m.circuit],['Key distinction',m.feature],['Pediatric scope',m.pediatric]]){let d=node('div');d.append(node('dt',label),node('dd',value));dl.append(d)}body.append(dl);
  if(m.src){const l=node('a','Specifications / manual','inline-link');l.href=m.src;l.target='_blank';l.rel='noopener';body.append(l)}
  card.append(ph,body);return card;
 }
 if(a&&b&&result){
  const update=()=>{let ma=models.find(m=>m.key===a.value),mb=models.find(m=>m.key===b.value);if(ma&&mb)result.replaceChildren(showModel(ma),showModel(mb))};
  a.addEventListener('change',update);b.addEventListener('change',update);update();
  document.querySelectorAll('[data-compare-model]').forEach(btn=>btn.addEventListener('click',()=>{b.value=btn.dataset.compareModel;update();a.scrollIntoView({behavior:'smooth',block:'center'});b.focus({preventScroll:true})}));
 }
 for(const btn of document.querySelectorAll('[data-wave-jump]')){
  btn.addEventListener('click',()=>{const target=document.querySelector('[data-wave="'+btn.dataset.waveJump+'"]');if(target){target.click();target.scrollIntoView({behavior:'smooth',block:'center'});target.focus({preventScroll:true})}})
 }
 // Select the correct existing airway simulator for circuit cards.
 for(const btn of document.querySelectorAll('[data-circuit-jump]')){
  btn.addEventListener('click',()=>{let target=document.querySelector('[data-circuit="'+btn.dataset.circuitJump+'"]');if(target)target.click()})
 }
 const alarm=new URLSearchParams(location.search).get('scenario');if(alarm){const target=[...document.querySelectorAll('[data-alarm-scenario]')].find(x=>x.dataset.alarmScenario===alarm);target?.click()}
 const updateReviewed=()=>{let reviewed=[];try{reviewed=JSON.parse(localStorage.getItem('spec-reviewed')||'[]')}catch{};document.querySelectorAll('[data-reviewed]').forEach(x=>x.textContent=reviewed.includes(x.dataset.reviewed)?'✓':'')};updateReviewed();
 // Highlight the ACRES result as inputs change; this does not alter its published scoring implementation.
 const ac=E('acres'),score=E('ac-score');if(ac&&score){const out=ac.querySelector('.acres-result');new MutationObserver(()=>{out.classList.remove('score-change');void out.offsetWidth;out.classList.add('score-change')}).observe(score,{childList:true,characterData:true,subtree:true})}
})();
