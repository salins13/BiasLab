// Small entry screen for the first visit. No Firebase session, identity or
// database reads are started until the participant has agreed to join.
export function consent(app,sid,local,join){
 const key=(local?'biaslab.consent.':'biaslab.live-consent.')+sid;
 if(sessionStorage.getItem(key)){void join();return;}
 app.innerHTML='<section class="panel"><p class="eyebrow">'+(local?'Rehearsal · no live data':'Voluntary workshop exercise')+
  '</p><h1>Join BiasLab</h1><p>No name or email is requested. You can skip any question or close the tab. Some exercises ask optional health-related questions. Your browser receives a pseudonymous session identifier and the services may retain operational logs.</p>'+
  '<p>The case studies in this workshop are fictional. The projector shows group results even when only one person answers. In small groups, others may be able to infer your answer. The presenter can delete workshop records.</p><p id="status" role="status"></p><button id="consent">Join workshop</button></section>';
 const button=document.getElementById('consent');
 button.addEventListener('click',async()=>{
  if(button.disabled)return;
  button.disabled=true;
  document.getElementById('status').textContent='Joining workshop…';
  try{sessionStorage.setItem(key,'1');await join();}
  catch{retry(app);}
  finally{if(button.isConnected)button.disabled=false;}
 });
}
function retry(app){
 app.innerHTML='<section class="panel"><h1>Could not open BiasLab</h1><p>Check your connection and try again.</p><button id="retry">Try again</button></section>';
 document.getElementById('retry').onclick=()=>location.reload();
}
export function start(){
 const app=document.getElementById('app');
 const query=new URLSearchParams(location.search),role=query.get('role'),sid=query.get('room')||'';
 const live=role==='participant'&&query.get('mode')!=='local';
 if(!role){
  app.innerHTML='<section class="panel"><p class="eyebrow">Observational epidemiology</p><h1>Experience bias before you name it</h1><p>Short experiments and simulated studies for a presenter-led workshop. Think like a researcher, then like a reviewer.</p>'+
   '<div class="row"><a class="button secondary" href="?role=presenter&amp;mode=local">Start local rehearsal</a><a class="button secondary" href="?role=presenter">Live presenter sign-in</a></div>'+
   '<p class="muted">Participants join using the link or QR code shared by their presenter.</p></section>';
  return;
 }
 if(live&&!/^[a-f0-9]{24}$/.test(sid)){
  app.textContent='Use the workshop link or QR code shared by your presenter.';return;
 }
 const open=async()=>{
  try{
   if(live){
    app.innerHTML='<section class="panel"><p role="status">Joining workshop…</p></section>';
    // Start the SDK download alongside the workshop code, after consent.
    import('./store.js').then(store=>store.loadFirebase()).catch(()=>{});
   }
   await import('./app.js');
  }catch{retry(app);}
 };
 if(live)consent(app,sid,false,open);
 else void open();
 // Flatten the import waterfall. Browsers share modulepreloads with import().
 // Leave presenter-only analysis, Firebase and all artwork out of this list.
 if(navigator.connection?.saveData)return;
 const imports=JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
 for(const [name,href] of Object.entries(imports)){
  if(name==='./js/entry.js'||(name==='./js/projection.js'&&(!['presenter','projector'].includes(role)||query.get('mode')==='local'))||(role!=='presenter'&&['./js/live.js','./js/results.js','./js/presenter-notes.js'].includes(name)))continue;
  const link=document.createElement('link');
  link.rel='modulepreload';link.href=href;
  document.head.append(link);
 }
}
