import test from 'node:test';
import assert from 'node:assert/strict';
import {quizAdvances,quizSubmission} from '../js/challenge.js';
import {livePresenter,liveUpdate} from '../js/live.js';
import {defaults,makePrompt,modules} from '../js/modules.js';
import {decodePrompt} from '../js/packets.js';
import {drinks,forgotten,openingChoices} from '../js/drinks.js';
import {SKIP} from '../js/core.js';
import {followupAdvances,followupCounts,roundData,summarize} from '../js/results.js';
import {stepSubmission} from '../js/progress.js';
import {projectorSummary} from '../js/presentation.js';

const sid='a'.repeat(24),waiting={phase:'waiting',turn:'none'};
// Model atomic multi-location writes, delayed initial snapshots and independent
// subscriptions. No SDK, network request or persistent database is involved.
function database(){
 const root={},listeners=new Map(),reads=[],watched=[];
 const snapshot=path=>structuredClone(path.split('/').reduce((v,k)=>v?.[k],root)??null);
 return {
  user:'owner',reads,watched,snapshot,
  active:()=>[...listeners.keys()].sort(),
  async get(path){reads.push(path);return snapshot(path);},
  watch(path,cb){
   watched.push(path);
   if(!listeners.has(path))listeners.set(path,new Set());
   const callbacks=listeners.get(path);
   callbacks.add(cb);
   queueMicrotask(()=>{if(callbacks.has(cb))cb(snapshot(path));});
   return ()=>{callbacks.delete(cb);if(!callbacks.size)listeners.delete(path);};
  },
  async patch(id,fields){
   const changes=[];
   for(const [key,value] of Object.entries(fields)){
    const path=key?id+'/'+key:id,parts=path.split('/'),last=parts.pop();
    changes.push(path);
    let node=root;
    for(const part of parts)node=node[part]??={};
    if(value==null)delete node[last];else node[last]=structuredClone(value);
   }
   for(const [path,callbacks] of listeners){
    if(changes.some(k=>k===path||k.startsWith(path+'/')||path.startsWith(k+'/')))
     for(const cb of callbacks)cb(snapshot(path));
   }
  }
 };
}

