import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {summarize} from '../js/results.js';

function report(rows){
 const m=modules.B11,run={id:'r',assign:{}},room={answers:{r_0:{},r_1:{}},packets:{}};
 rows.forEach(([arm,...answers],i)=>{
  const uid='u'+i;
  run.assign[uid]=arm;
  room.packets[uid]={};
  answers.forEach((answer,s)=>{
   const k='r_'+s;
   // Issue valid packets even when testing invalid answers or a missing assignment.
   room.packets[uid][k]=makePrompt(m,arm||'A',s,{0:{q:'No'}},defaults);
   room.answers[k][uid]=JSON.stringify(answer===SKIP?SKIP:{q:answer});
  });
 });
 return summarize(m,room,run);
}

test('B11 counts only valid pairs and measures changes among the relevant initial answers',()=>{
 const r=report([
  ['A','No','Yes'],['A','No','Yes'],['A','No','No'],['A','Yes','No'],
  ['B','Yes','Yes'],['B','Yes','No'],['B','No','No'],
  ['A','No',SKIP],['B',SKIP,'Yes'],['B','Yes'],['B','Yes','invalid'],
  ['A','invalid','Yes'],[undefined,'Yes','Yes']
 ]);
 assert.deepEqual(r.table.rows,[
  ['Ate chicken biryani',4,'1/4 · 25%','2/4 · 50%','2/3 · 66.7%','1/1 · 100%'],
  ['Did not eat chicken biryani',3,'2/3 · 66.7%','1/3 · 33.3%','0/1 · 0%','1/2 · 50%']
 ]);
 assert.match(r.note,/false positive/);
 assert.doesNotMatch(JSON.stringify(r),/sensitivity|hotspot/i);
});

test('B11 keeps missing denominators distinct from observed zero rates',()=>{
 const r=report([['A','No','No'],['B','Yes',SKIP]]);
 assert.deepEqual(r.table.rows[0].slice(1),[1,'0/1 · 0%','0/1 · 0%','0/1 · 0%','—']);
 assert.deepEqual(r.table.rows[1].slice(1),[0,'—','—','—','—']);
 assert.match(report([]).note,/No valid paired responses/);
});
