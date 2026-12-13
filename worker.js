// The cache contains only the generic page and the static files in the build.
// No Firebase requests, room URLs, responses or participant data are stored.
importScripts('./cache-index.js');
const scope=self.registration.scope,cacheName='biaslab-static-'+new URL(scope).pathname;
const url=path=>new URL(path,scope).href;
const allowed=new Map(self.manifest.scripts.map(path=>[url(path),url(path)]));
for(const [path,version] of Object.entries(self.manifest.media))
 allowed.set(url(path),url(path+'?v='+version));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName),keep=new Set([scope,...allowed.values()]);
 for(const req of await cache.keys())if(!keep.has(req.url))await cache.delete(req);
 const saved=await cache.match(scope);
 if(!saved||!(await saved.text()).includes('data-build="'+self.manifest.build+'"')){
  if(saved)await cache.delete(scope);
  await page(new Request(scope)).catch(()=>{});
 }
 // The generic shell can be reused on the first return visit. No images or
 // activity modules are downloaded before they are needed.
 const shell=self.manifest.scripts.filter(file=>/entry\.js|style\.css/.test(file));
 await Promise.allSettled(shell.map(path=>staticFile(new Request(url(path)),url(path))));
 await self.clients.claim();
})()));

async function staticFile(request,key){
 const cache=await caches.open(cacheName);
 const saved=await cache.match(key);
 if(saved)return saved;
 const response=await fetch(request,request.url===key?{}:{cache:'no-cache'});
 if(response.ok&&!response.redirected)await cache.put(key,response.clone()).catch(()=>{});
 return response;
}
async function page(request){
 // Revalidate on every visit. Keep the offline fallback limited to rehearsal.
 try{
  const response=await fetch(request,{cache:'no-cache'});
  if(response.ok&&!response.redirected){
   const copy=response.clone();
   // Use the generic URL for both key and response, never the participant URL.
   const html=await copy.text();
   if(html.includes('data-build="'+self.manifest.build+'"')){
    const generic=new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
    await caches.open(cacheName).then(c=>c.put(scope,generic)).catch(()=>{});
   }
  }
  return response;
 }catch(error){
  const params=new URL(request.url).searchParams;
  if(!params.has('role')||params.get('mode')==='local'){
   const offline=await caches.match(scope,{cacheName});
   if(offline)return offline;
  }
  throw error;
 }
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(scope))return;
 const target=new URL(request.url);
 if(request.mode==='navigate'&&[scope,url('index.html')].includes(target.origin+target.pathname)){
  event.respondWith(page(request));return;
 }
 const key=allowed.get(request.url);
 if(key)event.respondWith(staticFile(request,key).catch(()=>fetch(request)));
});
