import test from 'node:test';
import assert from 'node:assert/strict';
import {riders,legStats,helmetFrame} from '../js/helmets.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
import {workshopActions} from '../js/presentation.js';
import {SKIP,valid} from '../js/core.js';
import {summarize} from '../js/results.js';

const m=modules.A10B,p=makePrompt(m,'All',0,{},defaults);
const spoilers=/\b(?:20|30)\s*%|Berkson|collider|head\s+injur(?:y|ies)|\b80\s+riders/i;

test('A10B follows A8 and counts only valid votes',()=>{
 const order=Object.keys(modules),i=order.indexOf('A8');
 assert.ok(!order.includes('A10'));
 assert.deepEqual(order.slice(i,i+3),['A8','A10B','B1']);
 assert.match(p.caption,/all riders involved in these crashes/);
 assert.equal(p.fields[0].text,'Was the risk of leg injury higher among riders who wore helmets than among those who did not?');
 assert.equal(m.kind,'helmets');
 assert.equal(m.stages||1,1);
 assert.equal(p.fields.length,1);
 assert.deepEqual(p.fields[0].options,['Yes','No','Cannot tell from hospital records alone']);
 assert.doesNotMatch(JSON.stringify(p),spoilers);
 const room={packets:{},answers:{r_0:{}}},run={id:'r',module:'A10B',stage:0,assign:{}};
 for(const [u,q] of [...p.fields[0].options,'Yes',SKIP,'Invalid'].entries()){
  const value=q===SKIP?SKIP:{q};
  assert.equal(valid(p,value),q!=='Invalid');
  run.assign[u]='All';
  room.packets[u]={r_0:p};
  room.answers.r_0[u]=JSON.stringify(value);
 }
 const result=summarize(m,room,run,true);
 assert.equal(result.total,4);
 assert.deepEqual(Object.fromEntries(result.table.rows.map(([,q,n])=>[q,n])),
  {Yes:2,No:1,'Cannot tell from hospital records alone':1});
});

test('A10B separates serious leg, minor leg and serious head injuries',()=>{
 assert.equal(riders.length,80);
 assert.equal(new Set(riders.map(r=>String(r.id))).size,80);
 for(const r of riders){
  assert.equal(r.leg,r.minor||r.serious);
  assert.ok(Number(r.serious)+Number(r.minor)+Number(r.headOnly)<=1);
  assert.equal(r.admitted,r.serious||r.headOnly);
 }
 for(const helmet of [true,false]){
  const group=riders.filter(r=>r.helmet===helmet);
  assert.equal(group.length,40);
  assert.equal(group.filter(r=>r.leg).length,12);
  assert.equal(group.filter(r=>r.minor).length,4);
  assert.equal(group.filter(r=>r.serious).length,8);
  assert.equal(group.filter(r=>r.headOnly).length,helmet?2:12);
  assert.deepEqual(legStats(helmet,true),{n:helmet?10:20,injured:8,percent:helmet?80:40});
  assert.deepEqual(legStats(helmet,false),{n:40,injured:12,percent:30});
 }
});

const ids=records=>records.map(r=>String(r.id)).sort();
function admissions(visual,motion=false){
 const html=renderVisual(visual,{motion});
 const tags=html.match(/<[^>]*\bdata-rider="[^"]+"[^>]*>/g)||[];
 const entries=tags.map(tag=>{
  const id=tag.match(/data-rider="([^"]+)"/)[1];
  const admitted=tag.match(/data-admitted="(true|false)"/);
  assert.ok(admitted,'Missing admission status for rider '+id);
  return [id,admitted[1]==='true'];
 });
 assert.deepEqual(entries.map(([id])=>id).sort(),ids(riders));
 const status=new Map(entries);
 return riders.filter(r=>status.get(String(r.id)));
}

