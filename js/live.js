// Live rooms keep the presenter's control data together. Only the presenter can
// read this branch. The projector subscribes to its public projection child.
import {modules,makePrompt} from './modules.js';
import {encodePrompt,phoneState} from './packets.js';
import {roundData} from './results.js';
import {selfPaced,progressKey} from './challenge.js';

export {phoneState};

// Translate a presenter action into a single atomic multi-location update.
// Retain each answer under its original turn for validation and export. Only
// the current invitation needs to be delivered when a phone reconnects.
export function liveUpdate(fields,legacy=false){
 const patch={},run=fields.run;
 for(const [path,value] of Object.entries(fields)){
  if(path==='state'){
   patch.state=phoneState(value);
   patch['control/projection']=value;
   if(legacy)patch['control/format']=1;
  }else if(path.startsWith('state/')){
   if(path==='state/upcoming'){
    patch[path]=value;
    // The projector shares this public scene. Clear a superseded hint
    // without sending the other question selections to the projector.
    patch['control/projection/upcoming']=value==='A5B'?value:null;
   }else patch['control/projection/'+path.slice(6)]=value;
  }else if(legacy){
   patch[path]=value;
  }else if(path==='run'||path==='drinks'||path.startsWith('drinks/')){
   patch['control/'+path]=value;
  }else if(path.startsWith('packets/')&&value){
   const [,uid,turn]=path.split('/');
   patch['packets/'+uid]={[turn]:encodePrompt(value,modules[run.module],run.assign[uid],run.stage,run.opts,selfPaced(run))};
  }else patch[path]=value;
 }
 if(!legacy&&run?.module==='B6'){
  // Preserve the original allocation after the opening packets are replaced.
  if(patch['control/drinks'])patch['control/drinks']={...patch['control/drinks'],groups:run.assign};
  else patch['control/drinks/groups']=run.assign;
 }
 return patch;
}

// Reconstruct only the active run from its fixed allocation/settings and past
// answers. No downloads of packet history or of previously exported summaries.
function materialize(room){
 const {run,drinks,packets}=room;
 function put(uid,turn,p){if(p)(packets[uid]??={})[turn]=p;}
 if(drinks?.opening){
  for(const [uid,group] of Object.entries(drinks.groups||{}))
   put(uid,drinks.opening+'_0',makePrompt(modules.B6,group,0,{},{}));
 }
 if(!run||!modules[run.module])return;
 const previous=[];
 for(let s=0;s<=run.stage;s++){
  for(const [uid,group] of Object.entries(run.assign||{})){
   const own=previous.map(round=>round[uid]);
   put(uid,run.id+'_'+s,makePrompt(modules[run.module],group,s,own,run.opts));
  }
  if(s<run.stage)previous.push(roundData(room,run,s));
 }
}

function observe(raw,sid,notify,onError){
 const subscriptions=new Map(),values=new Map();
 let current,closed=false,legacy=false,pending=false,failure,scheduled=false;
 const waiting=[];
 function stop(){
  closed=true;
  for(const unsubscribe of subscriptions.values())unsubscribe();
  subscriptions.clear();
  for(const {reject} of waiting.splice(0))reject(new Error('The session was closed.'));
 }
 function fail(err){
  if(closed)return;
  failure=err;
  for(const {reject} of waiting.splice(0))reject(err);
  onError(err);
 }
 function refresh(){
  if(scheduled||closed)return;
  scheduled=true;
  queueMicrotask(()=>{
   scheduled=false;
   if(closed||failure)return;
   try{reconcile();}catch(err){fail(err);}
  });
 }
 function listen(key){
  if(subscriptions.has(key))return;
  const path=key?sid+'/'+key:sid;
  const cancel=raw.watch(path,value=>{
   values.set(key,value);
   refresh();
  },fail);
  subscriptions.set(key,cancel);
 }
 function publish(room){
  current=room;
  pending=false;
  for(const {resolve} of waiting.splice(0))resolve(room);
  notify(room);
 }
 function reconcile(){
  if(!values.has('control'))return;
  const control=values.get('control');
  if(!control||control.format===1){
   // Sessions already in progress when the new format shipped keep their
   // original data paths. No migration or deletion of a previous workshop.
   if(current!==undefined&&!legacy){if(current!==null)publish(null);return;}
   legacy=true;
   listen('');
   if(values.has('')){
    const old=values.get('');
    // Older rooms retain their existing packet and answer history. The first
    // updated presenter action splits off the projector feed without migration.
    publish(old?.control?.projection?{...old,state:old.control.projection}:old);
   }
   return;
  }
  if(control.format!==2)throw new Error('Refresh BiasLab before resuming this workshop.');
  const {run,drinks,projection}=control;
  const keys=new Set(['control','members']);
  if(drinks?.opening)keys.add('answers/'+drinks.opening+'_0');
  if(run){
   for(let i=0;i<=run.stage;i++)keys.add('answers/'+run.id+'_'+i);
   if(selfPaced(run))keys.add('answers/'+progressKey(run.id));
   if(projection.phase==='revealed')keys.add('exports/'+run.id);
  }
  for(const [key,cancel] of subscriptions){
   if(!keys.has(key)){cancel();subscriptions.delete(key);values.delete(key);}
  }
  for(const key of keys)listen(key);
  pending=[...keys].some(k=>!values.has(k));
  if(pending)return;
  const room={owner:raw.user,run,drinks,state:projection,members:values.get('members'),answers:{},packets:{},exports:{},format:2};
  for(const key of keys){
   const [kind,id]=key.split('/');
   if(id)room[kind][id]=values.get(key);
  }
  // Incoming answers in the current round cannot change its own prompt.
  // Reuse prompts until the allocation or an earlier round changes.
  const signature=JSON.stringify([run,drinks,...Object.entries(room.answers).filter(([k])=>k!==projection.turn&&!selfPaced(run))]);
  if(signature===lastSignature&&current)room.packets=current.packets;
  else materialize(room);
  lastSignature=signature;
  publish(room);
 }
 let lastSignature;
 listen('control');
 return {sid,stop,get legacy(){return legacy;},read(){
  if(failure)return Promise.reject(failure);
  if(closed)return Promise.reject(new Error('The session was closed.'));
  if(current!==undefined&&!pending&&!scheduled)return Promise.resolve(current);
  return new Promise((resolve,reject)=>waiting.push({resolve,reject}));
 }};
}

export function livePresenter(raw){
 let observer;
 return {user:raw.user,
  watch(sid,notify,fail){
   const handle=observe(raw,sid,notify,fail);
   observer=handle;
   return ()=>{handle.stop();if(observer===handle)observer=null;};
  },
  get(path){
   if(path===observer?.sid)return observer.read();
   return raw.get(path);
  },
  patch(sid,fields){
   if(Object.hasOwn(fields,'')){
    const room=fields[''];
    return raw.patch(sid,{'':room?{...room,state:phoneState(room.state),control:{format:2,projection:room.state}}:null});
   }
   if(observer?.sid!==sid)throw new Error('Open the workshop first.');
   return raw.patch(sid,liveUpdate(fields,observer.legacy));
  }};
}
