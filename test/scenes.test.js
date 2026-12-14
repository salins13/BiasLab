import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
test('B4 keeps an identical sky and rings every star once',()=>{
 const make=a=>makePrompt(modules.B4,a,0,{},defaults).visual;
 const scene=renderVisual(make('A'));assert.equal(renderVisual(make('B')),scene);
 assert.ok(!scene.includes('data-answer-ring'));
 assert.equal(renderVisual({...make('A'),reveal:true}).match(/data-answer-ring/g).length,defaults.stars);
});
test('B5 keeps time and spot shapes fixed across lighting conditions and reveals both views',()=>{
 for(const [spots,spotTime] of [[4,3],[12,18],[15,18],[45,40]]){
  const [a,b]=['A','B'].map(arm=>makePrompt(modules.B5,arm,0,{},{...defaults,spots,spotTime}));
  assert.equal(a.duration,spotTime*1000);
  assert.equal(b.duration,a.duration);
  assert.deepEqual(a.fields,b.fields);
  assert.equal(a.visual.ultraviolet,false);
  assert.equal(b.visual.ultraviolet,true);
  assert.equal(b.caption,'Examine the fabric under UV light.');
  assert.doesNotMatch(modules.B5.frames[0].text+modules.B5.card.caveat,/simulat/i);
  assert.deepEqual(a.visual.points,b.visual.points);
  assert.equal(new Set(a.visual.points.map(String)).size,spots);
  const normal=renderVisual(a.visual),ir=renderVisual(b.visual);
  assert.notEqual(normal,ir);
  assert.doesNotMatch(normal+ir,/data-answer-ring/);
  const shapes=html=>Array.from(html.matchAll(/<g data-spot="true" transform="([^"]+)"[^>]*><path d="([^"]+)"/g),m=>m.slice(1));
  assert.equal(shapes(normal).length,spots);
  assert.deepEqual(shapes(normal),shapes(ir));
  const reveal=renderVisual({...a.visual,reveal:true});
  assert.equal(reveal,renderVisual({...b.visual,reveal:true}));
  assert.match(reveal,/B · UV light/);
  assert.doesNotMatch(reveal,/simulat/i);
  assert.equal(shapes(reveal).length,2*spots);
  assert.deepEqual(Array.from(reveal.matchAll(/data-answer-ring="true" cx="(\d+)" cy="(\d+)"/g),m=>[+m[1],+m[2]]),a.visual.points);
 }
});
test('Survivorship artwork is bundled and missing cases are introduced at reveal',()=>{
 for(const [id,file] of [['A4','motorcycles']]){
  assert.ok(existsSync(new URL('../assets/'+file+'.jpg',import.meta.url)));
  assert.ok(!renderVisual(makePrompt(modules[id],'All',0,{},defaults).visual).includes('Outside the picture'));
  assert.ok(renderVisual(modules[id].frames[0].visual).includes('Outside the picture'));
 }
});
test('A3 offers the three labelled zones and reveals counts on the same diagram',()=>{
 const p=makePrompt(modules.A3,'All',0,{},defaults), question=renderVisual(p.visual);
 const reveal=renderVisual(modules.A3.frames[0].visual);
 assert.match(p.fields[0].text,/which would you choose/);
 assert.deepEqual(p.fields[0].options,['A · Engines and cockpit','B · Wings','C · Tail']);
 assert.ok(!question.includes('Planes that did not return'));
 assert.ok(reveal.includes('Planes that did not return'));
 for(const [i,option] of p.fields[0].options.slice(0,3).entries()){
  const [id,name]=option.split(' · '),count=[1,18,10][i];
  for(const scene of [question,reveal]){
   assert.ok(scene.includes('data-zone="'+id+'"'));
   assert.equal(scene.split('data-mark="'+id+'"').length-1,count);
  }
  assert.ok(!question.includes('>'+name+' · '+count+'</text>'));
  assert.ok(reveal.includes('>'+name+' · '+count+'</text>'));
 }
});

test('A3 second reveal matches the synthetic marks, table and accessible counts',()=>{
 const svg=renderVisual(modules.A3.frames[1].visual);
 const panels=svg.split(/>(?:Returned|Missing) planes<\/text>/,3).slice(1);
 const rows=[[1,18,10],[25,2,2],[26,20,12]];
 assert.equal(panels.length,2);
 for(const [i,panel] of panels.entries()){
  const marks=Array.from(panel.matchAll(/data-mark="([^"]+)"/g),m=>m[1]);
  assert.equal(marks.length,29);
  assert.deepEqual(['A','B','C'].map(id=>marks.filter(mark=>mark===id).length),rows[i]);
 }
 const cells=Array.from(svg.matchAll(/<text\b[^>]*>(\d+)<\/text>/g),m=>Number(m[1]));
 assert.deepEqual(cells,[0,1,2].flatMap(i=>rows.map(row=>row[i])));
 const description=svg.match(/aria-label="([^"]+)"/)[1];
 assert.deepEqual(description.match(/\d+/g).map(Number),rows.flat());
});

