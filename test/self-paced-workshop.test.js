import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay, setImmediate as flush} from 'node:timers/promises';
import {modules} from '../js/modules.js';
import {hotspotMap,renderHotspot} from '../js/hotspot.js';
import {firstUse,sleepTimes} from '../js/sleep.js';

const sid='7'.repeat(24),roomKey='biaslab.rehearsal.'+sid;
let serial=0;

async function startWorkshop(t,exercise,users){
 let saved=JSON.stringify({owner:'rehearsal-owner',state:{phase:'waiting',turn:'none'},
  members:Object.fromEntries(users.map(id=>[id,{joined:true}]))});
 const room=()=>JSON.parse(saved);
 const sessions=new Map();
 const globals=['document','window','matchMedia','history','localStorage','sessionStorage','location','FormData'];
 const previous=new Map(globals.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 t.after(()=>{
  for(const [key,descriptor] of previous){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key];
  }
 });
 globalThis.history={replaceState(){}};
 globalThis.matchMedia=()=>({matches:true});
 globalThis.localStorage={getItem:k=>k===roomKey?saved:null,setItem(k,v){assert.equal(k,roomKey);saved=v;}};
 globalThis.FormData=class {
  constructor(form){this.form=form;}
  get(key){return this.form[key];}
 };

 // Each tab shares the rehearsal room but has its own document and session.
 async function tab(role,uid=role){
  const nodes=new Map(),win={addEventListener(event,handler){this[event]=handler;}};
  if(!sessions.has(uid))sessions.set(uid,new Map([['biaslab.participant.'+sid,uid],['biaslab.consent.'+sid,'1']]));
  const store=sessions.get(uid);
  function node(id){
   if(id==='qr')return null;
   if(!nodes.has(id))nodes.set(id,{innerHTML:'',isConnected:true,classList:{add(){}},
    insertAdjacentHTML(_,s){this.innerHTML+=s;},addEventListener(event,handler){this[event]=handler;},
    querySelectorAll(){return [];},querySelector(){return null;}});
   return nodes.get(id);
  }
  const doc={getElementById:node,body:node('body'),querySelector:q=>node(q.slice(1))};
  function focus(){
   globalThis.window=win;
   globalThis.document=doc;
   globalThis.sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
   globalThis.location=new URL('http://localhost/?mode=local&room='+sid+'&role='+role);
  }
  focus();
  await import('../js/app.js?selfPacedWorkshop='+ ++serial);
  await flush();
  const screen=()=>node(role==='presenter'?'controls':'app').innerHTML;
  const ok=()=>assert.notEqual(node('status').className,'notice',node('status').textContent);
  return {screen,node,refresh(){focus();win.storage();ok();},
   select(id){focus();node('module').onchange({target:{value:id}});ok();},
   async click(id){
    focus();
    const html=id==='pass'?node('fields').innerHTML:screen();
    assert.ok(html.includes('id="'+id+'"'),uid+' should have '+id+' on screen');
    await node(id).click({currentTarget:node(id)});
    ok();
   },
   async answer(q,extra={}){
    focus();
    assert.match(screen(),/id="fields"/);
    const target={q,...extra};
    for(const value of Object.values(target))assert.ok(node('fields').innerHTML.includes('value="'+value+'"'),uid+' should be offered '+value);
    await node('answerForm').onsubmit({target,preventDefault(){}});
    ok();
   }
  };
 }
 const host=await tab('presenter'),projector=await tab('projector');
 host.select(exercise);
 await host.click('start');
 const run=room().run.id,turn=room().state.turn;
 const phones=[]; // Load sequentially since tabs switch the global document.
 for(const uid of users)phones.push(await tab('participant',uid));

 // Deliver cross-tab storage events and let the presenter's automatic sync
 // settle. The presenter never advances the question here.
 async function sync(){
  host.refresh();
  await delay(90);
  for(const page of [...phones,projector])page.refresh();
  assert.equal(room().state.phase,'open');
  assert.equal(room().state.turn,turn);
  assert.equal(room().run.id,run);
  assert.doesNotMatch(host.screen(),/id="stage"/);
  assert.doesNotMatch(projector.screen(),/Your score is|Final score|Your answer was|Level [12] result|percentage points|<table/);
 }
 await sync();
 return {host,projector,phones,run,room,sync,tab};
}

