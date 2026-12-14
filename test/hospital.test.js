import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
import {workshopActions,projectorSummary} from '../js/presentation.js';
import {SKIP} from '../js/core.js';
import {summarize} from '../js/results.js';

const m=modules.C1;
const prompt=s=>makePrompt(m,'All',s,{},defaults);
const patients=html=>[...html.matchAll(/data-patient="([AB]-\d+)" fill="(#[a-f0-9]+)" transform="translate\(([\d.]+) ([\d.]+)\)/g)].map(([,id,fill,x,y])=>({id,fill,x:+x,y:+y}));
test('C1 preserves all 200 outcomes and regroups the patients at admission',()=>{
 const [a,b]=[0,1].map(s=>renderVisual(prompt(s).visual));
 assert.doesNotMatch(a,/critically|less severe|Simpson|referral|severity/i);
 assert.doesNotMatch(b,/Simpson|confounding/i);
 assert.equal(m.stages,2);
 assert.deepEqual(prompt(0).fields[0].options,prompt(1).fields[0].options);
 const first=patients(a),second=patients(b);
 assert.equal(new Set(first.map(p=>p.id)).size,200);
 assert.deepEqual(first.map(p=>[p.id,p.fill]),second.map(p=>[p.id,p.fill]));
 for(const site of ['A','B']){
  for (const arr of [first,second]){
   const pts=arr.filter(p=>p.id.startsWith(site));
   assert.equal(pts.length,100);
   assert.equal(new Set(pts.map(p=>p.x+'|'+p.y)).size,100);
   assert.ok(pts.every(p=>p.x>=5&&p.x<=251&&p.y>=11&&p.y<=310));
   assert.equal(pts.filter(p=>p.fill==='#097860').length,site==='A'?80:55);
  }
  const pts=second.filter(p=>p.id.startsWith(site));
  const groups=[pts.filter(p=>p.y<(site==='A'?220:100)),pts.filter(p=>p.y>=(site==='A'?220:100))];
  assert.deepEqual(groups.map(g=>[g.filter(p=>p.fill==='#097860').length,g.length]),site==='A'?[[72,80],[8,20]]:[[19,20],[36,80]]);
 }
 assert.match(b,/class="hc-player"/);
 assert.match(b,/class="hc-animated"|hc-chart hc-animated/);
 assert.doesNotMatch(a,/hc-player/);
 assert.doesNotMatch(renderVisual(prompt(1).visual,{motion:false}),/hc-player|hc-animated/);
 assert.deepEqual(m.frames.map(f=>renderVisual(f.visual).match(/\d+%<\/b>/g).map(s=>parseInt(s))),[[80,55,90,95,40,45],[80,55,65,70]]);
 assert.match(m.frames[0].title,/Simpson/);
 assert.ok(m.frames.every(f=>f.showOnDashboard));
});
test('C1 separates per-round votes from paired changes and ignores skipped and malformed submissions',()=>{
 const users=['p01','p02','p03','p04','p05'];
 const room={packets:{},answers:{r_0:{},r_1:{}}};
 const run={id:'r',module:'C1',stage:0};
 const choices=[[0,1,SKIP,3,99],[1,1,1,SKIP,99]];
 users.forEach((u,i)=>{
  room.packets[u]={r_0:prompt(0),r_1:prompt(1)};
  for(const s of [0,1]){
   const option=choices[s][i];
   room.answers['r_'+s][u]=JSON.stringify(option===SKIP?SKIP:{q:m.options[option]??'invalid'});
  }
 });
 const first=projectorSummary(summarize(m,room,run));
 assert.equal(first.table.head.length,2);
 assert.equal(first.pairedVotes,undefined);
 assert.equal(first.table.rows[0][1],'1 (33.3%)');
 run.stage=1;
 const both=projectorSummary(summarize(m,room,run));
 assert.deepEqual(both.table.rows[1],['Hospital B','1 (33.3%)','3 (100%)']);
 assert.match(both.pairedVotes,/1 of 2/);
 assert.ok(!/p01|p02|p03|p04|p05/.test(JSON.stringify(both)));
 const empty=summarize(m,{},run);
 assert.equal(empty.table.rows[0][1],'—');
 assert.match(empty.pairedVotes,/No one/);
 assert.deepEqual(workshopActions({phase:'closed'},{stage:0},m,true).map(x=>x[0]),['stage']);
 assert.deepEqual(workshopActions({phase:'closed'},{stage:1},m,true).map(x=>x[0]),['show']);
});
test('C1 shares both questions but keeps closed votes and both reveals off phones',async()=>{
 const sid='b'.repeat(24),key='biaslab.rehearsal.'+sid;
 const data=new Map([[key,JSON.stringify({owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'waiting',turn:'none'}})]]);
 const read=()=>JSON.parse(data.get(key));
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'u':'1',setItem(){}};
 globalThis.window={addEventListener(){}};
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:false});
 let visit=0;
 async function view(role){
  const nodes=new Map();
  function node(k){
   if(k==='qr')return null;
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',style:{},classList:{add(){}},insertAdjacentHTML(_,s){this.innerHTML+=s;},addEventListener(k,f){this[k]=f;}});
   return nodes.get(k);
  }
  globalThis.location=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  globalThis.document={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  await import('../js/app.js?hospital='+visit++);
  await new Promise(done=>setImmediate(done));
  return node;
 }
 async function act(id){
  const host=await view('presenter');
  if(id==='start')host('module').onchange({target:{value:'C1'}});
  await host(id).click({currentTarget:host(id)});
  assert.equal(host('status').textContent||'','');
  return host('controls').innerHTML;
 }
 async function checkPhone(){
  const html=(await view('participant'))('app').innerHTML;
  assert.match(html,/Please look at the projector\./);
  assert.doesNotMatch(html,/<table|<svg|100%|Recommendation|Their choice|Simpson|65%|Round 2|confounding/i);
 }
 for (const s of [0,1]){
  await act(s?'stage':'start');
  const current=read();
  assert.equal(current.state.phase,'open');
  assert.equal(current.state.votes,undefined);
  assert.equal(current.state.step,s+1);
  for(const role of ['projector','participant']){
   const x=await view(role);
   const content=x('app').innerHTML+x('visual').innerHTML+x('fields').innerHTML;
   assert.equal(patients(content).length,200);
   assert.equal(content.includes('Critically ill'),s===1);
   assert.doesNotMatch(content,/Simpson|<table|confounding|(?:Question|Vote) \d/i);
  }
  current.answers??={};
  current.answers[current.state.turn]={u:JSON.stringify({q:m.options[s]})};
  data.set(key,JSON.stringify(current));
  const controls=await act('close');
  assert.match(controls,/Recommendation/);
  assert.equal(read().state.votes.table.head.length,s+2);
  const text=(await view('projector'))('app').innerHTML;
  assert.match(text,/1 \(100%\)/);
  assert.equal(text.includes('Round 2'),s===1);
  assert.doesNotMatch(text,/Simpson|confounding/);
  await checkPhone();
 }
 assert.match(read().state.votes.pairedVotes,/Their choice changed/);
 for(const [action,match] of [['show',/Simpson/],['revealNext',/65%/]]){
  assert.match(await act(action),match);
  assert.match((await view('projector'))('app').innerHTML,match);
  await checkPhone();
 }
 assert.equal(Object.keys(read().exports).length,1);
 assert.match(Object.values(read().exports)[0].summary.pairedVotes,/Their choice changed/);
});


