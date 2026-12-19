'use strict';
(function(){
 const cases=window.SPEC_CASES;
 const portraits={sleep:'sleep',decann:'emergencies',circuit:'circuits',transition:'transition',infection:'infection',mode:'modes'};
 if(!cases||!document.getElementById('case-dashboard'))return;
 const E=id=>document.getElementById(id);
 const states=new Map(cases.map(c=>[c.id,{step:0,answers:[],done:false}]));
 let selected=cases.find(c=>c.id===new URLSearchParams(location.search).get('case'))||cases[0];
 const state=()=>states.get(selected.id);
 function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 function renderList(){
   let total=0;
   for(const c of cases){
     const st=states.get(c.id);if(st.done)total++;
     const b=document.querySelector('[data-case="'+c.id+'"]');
     const icon=b.querySelector('.case-icon');if(icon&&!icon.querySelector('img')){const img=document.createElement('img');img.src='assets/lesson-'+(portraits[c.id]||'cases')+'.webp';img.alt='';icon.replaceChildren(img)}
     b.setAttribute('aria-pressed',String(c===selected));
     b.classList.toggle('selected',c===selected);
     b.querySelector('.case-status').textContent=st.done?'✓':st.answers.length?st.answers.length+'/'+c.steps.length:'';
     b.querySelector('.case-status').setAttribute('aria-label',st.done?'Completed':st.answers.length+' answered');
   }
   E('case-completed').textContent=total+' / '+cases.length+' completed';
 }
 function showFeedback(q,answered){
   const correct=answered===q.correct, box=E('case-feedback');
   box.hidden=false;box.className='case-feedback '+(correct?'correct':'review');
   box.replaceChildren(el('strong',correct?'Good clinical reasoning':'Let’s reconsider'),el('p',q.options[answered].feedback));
   if(!correct)box.append(el('p','Preferred approach: '+q.options[q.correct].feedback.replace(/^Correct\.\s*/i,'')));
   box.append(el('p','Key takeaway: '+q.takeaway,'case-takeaway'));
   E('case-next').disabled=false;
   E('case-next').textContent=state().step===selected.steps.length-1?'Review case':'Next decision';
 }
 function render(){
   const c=selected,s=state();
   renderList();
   if(E('case-portrait'))E('case-portrait').src='assets/lesson-'+(portraits[c.id]||'cases')+'.webp';
   E('case-topic').textContent=c.topic;
   E('case-step-count').textContent=s.done?'Case complete':'Decision '+(s.step+1)+' of '+c.steps.length;
   E('case-title').textContent=c.title;
   E('case-intro').textContent=c.intro;
   const metrics=E('case-metrics');metrics.replaceChildren();
   c.metrics.forEach(([label,value])=>{const d=el('div');d.append(el('span',label),el('strong',value));metrics.append(d)});
   const tr=E('case-step-track');tr.replaceChildren();tr.setAttribute('aria-label',s.answers.length+' of '+c.steps.length+' decisions answered');
   c.steps.forEach((_,i)=>tr.append(el('span','',i<s.answers.length?'answered':i===s.step?'current':'')));
   const sources=E('case-sources');sources.replaceChildren();
   c.references.forEach(r=>{const a=el('a',r.title);a.href=r.url;a.target='_blank';a.rel='noopener';sources.append(a)});
   const a=el('a','Review the related learning module','inline-link');a.href=c.module;sources.append(a);
   E('case-question-area').hidden=s.done;E('case-summary').hidden=!s.done;
   if(s.done){
      const sum=E('case-summary'),correct=s.answers.filter((v,i)=>v===c.steps[i].correct).length;
      const title=el('h3','Case reflection');title.tabIndex=-1;title.id='case-reflection-title';
      const summary=el('p',correct+' of '+c.steps.length+' first responses matched the teaching points. Review the reasoning below; this is a learning activity, not a clinical competency score.');
      const list=el('ul',undefined,'case-reflection');c.steps.forEach(q=>list.append(el('li',q.takeaway)));
      const actions=el('div',undefined,'case-actions');const restart=el('button','Try this case again','btn secondary');restart.type='button';restart.addEventListener('click',reset);
      const next=el('button','Choose next case','btn primary');next.type='button';next.addEventListener('click',()=>{const remaining=cases.find(x=>!states.get(x.id).done&&x!==c);selected=remaining||cases[(cases.indexOf(c)+1)%cases.length];render();E('case-title').focus()});
      actions.append(restart,next);sum.replaceChildren(title,summary,list,actions);return;
   }
   const q=c.steps[s.step],answered=s.answers[s.step];
   E('case-clue').textContent=q.clue;E('case-question').textContent=q.prompt;
   E('case-feedback').hidden=true;E('case-next').disabled=answered===undefined;E('case-next').textContent=s.step===c.steps.length-1?'Review case':'Next decision';
   const opts=E('case-options');opts.replaceChildren();
   q.options.forEach((opt,i)=>{
      const b=el('button',undefined,'case-option');
      b.type='button';
      b.append(el('span',String.fromCharCode(65+i),'case-option-letter'),el('span',opt.text));
      if(answered!==undefined){b.disabled=true;if(i===q.correct)b.classList.add('right');if(i===answered&&i!==q.correct)b.classList.add('chosen-wrong')}
      b.addEventListener('click',()=>{if(state().answers[state().step]!==undefined)return;state().answers[state().step]=i;render()});
      opts.append(b)
   })
   if(answered!==undefined)showFeedback(q,answered);
 }
 function reset(){states.set(selected.id,{step:0,answers:[],done:false});render();E('case-question').focus()}
 document.querySelectorAll('[data-case]').forEach(btn=>btn.addEventListener('click',()=>{selected=cases.find(x=>x.id===btn.dataset.case);render();E('case-title').focus()}));
 E('case-reset').addEventListener('click',reset);
 E('case-next').addEventListener('click',()=>{const s=state();if(s.answers[s.step]===undefined)return;if(s.step===selected.steps.length-1){s.done=true;render();E('case-reflection-title').focus()}else{s.step++;render();E('case-question').focus()}});
 render();
})();
