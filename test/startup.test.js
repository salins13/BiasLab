import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext,runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html');
const map=html.match(/<script type="importmap">([\s\S]+?)<\/script>/)[1];
const {imports}=JSON.parse(map);
const scope='https://workshop.example/BiasLab/';
const url=path=>new URL(path,scope).href;
const sid='a'.repeat(24);
const join='?role=participant&room='+sid;

// Exercise the actual worker with in-memory Cache Storage and a fake network.
function worker(){
 const events={},records=new Map(),calls=[];
 const key=r=>typeof r==='string'?r:r.url;
 const cache={
  async keys(){return [...records.keys()].map(url=>({url}));},
  async match(req){return records.get(key(req))?.clone();},
  async put(req,res){records.set(key(req),res.clone());},
  async delete(req){return records.delete(key(req));}
 };
 const self={registration:{scope},clients:{async claim(){}},
  addEventListener:(event,handler)=>{events[event]=handler;}};
 const network={offline:false,html};
 const context=createContext({
  self,URL,Response,Request,caches:{open:async()=>cache,match:cache.match},
  importScripts:file=>runInContext(read(file),context),
  fetch:async(request,options={})=>{
   calls.push({url:key(request),cache:options.cache??request.cache});
   if(network.offline)throw new Error('offline');
   return new Response(request.mode==='navigate'||key(request)===scope?network.html:'static');
  }
 });
 runInContext(read('worker.js'),context);
 function dispatch(path,mode='cors',method='GET'){
  let result;
  events.fetch({request:{url:url(path),mode,method},respondWith:p=>{result=p;}});
  return result;
 }
 const navigate=path=>dispatch(path,'navigate');
 const lifecycle=async event=>{
  const tasks=[];
  events[event]?.({waitUntil:p=>tasks.push(p)});
  await Promise.all(tasks);
 };
 const activate=async()=>{await lifecycle('install');await lifecycle('activate');};
 return {dispatch,navigate,activate,network,records,calls,manifest:self.manifest};
}

test('the generated page, import map and worker agree on all public asset versions',()=>{
 const {manifest}=worker();
 assert.ok(html.includes('data-build="'+manifest.build+'"'));
 const css=html.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
 assert.deepEqual([...manifest.scripts],[...Object.values(imports),css]);
 for(const path of manifest.scripts)assert.match(path,/^\.\/(?:js\/[\w-]+\.js|style\.css)\?v=[\da-f]{12}$/);
 for(const [path,version] of Object.entries(manifest.media)){
  assert.match(path,/^assets\/[\w-]+\.(?:webp|jpg)$/);
  assert.match(version,/^[\da-f]{12}$/);
 }
});

test('worker ignores live traffic, private responses and unlisted URLs',()=>{
 const {dispatch,records,calls}=worker();
 for(const path of ['https://example.firebaseio.com/rooms/'+sid+'.json',
  'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js',
  'rooms/'+sid+'/answers','feedback/secret','assets/drinks-a.webp?room='+sid,
  'js/app.js?v=outdated','drafts/old.html',join]){
  assert.equal(dispatch(path),undefined,path);
 }
 assert.equal(dispatch(imports['./js/app.js'],'cors','POST'),undefined);
 assert.equal(records.size,0);
 assert.equal(calls.length,0);
});

test('public static assets are reused and stale revisions discarded on activation',async()=>{
 const {dispatch,activate,records,calls,manifest}=worker();
 const media='assets/drinks-a.webp',script=imports['./js/entry.js'];
 for(const file of [media,script]){
  await dispatch(file);
  await dispatch(file);
 }
 assert.equal(calls.length,2);
 assert.equal(calls[0].cache,'no-cache');
 const stale=url('js/app.js?v=old');
 records.set(stale,new Response('obsolete'));
 await activate();
 assert.ok(!records.has(stale));
 assert.ok(records.has(url(script)));
 assert.ok(records.has(url(media+'?v='+manifest.media[media])));
});

