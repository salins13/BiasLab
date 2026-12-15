import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {previewInput} from '../js/presentation.js';
import {prepareMedia} from '../js/media.js';

const base='https://demo.example/BiasLab/';
const sid='a'.repeat(24),key='biaslab.rehearsal.'+sid;
let serial=0;
const flush=()=>new Promise(done=>setImmediate(done));
async function page(href,rooms=new Map(),session,{reducedMotion=true,svg}={}){
 const nodes=new Map(),codes=[],events={};
 function node(id){
  if(!nodes.has(id))nodes.set(id,{innerHTML:'',isConnected:true,
   addEventListener(event,handler){this[event]=handler;},
   insertAdjacentHTML(_,html){this.innerHTML+=html;},
   querySelector(){return null;},querySelectorAll(){return [];}});
  return nodes.get(id);
 }
 globalThis.location=new URL(href,base);
 globalThis.history={replaceState(){}};
 globalThis.window={addEventListener(event,fn){events[event]=fn;},QRCode:class{
  static CorrectLevel={M:0};
  constructor(target,{text}){codes.push(text);}
 }};
 globalThis.document={getElementById:node,querySelector:q=>node(q.slice(1)),body:{classList:{add(){}}},
  createElement:()=>({}),head:{append(script){script.onload();}}};
 if(svg){
  node('visual').querySelector=q=>q==='svg'?svg:null;
  node('visual').append=control=>nodes.set('playback',control);
  document.createElement=()=>({setAttribute(k,v){this[k]=v;},addEventListener(event,fn){this[event]=fn;}});
 }
 globalThis.localStorage={getItem:k=>rooms.get(k),setItem:(k,v)=>rooms.set(k,v)};
 globalThis.sessionStorage=session??{getItem(){throw new Error('Unexpected session storage access');}};
 globalThis.matchMedia=()=>({matches:reducedMotion});
 await import('../js/app.js?previewTest='+ ++serial);
 await flush();
 return {node,codes,rooms,events,html:()=>node('app').innerHTML};
}

