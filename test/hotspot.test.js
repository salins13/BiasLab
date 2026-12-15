import test from 'node:test';
import assert from 'node:assert/strict';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {renderVisual} from '../js/visuals.js';

const ask=(id,a,s=0,own={})=>makePrompt(modules[id],a,s,own,defaults);
const circles=svg=>svg.match(/<circle data-case="week" [^>]*\/>/g);
test('All readers see one set of current cases, then only the target ward’s historical fill varies by group',()=>{
 const a=ask('B10','A'),b=ask('B10','B');
 assert.deepEqual(a,b);
 assert.ok(!('lastYear' in a.visual));
 const first=renderVisual(a.visual);
 assert.equal(circles(first).length,88);
 assert.equal(new Set(a.visual.dots.map(p=>p.join(','))).size,88);
 assert.match(first,/88 dots across ten wards\. The outlined central ward has ten dots/);
 assert.ok(circles(first).every(c=>c.includes('r="4.15"')));
 assert.equal(first.match(/data-ward="/g).length,10);
 assert.doesNotMatch(first,/Three dots are inside/);
 assert.ok(!first.includes('Last year'));
 const maps=['A','B'].map(group=>ask('B10',group,1,{0:{q:'No'}}));
 const [high,low]=maps;
 assert.deepEqual(high.fields,a.fields);
 assert.deepEqual(low.fields,a.fields);
 assert.equal(high.caption,low.caption);
 assert.equal(a.caption,'Each dot shows one new dengue case reported this week in Kadalpuram. Look at the ward with the dark outline.');
 assert.equal(high.caption,a.caption);
 assert.equal(a.captionStrong,undefined);
 assert.equal(high.captionStrong,'The colours show last year’s total cases in each ward.');
 assert.equal(low.captionStrong,high.captionStrong);
 assert.deepEqual(high.visual.dots,a.visual.dots);
 assert.deepEqual(low.visual.dots,a.visual.dots);
 assert.equal(high.visual.lastYear.length,10);
 assert.equal(high.visual.lastYear.filter((v,i)=>v!==low.visual.lastYear[i]).length,1);
 assert.ok(high.visual.lastYear[5]>low.visual.lastYear[5]);
 for(const map of maps){
  const v=renderVisual(map.visual);
  assert.deepEqual(circles(v),circles(first));
  assert.match(v,/Last year’s total cases per ward/);
  assert.doesNotMatch(v,/<table|[0-9]+ residents|correct|classification/i);
  assert.doesNotMatch(map.fields[0].text+map.caption,/\d|at least|or more|threshold|cutoff/i);
 }
 assert.equal(a.fields[0].text,'Looking only at the distribution of this week’s dengue cases, do you see unusual clustering within the outlined ward?');
 assert.doesNotMatch(a.caption+high.caption+a.fields[0].text,/observer expectancy bias/i);
 assert.match(modules.B10.frames[0].text,/observer expectancy bias/i);
 assert.deepEqual(a.fields[0].options,['Yes','No']);
 const reveal=renderVisual(modules.B10.frames[0].visual);
 assert.equal(reveal.match(/<svg /g).length,2);
 assert.deepEqual(circles(reveal),[...circles(first),...circles(first)]);
 assert.match(reveal,/Higher total last year/);
 assert.match(reveal,/Lower total last year/);
 assert.doesNotMatch(reveal,/hotspot present|no hotspot|<table|correct/i);
});
test('The follow-up meal history changes only whether the student ate chicken biryani',()=>{
 const a=ask('B11','A'),b=ask('B11','B');
 assert.deepEqual(a,b);
 assert.match(a.caption,/three or more loose stools within 24 hours/);
 assert.match(a.caption,/two loose stools and vomited once/);
 assert.doesNotMatch(a.caption,/biryani|counter|exposure/i);
 const [yes,no]=['A','B'].map(g=>ask('B11',g,1,{0:{q:'No'}}));
 assert.match(yes.caption,/follow-up interview revealed that the student had eaten chicken biryani/);
 assert.match(no.caption,/the student had not eaten chicken biryani/);
 for(const followup of [yes,no])assert.doesNotMatch(followup.caption,/loose stools|vomited|24 hours/);
 assert.deepEqual({...no,caption:no.caption.replace('had not eaten','had eaten')},yes);
 assert.match(modules.B11.frames[0].text,/No in both rounds/);
});
test('Only participants with a first response progress to the second question',()=>{
 for(const id of ['B10','B11'])for(const g of ['A','B']){
  assert.equal(ask(id,g,1),null);
  assert.equal(ask(id,g,1,{0:SKIP}),null);
  const {preselected:yes,...afterYes}=ask(id,g,1,{0:{q:'Yes'}});
  const {preselected:no,...afterNo}=ask(id,g,1,{0:{q:'No'}});
  assert.deepEqual(afterYes,afterNo);
  if(id==='B10'){
   assert.equal(ask(id,g).preselected,undefined);
   assert.equal(ask(id,g).selectionHint,undefined);
   assert.equal(afterYes.selectionHint,'You may change the previous selection.');
   assert.equal(yes,'Yes');
   assert.equal(no,'No');
   assert.deepEqual(afterYes.fields[0].options,['Yes','No']);
   assert.equal(ask(id,g,1,{0:{}}).preselected,undefined);
  }else{
   assert.equal(yes,undefined);
   assert.equal(no,undefined);
  }
  assert.ok(modules[id].frames[0].showOnDashboard);
 }
});