test('A7 participants progress independently after one start, including reload, stop and skip',async t=>{
 const users=['finisher','stopped','skipped'];
 const {host,projector,phones,run,room,sync,tab}=await startWorkshop(t,'A7',users);
 const [,stopped,skipped]=phones;
 for(const phone of phones)assert.match(phone.screen(),/Level 1 of 3/);
 await phones[0].answer(modules.A7.key[0]);
 await sync();
 assert.match(phones[0].screen(),/Your score is 4 points/);
 assert.match(stopped.screen(),/Level 1 of 3/);
 await phones[0].click('quizNext');
 assert.match(phones[0].screen(),/Level 2 of 3/);
 await stopped.answer('Risk difference');
 await skipped.click('pass');
 await sync();
 assert.equal(host.node('stats').textContent,'3 joined · 2 in progress · 0 finished · 1 stopped or skipped');
 assert.match(stopped.screen(),/Your score is 1 point\./);
 assert.match(stopped.screen(),/A wrong answer costs 2 points/);
 assert.match(stopped.screen(),/If you answer correctly.*2 points.*If you answer incorrectly.*−1 point</s);
 assert.match(phones[0].screen(),/Correct \+1.*Incorrect −2/);
 assert.match(skipped.screen(),/Final score · 3 points.*0 of 3 answered/);
 assert.match(phones[0].screen(),/Level 2 of 3/);

 assert.match(phones[0].node('fields').innerHTML,/0\.75.*0\.55.*1\.02/);
 await phones[0].answer(modules.A7.key[1]);
 await sync();
 assert.match(phones[0].screen(),/Your score is 5 points/);
 phones[0]=await tab('participant',users[0]);
 assert.match(phones[0].screen(),/Continue to Level 3/);
 await phones[0].click('quizNext');
 assert.match(phones[0].screen(),/Level 3 of 3/);
 await stopped.click('quizStop');
 await sync();
 assert.match(stopped.screen(),/Final score · 1 point.*1 of 3 answered/);
 assert.match(stopped.screen(),/Incorrect \(−2\)/);
 assert.match(stopped.screen(),/Your answer was Risk difference.*case-control/s);
 assert.doesNotMatch(stopped.screen(),/quizNext|25% lower|Modified Poisson/);
 await phones[0].answer(modules.A7.key[2]);
 await sync();
 assert.equal(host.node('stats').textContent,'3 joined · 0 in progress · 1 finished · 2 stopped or skipped');
 assert.match(phones[0].screen(),/Final score · 6 points.*3 of 3 answered/);
 assert.match(phones[0].screen(),/Your answer was Odds ratio.*25% lower.*Modified Poisson/s);
 assert.doesNotMatch(phones[0].screen(),/Your answer was Risk difference/);
 assert.match(stopped.screen(),/Final score · 1 point</);

 await host.click('close');
 assert.doesNotMatch(host.screen(),/id="stage"/);
 await host.click('show');
 projector.refresh();
 assert.match(projector.screen(),/Final completers/);
 assert.doesNotMatch(projector.screen(),/All initial respondents/);
 await host.click('revealNext');
 projector.refresh();
 assert.match(projector.screen(),/All initial respondents/);
 assert.doesNotMatch(projector.screen(),/Final score|Your answer was|Odds ratio|25% lower|Modified Poisson/);
 const summary=room().exports[run].summary;
 assert.deepEqual(summary.table.rows.map(row=>row[1]),['1/2 · 50%','0/1 · 0%','1/1 · 100%']);
 for(const phone of phones){
  phone.refresh();
  assert.match(phone.screen(),/Please look at the projector\./);
  assert.doesNotMatch(phone.screen(),/Final completers|All initial respondents|<table/);
 }
});