test('90 live assignments, private scores, presenter reconnect and delayed recall',async()=>{
 const db=database(),ids=Array.from({length:90},(_,n)=>'member'+n);
 const each=fn=>Object.fromEntries(ids.map((uid,i)=>[uid,fn(i,uid)]));
 const at=key=>db.snapshot(sid+'/'+key);
 const listening=(...keys)=>assert.deepEqual(db.active(),['control','members',...keys].map(k=>sid+'/'+k).sort());
 let host=livePresenter(db),stop,room;
 async function reconnect(){
  stop?.();
  assert.deepEqual(db.active(),[]);
  host=livePresenter(db);
  stop=host.watch(sid,v=>{room=v;},assert.fail);
  assert.equal(await host.get(sid),room);
 }
 async function patch(fields){
  await host.patch(sid,fields);
  assert.equal(await host.get(sid),room);
 }
 async function open(run,links={}){
  const {id,module,stage,assign}=run,turn=id+'_'+stage;
  const prior=Array.from({length:stage},(_,s)=>roundData(room,run,s));
  const state={phase:'open',turn,step:stage+1,activity:module};
  const fields={run,state,...links};
  for(const [uid,group] of Object.entries(assign)){
   const p=makePrompt(modules[module],group,stage,prior.map(round=>round[uid]),run.opts);
   if(p)fields['packets/'+uid+'/'+turn]=p;
  }
  await patch(fields);
  for(const uid of ids){
   const own=at('packets/'+uid);
   assert.ok(Object.keys(own).length<=1);
   assert.deepEqual(decodePrompt(own[turn]),room.packets[uid]?.[turn]??null);
  }
 }
 async function submit(answer){
  const turn=room.state.turn;
  const eligible=ids.filter(uid=>room.packets[uid]?.[turn]);
  await Promise.all(eligible.map((uid,i)=>db.patch(sid,{['answers/'+turn+'/'+uid]:JSON.stringify(answer(i,uid))})));
  await patch({state:{...room.state,phase:'closed'}});
  assert.equal(Object.keys(roundData(room,room.run,room.run.stage)).length,eligible.length);
 }
 await host.patch(sid,{'':{owner:host.user,state:waiting}});
 await reconnect();
 assert.deepEqual(room.state,waiting);
 assert.equal(room.format,2);
 listening();
 await db.patch(sid,{members:each(()=>({joined:true}))});
 assert.equal(Object.keys((await host.get(sid)).members).length,90);
 const groups=each(i=>i%2?'B':'A');
 await open({module:'B6',id:'welcome',stage:0,assign:groups,opts:defaults},{drinks:{opening:'welcome'}});
 assert.equal(at('packets/member1/welcome_0').v,1);
 await submit(i=>i===89?SKIP:{q:drinks[i%drinks.length]});
 const choices=openingChoices(room,'welcome');
 assert.equal(Object.keys(choices).length,89);
 assert.deepEqual(choices.member1,{group:'B',drink:drinks[1]});
 await open({module:'A1',id:'sample',stage:0,assign:groups,opts:defaults});
 await submit(i=>({q:i}));
 const summary=summarize(modules.A1,room,room.run),frame=modules.A1.frames[0];
 const result={frame,summary:projectorSummary(summary)};
 await patch({state:{phase:'revealed',turn:'sample_0',result},'exports/sample':{module:'A1',summary}});
 assert.deepEqual(at('state'),{phase:'revealed',turn:'sample_0'});
 assert.deepEqual(at('control/projection/result'),result);
 listening('answers/welcome_0','answers/sample_0','exports/sample');
 await patch({state:{...room.state,teach:true,result:{...result,card:modules.A1.card}}});
 assert.equal(at('state/result'),null);
 assert.deepEqual(at('control/projection/result/card'),modules.A1.card);
 const quiz={module:'A7',id:'quiz',assign:each(()=>'All'),opts:defaults,quizVersion:modules.A7.quizVersion};
 await open({...quiz,stage:0});
 listening('answers/welcome_0','answers/quiz_0');
 const wrong=room.packets.member0.quiz_0.fields[0].options.find(q=>q!==modules.A7.key[0]);
 await submit(i=>({q:i===0?wrong:modules.A7.key[0]}));
 await open({...quiz,stage:1});
 assert.equal(room.packets.member0.quiz_1.quiz.score,1);
 await submit(i=>i===0?SKIP:{q:modules.A7.key[1]});
 await open({...quiz,stage:2});
 await reconnect();
 listening('answers/welcome_0','answers/quiz_0','answers/quiz_1','answers/quiz_2');
 assert.equal(room.packets.member0.quiz_2,undefined);
 assert.equal(at('packets/member0/quiz_2'),null);
 assert.equal(room.packets.member1.quiz_2.quiz.score,5);
 assert.deepEqual(room.packets.member1.quiz_2,at('packets/member1/quiz_2'));
 assert.doesNotMatch(JSON.stringify(at('control/projection')),/score|history/);
 await submit(()=>({q:modules.A7.key[2]}));
 assert.match(summarize(modules.A7,room,room.run).table.rows[2][1],/^89\/89/);
 assert.deepEqual(openingChoices(room,'welcome'),choices);
 const assign=Object.fromEntries(Object.entries(choices).map(([u,c])=>[u,c.group]));
 await open({module:'B6Final',id:'recall',stage:0,assign,opening:'welcome',opts:defaults},{'drinks/closing':'recall'});
 listening('answers/welcome_0','answers/recall_0');
 assert.equal(at('packets/member89/recall_0'),null);
 await submit((i,uid)=>({q:i===1?forgotten:choices[uid].drink}));
 const recall=summarize(modules.B6Final,room,room.run);
 assert.equal(recall.total,89);
 assert.deepEqual(recall.table.rows.map(r=>r.slice(1,3)),[[45,45],[44,44]]);
 assert.match(recall.table.rows[1][5],/^1 /);
 await patch({state:{phase:'revealed',turn:'recall_0',result:{frame:modules.B6Final.frames[0],summary:projectorSummary(recall)}},
  'exports/recall':{module:'B6Final',summary:recall},'feedback/member1/recall_0':choices.member1.drink});
 assert.equal(at('feedback/member1/recall_0'),choices.member1.drink);
 assert.deepEqual(at('state'),{phase:'revealed',turn:'recall_0'});
 assert.deepEqual(at('control/projection/result/summary'),projectorSummary(recall));
 assert.deepEqual(Object.keys(room.exports),['recall']);
 assert.deepEqual(db.reads,[]);
 assert.deepEqual(Object.keys(await host.get(sid+'/exports')).sort(),['recall','sample']);
 assert.deepEqual(db.reads,[sid+'/exports']);
 assert.ok(db.watched.every(p=>p!==sid&&!p.includes('/packets')&&!p.endsWith('/exports')));
 await patch({run:null,drinks:null,packets:null,answers:null,feedback:null,exports:null,state:waiting});
 listening();
 assert.deepEqual(room.packets,{});
 assert.equal(Object.keys(room.members).length,90);
 await host.patch(sid,{'':null});
 assert.equal(await host.get(sid),null);
 assert.equal(room,null);
 stop();
 assert.deepEqual(db.active(),[]);
});

