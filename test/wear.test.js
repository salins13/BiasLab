import test from 'node:test';
import assert from 'node:assert/strict';
import {aerial} from '../js/aerial.js';

const key='weather_';
function renderPlots(t){
 const map=aerial.map(key,t,'change');
 const groups=map.matchAll(/<g data-plot="(\d+)"[^>]*>([\s\S]*?)<\/g>\s*(?=<g data-plot=|<\/svg>)/g);
 const plots=Array.from(groups,([,i,body],index)=>{
  assert.equal(Number(i),index);
  return body;
 });
 assert.equal(plots.length,20);
 return plots;
}

test('A5B originals weather before removal and keep their identities until demolition',()=>{
 const initial=renderPlots(0),final=renderPlots(aerial.duration);
 const plots=initial.map(innerHTML=>({innerHTML}));
 const svg={dataset:{mapId:key},querySelectorAll:s=>s==='[data-plot]'?plots:[]};
 const update=aerial.attach({querySelector:s=>s==='svg'?svg:{}});
 const histories=plots.map(()=>new Map()),checkpoints=new Set([0,aerial.duration]);
 let previous=0;
 function seek(t){
  update(t,previous);
  previous=t;
 }
 for(let tick=0;tick<=Math.ceil(aerial.duration*100);tick++){
  const t=Math.min(tick/100,aerial.duration);
  seek(t);
  let originals=0;
  plots.forEach(({innerHTML},i)=>{
   for(const [,id] of innerHTML.matchAll(/data-home-id="old-(\d+)"/g)){
    assert.equal(+id,i);
    originals++;
   }
   for(const [,phase] of innerHTML.matchAll(/data-(?:wear|work)="(early|late|demolition|construction)"/g)){
    if(!histories[i].has(phase)){
     if(phase==='early'||phase==='late'){
      assert.ok(innerHTML.includes('data-home-id="old-'+i+'"'),'Wear on missing original at '+t);
     }
     histories[i].set(phase,t);
     checkpoints.add(t);
    }
   }
  });
  assert.equal(originals,aerial.census(t).left,'Original IDs and counter at '+t);
 }
 let survivors=0;
 histories.forEach((history,i)=>{
  if(final[i].includes('data-home-id="old-'+i+'"')){
   survivors++;
   assert.equal(history.size,0);
   assert.equal(initial[i],final[i]);
  }else{
   const phases=['early','late','demolition','construction'];
   let last=-1;
   for(const phase of phases){
    const t=history.get(phase);
    assert.ok(t>last,'Plot '+i+' must reach '+phase+' in order');
    last=t;
   }
   assert.match(final[i],/data-house="new"/);
  }
 });
 assert.equal(survivors,3);

 // Compare the first frame of each change with a fresh render in both directions.
 const times=[...checkpoints].sort((a,b)=>a-b);
 for(const t of [...times.slice().reverse(),...times,aerial.duration,0]){
  seek(t);
  const expected=renderPlots(t);
  plots.forEach((p,i)=>assert.ok(p.innerHTML===expected[i],'Restoring plot '+i+' at '+t));
 }
});
