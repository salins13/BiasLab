import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
import {mountStreet} from '../js/street.js';
import {workshopActions} from '../js/presentation.js';
const m=modules.A5;
const normal=s=>s.replaceAll(/blst\d+_/g,'street_');
const lots=html=>Array.from(normal(html).matchAll(/<g transform="translate\((\d+) 319\)" data-site="(\d)"[^>]*><g transform="([^"]+)"><use href="#street_house(\d)"/g),r=>r.slice(1));
test('Street preview, history and end frame use the same seven plots and one stationary house',()=>{
 for(const key of ['house-sky','house-facades'])assert.ok(existsSync(new URL('../assets/'+key+'.webp',import.meta.url)));
 const p=makePrompt(m,'All',0,{},defaults);
 assert.doesNotMatch(JSON.stringify(p),/survivor|demoli|1926/i);
 const initial=renderVisual(p.visual),past=renderVisual(m.frames[0].visual),play=renderVisual(m.frames[1].visual),end=renderVisual(m.frames[1].visual,{motion:false});
 assert.equal(lots(initial).length,7);assert.equal(lots(past).length,7);
 assert.match(initial,/>2026</);assert.doesNotMatch(initial,/originals left|survivorship/i);
 assert.match(past,/>1926</);assert.match(past,/7 of 7 originals left/);
 assert.deepEqual(lots(play),lots(past));assert.deepEqual(lots(initial),lots(end));
 assert.match(end,/1 of 7 originals left/);assert.match(end,/Survivorship bias/);
 for(let j=0;j<7;j++){
  const a=lots(initial)[j],b=lots(past)[j];
  assert.equal(a[0],b[0]);assert.ok(+b[3]<5);
  if(j===3)assert.deepEqual(a,b);else assert.ok(+a[3]>=5);
 }
 assert.deepEqual(workshopActions({phase:'closed'},{stage:0},m,true),[['show','Go back 100 years']]);
});
test('A5 animation supports seeking through demolition, rebuilding, replay and reduced motion',()=>{
 const node=()=>({dataset:{},setAttribute(k,v){this[k]=v}});
 const nodes=new Map(['svg','[data-year]','[data-left]','[data-toggle-street]','[data-end-street]','input'].map(k=>[k,node()]));
 const svg=nodes.get('svg'),plots=Array.from({length:7},node),notes=[{},{}],bar=nodes.get('input');
 svg.dataset.streetId='test_';svg.querySelectorAll=()=>plots;
 const box={...node(),querySelector:k=>nodes.get(k),querySelectorAll:()=>notes,isConnected:true};
 box.dataset.streetAutoplay='no';bar.value='1450';
 mountStreet({querySelector:()=>box});
 assert.equal(notes[0].hidden,false);
 function seek(t){bar.value=String(t);bar.oninput();}
 seek(0);
 assert.equal(nodes.get('[data-year]').textContent,1926);
 assert.ok(notes[0].hidden);
 seek(240);assert.match(plots[1].innerHTML,/polygon/);
 seek(410);assert.match(plots[1].innerHTML,/built/);
 let left=7;
 for(let i=0;i<=1450;i+=10){
  seek(i);
  const n=parseInt(nodes.get('[data-left]').textContent);
  assert.ok(n<=left&&n>=1);
  left=n;
 }
 assert.equal(left,1);
 assert.equal(plots[3].innerHTML,undefined);
 seek(333);nodes.get('[data-end-street]').onclick();
 assert.equal(nodes.get('[data-year]').textContent,2026);
 assert.equal(nodes.get('[data-toggle-street]').textContent,'Replay');
 assert.equal(notes[1].hidden,false);
});
