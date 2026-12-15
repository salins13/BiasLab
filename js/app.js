import {openingChoices,mountDrinks,privateMessage,comparison,countersHTML} from './drinks.js';
import {helmetFrame} from './helmets.js';
import {helmetAnalysis,helmetControls,helmetDAG} from './helmet-dag.js';
import {mountCollision} from './collision.js';
import {mountStreet} from './street.js';
import {mountFollowup} from './followup.js';
import {mountStudy,studyExplanation,updateStudy} from './study-charts.js';
import {drawRows} from './sampling.js';
import {sleepFrame,sleepView} from './sleep.js';
import {mountHospitalMotion} from './hospital.js';
import {targetKey} from './scenes.js';
import {pilotFields,workshopActions,previewInput,projectorSummary,facilitatorNotes,handwashingView} from './presentation.js';
import {modules,workshopSections,defaults,references,itemNotes,teachingCards,makePrompt,quizFeedback,quizPoints,quizReview,quizReward,quizPenalty} from './modules.js';
import {asObj,SKIP,allocate,parse,valid,clean,fmt,pct,percent} from './core.js';
import {renderVisual} from './visuals.js';
import {localStore,firebaseStore,code} from './store.js';
import {consent} from './entry.js';
import {decodePrompt,phoneState} from './packets.js';
import {quizPath,quizAdvances,quizPromptFor} from './challenge.js';
import {selfPaced,supportsSelfPacing,hasFollowup,pairedFollowup,progressKey,progressForTurn,stepSubmission,followupHistory,readFollowup} from './progress.js';
import {isNeighbourhood,prepareMedia,readyVisual} from './media.js';
const app=document.querySelector('#app'), roleText=document.querySelector('#role');
const query=new URLSearchParams(location.search),role=query.get('role'),local=query.get('mode')==='local';
// Phones and projectors do not load the presenter’s analysis or room controls.
const {teachingNoteHTML}=role==='presenter'?await import('./presenter-notes.js'):{};
const {summarize,simulate,roundData,quizFrame,quizCounts,simulateChallenge,followupAdvances,followupCounts,simulateFollowup,handwashingFrame}=role==='presenter'?await import('./results.js'):{};
const {shareProjection,watchProjection}=!local&&['presenter','projector'].includes(role)?await import('./projection.js'):{};
let sid=query.get('room')||'', backend, connected=true;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const row=x=>'<div class="row">'+x+'</div>';
const panel=x=>'<section class="panel">'+x+'</section>';
const heading=(tag,title,desc='')=>(tag?'<p class="eyebrow">'+escape(tag)+'</p>':'')+'<h1>'+escape(title)+'</h1>'+(desc?'<p>'+escape(desc)+'</p>':'');
const btn=(name,id,secondary=false,off=false)=>'<button type="button" id="'+id+'" '+(secondary?'class="secondary" ':'')+(off?'disabled':'')+'>'+escape(name)+'</button>';
const el=id=>document.getElementById(id);
function error(err){const box=el('status');if(box){box.className='notice';box.textContent=err?.message||String(err);}else app.innerHTML=panel(heading('BiasLab','Could not continue',err?.message||String(err))+'<a href="./">Return home</a>');}
function bind(id,action){el(id)?.addEventListener('click',async e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;try{await action(e);}catch(err){error(err);}finally{if(b.isConnected)b.disabled=false;}});}
function url(r,id=sid,mode=local){const u=new URL('./',location.href);u.searchParams.set('role',r);
 const build=document.documentElement?.dataset?.build;
 if(build)u.searchParams.set('v',build);if(mode)u.searchParams.set('mode','local');if(id)u.searchParams.set('room',id);return u.href;}