test('The medication survey shows current users before disclosing the reasons for leaving',()=>{
 const m=modules.A6;
 const question=renderVisual(makePrompt(m,'All',0,{},defaults).visual);
 const [first,last]=m.frames.map(frame=>renderVisual(frame.visual));
 assert.match(question,/3 of the 60/);
 assert.doesNotMatch(question,/100 patients|40 had stopped|30 cited/);
 assert.match(first,/40 had stopped/);
 assert.doesNotMatch(first,/30 cited/);
 assert.match(last,/30 cited side effects/);
 assert.ok(m.frames.every(f=>f.showOnDashboard));
});
test('B1 changes the question, speed sign and impact star without changing the road or cars',()=>{
 const [a,b]=['A','B'].map(group=>makePrompt(modules.B1,group,0,{},defaults));
 for(const [p,verb,limit] of [[a,'bumped into',30],[b,'smashed into',60]]){
  assert.equal(p.fields[0].text,'How fast were the yellow and blue cars travelling when they '+verb+' each other? Enter your best estimate in kilometres per hour.');
  assert.equal(p.duration,undefined);
  const still=renderVisual(p.visual,{motion:false});
  assert.doesNotMatch(still,/<animate/);
  assert.deepEqual([...still.matchAll(/>(\d+)<\/text>/g)].map(m=>Number(m[1])),[limit]);
  assert.match(still.match(/aria-label="([^"]+)"/)[1],new RegExp('\\b'+limit+'\\b'));
  assert.equal(still.includes('#ffb12f'),p===b);
  assert.equal((still.match(/translate\(178 110\)/g)||[]).length,2);
  assert.match(still,/#a4d9c2/);
 }
 // Group B appends the impact star after the same road and three cars.
 const scene=p=>renderVisual(p.visual).replace(/^<svg[^>]*>|<\/svg>$/g,'').replace(/>(30|60)<\/text>/,'>limit</text>').trim();
 assert.ok(scene(b).startsWith(scene(a)));
 assert.match(modules.B1.frames[0].text+' '+modules.B1.card.caveat,/anchor/i);
});
test('B1 synchronises the collision, slower passing car and wheel rotations across groups',()=>{
 const tracks=group=>{
  const p=makePrompt(modules.B1,group,0,{},defaults);
  return [...renderVisual(p.visual).matchAll(/<animate(?:Transform)?\b[^>]+>/g)].map(m=>m[0]);
 };
 const a=tracks('A'),b=tracks('B');
 assert.deepEqual(b.slice(0,a.length),a);
 const star=b.slice(a.length);
 assert.equal(star.length,2);
 assert.match(star[0],/values="1;1;0;0"/);
 assert.match(star[1],/type="scale"/);
 for(const t of star)assert.match(t,/begin="1\.04s"/);
 for(const t of b){
  assert.match(t,/dur="3\.2s"/);
  assert.match(t,/repeatCount="indefinite"/);
  const times=t.match(/keyTimes="([^"]+)"/)[1].split(';').map(Number);
  const values=t.match(/values="([^"]+)"/)[1].split(';');
  assert.equal(values.length,times.length);
  assert.equal(times[0],0);
  assert.equal(times.at(-1),1);
  assert.ok(times.slice(1).every((time,i)=>time>times[i]));
 }
 const travel=a.filter(t=>t.includes('type="translate"'));
 assert.equal(travel.length,3);
 assert.equal(a.filter(t=>t.includes('type="rotate"')).length,6);
 for(const t of travel.slice(0,2)){
  assert.match(t,/keyTimes="0;0\.325;1"/);
  assert.match(t,/values="12 110;178 110;178 110"/);
 }
 assert.match(travel[2],/keyTimes="0;1"/);
 assert.match(travel[2],/values="4 170;340 170"/);
});
test('The two painting captions differ, with exactly the same image',()=>{
 const [a,b]=['A','B'].map(group=>makePrompt(modules.B3,group,0,{},defaults));
 assert.match(a.caption,/Ca’ Pesaro/);
 assert.equal(b.caption,'This is an AI generated painting');
 assert.equal(renderVisual(a.visual),renderVisual(b.visual));
 assert.match(renderVisual(b.visual),/abstract-painting\.jpg/);
});
