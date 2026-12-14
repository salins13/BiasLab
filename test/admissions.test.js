import test from 'node:test';
import assert from 'node:assert/strict';
import {students,coughStats} from '../js/admissions.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';
import {workshopActions} from '../js/presentation.js';
import {valid} from '../js/core.js';
import {summarize} from '../js/results.js';

const m=modules.A10,p=makePrompt(m,'All',0,{},defaults);
test('A9 stays out of the active sequence. A10 asks about the admitted students only',()=>{
 const order=Object.keys(modules);
 assert.deepEqual(order.slice(order.indexOf('A8'),order.indexOf('B1')+1),['A8','A10','A10B','A11','B1']);
 assert.equal(p.fields.length,1);
 assert.match(p.caption,/12 students/);
 assert.doesNotMatch(JSON.stringify(p),/neither|Berkson|collider|16 students|50%|100%|stayed/i);
 const room={packets:{},answers:{test_0:{}}};
 for(const [i,q] of p.fields[0].options.entries()){
  assert.ok(valid(p,{q}));
  room.packets[i]={test_0:p};room.answers.test_0[i]=JSON.stringify({q});
 }
 assert.equal(summarize(m,room,{id:'test',module:'A10',stage:0,assign:{0:'All',1:'All',2:'All',3:'All'}},true).total,4);
});
test('A10 changes only the no-fever denominator when the four students join',()=>{
 assert.equal(students.length,16);
 assert.equal(students.filter(s=>s.admitted).length,12);
 assert.ok(students.every(s=>s.admitted===(s.fever||s.cough)));
 assert.deepEqual(coughStats(true,true),{n:8,withCough:4,percent:50});
 assert.deepEqual(coughStats(false,true),{n:4,withCough:4,percent:100});
 for(const fever of [true,false])assert.deepEqual(coughStats(fever,false),{n:8,withCough:4,percent:50});
});
test('A10 reveals hospital, excluded students and the full comparison in sequence',()=>{
 const shots=[p.visual,...m.frames.map(frame=>frame.visual)].map(v=>renderVisual(v,{motion:false}));
 for(const [i,html] of shots.entries()){
  const people=Array.from(html.matchAll(/data-student="(\d+)"/g),x=>Number(x[1]));
  assert.equal(people.length,i<2?12:16);
  assert.equal(new Set(people).size,people.length);
  assert.equal(html.includes('adm-still'),true);
  assert.equal(html.includes('role="switch"'),i===3);
  assert.equal(html.includes('adm-tray'),i>=2);
 }
 assert.doesNotMatch(shots[0],/50%|100%/);
 assert.match(shots[1],/50%.*100%/);
 assert.equal((shots[3].match(/50%/g)||[]).length,2);
 assert.match(m.frames[2].text,/Berkson/);
 const actions=(phase,frame=0)=>workshopActions({phase,frame},{stage:0},m,true)[0];
 assert.equal(actions('closed')[0],'show');
 assert.equal(actions('revealed',0)[0],'revealNext');
 assert.equal(actions('revealed',1)[0],'revealNext');
 assert.equal(actions('revealed',2)[0],'teach');
});