const link=(name,dest)=>'<a class="button secondary" href="'+escape(dest)+'">'+escape(name)+'</a>';
const stageKey=(run,s)=>run.id+'_'+s;
const empty=()=>({phase:'waiting',turn:'none'});
let qrLoaded;
function qr(value,node){if(!node)return;if(!qrLoaded)qrLoaded=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});qrLoaded.then(()=>{if(node.isConnected)new window.QRCode(node,{text:value,width:164,height:164,correctLevel:window.QRCode.CorrectLevel.M});}).catch(()=>{node.textContent='QR unavailable. Use the link instead.';});}
function previewUrl(id,version){
 const u=new URL(url('preview','',true));
 u.searchParams.set('exercise',id);
 if(version)u.searchParams.set('version',version);
 return u.href;
}
const workshopOrder=Object.keys(modules);
const nextExercise=id=>workshopOrder[workshopOrder.indexOf(id)+1];
const exerciseLabel=id=>id==='B6Final'?'B6 · Closing':id;
function exerciseOptions({showCodes=false}={}){
 const option=id=>'<option value="'+id+'">'+(showCodes?exerciseLabel(id)+' · ':'')+escape(modules[id].title)+'</option>';
 return workshopSections.map(({label,previewLabel=label,ids})=>
  '<optgroup label="'+escape(showCodes?label:previewLabel)+'">'+ids.map(option).join('')+'</optgroup>').join('');
}
function missingRehearsal(){
 app.innerHTML=panel(heading('Local rehearsal','This rehearsal is in another browser or has ended','To join an existing rehearsal, use Open participant view in the browser where you created it. A live workshop is needed to send answers from another device.')+
 row(link('Try a sample on this device',previewUrl('A1'))+link('Start a new rehearsal',url('presenter','',true))));
}
function displayTable(t){return t?.rows?.length?'<div class="scroll"><table><thead><tr>'+t.head.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+t.rows.map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+escape(x??'—')+'</td>':'<th scope="row">'+escape(x??'—')+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>':'';}
function closedVotes(st){
 if(!st?.votes)return '';
 if(st.activity!=='A2')return hospitalVotes(st);
 const field=makePrompt(modules.A2,'All',0,{},defaults).fields[0];
 const rows=Object.values(asObj(st.votes.table?.rows));
 const counts=field.options.map(option=>Number(rows.find(r=>r[1]===option)?.[2])||0);
 const total=counts.reduce((n,x)=>n+x,0);
 const bars=total?field.options.map((option,i)=>{
  const count=counts[i];
  return '<div class="ws-vote"><strong>'+escape(option)+'</strong><span>'+count+' ('+pct(count,total)+')</span>'+
   '<div aria-hidden="true"><div class="bar" style="width:'+percent(count,total)+'%"></div></div></div>';
 }).join(''):'';
 return '<section class="ws-results"><h2>Audience results</h2><p>'+escape(field.text)+'</p>'+
  (total?bars+'<p class="muted">'+total+(total===1?' response':' responses')+' · Skips excluded</p>':'<p>No responses to show.</p>')+'</section>';
}
function hospitalVotes(st){
 if(!st?.votes)return '';
 return '<section class="hc-votes"><h2>'+(st.step===1?'Round 1 votes':'Votes before and after seeing severity')+'</h2>'+displayTable(st.votes.table)+(st.votes.pairedVotes?'<p>'+escape(st.votes.pairedVotes)+'</p>':'')+'</section>';
}
// A single common question can be projected. The two B15 notes stay private.
const sharedQuestions=['A11','A3','A5B','A8','A10B','B14','C2','D2'];
const sharedPolls=['A7','C1',...sharedQuestions];
const neighbourhoodLoading='<p role="status">Loading neighbourhood…</p>';
// The projector and presenter can change frames mid-download. Only the
// original, still-visible loading message may be replaced on completion.
function showScene(root,visual,draw){
 const pending=(isNeighbourhood(visual)||visual?.kind==='aircraft')&&readyVisual(visual);
 if(!pending){draw();return;}
 root.innerHTML=isNeighbourhood(visual)?neighbourhoodLoading:'<p role="status">Loading image…</p>';
 const notice=root.firstElementChild;
 const current=()=>root.isConnected!==false&&root.firstElementChild===notice;
 pending.then(()=>{if(current())draw();},err=>{
  if(!current())return;
  root.innerHTML='<p role="alert">'+escape(err.message)+'</p><button type="button">Try again</button>';
  root.querySelector('button').onclick=()=>showScene(root,visual,draw);
 });
}
function showSharedQuestion(id,step){
 const m=modules[id];
 // The projector gets the rules only. No individual score is projected.
 if(id==='A7'){app.innerHTML=panel(heading((local?'Rehearsal · ':'')+'How to play',m.title)+quizIntro());return;}
 const p=makePrompt(m,'All',step-1,{},defaults);
 const title=heading(local?'Rehearsal':'',p.questionTitle,p.caption);
 if(sharedQuestions.includes(id)){
  showScene(app,p.visual,()=>{
   const diagram='<div class="stimulus">'+renderVisual(p.visual)+'</div>';
   const question='<p><strong>'+escape(p.fields[0].text)+'</strong></p>';
   app.innerHTML=panel(id==='A3'
    ?'<div class="aircraft-poll"><div>'+title+question+'</div>'+diagram+'</div>'
    :title+diagram+question);
  });
  return;
 }
 app.innerHTML=panel('<div class="hc-poll">'+title+'<div class="stimulus">'+renderVisual(p.visual)+'</div><p class="hc-q"><strong>'+escape(p.fields[0].text)+'</strong></p></div>');
 mountHospitalMotion(app);
}
function revealFrameHTML(frame,summary){
 if(frame.handwashing)return handwashingView(frame,escape);
 const kind=frame.visual?.kind;
 if(kind==='bloodSpots'){
  return '<div class="stimulus">'+renderVisual(frame.visual)+'</div>'+frame.text.split('\n\n').map(text=>'<p>'+escape(text)+'</p>').join('');
 }
 if(kind==='collisionPair'){
  const motion=frame.visual.playback==='replay'||!matchMedia('(prefers-reduced-motion: reduce)').matches;
  return '<div class="stimulus">'+renderVisual(frame.visual,{motion})+'</div><p>'+escape(frame.text)+'</p>';
 }
 if(kind==='study'){
  const explanation='<p class="study-explanation">'+escape(studyExplanation(frame))+'</p>';
  if(frame.visual.name==='kiosk')return summaryHTML(summary)+explanation;
  const votes=summary?'<details><summary>Audience votes</summary>'+summaryHTML(summary)+'</details>':'';
  return '<div class="stimulus">'+renderVisual(frame.visual)+'</div>'+explanation+votes;
 }
 if(kind==='helmets')return helmetAnalysis(frame.visual)||renderVisual(frame.visual);
 if(kind==='rowSample')return renderVisual(frame.visual);
 if(kind==='street'||kind==='followup'){
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  return renderVisual(frame.visual,{motion})+(frame.text?'<p>'+escape(frame.text)+'</p>':'');
 }
 return (frame.visual?'<div class="stimulus">'+renderVisual(frame.visual)+'</div>':'')+'<p>'+escape(frame.text)+'</p>'+displayTable(frame.table);
}
function mountReveal(root,frame){
 if(frame?.visual?.kind==='street')mountStreet(root);
 if(frame?.visual?.kind==='followup')mountFollowup(root);
}
const mapOnly=frame=>frame?.visual?.kind==='hotspotReview';
// Old stored reveals used showOnDevices. Only the two presenter views
// consume this display hint, including when resuming an older session.
const dashboardFrame=f=>f?.showOnDashboard??f?.showOnDevices;
function dashboardReveal(st){
 const f=st?.result?.frame;
 if(st?.phase!=='revealed'||st.teach||!dashboardFrame(f))return '';
 const content=isNeighbourhood(f.visual)&&typeof Image==='function'?'<div id="dashboardScene"></div>':revealFrameHTML(f,st.result.summary);
 return '<section class="released-map"><h2>'+escape(f.title)+'</h2>'+content+'</section>';
}
function summaryHTML(s){if(!s)return '';let html=displayTable(s.table)+Object.values(asObj(s.extraTables)).map(t=>'<h3>'+escape(t.title)+'</h3>'+displayTable(t)).join('');
 const bars=Object.values(asObj(s.bars));if(bars.length)html+='<details><summary>Show response distribution</summary>'+bars.map(([name,n,p])=>'<div><span>'+escape(name)+' · '+escape(n)+' ('+escape(fmt(p))+'%)</span><div class="bar" style="width:'+Math.max(0,Math.min(100,Number(p)||0))+'%"></div></div>').join('')+'</details>';
 const clouds=Object.values(asObj(s.clouds));if(clouds.length)html+='<div class="grid">'+clouds.map(c=>panel('<h3>'+escape(c.group)+'</h3><p>Analyzable responses: '+escape(c.n??'suppressed')+' / '+escape(c.offered??'suppressed')+' assigned<br>Recall any food: '+escape(c.remember)+'<br>Mean items: '+escape(c.meanItems)+'</p><div class="cloud">'+Object.values(asObj(c.terms)).map(([w,p])=>'<span style="font-size:'+(.9+Math.sqrt(Number(p)/100)*1.9)+'em">'+escape(w)+' <small>'+fmt(p)+'%</small></span>').join('')+'</div>')).join('')+'</div>';return html;}
function teachingHTML(card,ref){if(!card)return '';return '<p><strong>Designs</strong> · '+escape(card.design)+'</p><p><strong>Prevent or minimize</strong> · '+escape(card.prevent)+'</p><p><strong>Review the report</strong> · '+escape(card.review)+'</p><p><strong>Qualification</strong> · '+escape(card.caveat)+'</p>'+
 [['obs','Observational cohort / cross-sectional'],['cc','Case-control']].map(([k,n])=>{const ids=Object.values(asObj(card.items?.[k]));return ids.length?'<p><strong>NHLBI '+n+'</strong> · '+ids.map(i=>'Q'+i+' '+escape(itemNotes[k][i])).join(' · ')+'</p>':'';}).join('')+
 '<p class="muted">Use design-appropriate judgment. Not reported, cannot determine and not applicable are distinct. Do not count Yes / No boxes as a score.</p>'+
 (ref?'<p><a href="'+escape(references[ref]?.[1])+'" target="_blank" rel="noopener">'+escape(references[ref]?.[0])+'</a></p>':'');
}

async function presenter(){
 roleText.textContent=local?'Presenter · Rehearsal':'Presenter · Live';
 let room,hintTimer,selected='B6',opts={...defaults},queued=false,busy=false,notice='',stopWatching,statsKey='',hostShell=false,autoFailed=false;
 let feed,projected,online=false,automatic;
 function broadcast(){
  if(!room?.state||!online||busy||previousRun(room))return;
  const version=JSON.stringify(room.state);
  if(projected!==version){feed?.send(room.state);projected=version;}
 }
 function stopFeed(){feed?.stop();feed=null;projected=null;}
 if(!local){
  const raw=backend;
  backend=(await import('./live.js')).livePresenter(raw);
  raw.watch('.info/connected',value=>{
   online=Boolean(value);
   if(!online)stopFeed();
   else if(sid&&room){feed??=shareProjection(sid,backend.user);broadcast();}
  });
 }
 function queue(task){if(automatic)return automatic.then(()=>queue(task));if(busy)throw new Error('Another presenter action is in progress.');busy=true;return Promise.resolve().then(task).finally(()=>{busy=false;broadcast();syncSoon();});}
 // Keep previous questions and saved choices separate from the current answer key.
 function previousRun(live){
  const r=live?.run;
  return r&&(!Object.hasOwn(modules,r.module)||
   (r.module==='A7'&&r.quizVersion!==modules.A7.quizVersion)||
   (r.module==='B6'&&r.id!==live.drinks?.opening)||
   (r.module==='B6Final'&&(r.id!==live.drinks?.closing||r.opening!==live.drinks?.opening)));
 }
 function automaticAdvances(live){
  return hasFollowup(live.run.module)?followupAdvances(live):quizAdvances(live);
 }
 function syncSoon(){
  if(queued||busy||autoFailed||!room?.run||previousRun(room)||!['open','closed'].includes(room?.state?.phase))return;
  // Advance individual phones without changing the room-wide turn.
  if(room.format===2||selfPaced(room.run)){
   if(room.state.phase!=='open'||room.run.stage!==0||room.run.module==='B6Final')return;
   const joined=Object.keys(asObj(room.members)).some(uid=>!Object.hasOwn(room.run.assign||{},uid));
   if(!joined&&!Object.keys(automaticAdvances(room)).length)return;
  }
  queued=true;
  setTimeout(async()=>{
   queued=false;if(busy)return;
   busy=true;const before=room;
   automatic=distribute().catch(e=>{autoFailed=true;error(e);});
   try{await automatic;}
   finally{automatic=null;busy=false;broadcast();if(room!==before)syncSoon();}
  },40);
 }
 async function attach(id){
  room=null;sid=id;selected='B6';
  history.replaceState(null,'',url('presenter'));
  stopWatching?.();stopFeed();hostShell=false;autoFailed=false;statsKey='';
  let redraw;
  stopWatching=backend.watch(sid,v=>{
   const previous=room;
   room=v;
   if(!v){stopFeed();hostShell=false;home();return;}
   if(v.owner!==backend.user){error(new Error('This is not your session.'));return;}
   if(online)feed??=shareProjection(sid,backend.user);
   // Coalesce only the visible counter during bursts. Incoming answers and
   // presenter actions always use the latest complete data, even off screen.
   if(v.format===2&&previous?.state?.phase==='open'&&v.state.phase==='open'&&
      previous.state.turn===v.state.turn&&typeof requestAnimationFrame==='function'){
    redraw??=requestAnimationFrame(()=>{
     redraw=null;
     if(room&&sid===id&&room.state?.phase==='open')render();
    });
   }else render();
   broadcast();syncSoon();
  },err=>{stopFeed();error(err);});
 }
 function home(){app.innerHTML=panel(heading(local?'Rehearsal mode · mock only':'Live workshop','Presenter dashboard',local?'Open all three views in this browser. A phone can preview questions independently. To collect answers from other devices, use a live workshop.':'Create a workshop or resume an existing one you own.')+'<p id="status"></p>'+row(btn('Create session','create')+'<input id="resume" placeholder="Room code" aria-label="Room code">'+btn('Resume session','resumeBtn',true)));
 bind('create',async()=>{const id=code();await backend.patch(id,{'':{owner:backend.user,state:empty()}});await attach(id);});
 bind('resumeBtn',async()=>{const id=el('resume').value.trim();if(!/^[a-f0-9]{24}$/.test(id))throw new Error('Enter a valid room code.');await attach(id);});}
 function readOptions(){for(const [k,,min,max] of pilotFields[selected]||[]){const input=el('opt_'+k);if(!input?.checkValidity()||input.value==='')throw new Error('Choose a pilot setting between '+min+' and '+max+'.');opts[k]=Number(input.value);}}
 function pilot(){
  if(local)updatePreview();
  const m=modules[selected],arms=m.arms||['All'],rounds=m.stages||1;
  el('pilot').innerHTML='<div class="pilot-options">'+(pilotFields[selected]||[]).map(([k,label,min,max])=>'<label>'+escape(label)+'<input id="opt_'+k+'" type="number" min="'+min+'" max="'+max+'" step="1" value="'+opts[k]+'" required></label>').join('')+'</div><div class="row">'+(rounds>1?'<label>Question <select id="previewRound">'+Array.from({length:rounds},(_,i)=>'<option>'+(i+1)+'</option>').join('')+'</select></label>':'')+(arms.length>1?'<label>Version <select id="previewArm">'+arms.map(a=>'<option>'+a+'</option>').join('')+'</select></label>':'')+btn('Preview participant view','preview',true)+'</div><div id="previewBox"></div>';
  bind('preview',()=>{readOptions();const a=el('previewArm')?.value||arms[0],s=Number(el('previewRound')?.value||1)-1,x=previewInput(m,a,s),p=makePrompt(m,a,s,x.own,opts);
   if(p?.drinkGroup){
    el('previewBox').innerHTML='<fieldset class="preview-fields drinks" disabled>'+countersHTML()+'</fieldset>'+privateMessage(a,p.fields[0].options[0]);
    return;
   }
   const box=el('previewBox');
   if(readOnce(p)){
    box.innerHTML='<section class="preview"><p class="eyebrow">Participant preview</p><h2>'+escape(p.questionTitle)+'</h2><div id="previewStep">'+accountHTML(p)+'</div></section>';
    bind('showQuestion',()=>{el('previewStep').innerHTML=formHTML(p,true);});
    return;
   }
   showScene(box,p?.visual,()=>{
    box.innerHTML=p?'<section class="preview"><p class="eyebrow">Participant preview'+(p.preselected?' · Example first answer is '+escape(p.preselected):'')+(p.duration?' · '+p.duration/1000+' seconds':'')+'</p>'+(p.questionTitle?'<h2>'+escape(p.questionTitle)+'</h2>':'')+(p.quiz?.previous?quizDecision(p.quiz,true):'')+(p.quiz?scorePanel(p.quiz):'')+'<p class="question-context">'+questionCaption(p)+'</p>'+(p.visual?'<div class="stimulus">'+renderVisual(p.visual,{motion:p.visual.kind==='cars'})+'</div>':'')+formHTML(p,true)+'</section>':'<p class="muted">This version does not receive a question at this step.</p>';
    if(p?.visual?.kind==='cars')mountCollision(box.querySelector('.stimulus'));
   });
  });
 }
 function updatePreview(){
  const dest=previewUrl(selected);
  const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  el('phonePreview').innerHTML='<h3>Phone preview</h3>'+
   (loopback?'<p class="muted">Use a hosted site to scan from another device.</p>':'<div id="qr"></div>')+
   '<p class="muted">Try '+escape(modules[selected].title)+' from the first question with default settings. Answers stay on the phone and won’t appear here.</p>'+
   '<a href="'+escape(dest)+'" target="_blank" rel="noopener">Open preview</a>';
  if(!loopback)qr(dest,el('qr'));
 }
 function accessPanel(){
  const participantLink='<a target="_blank" rel="noopener" href="'+escape(url('participant'))+'">Open participant view</a>';
  const projectLink='<a class="button secondary" target="_blank" rel="noopener" href="'+escape(url('projector'))+'">Open projector</a>';
  const roomCode='<details><summary>'+(local?'Local room code':'Room code')+'</summary><code>'+escape(sid)+'</code></details>';
  if(local)return panel('<p class="eyebrow">Local rehearsal</p><h2>In this browser</h2><p>Open these tabs here to see responses on this dashboard.</p>'+
   row(participantLink+projectLink)+'<div id="phonePreview"></div>'+roomCode);
  return panel('<p class="eyebrow">Audience access</p><h2>Join & project</h2><div id="qr"></div><p>'+participantLink+'</p>'+row(btn('Copy join link','copy',true)+projectLink)+roomCode);
 }
 function shell(){hostShell=true;selected=room.run?.module||selected;const grouped=exerciseOptions({showCodes:true});app.innerHTML=
 '<div class="presenter-layout">'+panel(heading(local?'Rehearsal · mock only':'Live workshop','Run the workshop')+'<p id="status" role="status" class="workshop-message"></p><label for="module" class="field-label">Demonstration</label><select id="module">'+grouped+'</select><div id="controls" class="current-step"></div><p id="stats" class="muted workshop-stats"></p><details id="currentTools"><summary>More demonstration actions</summary><div id="extraActions"></div></details>')+
 accessPanel()+'</div>'+
 panel('<details><summary>Preview & pilot settings</summary><div id="pilot"></div></details>'
 +(local?'<details><summary>Rehearsal tools</summary><label>Mock response pattern <select id="mockMode"><option value="neutral">Neutral</option><option value="contrast">Contrasting numeric responses</option><option value="sparse">Low response</option></select></label>'+row(btn('Add 40 mock participants','mock',true)+btn('Generate mock responses','generate',true))+'</details>':'')+
 '<details><summary>Session management</summary>'+row(btn('Export aggregates','export',true)+btn('Reset workshop','reset',true)+btn('Delete workshop data','delete',true))+'</details>'+
 '<details><summary>Teaching references</summary>'+Object.values(references).map(([t,u])=>'<p><a target="_blank" rel="noopener" href="'+escape(u)+'">'+escape(t)+'</a></p>').join('')+teachingCards.map(([t,d])=>'<p><strong>'+escape(t)+'</strong> · '+escape(d)+'</p>').join('')+'</details>');
 if(!local){
  qr(url('participant'),el('qr'));
  bind('copy',async()=>{await navigator.clipboard.writeText(url('participant'));el('status').textContent='Join link copied.';});
 }
 el('module').value=selected;el('module').onchange=e=>{try{readOptions();}catch{}selected=e.target.value;statsKey='';pilot();render();
  // During a pause the selection can prepare artwork before the poll opens.
  clearTimeout(hintTimer);
  const rehearsalHint=local&&(selected==='A5B'||room?.state.upcoming==='A5B');
  if((rehearsalHint||room?.format===2)&&room.state.phase!=='open'){
   const session=sid,choice=selected;
   hintTimer=setTimeout(()=>{
    if(sid===session&&!busy&&room&&room.state.phase!=='open'&&choice===selected)
     backend.patch(sid,{'state/upcoming':choice}).catch(error);
   },250);
  }};pilot();
 bind('mock',()=>queue(async()=>{const changes={};for(let i=0;i<40;i++)changes['members/mock_'+code()]={joined:true,mock:true};await backend.patch(sid,changes);}));
 bind('generate',()=>queue(async()=>{const latest=await backend.get(sid);if(latest.state.phase!=='open')throw new Error('Open a question first.');await distribute(latest);const current=await backend.get(sid),r=current.run;const ids=Object.keys(asObj(current.members)).filter(u=>current.members[u].mock&&!current.answers?.[current.state.turn]?.[u]);if(selfPaced(r)){
  const fresh=ids.filter(uid=>!current.answers?.[progressKey(r.id)]?.[uid]),mode=el('mockMode').value;
  const writes=hasFollowup(r.module)?simulateFollowup(r,fresh,current,mode):simulateChallenge(r,fresh,mode);
  if(Object.keys(writes).length)await backend.patch(sid,writes);
  else el('status').textContent='No eligible mock answers generated.';
  return;
 }
 const v=simulate(modules[r.module],r,ids,r.stage,current,el('mockMode').value);
 const changes=Object.fromEntries(Object.entries(v).map(([u,value])=>['answers/'+current.state.turn+'/'+u,value]));if(Object.keys(changes).length)await backend.patch(sid,changes);else el('status').textContent='No eligible mock answers generated.';}));
 bind('export',async()=>{const saved=await backend.get(sid+'/exports');const data=Object.values(asObj(saved)).map(({module,title,summary})=>({module,title,summary}));const a=document.createElement('a');a.download='biaslab-'+(local?'mock-':'')+'aggregates.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({mode:local?'mock rehearsal':'live',data},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 bind('reset',()=>queue(async()=>{if(confirm('Clear responses, prompts and results for this workshop? The join link and members will remain.')){
  await backend.patch(sid,{run:null,wedding:null,drinks:null,packets:null,answers:null,feedback:null,exports:null,state:empty()});
  selected='B6';el('module').value=selected;pilot();render();
 }}));
 bind('delete',()=>queue(async()=>{if(confirm('Permanently delete this workshop and invalidate its join link?')){await backend.patch(sid,{'':null});stopWatching?.();stopFeed();room=null;sid='';hostShell=false;statsKey='';history.replaceState(null,'',url('presenter'));home();}}));}
 function render(){if(previousRun(room)){
  if(['A4','A5','E1'].includes(room.run.module)){
   const previousId=room.run.id;
   app.innerHTML=panel(heading('Earlier workshop version','This exercise is now a draft','Your responses are saved. End the exercise to continue in this room.')+btn('End earlier exercise','endEarlierExercise')+'<p id="status"></p>');
   bind('endEarlierExercise',()=>queue(async()=>{
    const current=await backend.get(sid);
    if(current.run?.id!==previousId)return;
    hostShell=false;statsKey='';
    const recall=current.drinks?.opening&&!current.drinks.closing&&Object.keys(openingChoices(current,current.drinks.opening)).length;
    selected=current.run.module==='E1'?(recall?'B6Final':workshopOrder.at(-2)):'A5B';
    await clear(false);
   }));
   return;
  }
  if(room.run.module==='A7'){
   app.innerHTML=panel(heading('Methodology challenge','This challenge used earlier questions','The answers are saved. End this challenge to continue in the same room with the new questions.')+btn('End earlier challenge','endEarlierQuiz')+'<p id="status"></p>');
   bind('endEarlierQuiz',()=>queue(async()=>{
    const current=await backend.get(sid);
    if(current.run?.module!=='A7'||!previousRun(current))return;
    hostShell=false;statsKey='';selected='A7';
    await clear(false);
   }));
   return;
  }
  app.innerHTML=panel(heading('Earlier workshop version','This exercise has changed','Your previous responses are preserved. Use a new session for the revised exercises.')+link('Open presenter dashboard',url('presenter','')));
  return;
 }
 if(!hostShell)shell();const st=room.state||empty(),r=room.run,phase=st.phase,m=modules[r?.module],eligible=Object.keys(asObj(room.members));const title=r?m.title+(selfPaced(r)?' · Self-paced':''):'No active demonstration';
 const mark=[phase,r?.id,r?.stage,st.frame,st.teach,st.result?.frame?.visual?.revision,st.result?.frame?.visual?.dag,selected,Boolean(st.votes)].join('|');
 if(mark!==statsKey){statsKey=mark;const next=nextExercise(r?.module||selected);
 if(selected==='A5B'||st.upcoming==='A5B')prepareMedia('A5B','presenter');
 const canFinish=next==='B6Final'&&room.drinks?.opening&&!room.drinks.closing&&Object.keys(openingChoices(room,room.drinks.opening)).length>0;
 const actions=workshopActions(st,r,m,!!next&&(next!=='B6Final'||canFinish));
 if(next==='B6Final'&&canFinish)for(const a of actions)if(a[0]==='next')a[1]='Start the welcome drink recall question';
 if(r&&phase!=='open'&&selected!==r.module){
  const other=actions.filter(([id])=>id!=='next'&&id!=='start');
  actions.splice(0,actions.length,['start','Start '+modules[selected].title],...other);
 }
 const stageLabel={waiting:'Ready',open:'Accepting responses',closed:'Responses closed',revealed:st.teach?'Teaching takeaway':'Results on projector'}[phase];
 const choices=phase==='revealed'&&!st.teach?helmetControls(st.result?.frame?.visual):[];
 const diagramButtons=choices.map(({id,label,selected})=>'<button type="button" id="'+id+'" aria-pressed="'+selected+'">'+label+'</button>');
 const diagramControls=choices.length?'<fieldset class="hp-controls"><legend>Projector diagram</legend>'+row(diagramButtons.join(''))+'</fieldset>':'';
 el('controls').innerHTML='<p class="badge">'+stageLabel+'</p><h2>'+escape(title)+'</h2>'+diagramControls+row(actions.map(([id,label],j)=>btn(label,id,j>0)).join(''))+dashboardReveal(st)+closedVotes(st);
 for(const {id,value} of choices)bind(id,()=>queue(async()=>{
  const {state}=await backend.get(sid);
  const v=state?.result?.frame?.visual;
  if(state?.turn!==st.turn||state.phase!=='revealed'||state.teach||!helmetControls(v).length||v.dag===value)return;
  // Change only the projection. Do not replay the head-injury animation.
  await backend.patch(sid,{'state/result/frame/visual':{...v,dag:value,revision:0}});
 }));
 if(m?.presenterNote&&phase!=='revealed')el('controls').insertAdjacentHTML('beforeend','<p class="muted">'+escape(m.presenterNote)+'</p>');
 if(phase==='revealed'){
  const note=teachingNoteHTML(r?.module,escape);
  if(note)el('controls').insertAdjacentHTML('beforeend',note);
 }
 if(phase==='revealed'&&!st.teach){
  const frame=st.result?.frame,scene=el('controls').querySelector?.('#dashboardScene');
  if(scene)showScene(scene,frame.visual,()=>{scene.innerHTML=revealFrameHTML(frame);mountReveal(scene,frame);});
  else mountReveal(el('controls'),frame);
  if(frame?.visual?.kind==='study')mountStudy(el('controls'),frame,value=>{
   // Only the projector changes. A slider never replaces a poll or its answers.
   return queue(async()=>{
    const {state}=await backend.get(sid);
    if(state.turn!==st.turn||state.phase!=='revealed'||state.teach||state.frame!==st.frame)return;
    await backend.patch(sid,{'state/result/frame/visual/value':value});
   }).catch(error);
  });
 }
 if(phase==='revealed'){const summary=room.exports?.[r.id]?.summary||st.result?.summary;
 const notes=m?.kind==='drinkRecall'?[summary?.note,m.card.caveat].filter(Boolean):facilitatorNotes(summary);
 if((m?.kind==='drinkRecall'||m?.kind==='expert'||st.result?.frame?.visual?.kind==='collisionPair')&&!st.teach)el('controls').insertAdjacentHTML('beforeend',summaryHTML(summary));
 if(mapOnly(st.result?.frame)&&summary){
  el('controls').insertAdjacentHTML('beforeend','<details><summary>Review paired responses</summary>'+summaryHTML(summary)+'</details>');
 }
 if((m?.kind==='followup'||st.result?.frame?.visual?.kind==='workshopSample')&&summary)el('controls').insertAdjacentHTML('beforeend','<details><summary>Audience votes</summary>'+summaryHTML(summary)+'</details>');
 if(m?.kind==='hospital'&&summary)el('controls').insertAdjacentHTML('beforeend','<details><summary>Review votes</summary>'+hospitalVotes({votes:summary,step:2})+'</details>');
 if(m?.presenterNote)notes.push(m.presenterNote);if(notes.length)el('controls').insertAdjacentHTML('beforeend','<aside class="presenter-notes"><h3>Presenter notes</h3>'+notes.map(n=>'<p>'+escape(n)+'</p>').join('')+'</aside>');}
 el('currentTools').hidden=!r;el('extraActions').innerHTML=r?row(btn('End current demonstration','skip',true)+btn('Clear demonstration data','singleReset',true)):'';
 for(const [id,fn] of Object.entries({start:()=>start(selected),close,stage,show:()=>reveal(0),back:()=>reveal(st.frame),revealNext:()=>reveal(st.frame+1),toggleHeads:()=>reveal(st.frame,false,'toggleHeads'),restartHelmets:()=>reveal(0),resample:()=>reveal(st.frame,false,'draw'),replaySample:()=>reveal(st.frame,false,'replay'),replayStreet:()=>reveal(st.frame,false,'replay'),replayCars:()=>reveal(st.frame,false,'replay'),freezeCars:()=>reveal(st.frame,false,'freeze'),teach:()=>reveal(st.frame,true),next:()=>start(next),skip:()=>{if(confirm('End this demonstration?'))return clear(false);},singleReset:()=>{if(confirm('Clear data for this demonstration?'))return clear(true);}}))bind(id,()=>queue(fn));}
 if(selfPaced(r)){
  if(hasFollowup(r.module)){
   const {complete,pending,skipped}=followupCounts(room,r);
   if(pairedFollowup(r.module)){
    const map=r.module==='B10',unit=map?'map':'question';
    const pendingLabel=phase==='open'?(map?'on the coloured map':'on the second question'):'left the second '+unit+' unfinished';
    el('stats').textContent=eligible.length+' joined · '+complete+' answered both '+unit+'s · '+pending+' '+pendingLabel+' · '+skipped+' skipped';
   }else el('stats').textContent=eligible.length+' joined · '+(complete+skipped)+' complete (includes skips) · '+pending+(phase==='open'?' answering follow-up':' incomplete follow-ups');
   return;
  }
  const {inProgress,finished,stopped}=quizCounts(room,r);
  el('stats').textContent=eligible.length+' joined · '+inProgress+' in progress · '+finished+' finished · '+stopped+' stopped or skipped';
  return;
 }
 const submissions=r?roundData(room,r,r.stage):{};const n=Object.keys(submissions).length;const counts=r?(m.arms||['All']).map(g=>{const assigned=eligible.filter(u=>r.assign?.[u]===g&&room.packets?.[u]?.[st.turn]);return g+': '+assigned.filter(u=>u in submissions).length+'/'+assigned.length;}).join(' · '):'';
 el('stats').textContent=eligible.length+' joined · '+n+' submitted (includes skips)'+(counts?' · '+counts:'')+(notice?' · '+notice:'');}
 function build(room,r,{late=false}={}){
 const m=modules[r.module],key=stageKey(r,r.stage),ids=Object.keys(asObj(room.members));
 const previous=asObj(r.assign), pool=r.stage===0?ids:ids.filter(u=>u in previous);
 const assign=m.kind==='drinkRecall'
  ?Object.fromEntries(Object.entries(openingChoices(room,r.opening)).map(([uid,v])=>[uid,v.group]))
  :allocate(previous,pool,m.arms||['All']);
 const changes={};let nextRun={...r,assign}, next=0,prior;
 for(const u of pool){const ownPacket=room.packets?.[u]?.[key];if(ownPacket||!Object.hasOwn(assign,u))continue;
 // Each earlier round is validated once, even for a large audience.
 if(r.stage&&!prior)prior=Array.from({length:r.stage},(_,i)=>roundData(room,r,i));
 const own=prior?prior.map(round=>round[u]):{};
 if(r.stage&&m.kind==='nonresponse'&&!room.packets?.[u]?.[stageKey(r,0)])continue;
 const p=makePrompt(m,assign[u],r.stage,own,r.opts);if(!p)continue;
 changes['packets/'+u+'/'+key]=p;next++;
 }
 if(next||Object.keys(assign).length!==Object.keys(previous).length||!late)changes.run=nextRun;
 return changes;
 }
 async function distribute(live=room){if(!live?.run||previousRun(live))return;const r=live.run,m=modules[r.module],st=live.state;if(!st)return;
 const changes=st.phase==='open'?build(live,r,{late:true}):{};
 if(selfPaced(r))Object.assign(changes,automaticAdvances(live));
 else if(m.kind==='quiz'&&live.format!==2){
  for(const [u,v] of Object.entries(roundData(live,r,r.stage))){
   const packet=live.packets[u][st.turn];
   if(packet.quiz&&!live.feedback?.[u]?.[st.turn])changes['feedback/'+u+'/'+st.turn]=quizFeedback(packet,v);
  }
 }
 if(Object.keys(changes).length)await backend.patch(sid,changes);
 }
 async function start(id){clearTimeout(hintTimer);autoFailed=false;readOptions();const live=await backend.get(sid);if(live.state?.phase==='open')throw new Error('Close the open question first.');
 if((id==='B6'||id==='B6Final')&&live.wedding?.opening)throw new Error('This room used the previous opening activity. Create a new session for welcome drinks.');
 if(id==='B6'&&live.drinks?.opening)throw new Error('This session already has an opening activity. Choose another exercise to keep the original drink choices.');
 if(id==='B6Final'){
  if(live.drinks?.closing)throw new Error('This session already has a closing activity.');
  if(!Object.keys(openingChoices(live,live.drinks?.opening)).length)throw new Error('Start Welcome drinks and collect drink choices first.');
 }
 selected=id;el('module').value=id;pilot();notice='';const r={id:code(),module:id,stage:0,opts:{...opts},...(id==='A7'?{quizVersion:modules.A7.quizVersion}:{}),...(supportsSelfPacing(id)?{selfPaced:true}:{})};
 const linkChanges={};
 if(id==='B6')linkChanges.drinks={opening:r.id};
 if(id==='B6Final'){
  r.opening=live.drinks.opening;
  linkChanges['drinks/closing']=r.id;
 }
 await backend.patch(sid,{...build(live,r),...linkChanges,state:{phase:'open',turn:stageKey(r,0),step:1,activity:id,...(selfPaced(r)?{selfPaced:true}:{}),...(id==='B6'?{welcomeDrinks:true}:{}),...(sharedPolls.includes(id)?{poll:id}:{})}});}
 async function close(){
 const live=await backend.get(sid);
 await backend.patch(sid,{state:{...live.state,phase:'closed'}});
 const id=live.run?.module;
 if(live.state.poll==='C1'||modules[id]?.showVotesOnClose){
  // Freeze submissions before counting so a vote arriving at close is included.
  const final=await backend.get(sid);
  if(final.state.phase!=='closed'||final.state.turn!==live.state.turn)return;
  const summary=summarize(modules[id],final,final.run,local);
  await backend.patch(sid,{'state/votes':projectorSummary(summary),['exports/'+final.run.id]:{module:id,title:modules[id].title,summary}});
 }
 }
 async function stage(){const live=await backend.get(sid),r={...live.run,stage:live.run.stage+1},m=modules[r.module];
 if(selfPaced(r)||live.state.phase!=='closed'||r.stage>=(m.stages||1))throw new Error('Close the current question first.');
 if(m.kind==='reverse'&&!Object.values(roundData(live,r,0)).some(v=>v?.q==='Yes'))return reveal(0);
 await backend.patch(sid,{...build(live,r),state:{phase:'open',turn:stageKey(r,r.stage),step:r.stage+1,activity:r.module,...(r.module==='C1'?{poll:r.module}:{})}});}
 async function reveal(i,teach=false,sampleAction=''){const live=await backend.get(sid),r=live.run,m=modules[r.module],summ=summarize(m,live,r,local);let frame=m.frames[i];
 if(m.kind==='study'&&live.state.frame===i&&live.state.result?.frame?.visual?.kind==='study'){
  frame=live.state.result.frame;
 }
 if(m.kind==='helmets'&&i===m.frames.length-1){
  const previous=live.state.result?.frame?.visual;
  const same=previous?.kind==='helmets'&&previous.stage===i+1;
  const toggle=sampleAction==='toggleHeads'&&same;
  const equal=same&&!!previous.equal;
  frame=helmetFrame(i+1,toggle?!equal:equal,toggle?(previous.revision||0)+1:0,same?previous.dag:undefined);
 }
 if(frame.visual?.kind==='collisionPair'){
  const previous=live.state.result?.frame?.visual;
  if(previous?.kind==='collisionPair'){
   const visual=sampleAction?{...frame.visual,playback:sampleAction,revision:(previous.revision||0)+1}:previous;
   frame={...frame,visual};
  }
 }
 if(frame.visual?.kind==='street'&&frame.visual.stage==='change'){
  const prev=live.state.result?.frame?.visual;
  const revision=prev?.stage==='change'?prev.revision+(sampleAction==='replay'?1:0):1;
  frame={...frame,visual:{...frame.visual,revision}};
 }
 if(frame.visual?.kind==='rowSample'){
  // Choose rows once on the presenter. Preserve the choice on replay and on return from teaching.
  const prev=live.state.result?.frame?.visual;
  const prior=prev?.kind==='rowSample'?prev:null;
  const rows=prior&&sampleAction!=='draw'?prior.rows:drawRows();
  const revision=prior?prior.revision+(sampleAction?1:0):1;
  frame={...frame,visual:{...frame.visual,rows,revision}};
 }
 if(m.kind==='handwashing')frame=handwashingFrame(frame,summ);
 if(m.kind==='quiz')frame=quizFrame(frame,summ,i);
 if(m.kind==='reverse')frame=sleepFrame(frame,i,summ);
 if(i===0&&['B4','B5'].includes(r.module)){
  const v=makePrompt(m,'A',0,{},r.opts).visual;
  const intro=r.module==='B4'?'The scene contained '+r.opts.stars+' stars.':'Both groups had '+r.opts.spotTime+' seconds to find the same '+v.points.length+' blood spots.';
  frame={...frame,text:intro+' '+frame.text,visual:{...v,reveal:true}};
 }
 const result={title:m.title,frame,...(mapOnly(frame)||frame.handwashing||m.kind==='quiz'||m.kind==='reverse'||m.kind==='followup'?{}:{summary:projectorSummary(summ)}),...(teach?{card:m.card,ref:m.ref||''}:{})};
 // The answer key goes to each participant’s private path only once the poll is closed.
 const privateResults={};
 if(m.kind==='drinkRecall'&&!teach){
  const responses=roundData(live,r,0);
  for(const [uid,{drink}] of Object.entries(openingChoices(live,r.opening))){
   if(responses[uid]&&responses[uid]!==SKIP)privateResults['feedback/'+uid+'/'+stageKey(r,0)]=drink;
  }
 }
 // "Start next demonstration" bypasses the dropdown. Prepare the aerial
 // view during the aircraft explanation, or when the presenter selects it.
 const next=selected===r.module?nextExercise(r.module):selected;
 const upcoming=next==='A5B'?{upcoming:next}:{};
 await backend.patch(sid,{...privateResults,state:{phase:'revealed',turn:stageKey(r,r.stage),frame:i,teach,result,...upcoming},['exports/'+r.id]:{module:r.module,title:m.title,summary:summ}});}
 async function clear(purge){const live=await backend.get(sid),r=live.run;if(!r)return;notice='';const changes={run:null,state:empty()};if(purge){
 if(r.module==='B6')changes.drinks=null;
 if(r.module==='B6Final')changes['drinks/closing']=null;
 if(selfPaced(r))changes['answers/'+progressKey(r.id)]=null;
 changes['exports/'+r.id]=null;for(let i=0;i<(modules[r.module].stages||1);i++){const k=stageKey(r,i);changes['answers/'+k]=null;for(const u of Object.keys(asObj(live.members))){changes['packets/'+u+'/'+k]=null;changes['feedback/'+u+'/'+k]=null;}}}await backend.patch(sid,changes);}
 if(sid)await attach(sid);else home();
}

