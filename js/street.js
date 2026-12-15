import {aerial} from './aerial.js';

export function renderStreet(v,motion=true){
 return v.view==='aerial'?aerial.render(v,motion):'';
}
export function mountStreet(root){
 const box=root?.querySelector?.('[data-street-stage="change"]');
 if(!box||box.dataset.mounted||box.dataset.aerialStage!=='change')return;
 box.dataset.mounted='1';
 startHouseTimeline(box,aerial.duration,aerial.attach(box));
}
function startHouseTimeline(box,duration,update){
 const toggle=box.querySelector('[data-toggle-street]'),end=box.querySelector('[data-end-street]'),bar=box.querySelector('input');
 const notes=box.querySelectorAll('.street-conclusion,.street-context');
 let t=Number(bar.value)/100,timer=0,begin=0,prev=-1;
 function paint(time){
  time=Math.min(duration,Math.max(0,time));
  const description=update(time,t);
  t=time;
  bar.value=Math.round(t*100);
  bar.setAttribute('aria-valuetext',description);
  for(const n of notes)n.hidden=t<duration;
  end.disabled=t===duration;
 }
 function pause(){
  if(timer)cancelAnimationFrame(timer);
  timer=0;toggle.textContent=t===duration?'Replay':'Play';
 }
 function tick(now){
  if(!box.isConnected)return;
  const at=(now-begin)/1000;
  if(now-prev>=32||at>=duration){paint(at);prev=now;}
  if(t>=duration)pause();else timer=requestAnimationFrame(tick);
 }
 function play(){
  if(t===duration)paint(0);
  begin=performance.now()-t*1000;prev=-1;
  toggle.textContent='Pause';timer=requestAnimationFrame(tick);
 }
 toggle.onclick=()=>timer?pause():play();
 bar.oninput=()=>{paint(Number(bar.value)/100);pause();};
 end.onclick=()=>{paint(duration);pause();};
 if(box.dataset.streetAutoplay==='yes')play();
 else{paint(duration);pause();}
}