test('B8 automatically probes only Group B initial No answers on the same open turn',async t=>{
 const users=Array.from({length:12},(_,i)=>'user'+i);
 const {host,projector,phones,run,room,sync,tab}=await startWorkshop(t,'B8',users);
 const {assign}=room().run;
 const group=g=>phones.filter((_,i)=>assign[users[i]]===g);
 const [first,second,third,pending,yes,skip]=group('B');
 const probe=/lasted only a few minutes/;
 for(const phone of phones)assert.doesNotMatch(phone.node('fields').innerHTML,probe);

 // One person can reach the probe while everyone else is still on question one.
 await first.answer('No');
 await sync();
 assert.match(first.node('fields').innerHTML,probe);
 assert.match(second.node('fields').innerHTML,/Think back over the past 30 days/);
 const i=phones.indexOf(first);
 phones[i]=await tab('participant',users[i]);
 assert.match(phones[i].node('fields').innerHTML,probe);
 await phones[i].answer('Yes');
 for(const phone of [...group('A'),second,third,pending])await phone.answer('No');
 await yes.answer('Yes');
 await skip.click('pass');
 await sync();
 for(const phone of [second,third,pending])assert.match(phone.node('fields').innerHTML,probe);
 for(const phone of [...group('A'),yes,skip,phones[i]])assert.doesNotMatch(phone.screen(),/id="fields"/);
 assert.doesNotMatch(projector.screen(),/lasted only a few minutes|mild headache/);

 await second.answer('No');
 await third.click('pass');
 await sync();
 for(const phone of [second,third])assert.doesNotMatch(phone.screen(),/id="fields"/);
 assert.match(pending.screen(),/id="fields"/);
 await host.click('close');
 assert.doesNotMatch(host.screen(),/id="stage"/);
 pending.refresh();
 assert.doesNotMatch(pending.screen(),/id="fields"/);
 await host.click('show');
 projector.refresh();
 assert.match(projector.screen(),/Initial Yes.*Final Yes/s);
 // Both a skipped probe and one left open are unresolved, never counted as No.
 const summary=room().exports[run].summary;
 assert.equal(summary.total,11);
 assert.deepEqual(summary.table.rows,[
  ['Group A','0/6 · 0%','0/6 · 0%','Not probed',0],
  ['Group B','1/5 · 20%','2/3 · 66.7%','1/2 · 50%',2]
 ]);
 for(const phone of phones){
  phone.refresh();
  assert.match(phone.screen(),/Please look at the projector\./);
  assert.doesNotMatch(phone.screen(),/Initial Yes|Final Yes|<table/);
 }
});

