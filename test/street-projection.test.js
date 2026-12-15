import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {prepareMedia} from '../js/media.js';

test('A3 preloads the three red roofs during both reveals and advances straight to A5B',async t=>{
 const images=[];
 globalThis.Image=class {
  decode(){images.push(this);return Promise.resolve();}
 };
 t.after(()=>{prepareMedia(null);delete globalThis.Image;});
 const prompt=makePrompt(modules.A3,'All',0,{},defaults);
 const sid='5'.repeat(24),key='biaslab.rehearsal.'+sid;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'closed',turn:'r_0'},
  run:{id:'r',stage:0,module:'A3',assign:{u:'All'},opts:defaults},
  packets:{u:{r_0:prompt}},answers:{r_0:{u:JSON.stringify({q:prompt.fields[0].options[0]})}}};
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
   if(!nodes.has(id))nodes.set(id,{isConnected:true,querySelectorAll:()=>[],innerHTML:'',style:{},classList:{add(){}},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  };
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={addEventListener(){},getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){globalThis.location=url;globalThis.document=doc;globalThis.window=win;}
  focus();
  await import('../js/app.js?aircraftToRoofs='+role);
  await new Promise(done=>setImmediate(done));
  return {focus,node,screen:node(role==='presenter'?'controls':'app'),refresh(){focus();win.storage();}};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
 const screens=[host.screen,projector.screen];
 async function click(id){
  host.focus();
  assert.ok(host.screen.innerHTML.includes('id="'+id+'"'),'Missing presenter action '+id);
  const button=host.node(id);
  await button.click({currentTarget:button});
  projector.refresh();phone.refresh();await new Promise(done=>setImmediate(done));
  const state=read().state;
  if(state.phase==='closed'||state.phase==='revealed'){
   const text=phone.screen.innerHTML;
   assert.match(text,/Please look at the projector\./);
   assert.doesNotMatch(text,/<svg|<table|<img|released-map|Teaching takeaway|Audience votes|Presenter notes/);
   if(state.result?.frame?.title)assert.ok(!text.includes(state.result.frame.title));
  }
  return state;
 }
 for(const [action,index] of [['show',0],['revealNext',1]]){
  const state=await click(action);
  assert.equal(state.upcoming,'A5B');
  assert.equal(state.result.frame.title,modules.A3.frames[index].title);
  for(const screen of screens){
   assert.ok(screen.innerHTML.includes(state.result.frame.title));
   assert.doesNotMatch(screen.innerHTML,/data-aerial-stage/);
  }
  assert.equal(images.length,3);
  assert.ok(images.every(image=>image.fetchPriority==='low'&&image.src.includes('assets/aerial-')));
 }
 const next=await click('next');
 assert.equal(next.phase,'open');
 assert.equal(next.activity,'A5B');
 assert.equal(next.poll,'A5B');
 assert.equal(next.upcoming,undefined);
 assert.deepEqual(read().packets.u[next.turn],makePrompt(modules.A5B,'All',0,{},defaults));
 assert.equal(images.length,3,'A5B should reuse all three preloaded layers');
 assert.match(projector.screen.innerHTML,/data-aerial-stage="today"/);
 assert.match(phone.node('visual').innerHTML,/data-aerial-stage="today"/);
 assert.match(phone.node('fields').innerHTML,/Submit answer/);
 assert.deepEqual(read().answers,room.answers);
});
