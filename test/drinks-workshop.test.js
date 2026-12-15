import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';

const sid='6'.repeat(24),key='biaslab.rehearsal.'+sid;
let state,serial=0;
const read=()=>JSON.parse(state);
function setup(room){
 state=JSON.stringify(room);
 globalThis.localStorage={getItem:k=>k===key?state:null,setItem(k,v){assert.equal(k,key);state=v;}};
 globalThis.history={replaceState(){}};
}
async function tab(role,uid){
 const nodes=new Map(),win={addEventListener(name,fn){this[name]=fn;}};
 function node(id){
  if(id==='qr')return null;
  if(!nodes.has(id))nodes.set(id,{isConnected:true,innerHTML:'',classList:{add(){}},
   insertAdjacentHTML(_,v){this.innerHTML+=v;},addEventListener(name,fn){this[name]=fn;},
   querySelectorAll(){return [];},querySelector(){return null;}});
  return nodes.get(id);
 }
 const doc={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
 function focus(){
  globalThis.document=doc;globalThis.window=win;
  globalThis.sessionStorage={getItem:k=>k.includes('participant')?uid:'1',setItem(){}};
  globalThis.location=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  globalThis.matchMedia=()=>({matches:true});
 }
 focus();
 await import('../js/app.js?drinksWorkshop='+ ++serial);
 await new Promise(done=>setImmediate(done));
 return {node,html:()=>node('app').innerHTML,refresh(){focus();win.storage();},
  select(value){focus();node('module').onchange({target:{value}});},
  async click(id){
   focus();
   assert.ok(node('controls').innerHTML.includes('id="'+id+'"'),id+' should be available');
   await node(id).click({currentTarget:node(id)});
   assert.equal(node('status').className==='notice',false,node('status').textContent);
  }
 };
}

test('B6 keeps the private cue on the right phone and releases paired choices only after closing',async()=>{
 setup({owner:'rehearsal-owner',members:{a:{joined:true},b:{joined:true}},state:{phase:'waiting',turn:'none'}});
 const host=await tab('presenter'),projector=await tab('projector');
 await host.click('start');
 const room=read(),opening=room.state.turn;
 const symptomatic=Object.keys(room.run.assign).find(uid=>room.run.assign[uid]==='A');
 const neutral=symptomatic==='a'?'b':'a';
 assert.equal(room.run.assign[neutral],'B');
 const phoneA=await tab('participant',symptomatic),phoneB=await tab('participant',neutral);
 const refresh=()=>{host.refresh();phoneA.refresh();phoneB.refresh();projector.refresh();};
 const response=q=>JSON.stringify({q});
 const initial={[symptomatic]:response('Rose Milk'),[neutral]:response('Lime Soda')};
 room.answers={[opening]:initial};
 state=JSON.stringify(room);refresh();
 assert.match(phoneA.html(),/Rose Milk.*suspected food poisoning/);
 assert.match(phoneA.html(),/Oops!! You began to feel unwell.*drinks-hospital\.webp/);
 assert.doesNotMatch(phoneB.html()+projector.html(),/drinks-hospital|Oops!!/);
 assert.doesNotMatch(phoneA.html(),/Lime Soda|Pondicherry/);
 assert.match(phoneB.html(),/An evening in Pondicherry/);
 assert.doesNotMatch(phoneB.html(),/Rose Milk|Lime Soda|poisoning/);
 assert.match(projector.html(),/Welcome to BiasLab!/);
 assert.doesNotMatch(projector.html(),/poisoning|Pondicherry/);
 assert.doesNotMatch(host.node('controls').innerHTML,/teaching-note|Recall bias/i);
 await host.click('close');
 refresh();
 assert.match(projector.html(),/<h1>Welcome drink counter closed !!!<\/h1>/);
 assert.match(phoneA.html(),/Rose Milk.*suspected food poisoning/);
 assert.match(phoneB.html(),/An evening in Pondicherry/);
 assert.doesNotMatch(host.node('controls').innerHTML,/teaching-note|Recall bias/i);
 assert.doesNotMatch(projector.html(),/<img|poisoning|Pondicherry/);
 await host.click('next');
 assert.equal(read().run.module,'A1');
 await host.click('close');
 const later=read();
 later.members.late={joined:true};
 state=JSON.stringify(later);
 host.refresh();host.select('B6Final');await host.click('start');
 refresh();
 const end=read(),closing=end.state.turn;
 assert.equal(end.run.opening,room.run.id);
 assert.deepEqual(end.run.assign,room.run.assign);
 assert.equal(end.packets.late?.[closing],undefined);
 assert.deepEqual(end.packets.a[closing],end.packets.b[closing]);
 assert.equal(phoneA.node('fields').innerHTML,phoneB.node('fields').innerHTML);
 assert.doesNotMatch(phoneA.node('fields').innerHTML,/checked|<img|data-counter/);
 end.answers[closing]={[symptomatic]:response('Rose Milk'),[neutral]:response('I don’t remember')};
 state=JSON.stringify(end);
 await host.click('close');refresh();
 assert.equal(read().feedback,undefined);
 assert.doesNotMatch(projector.html(),/poisoning|Pondicherry/);
 await host.click('show');refresh();
 assert.match(phoneA.html(),/Your original choice.*Rose Milk.*Your final answer.*Rose Milk/);
 assert.match(phoneB.html(),/Your original choice.*Lime Soda.*Your final answer.*I don’t remember/);
 for(const phone of [phoneA,phoneB]){
  assert.match(phone.html(),/Please look at the projector\./);
  assert.doesNotMatch(phone.html(),/One workshop, two messages|Pondicherry|<table|class="released-map"/);
 }
 assert.doesNotMatch(phoneB.html(),/Rose Milk/);
 assert.match(projector.html(),/Suspected food poisoning.*Evening in Pondicherry/);
 assert.match(host.node('controls').innerHTML,/teaching-note.*Recall bias.*wedding/);
 assert.doesNotMatch(projector.html()+phoneA.html()+phoneB.html()+JSON.stringify(read()),/teaching-note|wedding.*ice cream/i);
 assert.doesNotMatch(projector.html()+host.node('controls').innerHTML,/Rose Milk|Lime Soda/);
 assert.equal(read().state.result.summary.table.rows[0][3],'1 (100%)');
 assert.equal(read().state.result.summary.table.rows[1][5],'1 (100%)');
 await host.click('teach');projector.refresh();
 assert.match(projector.html(),/Only the illness message repeated/);
 assert.deepEqual(read().answers[opening],initial);
});

test('Resuming a previous wedding run never issues drink packets to late arrivals',async()=>{
 for(const module of ['B6','B6Final']){
  const room={owner:'rehearsal-owner',run:{id:'old',module,stage:0},wedding:{opening:'old'},
   state:{phase:'open',turn:'old_0'},answers:{old_0:{u:JSON.stringify(SKIP)}},members:{u:{joined:true}}};
  setup(room);
  const host=await tab('presenter');
  assert.match(host.html(),/Earlier workshop version/);
  await new Promise(done=>setTimeout(done,65));
  assert.deepEqual(read(),room);
 }
});