test('A10B hides the full register during voting and shows the same 80 riders on all four reveals',()=>{
 const question=renderVisual(p.visual,{motion:false});
 assert.doesNotMatch(question,spoilers);
 assert.deepEqual(Array.from(question.matchAll(/data-rider="([^"]+)"/g),m=>m[1]).sort(),ids(riders.filter(r=>r.admitted)));
 assert.equal(m.frames.length,4);
 for(const [index,frame] of m.frames.entries()){
  const stage=index+1;
  assert.equal(frame.showOnDashboard,true);
  assert.equal(frame.visual.kind,'helmets');
  assert.equal(frame.visual.stage,stage);
  const expected=riders.filter(r=>stage>=2&&r.serious||stage>=3&&r.headOnly);
  for(const motion of [false,true]){
   const admitted=admissions(frame.visual,motion);
   assert.equal(admitted.length,[0,16,30,30][index]);
   assert.deepEqual(ids(admitted),ids(expected));
  }
 }
});

test('A10B equalisation removes only ten extra head admissions and is reversible',()=>{
 const original=JSON.stringify([riders,m.frames]);
 for(const helmet of [true,false]){
  assert.deepEqual(legStats(helmet,true,true),{n:10,injured:8,percent:80});
  assert.deepEqual(legStats(helmet,false,true),{n:40,injured:12,percent:30});
 }
 const equal=helmetFrame(4,true,1);
 assert.equal(equal.visual.equal,true);
 assert.equal(equal.visual.revision,1);
 const selected=admissions(equal.visual);
 assert.equal(selected.length,20);
 for(const helmet of [true,false]){
  const arm=selected.filter(r=>r.helmet===helmet);
  assert.equal(arm.length,10);
  assert.deepEqual(ids(arm.filter(r=>r.leg)),ids(riders.filter(r=>r.helmet===helmet&&r.serious)));
  assert.equal(arm.filter(r=>r.headOnly).length,2);
 }
 const restored=helmetFrame(4,false,2);
 assert.equal(restored.visual.equal,false);
 assert.equal(restored.visual.revision,2);
 assert.deepEqual(ids(admissions(restored.visual)),ids(riders.filter(r=>r.admitted)));
 assert.deepEqual(legStats(false,true),{n:20,injured:8,percent:40});
 assert.equal(JSON.stringify([riders,m.frames]),original);
});

test('A10B presenter can advance all four frames and compare both scenarios without reopening voting',()=>{
 const actions=(phase,frame=0,equal=false,teach=false)=>workshopActions(
  {phase,frame,teach,result:{frame:helmetFrame(frame+1,equal)}},
  {stage:0,module:'A10B'},m,true
 ).map(([action])=>action);
 assert.equal(actions('closed')[0],'show');
 for(const phase of ['open','closed'])assert.ok(!actions(phase).includes('restartHelmets'));
 for(const i of [0,1,2]){
  const buttons=actions('revealed',i);
  assert.equal(buttons[0],'revealNext');
  assert.equal(buttons.includes('restartHelmets'),i>0);
  assert.ok(!buttons.includes('toggleHeads'));
 }
 for(const equal of [false,true]){
  const buttons=actions('revealed',3,equal);
  for(const action of ['toggleHeads','restartHelmets','teach','next'])assert.ok(buttons.includes(action));
  assert.ok(!buttons.includes('revealNext'));
  const teaching=actions('revealed',3,equal,true);
  assert.ok(teaching.includes('back'));
  assert.ok(teaching.includes('restartHelmets'));
  assert.ok(!teaching.includes('toggleHeads'));
 }
});

for(const withVote of [true,false])test('A10B keeps the dashboard and projector in sync while phones wait '+(withVote?'and votes stay intact':'when nobody voted'),async()=>{
 assert.equal(modules.A10B.kind,'helmets');
 const sid='6'.repeat(24),key='biaslab.rehearsal.'+sid;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'waiting',turn:'none'}};
 const data=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(data.get(key));
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'u':'1',setItem(){}};
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:false});
 // Keep the same tabs open throughout. Calling the storage listener simulates another tab's write.
 async function tab(role){
  const nodes=new Map();
  const node=id=>{
   if(id==='qr')return null;
   if(!nodes.has(id))nodes.set(id,{isConnected:true,querySelectorAll:()=>[],style:{},classList:{add(){}},updates:0,
    get innerHTML(){return this.html||'';},set innerHTML(value){this.html=value;this.updates++;},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  };
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={addEventListener(){},getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){globalThis.location=url;globalThis.document=doc;globalThis.window=win;}
  focus();
  await import('../js/app.js?helmets='+role+withVote);
  await new Promise(done=>setImmediate(done));
  return {focus,node,screen:node(role==='presenter'?'controls':'app'),refresh(){focus();win.storage();}};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
 const screens=[host.screen,projector.screen];
 let originalArrows;
 async function click(id){
  host.focus();
  assert.ok(host.screen.innerHTML.includes('id="'+id+'"'),'Missing presenter action '+id);
  const button=host.node(id);
  await button.click({currentTarget:button});
  projector.refresh();phone.refresh();
  const state=read().state;
  const showDiagram=state.phase==='revealed'&&!state.teach&&state.result?.frame?.visual?.stage===4&&!state.result.frame.visual.equal;
  const projected=projector.screen.innerHTML;
  assert.doesNotMatch(host.screen.innerHTML,/<figure[^>]*\bhp-dag\b/);
  assert.doesNotMatch(phone.screen.innerHTML,/\bhp-dag\b|teaching-note|Berkson|collider/i);
  assert.doesNotMatch(projected,/teaching-note|hospitalised children/);
  assert.doesNotMatch(JSON.stringify(read()),/teaching-note|hp-dag|hospitalised children/);
  assert.equal(projected.includes('hp-dag'),showDiagram);
  for(const action of ['dagAll','dagAdmitted','dagAdjust']){
   assert.equal(host.screen.innerHTML.includes('id="'+action+'"'),showDiagram,action);
  }
  assert.equal(host.screen.innerHTML.includes('id="dagWeights"'),showDiagram&&projected.includes('data-mode="adjust"'));
  if(showDiagram){
   const labels=projected.slice(projected.indexOf('hp-dag')).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
   assert.match(labels,/No helmet use.*Serious head injury.*Hospital admission.*Leg injury/);
   assert.match(labels,/if serious/);
   assert.doesNotMatch(projected,/Berkson|Reduces risk of/i);
   const arrows=projected.match(/<path\b[^>]*class="hp-arrow"[^>]*>/g)||[];
   assert.equal(arrows.length,3);
   originalArrows??=arrows;
   assert.deepEqual(arrows,originalArrows,'Conditioning must leave the causal arrows unchanged');
  }
  if(state.phase==='revealed'){
   assert.match(host.screen.innerHTML,/teaching-note/);
   assert.match(host.screen.innerHTML,/Berkson/);
   assert.match(host.screen.innerHTML,/collider/i);
   assert.match(host.screen.innerHTML,/hospitalised children/);
  }else assert.doesNotMatch(host.screen.innerHTML,/teaching-note/);
  for(const screen of [phone.screen,projector.screen]){
   assert.doesNotMatch(screen.innerHTML,/restartHelmets|Start explanation again|id="dag(All|Admitted|Adjust|Weights)"/);
  }
  if(state.phase==='closed'||state.phase==='revealed'){
   const text=phone.screen.innerHTML;
   assert.match(text,/Please look at the projector\./);
   assert.doesNotMatch(text,/<svg|<table|<img|released-map|Teaching takeaway|Audience votes|Presenter notes/);
   if(state.result?.frame?.title)assert.ok(!text.includes(state.result.frame.title));
  }
  return state;
 }

 host.focus();
 host.node('module').onchange({target:{value:'A10B'}});
 const open=await click('start');
 assert.equal(open.poll,'A10B');
 const current=read(),prompt=current.packets.u[open.turn];
 assert.equal(prompt.visual.stage,0);
 for(const screen of [projector.screen,phone.node('visual')]){
  assert.doesNotMatch(screen.innerHTML,spoilers);
  assert.equal((screen.innerHTML.match(/data-rider=/g)||[]).length,30);
 }
 if(withVote){
  current.answers={[open.turn]:{u:JSON.stringify({q:prompt.fields[0].options[0]})}};
  data.set(key,JSON.stringify(current));
 }
 assert.equal((await click('close')).phase,'closed');
 async function check(id,stage,equal=false){
  const state=await click(id);
  assert.equal(state.phase,'revealed');
  assert.equal(state.turn,open.turn);
  assert.equal(state.teach,false);
  assert.equal(state.frame,stage-1);
  assert.equal(state.result.frame.visual.equal,equal);
  assert.equal(host.screen.innerHTML.includes('Start explanation again'),stage>1);
  for(const screen of screens){
   const html=screen.innerHTML;
   assert.equal((html.match(/data-rider=/g)||[]).length,80);
   assert.equal((html.match(/data-admitted="true"/g)||[]).length,equal?20:[0,16,30,30][stage-1]);
   assert.equal(html.includes('hp-toggle'),false);
  }
 }
 await check('show',1);
 const first=read().state.result;
 function diagram(mode,weights=false){
  const html=projector.screen.innerHTML;
  assert.ok(html.includes('data-mode="'+mode+'"'),'Expected projector mode '+mode);
  assert.equal(html.includes('Path blocked at the collider'),mode==='all');
  assert.equal(html.includes('Non-causal path open'),mode!=='all');
  const values={all:['12/40','30%'],adm:['8/20','40%','8/10','80%'],adjust:['8/20','8/10','4/20','4/30','13.3%']};
  for(const value of values[mode])assert.ok(html.includes(value),'Missing '+value+' in '+mode);
  for(const value of ['27.5%','38.3%'])assert.equal(html.includes(value),weights,value);
  assert.deepEqual(read().answers,current.answers);
 }
 async function replay(){
  await check('restartHelmets',1);
  assert.deepEqual(read().state.result,first);
  assert.deepEqual(read().answers,current.answers);
  for(const stage of [2,3,4])await check('revealNext',stage);
  diagram('all');
 }
 await check('revealNext',2);
 await replay();
 await check('dagAdmitted',4);
 diagram('adm');
 await check('dagAdjust',4);
 diagram('adjust');
 await check('dagWeights',4);
 diagram('adjust',true);
 assert.ok((await click('teach')).teach);
 await check('back',4);
 diagram('adjust',true);
 await check('toggleHeads',4,true);
 await check('toggleHeads',4,false);
 diagram('adjust',true);
 await check('dagWeights',4);
 diagram('adjust');
 await check('dagAll',4);
 diagram('all');
 await check('dagAdmitted',4);
 diagram('adm');
 await check('toggleHeads',4,true);
 await replay();
 await check('toggleHeads',4,true);
 assert.ok((await click('teach')).teach);
 await check('back',4,true);
 await check('toggleHeads',4,false);
 assert.ok((await click('teach')).teach);
 await replay();
 assert.deepEqual(read().answers,current.answers);
 const next=await click('next');
 assert.equal(next.activity,'B1');
 assert.equal(read().run.module,'B1');
});
