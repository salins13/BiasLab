import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';

test('A1 preserves each draw on the dashboard and projector without sending the sample to the phone screen',async()=>{
 const sid='b'.repeat(24),key='biaslab.rehearsal.'+sid;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'closed',turn:'r_0'},
  run:{id:'r',stage:0,module:'A1',assign:{u:'A'},opts:defaults},
  packets:{u:{r_0:makePrompt(modules.A1,'A',0,{},defaults)}},answers:{r_0:{u:JSON.stringify({q:48})}}};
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
   if(!nodes.has(id))nodes.set(id,{isConnected:true,style:{},classList:{add(){}},updates:0,
    get innerHTML(){return this.html||'';},set innerHTML(value){this.html=value;this.updates++;},
    insertAdjacentHTML(_,value){this.innerHTML+=value;},addEventListener(name,fn){this[name]=fn;}});
   return nodes.get(id);
  };
  const win={addEventListener(name,fn){this[name]=fn;}};
  const doc={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  const url=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  function focus(){globalThis.location=url;globalThis.document=doc;globalThis.window=win;}
  focus();
  await import('../js/app.js?sampling='+role);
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
  if(state.phase==='revealed'){
   const prefix=state.teach?'Teaching takeaway · ':'';
   assert.ok(projector.screen.innerHTML.includes('>Mock rehearsal · '+prefix+'Geographical sampling</p>'));
   assert.doesNotMatch(projector.screen.innerHTML,/Reveal \d+/i);
  }
  if(state.phase==='closed'||state.phase==='revealed'){
   const text=phone.screen.innerHTML;
   assert.match(text,/Please look at the projector\./);
   assert.doesNotMatch(text,/<svg|<table|<img|released-map|Teaching takeaway|Audience votes|Presenter notes/);
   if(state.result?.frame?.title)assert.ok(!text.includes(state.result.frame.title));
  }
  return state;
 }
 function checkSample(state,revision){
  assert.equal(state.frame,1);
  const {kind,rows,points,revision:version}=state.result.frame.visual;
  assert.equal(kind,'rowSample');assert.equal(version,revision);
  assert.deepEqual(points,modules.A1.frames[0].visual.points);
  assert.equal(rows.length,4);
  assert.ok(rows.every(n=>Number.isInteger(n)&&n>=0&&n<4));
  const sample=rows.flatMap((r,j)=>points.filter(p=>p[3]===j).slice(r*5,r*5+5));
  assert.equal(sample.length,20);
  const cases=sample.filter(p=>p[2]).length;
  for(const screen of screens){
   assert.ok(screen.innerHTML.includes('data-sample-rows="'+rows.map(n=>n+1).join(',')+'"'));
   assert.ok(screen.innerHTML.includes('data-sample-cases="'+cases+'"'));
  }
  return rows;
 }
 const first=await click('show');
 assert.equal(first.frame,0);
 for(const screen of screens)assert.match(screen.innerHTML,/22\.5%/);
 const rows=checkSample(await click('revealNext'),1);
 const updates=screens.map(s=>s.updates);
 assert.deepEqual(checkSample(await click('replaySample'),2),rows);
 screens.forEach((s,i)=>assert.ok(s.updates>updates[i],'Replay must restart the same sample on each screen'));
 // Independent redraws may produce exactly the same rows by chance.
 const next=checkSample(await click('resample'),3);
 const teaching=await click('teach');
 assert.ok(teaching.teach);
 assert.deepEqual(teaching.result.frame.visual.rows,next);
 assert.deepEqual(checkSample(await click('back'),3),next);
 assert.deepEqual(read().answers,room.answers);
});
