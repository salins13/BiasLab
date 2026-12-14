import test from 'node:test';
import assert from 'node:assert/strict';
import {modules} from '../js/modules.js';
import {workshopActions} from '../js/presentation.js';

test('A8 shows four reveals on the dashboard and projector and keeps votes and notes on the dashboard',async()=>{
 const m=modules.A8,sid='8'.repeat(24),key='biaslab.rehearsal.'+sid;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'waiting',turn:'none'}};
 const data=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(data.get(key));
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'u':'1',setItem(){}};
 globalThis.history={replaceState(){}};
 // Each role renders a persistent tab, with reduced motion enabled on the phone.
 async function tab(role){
  const nodes=new Map();
  function node(id){
   if(id==='qr')return null;
   if(!nodes.has(id))nodes.set(id,{isConnected:true,style:{},classList:{add(){}},updates:0,
    querySelectorAll:()=>[],querySelector:()=>null,
    get innerHTML(){return this.html||'';},set innerHTML(value){this.html=value;this.updates++;},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  }
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){
   globalThis.location=url;globalThis.document=doc;globalThis.window=win;
   globalThis.matchMedia=()=>({matches:role==='participant'});
  }
  focus();
  await import('../js/app.js?followup='+role);
  await new Promise(done=>setImmediate(done));
  return {focus,node,screen:node(role==='presenter'?'controls':'app'),refresh(){focus();win.storage();}};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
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
 host.focus();
 host.node('module').onchange({target:{value:'A8'}});
 const open=await click('start'),current=read(),prompt=current.packets.u[open.turn];
 assert.equal(open.poll,'A8');
 assert.equal(prompt.visual.stage,'report');
 assert.ok(projector.screen.innerHTML.includes(m.title));
 for(const pane of [phone.screen,projector.screen])assert.ok(pane.innerHTML.includes(prompt.caption));
 assert.ok(phone.node('visual').innerHTML);
 assert.ok(!JSON.stringify(prompt).includes(m.presenterNote));
 current.answers={[open.turn]:{u:JSON.stringify({q:prompt.fields[0].options[0]})}};
 data.set(key,JSON.stringify(current));
 assert.equal((await click('close')).phase,'closed');
 assert.deepEqual(workshopActions(read().state,current.run,m,true)[0],['show',m.revealLabel]);
 for(const [i,stage] of ['start','loss','observed','traced'].entries()){
  const state=await click(i?'revealNext':'show'),frame=state.result.frame;
  assert.equal(state.frame,i);
  assert.equal(frame.showOnDashboard,true);
  assert.equal(frame.visual.stage,stage);
  assert.ok(!state.result.summary);
  const animated=stage==='loss'||stage==='traced';
  assert.equal(projector.screen.innerHTML.includes('class="fu-toggle"'),animated);
  assert.equal(host.screen.innerHTML.includes('class="fu-toggle"'),animated);
  assert.doesNotMatch(phone.screen.innerHTML,/class="fu-toggle"/);
  assert.ok(host.screen.innerHTML.includes('Presenter notes'));
  assert.ok(host.screen.innerHTML.includes('Audience votes'));
  for(const pane of [host.screen,projector.screen]){
   const html=pane.innerHTML,title=html.indexOf(frame.title);
   const figure=html.indexOf('data-followup="'+stage+'"'),caption=html.indexOf(frame.text);
   assert.ok(title>=0&&figure>title&&caption>figure,stage+' needs title, graphic and explanation in order');
   if(pane!==host.screen)assert.doesNotMatch(pane.innerHTML,/Presenter notes|Audience votes|Response guide|First-round valid responses/);
  }
  if(i<3)assert.deepEqual(workshopActions(state,current.run,m,true)[0],['revealNext',m.advanceLabels[i]]);
  const count=projector.screen.updates;
  projector.refresh();
  assert.equal(projector.screen.updates,count,'Unrelated room updates should not restart the animation');
 }
 assert.ok((await click('teach')).teach);
 assert.equal((await click('back')).result.frame.visual.stage,'traced');
 assert.deepEqual(read().answers,current.answers);
 const next=await click('next');
 assert.equal(next.poll,'A10B');
 assert.match(phone.screen.innerHTML,/Helmets and Leg Injuries/);
 assert.match(projector.screen.innerHTML,/data-rider=/);
});
