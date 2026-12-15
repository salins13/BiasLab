import test from 'node:test';
import assert from 'node:assert/strict';
import {workshopActions,pilotFields,previewInput} from '../js/presentation.js';
import {modules,defaults,makePrompt} from '../js/modules.js';
test('Presenter actions follow the current workshop step',()=>{
 const m=modules.B8,r={stage:0},first=(s,run=r)=>workshopActions(s,run,m,true)[0][0];
 assert.equal(workshopActions({},null,null,true)[0][0],'start');
 assert.equal(first({phase:'open'}),'close');
 assert.equal(first({phase:'closed'},{stage:0,selfPaced:true}),'show');
 assert.equal(first({phase:'closed'}),'stage'); // Earlier workshops retain their two rounds.
 assert.equal(first({phase:'closed'},{stage:1}),'show');
 assert.equal(first({phase:'revealed',frame:0}),'teach');
 assert.equal(first({phase:'revealed',frame:0,teach:true}),'next');
 assert.equal(workshopActions({phase:'revealed',frame:0},{stage:0},modules.A8,true)[0][0],'revealNext');
});
test('Pilot settings are scoped and preview follows branching',()=>{
 assert.equal(pilotFields.A1,undefined);
 assert.equal(pilotFields.B9,undefined);
 assert.equal(defaults.beadMargin,undefined);
 assert.equal(defaults.beadTime,undefined);
 assert.equal(workshopActions({phase:'closed'},{stage:0},modules.B9,true)[0][0],'show');
 for(const [id,m] of Object.entries(modules)){
  for(let s=0;s<(m.stages||1);s++){
   const a=m.arms?.at(-1)||'All',x=previewInput(m,a,s);
   assert.ok(makePrompt(m,a,s,x.own,defaults,x.match)?.fields.length,id+' step '+s);
  }
 }
});
test('A1 releases all four neighbourhoods together on the first reveal',()=>{
 const m=modules.A1;
 assert.deepEqual(workshopActions({phase:'closed'},{stage:0},m,true),[['show','Show full map and results']]);
 for(const a of m.arms){
  const p=makePrompt(m,a,0,{},defaults);
  assert.equal(p.visual.points.length,20);
  assert.equal(new Set(p.visual.points.map(pt=>pt[3])).size,1);
 }
 const f=m.frames[0];
 assert.equal(f.showOnDashboard,true);
 assert.equal(f.visual.regions,true);
 assert.equal(f.visual.points.length,80);
 assert.deepEqual([0,1,2,3].map(j=>f.visual.points.filter(pt=>pt[2]&&pt[3]===j).length),[9,4,4,1]);
 assert.deepEqual(f.table.rows.at(-1),['Whole population','18 of 80','22.5%']);
});
test('Projection keeps result tables and charts while facilitator text stays on the dashboard',async()=>{
 const {projectorSummary,facilitatorNotes}=await import('../js/presentation.js');
 const s={total:1,note:'Descriptive classroom results. A difference is not guaranteed.',table:{head:['Group'],rows:[['A']]},bars:[['A',1,100]],clouds:[],extraTables:[{title:'Follow-up',head:['Change'],rows:[['Increased']]}]};
 assert.deepEqual(projectorSummary(s),{table:s.table,bars:s.bars,clouds:[],extraTables:s.extraTables});
 assert.deepEqual(facilitatorNotes(s),['First-round valid responses: 1.',s.note]);
 assert.deepEqual(facilitatorNotes({...s,total:0}),['First-round valid responses: 0.',s.note]);
 assert.deepEqual(facilitatorNotes({...s,total:null}),[s.note]);
});
