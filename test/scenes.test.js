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
test('B1 repeats both approaches at the same speed and shows an impact star only in B',()=>{
 const [a,b]=['A','B'].map(group=>makePrompt(modules.B1,group,0,{},defaults));
 assert.match(a.fields[0].text,/hit/);
 assert.match(b.fields[0].text,/smashed into/);
 const tracks=p=>[...renderVisual(p.visual).matchAll(/<animate(?:Transform)?\b[^>]+>/g)].map(m=>m[0]);
 for(const p of [a,b]){
  assert.equal(p.duration,undefined);
  const animations=tracks(p);
  assert.equal(animations.length,p===a?2:4);
  for(const t of animations){
   assert.match(t,/dur="3.2s"/);
   assert.match(t,/repeatCount="indefinite"/);
   const times=t.match(/keyTimes="([^"]+)"/)[1].split(';').map(Number);
   const values=t.match(/values="([^"]+)"/)[1].split(';');
   assert.equal(values.length,times.length);
   assert.equal(times[0],0);
   assert.equal(times.at(-1),1);
   assert.ok(times.slice(1).every((time,i)=>time>times[i]));
   if(t.includes('type="translate"')){
    assert.ok(Math.abs(times[1]*3.2-1.2)<1e-6);
    assert.deepEqual(values,['12 121','178 121','178 121']);
   }else assert.match(t,/begin="1.2s"/);
  }
  assert.doesNotMatch(renderVisual(p.visual,{motion:false}),/<animate/);
 }
 assert.deepEqual(tracks(a),tracks(b).slice(0,2));
 assert.match(tracks(b)[2],/values="1;1;0;0"/);
});
test('The two painting captions differ, with exactly the same image',()=>{
 const [a,b]=['A','B'].map(group=>makePrompt(modules.B3,group,0,{},defaults));
 assert.match(a.caption,/Ca’ Pesaro/);
 assert.equal(b.caption,'This is an AI generated painting');
 assert.equal(renderVisual(a.visual),renderVisual(b.visual));
 assert.match(renderVisual(b.visual),/abstract-painting\.jpg/);
});
