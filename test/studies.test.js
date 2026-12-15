import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,defaults,makePrompt} from '../js/modules.js';
import {mountStudy,studyExplanation} from '../js/study-charts.js';
import {renderVisual} from '../js/visuals.js';
import {SKIP} from '../js/core.js';
import {summarize} from '../js/results.js';
import {liveUpdate,phoneState} from '../js/live.js';
import {workshopActions} from '../js/presentation.js';

const studies=['A11','B15','B14','D2','C2'];
const prompt=(id,a='All')=>makePrompt(modules[id],a,0,{},defaults);
const chart=(id,i=0,value)=>{
 const v=modules[id].frames[i].visual;
 return renderVisual({...v,value:value??v.value});
};
test('Five one-vote studies have neutral titles, separate figures and explicit appraisal items',()=>{
 const ids=Object.keys(modules);
 assert.deepEqual(ids.filter(id=>modules[id].kind==='study'),studies);
 assert.deepEqual(ids.slice(-8),['B11','B15','B14','D1','D2','C1','C2','B6Final']);
 const appraisal={
  A11:{obs:[3],cc:[]},B14:{obs:[9,10],cc:[]},B15:{obs:[],cc:[10,11]},
  C2:{obs:[14],cc:[12]},D2:{obs:[7],cc:[]}
 };
 for(const id of studies){
  const m=modules[id],p=prompt(id,m.arms?.[0]);
  assert.equal(p.fields.length,1);
  assert.equal(p.visual.stage,0);
  assert.equal(p.questionTitle,m.questionTitle);
  assert.doesNotMatch(JSON.stringify(p),/bias|confounding|misclassification|NHLBI|Group [AB]|stage":1/i);
  assert.deepEqual(m.card.items,appraisal[id]);
  for(const [frame,f] of m.frames.entries()){
   assert.ok(f.showOnDashboard);
   const action=workshopActions({phase:'revealed',frame},{module:id,stage:0},m,true)[0];
   assert.deepEqual(action,frame+1<m.frames.length?['revealNext',m.advanceLabels[frame]]:['teach','Teaching takeaway']);
   assert.doesNotMatch(renderVisual(f.visual,{motion:false}),/study-animate|NaN|undefined/);
  }
 }
});
test('A11 reveals four additional doctors and a fixed 40% without a slider',()=>{
 const counts=html=>['met','missed','unknown'].map(c=>html.split('class="study-person '+c+'"').length-1);
 const initial=renderVisual(prompt('A11').visual),reveal=chart('A11');
 assert.match(prompt('A11').caption,/emailed all 40 doctors a link to a survey on physical activity/);
 assert.doesNotMatch(initial+prompt('A11').caption,/by phone/);
 assert.match(reveal,/After contacting the other 24 doctors by phone/);
 assert.deepEqual(counts(initial),[12,4,24]);
 assert.match(initial,/75%.*12 of 16 respondents met the target/);
 assert.deepEqual(counts(reveal),[16,24,0]);
 assert.deepEqual(counts(reveal.split('24 contacted by phone')[1]),[4,20,0]);
 assert.match(reveal,/40%.*16 of all 40 doctors met the target/);
 const frame=modules.A11.frames[0];
 assert.equal(frame.visual.value,undefined);
 assert.match(frame.text,/4 of the other 24.*75%.*40%.*nonresponse bias/);
 const old={visual:{...frame.visual,value:6},text:'Previous result'};
 assert.equal(renderVisual(old.visual),reveal);
 assert.equal(studyExplanation(old),frame.text);
 const root={querySelector:()=>({parentElement:{insertAdjacentHTML:()=>assert.fail('Unexpected A11 slider')}})};
 for(const f of [frame,old])mountStudy(root,f,assert.fail);
});
test('B14 reveals the baseline ratio before linking repeat visits to the same 80 diagnoses',()=>{
 const p=prompt('B14'),question=renderVisual(p.visual);
 assert.deepEqual(p.fields[0].options,['0.25','2.00','4.00','4.80']);
 assert.match(question,/year 10.*Smoked at baseline.*64 \/ 1,000.*Did not smoke at baseline.*16 \/ 1,000/);
 assert.doesNotMatch(question,/6\.4%|1\.6%|4\.00|quit|resumed|year [36]/i);
 assert.match(chart('B14'),/6\.4%.*1\.6%.*4\.00.*6\.4% ÷ 1\.6%/);
 assert.deepEqual(modules.B14.frames.map(f=>f.visual.value),[undefined,1,undefined]);
 for(const [i,n] of [200,300].entries()){
  const view=chart('B14',1,i);
  assert.ok(view.includes('Year '+(i+1)*3));
  assert.equal(view.split('1,000 smoke</span>').length-1,2);
  assert.equal(view.split('1,000 do not</span>').length-1,2);
  assert.ok(view.includes((1000-n)+' kept smoking')&&view.includes(n+' quit and '+n+' started or resumed'));
  assert.ok(view.includes((n/10)+'%')&&view.includes((2*n)+' of 2,000'));
 }
 const history=chart('B14',2);
 assert.match(history,/49 \/ 700.*7%.*15 \/ 300.*5%.*9 \/ 300.*3%.*7 \/ 700.*1%/);
 assert.match(history,/4\.00.*2,000 participants.*7\.00.*7% ÷ 1%.*1,400 participants/);
});
test('B15 keeps the statement identical and excludes skips and invalid answers from each denominator',()=>{
 const a=prompt('B15','A'),b=prompt('B15','B');
 assert.deepEqual({...a,caption:b.caption},b);
 assert.match(a.caption,/developed diarrhoea/);
 assert.match(b.caption,/remained well/);
 const room={packets:{},answers:{r_0:{}}},run={id:'r',assign:{a:'A',b:'B',c:'A',d:'B',e:'B'}};
 for(const [u,q] of Object.entries({a:'Yes',b:SKIP,c:'Cannot determine',d:'other',e:'No'})){
  room.packets[u]={r_0:prompt('B15',run.assign[u])};
  room.answers.r_0[u]=JSON.stringify(q===SKIP?SKIP:{q});
 }
 const summary=summarize(modules.B15,room,run);
 assert.equal(summary.total,3);
 assert.deepEqual(summary.table.rows.map(r=>r.slice(2)),[['1/2 · 50%','0/2 · 0%','1/2 · 50%'],['0/1 · 0%','1/1 · 100%','0/1 · 0%']]);
 assert.deepEqual(modules.B15.frames.map(f=>f.title),['Participant responses']);
 assert.equal(studyExplanation({visual:{name:'kiosk',stage:2},text:'Simulated study'}),modules.B15.frames[0].text);
 assert.doesNotMatch(JSON.stringify(modules.B15),/odds ratio|simulated study|show how coding changes/i);
});
// Ignore line breaks and emphasis inside a cell, but verify each group's calculation.
const compact=html=>html.replace(/<[^>]*>|&nbsp;|\s/g,'');
function checkCoffeeWeights(html){
 const text=compact(html);
 assert.doesNotMatch(html,/study-mix/);
 assert.doesNotMatch(text,/expectedcases|standardisednumberofpeople|25\/250/i);
 const headers='Observed cases / total (risk) Standard weight Weighted risk Coffee No coffee Coffee No coffee';
 assert.ok(text.includes(compact(headers)),headers);
 const rows=[...html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs)].map(([,row])=>
  [...row.matchAll(/<t[hd]\b[^>]*>(.*?)<\/t[hd]>/gs)].map(([,cell])=>compact(cell)));
 for(const [label,coffee,noCoffee,weight,contribution] of [
  ['Never','5/500(1%)','5/500(1%)','1,000/2,000=0.50','0.50×1%=0.5%'],
  ['Lighter','2/100(2%)','8/400(2%)','500/2,000=0.25','0.25×2%=0.5%'],
  ['Heavier','40/400(10%)','10/100(10%)','500/2,000=0.25','0.25×10%=2.5%'],
  ['Total','47/1,000(4.7%)','23/1,000(2.3%)','1.00','3.5%']
 ]){
  const row=rows.find(cells=>cells[0]?.startsWith(label));
  assert.deepEqual(row?.slice(1),[coffee,noCoffee,weight,contribution,contribution],label);
 }
 for(const calculation of [
  'Crude RR 4.7% ÷ 2.3% = 2.04',
  'Adjusted for smoking status 4.7% ÷ 2.3% = 2.04',
  'Adjusted for smoking intensity 3.5% ÷ 3.5% = 1.00'
 ])assert.ok(text.includes(compact(calculation)),calculation);
}
test('C2 applies pooled weights to the original coffee and no-coffee risks',()=>{
 assert.equal(modules.C2.frames.length,2);
 const initial=compact(renderVisual(prompt('C2').visual)),observed=chart('C2');
 assert.match(initial,/47\/1,000.*23\/1,000.*2\.04/);
 assert.match(prompt('C2').caption,/The analysis adjusted for smoking status\.$/);
 assert.doesNotMatch(initial,/intensity|3\.5%|1\.00/i);
 assert.match(observed,/study-mix/);
 assert.match(compact(observed),/40\/400.*10\/100.*10%/);
 assert.doesNotMatch(compact(observed),/3\.5%|1\.00/);
 checkCoffeeWeights(chart('C2',1));
});
test('D2 reveals no future event counts during voting',()=>{
 const factory=prompt('D2');
 assert.equal(factory.caption,'A factory introduced a new chemical to the manufacturing pathway. Researchers followed 10,000 newly exposed workers and 10,000 comparable unexposed workers. All attended the six-month assessment.');
 assert.equal(factory.fields[0].text,'Do these results rule out a difference in cancer risk?');
 assert.deepEqual(factory.fields[0].options,['Yes, every worker was assessed','Yes, the numbers of cases are equal','Need more information']);
 assert.doesNotMatch(renderVisual(factory.visual),/120|20 years/);
 for(const [i,[a,b]] of [[2,2],[12,12],[44,22],[120,60]].entries()){
  const html=chart('D2',0,i);
  assert.ok(html.includes('Exposed · '+a)&&html.includes('Unexposed · '+b));
  assert.ok(html.includes('>'+(a/b).toFixed(2)+'</strong>'));
 }
});

