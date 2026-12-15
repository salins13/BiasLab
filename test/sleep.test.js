import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {summarize,simulateFollowup,roundData,followupCounts} from '../js/results.js';
import {workshopActions} from '../js/presentation.js';
import {sleepFrame} from '../js/sleep.js';

const m=modules.D1;
const [short,medium,long,unknown]=['Less than 15 minutes','15–30 minutes','More than 30 minutes','Cannot remember'];
const prompt=(stage,answer)=>makePrompt(m,'All',stage,{0:answer},defaults);
const first=(q,latency)=>({q,latency});

function report(rows,{stage=1}={}){
 const room={answers:{d_0:{},d_1:{}},packets:{}};
 const run={id:'d',module:'D1',stage,assign:{}};
 rows.forEach(([answer,reason],i)=>{
  const id='p'+i;
  run.assign[id]='All';
  room.packets[id]={d_0:prompt(0)};
  room.answers.d_0[id]=JSON.stringify(answer);
  if(reason===undefined)return;
  // Include stale packets to check eligibility independently of prompt delivery.
  const follow=prompt(1,first('Yes',short));
  room.packets[id].d_1=follow;
  room.answers.d_1[id]=JSON.stringify(reason===SKIP?SKIP:{q:follow.fields[0].options[reason]});
 });
 return summarize(m,room,run);
}

test('D1 invites only people who used their phone, even if they forgot the time to sleep',()=>{
 const fields=prompt(0).fields;
 assert.deepEqual(fields.map(f=>[f.key,f.options]),[['q',['Yes','No']],['latency',[short,medium,long,unknown]]]);
 for(const answer of [first('No',long),SKIP,undefined])assert.equal(prompt(1,answer),null);
 const follow=prompt(1,first('Yes',unknown));
 assert.equal(follow.fields.length,1);
 assert.equal(follow.fields[0].options.length,4);
 assert.match(follow.fields[0].text,/phone/i);
});

test('D1 shows two sleep-time categories with separate percentages for each phone-use group',()=>{
 const r=report([[first('Yes',medium)],[first('Yes',short)],[first('Yes',long)],[first('Yes',unknown)],
  [first('No',medium)],[first('No',long)],[first('No',unknown)],
  [SKIP],[first('Yes','invalid')]],{stage:0});
 assert.deepEqual(r.table.rows,[['Yes','2 (66.7%)','1 (33.3%)'],['No','1 (50%)','1 (50%)']]);
 assert.deepEqual(report([[first('Yes',unknown)],[first('No',short)]]).table.rows,
  [['Yes','—','—'],['No','1 (100%)','0 (0%)']]);
 assert.ok(!r.extraTables?.length);
});

test('D1 timing uses only linked follow-ups from phone users who took over 30 minutes',()=>{
 const users=[0,0,1,2,3].map(reason=>[first('Yes',long),reason]);
 const baseline=report(users);
 const percentages=r=>r.extraTables[0].rows.map(row=>row[1]);
 assert.deepEqual(percentages(baseline),['2 (40%)','1 (20%)','2 (40%)']);
 const others=[[first('No',long),1],[SKIP,1],[first('Yes',long),SKIP],
  [first('Yes',long)],[first('Yes',unknown),0],[first('Yes',medium),0],[first('Yes',short),1]];
 const mixed=report([...users,...others]);
 assert.deepEqual(percentages(mixed),percentages(baseline));
 assert.deepEqual(mixed.table.rows,[['Yes','2 (22.2%)','7 (77.8%)'],['No','0 (0%)','1 (100%)']]);
 assert.ok(!report(others).extraTables?.length);
 assert.ok(!report(users,{stage:0}).extraTables?.length);
});

test('D1 shows small live counts, distinguishing a zero count from an empty group',()=>{
 const row=(q,latency,n)=>Array.from({length:n},()=>[first(q,latency)]);
 const small=report(row('Yes',medium,1));
 assert.equal(small.total,1);
 assert.deepEqual(small.table.groupSizes,[1,0]);
 assert.deepEqual(small.table.rows,[['Yes','1 (100%)','0 (0%)'],['No','—','—']]);
 assert.equal(sleepFrame(m.frames[1],1,small).table,undefined);
 const r=report([...row('Yes',medium,4),...row('Yes',long,2),
  ...row('No',medium,3),...row('No',long,3)]);
 assert.deepEqual(r.table.rows,[['Yes','4 (66.7%)','2 (33.3%)'],['No','3 (50%)','3 (50%)']]);
});

test('D1 projects timing counts even when just one person completes the follow-up',()=>{
 const group=[0,1,2].map(reason=>[first('Yes',long),reason]);
 const single=sleepFrame(m.frames[1],1,report([group[0]]));
 assert.match(single.caption,/One phone user/);
 assert.deepEqual(single.table.rows.map(row=>row[1]),['1 (100%)','0 (0%)','0 (0%)']);
 const early=Array.from({length:3},()=>[first('Yes',short),0]);
 const small=report([...early,...group]);
 assert.deepEqual(small.extraTables[0].rows.map(row=>row[1]),Array(3).fill('1 (33.3%)'));
 const full=report([...early,...group,...group,...group]);
 assert.deepEqual(full.extraTables[0].rows.map(row=>row[1]),Array(3).fill('3 (33.3%)'));
});

test('D1 goes directly to the follow-up and then reveals association before timing',()=>{
 const actions=(stage,state)=>workshopActions(state,{stage},m,true).map(([id])=>id);
 assert.deepEqual(actions(0,{phase:'closed'}),['stage']);
 assert.equal(actions(1,{phase:'closed'})[0],'show');
 assert.equal(actions(1,{phase:'revealed',frame:0})[0],'revealNext');
 assert.equal(actions(1,{phase:'revealed',frame:1})[0],'teach');
});

test('D1 rehearses both questions in one action for a 40-person room',()=>{
 const ids=Array.from({length:40},(_,i)=>'mock_'+i);
 const run={id:'d',module:'D1',stage:0,selfPaced:true,opts:defaults,assign:Object.fromEntries(ids.map(uid=>[uid,'All']))};
 const room={answers:{d_0:{},d_progress:{}},packets:Object.fromEntries(ids.map(uid=>[uid,{d_0:prompt(0)}]))};
 for(const [path,value] of Object.entries(simulateFollowup(run,ids,room,'neutral'))){
  const [,key,uid]=path.split('/');
  room.answers[key][uid]=value;
 }
 const initial=roundData(room,run,0),timing=roundData(room,run,1);
 const users=Object.keys(initial).filter(uid=>initial[uid].q==='Yes');
 assert.ok(users.length>0&&users.length<Object.keys(initial).length);
 assert.deepEqual(Object.keys(timing),users);
 assert.equal(followupCounts(room,run).pending,0);
 const eligible=users.filter(uid=>initial[uid].latency===long&&timing[uid]!==SKIP);
 assert.ok(eligible.length>0&&eligible.length<users.length);
 const report=summarize(m,room,run);
 assert.ok(report.extraTables[0].title.includes(eligible.length===1?'One phone user':'Among the '+eligible.length+' phone users'));
});
