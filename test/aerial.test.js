import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
import {mountStreet} from '../js/street.js';
import {aerial} from '../js/aerial.js';
import {workshopActions} from '../js/presentation.js';

const m=modules.A5B;
const list=(s,re)=>Array.from(s.matchAll(re),x=>x[1]);
const ids=s=>list(s,/data-home-id="([^"]+)"/g);
const sites=s=>list(s,/data-plot="\d+" transform="([^"]+)"/g);
const stills=s=>Array.from(s.matchAll(/data-plot="(\d+)" transform="([^"]+)"><g data-house="original" data-home-id="([^"]+)"/g),x=>x.slice(1));
test('A5B follows A5, keeps 3 homes fixed, and replaces 17 others with 25 buildings',()=>{
 const keys=Object.keys(modules);
 assert.deepEqual(keys.slice(keys.indexOf('A5'),keys.indexOf('A6')+1),['A5','A5B','A6']);
 assert.equal(modules.A5.frames[0].visual.view,undefined);
 for(const img of ['aerial-land','aerial-houses','aerial-trees'])assert.ok(existsSync(new URL('../assets/'+img+'.webp',import.meta.url)));
 const p=makePrompt(m,'All',0,{},defaults);
 assert.deepEqual(p.fields[0].options,['Yes','No','Unsure']);
 assert.doesNotMatch(JSON.stringify(p),/demolish|survivor|17 houses|20 houses/i);
 const initial=renderVisual(p.visual),past=renderVisual(m.frames[0].visual),play=renderVisual(m.frames[1].visual),end=renderVisual(m.frames[1].visual,{motion:false});
 assert.doesNotMatch(initial,/Survivorship|Demolished/);
 assert.equal(sites(past).length,20);assert.equal(new Set(sites(past)).size,20);
 assert.deepEqual(sites(initial),sites(past));assert.deepEqual(sites(initial),sites(end));
 assert.deepEqual(ids(initial),ids(end));assert.deepEqual(ids(play),ids(past));
 assert.equal(new Set(ids(initial)).size,28);assert.equal(stills(past).length,20);
 assert.equal(stills(end).length,3);assert.deepEqual(stills(initial),stills(end));
 for(const unchanged of stills(end))assert.deepEqual(stills(past)[+unchanged[0]],unchanged);
 const n=Array.from({length:20},(_,i)=>ids(end).filter(id=>id.startsWith('new-'+i+'-')).length);
 assert.deepEqual([0,1,2].map(nn=>n.filter(x=>x===nn).length),[3,9,8]);
 assert.deepEqual(aerial.census(0),{year:1926,left:20,lost:0,built:0});
 assert.deepEqual(aerial.census(aerial.duration),{year:2026,left:3,lost:17,built:25});
 assert.match(end,/3 of the 20 original houses/);assert.match(end,/15%/);
 assert.deepEqual(workshopActions({phase:'revealed',frame:0},{stage:0},m,true),[['revealNext',aerial.buttons[1]]]);
});
test('A5B counts remain consistent during playback, seeking, replay and return from reduced motion',()=>{
 const node=()=>({dataset:{},setAttribute(k,v){this[k]=v}});
 const elements=new Map(['svg','[data-year]','[data-left]','[data-lost]','[data-built]','[data-toggle-street]','[data-end-street]','input'].map(k=>[k,node()]));
 const svg=elements.get('svg'),plots=Array.from({length:20},node),notes=[{},{}],bar=elements.get('input');
 svg.dataset.mapId='test_';svg.querySelectorAll=selector=>selector==='[data-plot]'?plots:[];
 const box={...node(),querySelector:k=>elements.get(k),querySelectorAll:()=>notes,isConnected:true};
 box.dataset.aerialStage='change';box.dataset.streetAutoplay='no';bar.value=String(aerial.duration*100);
 mountStreet({querySelector:()=>box});
 function seek(t){bar.value=String(t);bar.oninput();}
 seek(0);assert.equal(notes[0].hidden,true);
 let prev=aerial.census(0);
 const demolition=new Set(),construction=new Set();
 for(let n=0;n<=aerial.duration*100;n++){
  seek(n);const current=aerial.census(n/100);
  const {left,lost,built,year}=current;
  assert.equal(left+lost,20);
  assert.ok(year>=prev.year&&left<=prev.left&&built>=prev.built);
  assert.equal(+elements.get('[data-left]').textContent,left);
  assert.equal(+elements.get('[data-built]').textContent,built);
  let visible=0;
  plots.forEach(({innerHTML:body},i)=>{
   if(body?.includes('data-work="demolition"'))demolition.add(i);
   if(body?.includes('data-work="construction"'))construction.add(i);
   visible+=(body?.match(/data-house="new"/g)||[]).length;
  });
  assert.equal(visible,built,'Completed buildings at '+n);
  prev=current;
 }
 assert.equal(demolition.size,17);assert.deepEqual(demolition,construction);
 assert.equal(notes[0].hidden,false);seek(115);assert.equal(+elements.get('[data-left]').textContent,20);
 elements.get('[data-end-street]').onclick();assert.equal(+elements.get('[data-built]').textContent,25);
 assert.equal(elements.get('[data-toggle-street]').textContent,'Replay');
});
