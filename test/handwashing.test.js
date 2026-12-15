import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {defaults,makePrompt,modules} from '../js/modules.js';
import {handwashingFrame,summarize} from '../js/results.js';
import {handwashingView} from '../js/presentation.js';
import {liveUpdate} from '../js/live.js';

test('B7 compares Yes rates before explaining the bias, with no release to participant phones',async()=>{
 const sid='7'.repeat(24),key='biaslab.rehearsal.'+sid;
 const members=Object.fromEntries(Array.from({length:44},(_,i)=>['user'+i,{joined:true}]));
 const room={owner:'rehearsal-owner',members,state:{phase:'waiting',turn:'none'}};
 const data=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(data.get(key));
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'user0':'1',setItem(){}};
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:false});

 // Keep all three tabs open and deliver storage events after each presenter action.
 async function tab(role){
  const nodes=new Map();
  function node(id){
   if(id==='qr')return null;
   if(!nodes.has(id))nodes.set(id,{innerHTML:'',isConnected:true,querySelectorAll:()=>[],style:{},classList:{add(){}},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  }
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={addEventListener(){},getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){globalThis.location=url;globalThis.document=doc;globalThis.window=win;}
  focus();
  await import('../js/app.js?handwashing='+role);
  await new Promise(done=>setImmediate(done));
  const screen=()=>node(role==='presenter'?'controls':'app').innerHTML;
  return {focus,node,screen,refresh(){focus();win.storage();}};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
 async function click(id){
  host.focus();
  assert.ok(host.screen().includes('id="'+id+'"'),'Missing presenter action '+id);
  const button=host.node(id);
  await button.click({currentTarget:button});
  projector.refresh();phone.refresh();
  if(id!=='start'){
   assert.match(phone.screen(),/Please look at the projector\./);
   assert.doesNotMatch(phone.screen(),/hw-fill|<table|Group [AB]|30%|60%|skipping handwashing|social desirability|Teaching takeaway/i);
  }
  return read().state;
 }
 host.focus();
 host.node('module').onchange({target:{value:'B7'}});
 const open=await click('start');
 assert.equal(open.phase,'open');
 assert.match(phone.node('fields').innerHTML,/without washing your hands first/);
 assert.doesNotMatch(projector.screen(),/Sometimes people forget|social desirability/i);

 // Each group has 20 answers plus one skip and one missing response.
 const current=read(),votes={};
 for(const [group,yes] of [['A',6],['B',12]]){
  const ids=Object.keys(members).filter(uid=>current.run.assign[uid]===group);
  assert.equal(ids.length,22);
  ids.slice(0,20).forEach((uid,i)=>{votes[uid]=JSON.stringify({q:i<yes?'Yes':'No'});});
  votes[ids[20]]=JSON.stringify(SKIP);
 }
 current.answers={[open.turn]:votes};
 data.set(key,JSON.stringify(current));
 assert.equal((await click('close')).phase,'closed');
 assert.match(host.screen(),/>Reveal results</);
 assert.doesNotMatch(projector.screen(),/hw-fill|social desirability/i);

 const shown=await click('show');
 assert.equal(shown.frame,0);
 assert.equal(shown.result.summary,undefined);
 assert.equal(read().exports[current.run.id].summary.total,40);
 assert.match(host.screen(),/>Explain the bias</);
 assert.doesNotMatch(host.screen(),/id="teach"/);
 for(const tab of [host,projector]){
  const html=tab.screen(),text=html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  assert.match(text,/How many admitted skipping handwashing\?/);
  assert.match(text,/Did the two groups differ in their actual behaviour, or did the wording make one group more willing to admit it\?/);
  assert.match(text,/Sometimes people forget to wash their hands before a meal/);
  assert.match(text,/Group A Without the introduction 30% 6\/20 answered Yes/);
  assert.match(text,/Group B With the introduction 60% 12\/20 answered Yes/);
  const widths=[...html.matchAll(/class="hw-fill"[^>]*width:\s*([\d.]+)%/g)].map(m=>Number(m[1]));
  assert.deepEqual(widths,[30,60]);
  assert.doesNotMatch(text,/Percent of applicable answers|Show response distribution/i);
  if(tab===host)assert.match(html,/teaching-note.*Social desirability bias.*TB medication/);
  else assert.doesNotMatch(html,/social desirability|teaching-note|TB medication/i);
 }
 assert.equal((await click('revealNext')).frame,1);
 for(const tab of [host,projector])assert.match(tab.screen(),/Social Desirability Bias/);
 assert.ok((await click('teach')).teach);
 assert.match(projector.screen(),/Teaching takeaway/);
 const back=await click('back');
 assert.equal(back.frame,1);
 assert.equal(back.teach,false);
 assert.match(projector.screen(),/Social Desirability Bias/);
 assert.equal(back.turn,open.turn);
 assert.deepEqual(read().answers,current.answers);
});

function results(a,b,mock=false){
 const m=modules.B7,run={module:'B7',id:'wash',stage:0,assign:{}};
 const room={packets:{},answers:{wash_0:{}}};
 for(const [arm,[yes,no]] of [['A',a],['B',b]]){
  const packet=makePrompt(m,arm,0,{},defaults);
  for(let i=0;i<yes+no+1;i++){
   const uid='guest_'+arm+'_'+i;
   run.assign[uid]=arm;
   room.packets[uid]={wash_0:packet};
   room.answers.wash_0[uid]=JSON.stringify(i===yes+no?SKIP:{q:i<yes?'Yes':'No'});
  }
 }
 const summary=summarize(m,room,run,mock);
 const frame=handwashingFrame(m.frames[0],summary);
 return {frame,html:handwashingView(frame,String),summary};
}

test('B7 shows small counts and percentages on the live projector and keeps phones free of results',()=>{
 for(const [yes,no,rate] of [[1,2,'33.3%'],[2,18,'10%'],[18,2,'90%'],[0,1,'0%'],[1,0,'100%']]){
  const total=yes+no;
  const {frame,html,summary}=results([yes,no],[2,1]);
  assert.deepEqual(frame.handwashing,{A:{yes,total},B:{yes:2,total:3}});
  assert.equal(summary.total,total+3);
  assert.ok(summary.table.rows.every(([,answer])=>['Yes','No'].includes(answer)));
  assert.match(html,/66\.7%/);
  assert.match(html,/2\/3 answered Yes/);
  assert.ok(html.includes('<strong>'+rate+'</strong><span>'+yes+'/'+total+' answered Yes'));
  assert.equal((html.match(/hw-fill/g)||[]).length,2);
  assert.doesNotMatch(html,/Too few responses|Suppressed/i);
  const patch=liveUpdate({state:{turn:'wash_0',phase:'revealed',frame:0,result:{frame}}});
  assert.deepEqual(patch.state,{turn:'wash_0',phase:'revealed'});
  assert.deepEqual(patch['control/projection'].result.frame,frame);
  assert.doesNotMatch(JSON.stringify(patch['control/projection']),/guest_|Social Desirability/i);
 }
 assert.deepEqual(results([1,0],[0,1]),results([1,0],[0,1],true));
});

test('B7 distinguishes absent responses from zero percent and handles unanimous replies',()=>{
 for(const mock of [false,true]){
  const {html,frame}=results([0,0],[0,0],mock);
  assert.deepEqual(frame.handwashing,{A:{empty:true},B:{empty:true}});
  assert.equal((html.match(/No responses/g)||[]).length,2);
  assert.doesNotMatch(html,/hw-fill|NaN|0%|0\/0/);
  const rates=results([0,10],[10,0],mock);
  assert.match(rates.html,/width:0%/);
  assert.match(rates.html,/width:100%/);
  assert.match(rates.html,/0\/10 answered Yes/);
  assert.match(rates.html,/10\/10 answered Yes/);
 }
});
