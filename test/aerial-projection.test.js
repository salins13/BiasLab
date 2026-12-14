import test from 'node:test';
import assert from 'node:assert/strict';
import {modules} from '../js/modules.js';
import {prepareMedia} from '../js/media.js';

const flush=()=>new Promise(done=>setImmediate(done));

test('A5B shares the question and keeps the aerial reveals on the dashboard and projector',async t=>{
 const images=[];
 globalThis.Image=class {
  decode(){images.push(this);return new Promise(resolve=>{this.finish=resolve;});}
 };
 t.after(()=>{prepareMedia(null);delete globalThis.Image;});
 assert.equal(modules.A5B.kind,'street');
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
    get innerHTML(){return this.html||'';},set innerHTML(value){this.html=value;this.firstElementChild={};this.updates++;},
    querySelector(q){return q==='#dashboardScene'&&this.innerHTML.includes('id="dashboardScene"')?node('dashboardScene'):null;},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  };
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={addEventListener(){},getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){globalThis.location=url;globalThis.document=doc;globalThis.window=win;}
  focus();
  await import('../js/app.js?aerial='+role);
  await new Promise(done=>setImmediate(done));
  return {focus,node,screen:node(role==='presenter'?'controls':'app'),refresh(){focus();win.storage();}};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
 const screens=[host.node('dashboardScene'),projector.screen];
 async function click(id){
  host.focus();
  assert.ok(host.screen.innerHTML.includes('id="'+id+'"'),'Missing presenter action '+id);
  const button=host.node(id);
  await button.click({currentTarget:button});
  projector.refresh();phone.refresh();await flush();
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
  assert.equal(frame.visual.view,'aerial');
  assert.equal(frame.visual.stage,stage);
  if(revision!==undefined)assert.equal(frame.visual.revision,revision);
  for(const screen of screens)assert.ok(screen.innerHTML.includes('data-aerial-stage="'+stage+'"'));
 }
 host.focus();
 host.node('module').onchange({target:{value:'A5B'}});
 assert.equal(images.length,3);
 assert.ok(images.every(img=>img.fetchPriority==='low'));
 const open=await click('start');
 assert.equal(open.phase,'open');
 assert.equal(open.poll,'A5B');
 const current=read(),prompt=current.packets.u[open.turn];
 assert.equal(prompt.visual.kind,'street');
 assert.equal(prompt.visual.view,'aerial');
 assert.equal(prompt.visual.stage,'today');
 host.focus();
 await host.node('preview').click({currentTarget:host.node('preview')});
 phone.focus();
 images[0].finish();images[2].finish();
 await flush();
 for(const pane of [host.node('previewBox'),projector.screen,phone.node('fields')]){
  assert.match(pane.innerHTML,/Loading neighbourhood…/);
  assert.doesNotMatch(pane.innerHTML,/<svg|type="radio"/);
 }
 images[1].finish();
 await flush();
 for(const pane of [host.node('previewBox'),projector.screen,phone.node('visual')]){
  assert.match(pane.innerHTML,/data-aerial-stage="today"/);
  assert.doesNotMatch(pane.innerHTML,/data-aerial-stage="(past|change)"/);
 }
 current.answers={[open.turn]:{u:JSON.stringify({q:prompt.fields[0].options[0]})}};
 data.set(key,JSON.stringify(current));
 assert.equal((await click('close')).phase,'closed');
 check(await click('show'),'past');
 check(await click('revealNext'),'change',1);
 const updates=screens.map(s=>s.updates);
 check(await click('replayStreet'),'change',2);
 screens.forEach((s,i)=>assert.ok(s.updates>updates[i],'Replay must restart the animation on each screen'));
 const teaching=await click('teach');
 assert.ok(teaching.teach);
 assert.equal(teaching.result.frame.visual.revision,2);
 check(await click('back'),'change',2);
 assert.deepEqual(read().answers,current.answers);
 assert.equal(images.length,3);

 // A projector returning after its cache was cleared can switch to the
 // teaching slide before the older scene has finished loading.
 prepareMedia(null);
 const step=read();
 step.state.result.frame=modules.A5B.frames[0];
 step.state.frame=0;
 data.set(key,JSON.stringify(step));
 projector.refresh();
 assert.match(projector.screen.innerHTML,/Loading neighbourhood…/);
 step.state=teaching;
 data.set(key,JSON.stringify(step));
 projector.refresh();
 assert.match(projector.screen.innerHTML,/Teaching takeaway/);
 images.slice(3).forEach(img=>img.finish());
 await flush();
 assert.match(projector.screen.innerHTML,/Teaching takeaway/);
 assert.doesNotMatch(projector.screen.innerHTML,/data-aerial-stage/);
});