// Keep B15's wire format intact for workshops already in progress.
const readOnce=p=>p?.visual?.kind==='study'&&p.visual.name==='kiosk';
function accountHTML(p,allowSkip=false){
 return '<p class="question-context">'+questionCaption(p)+'</p><div class="stimulus">'+renderVisual(p.visual)+'</div>'+
  '<p class="muted">Read the account carefully.</p>'+
  row(btn('Show question','showQuestion')+(allowSkip?btn('Skip','skipAccount',true):''));
}
function questionCaption(p){
 const caption=escape(p.caption);
 if(p.visual?.kind==='rapidTest')return caption.replace(/\b(positive|negative)\.$/,'<strong>$1</strong>.');
 return caption+(p.captionStrong?' <strong>'+escape(p.captionStrong)+'</strong>':'');
}
function formHTML(p,preview=false,submitLabel='Submit answer'){return (preview?'<fieldset disabled class="preview-fields">':'<form id="answerForm">')+p.fields.map((f,i)=>'<fieldset class="question-field"><legend><strong>'+escape(f.text)+'</strong></legend>'+(f.hint?'<p class="muted" id="hint-'+i+'" style="margin:0 0 .5rem">'+escape(f.hint)+'</p>':'')+(f.type==='choice'?'<div class="answer-options '+(p.drinkRecall?'drinks-list':f.options.length===2?'answer-pair':'')+'">'+f.options.map((v,j)=>'<label class="choice"><input required type="radio" name="'+f.key+'" value="'+escape(v)+'" id="'+(preview?'preview-':'')+'f'+i+'_'+j+'"'+(p.preselected===v?' checked':'')+'><span>'+escape(v)+'</span></label>').join('')+'</div>'+(p.selectionHint?'<p class="muted" style="margin:.6rem 0 0">'+escape(p.selectionHint)+'</p>':''):f.type==='number'?'<input aria-label="'+escape(f.text)+'" '+(f.hint?'aria-describedby="hint-'+i+'" ':'')+'required name="'+f.key+'" type="number" inputmode="numeric" min="'+f.min+'" max="'+f.max+'" step="1">':'<input aria-label="'+escape(f.text)+'" name="'+f.key+'" maxlength="160" autocomplete="off">')+'</fieldset>').join('')+(preview?'</fieldset>':row('<button type="submit">'+escape(submitLabel)+'</button>'+btn('Skip','pass',true))+'</form>');}
function quizIntro(){
 return '<div class="a7-score a7-intro">'+
  '<p>You start with <strong>'+quizPoints(modules.A7.startingScore)+'</strong>. You gain '+quizPoints(quizReward)+' for each correct answer and lose '+quizPoints(quizPenalty)+' for each wrong answer.</p>'+
  '<p>Work through all three levels at your own pace. If you continue, the next question will be harder. Tap <strong>Skip</strong> at any level to end the challenge and keep your current score.</p>'+
  '<p>Your individual score won’t be shown to the group.</p></div>';
}
function scorePanel({level,score}){
 if(level===1)return quizIntro();
 return '<div class="a7-score"><b>Your score · '+quizPoints(score)+'</b><span>Correct +'+quizReward+' &nbsp; · &nbsp; Incorrect −'+quizPenalty+'</span></div>';
}
function privateQuizReview(packet,value){
 const result=quizReview(packet,value);
 if(!result)return '';
 return heading('Methodology challenge',value===SKIP?'You kept your score.':'You finished all three levels.')+
  '<div class="a7-score"><b>Final score · '+quizPoints(result.score)+'</b><span>'+result.items.length+' of 3 answered</span></div>'+
  '<ol class="a7-review">'+result.items.map((item,i)=>'<li><b>Level '+(i+1)+' · '+(item.correct?'Correct (+'+quizReward+')':'Incorrect (−'+quizPenalty+')')+'</b>'+
   '<p>Your answer was '+escape(item.answer)+'.</p><p>'+escape(item.explanation)+'</p></li>').join('')+'</ol>';
}
function quizDecision({level,score,previous},preview=false){
 return heading('Level '+(level-1)+' result',previous.correct?'Correct!':'Incorrect','Your score is '+quizPoints(score)+'.')+
  '<p>The next question is more challenging. If you stop now, you keep your score. A correct answer adds '+quizPoints(quizReward)+'. A wrong answer costs '+quizPoints(quizPenalty)+'.</p>'+
  '<dl class="a7-outcomes"><div><dt>If you answer correctly</dt><dd>'+quizPoints(score+quizReward)+'</dd></div>'+
  '<div><dt>If you answer incorrectly</dt><dd>'+quizPoints(score-quizPenalty)+'</dd></div></dl>'+
  row(btn('Continue to Level '+level,'quizNext',false,preview)+btn('Stop and review the explanation','quizStop',true,preview));
}
async function participant(){
 roleText.textContent=local?'Participant · Rehearsal':'Participant';
 let uid=backend.user,state=null,packets={},feedback={},answer=null,last='',stopAnswer=()=>{},cancelQuestion=()=>{},ready=false,answerReady=false;
 if(local){const k='biaslab.participant.'+sid;uid=sessionStorage.getItem(k)||'tab_'+code();sessionStorage.setItem(k,uid);}
 if(!/^[a-f0-9]{24}$/.test(sid))throw new Error('Use a valid workshop join link.');
 if(local&&!await backend.get(sid+'/state'))return missingRehearsal();
 const joined=await backend.get(sid+'/members/'+uid);if(!joined)await backend.patch(sid,{['members/'+uid]:local?{joined:true,mock:false}:{joined:true}});
 let historyReady=true,priorChoices=null,stopProgress=()=>{};
 function attachTurn(turn){
  stopProgress();priorChoices=null;historyReady=!state?.selfPaced;
  if(!historyReady){
   stopProgress=backend.watch(sid+'/answers/'+progressForTurn(turn)+'/'+uid,v=>{
    if(turn!==currentTurn)return;
    priorChoices=v;historyReady=true;render();
   },error);
  }
  stopAnswer();answer=null;answerReady=!turn||turn==='none';
  if(!answerReady)stopAnswer=backend.watch(sid+'/answers/'+turn+'/'+uid,v=>{
   if(turn!==currentTurn)return;
   answer=v;answerReady=true;render();
  },error);
 }
 let currentTurn;
 backend.watch(sid+'/packets/'+uid,x=>{packets=asObj(x);render();},error);
 backend.watch(sid+'/feedback/'+uid,x=>{feedback=asObj(x);render();},error);
 backend.watch(sid+'/state',x=>{
  const prev=currentTurn,oldHint=state?.upcoming;
  state=phoneState(x);currentTurn=state?.turn;
  if(x?.upcoming&&x.upcoming!==oldHint)prepareMedia(x.upcoming);
  if(prev!==currentTurn||!ready){
   ready=false;
   if(state?.activity)prepareMedia(state.activity);
   attachTurn(currentTurn);
  }
  ready=true;render();
 },error);
 if(!local)backend.watch('.info/connected',x=>{connected=Boolean(x);if(el('connection'))el('connection').hidden=connected;});
 function render(){
 if(!ready)return;
 const t=state?.turn,phase=state?.phase;
 if((!answerReady||!historyReady)&&phase==='open'){
  if(last!=='loading|'+t){cancelQuestion();last='loading|'+t;app.innerHTML=panel('<p role="status">Loading question…</p>');}
  return;
 }
 let p;
 try{p=decodePrompt(packets[t]);}
 catch(err){
  cancelQuestion();last='';
  app.innerHTML=panel(heading('Workshop','Refresh this question',err.message)+btn('Refresh BiasLab','retry'));
  bind('retry',()=>location.reload());return;
 }
 if(p?.quiz&&((p.quiz.level===1&&!p.fields[0].options.includes(modules.A7.key[0]))||
  (p.quiz.history?.length&&!makePrompt(modules.A7,'All',0,{},defaults).fields[0].options.includes(p.quiz.history[0])))){
  cancelQuestion();app.innerHTML=panel(heading('Earlier workshop version','This challenge has changed','Please ask the presenter to open a new challenge.'));return;
 }
 const mark=[t,phase,Boolean(p),answer,feedback[t],JSON.stringify(priorChoices)].join('|');if(mark===last)return;last=mark;cancelQuestion();
 const status='<p id="status" role="alert"></p><p id="connection" class="notice" '+(connected?'hidden':'')+'>No live connection. Wait for the connection to return before submitting.</p>';
 const waiting=(title,desc)=>panel(heading(local?'Rehearsal · sample only':'Workshop',title,desc)+status);
 if(!state&&local)return missingRehearsal();
 if(!state){app.innerHTML=waiting('Session unavailable','Ask the presenter for the current workshop link.');return;}
 if(state.reception||p?.wedding||p?.weddingRecall){app.innerHTML=waiting('Earlier workshop version','Please use the new session link from your presenter.');return;}
 const projectorPrompt='<h1>Please look at the projector.</h1>';
 if(phase==='revealed'){
  const pair=p?.drinkRecall&&feedback[t]?comparison(feedback[t],parse(answer)?.q):'';
  app.innerHTML=panel(projectorPrompt+pair+status);
  return;
 }
 if(state.selfPaced&&p?.quiz){
  if(!answerReady||!historyReady)return;
  const path=quizPath(priorChoices,answer);
  if(path.invalid){
   // The history and the submission are separate listeners on one atomic write.
   // Their first callbacks can arrive in either order.
   app.innerHTML=panel('<p role="status">Updating your progress…</p>'+status);
   return;
  }
  if(path.finished||path.stopped){
   const before=path.finished?path.choices.slice(0,-1):path.choices;
   const value=path.stopped?SKIP:{q:path.choices.at(-1)};
   app.innerHTML=panel(privateQuizReview(quizPromptFor(before),value)+status);
   return;
  }
  const next=quizPromptFor(path.choices);
  if(phase!=='open'){
   app.innerHTML=panel(projectorPrompt+(path.choices.length?'<p>Your score · '+quizPoints(next.quiz.score)+'</p>':'')+status);
   return;
  }
  if(path.advance){
   app.innerHTML=panel('<p role="status">Saving your answer…</p>'+status);
   return;
  }
  const level=next.quiz.level;
  const decisionKey='biaslab.continue.'+sid+'.'+t+'.'+uid+'.'+level;
  if(level>1&&!sessionStorage.getItem(decisionKey)){
   app.innerHTML=panel(quizDecision(next.quiz)+status);
   bind('quizNext',()=>{sessionStorage.setItem(decisionKey,'1');last='';render();});
   bind('quizStop',()=>submitLevel(SKIP));
  }else cancelQuestion=showQuestion(next,submitLevel,status,'biaslab.viewed.'+sid+'.'+t+'.'+level);
  async function submitLevel(value){
   if(quizPath(priorChoices,null).choices.length!==level-1)throw new Error('This level has already been answered.');
   await sendRaw(stepSubmission(level,value));
  }
  return;
 }
 if(state.selfPaced&&hasFollowup(state.activity)&&phase==='open'&&p){
  const history=priorChoices,saved=readFollowup(state.activity,history);
  const level=saved?2:1;
  if(answer){
   const item=parse(answer);
   // The saved judgement and cleared slot can arrive in either order.
   const arm=(modules[state.activity].arms||['All'])[packets[t].a??0];
   const advancing=level===1&&followupHistory(state.activity,arm,item);
   if(item?.level!==level||advancing){
    app.innerHTML=panel('<p role="status">Saving your answer…</p>'+status);
   }else app.innerHTML=waiting('Response recorded',item.skip?'You skipped this question.':'Your answer was submitted.');
   return;
  }
  const prompt=saved?makePrompt(modules[state.activity],saved.arm,1,[saved.answer],defaults):p;
  cancelQuestion=showQuestion(prompt,value=>{
   if(priorChoices!==history)throw new Error('This question has already been answered.');
   return sendRaw(stepSubmission(level,value));
  },status,'biaslab.viewed.'+sid+'.'+t+'.'+level);
  return;
 }
 if(p?.quiz&&answer&&valid(p,parse(answer))){
  const review=privateQuizReview(p,parse(answer));
  if(review){app.innerHTML=panel(review+status);return;}
 }
 if(p?.drinkGroup&&answer&&parse(answer)!==SKIP&&valid(p,parse(answer))){
  app.innerHTML=panel(privateMessage(p.drinkGroup,parse(answer).q)+status);return;
 }
 if(phase==='closed'){
  const privateScore=p?.quiz&&answer&&valid(p,parse(answer))?quizFeedback(p,parse(answer)):'';
  app.innerHTML=panel(projectorPrompt+(privateScore?'<p>'+escape(privateScore)+'</p>':'')+status);
  return;
 }
 if(phase!=='open'||!p||answer){
 const score=p?.quiz&&answer&&valid(p,parse(answer))?quizFeedback(p,parse(answer)):'';
 const text=answer?(feedback[t]||score||((parse(answer)===SKIP)?'You skipped this question.':'Your answer was submitted.')):'Wait for the presenter. If this question is not assigned to you, you can still take part in the next activity.';
 app.innerHTML=waiting(answer?'Response recorded':'You’re in',text);return;}
 if(p.quiz?.previous){
  const decisionKey='biaslab.quiz.'+sid+'.'+t;
  if(!sessionStorage.getItem(decisionKey)){
   app.innerHTML=panel(quizDecision(p.quiz)+status);
   bind('quizNext',()=>{sessionStorage.setItem(decisionKey,'continue');last='';render();});
   bind('quizStop',()=>send(SKIP));
   return;
  }
 }
 function send(value){return sendRaw(JSON.stringify(value));}
 async function sendRaw(raw){if(!connected)throw new Error('Wait for the connection to return before submitting.');if(state?.phase!=='open'||state?.turn!==t||answer)throw new Error('This question is no longer open for entry.');if(raw.length>1000)throw new Error('The response is too long.');await backend.patch(sid,{['answers/'+t+'/'+uid]:raw});}
 cancelQuestion=showQuestion(p,send,status,'biaslab.viewed.'+sid+'.'+t);
 }
}
// Both paths use the same questions, including validation, timers and skip controls.
// Only a workshop supplies a persistent viewing key and a submission callback that writes data.
function showQuestion(p,send,status,viewKey){
 const preview=!viewKey,isTimed=p.duration>0&&p.visual?.kind!=='cars',viewed=isTimed&&viewKey&&sessionStorage.getItem(viewKey)==='1';
 let active=true,timer;
 if(p.drinkGroup){
  app.innerHTML=panel((preview?'<p class="badge">Answers stay on this device</p>':'')+'<div id="drinks" class="drinks"></div>'+status);
  return mountDrinks(el('drinks'),send,error);
 }
 const once=readOnce(p),hospital=p.visual?.kind==='hospital';
 const pollClass=hospital?'hc-poll':'';
 const mode=preview?'Preview':local?'Rehearsal':'';
 const tag=mode?mode+' · ':'';
 // Rooms opened before the heading update may still have untitled packets.
 const title=p.questionTitle||(hospital?modules.C1.title:p.visual?.kind==='followup'?modules.A8.title:'');
 const mapStep=p.visual?.kind==='hotspot'?(p.visual.lastYear?2:1):0;
 const questionHeading=p.drinkRecall?heading(tag+'Final question','One last question before we leave!'):
  p.quiz?heading(tag+'Level '+p.quiz.level+' of 3',p.questionTitle||modules.A7.title)+scorePanel(p.quiz):
  heading(mapStep?tag+'Map '+mapStep+' of 2':mode,title||'Question');
 app.innerHTML=panel((preview?'<p class="badge">Answers stay on this device</p>':'')+(pollClass?'<div class="'+pollClass+'">':'')+questionHeading+
 (!once&&p.caption?'<p class="question-context">'+questionCaption(p)+'</p>':'')+(!once&&p.visual?'<div class="stimulus" id="visual"></div>':'')+
 '<div id="fields"></div>'+status+(pollClass?'</div>':''));
 const showFields=()=>{if(!active)return;el('fields').innerHTML=formHTML(p,false,preview?'Continue':'Submit answer');
 el('answerForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;const f=new FormData(e.target),v={};for(const x of p.fields)v[x.key]=x.type==='number'?Number(f.get(x.key)):clean(f.get(x.key));if(!valid(p,v)){error(new Error('Check your responses or skip this question.'));if(b)b.disabled=false;return;}try{await send(v);}catch(x){error(x);if(b?.isConnected)b.disabled=false;}};
 bind('pass',()=>send(SKIP));};
 if(once){
  // Replace the entire account, including the illness cue, in one step.
  // A preview uses just this history entry. Workshop attempts are scoped to the turn.
  const shown=preview?history.state?.questionShown:sessionStorage.getItem(viewKey)==='1';
  if(shown)showFields();
  else{
   el('fields').innerHTML=accountHTML(p,true);
   bind('skipAccount',()=>send(SKIP));
   bind('showQuestion',()=>{
    if(!active)return;
    if(preview)history.replaceState({...history.state,questionShown:true},'');
    else sessionStorage.setItem(viewKey,'1');
    showFields();
    const question=el('fields').querySelector('legend');
    if(question){question.tabIndex=-1;question.focus();}
   });
  }
 }else if(isTimed&&!viewed){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Prepare markup off screen. Animation and exposure still begin only on tap.
 let prepared;
 const prepare=()=>{if(active&&prepared===undefined)prepared=renderVisual(p.visual,{motion:!reduced});};
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepare);
 const bloodSpots=p.visual.kind==='bloodSpots';
 const guide=bloodSpots?'<p><strong>Count the blood spots on the fabric.</strong></p>':p.visual.kind==='hidden'?'<div class="target-key">'+targetKey()+'<strong>Count five-pointed stars like this one.</strong></div>':'';
 el('fields').innerHTML=guide+'<p>When you’re ready, open the image. Enter your answer after it disappears.</p>'+row(btn('View image','expose')+(bloodSpots?'':btn('Skip','timedSkip',true)));
 if(!bloodSpots)bind('timedSkip',()=>send(SKIP));
 bind('expose',()=>{
 if(viewKey)sessionStorage.setItem(viewKey,'1');
 prepare();el('visual').innerHTML=prepared;
 el('fields').innerHTML=bloodSpots?'<p>Count the blood spots.</p>':'<p>Look at the image.</p>'+btn('Skip','viewSkip',true);
 if(!bloodSpots)bind('viewSkip',()=>send(SKIP));
 timer=setTimeout(()=>{if(!active)return;el('visual').remove();showFields();},p.duration);});
 }else{
  function display(){
   if(!active)return;
   if(p.visual&&!isTimed){
    const visual=el('visual');
    visual.innerHTML=renderVisual(p.visual);
    if(mapStep===2)app.querySelector?.('h1')?.scrollIntoView?.({block:'nearest'});
    if(hospital)mountHospitalMotion(visual);
    if(p.visual.kind==='cars')mountCollision(visual);
   }
   if(isTimed&&viewed)el('visual')?.remove();
   showFields();
  }
  function prepare(){
   const pending=!isTimed&&readyVisual(p.visual);
   if(!pending){display();return;}
   if(isNeighbourhood(p.visual))el('fields').innerHTML=neighbourhoodLoading;
   else{
    el('fields').innerHTML='<p role="status">Loading image…</p>'+btn('Skip','imageSkip',true);
    bind('imageSkip',()=>send(SKIP));
   }
   pending.then(display,err=>{
    if(!active)return;
    el('fields').innerHTML='<p role="alert">'+escape(err.message)+'</p>'+row(btn('Try again','imageRetry')+btn('Skip','imageSkip',true));
    bind('imageRetry',prepare);bind('imageSkip',()=>send(SKIP));
   });
  }
  prepare();
 }
 return ()=>{active=false;clearTimeout(timer);};
}

