import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP,valid} from '../js/core.js';
import {modules,defaults,makePrompt,quizFeedback,quizPoints,quizReview} from '../js/modules.js';
import {summarize,quizFrame} from '../js/results.js';
import {previewInput,projectorSummary} from '../js/presentation.js';
const m=modules.A7;
const prompt=(level,own)=>makePrompt(m,'All',level,own,defaults);
test('A7 opens with the absolute risk difference and explains it privately',()=>{
 const p=prompt(0,{});
 assert.match(p.caption,/20% of students in Block A and 15% in Block B/);
 assert.match(p.fields[0].text,/risk difference \(Block A − Block B\)/);
 assert.equal(m.key[0],'5 percentage points');
 for(const q of p.fields[0].options){
  const next=prompt(1,[{q}]);
  assert.equal(next.quiz.score,q==='5 percentage points'?4:1);
  const review=quizReview(next,SKIP);
  assert.match(review.items[0].explanation,/20% − 15% = 5 percentage points/);
 }
});
test('A7 keeps the first answer separate from the later decision',()=>{
 const p=prompt(0,{});
 assert.equal(p.quiz.score,3);
 assert.deepEqual(p.fields.map(x=>x.key),['q']);
 assert.equal(p.quiz.previous,undefined);
 assert.equal(prompt(1,{}),null);
 assert.equal(prompt(1,[SKIP]),null);
 for(let i=0;i<3;i++){
  const demo=prompt(i,previewInput(m,'All',i).own);
  assert.equal(demo.quiz.level,i+1);
  assert.equal(demo.quiz.score,3+i);
 }
});
test('A7 awards one point or deducts two per response and keeps the score on either exit',()=>{
 for(let mask=0;mask<8;mask++){
  const own=[];
  let score=3;
  for(let i=0;i<3;i++){
   const p=prompt(i,own);
   assert.equal(p.quiz.score,score);
   if(i){
    const stop=quizFeedback(p,SKIP);
    const review=quizReview(p,SKIP);
    assert.equal(review.score,score);
    assert.deepEqual(review.items.map(item=>item.answer),own.map(item=>item.q));
    assert.ok(stop.includes('You kept '+quizPoints(score)+'.'));
    assert.ok(stop.includes(p.quiz.previous.explanation));
    if(i===1)assert.equal(prompt(2,[...own,SKIP]),null);
   }
   const correct=Boolean(mask&(1<<i));
   const answer={q:correct?m.key[i]:p.fields[0].options.find(v=>v!==m.key[i])};
   assert.ok(valid(p,answer));
   own.push(answer);
   score+=correct?1:-2;
   const feedback=quizFeedback(p,answer);
   assert.ok(feedback.startsWith(correct?'Correct!':'Incorrect.'));
   assert.ok(feedback.includes(quizPoints(score)+'.'));
   assert.ok(score>=-3&&score<=6);
   if(i===2)assert.equal(quizReview(p,answer).score,score);
  }
 }
});
test('A7 presents first-question accuracy by completion without individual points',()=>{
 const run={id:'quiz',module:'A7',stage:2},room={packets:{},answers:{quiz_0:{},quiz_1:{},quiz_2:{}}};
 const answers={a:['5 percentage points','Risk difference','Multinomial logistic regression'],b:['25 percentage points',SKIP],c:['5 percentage points','Odds ratio',SKIP],d:[SKIP]};
 for(const [u,choices] of Object.entries(answers)){
  room.packets[u]={};
  const own=[];
  for(const [i,q] of choices.entries()){
   const turn='quiz_'+i;
   room.packets[u][turn]=prompt(i,own);
   const response=q===SKIP?SKIP:{q};
   own.push(response);
   room.answers[turn][u]=JSON.stringify(response);
  }
 }
 const summary=summarize(m,room,run,true);
 const view=projectorSummary(summary);
 const first=quizFrame(m.frames[0],summary,0),last=quizFrame(m.frames[1],summary,1);
 assert.deepEqual(first.table.rows,[view.table.rows[2]]);
 assert.equal(last.table.rows.length,3);
 assert.match(last.text,/33.3 percentage points higher/);
 assert.deepEqual(view.table.rows.map(r=>r[1]),['2/3 · 66.7%','1/2 · 50%','1/1 · 100%']);
 assert.doesNotMatch(JSON.stringify(view),/points|feedback|explanation/);
});