test('resuming an earlier room keeps its existing paths, packet history and responses',async()=>{
 const db=database(),host=livePresenter(db);
 const previous={owner:db.user,state:waiting,answers:{old:{p:'{"q":1}'}},packets:{p:{old:{fields:[]}}}};
 await db.patch(sid,{'':previous});
 const stop=host.watch(sid,()=>{},assert.fail);
 assert.deepEqual(await host.get(sid),previous);
 const p=makePrompt(modules.B6,'A',0,{},defaults);
 await host.patch(sid,{run:{id:'new',module:'B6',stage:0,assign:{p:'A'}},'packets/p/new_0':p});
 const room=await host.get(sid);
 assert.deepEqual(room.answers,previous.answers);
 assert.deepEqual(room.packets.p,{old:previous.packets.p.old,new_0:p});
 assert.equal(room.control,undefined);
 stop();
 assert.deepEqual(db.active(),[]);
});

test('the aerial preload hint reaches the projector and phones without sharing results',()=>{
 const change=liveUpdate({'state/upcoming':'A5B'});
 assert.deepEqual(change,{'state/upcoming':'A5B','control/projection/upcoming':'A5B'});
 const state={phase:'revealed',turn:'aircraft_0',result:{frame:modules.A3.frames[0]},upcoming:'A5B'};
 assert.deepEqual(liveUpdate({state}).state,{phase:'revealed',turn:'aircraft_0',upcoming:'A5B'});
 assert.equal(liveUpdate({'state/upcoming':'A6'})['control/projection/upcoming'],null);
});

test('hospital votes go only to the private projection path',()=>{
 const votes={table:{head:['Recommendation'],rows:[['A']]}};
 for(const legacy of [false,true]){
  assert.deepEqual(liveUpdate({'state/votes':votes},legacy),{'control/projection/votes':votes});
  const state={phase:'closed',turn:'hospital_1',step:2,votes,poll:'C1'};
  const changes=liveUpdate({state},legacy);
  assert.deepEqual(changes.state,{phase:'closed',turn:'hospital_1'});
  assert.deepEqual(changes['control/projection'],state);
 }
});


