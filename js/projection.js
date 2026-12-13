// A signed-in projector in the same browser profile can follow the presenter
// without opening a second database socket. Only send public projection data.
function channel(sid,user){
 try{return new BroadcastChannel('biaslab.projector.2.'+user+'.'+sid);}
 catch{return null;}
}
export function shareProjection(sid,user){
 const bus=channel(sid,user);
 if(!bus)return null;
 let projection;
 bus.onmessage=({data})=>{
  if(data==='request'&&projection)bus.postMessage({projection});
  if(data==='ping'&&projection)bus.postMessage('pong');
 };
 return {
  send(state){
   if(!state||state===projection)return;
   projection=state;
   bus.postMessage({projection});
  },
  stop(){bus.postMessage('end');bus.close();}
 };
}
export function watchProjection(backend,sid,draw,fail){
 let bus=channel(sid,backend.user),timeout,ping,legacyStop,dbStop;
 const stopBus=()=>{clearTimeout(timeout);clearInterval(ping);bus?.close();bus=null;};
 function database(){
  stopBus();
  dbStop=backend.watch(sid+'/control/projection',state=>{
   if(!state){legacyStop??=backend.watch(sid+'/state',draw,fail);return;}
   legacyStop?.();legacyStop=null;draw(state);
  },fail);
 }
 if(!bus)database();
 else{
  timeout=setTimeout(database,400);
  bus.onmessage=({data})=>{
   if(!bus)return;
   if(data==='end'){database();return;}
   if(!data?.projection&&data!=='pong')return;
   clearTimeout(timeout);
   timeout=setTimeout(database,6500);
   if(!ping)ping=setInterval(()=>bus?.postMessage('ping'),2000);
   if(data.projection)draw(data.projection);
  };
  bus.postMessage('request');
 }
 return ()=>{stopBus();dbStop?.();legacyStop?.();};
}