test('B10 opens each coloured ward map independently and pairs only completed judgements',async t=>{
 const users=Array.from({length:6},(_,i)=>'reader'+i);
 const {host,projector,phones,run,room,sync,tab}=await startWorkshop(t,'B10',users);
 const {assign}=room().run;
 const group=arm=>phones.filter((_,i)=>assign[users[i]]===arm);
 const [first,kept,skipFirst]=group('A');
 const [other,skipSecond,pending]=group('B');
 function checkMap(phone,previous){
  const arm=assign[users[phones.indexOf(phone)]];
  const expected=renderHotspot(hotspotMap(arm,previous?1:0));
  assert.match(phone.screen(),previous?/Map 2 of 2/:/Map 1 of 2/);
  assert.match(phone.screen(),/id="visual"/);
  assert.ok(phone.node('visual').innerHTML===expected,'Expected the assigned map');
  const checked=[...phone.node('fields').innerHTML.matchAll(/value="(Yes|No)"[^>]* checked>/g)];
  assert.deepEqual(checked.map(m=>m[1]),previous?[previous]:[]);
 }
 for(const phone of phones)checkMap(phone);
 await first.answer('No');
 await sync();
 checkMap(first,'No');
 checkMap(kept);
 checkMap(other);

 const i=phones.indexOf(first);
 phones[i]=await tab('participant',users[i]);
 checkMap(phones[i],'No');
 await phones[i].answer('Yes');
 await kept.answer('Yes');
 await skipFirst.click('pass');
 await other.answer('Yes');
 await skipSecond.answer('No');
 await pending.answer('Yes');
 await sync();
 checkMap(kept,'Yes');
 checkMap(other,'Yes');
 checkMap(skipSecond,'No');
 checkMap(pending,'Yes');
 for(const phone of [phones[i],skipFirst])assert.doesNotMatch(phone.screen(),/id="fields"/);
 await kept.answer('Yes');
 await other.answer('No');
 await skipSecond.click('pass');
 await sync();
 assert.doesNotMatch(skipSecond.screen(),/id="fields"/);
 assert.match(host.node('stats').textContent,/3 answered both maps · 1 on the coloured map · 2 skipped/);
 assert.doesNotMatch(projector.screen(),/ward-map|Paired n/);
 await host.click('close');
 assert.doesNotMatch(host.screen(),/id="stage"/);
 pending.refresh();
 assert.doesNotMatch(pending.screen(),/id="fields"/);
 await host.click('show');
 projector.refresh();
 const summary=room().exports[run].summary;
 // A skipped second map and an unfinished one both retain the initial answer.
 assert.equal(summary.total,5);
 assert.deepEqual(summary.table.rows,[
  ['Higher total',2,'1/2 · 50%','2/2 · 100%','1/1 · 100%','0/1 · 0%'],
  ['Lower total',1,'1/1 · 100%','0/1 · 0%','—','1/1 · 100%']
 ]);
 assert.match(host.screen(),/Paired n/);
 assert.match(projector.screen(),/Higher total last year.*Lower total last year/s);
 assert.doesNotMatch(projector.screen(),/<table|Paired n/);
 for(const phone of phones){
  phone.refresh();
  assert.match(phone.screen(),/Please look at the projector\./);
  assert.doesNotMatch(phone.screen(),/ward-map|Paired n|<table/);
 }
});

test('B11 opens the assigned meal history after either answer without repeating the case details',async t=>{
 const users=['one','two','three','four'];
 const {host,projector,phones,run,room,sync,tab}=await startWorkshop(t,'B11',users);
 const {assign}=room().run;
 const group=arm=>phones.filter((_,i)=>assign[users[i]]===arm);
 const [ate,skipFirst]=group('A'),[didNotEat,skipSecond]=group('B');
 function checkFollowup(phone,meal){
  assert.match(phone.screen(),meal);
  const fields=phone.node('fields').innerHTML;
  assert.match(fields,/Based on this additional information/);
  assert.doesNotMatch(phone.screen()+fields,/loose stools|24 hours|vomited| checked/);
 }
 await ate.answer('No');
 await skipFirst.click('pass');
 await sync();
 checkFollowup(ate,/had eaten chicken biryani/);
 assert.doesNotMatch(skipFirst.screen(),/biryani|id="fields"/);
 assert.match(didNotEat.screen(),/three or more loose stools.*two loose stools and vomited once/s);
 assert.doesNotMatch(didNotEat.screen(),/biryani/);

 const i=phones.indexOf(ate);
 phones[i]=await tab('participant',users[i]);
 checkFollowup(phones[i],/had eaten chicken biryani/);
 await phones[i].answer('Yes');
 await didNotEat.answer('Yes');
 await skipSecond.answer('No');
 await sync();
 checkFollowup(didNotEat,/had not eaten chicken biryani/);
 checkFollowup(skipSecond,/had not eaten chicken biryani/);
 await didNotEat.answer('No');
 await skipSecond.click('pass');
 await sync();
 assert.doesNotMatch(projector.screen(),/biryani|Paired n/);
 await host.click('close');
 assert.doesNotMatch(host.screen(),/id="stage"/);
 await host.click('show');
 const summary=room().exports[run].summary;
 assert.equal(summary.total,3);
 assert.deepEqual(summary.table.rows,[
  ['Ate chicken biryani',1,'0/1 · 0%','1/1 · 100%','1/1 · 100%','—'],
  ['Did not eat chicken biryani',1,'1/1 · 100%','0/1 · 0%','—','1/1 · 100%']
 ]);
});

