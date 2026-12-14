import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';

test('A5 shows the original street, changes and replays on the dashboard and projector',async()=>{
 const prompt=makePrompt(modules.A5,'All',0,{},defaults);
 const sid='5'.repeat(24),key='biaslab.rehearsal.'+sid;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'closed',turn:'r_0'},
  run:{id:'r',stage:0,module:'A5',assign:{u:'All'},opts:defaults},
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
  await import('../js/app.js?street='+role);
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
  projector.refresh();phone.refresh();
  const state=read().state;
  if(state.phase==='closed'||state.phase==='revealed'){
   const text=phone.screen.innerHTML;
   assert.match(text,/Please look at the projector\./);
   assert.doesNotMatch(text,/<svg|<table|<img|released-map|Teaching takeaway|Audience votes|Presenter notes/);
   if(state.result?.frame?.title)assert.ok(!text.includes(state.result.frame.title));
  }
  return state;
 }
 function check(state,stage,revision){
  const frame=state.result.frame;
  assert.equal(state.frame,stage==='past'?0:1);
  assert.equal(frame.visual.kind,'street');
  assert.equal(frame.showOnDashboard,true);
  assert.equal(frame.visual.stage,stage);
  if(revision!==undefined)assert.equal(frame.visual.revision,revision);
  for(const screen of screens)assert.ok(screen.innerHTML.includes('data-street-stage="'+stage+'"'));
 }
 const past=await click('show');
 assert.equal(past.upcoming,'A5B','Start preloading during the preceding explanation');
 check(past,'past');
 check(await click('revealNext'),'change',1);
 const updates=screens.map(s=>s.updates);
 check(await click('replayStreet'),'change',2);
 screens.forEach((s,i)=>assert.ok(s.updates>updates[i],'Replay must restart the animation on each screen'));
 const teaching=await click('teach');
 assert.ok(teaching.teach);
 assert.equal(teaching.result.frame.visual.revision,2);
 check(await click('back'),'change',2);
 assert.deepEqual(read().answers,room.answers);
});