test('A 40-person rehearsal keeps private cues off the projector and all results off phones',async()=>{
 const sid='c'.repeat(24),key='biaslab.rehearsal.'+sid;
 const members=Object.fromEntries(Array.from({length:40},(_,i)=>['id'+i,{joined:true}]));
 let room={owner:'rehearsal-owner',members,state:{phase:'waiting',turn:'none'}};
 globalThis.localStorage={getItem:k=>k===key?JSON.stringify(room):null,setItem(k,v){if(k===key)room=JSON.parse(v);}};
 globalThis.sessionStorage={getItem:k=>k.includes('participant')?'id0':'1',setItem(){}};
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:true});
 async function tab(role){
  const nodes=new Map(),win={addEventListener(k,f){this[k]=f;}};
  function node(id){
   if(id==='qr')return null;
   if(!nodes.has(id))nodes.set(id,{isConnected:true,innerHTML:'',style:{},classList:{add(){}},
    querySelectorAll:()=>[],querySelector:()=>null,addEventListener(k,f){this[k]=f;},
    insertAdjacentHTML(_,html){this.innerHTML+=html;}});
   return nodes.get(id);
  }
  const doc={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  function focus(){
   globalThis.document=doc;globalThis.window=win;
   globalThis.location=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  }
  focus();
  await import('../js/app.js?studies='+role);
  await new Promise(done=>setImmediate(done));
  return {node,focus,refresh(){focus();win.storage();},html:()=>node(role==='presenter'?'controls':'app').innerHTML};
 }
 const host=await tab('presenter'),projector=await tab('projector'),phone=await tab('participant');
 async function click(id){
  host.focus();
  assert.ok(host.html().includes('id="'+id+'"'),id);
  const button=host.node(id);
  await button.click({currentTarget:button});
  assert.notEqual(host.node('status').className,'notice',host.node('status').textContent);
  projector.refresh();phone.refresh();
 }
 // A2 first releases the aggregate vote, then the presenter reveals selection.
 for(const [yes,no] of [[30,9],[40,0],[0,0]]){
  room={owner:'rehearsal-owner',members,state:{phase:'waiting',turn:'none'}};
  host.refresh();
  host.node('module').onchange({target:{value:'A2'}});
  await click('start');
  const {turn}=room.state;
  assert.match(host.html(),/Close voting and show results/);
  assert.doesNotMatch(host.html()+projector.html(),/Audience results|workshop-sample/);
  (room.answers??={})[turn]=Object.fromEntries(Object.keys(members).map((uid,i)=>
   [uid,JSON.stringify(i<yes?{q:'Yes'}:i<yes+no?{q:'No'}:SKIP)]));
  await click('close');
  assert.equal(room.exports[room.run.id].summary.total,yes+no);
  assert.equal(phoneState(room.state).votes,undefined);
  assert.match(host.html(),/Reveal infographic/);
  for(const pane of [host,projector]){
   assert.match(pane.html(),/Audience results.*Do you think attending a workshop is a useful way to learn how to conduct a systematic review\?/);
   assert.doesNotMatch(pane.html(),/Who was available|workshop-sample|Views unknown|NaN/);
   if(!yes)assert.match(pane.html(),/No responses to show/);
   else if(no)assert.match(pane.html(),/Yes.*30 \(76\.9%\).*No.*9 \(23\.1%\).*39 responses/);
   else assert.match(pane.html(),/Yes.*40 \(100%\).*No.*0 \(0%\)/);
  }
  assert.doesNotMatch(phone.html(),/Audience results|workshop-sample/);
  await click('show');
  for(const pane of [host,projector]){
   assert.match(pane.html(),/Who was available to answer\?.*workshop-sample.*Our sample/s);
   assert.doesNotMatch(pane.html(),/ws-results|<details open><summary>Audience aggregates/);
  }
  assert.doesNotMatch(phone.html(),/Audience results|workshop-sample/);
 }
 assert.match(host.html(),/Volunteer bias can arise/);
 assert.doesNotMatch(projector.html()+phone.html(),/Volunteer bias can arise/);
 for(const id of studies){
  if(id==='A11'){
   await click('next');
   assert.equal(room.run.module,'A11');
   assert.match(host.html(),/Nonresponse bias arises/);
   assert.doesNotMatch(projector.html()+phone.html(),/Nonresponse bias arises/);
  }else{
   host.focus();
   host.node('module').onchange({target:{value:id}});
   await click('start');
  }
  const {state:{turn,poll},run,packets}=room,m=modules[id];
  assert.ok(phone.html().includes(m.questionTitle));
  assert.equal(poll,id==='B15'?undefined:id);
  if(id==='B15'){
   assert.equal(Object.values(run.assign).filter(a=>a==='A').length,20);
   assert.doesNotMatch(projector.html(),/diarrhoea|well|kiosk|Group [AB]/i);
  }else assert.ok(projector.html().includes(m.questionTitle));
  const votes={};
  for(const [i,uid] of Object.keys(members).entries()){
   const f=packets[uid][turn].fields[0];
   votes[uid]=JSON.stringify({q:f.options[i%f.options.length]});
  }
  (room.answers??={})[turn]=votes;
  await click('close');
  for(const [i,f] of m.frames.entries()){
   await click(i?'revealNext':'show');
   assert.equal(room.exports[run.id].summary.total,40);
   assert.equal(room.state.frame,i);
   assert.equal(phoneState(room.state).result,undefined);
   assert.match(phone.html(),/Please look at the projector/);
   for(const pane of [host,projector]){
    assert.ok(pane.html().includes(f.title),id+' · '+f.title);
    if(id==='B15'){
     const html=pane.html();
     assert.equal((html.match(/<table\b/g)||[]).length,1);
     const [responses,note]=html.split('</table>');
     assert.match(responses,/Participant responses.*<table.*Cannot determine.*Developed diarrhoea.*Remained well/s);
     assert.match(note,/Cannot determine/i);
     assert.match(note,/differential exposure misclassification/i);
     for(const row of room.exports[run.id].summary.table.rows){
      assert.ok(responses.includes(row.slice(1).map(v=>'<td>'+v+'</td>').join('')));
     }
     assert.doesNotMatch(html,/Audience votes|id="revealNext"|simulated study|odds ratio/i);
    }else assert.match(pane.html(),/Audience votes/);
    if(id==='A11')assert.match(pane.html(),/16 of all 40 doctors met the target.*Only 4 of the other 24/s);
    if(id==='C2'&&i===1)checkCoffeeWeights(pane.html());
   }
   if(f.visual.value!==undefined){
    const path='state/result/frame/visual/value';
    assert.deepEqual(liveUpdate({[path]:0}),{'control/projection/result/frame/visual/value':0});
    room.state.result.frame.visual.value=0;
    projector.refresh();
    assert.ok(projector.html().includes(chart(id,i,0)));
    const explanation=studyExplanation(room.state.result.frame);
    assert.notEqual(explanation,f.text);
    assert.ok(projector.html().includes(explanation));
    assert.deepEqual(room.answers[turn],votes);
   }
  }
  await click('teach');
  assert.match(projector.html(),/Researcher → Reviewer/);
  assert.match(phone.html(),/Please look at the projector/);
 }

 // B1 keeps the cues private until the two versions are compared on one clock.
 host.focus();
 host.node('module').onchange({target:{value:'B1'}});
 await click('start');
 const {state:{turn},run,packets}=room;
 for(const [uid,arm] of Object.entries(run.assign)){
  assert.deepEqual(packets[uid][turn].visual,{kind:'cars',showStar:arm==='B'});
 }
 assert.equal(phone.node('visual').innerHTML,renderVisual(packets.id0[turn].visual));
 assert.doesNotMatch(projector.html(),/bumped into|smashed into|#ffb12f|data-version/);
 const speeds=Object.fromEntries(Object.keys(members).map((uid,i)=>[uid,JSON.stringify({q:30+i})]));
 (room.answers??={})[turn]=speeds;
 await click('close');
 assert.doesNotMatch(host.html()+projector.html(),/data-version|#ffb12f/);
 function compareCars(motion){
  const visual=room.state.result.frame.visual;
  assert.equal(visual.kind,'collisionPair');
  const pair=renderVisual(visual,{motion});
  assert.equal((pair.match(/<svg\b/g)||[]).length,1);
  assert.match(pair,/Group A .*“bumped into”.*Group B .*“smashed into”/s);
  const [a,b]=pair.split('data-version="B"');
  assert.match(a,/data-version="A"/);
  assert.match(a,/>30<\/text>/);
  assert.match(b,/>60<\/text>/);
  assert.doesNotMatch(a,/#ffb12f/);
  assert.match(b,/fill="#ffb12f"/);
  if(motion)assert.equal((pair.match(/type="translate"/g)||[]).length,6);
  else assert.doesNotMatch(pair,/<animate/);
  for(const pane of [host,projector])assert.ok(pane.html().includes(pair));
  assert.match(phone.html(),/Please look at the projector/);
  assert.equal(phoneState(room.state).result,undefined);
  assert.equal(room.exports[run.id].summary.total,40);
  assert.deepEqual(room.answers[turn],speeds);
 }
 await click('show');
 compareCars(false); // Reduced motion starts at impact.
 await click('teach');
 globalThis.matchMedia=()=>({matches:false});
 await click('back');
 compareCars(true);
 await click('replayCars');
 const revision=room.state.result.frame.visual.revision;
 await click('replayCars');
 assert.ok(room.state.result.frame.visual.revision>revision);
 compareCars(true);
 await click('freezeCars');
 compareCars(false);
 await click('teach');
 await click('back');
 compareCars(false);
 globalThis.matchMedia=()=>({matches:true});
 await click('replayCars');
 compareCars(true);
});