import {mountHospitalMotion} from '../js/hospital.js';

test('C1 animation preserves each icon every frame and has no intersecting paths at any time',()=>{
 const oldRaf=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
 const pending=new Map();
 let ticket=0;
 globalThis.requestAnimationFrame=fn=>{pending.set(++ticket,fn);return ticket};
 globalThis.cancelAnimationFrame=id=>pending.delete(id);
 try{
  const a=patients(renderVisual(prompt(0).visual)),b=patients(renderVisual(prompt(1).visual));
  const controls={button:{},input:{setAttribute(){}},span:{},querySelector(key){return this[key]}};
  const nodes=b.map(({id,fill,x,y})=>({dataset:{patient:id},x,y,fill,setAttribute(k,v){
   assert.equal(k,'transform');
   const match=v.match(/^translate\(([\d.]+) ([\d.]+)\)$/);
   assert.ok(match);
   this.x=Number(match[1]);this.y=Number(match[2]);
  }}));
  const chart={isConnected:true,dataset:{},style:{setProperty(k,value){this[k]=value}},
    querySelector:()=>controls,querySelectorAll:()=>nodes};
  const root={querySelector:()=>chart};
  const snap=()=>nodes.map(({dataset,fill,x,y})=>({id:dataset.patient,fill,x,y}));
  const frame=time=>{
   assert.equal(pending.size,1);
   const [id,fn]=[...pending.entries()][0];
   pending.delete(id);
   fn(time);
  };
  mountHospitalMotion(root);
  assert.deepEqual(snap(),a);
  frame(0);
  frame(1700);
  const middle=snap();
  assert.notDeepEqual(middle,a);
  assert.notDeepEqual(middle,b);
  controls.button.onclick();
  assert.equal(pending.size,0);
  assert.deepEqual(snap(),middle);
  controls.button.onclick();
  frame(5000);frame(9200);
  assert.deepEqual(snap(),b);
  assert.equal(controls.button.textContent,'Replay');
  controls.button.onclick();
  assert.deepEqual(snap(),a);
  controls.input.onpointerdown();
  const seek=t=>{controls.input.value=t;controls.input.oninput();return snap()};
  const steps=[0,80,260,690,860,1000].map(seek);
  assert.deepEqual(steps[0],a);assert.deepEqual(steps.at(-1),b);
  // Each motion interval interpolates exactly one axis with a shared easing.
  // A pair cannot intersect if its extents stay separated on either axis.
  for(let k=1;k<steps.length;k++){
   const start=steps[k-1],end=steps[k];
   const separate=(i,j,axis,size)=>{
    const d=start[i][axis]-start[j][axis],e=end[i][axis]-end[j][axis];
    return (d>=size&&e>=size)||(d<=-size&&e<=-size);
   };
   for(let i=0;i<200;i++){
    for(let j=i+1;j<100*(Math.floor(i/100)+1);j++){
     assert.ok(separate(i,j,'x',9.6)||separate(i,j,'y',18),
       'overlapping patients '+a[i].id+' and '+a[j].id+' in phase '+k);
    }
   }
  }
  for(let t=0;t<=1000;t+=5){
   const current=seek(t);
   for(const [i,p] of current.entries()){
    assert.equal(p.id,a[i].id);assert.equal(p.fill,a[i].fill);
    assert.ok(Math.abs(p.x-a[i].x)<=6.25&&p.y>=9&&p.y<=311);
    if(t>=260&&t<=690)assert.ok(Math.abs(p.x-a[i].x)===6.25);
    if(t<=260)assert.equal(p.y,a[i].y);
    if(t>=690)assert.equal(p.y,b[i].y);
   }
   if(t<=860)assert.equal(chart.style['--hc-labels'],0);
  }
  assert.equal(pending.size,0);
  assert.equal(chart.style['--hc-labels'],1);
  assert.deepEqual(seek(0),a);
 }finally{
  globalThis.requestAnimationFrame=oldRaf;globalThis.cancelAnimationFrame=oldCancel;
 }
});

