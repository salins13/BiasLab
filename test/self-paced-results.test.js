import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {roundData,quizCounts,summarize,quizFrame,simulateChallenge} from '../js/results.js';

const m=modules.A7, [first,second,third]=m.key;
const wrong=makePrompt(m,'All',0,[],defaults).fields[0].options.find(q=>q!==first);
const choice=(level,q)=>JSON.stringify({level,q});
const skip=level=>JSON.stringify({level,skip:true});
function setup(ids){
 const run={module:'A7',selfPaced:true,id:'quiz',stage:0,opts:defaults,assign:{}};
 const room={packets:{},answers:{quiz_progress:{},quiz_0:{}}};
 for(const uid of ids){
  run.assign[uid]='All';
  room.packets[uid]={quiz_0:makePrompt(m,'All',0,[],defaults)};
 }
 return {run,room};
}

test('A7 counts each participant independently, including a first answer pending at close',()=>{
 const {run,room}=setup(['done','quit','partial','pending','skip','idle','noPacket']);
 delete room.packets.noPacket;
 room.packets.outsider=room.packets.done;
 room.answers.quiz_progress={done:[first,second],quit:[wrong],partial:[first],outsider:[first,second],noPacket:[first,second]};
 room.answers.quiz_0={done:choice(3,third),quit:skip(2),pending:choice(1,wrong),skip:skip(1),
  outsider:choice(3,third),noPacket:choice(3,third)};
 assert.deepEqual(quizCounts(room,run),{inProgress:2,finished:1,stopped:2});
 assert.deepEqual(roundData(room,run,0),{done:{q:first},quit:{q:wrong},partial:{q:first},pending:{q:wrong},skip:SKIP});
 assert.deepEqual(roundData(room,run,1),{done:{q:second},quit:SKIP});
 assert.deepEqual(roundData(room,run,2),{done:{q:third}});
 const summary=summarize(m,room,run);
 assert.equal(summary.total,4);
 assert.deepEqual(summary.table.rows.map(row=>row[1]),['2/4 · 50%','1/3 · 33.3%','1/1 · 100%']);
 const reveal=quizFrame(m.frames[1],summary,1);
 assert.equal(reveal.table.rows[0][1],'1/1 · 100%');
 assert.doesNotMatch(JSON.stringify(reveal),/score|explanation|outsider|noPacket|Odds ratio|25% lower|Modified Poisson/);
 // Acknowledgement moves the choice to history without changing its contribution.
 room.answers.quiz_progress.pending=[wrong];
 delete room.answers.quiz_0.pending;
 assert.deepEqual(summarize(m,room,run),summary);
});

test('A7 distinguishes a pending Level 2 answer, a Level 3 skip and an out-of-order Level 3 claim',()=>{
 const {run,room}=setup(['middle','end','bad']);
 room.answers.quiz_progress={middle:[first],end:[first,second]};
 room.answers.quiz_0={middle:choice(2,second),end:skip(3),bad:choice(3,third)};
 assert.deepEqual(quizCounts(room,run),{inProgress:1,finished:0,stopped:1});
 assert.deepEqual(roundData(room,run,1),{middle:{q:second},end:{q:second}});
 assert.deepEqual(roundData(room,run,2),{end:SKIP});
 const summary=summarize(m,room,run);
 assert.equal(summary.total,2);
 assert.equal(summary.accuracyGap,null);
});

test('A7 rehearsal produces a repeatable mix of full attempts and stops without opening later rounds',()=>{
 const ids=Array.from({length:90},(_,i)=>'mock_'+i);
 const {room,run}=setup(ids);
 function simulate(mode){
  const changes=simulateChallenge(run,ids,mode);
  assert.deepEqual(simulateChallenge(run,ids,mode),changes);
  room.answers={quiz_0:{},quiz_progress:{}};
  for(const [path,value] of Object.entries(changes)){
   const [root,key,uid]=path.split('/');
   assert.equal(root,'answers');
   assert.ok(ids.includes(uid));
   room.answers[key][uid]=value;
  }
  const counts=quizCounts(room,run);
  assert.equal(counts.inProgress,0);
  assert.ok(counts.finished>0&&counts.stopped>0);
  assert.equal(counts.finished+counts.stopped,Object.keys(room.answers.quiz_0).length);
  assert.equal(counts.finished,Object.values(roundData(room,run,2)).filter(v=>v!==SKIP).length);
  return summarize(m,room,run,true).total;
 }
 const neutral=simulate('neutral');
 assert.ok(simulate('sparse')<neutral);
});
