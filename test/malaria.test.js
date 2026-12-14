import test from 'node:test';
import assert from 'node:assert/strict';
import {modules, defaults, makePrompt} from '../js/modules.js';
import {summarize} from '../js/results.js';
import {SKIP} from '../js/core.js';

test('E1 keeps two independent votes private until the reveal and exports separate totals', async t=>{
 const sid='e'.repeat(24), key='biaslab.rehearsal.'+sid;
 const initial={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'waiting',turn:'none'}};
 const data=new Map([[key,JSON.stringify(initial)]]);
 const read=()=>JSON.parse(data.get(key));
 const globals={
  localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},
  sessionStorage:{getItem:k=>k.includes('participant')?'u':'1',setItem(){}},
  window:{addEventListener(){}},history:{replaceState(){}},matchMedia:()=>({matches:false}),
  FormData:class {constructor(form){this.form=form}get(name){return this.form[name]}},
  document:null,location:null
 };
 for(const [name,value] of Object.entries(globals)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name]});
 }
 let visit=0;
 async function view(role){
  const nodes=new Map();
  function node(k){
   if(k==='qr')return null;
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',style:{},classList:{add(){}},
    insertAdjacentHTML(_,html){this.innerHTML+=html},addEventListener(name,fn){this[name]=fn}});
   return nodes.get(k);
  }
  globalThis.location=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  globalThis.document={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  await import('../js/app.js?nets='+visit++);
  await new Promise(done=>setImmediate(done));
  return node;
 }
 async function act(action){
  const host=await view('presenter');
  if(action==='start')host('module').onchange({target:{value:'E1'}});
  const button=host(action);
  await button.click({currentTarget:button});
  assert.equal(host('status').textContent||'','');
 }
 async function checkPhone(){
  const html=(await view('participant'))('app').innerHTML;
  assert.match(html,/Please look at the projector\./);
  assert.doesNotMatch(html,/<table|<svg|5%|20%|100%|overadjustment|mediator|audience votes/i);
 }
 function checkPrompt(html,stage){
  for(const pct of stage?[80,20]:[8,17])assert.match(html,new RegExp('\\b'+pct+'%'));
  if(!stage)assert.doesNotMatch(html,/regular (?:users?|use)|80%|adjust for/i);
  else{
   assert.match(html,/six-month risk of malaria between the free-net group and the usual-practice group/);
   assert.match(html,/once among children who used nets regularly and once among children who didn’t/);
  }
  assert.doesNotMatch(html,/overadjustment|mediator|audience aggregates|(?:Question|Vote) \d/i);
 }
 assert.equal(modules.E1.stages,2);
 assert.equal(modules.E1.kind,'nets');
 for(const [stage,q] of ['Yes','No'].entries()){
  await act(stage?'stage':'start');
  const {state,packets}=read();
  assert.equal(state.phase,'open');
  assert.equal(state.step,stage+1);
  const packet=packets.u[state.turn];
  assert.ok(packet.visual);
  assert.equal(packet.fields[0].key,'q');
  assert.deepEqual(packet.fields[0].options,['Yes','No','Unsure']);
  assert.equal(packet.preselected,undefined);
  checkPrompt((await view('projector'))('app').innerHTML,stage);
  const phone=await view('participant');
  checkPrompt(phone('app').innerHTML+phone('visual').innerHTML+phone('fields').innerHTML,stage);
  await phone('answerForm').onsubmit({preventDefault(){},target:{q}});
  assert.deepEqual(JSON.parse(read().answers[state.turn].u),{q});
  await act('close');
  assert.equal(read().state.phase,'closed');
  assert.equal(read().state.votes,undefined);
  await checkPhone();
  assert.doesNotMatch((await view('projector'))('app').innerHTML,/1 \(100%\)|overadjustment/i);
 }
 await act('show');
 await checkPhone();
 const html=(await view('projector'))('app').innerHTML.replace(/<[^>]*>/g,' ');
 for(const [cases,n] of [[4,80],[1,20],[4,20],[16,80]]){
  assert.match(html,new RegExp('\\b'+cases+'\\s*(?:/|of|out of)\\s*'+n+'\\b'));
 }
 assert.match(html,/\b5%/);
 assert.match(html,/\b20%/);
 await act('revealNext');
 await checkPhone();
 assert.match((await view('projector'))('app').innerHTML,/overadjustment/i);
 const exported=Object.values(read().exports);
 assert.equal(exported.length,1);
 const {module,summary}=exported[0];
 assert.equal(module,'E1');
 assert.equal(summary.pairedVotes,undefined);
 assert.equal(summary.table.head[0],'Answer');
 assert.equal(summary.table.head.length,3);
 assert.notEqual(summary.table.head[1],summary.table.head[2]);
 assert.deepEqual(summary.table.rows,[
  ['Yes','1 (100%)','0 (0%)'],['No','0 (0%)','1 (100%)'],['Unsure','0 (0%)','0 (0%)']
 ]);
});

test('E1 uses the valid votes in each question as its own denominator',()=>{
 const m=modules.E1,run={id:'r',stage:1,module:'E1'};
 const room={packets:{},answers:{r_0:{},r_1:{}}};
 for(const [id,answers] of Object.entries({a:['Yes','Unsure'],b:['No',SKIP],c:['invalid','invalid']})){
  room.packets[id]={};
  answers.forEach((q,s)=>{
   const turn='r_'+s;
   room.packets[id][turn]=makePrompt(m,'All',s,{},defaults);
   room.answers[turn][id]=JSON.stringify(q===SKIP?q:{q});
  });
 }
 assert.deepEqual(summarize(m,room,run).table.rows,[
  ['Yes','1 (50%)','0 (0%)'],['No','1 (50%)','0 (0%)'],['Unsure','0 (0%)','1 (100%)']
 ]);
});
