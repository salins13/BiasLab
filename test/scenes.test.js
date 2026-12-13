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
 assert.match(p.fields[0].text,/all the planes that took off/);
 assert.deepEqual(p.fields[0].options,['A · Wings','B · Body','C · Tail','D · We cannot tell from these inspections']);
 assert.ok(!question.includes('Planes that did not return'));
 assert.ok(reveal.includes('Planes that did not return'));
 for(const [i,option] of p.fields[0].options.slice(0,3).entries()){
  const [id,name]=option.split(' · '),count=[8,3,2][i];
  for(const scene of [question,reveal]){
   assert.ok(scene.includes('data-zone="'+id+'"'));
   assert.equal(scene.split('data-mark="'+id+'"').length-1,count);
  }
  assert.ok(!question.includes('>'+name+' · '+count+'</text>'));
  assert.ok(reveal.includes('>'+name+' · '+count+'</text>'));
 }
});