test('every reveal, replay and takeaway keeps all results on the projection path',()=>{
 for(const [name,m] of Object.entries(modules)){
  for(const [i,frame] of m.frames.entries()){
   for(const teach of [true,false]){
    const result={frame,summary:{table:{head:['Count'],rows:[[120]]}},...(teach?{card:m.card}:{})};
    const state={phase:'revealed',turn:name+'_0',teach,frame:i,result};
    for(const legacy of [false,true]){
     const change=liveUpdate({state},legacy);
     assert.deepEqual(change.state,{phase:'revealed',turn:state.turn},name);
     assert.deepEqual(change['control/projection'],state,name);
    }
   }
  }
 }
});

test('an older workshop preserves original answers and shows results only to the owner on resume',async()=>{
 const db=database(),host=livePresenter(db);
 const answers={hospital_0:{person:'{"q":"A"}'}};
 const votes={table:{head:['Count'],rows:[[1]]}};
 const state={phase:'closed',poll:'C1',step:1,turn:'hospital_0'};
 await db.patch(sid,{'':{owner:db.user,state:{...state,phase:'open'},answers}});
 let stop=host.watch(sid,()=>{},assert.fail);
 await host.get(sid);
 await host.patch(sid,{state});
 await host.patch(sid,{'state/votes':votes});
 assert.deepEqual(db.snapshot(sid+'/state'),{phase:'closed',turn:'hospital_0'});
 assert.deepEqual(db.snapshot(sid+'/control/projection'),{...state,votes});
 stop();
 stop=host.watch(sid,()=>{},assert.fail);
 const resumed=await host.get(sid);
 assert.deepEqual(resumed.state,{...state,votes});
 assert.deepEqual(resumed.answers,answers);
 assert.deepEqual(resumed.control.format,1);
 stop();
});

test('self-paced A7 keeps one live turn and saves the first two levels per phone',async()=>{
 const db=database(),host=livePresenter(db),m=modules.A7;
 const run={id:'pace',stage:0,module:'A7',opts:defaults,assign:{a:'All',b:'All'},selfPaced:true,quizVersion:modules.A7.quizVersion};
 const state={turn:'pace_0',phase:'open',step:1,activity:'A7',selfPaced:true};
 const packet=makePrompt(m,'All',0,{},defaults);
 await host.patch(sid,{'':{owner:host.user,state:waiting}});
 const stop=host.watch(sid,()=>{},assert.fail);
 await host.get(sid);
 await host.patch(sid,{run,state,members:{a:{joined:true},b:{joined:true}},
  'packets/a/pace_0':packet,'packets/b/pace_0':packet});
 const snapshot=key=>db.snapshot(sid+'/'+key);
 const wire=snapshot('packets/a/pace_0');
 assert.equal(wire.v,2);
 assert.deepEqual(decodePrompt(wire),packet);
 await db.patch(sid,{'answers/pace_0/b':quizSubmission(1,SKIP)});
 for(let i=0;i<3;i++){
  await db.patch(sid,{'answers/pace_0/a':quizSubmission(i+1,{q:m.key[i]})});
  const before=await host.get(sid);
  const update=quizAdvances(before);
  if(i<2){
   assert.deepEqual(update,{'answers/pace_progress/a':JSON.stringify(m.key.slice(0,i+1)),'answers/pace_0/a':null});
   assert.ok(Object.values(update).every(v=>v===null||typeof v==='string'&&v.length<=1000));
   await host.patch(sid,update);
  }else assert.deepEqual(update,{});
  const saved=await host.get(sid);
  assert.deepEqual(roundData(saved,run,i).a,{q:m.key[i]});
  assert.equal(roundData(saved,run,0).b,SKIP);
  assert.deepEqual(quizAdvances(saved),{});
  assert.equal(snapshot('answers/pace_progress/b'),null);
  assert.deepEqual(snapshot('state'),state);
  assert.deepEqual(snapshot('control/projection'),state);
 }
 stop();
 const resume=host.watch(sid,()=>{},assert.fail);
 const restored=await host.get(sid);
 assert.equal(summarize(m,restored,run).table.rows[2][1],'1/1 · 100%');
 await host.patch(sid,{run:null,state:waiting});
 await host.get(sid);
 assert.ok(db.active().every(key=>!key.includes('answers/pace')));
 resume();
});

