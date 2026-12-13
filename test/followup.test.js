import test from 'node:test';
import assert from 'node:assert/strict';
import {followupExercise as m,renderFollowup,mountFollowup} from '../js/followup.js';

test('A8 starts with a decision based on the assessed patients',()=>{
 const p=m.prompt(),q=p.fields[0],html=renderFollowup(p.visual);
 assert.match(p.caption,/Patients who attended their six-month follow-up visit were recruited for the assessment\./);
 assert.doesNotMatch(p.caption+JSON.stringify(m.frames)+m.presenterNote+renderFollowup(m.frames[2].visual),/came back|check-up/i);
 assert.match(q.text,/recommend to a new patient/);
 assert.ok(q.options.includes('I need more information to decide'));
 assert.match(html,/40 of 50 assessed patients improved/);
 assert.match(html,/54 of 90 assessed patients improved/);
 assert.match(html,/80%/);assert.match(html,/60%/);
 assert.doesNotMatch(html+p.caption,/unknown|missing|trac(ed|ing)|attrition|lost to follow-up/i);
});

test('A8 retains the same 200 figures and only resolves missing outcomes after tracing',()=>{
 const expect=[
  [{retained:100},{retained:100}],
  [{retained:50,lost:50},{retained:90,lost:10}],
  [{better:40,same:10,lost:50},{better:54,same:36,lost:10}],
  [{better:50,same:50},{better:60,same:40}]
 ];
 const snapshots=[];
 for(const [i,f] of m.frames.entries()){
  const html=renderFollowup(f.visual,false);
  assert.doesNotMatch(html,/class="fu-toggle"/);
  const patients=new Map(),totals=[{},{}];
  for(const [,group,id,outcome] of html.matchAll(/data-patient="([AB])(\d+)" data-outcome="(\w+)"/g)){
   patients.set(group+id,outcome);
   const bucket=totals[Number(group==='B')];
   bucket[outcome]=(bucket[outcome]||0)+1;
  }
  assert.equal(patients.size,200);
  snapshots.push(patients);
  assert.deepEqual(totals,expect[i]);
  if(i===2){
   assert.match(html,/40 of 50 improved, 80%/);
   assert.match(html,/54 of 90 improved, 60%/);
  }
  if(i===3){
   assert.match(html,/50 of 100 improved, 50%/);
   assert.match(html,/60 of 100 improved, 60%/);
   assert.match(html,/10 of 50 traced patients improved/);
   assert.match(html,/6 of 10 traced patients improved/);
  }
 }
 const [enrolled,followed,observed,traced]=snapshots;
 const additional={A:0,B:0};
 for(const id of enrolled.keys()){
  assert.equal(followed.get(id)==='lost',observed.get(id)==='lost',id);
  if(observed.get(id)!=='lost')assert.equal(traced.get(id),observed.get(id),id);
  else if(traced.get(id)==='better')additional[id[0]]++;
 }
 assert.deepEqual(additional,{A:10,B:6});
});

// Use each row's actual movable icons so animation tests also cover the static SVG.
function mockRow(html,group){
 const moved=[];
 for(const [tag] of html.matchAll(/<path [^>]+>/g)){
  const attrs=Object.fromEntries(Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g),m=>[m[1],m[2]]));
  if(!attrs['data-patient']?.startsWith(group)||!('data-fu-move' in attrs))continue;
  moved.push({...attrs,dataset:{patient:attrs['data-patient'],fuMove:attrs['data-fu-move']},
   setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];}});
 }
 const els={};
 return {moved,dataset:{fuRow:group},querySelectorAll:()=>moved,querySelector:k=>els[k]??={style:{}}};
}
test('A8 moves both groups, pauses, resumes, replays and traces all missing patients',()=>{
 let cb;const backup={raf:globalThis.requestAnimationFrame,caf:globalThis.cancelAnimationFrame};
 globalThis.requestAnimationFrame=fn=>{cb=fn;return 1;};
 globalThis.cancelAnimationFrame=()=>{cb=null;};
 try{
  for(const stage of ['loss','traced']){
   const tracing=stage==='traced',html=renderFollowup({stage});
   const rows=['A','B'].map(group=>mockRow(html,group));
   const els={'[data-fu-row="A"]':rows[0],'[data-fu-row="B"]':rows[1]};
   const panel={isConnected:true,dataset:{followup:stage},querySelector:k=>els[k]??={style:{}},querySelectorAll:()=>rows};
   const button=panel.querySelector('.fu-toggle');
   const losses=()=>rows.map(r=>Number(r.querySelector('[data-fu-count]').textContent));
   const values=()=>rows.map(r=>String(r.querySelector('[data-fu-value]').textContent));
   const fills=()=>rows.map(r=>r.moved.map(icon=>icon.fill));
   const settled=fills();
   assert.deepEqual(rows.map(r=>r.moved.length),[50,10]);
   mountFollowup({querySelectorAll:()=>[panel]});
   assert.equal(button.textContent,'Pause');
   const initial=tracing?['80%','60%']:['100','100'];
   assert.deepEqual(values(),initial);
   assert.deepEqual(losses(),tracing?[50,10]:[0,0]);
   const firstFills=fills();
   cb(performance.now()+(tracing?1800:2750));
   const [a,b]=losses();
   assert.ok(a>0 && a<50);
   assert.ok(b>0 && b<10);
   assert.deepEqual(values(),tracing?[Math.round(100*(40+(50-a)/5)/(100-a))+'%','60%']:[String(100-a),String(100-b)]);
   for(const row of rows)assert.equal(new Set(row.moved.map(x=>x.transform)).size,row.moved.length);
   button.onclick();assert.equal(cb,null);assert.equal(button.textContent,'Resume');
   assert.deepEqual(losses(),[a,b]);
   button.onclick();assert.equal(button.textContent,'Pause');assert.deepEqual(losses(),[a,b]);
   cb(performance.now()+7000);
   assert.equal(button.textContent,'Replay');
   assert.deepEqual(values(),tracing?['50%','60%']:['50','90']);
   assert.deepEqual(losses(),tracing?[0,0]:[50,10]);
   assert.deepEqual(fills(),settled);
   button.onclick();assert.deepEqual(values(),initial);
   assert.deepEqual(fills(),firstFills);
   cb(performance.now()+7000);
   assert.deepEqual(fills(),settled);
  }
 }finally{globalThis.requestAnimationFrame=backup.raf;globalThis.cancelAnimationFrame=backup.caf;}
});
