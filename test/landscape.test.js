import test from 'node:test';
import assert from 'node:assert/strict';
import {aerial} from '../js/aerial.js';

const prefix='unique_';
const houses=svg=>Array.from(svg.matchAll(/data-home-id="([^"]+)"/g),m=>m[1]);
function snapshot(t,stage='change'){
 const svg=aerial.map(prefix,t,stage);
 const land=new Map();
 for(const [tag,key] of svg.matchAll(/<[^>]*\bdata-land-key="([^"]+)"[^>]*>/g)){
  assert.ok(!land.has(key),'Duplicate landscape key '+key);
  const opacity=Number(tag.match(/\sopacity="([^"]+)"/)?.[1]);
  assert.ok(opacity>=0&&opacity<=1,'Opacity for '+key+' at '+t);
  land.set(key,opacity);
 }
 const plots=Array.from(svg.matchAll(/data-plot="(\d+)" transform="([^"]+)"/g),m=>m.slice(1));
 return {land,plots,ids:houses(svg)};
}

test('A5B landscape and house identities agree at rest, during playback and when seeking backwards',()=>{
 const start=snapshot(0),end=snapshot(aerial.duration);
 assert.deepEqual(snapshot(0,'past'),start);
 assert.deepEqual(snapshot(aerial.duration,'today'),end);
 assert.equal(start.plots.length,20);
 assert.deepEqual(start.ids,Array.from({length:20},(_,i)=>'old-'+i));
 assert.equal(end.ids.length,28);
 assert.equal(end.ids.filter(id=>start.ids.includes(id)).length,3);
 assert.ok([...start.land.values()].includes(0));
 assert.ok([...start.land.values()].includes(1));

 const plots=start.ids.map(id=>({innerHTML:'<g data-home-id="'+id+'"></g>'}));
 const land=Array.from(start.land,([landKey,opacity])=>({
  dataset:{landKey},opacity,
  setAttribute(name,value){assert.equal(name,'opacity');this.opacity=Number(value);}
 }));
 const svg={dataset:{mapId:prefix},querySelectorAll:selector=>
  selector==='[data-land-key]'?land:selector==='[data-plot]'?plots:[]};
 const box={querySelector:selector=>selector==='svg'?svg:{}};
 const seek=aerial.attach(box),changed=new Set();
 let previous=0;
 for(const t of [0,5.3,10,16.9,aerial.duration,16.9,10,5.3,0,aerial.duration,0]){
  seek(t,previous);
  const expected=snapshot(t);
  assert.deepEqual(expected.plots,start.plots,'Fixed plot coordinates at '+t);
  assert.deepEqual(plots.flatMap(p=>houses(p.innerHTML)),expected.ids,'Home identities at '+t);
  const actual=new Map(land.map(n=>[n.dataset.landKey,n.opacity]));
  assert.deepEqual(actual,expected.land,'Landscape opacities at '+t+' from '+previous);
  for(const [key,value] of actual)if(start.land.get(key)!==value)changed.add(key);
  previous=t;
 }
 assert.ok(changed.size>=8,'At least eight landscape elements should visibly change');
});

test('A5B surfaces the main road first and builds courtyards only on redeveloped sites',()=>{
 const start=snapshot(0),early=snapshot(5.3),mid=snapshot(10),end=snapshot(aerial.duration);
 const count=(frame,prefix)=>[...frame.land].filter(([name,opacity])=>name.startsWith(prefix)&&opacity===1).length;
 assert.equal(count(start,'field'),13);
 assert.equal(count(end,'field'),0);
 assert.equal(start.land.get('main'),0);
 assert.equal(early.land.get('main'),1);
 assert.equal(early.land.get('northwest'),0);
 assert.equal(mid.land.get('northwest'),1);
 assert.equal(mid.land.get('southeast'),0);
 for(const layer of ['waterfront','crossings','verge','traffic','garden','southeast']){
  assert.equal(start.land.get(layer),0);
  assert.equal(end.land.get(layer),1);
 }
 assert.equal(count(start,'yard'),0);
 assert.equal(count(end,'yard'),17);
 for(let i=0;i<20;i++){
  assert.equal(end.land.has('yard'+i),!end.ids.includes('old-'+i));
  assert.equal(end.land.get('drive'+i),1);
 }
 assert.ok(count(start,'grove')>0);
 assert.equal(count(end,'grove'),0);
 assert.equal(count(start,'plant'),0);
 assert.ok(count(end,'plant')>0);
});