test('B8 privately advances only Group B initial No responses within one live turn',async()=>{
 const db=database(),host=livePresenter(db),m=modules.B8;
 const assign={a:'A',yes:'B',skip:'B',changed:'B',same:'B',later:'B'};
 const run={id:'probe',stage:0,module:'B8',opts:defaults,assign,selfPaced:true};
 const state={turn:'probe_0',phase:'open',step:1,activity:'B8',selfPaced:true};
 const snapshot=key=>db.snapshot(sid+'/'+key);
 await host.patch(sid,{'':{owner:host.user,state:waiting}});
 const stop=host.watch(sid,()=>{},assert.fail);
 await host.get(sid);
 const fields={run,state};
 for(const [uid,arm] of Object.entries(assign)){
  fields['members/'+uid]={joined:true};
  fields['packets/'+uid+'/probe_0']=makePrompt(m,arm,0,{},defaults);
 }
 await host.patch(sid,fields);
 for(const uid of Object.keys(assign)){
  const wire=snapshot('packets/'+uid+'/probe_0');
  assert.equal(wire.v,2);
  assert.deepEqual(decodePrompt(wire),fields['packets/'+uid+'/probe_0']);
 }
 const no={q:'No'},yes={q:'Yes'};
 const initial={a:no,yes,skip:SKIP,changed:no,same:no};
 await db.patch(sid,Object.fromEntries(Object.entries(initial).map(([uid,v])=>['answers/probe_0/'+uid,quizSubmission(1,v)])));
 const pending=await host.get(sid);
 assert.deepEqual(roundData(pending,run,0),initial);
 assert.deepEqual(roundData(pending,run,1),{});
 const patch=followupAdvances(pending);
 assert.deepEqual(Object.keys(patch).sort(),['answers/probe_0/changed','answers/probe_0/same','answers/probe_progress/changed','answers/probe_progress/same']);
 for(const uid of ['changed','same']){
  assert.equal(patch['answers/probe_0/'+uid],null);
  assert.equal(typeof patch['answers/probe_progress/'+uid],'string');
 }
 await host.patch(sid,patch);
 const saved=await host.get(sid);
 assert.deepEqual(roundData(saved,run,0),initial);
 assert.deepEqual(roundData(saved,run,1),{});
 assert.deepEqual(summarize(m,saved,run,true),summarize(m,pending,run,true));
 stop();
 const resume=host.watch(sid,()=>{},assert.fail);
 assert.deepEqual(roundData(await host.get(sid),run,0),initial);
 await db.patch(sid,{'answers/probe_0/changed':quizSubmission(2,yes),'answers/probe_0/same':quizSubmission(2,no)});
 const answered=await host.get(sid);
 assert.deepEqual(roundData(answered,run,0),initial);
 assert.deepEqual(roundData(answered,run,1),{changed:yes,same:no});
 assert.deepEqual(followupAdvances(answered),{});
 assert.deepEqual(snapshot('state'),state);
 assert.deepEqual(snapshot('control/projection'),state);
 // An initial No arriving just before close still counts as unresolved.
 await db.patch(sid,{'answers/probe_0/later':quizSubmission(1,no)});
 await host.patch(sid,{state:{...state,phase:'closed'}});
 const closed=await host.get(sid);
 assert.deepEqual(followupAdvances(closed),{});
 assert.deepEqual(summarize(m,closed,run,true).table.rows[1].slice(1),['1/4 · 25%','2/3 · 66.7%','1/2 · 50%',1]);
 resume();
});