test('Rehearsal QR opens the selected exercise, never the presenter room',async()=>{
 const room={owner:'rehearsal-owner',state:{phase:'waiting',turn:'none'}};
 const host=await page('?role=presenter&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]));
 assert.match(host.html(),/Open participant view/);
 assert.doesNotMatch(host.html(),/Copy join link/);
 assert.deepEqual(host.codes,[base+'?role=preview&mode=local&exercise=B6']);
 host.node('module').onchange({target:{value:'B10'}});
 await flush();
 assert.equal(host.codes.at(-1),base+'?role=preview&mode=local&exercise=B10');
 const phone=await page(host.codes.at(-1));
 assert.match(phone.node('visual').innerHTML,/ward-map/);
 assert.match(phone.node('fields').innerHTML,/Continue/);
 assert.doesNotMatch(phone.html(),/Join workshop|Session unavailable/);
 await phone.node('pass').click({currentTarget:phone.node('pass')});
 assert.match(phone.html(),/Preview complete/);
 function choices(screen,id){
  const select=screen.html().split('<select id="'+id+'">')[1].split('</select>')[0];
  assert.doesNotMatch(select,/<optgroup[^>]*>\s*<\/optgroup>/);
  return Object.fromEntries([...select.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(([,key,label])=>[key,label]));
 }
 const presenterOptions=choices(host,'module'),phoneOptions=choices(phone,'choosePreview');
 const order=[
  'B6',
  'A1','A2','A11','A3','A5B','A6','A7','A8','A10B',
  'B1','B7','B8','B3','B2','B9','B10','B4','B5','B11','B15','B14',
  'D1','D2','C1','C2',
  'B6Final'
 ];
 assert.deepEqual(Object.keys(modules),order);
 assert.deepEqual(Object.keys(presenterOptions),order);
 assert.deepEqual(Object.keys(phoneOptions),order);
 for(const id of ['A4','A5','A10','E1']){
  assert.equal(presenterOptions[id],undefined);
  assert.equal(phoneOptions[id],undefined);
 }
 assert.equal(phoneOptions.A10B,modules.A10B.title);
 for(const id of Object.keys(modules)){
  const code=id==='B6Final'?'B6 · Closing':id;
  assert.ok(presenterOptions[id].startsWith(code+' · '),id);
  assert.doesNotMatch(phoneOptions[id],/\b[A-E]\d+[A-Z]*\b/i,id);
 }
 assert.equal(phone.rooms.size,0);
 assert.deepEqual(JSON.parse(host.rooms.get(key)),room);
});

test('D2 leads into C1 and C2 before optional welcome drink recall',async()=>{
 for(const confirmed of [false,true]){
  const room={owner:'rehearsal-owner',members:{guest:{joined:true}},state:{phase:'waiting',turn:'none'}};
  if(confirmed){
   room.drinks={opening:'welcome'};
   room.packets={guest:{welcome_0:makePrompt(modules.B6,'A',0,{},defaults)}};
   room.answers={welcome_0:{guest:JSON.stringify({q:'Rose Milk'})}};
  }
  const host=await page('?role=presenter&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]));
  const click=async id=>{
   assert.ok(host.node('controls').innerHTML.includes('id="'+id+'"'),'Missing presenter action '+id);
   await host.node(id).click({currentTarget:host.node(id)});
  };
  const current=()=>JSON.parse(host.rooms.get(key)).run.module;
  host.node('module').onchange({target:{value:'D2'}});
  for(const id of ['start','close','show','next'])await click(id);
  assert.equal(current(),'C1');
  for(const id of ['close','stage','close','show','revealNext','next'])await click(id);
  assert.equal(current(),'C2');
  for(const id of ['close','show','revealNext'])await click(id);
  const controls=host.node('controls').innerHTML;
  assert.match(controls,/Teaching takeaway/);
  if(!confirmed){
   assert.doesNotMatch(controls,/id="next"/);
   continue;
  }
  assert.match(controls,/Start the welcome drink recall question/);
  await click('next');
  const {run,state,packets}=JSON.parse(host.rooms.get(key));
  assert.equal(run.module,'B6Final');
  assert.equal(run.opening,'welcome');
  assert.equal(packets.guest[state.turn].drinkRecall,true);
 }
});

test('The presenter can end an earlier A7 without losing responses and restart in the same room',async()=>{
 const room={owner:'rehearsal-owner',members:{guest:{joined:true}},
  run:{id:'old',module:'A7',stage:0,selfPaced:true,riskDifference:true,assign:{guest:'All'},opts:defaults},
  state:{phase:'open',turn:'old_0',activity:'A7',selfPaced:true,step:1,poll:'A7'},
  answers:{old_progress:{guest:JSON.stringify(['5 percentage points'])},old_0:{guest:JSON.stringify({level:2,q:'Odds ratio'})}}};
 const rooms=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(rooms.get(key));
 const host=await page('?role=presenter&mode=local&room='+sid,rooms);
 const click=id=>host.node(id).click({currentTarget:host.node(id)});
 assert.match(host.html(),/End earlier challenge/);
 assert.deepEqual(read(),room);
 await click('endEarlierQuiz');
 assert.match(host.html(),/Run the workshop/);
 assert.equal(read().state.phase,'waiting');
 assert.deepEqual(read().answers,room.answers);
 assert.equal(host.node('module').value,'A7');
 await click('start');
 const {run,state,packets,answers}=read();
 assert.equal(run.module,'A7');
 assert.notEqual(run.id,'old');
 assert.ok(run.quizVersion);
 assert.equal(run.quizVersion,modules.A7.quizVersion);
 assert.equal(state.phase,'open');
 assert.equal(state.turn,run.id+'_0');
 assert.deepEqual(packets.guest[state.turn],makePrompt(modules.A7,'All',0,{},defaults));
 assert.deepEqual(answers,room.answers);
});

test('Older A4 and A5 rooms can continue to the three red roofs with prior votes preserved',async()=>{
 for(const [id,choice] of [['A4','1980 cruiser'],['A5','Cannot tell from these examples']]){
  const room={owner:'rehearsal-owner',run:{id:'old',module:id,stage:0},
   state:{phase:'open',turn:'old_0',activity:id},members:{guest:{joined:true}},
   answers:{old_0:{guest:JSON.stringify({q:choice})}}};
  const rooms=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(rooms.get(key));
  const host=await page('?role=presenter&mode=local&room='+sid,rooms);
  assert.match(host.html(),/This exercise is now a draft/);
  assert.deepEqual(read(),room);
  const click=action=>host.node(action).click({currentTarget:host.node(action)});
  await click('endEarlierExercise');
  assert.equal(read().state.phase,'waiting');
  assert.equal(host.node('module').value,'A5B');
  await click('start');
  assert.equal(read().run.module,'A5B');
  assert.deepEqual(read().answers,room.answers);
 }
});

test('An older E1 room can continue to drink recall without losing any votes',async()=>{
 const room={owner:'rehearsal-owner',run:{id:'old',module:'E1',stage:1},state:{phase:'open',turn:'old_1'},
  drinks:{opening:'welcome'},members:{guest:{joined:true}},
  packets:{guest:{welcome_0:makePrompt(modules.B6,'A',0,{},defaults)}},
  answers:{welcome_0:{guest:JSON.stringify({q:'Rose Milk'})},old_0:{guest:JSON.stringify({q:'Yes'})},old_1:{guest:JSON.stringify({q:'No'})}}};
 const rooms=new Map([[key,JSON.stringify(room)]]),read=()=>JSON.parse(rooms.get(key));
 const host=await page('?role=presenter&mode=local&room='+sid,rooms);
 assert.match(host.html(),/This exercise is now a draft/);
 assert.deepEqual(read(),room);
 const click=id=>host.node(id).click({currentTarget:host.node(id)});
 await click('endEarlierExercise');
 assert.equal(read().state.phase,'waiting');
 assert.equal(host.node('module').value,'B6Final');
 await click('start');
 assert.equal(read().run.module,'B6Final');
 assert.deepEqual(read().answers,room.answers);
});

test('Resuming a retired A10 session preserves its answers without starting A10B',async()=>{
 const room={owner:'rehearsal-owner',run:{id:'old',module:'A10',stage:0},state:{phase:'open',turn:'old_0'},
  members:{guest:{joined:true}},answers:{old_0:{guest:JSON.stringify({q:'Students with fever'})}}};
 const rooms=new Map([[key,JSON.stringify(room)]]);
 const host=await page('?role=presenter&mode=local&room='+sid,rooms);
 assert.match(host.html(),/Earlier workshop version/);
 assert.deepEqual(JSON.parse(rooms.get(key)),room);
});

test('An old rehearsal link in a different browser offers a sample without creating an orphan room',async()=>{
 const phone=await page('?role=participant&mode=local&room='+sid);
 assert.match(phone.html(),/another browser or has ended/);
 assert.match(phone.html(),/Try a sample on this device/);
 assert.doesNotMatch(phone.html(),/Join workshop|Session unavailable/);
 assert.equal(phone.rooms.size,0);
});

test('B5 offers Skip only when the answer field opens in normal and UV light',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 for(const version of ['A','B']){
  const phone=await page('?role=preview&mode=local&exercise=B5&version='+version);
  const fields=phone.node('fields'),visual=phone.node('visual');
  visual.remove=()=>{visual.innerHTML='';};
  assert.match(phone.html(),version==='A'?/normal light/:/UV light/);
  assert.match(fields.innerHTML,/View image/);
  assert.doesNotMatch(fields.innerHTML,/>Skip<|type="number"/);
  await phone.node('expose').click({currentTarget:phone.node('expose')});
  t.mock.timers.tick(defaults.spotTime*1000-1);
  assert.match(visual.innerHTML,/<svg/);
  assert.doesNotMatch(fields.innerHTML,/>Skip<|type="number"/);
  t.mock.timers.tick(1);
  assert.equal(visual.innerHTML,'');
  assert.match(fields.innerHTML,/type="number".*>Skip</);
  await phone.node('pass').click({currentTarget:phone.node('pass')});
  assert.match(phone.html(),version==='A'?/Try version B/:/Try version A/);
  assert.equal(phone.rooms.size,0);
 }
});

test('B4 still allows skipping before and during the timed star count',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 for(const id of ['timedSkip','viewSkip']){
  const phone=await page('?role=preview&mode=local&exercise=B4');
  if(id==='viewSkip')await phone.node('expose').click({currentTarget:phone.node('expose')});
  assert.match(phone.node('fields').innerHTML,/>Skip</);
  await phone.node(id).click({currentTarget:phone.node(id)});
  assert.match(phone.html(),/Preview complete/);
 }
});

test('B1 opens the looping animation above an immediately usable speed question on both phone paths',async()=>{
 const motion={reducedMotion:false};
 const session={getItem:k=>k.includes('participant')?'guest':k.includes('consent')?'1':null,setItem(){}};
 for(const version of ['A','B']){
  const packet=makePrompt(modules.B1,version,0,{},defaults);
  const room={members:{guest:{joined:true}},packets:{guest:{speed_0:packet}},
   state:{phase:'open',turn:'speed_0',step:1,activity:'B1'}};
  const preview=await page('?role=preview&mode=local&exercise=B1&version='+version,undefined,undefined,motion);
  const assigned=await page('?role=participant&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]),session,motion);
  for(const phone of [preview,assigned]){
   const visual=phone.node('visual').innerHTML,fields=phone.node('fields').innerHTML;
   assert.match(phone.html(),/id="visual"[\s\S]*id="fields"/);
   assert.match(visual,/<animateTransform\b[^>]*repeatCount="indefinite"/);
   assert.equal(visual.includes('#ffb12f'),version==='B');
   assert.deepEqual([...visual.matchAll(/>(30|60)<\/text>/g)].map(m=>m[1]),[version==='A'?'30':'60']);
   assert.doesNotMatch(visual,/speed-pair/);
   assert.doesNotMatch(phone.html()+fields,/View image|after it disappears|timedSkip/);
   assert.match(fields,version==='A'?/when they bumped into each other\?/:/when they smashed into each other\?/);
   assert.match(fields,/kilometres per hour\.[\s\S]*<input[^>]+type="number"/);
   assert.match(fields,phone===preview?/>Continue<\//:/>Submit answer<\//);
   assert.equal(typeof phone.node('answerForm').onsubmit,'function');
  }
 }
});

test('B1 pause and play keep the typed estimate, including on a phone set to reduce motion',async t=>{
 const saved=globalThis.FormData;
 t.after(()=>{globalThis.FormData=saved;});
 globalThis.FormData=class {constructor(form){this.get=k=>form[k];}};
 for(const reducedMotion of [false,true]){
  const svg={paused:false,pauseAnimations(){this.paused=true;},unpauseAnimations(){this.paused=false;},setCurrentTime(s){this.time=s;}};
  const packet=makePrompt(modules.B1,'B',0,{},defaults);
  const room={members:{guest:{joined:true}},packets:{guest:{speed_0:packet}},state:{phase:'open',turn:'speed_0',step:1,activity:'B1'}};
  const session={getItem:k=>k.includes('participant')?'guest':'1',setItem(){}};
  const phone=await page('?role=participant&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]),session,{reducedMotion,svg});
  const form=phone.node('answerForm'),button=phone.node('playback');
  assert.equal(svg.paused,reducedMotion);
  if(reducedMotion)assert.ok(Math.abs(svg.time-1.14)<1e-6);
  form.q='67';
  for(const paused of [!reducedMotion,reducedMotion]){
   assert.equal(button.textContent,paused?'Pause':'Play');
   button.click();
   assert.equal(svg.paused,paused);
   assert.equal(phone.node('answerForm'),form);
  }
  await form.onsubmit({target:form,preventDefault(){}});
  assert.equal(JSON.parse(phone.rooms.get(key)).answers.speed_0.guest,JSON.stringify({q:67}));
 }
});

test('A1 asks both groups to estimate area prevalence before revealing the sampling location',async()=>{
 for(const version of ['A','B']){
  const phone=await page('?role=preview&mode=local&exercise=A1&version='+version);
  const question=phone.html(),map=phone.node('visual').innerHTML,fields=phone.node('fields').innerHTML;
  assert.match(question,/<h1>Estimate the disease prevalence<\/h1>/);
  assert.match(question,/20 households and assessed one individual from each household/);
  assert.match(question,/Each dot represents one participant/);
  assert.match(map,/Disease present.*Disease absent/);
  assert.equal((map.match(/data-person="/g)||[]).length,20);
  assert.equal((map.match(/data-person="present"/g)||[]).length,version==='A'?9:1);
  assert.match(fields,/entire study area\?/);
  assert.match(fields,/Enter your estimate as a percentage/);
  assert.match(fields,/min="0" max="100"/);
  assert.doesNotMatch(question+map+fields,/neighbourhood|sample [ab]\b|Make your observation|22\.5%/i);
 }
});

test('A2 asks about workshop usefulness before revealing volunteer selection',async()=>{
 const phone=await page('?role=preview&mode=local&exercise=A2');
 const fields=phone.node('fields').innerHTML;
 assert.match(phone.html(),/<h1>Learning Systematic Reviews<\/h1>/);
 assert.match(fields,/Do you think attending a workshop is a useful way to learn how to conduct a systematic review\?/);
 assert.deepEqual([...fields.matchAll(/type="radio" name="q" value="([^"]+)"/g)].map(m=>m[1]),['Yes','No']);
 assert.doesNotMatch(phone.html()+fields,/Make your observation|volunteer selection|Would you attend|workshop-sample|Views unknown/i);
});

test('A2 shows the nested workshop sample alongside the audience results only on reveal',async()=>{
 const frame=modules.A2.frames[0];
 assert.equal(frame.showOnDashboard,true);
 assert.equal(makePrompt(modules.A2,'All',0,{},defaults).visual,undefined);
 const summary={table:{head:['Answer','Count'],rows:[['Yes',31],['No',9]]}};
 const room={state:{phase:'revealed',turn:'r_0',frame:0,result:{frame,summary}}};
 const screen=await page('?role=projector&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]));
 const html=screen.html();
 assert.match(html,/Who was available to answer\?.*All researchers.*Did not attend.*Chose to attend this workshop.*Did not answer.*Answered the poll.*Our sample/s);
 assert.equal(html.split('Views unknown').length-1,2);
 assert.doesNotMatch(html,/Group sizes are illustrative/);
 assert.match(html,/Audience aggregates.*Yes.*31.*No.*9/s);
});

async function neighbourhood(t,{preview=false,hint=false}={}){
 const images=[],original=globalThis.Image;
 prepareMedia(null);
 globalThis.Image=class {
  decode(){
   images.push(this);
   return new Promise((resolve,reject)=>{this.finish=resolve;this.fail=reject;});
  }
 };
 t.after(()=>{
  prepareMedia(null);
  if(original)globalThis.Image=original;else delete globalThis.Image;
 });
 const packet=makePrompt(modules.A5B,'All',0,{},defaults);
 const room={members:{guest:{joined:true}},packets:{guest:{roofs_0:packet}},
  state:{phase:'open',turn:'roofs_0',step:1,activity:'A5B'}};
 const initial=hint?{members:room.members,state:{phase:'waiting',turn:'none',upcoming:'A5B'}}:room;
 const session={getItem:k=>k.includes('participant')?'guest':'1',setItem(){}};
 const phone=preview?await page('?role=preview&mode=local&exercise=A5B'):
  await page('?role=participant&mode=local&room='+sid,new Map([[key,JSON.stringify(initial)]]),session);
 if(hint){
  assert.equal(images.length,3);
  assert.doesNotMatch(phone.html(),/Loading neighbourhood|The Three Red Roofs/);
  phone.rooms.set(key,JSON.stringify(room));
  phone.events.storage();
 }
 const fields=phone.node('fields'),visual=phone.node('visual');
 function loading(){
  assert.match(fields.innerHTML,/role="status"[^>]*>Loading neighbourhood…</);
  assert.doesNotMatch(fields.innerHTML,/<form|<button|type="radio"/);
  assert.equal(visual.innerHTML,'');
 }
 function complete(){
  assert.match(visual.innerHTML,/data-aerial-stage="today"/);
  for(const layer of ['houses','land','trees'])assert.ok(visual.innerHTML.includes('assets/aerial-'+layer));
  assert.doesNotMatch(fields.innerHTML,/Loading neighbourhood/);
  assert.deepEqual([...fields.innerHTML.matchAll(/type="radio" name="q" value="([^"]+)"/g)].map(m=>m[1]),['Yes','No','Unsure']);
  assert.match(fields.innerHTML,preview?/>Continue</:/>Submit answer</);
 }
 loading();
 assert.equal(images.length,3);
 return {phone,images,loading,complete,room};
}

test('A5B preloads on phones and shows the scene and choices together once the last layer decodes',async t=>{
 const {images,loading,complete}=await neighbourhood(t,{hint:true});
 images[2].finish();images[0].finish();
 await flush();
 loading();
 images[1].finish();
 await flush();
 complete();
});

test('A5B phone preview waits through a failed layer and retries without exposing a partial scene',async t=>{
 const {phone,images,loading,complete}=await neighbourhood(t,{preview:true});
 images[0].finish();images[1].finish();images[2].fail(new Error('Offline'));
 await flush();
 assert.match(phone.node('fields').innerHTML,/>Try again<.*>Skip</);
 assert.doesNotMatch(phone.node('fields').innerHTML,/type="radio"/);
 assert.equal(phone.node('visual').innerHTML,'');
 await phone.node('imageRetry').click({currentTarget:phone.node('imageRetry')});
 loading();
 assert.equal(images.length,4);
 assert.equal(images[3].src,images[2].src);
 images[3].finish();
 await flush();
 complete();
});

test('A5B never reopens a question that closed while the neighbourhood was loading',async t=>{
 const {phone,room,images}=await neighbourhood(t);
 room.state.phase='closed';
 phone.rooms.set(key,JSON.stringify(room));
 phone.events.storage();
 images.forEach(image=>image.finish());
 await flush();
 assert.match(phone.html(),/Please look at the projector/);
 assert.equal(phone.node('visual').innerHTML,'');
 assert.doesNotMatch(phone.node('fields').innerHTML,/type="radio"/);
});

test('B9 shows the same unmarked image and one independent interpretation question to both groups',async t=>{
 const saved=globalThis.FormData;
 t.after(()=>{globalThis.FormData=saved;});
 globalThis.FormData=class {constructor(form){this.get=k=>form[k];}};
 const images=[];
 for(const [arm,reading,opposite] of [['A','negative','Positive'],['B','positive','Negative']]){
  const phone=await page('?role=preview&mode=local&exercise=B9&version='+arm);
  assert.ok(phone.html().includes('An expert marked this test as <strong>'+reading+'</strong>.'));
  const fields=phone.node('fields').innerHTML;
  const image=phone.node('visual').innerHTML;
  assert.match(image,/rapid-test\.webp/);
  images.push(image);
  assert.doesNotMatch(phone.html()+fields+image,/how many|one line|two lines|faint|scripted/i);
  assert.ok(fields.includes('In your opinion, is this test positive or negative?'));
  assert.deepEqual([...fields.matchAll(/type="radio" name="q" value="([^"]+)"/g)].map(m=>m[1]),['Positive','Negative']);
  await phone.node('answerForm').onsubmit({target:{q:opposite},preventDefault(){}});
  assert.match(phone.html(),/Preview complete/);
 }
 assert.equal(images[0],images[1]);
});

test('Contextual headings appear on phones for each group and every assigned round',async()=>{
 const titles={
  A1:'Estimate the disease prevalence',
  A2:'Learning Systematic Reviews',
  A3:'Assessing Aircraft Damage',
  A5B:'The Three Red Roofs',
  A6:'Five Years After Starting Treatment',
  A8:'Physiotherapy follow-up',
  A10B:'Helmets and Leg Injuries',
  B1:'Estimating Vehicle Speed',
  B2:'You’re the Examiner',
  B3:'Rate the Painting',
  B4:'Count the Stars',
  B5:'Count the Blood Spots',
  B7:'Handwashing Before Meals',
  B8:'Headaches in the Past 30 Days',
  B9:'Reading a Rapid Test',
  B10:'Mapping Dengue Cases',
  B11:'Investigating a Food Poisoning Outbreak',
  C1:'Which hospital gets the award?',
  D1:'Mobile Phones and Sleep'
 };
 const session={
  getItem(k){return k==='biaslab.participant.'+sid?'guest':k==='biaslab.consent.'+sid?'1':null;},
  setItem(){}
 };
 const screens=new Set();
 for(const [id,title] of Object.entries(titles)){
  const m=modules[id];
  for(const arm of m.arms||['All']){
   const preview=await page('?role=preview&mode=local&exercise='+id+'&version='+arm);
   assert.ok(preview.html().includes('<h1>'+title+'</h1>'),id+' preview '+arm);
   assert.doesNotMatch(preview.html(),/\bQuestion\s+\d+\b/i,id+' preview '+arm);
   for(let s=0;s<(m.stages||1);s++){
    const packet=makePrompt(m,arm,s,previewInput(m,arm,s).own,defaults);
    if(!packet)continue;
    const turn=id+'_'+s;
    const room={members:{guest:{joined:true}},packets:{guest:{[turn]:packet}},state:{phase:'open',turn,step:s+1}};
    const phone=await page('?role=participant&mode=local&room='+sid,new Map([[key,JSON.stringify(room)]]),session);
    assert.ok(phone.html().includes('<h1>'+title+'</h1>'),turn+' '+arm);
    assert.doesNotMatch(phone.html(),/Make your observation|\bQuestion\s+\d+\b/i,turn+' '+arm);
    for(const screen of [preview,phone]){
     const fields=screen.node('fields').innerHTML;
     assert.doesNotMatch(screen.html()+fields,/Please do not enter names|contact details|identifying information/i,turn+' '+arm);
     if(packet.sensitive){
      assert.doesNotMatch(screen.html(),/Optional\./);
      assert.match(fields,/>Skip<\/button>/);
      if(id==='B7'||id==='B8')assert.match(fields,/value="Yes".*value="No"/);
     }
    }
    screens.add(turn);
   }
  }
 }
 assert.equal(screens.size,24);
});

test('A7 introduces scoring, harder questions, stopping and privacy before the first answer',async()=>{
 const packet=makePrompt(modules.A7,'All',0,{},defaults);
 const room={members:{guest:{joined:true}},packets:{guest:{start_0:packet}},
  state:{phase:'open',turn:'start_0',step:1,poll:'A7'}};
 const rooms=new Map([[key,JSON.stringify(room)]]);
 const session={getItem:k=>k.includes('participant')?'guest':'1',setItem(){}};
 const hostPreview=await page('?role=preview&mode=local&exercise=A7');
 const phone=await page('?role=participant&mode=local&room='+sid,rooms,session);
 const projector=await page('?role=projector&mode=local&room='+sid,rooms);
 for(const screen of [hostPreview,phone]){
  assert.match(screen.html(),/Level 1 of 3/);
  assert.match(screen.node('fields').innerHTML,/select people with and without a disease.*Odds ratio/s);
  assert.doesNotMatch(screen.html(),/\bQuestion\s+\d+\b/i);
 }
 for(const screen of [hostPreview,phone,projector]){
  const html=screen.html().replace(/<[^>]+>/g,' ');
  assert.match(html,/You start with +3 points/);
  assert.match(html,/gain 1 point for each correct answer and lose 2 points for each wrong answer/);
  assert.match(html,/next question will be harder/);
  assert.match(html,/Skip +at any level to end the challenge and keep your current score/);
  assert.match(html,/Your individual score won’t be shown to the group/);
 }
 assert.match(phone.html(),/You start with.*id="fields"/s);
 assert.doesNotMatch(projector.html(),/past exposure|Odds ratio|Final score|Your score ·|class="choice"/);
 assert.match(phone.node('fields').innerHTML,/>Skip<\/button>/);
 await hostPreview.node('pass').click({currentTarget:hostPreview.node('pass')});
 assert.match(hostPreview.html(),/Final score · 3 points/);
 assert.match(hostPreview.html(),/0 of 3 answered/);
});

test('B15 shows the account first and removes both the statement and the illness label before answering',async()=>{
 for(const [arm,cue] of [['A','developed diarrhoea'],['B','remained well']]){
  const phone=await page('?role=preview&mode=local&exercise=B15&version='+arm);
  const fields=phone.node('fields');
  assert.ok(fields.innerHTML.includes(cue));
  assert.match(fields.innerHTML,/I filled my bottle.*Show question/s);
  assert.match(fields.innerHTML,/Read the account carefully\.<\/p>/);
  assert.doesNotMatch(fields.innerHTML,/did the student drink|type="radio"|Cannot determine|will disappear/i);
  const next=phone.node('showQuestion');
  await next.click({currentTarget:next});
  assert.doesNotMatch(phone.html()+fields.innerHTML,/I filled|diarrhoea|remained well|Interview record|Show question/i);
  assert.match(fields.innerHTML,/Did the student drink water from the kiosk\?/);
  assert.doesNotMatch(fields.innerHTML,/Based on this statement/i);
  assert.deepEqual([...fields.innerHTML.matchAll(/type="radio" name="q" value="([^"]+)"/g)].map(x=>x[1]),['Yes','No','Cannot determine']);
  await phone.node('pass').click({currentTarget:phone.node('pass')});
  assert.match(phone.html(),/Preview complete/);
 }
});

test('B15 survives a participant refresh, resets for a new turn and ignores an old button after closing',async()=>{
 const store=new Map([['biaslab.participant.'+sid,'guest'],['biaslab.consent.'+sid,'1']]);
 const session={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const link='?role=participant&mode=local&room='+sid;
 const packet=makePrompt(modules.B15,'B',0,{},defaults);
 const room={members:{guest:{joined:true}},packets:{guest:{r_0:packet,next_0:packet}},state:{phase:'open',turn:'r_0',step:1,activity:'B15'}};
 const rooms=new Map([[key,JSON.stringify(room)]]);
 const first=await page(link,rooms,session);
 const next=first.node('showQuestion');
 await next.click({currentTarget:next});
 assert.match(first.node('fields').innerHTML,/Submit answer/);
 assert.equal(JSON.parse(rooms.get(key)).answers,undefined);
 const phone=await page(link,rooms,session);
 const fields=phone.node('fields');
 assert.match(fields.innerHTML,/Did the student drink.*Submit answer/s);
 assert.doesNotMatch(phone.html()+fields.innerHTML,/bottle|remained well|Show question/);
 room.state.turn='next_0';
 rooms.set(key,JSON.stringify(room));phone.events.storage();
 assert.match(fields.innerHTML,/remained well.*I filled my bottle.*Show question/s);
 const stale=phone.node('showQuestion');
 room.state.phase='closed';
 rooms.set(key,JSON.stringify(room));phone.events.storage();
 await stale.click({currentTarget:stale});
 assert.match(phone.html(),/Please look at the projector/);
 assert.doesNotMatch(fields.innerHTML,/type="radio"/);
 assert.equal(store.has('biaslab.viewed.'+sid+'.next_0'),false);
});
