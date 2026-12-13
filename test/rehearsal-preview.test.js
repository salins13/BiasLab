import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {previewInput} from '../js/presentation.js';

const base='https://demo.example/BiasLab/';
const sid='a'.repeat(24),key='biaslab.rehearsal.'+sid;
let serial=0;
const flush=()=>new Promise(done=>setImmediate(done));
async function page(href,rooms=new Map(),session){
 const nodes=new Map(),codes=[];
 function node(id){
  if(!nodes.has(id))nodes.set(id,{innerHTML:'',isConnected:true,
   addEventListener(event,handler){this[event]=handler;},
   querySelector(){return null;},querySelectorAll(){return [];}});
  return nodes.get(id);
 }
 globalThis.location=new URL(href,base);
 globalThis.history={replaceState(){}};
 globalThis.window={addEventListener(){},QRCode:class{
  static CorrectLevel={M:0};
  constructor(target,{text}){codes.push(text);}
 }};
 globalThis.document={getElementById:node,querySelector:q=>node(q.slice(1)),body:{classList:{add(){}}},
  createElement:()=>({}),head:{append(script){script.onload();}}};
 globalThis.localStorage={getItem:k=>rooms.get(k),setItem:(k,v)=>rooms.set(k,v)};
 globalThis.sessionStorage=session??{getItem(){throw new Error('Unexpected session storage access');}};
 globalThis.matchMedia=()=>({matches:true});
 await import('../js/app.js?previewTest='+ ++serial);
 await flush();
 return {node,codes,rooms,html:()=>node('app').innerHTML};
}