test('B10 saves each plain-map answer before accepting its coloured-map answer on the same live turn',async()=>{
 const db=database(),host=livePresenter(db),m=modules.B10;
 const assign={redNo:'A',redYes:'A',yellowNo:'B',yellowYes:'B',skip:'A',skipSecond:'B',pending:'A',late:'B',invalid:'A',early:'B'};
 const run={id:'map',stage:0,module:'B10',opts:defaults,assign,selfPaced:true};
 const state={turn:'map_0',phase:'open',step:1,activity:'B10',selfPaced:true};
 const snapshot=key=>db.snapshot(sid+'/'+key);
 const submit=(level,answers)=>db.patch(sid,Object.fromEntries(Object.entries(answers).map(
  ([uid,value])=>['answers/map_0/'+uid,stepSubmission(level,value)])));
 await host.patch(sid,{'':{owner:host.user,state:waiting}});
 const stop=host.watch(sid,()=>{},assert.fail);
 await host.get(sid);
 const fields={run,state};
 for(const [uid,arm] of Object.entries(assign)){
  fields['members/'+uid]={joined:true};
  fields['packets/'+uid+'/map_0']=makePrompt(m,arm,0,{},defaults);
 }
 await host.patch(sid,fields);
 const plain=fields['packets/redNo/map_0'];
 assert.equal(plain.visual.lastYear,undefined);
 assert.deepEqual(snapshot('packets/redNo/map_0'),snapshot('packets/yellowYes/map_0'));
 for(const uid of Object.keys(assign)){
  const wire=snapshot('packets/'+uid+'/map_0');
  assert.equal(wire.v,2);
  assert.deepEqual(decodePrompt(wire),plain);
 }
 const yes={q:'Yes'},no={q:'No'};
 const first={redNo:no,redYes:yes,yellowNo:no,yellowYes:yes,skip:SKIP,skipSecond:no,pending:yes};
 await submit(1,first);
 await submit(2,{early:yes});
 await db.patch(sid,{'answers/map_0/invalid':'malformed'});
 const initial=await host.get(sid);
 assert.deepEqual(roundData(initial,run,0),first);
 assert.deepEqual(roundData(initial,run,1),{});
 const patch=followupAdvances(initial);
 const eligible=Object.keys(first).filter(uid=>first[uid]!==SKIP);
 assert.deepEqual(Object.keys(patch).sort(),eligible.flatMap(uid=>['answers/map_progress/'+uid,'answers/map_0/'+uid]).sort());
 for(const uid of eligible){
  assert.equal(typeof patch['answers/map_progress/'+uid],'string');
  assert.equal(patch['answers/map_0/'+uid],null);
 }
 await host.patch(sid,patch);
 stop();
 const resume=host.watch(sid,()=>{},assert.fail);
 const restored=await host.get(sid);
 assert.deepEqual(roundData(restored,run,0),first);
 assert.deepEqual(followupAdvances(restored),{});
 const second={redNo:yes,redYes:yes,yellowNo:no,yellowYes:no,skipSecond:SKIP};
 await submit(2,second);
 // A repeated first answer cannot replace the saved one or count as a second vote.
 await submit(1,{pending:no});
 const answered=await host.get(sid);
 assert.deepEqual(roundData(answered,run,0),first);
 assert.deepEqual(roundData(answered,run,1),second);
 assert.deepEqual(followupAdvances(answered),{});
 assert.deepEqual(snapshot('state'),state);
 assert.deepEqual(snapshot('control/projection'),state);
 await submit(1,{late:no});
 await host.patch(sid,{state:{...state,phase:'closed'}});
 const closed=await host.get(sid);
 assert.deepEqual(followupAdvances(closed),{});
 assert.deepEqual(roundData(closed,run,0),{...first,late:no});
 const summary=summarize(m,closed,run);
 assert.equal(summary.total,7);
 assert.deepEqual(summary.table.rows,[
  ['Higher total',2,'1/2 · 50%','2/2 · 100%','1/1 · 100%','0/1 · 0%'],
  ['Lower total',2,'1/2 · 50%','0/2 · 0%','0/1 · 0%','1/1 · 100%']
 ]);
 resume();
});

