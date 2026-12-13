import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {summarize} from '../js/results.js';

test('D1 goes straight to the timing question and separates the two projector reveals',async()=>{
 const sid='d'.repeat(24),key='biaslab.rehearsal.'+sid;
 const m=modules.D1,run={id:'r',stage:0,module:'D1',assign:{},opts:defaults};
 const room={owner:'rehearsal-owner',members:{},state:{phase:'closed',turn:'r_0'},run,
  packets:{},answers:{r_0:{}}};
 const first=makePrompt(m,'All',0,{},defaults);
 for(let i=0;i<12;i++){
  const uid='p'+i;
  room.members[uid]={joined:true};run.assign[uid]='All';
  room.packets[uid]={r_0:first};
  room.answers.r_0[uid]=JSON.stringify({q:i<8?'Yes':'No',latency:i<5||i===8?'More than 30 minutes':'15–30 minutes'});
 }
 const data=new Map([[key,JSON.stringify(room)]]);
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'p0':'1',setItem(){}};
 globalThis.window={addEventListener(){}};
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:false});
 const start=async(role,rev)=>{
  const nodes=new Map();
  const node=k=>{
   if(k==='qr')return null;
   if(!nodes.has(k))nodes.set(k,{innerHTML:'',style:{},classList:{add(){}},insertAdjacentHTML(_,s){this.innerHTML+=s;},addEventListener(k,f){this[k]=f;}});
   return nodes.get(k);
  };
  const href='http://localhost/?mode=local&room='+sid+'&role='+role;
  globalThis.location=new URL(href);
  globalThis.document={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  await import('../js/app.js?check='+role+rev);
  await new Promise(done=>setImmediate(done));
  return node;
 };
 async function checkPhone(rev){
  const html=(await start('participant',rev))('app').innerHTML;
  assert.match(html,/Please look at the projector\./);
  assert.doesNotMatch(html,/<table|62\.5%|25%|60%|40%|reverse causation|Presenter note/i);
 }
 const host=await start('presenter',0);
 await checkPhone(0);
 assert.doesNotMatch(host('controls').innerHTML,/discussion|comparison/i);
 await host('stage').click({currentTarget:host('stage')});
 const round=JSON.parse(data.get(key));
 assert.equal(round.state.phase,'open');
 assert.equal(round.run.stage,1);
 for(const [uid,p] of Object.entries(round.packets))assert.equal(Boolean(p.r_1),Number(uid.slice(1))<8);
 round.answers.r_1={};
 for(let i=0;i<8;i++){
  const field=round.packets['p'+i].r_1.fields[0];
  round.answers.r_1['p'+i]=JSON.stringify({q:field.options[i<3?0:1]});
 }
 round.state.phase='closed';data.set(key,JSON.stringify(round));
 const second=await start('presenter',1);
 await second('show').click({currentTarget:second('show')});
 const saved=JSON.parse(data.get(key));
 assert.deepEqual(saved.exports.r.summary.table,summarize(m,round,round.run,true).table);
 assert.equal(saved.state.result.summary,undefined);
 assert.doesNotMatch(JSON.stringify(saved.state.result),/reverse causation|Before trying|firstUse|suppressed|Example data/i);
 await checkPhone(1);
 const projection=await start('projector',1);
 const a=projection('app').innerHTML;
 const thead=a.match(/<thead>([\s\S]+?)<\/thead>/)[1];
 const labels=[...thead.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(row=>
  [...row[1].matchAll(/<t[hd]\b[^>]*>([^<]*)<\/t[hd]>/g)].map(cell=>cell[1]));
 assert.deepEqual(labels,[['','Time taken to fall asleep'],['Phone use in bed','30 minutes or less','More than 30 minutes']]);
 assert.doesNotMatch(thead,/rowspan/);
 const headers=[...a.matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi)];
 const header=label=>headers.find(([,attrs,body])=>body.replace(/<[^>]*>|&nbsp;/g,' ').replace(/\s+/g,' ').trim().startsWith(label))?.[1]||'';
 const group=header('Time taken to fall asleep');
 assert.match(group,/\bscope=["']?colgroup\b/);
 assert.match(group,/\bcolspan=["']?2\b/);
 for(const label of ['30 minutes or less','More than 30 minutes'])assert.match(header(label),/\bscope=["']?col\b/,label);
 for(const label of ['Used a phone in bed','Didn’t use a phone in bed'])assert.match(header(label),/\bscope=["']?row\b/,label);
 assert.match(a,/5 \(62.5%\)/);assert.match(a,/1 \(25%\)/);
 assert.doesNotMatch(a,/Your preview|First-round|reverse causation|Presenter note|Example data/i);
 const next=await start('presenter',2);
 await next('revealNext').click({currentTarget:next('revealNext')});
 await checkPhone(2);
 const revealed=await start('projector',2);
 const b=revealed('app').innerHTML;
 assert.match(b,/3 \(60%\)/);assert.match(b,/2 \(40%\)/);assert.match(b,/reverse causation/);
 assert.doesNotMatch(b,/First-round|5 \(62.5%\)|Presenter note|Example data/i);
});