test('Rehearsal QR opens the selected exercise, never the presenter room',async()=>{
 const room={owner:'rehearsal-owner',state:{phase:'waiting',turn:'none'}};
 const host=await page('?role=presenter&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]));
 assert.match(host.html(),/Open participant view/);
 assert.doesNotMatch(host.html(),/Copy join link/);
 assert.deepEqual(host.codes,[base+'?role=preview&mode=local&exercise=B6']);
 host.node('module').onchange({target:{value:'B10'}});
 await flush();
 assert.equal(host.codes.at(-1),base+'?role=preview&mode=local&exercise=B10');
 const phone=await page(host.codes.at(-1));
 assert.match(phone.node('visual').innerHTML,/ward-map/);
 assert.match(phone.node('fields').innerHTML,/Continue/);
 assert.doesNotMatch(phone.html(),/Join workshop|Session unavailable/);
 await phone.node('pass').click({currentTarget:phone.node('pass')});
 assert.match(phone.html(),/Preview complete/);
 assert.equal(phone.rooms.size,0);
 assert.deepEqual(JSON.parse(host.rooms.get(key)),room);
});

test('An old rehearsal link in a different browser offers a sample without creating an orphan room',async()=>{
 const phone=await page('?role=participant&mode=local&room='+sid);
 assert.match(phone.html(),/another browser or has ended/);
 assert.match(phone.html(),/Try a sample on this device/);
 assert.doesNotMatch(phone.html(),/Join workshop|Session unavailable/);
 assert.equal(phone.rooms.size,0);
});

test('Standalone timed exercise honors the alternative version and allows skipping',async()=>{
 const phone=await page('?role=preview&mode=local&exercise=B5&version=B');
 assert.match(phone.html(),/UV light/);
 assert.match(phone.node('fields').innerHTML,/View image/);
 await phone.node('timedSkip').click({currentTarget:phone.node('timedSkip')});
 assert.match(phone.html(),/Try version A/);
 assert.equal(phone.rooms.size,0);
});
test('A1 asks both groups to estimate area prevalence before revealing the sampling location',async()=>{
 for(const version of ['A','B']){
  const phone=await page('?role=preview&mode=local&exercise=A1&version='+version);
  const question=phone.html(),map=phone.node('visual').innerHTML,fields=phone.node('fields').innerHTML;
  assert.match(question,/<h1>Estimate the disease prevalence<\/h1>/);
  assert.match(question,/20 households and assessed one individual from each household/);
  assert.match(question,/Each dot represents one participant/);
  assert.match(map,/Disease present.*Disease absent/);
  assert.equal((map.match(/data-person="/g)||[]).length,20);
  assert.equal((map.match(/data-person="present"/g)||[]).length,version==='A'?9:1);
  assert.match(fields,/entire study area\?/);
  assert.match(fields,/Enter your estimate as a percentage/);
  assert.match(fields,/min="0" max="100"/);
  assert.doesNotMatch(question+map+fields,/neighbourhood|sample [ab]\b|Make your observation|22\.5%/i);
 }
});

test('A2 asks about willingness to attend before revealing volunteer selection',async()=>{
 const phone=await page('?role=preview&mode=local&exercise=A2');
 const fields=phone.node('fields').innerHTML;
 assert.match(phone.html(),/<h1>Learning Systematic Reviews<\/h1>/);
 assert.match(fields,/Would you attend a workshop to learn how to conduct a systematic review\?/);
 assert.deepEqual([...fields.matchAll(/type="radio" name="q" value="([^"]+)"/g)].map(m=>m[1]),['Yes','No']);
 assert.doesNotMatch(phone.html()+fields,/Make your observation|volunteer selection|useful way/i);
});

test('Contextual headings appear on phones for each group and every assigned round',async()=>{
 const titles={
  A3:'Assessing Aircraft Damage',
  A4:'Which Motorcycle Will Last Longer?',
  A5:'Built to Last?',
  A5B:'The Three Red Roofs',
  A6:'Five Years After Starting Treatment',
  A10:'An Outbreak in a College Hostel',
  A10B:'Helmets and Leg Injuries',
  B1:'Estimating Vehicle Speed',
  B2:'You’re the Examiner',
  B3:'Rate the Painting',
  B4:'Count the Stars',
  B5:'Count the Blood Spots',
  B7:'Handwashing Before Meals',
  B8:'Headaches in the Past 30 Days',
  B9:'Reading a Rapid Test',
  B10:'Mapping Dengue Cases',
  B11:'Investigating a Food Poisoning Outbreak',
  D1:'Mobile Phones and Sleep'
 };
 const session={
  getItem(k){return k==='biaslab.participant.'+sid?'guest':k==='biaslab.consent.'+sid?'1':null;},
  setItem(){}
 };
 const screens=new Set();
 for(const [id,title] of Object.entries(titles)){
  const m=modules[id];
  for(const arm of m.arms||['All']){
   const preview=await page('?role=preview&mode=local&exercise='+id+'&version='+arm);
   assert.ok(preview.html().includes('<h1>'+title+'</h1>'),id+' preview '+arm);
   for(let s=0;s<(m.stages||1);s++){
    const packet=makePrompt(m,arm,s,previewInput(m,arm,s).own,defaults);
    if(!packet)continue;
    const turn=id+'_'+s;
    const room={members:{guest:{joined:true}},packets:{guest:{[turn]:packet}},state:{phase:'open',turn,step:s+1}};
    const phone=await page('?role=participant&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]),session);
    assert.ok(phone.html().includes('<h1>'+title+'</h1>'),turn+' '+arm);
    assert.doesNotMatch(phone.html(),/Make your observation/);
    screens.add(turn);
   }
  }
 }
 assert.equal(screens.size,22);
});

test('A7 introduces scoring, harder questions, stopping and privacy before the first answer',async()=>{
 const packet=makePrompt(modules.A7,'All',0,{},defaults);
 const room={members:{guest:{joined:true}},packets:{guest:{start_0:packet}},
  state:{phase:'open',turn:'start_0',step:1,poll:'A7'}};
 const rooms=new Map([[key,JSON.stringify(room)]]);
 const session={getItem:k=>k.includes('participant')?'guest':'1',setItem(){}};
 const hostPreview=await page('?role=preview&mode=local&exercise=A7');
 const phone=await page('?role=participant&mode=local&room='+sid,rooms,session);
 const projector=await page('?role=projector&mode=local&room='+sid,rooms);
 for(const screen of [hostPreview,phone,projector]){
  const html=screen.html().replace(/<[^>]+>/g,' ');
  assert.match(html,/You start with +3 points/);
  assert.match(html,/gain 1 point for each correct answer and lose 1 point for each wrong answer/);
  assert.match(html,/next question will be harder/);
  assert.match(html,/Skip +at any level to end the challenge and keep your current score/);
  assert.match(html,/Your individual score won’t be shown to the group/);
 }
 assert.ok(phone.html().indexOf('You start with')<phone.html().indexOf('During a diarrhoeal outbreak'));
 assert.doesNotMatch(projector.html(),/Block A|Block B|Final score|Your score ·|class="choice"/);
 assert.match(phone.node('fields').innerHTML,/>Skip<\/button>/);
 await hostPreview.node('pass').click({currentTarget:hostPreview.node('pass')});
 assert.match(hostPreview.html(),/Final score · 3 points/);
 assert.match(hostPreview.html(),/0 of 3 answered/);
});
