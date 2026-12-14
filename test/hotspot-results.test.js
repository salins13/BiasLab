import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {summarize} from '../js/results.js';

function report(rows){
 const m=modules.B10,run={id:'r',assign:{}},room={answers:{r_0:{},r_1:{}},packets:{}};
 rows.forEach(([arm,...answers],i)=>{
  const uid='u'+i;
  run.assign[uid]=arm;
  room.packets[uid]={};
  answers.forEach((answer,s)=>{
   const k='r_'+s;
   room.packets[uid][k]=makePrompt(m,arm||'A',s,{0:{q:'No'}},defaults);
   room.answers[k][uid]=JSON.stringify(answer===SKIP?SKIP:{q:answer});
  });
 });
 return summarize(m,room,run);
}
test('B10 compares paired judgements by last year’s total without scoring answers',()=>{
 const r=report([
  ['A','No','Yes'],['A','No','Yes'],['A','No','No'],['A','Yes','Yes'],
  ['B','Yes','Yes'],['B','Yes','No'],['B','No','No'],
  ['A','Yes',SKIP],['B','No'],['B',SKIP,'Yes'],[undefined,'Yes','No'],
  ['B','invalid','Yes'],['A','Yes','invalid']
 ]);
 assert.deepEqual(r.table.head,['Last year in the outlined ward','Paired n','Yes in round 1','Yes in round 2','No → Yes','Yes → No']);
 assert.deepEqual(r.table.rows,[
  ['Higher total',4,'1/4 · 25%','3/4 · 75%','2/3 · 66.7%','0/1 · 0%'],
  ['Lower total',3,'2/3 · 66.7%','1/3 · 33.3%','0/1 · 0%','1/2 · 50%']
 ]);
 assert.match(r.note,/starting answer/);
 assert.doesNotMatch(JSON.stringify(r),/correct|accuracy|sensitivity|specificity|error|false positive|false alarm|missed hotspot/i);
});
test('B10 reports zero changes separately from missing denominators',()=>{
 const r=report([['A','Yes','Yes']]);
 assert.deepEqual(r.table.rows[0].slice(1),[1,'1/1 · 100%','1/1 · 100%','—','0/1 · 0%']);
 assert.deepEqual(r.table.rows[1].slice(1),[0,'—','—','—','—']);
 assert.match(report([]).note,/No valid paired responses/);
});
test('B9 compares positive and negative votes by expert reading, excluding skips and old line counts',()=>{
 const m=modules.B9,run={id:'r',assign:{}},room={answers:{r_0:{}},packets:{}};
 const add=(arm,answers)=>answers.forEach(answer=>{
  const u='u'+Object.keys(run.assign).length;
  run.assign[u]=arm;
  room.packets[u]={r_0:makePrompt(m,arm,0,{},defaults)};
  room.answers.r_0[u]=JSON.stringify(answer===SKIP?SKIP:{q:answer});
 });
 const empty=summarize(m,room,run);
 assert.equal(empty.total,0);
 assert.deepEqual(empty.table.head,['Group','Expert reading','Positive','Negative']);
 assert.deepEqual(empty.table.rows,[
  ['Group A','Negative','—','—'],
  ['Group B','Positive','—','—']
 ]);
 add('A',['Negative','Positive','Negative',SKIP,'invalid','One line']);
 add('B',[SKIP,'Two lines']);
 // Even a valid response from an older room must not become a test interpretation.
 run.assign.old='A';
 room.packets.old={r_0:{fields:[{type:'choice',key:'q',options:['One line','Two lines']}]}};
 room.answers.r_0.old=JSON.stringify({q:'Two lines'});
 const sparse=summarize(m,room,run);
 assert.equal(sparse.total,3);
 assert.deepEqual(sparse.table.rows,[
  ['Group A','Negative','1/3 · 33.3%','2/3 · 66.7%'],
  ['Group B','Positive','—','—']
 ]);
 add('B',['Positive','Positive']);
 const r=summarize(m,room,run);
 assert.equal(r.total,5);
 assert.deepEqual(r.table.rows[1],['Group B','Positive','2/2 · 100%','0/2 · 0%']);
});
