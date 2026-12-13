import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {summarize} from '../js/results.js';

test('B10 reserves the map comparison for the projector and dashboard and the paired results for the presenter',async()=>{
 const sid='a'.repeat(24),key='biaslab.rehearsal.'+sid;
 const run={id:'r',stage:1,module:'B10',assign:{u:'A'},opts:defaults};
 const m=modules.B10;
 const room={owner:'rehearsal-owner',members:{u:{joined:true}},state:{phase:'closed',turn:'r_1'},run,
  packets:{u:{r_0:makePrompt(m,'A',0,{},defaults),r_1:makePrompt(m,'A',1,{0:{q:'Yes'}},defaults)}},
  answers:{r_0:{u:JSON.stringify({q:'Yes'})},r_1:{u:JSON.stringify({q:'Yes'})}}};
 const data=new Map([[key,JSON.stringify(room)]]);
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'u':'1',setItem(){}};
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
 for(const s of [0,1]){
  data.set(key,JSON.stringify({...room,state:{phase:'open',turn:'r_'+s},answers:{}}));
  const node=await start('participant',s);
  assert.ok(node('visual').innerHTML.includes('ward-map'));
  const form=node('fields').innerHTML;
  const caption='Each dot shows one new dengue case reported this week in Kadalpuram. Look at the ward with the dark outline.'+(s?' <strong>The colours show last year’s total cases in each ward.</strong>':'');
  const screen=node('app').innerHTML;
  assert.ok(screen.includes('<p class="question-context">'+caption+'</p>'));
  assert.ok(screen.indexOf(caption)<screen.indexOf('id="visual"'));
  assert.doesNotMatch(form,/Keep my answer|Change my answer|<small/);
  assert.match(form,/<span>Yes<\/span>/);
  assert.match(form,/<span>No<\/span>/);
  if(s===1){
   assert.match(form,/You may change the previous selection\./);
   assert.ok(form.indexOf('You may change the previous selection.')>form.lastIndexOf('</label>'));
   assert.ok(form.indexOf('You may change the previous selection.')<form.indexOf('Submit answer'));
   assert.match(form,/value="Yes"[^>]* checked>/);
   assert.doesNotMatch(form,/value="No"[^>]* checked>/);
   assert.equal(form.match(/ checked>/g).length,1);
  }else assert.doesNotMatch(form,/ checked|previous selection/);
  assert.ok(node('fields').innerHTML.includes('Looking only at the distribution of this week’s dengue cases, do you see unusual clustering within the outlined ward?'));
  assert.doesNotMatch(node('app').innerHTML+node('fields').innerHTML,/<table|40 residents|case counts/i);
 }
 const no=makePrompt(m,'A',1,{0:{q:'No'}},defaults);
 data.set(key,JSON.stringify({...room,state:{phase:'open',turn:'r_1'},packets:{u:{r_1:no}},answers:{r_0:{u:JSON.stringify({q:'No'})}}}));
 const participant=await start('participant','previous-no');
 const noForm=participant('fields').innerHTML;
 assert.match(noForm,/value="No"[^>]* checked>/);
 assert.doesNotMatch(noForm,/value="Yes"[^>]* checked>/);
 assert.equal(noForm.match(/ checked>/g).length,1);
 assert.equal(JSON.parse(data.get(key)).answers.r_1,undefined);
 data.set(key,JSON.stringify(room));
 const host=await start('presenter',1);
 await host('show').click({currentTarget:host('show')});
 const saved=JSON.parse(data.get(key));
 assert.deepEqual(saved.exports.r.summary.table,summarize(m,room,run,true).table);
 assert.equal(saved.state.result.summary,undefined);
 assert.ok(host('controls').innerHTML.includes('<details><summary>Review paired responses</summary>'));
 assert.ok(host('controls').innerHTML.includes('<table>'));
 const projected=(await start('projector',2))('app').innerHTML;
 assert.equal(projected.match(/<svg /g)?.length,2);
 assert.doesNotMatch(projected,/<table|Audience aggregates|Paired n/);
 const phone=(await start('participant',2))('app').innerHTML;
 assert.match(phone,/Please look at the projector\./);
 assert.doesNotMatch(phone,/<svg|<table|Audience aggregates|Paired n|observer expectancy/i);
 saved.state.result.summary=saved.exports.r.summary;
 data.set(key,JSON.stringify(saved));
 const resumed=await start('projector',3);
 assert.ok(!resumed('app').innerHTML.includes('<table'));
 saved.state.result.frame=modules.A1.frames[0];
 data.set(key,JSON.stringify(saved));
 const other=await start('projector',4);
 assert.ok(other('app').innerHTML.includes('Audience aggregates'));
});