test('D1 asks every phone user about timing independently and keeps the two results separate',async t=>{
 const users=['before','after','short','medium','unsure','nonuser','skip','skipTiming','pending'];
 const {host,projector,phones,run,room,sync,tab}=await startWorkshop(t,'D1',users);
 const [,after,short,medium,unsure,nonuser,skip,skipTiming,pending]=phones;
 const timing=/when did you first use your phone in bed/;
 const fields=phone=>phone.node('fields').innerHTML;
 const long={latency:sleepTimes[2]};
 await phones[0].answer('Yes',long);
 await sync();
 assert.match(fields(phones[0]),timing);
 assert.match(fields(after),/name="latency"/);
 assert.doesNotMatch(fields(after),timing);
 phones[0]=await tab('participant',users[0]);
 assert.match(fields(phones[0]),timing);
 await phones[0].answer(firstUse[0]);
 await after.answer('Yes',long);
 await short.answer('Yes',{latency:sleepTimes[0]});
 await medium.answer('Yes',{latency:sleepTimes[1]});
 await unsure.answer('Yes',{latency:sleepTimes[3]});
 await nonuser.answer('No',long);
 await skip.click('pass');
 await skipTiming.answer('Yes',long);
 await pending.answer('Yes',long);
 await sync();
 for(const phone of [after,short,medium,unsure,skipTiming,pending]){
  assert.match(fields(phone),timing);
  assert.doesNotMatch(fields(phone),/name="latency"/);
 }
 for(const phone of [phones[0],nonuser,skip])assert.doesNotMatch(phone.screen(),/id="fields"/);
 await after.answer(firstUse[1]);
 for(const phone of [short,medium,unsure])await phone.answer(firstUse[2]);
 await skipTiming.click('pass');
 await sync();
 assert.match(pending.screen(),/id="fields"/);
 for(const phone of phones.slice(0,-1))assert.doesNotMatch(phone.screen(),/id="fields"/);
 assert.doesNotMatch(projector.screen(),/when did you first use|reverse causation/i);
 await host.click('close');
 assert.doesNotMatch(host.screen(),/id="stage"|Ask phone users/);
 pending.refresh();
 assert.doesNotMatch(pending.screen(),/id="fields"/);
 await host.click('show');
 projector.refresh();
 // Skipped and pending follow-ups still contribute to the association.
 const summary=room().exports[run].summary;
 assert.deepEqual(summary.table.rows,[
  ['Yes','2 (33.3%)','4 (66.7%)'],
  ['No','0 (0%)','1 (100%)']
 ]);
 assert.match(projector.screen(),/Time taken to fall asleep.*4 \(66\.7%\)/s);
 assert.doesNotMatch(projector.screen(),/Before trying to sleep|reverse causation/i);
 await host.click('revealNext');
 projector.refresh();
 // Only linked timing answers from those who took over 30 minutes are eligible.
 assert.match(projector.screen(),/Among the 2 phone users.*Before trying to sleep.*1 \(50%\).*Because they couldn’t fall asleep.*1 \(50%\).*reverse causation/s);
 for(const phone of phones){
  phone.refresh();
  assert.match(phone.screen(),/Please look at the projector\./);
  assert.doesNotMatch(phone.screen(),/<table|reverse causation/i);
 }
});