function phonePreview(){
 const id=query.get('exercise');
 if(!Object.hasOwn(modules,id))throw new Error('Choose an exercise from the rehearsal dashboard.');
 const m=modules[id],versions=m.arms||['All'],version=versions.find(a=>a===query.get('version'))||versions[0];
 const own=[],status='<p id="status" role="alert"></p>';
 roleText.textContent='Phone preview';
 function finish(detail,review=''){
  app.innerHTML=panel(heading('Phone preview','Preview complete',detail)+review+
   '<p>Your answers stayed on this device. The presenter dashboard has no record of them.</p>'+
   row(versions.map(a=>link(a===version?'Try again':'Try version '+a,previewUrl(id,a))).join(''))+
   '<label for="choosePreview">Choose another exercise</label><select id="choosePreview">'+exerciseOptions()+'</select>'+
   row(btn('Start preview','tryPreview')+link('Start local rehearsal',url('presenter','',true))));
  el('choosePreview').value=id;
  bind('tryPreview',()=>location.assign(previewUrl(el('choosePreview').value)));
 }
 function step(){
  const index=own.length;
  const p=index<(m.stages||1)&&makePrompt(m,version,index,own,defaults);
  if(!p)return finish();
  const display=()=>{
   const cancel=showQuestion(p,async value=>{
    if(index!==own.length)return;
    cancel();
    own.push(value);
    if(p.drinkGroup&&value!==SKIP){
     app.innerHTML=panel(privateMessage(version,value.q)+row(btn('Try the closing question','previewRecall')));
     bind('previewRecall',()=>{
      const close=showQuestion(makePrompt(modules.B6Final,version,0,[],defaults),async response=>{
       close();finish('',response===SKIP?'':comparison(value.q,response.q));
      },status);
     });
     return;
    }
    if(p.quiz&&(value===SKIP||own.length===m.stages))return finish('',privateQuizReview(p,value));
    step();
   },status);
  };
  if(p.quiz?.previous){
   app.innerHTML=panel(quizDecision(p.quiz)+status);
   bind('quizNext',display);
   bind('quizStop',()=>finish('',privateQuizReview(p,SKIP)));
  }else display();
 }
 step();
}
async function projector(){
 roleText.textContent=local?'Projector · Rehearsal':'Projector';document.body.classList.add('projector');
 if(!/^[a-f0-9]{24}$/.test(sid))throw new Error('Open the projector from the presenter dashboard.');
 let pollKey='',sampleKey='';
 function project(st){
 if(st?.phase==='open'&&st.activity)prepareMedia(st.activity,'projector');
 else if(st?.upcoming==='A5B')prepareMedia('A5B','projector');
 if(st?.welcomeDrinks){
  app.innerHTML=panel(st.phase==='open'?'<div class="drinks">'+countersHTML(true)+'</div>':
   heading('Welcome to BiasLab!','Welcome drink counter closed !!!','Read your private message on your phone. Keep it to yourself.'));
  return;
 }
 const sample=st?.result?.frame?.visual;
 const key=st?.phase==='revealed'&&!st.teach&&['rowSample','street','helmets','followup','study','collisionPair'].includes(sample?.kind)?st.turn+'|'+st.frame+'|'+(sample.revision??sample.value)+'|'+(sample.dag||''):'';
 if(key&&key===sampleKey)return;
 const sameStudy=key&&sample.kind==='study'&&sampleKey.startsWith(st.turn+'|'+st.frame+'|');
 sampleKey=key;
 if(sameStudy&&updateStudy(app,st.result.frame))return;
 if(sharedPolls.includes(st?.poll)&&st.phase==='open'){
   if(pollKey!==st.turn)showSharedQuestion(st.poll,st.step);
   pollKey=st.turn;
   return;
 }
 pollKey='';
 if(st?.phase==='closed'&&st.votes){app.innerHTML=panel(closedVotes(st));return;}
 if(!st||st.phase!=='revealed'||!st.result){app.innerHTML=panel(heading(local?'Rehearsal · no live data':'Workshop','BiasLab','Follow the current question on your device.'));return;}
 const {title,frame,summary,card,ref}=st.result;
 if(frame?.visual?.kind==='study'&&!card){
  app.innerHTML=panel(heading((local?'Rehearsal · ':'')+title,frame.title)+revealFrameHTML(frame,summary));
  return;
 }
 if(frame?.visual?.kind==='followup'&&!card){
  app.innerHTML=panel(heading((local?'Rehearsal · ':'')+title,frame.title)+revealFrameHTML(frame));
  mountReveal(app,frame);
  return;
 }
 if(['helmets','street'].includes(frame?.visual?.kind)&&!card){
  showScene(app,frame.visual,()=>{
   app.innerHTML=panel(heading((local?'Rehearsal · ':'')+title,frame.title)+helmetDAG(frame.visual)+revealFrameHTML(frame)+'<details><summary>Audience responses</summary>'+summaryHTML(summary)+'</details>');
   mountReveal(app,frame);
  });
  return;
 }
 if(frame?.handwashing&&!card){
  app.innerHTML=panel(heading((local?'Mock rehearsal · ':'')+title,frame.title)+handwashingView(frame,escape));
  return;
 }
 if(frame?.sleepResult&&!card){
  app.innerHTML=panel(heading((local?'Mock rehearsal · ':'')+title,frame.title)+sleepView(frame,escape,displayTable));
  return;
 }
 if(frame?.visual?.kind==='hospital'&&!card){
  app.innerHTML=panel('<div class="hc-poll">'+heading((local?'Mock rehearsal · ':'')+title,frame.title)+revealFrameHTML(frame)+'<details><summary>Review votes</summary>'+hospitalVotes({votes:summary,step:2})+'</details></div>');
  return;
 }
 app.innerHTML=panel(heading((local?'Mock rehearsal · ':'')+(card?'Teaching takeaway · ':'')+title,card?'Researcher → Reviewer':frame.title)+
 (card?teachingHTML(card,ref):(dashboardFrame(frame)?revealFrameHTML(frame):'<p>'+escape(frame.text)+'</p>'+displayTable(frame.table)+(frame.visual?'<div class="stimulus">'+renderVisual(frame.visual)+'</div>':''))+
 (mapOnly(frame)||!summary||frame.visual?.kind==='followup'?'':'<details '+(st.frame===0&&frame.visual?.kind!=='workshopSample'?'open':'')+'><summary>Audience aggregates</summary>'+summaryHTML(summary)+'</details>')));
 }
 if(local)backend.watch(sid+'/state',project,error);
 else watchProjection(backend,sid,project,error);
}
async function launch(){
 if(local&&role==='preview')return phonePreview();
 if(local){
  backend=localStore();
  if(role==='participant'){
   if(!/^[a-f0-9]{24}$/.test(sid)||!await backend.get(sid+'/state'))return missingRehearsal();
   consent(app,sid,local,join);return;
  }
  await enter();return;
 }
 if(role==='participant'){consent(app,sid,local,join);return;}
 try{backend=await firebaseStore(role);await enter();}catch(e){if(role!=='presenter')throw e;
 app.innerHTML=panel(heading('Presenter access','Sign in','Enter your authorized Firebase presenter credentials.')+'<p id="status"></p><form id="login"><label>Email <input name="email" type="email" autocomplete="username" required></label><label>Password <input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form><p>'+link('Use local rehearsal',url('presenter','',true))+'</p>');
 el('status').textContent=e.message;el('login').onsubmit=async ev=>{ev.preventDefault();const b=ev.submitter;b.disabled=true;try{backend=await firebaseStore(role,Object.fromEntries(new FormData(ev.target)));await enter();}catch(err){error(err);b.disabled=false;}};}
}
async function join(){
 try{backend??=await firebaseStore('participant');await participant();}
 catch(e){
  app.innerHTML=panel(heading('Workshop','Could not join',e.message)+btn('Try again','retry'));
  bind('retry',()=>location.reload());
 }
}
async function enter(){if(role==='presenter')return presenter();if(role==='projector')return projector();throw new Error('Unknown interface.');}
launch().catch(error);
