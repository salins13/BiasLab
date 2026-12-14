import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {countersHTML} from '../js/drinks.js';
import {renderVisual} from '../js/visuals.js';
import {prepareMedia,readyVisual} from '../js/media.js';

function browser(t,connection={}){
 const requests=[];
 class Image {
  constructor(){requests.push(this);}
  decode(){return Promise.resolve();}
 }
 for(const [name,value] of Object.entries({Image,navigator:{connection}})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,value});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
 }
 prepareMedia(null);
 return requests;
}
const images=html=>[...new Set([...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map(m=>m[1]))].sort();

test('each hint matches exactly the public question art for both arms',t=>{
 const requests=browser(t);
 for(const id of ['A3','A4','A5','A5B','B3','B6','B9']){
  requests.length=0;
  prepareMedia(id);
  prepareMedia(id);
  for(const arm of ['A','B']){
   const packet=makePrompt(modules[id],arm,0,{},defaults);
   const html=id==='B6'?countersHTML():renderVisual(packet.visual);
   assert.deepEqual(requests.map(r=>r.src).sort(),images(html),id);
  }
  assert.ok(requests.every(r=>r.fetchPriority==='low'&&r.decoding==='async'));
 }
 requests.length=0;
 for(const id of ['B6Final','B4','B5','A7','constructor','../private'])prepareMedia(id);
 prepareMedia('A4','presenter');
 assert.equal(requests.length,0);
 prepareMedia('A4','projector');
 assert.deepEqual(requests.map(r=>r.src),images(renderVisual(modules.A4.frames[0].visual)));
});

test('narrow-screen preloading uses only the smaller aerial atlas',async t=>{
 const requests=browser(t);
 globalThis.matchMedia=query=>({matches:query==='(max-width: 760px)'});
 t.after(()=>{delete globalThis.matchMedia;});
 const mobile=await import('../js/media.js?mobile');
 mobile.prepareMedia('A5B');
 await mobile.readyVisual(makePrompt(modules.A5B,'A',0,{},defaults).visual);
 assert.deepEqual(requests.map(r=>r.src),['houses','land','trees'].map(n=>'assets/aerial-'+n+'-sm.webp'));
 assert.ok(requests.every(r=>r.fetchPriority==='high'));
});

test('A5B waits for every layer across the question and both reveals, reusing pending hints',async t=>{
 const requests=browser(t);
 Image.prototype.decode=function(){return new Promise(resolve=>{this.finish=resolve;});};
 prepareMedia('A5B');
 const question=makePrompt(modules.A5B,'A',0,{},defaults);
 const shown=[];
 const pending=[question,...modules.A5B.frames].map(({visual})=>
  readyVisual(visual).then(()=>shown.push(visual.stage)));
 assert.equal(requests.length,3);
 assert.ok(requests.every(r=>r.fetchPriority==='high'));
 requests[2].finish();
 requests[0].finish();
 await new Promise(done=>setImmediate(done));
 assert.deepEqual(shown,[]);
 requests[1].finish();
 await Promise.all(pending);
 assert.deepEqual(shown.sort(),['change','past','today']);
 assert.equal(readyVisual({kind:'street',stage:'today'}),null);
});

test('A5B loads on demand with data saving and retries only a failed layer without decode()',async t=>{
 const requests=browser(t,{saveData:true});
 delete Image.prototype.decode;
 prepareMedia('A5B');
 assert.equal(requests.length,0);
 const {visual}=makePrompt(modules.A5B,'A',0,{},defaults);
 const pending=readyVisual(visual);
 assert.deepEqual(requests.map(r=>r.src).sort(),images(renderVisual(visual)));
 requests[0].onload();
 requests[1].onerror();
 requests[2].onload();
 await assert.rejects(pending,/check your connection/i);
 const retry=readyVisual(visual);
 assert.equal(requests.length,4);
 assert.equal(requests[3].src,requests[1].src);
 requests[3].onload();
 await retry;
});

test('save data and slow connections skip speculation but still load the actual question',async t=>{
 const connection={saveData:true};
 const requests=browser(t,connection);
 prepareMedia('A4');
 connection.saveData=false;
 connection.effectiveType='2g';
 prepareMedia('B3');
 assert.equal(requests.length,0);
 await readyVisual({kind:'art'});
 assert.deepEqual(requests.map(r=>r.fetchPriority),['high']);
});

test('a visible question reuses pending JPEG decoding, then retries a failed image',async t=>{
 const requests=browser(t);
 let reject;
 Image.prototype.decode=()=>new Promise((_,fail)=>{reject=fail;});
 prepareMedia('A4');
 const pending=readyVisual({kind:'motor'});
 assert.equal(requests.length,1);
 assert.equal(requests[0].fetchPriority,'high');
 reject(new Error('Unavailable'));
 await assert.rejects(pending,/check your connection/i);
 delete Image.prototype.decode;
 const retry=readyVisual({kind:'motor'});
 assert.equal(requests.length,2);
 requests[1].onload();
 await retry;
 assert.equal(readyVisual({kind:'hidden'}),null);
 assert.equal(readyVisual({kind:'bloodSpots'}),null);
 assert.equal(readyVisual({kind:'motor',reveal:true}),null);
});

test('non-browser rehearsal and tests never wait for a decoder',()=>{
 prepareMedia('B3');
 assert.equal(readyVisual({kind:'art'}),null);
});