test('activation refreshes stale HTML and warms only the generic home screen',async()=>{
 const {activate,navigate,network,records,calls,manifest}=worker();
 records.set(scope,new Response('<html data-build="obsolete">'));
 await activate();
 const css=manifest.scripts.find(path=>path.startsWith('./style.css?'));
 const shell=[scope,url(imports['./js/entry.js']),url(css)].sort();
 assert.deepEqual([...records.keys()].sort(),shell);
 assert.deepEqual(calls.map(c=>c.url).sort(),shell);
 assert.equal(calls.find(c=>c.url===scope).cache,'no-cache');
 network.offline=true;
 assert.equal(await (await navigate('./')).text(),html);
 records.set(scope,new Response('<html data-build="obsolete">'));
 await activate();
 assert.ok(!records.has(scope));
});

test('navigations revalidate and cache only a generic shell for local rehearsal',async()=>{
 const {navigate,network,calls,records}=worker();
 await navigate(join);
 assert.deepEqual([...records.keys()],[scope]);
 assert.equal(records.get(scope).url,'');
 assert.equal(await records.get(scope).clone().text(),html);
 network.html=html.replace(/data-build="[^"]+"/,'data-build="next"');
 assert.equal(await (await navigate(join)).text(),network.html);
 assert.deepEqual(calls.map(c=>c.cache),['no-cache','no-cache']);
 network.offline=true;
 for(const path of ['./','index.html?role=presenter&mode=local',join+'&mode=local']){
  assert.equal(await (await navigate(path)).text(),html);
 }
 for(const path of [join,'?role=projector','?role=presenter']){
  await assert.rejects(navigate(path),/offline/);
 }
});

// Replace dynamic module loading with a recorder so no SDK or app ever runs.
function startup(search,{saved=false,saveData=false}={}){
 const imported=[],preloads=[],storage=new Map(),app={},status={},consent={
  addEventListener(name,cb){this[name]=cb;}
 };
 if(saved)storage.set((saved==='local'?'biaslab.consent.':'biaslab.live-consent.')+sid,'1');
 const source=read('js/entry.js').replaceAll('export function ','function ').replaceAll('import(','load(');
 const env={URLSearchParams,location:{search},navigator:{connection:{saveData}},
  document:{
   getElementById:id=>({app,status,consent})[id],
   querySelector:()=>({textContent:map}),
   createElement:()=>({}),head:{append:el=>preloads.push(el.href)}
  },
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  load:async name=>{imported.push(name);return {loadFirebase:()=>imported.push('SDK')};}
 };
 runInNewContext(source+'\nstart()',env);
 return {imported,preloads,app,storage,consent};
}

test('a live room shows consent before starting the app or Firebase',async()=>{
 const {app,storage,consent,imported,preloads}=startup(join);
 assert.match(app.innerHTML,/Join workshop/);
 assert.match(app.innerHTML,/case studies in this workshop are fictional/i);
 assert.equal(storage.size,0);
 assert.deepEqual(imported,[]);
 assert.ok(preloads.includes(imports['./js/app.js']));
 for(const file of ['./js/results.js','./js/presenter-notes.js','./js/live.js','./js/projection.js','./js/entry.js'])assert.ok(!preloads.includes(imports[file]),file);
 assert.ok(preloads.every(href=>Object.values(imports).includes(href)));
 await Promise.all([consent.click(),consent.click()]);
 assert.equal(storage.get('biaslab.live-consent.'+sid),'1');
 assert.equal(imported.filter(n=>n==='SDK').length,1);
 assert.equal(imported.filter(n=>n==='./app.js').length,1);
});

test('only previous live consent in the same room permits automatic rejoining',async()=>{
 const same=startup(join,{saved:true});
 const rehearsal=startup(join,{saved:'local'});
 const other=startup(join.replace(sid,'b'.repeat(24)),{saved:true,saveData:true});
 await Promise.resolve();
 assert.ok(same.imported.includes('SDK'));
 assert.deepEqual(rehearsal.imported,[]);
 assert.match(rehearsal.app.innerHTML,/Join workshop/);
 assert.deepEqual(other.imported,[]);
 assert.deepEqual(other.preloads,[]);
 assert.match(other.app.innerHTML,/Join workshop/);
 for(const path of ['','?role=participant&room=bad']){
  const {imported,preloads}=startup(path);
  assert.deepEqual(imported,[]);
  assert.deepEqual(preloads,[]);
 }
});
