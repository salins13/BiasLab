import test from 'node:test';
import assert from 'node:assert/strict';

const base='https://demo.example/BiasLab/';
const sid='a'.repeat(24),key='biaslab.rehearsal.'+sid;
let serial=0;
const flush=()=>new Promise(done=>setImmediate(done));
async function page(href,rooms=new Map()){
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
 globalThis.document={getElementById:node,querySelector:q=>node(q.slice(1)),
  createElement:()=>({}),head:{append(script){script.onload();}}};
 globalThis.localStorage={getItem:k=>rooms.get(k),setItem:(k,v)=>rooms.set(k,v)};
 globalThis.sessionStorage={getItem(){throw new Error('Unexpected session storage access');}};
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