test('D1 preserves sleep latency and privately advances only phone users on the same live turn',async()=>{
 const db=database(),host=livePresenter(db),m=modules.D1;
 const packet=makePrompt(m,'All',0,{},defaults);
 const [short,medium,long,unknown]=packet.fields[1].options;
 const yes=latency=>({q:'Yes',latency});
 const first={short:yes(short),medium:yes(medium),unknown:yes(unknown),before:yes(long),after:yes(long),
  pending:yes(long),skipSecond:yes(long),badTiming:yes(long),no:{q:'No',latency:long},skip:SKIP};
 const ids=[...Object.keys(first),'missing','invalid','early','late'];
 const assign=Object.fromEntries(ids.map(uid=>[uid,'All']));
 const run={id:'sleep',stage:0,module:'D1',opts:defaults,assign,selfPaced:true};
 const state={turn:'sleep_0',phase:'open',step:1,activity:'D1',selfPaced:true};
 const submit=(level,answers)=>db.patch(sid,Object.fromEntries(Object.entries(answers).map(
  ([uid,value])=>['answers/sleep_0/'+uid,stepSubmission(level,value)])));
 await host.patch(sid,{'':{owner:host.user,state:waiting}});
 const stop=host.watch(sid,()=>{},assert.fail);
 await host.get(sid);
 const fields={run,state};
 for(const uid of ids){
  fields['members/'+uid]={joined:true};
  fields['packets/'+uid+'/sleep_0']=packet;
 }
 await host.patch(sid,fields);
 const wire=db.snapshot(sid+'/packets/before/sleep_0');
 assert.equal(wire.v,2);
 assert.deepEqual(decodePrompt(wire),packet);
 const [before,after]=makePrompt(m,'All',1,[yes(long)],defaults).fields[0].options.map(q=>({q}));
 await submit(1,{...first,missing:{q:'Yes'},invalid:yes('invalid')});
 await submit(2,{early:before});
 const initial=await host.get(sid);
 assert.deepEqual(roundData(initial,run,0),first);
 assert.deepEqual(roundData(initial,run,1),{});
 assert.deepEqual(followupCounts(initial,run),{complete:1,pending:8,skipped:1});
 const patch=followupAdvances(initial);
 const eligible=Object.keys(first).filter(uid=>first[uid].q==='Yes');
 assert.deepEqual(Object.keys(patch).sort(),eligible.flatMap(uid=>['answers/sleep_progress/'+uid,'answers/sleep_0/'+uid]).sort());
 await host.patch(sid,patch);
 stop();
 const resume=host.watch(sid,()=>{},assert.fail);
 const restored=await host.get(sid);
 assert.deepEqual(roundData(restored,run,0),first);
 assert.deepEqual(followupAdvances(restored),{});
 const second={short:before,medium:before,unknown:before,before,after,skipSecond:SKIP};
 await submit(2,{...second,badTiming:{q:'Yes'}});
 await submit(1,{pending:first.no});
 const answered=await host.get(sid);
 assert.deepEqual(roundData(answered,run,0),first);
 assert.deepEqual(roundData(answered,run,1),second);
 assert.deepEqual(followupCounts(answered,run),{complete:6,pending:2,skipped:2});
 assert.deepEqual(followupAdvances(answered),{});
 assert.deepEqual(db.snapshot(sid+'/state'),state);
 assert.deepEqual(db.snapshot(sid+'/control/projection'),state);
 await submit(1,{late:yes(long)});
 await host.patch(sid,{state:{...state,phase:'closed'}});
 const closed=await host.get(sid);
 assert.deepEqual(followupAdvances(closed),{});
 const summary=summarize(m,closed,run,true);
 assert.equal(summary.total,10);
 assert.deepEqual(summary.table.rows,[['Yes','2 (25%)','6 (75%)'],['No','0 (0%)','1 (100%)']]);
 assert.deepEqual(summary.extraTables[0].rows.map(row=>row[1]),['1 (50%)','1 (50%)','0 (0%)']);
 assert.ok(summarize(m,closed,run).extraTables[0].rows.every(row=>row[1]==='Suppressed'));
 resume();
});
