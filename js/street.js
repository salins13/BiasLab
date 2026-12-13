import {aerial} from './aerial.js';
// A5. One fictional street. Each site keeps its position on the pavement in every view.
const skyline='assets/house-sky.webp';
const atlas='assets/house-facades.webp';
const duration=14.5;
const facades=[
 [18,99,484,286],[525,0,484,386],[1042,90,469,296],
 [51,396,425,313],[521,444,493,264],[1062,416,420,293],
 [78,728,374,296],[537,739,452,285],[1090,724,361,300]
];
// x, width, original elevation, replacement elevation, demolition time in seconds
const sites=[
 [13,158,4,7,5.80],[177,162,3,6,1.95],[346,158,0,5,10.20],
 [511,258,1,null,Infinity],
 [776,158,2,7,6.48],[941,162,4,8,9.52],[1109,158,0,5,2.63]
];
const clock=[[0,1926],[.7,1926],[1.95,1994],[5.35,1997],[5.8,2006],[9.2,2009],[9.52,2017],[13,2020],[14,2026],[duration,2026]];
const ground=319;
const clamp=n=>Math.min(1,Math.max(0,n));
const round=x=>Math.round(x*10)/10;
let serial=0;
function yearAt(t){
 for(let i=1;i<clock.length;i++){
  const [x,a]=clock[i-1],[y,b]=clock[i];
  if(t<=y)return Math.floor(a+(b-a)*clamp((t-x)/(y-x)));
 }
 return 2026;
}
function remaining(t){return sites.filter(s=>t<s[4]+.94).length;}
function use(id){return '<use href="#'+id+'" xlink:href="#'+id+'"/>';}
function definitions(k){
 let defs=`<defs>
 <linearGradient id="${k}sky" x2="0" y2="1"><stop stop-color="#9acfd3"/><stop offset=".62" stop-color="#faf0d7"/><stop offset="1" stop-color="#e9cb9a"/></linearGradient>
 <linearGradient id="${k}asphalt" x2="0" y2="1"><stop stop-color="#647172"/><stop offset="1" stop-color="#46565b"/></linearGradient>
 <radialGradient id="${k}dust"><stop stop-color="#f7e4c7"/><stop offset=".5" stop-color="#e1c9a9" stop-opacity=".83"/><stop offset="1" stop-color="#bea382" stop-opacity="0"/></radialGradient>
 <image id="${k}art" width="1536" height="1024" preserveAspectRatio="none" xlink:href="${atlas}"/>`;
 for(const [i,[x,y,w,h]] of facades.entries()){
  defs+=`<clipPath id="${k}cut${i}"><rect width="${w}" height="${h}"/></clipPath>
  <g id="${k}house${i}" clip-path="url(#${k}cut${i})"><g transform="translate(${-x} ${-y})">${use(k+'art')}</g></g>`;
 }
 return defs+'</defs>';
}
function scene(k){
 let s=`<rect width="1280" height="380" fill="url(#${k}sky)"/>
 <image width="1280" height="318" preserveAspectRatio="none" xlink:href="${skyline}"/>`;
 s+=`<rect y="302" width="1280" height="39" fill="#ceb99d"/><rect y="320" width="1280" height="12" fill="#eeddbf"/><rect y="332" width="1280" height="3" fill="#fcf3d6"/><rect y="335" width="1280" height="7" fill="#978978"/>
 <rect y="342" width="1280" height="54" fill="url(#${k}asphalt)"/>
 <path d="M0 347H1280" stroke="#f2e4c7" stroke-width="2" opacity=".85"/><path d="M-21 375H1301" stroke="#f4ecd6" stroke-width="4" stroke-dasharray="52 46" opacity=".87"/>`;
 for(let x=0;x<1280;x+=60)s+=`<path d="M${x} 320l-3 12v10" stroke="#8b806e" opacity=".42"/>`;
 for(const [x,w] of sites)s+=`<path d="M${x+3} 315h${w-5}l10 9h${-w+2}Z" fill="#514c40" opacity=".2"/>`;
 return s;
}
function foreground(k){
 let s='';
 for(const x of [8,174,342,506,774,938,1106,1272]){
  s+=`<g transform="translate(${x} 318)"><ellipse rx="24" ry="4" fill="#454735" opacity=".22"/>`;
  for(let m=0;m<10;m++){
   const a=m*2.4+x;
   s+=`<ellipse cx="${round(Math.cos(a)*10)}" cy="${round(-7-Math.abs(Math.sin(a))*10)}" rx="7" ry="${6+m%4}" fill="${['#476144','#557a45','#75954e','#8b9d54'][m%4]}"/>`;
  }
  for(let m=0;m<6;m++)s+=`<circle cx="${round(Math.sin(m*4.3+x)*13)}" cy="${-9-(m*7+x)%13}" r="2.3" fill="${m%2?'#f7c2a2':'#cf7554'}"/>`;
  s+='</g>';
 }
 for(const x of [173,1106]){
  s+=`<g transform="translate(${x} 326)" fill="#364e46"><path d="M-6 0v-9l3 -5v-84h6v84l3 5v9Z"/><path d="M-5 -95l-4 -19H9l-4 19Z" fill="#fff0be" stroke="#354c43" stroke-width="2.5"/><path d="M-13 -114l13 -11l13 11Z"/><circle cy="-125" r="2.6"/></g>`;
 }
 return s;
}

function elevation(k,style,w,flip=false){
 const [, ,width,h]=facades[style],scale=w/width;
 return `<g transform="translate(${flip?w:0} ${-h*scale}) scale(${flip?-scale:scale} ${scale})">${use(k+'house'+style)}</g>`;
}
// Break each facade along staggered seams. Fragments accelerate downwards and
// stop beneath the pavement edge. The replacement is assembled floor by floor.
function works(k,i,elapsed){
 const [,w,old,next]=sites[i],id=k+'s'+i;
 const height=facades[old][3]*w/facades[old][2];
 const freshHeight=facades[next][3]*w/facades[next][2];
 const prior=elevation(k,old,w,i===5||i===6);
 const modern=elevation(k,next,w,i===4||i===6);
 let s=`<clipPath id="${id}ground"><rect x="-6" y="-206" width="${w+12}" height="207"/></clipPath><g clip-path="url(#${id}ground)">`;
 if(elapsed<1.08){
  // Share adjoining corners so the tiles start as a single intact building.
  const node=(c,r)=>[round(w*c/4+(c%4?Math.sin(c*12+r*19)*6:0)),round(-height*(1-r/3)+(r%3?Math.cos(c*5+r)*5:0))].join(',');
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){
   const key=id+'f'+r+c,t=Math.max(0,elapsed-.075*(2-r)-.044*((c*7+r*5+i)%5));
   const dy=round(406*t*t),dx=round((c-1.5)*t*8),a=round((c%2?1:-1)*(18+r*11)*t*t*2);
   if(dy>height+15)continue;
   s+=`<clipPath id="${key}"><polygon points="${[node(c,r),node(c+1,r),node(c+1,r+1),node(c,r+1)].join(' ')}"/></clipPath><g transform="translate(${dx} ${dy}) rotate(${a} ${round(w*(c+.5)/4)} ${round(-height*(2.5-r)/3)})"><g clip-path="url(#${key})">${prior}</g></g>`;
  }
 }
 if(elapsed>.22&&elapsed<1.88){
  const size=clamp((elapsed-.22)*1.7)*clamp((1.88-elapsed)*2.8);
  for(let n=0;n<32;n++){
   const x=4+((n*59+i*3)%(w-8)),h=round((6+(n*97)%18)*size);
   s+=`<path d="M${x-10} 1l6 -${h}l11 ${round(h*.28)}l7 ${round(h*.72)}Z" fill="${['#96664e','#bc8e61','#91634c','#cfb697','#847468'][n%5]}"/>`;
  }
 }
 if(elapsed>1.55){
  const up=clamp((elapsed-1.55)/1.22),hoist=clamp((elapsed-1.55)*2.3)*clamp((3.12-elapsed)*4.1);
  const z=round((freshHeight+8)*hoist);
  const y=round(freshHeight*up);
  s+=`<clipPath id="${id}built"><rect y="${-y}" width="${w}" height="${y+1}"/></clipPath><g clip-path="url(#${id}built)">${modern}</g>`;
  if(hoist>0){
   s+='<g stroke="#806846" stroke-width="2.3" fill="none">';
   for(let n=0;n<=4;n++)s+=`<path d="M${5+n*(w-10)/4} 0v-${z}"/>`;
   for(let h=0;h<z;h+=34){
    const v=round(Math.min(34,z-h));
    s+=`<path d="M2 -${h}h${w-4}"/>`;
    for(let col=0;col<4;col++)s+=`<path stroke-width="1.4" d="M${5+col*(w-10)/4} -${h}l${(w-10)/4} -${v}"/>`;
   }
   s+=`<path d="M2 -${z}h${w-4}" stroke="#b48b4d" stroke-width="5"/></g>`;
  }
 }
 if(elapsed>.16&&elapsed<1.75){
  const t=elapsed-.16;
  for(let n=0;n<15;n++){
   const p=clamp((t-.045*(n%7))/1.29);
   if(!p||p>=1)continue;
   const x=round((n+.5)*w/15+Math.sin(n*23)*p*16),h=round(7+(26+n*3)*p);
   s+=`<circle cx="${x}" cy="-${h}" r="${round(8+42*Math.sqrt(p))}" fill="url(#${k}dust)" opacity="${round(Math.sin(Math.PI*p)*.89)}"/>`;
  }
  for(let n=0;n<17;n++){
   const p=clamp((t-.058*(n%9))/.59);
   if(!p||p>=1)continue;
   s+=`<rect x="${round(w*(n+1)/18+Math.cos(n)*p*18)}" y="${-round((65+n*5)*p*(1-p))}" width="5" height="3" fill="#946042"/>`;
  }
 }
 return s+'</g>';
}
function lot(k,i,t){
 const [,w,old,next,start]=sites[i];
 if(t<=start)return elevation(k,old,w,i===5||i===6);
 if(t>=start+3.12)return elevation(k,next,w,i===4||i===6);
 return works(k,i,t-start);
}
function streetSVG(k,t,census){
 const n=remaining(t),year=yearAt(t);
 let blocks='';
 for(const [i,[x,,old,next]] of sites.entries()){
  blocks+=`<g transform="translate(${x} ${ground})" data-site="${i}" data-original="${old}" data-new="${next??'none'}">${lot(k,i,t)}</g>`;
 }
 const alt=census?'The yellow house stays in the middle as the street changes over a century.':'An old yellow house stands between six modern houses.';
 const count=census?`<rect x="937" y="19" width="320" height="55" rx="12" fill="#fcf7df" opacity=".97"/><text data-left="" x="1097" y="56" fill="#254743" font-size="29" text-anchor="middle" font-weight="680">${n} of 7 originals left</text>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" data-street-id="${k}" viewBox="0 0 1280 390" font-family="system-ui,sans-serif" role="img" aria-label="${alt}">
 ${definitions(k)}${scene(k)}${blocks}${foreground(k)}
 <rect x="23" y="19" width="133" height="55" rx="12" fill="#133f3d"/>
 <text data-year="" x="89.5" y="58" text-anchor="middle" font-size="34" font-weight="720" fill="#fff8de">${year}</text>${count}
 </svg>`;
}
export const streetQuestion='The yellow house is 100 years old. Its six neighbours are newer.';
export const streetVote='With similar upkeep, which generation of houses would you expect to last longer?';
export const streetChoices=['Houses from the yellow house’s era','Houses built more recently'];
export const streetFrames=[
 {title:'The same street in 1926',text:'All seven houses were built around the same time. Keep an eye on the yellow house in the middle.',showOnDashboard:true,visual:{kind:'street',stage:'past'}},
 {title:'What happened to the other six?',text:'',showOnDashboard:true,visual:{kind:'street',stage:'change'}}
];
export const streetButtons=['Go back 100 years','Watch the street change','Next exercise'];
export function renderStreet(v,motion=true){
 if(v.view==='aerial')return aerial.render(v,motion);
 const stage=v.stage==='past'?'past':v.stage==='change'?'change':'today';
 const moving=stage==='change',t=stage==='past'||(moving&&motion)?0:duration;
 const svg=streetSVG('blst'+(++serial)+'_',t,stage!=='today');
 const controls=moving?`<div class="street-transport">
 <button type="button" data-toggle-street>${motion?'Pause':'Replay'}</button>
 <input aria-label="Street timeline from 1926 to 2026" type="range" min="0" max="1450" step="1" value="${t*100}" aria-valuetext="${yearAt(t)}">
 <button type="button" data-end-street>Show 2026</button></div>
 <div class="street-conclusion" ${motion?'hidden':''}><strong>Survivorship bias</strong> Six of the seven original houses were demolished. We see the yellow house because it survived. Can it tell us how long the typical house of its era lasted?</div>
 <p class="street-context" ${motion?'hidden':''}>A house can be demolished for redevelopment while it is still sound. To compare lifespans, follow both generations from construction and record when and why each house left use.</p>`:'';
 return `<div class="street-demo" data-street-stage="${stage}" data-street-autoplay="${moving&&motion?'yes':'no'}"><div class="street-window">${svg}</div>${controls}</div>`;
}
export function mountStreet(root){
 const box=root?.querySelector?.('[data-street-stage="change"]');
 if(!box||box.dataset.mounted)return;
 box.dataset.mounted='1';
 if(box.dataset.aerialStage==='change')startHouseTimeline(box,aerial.duration,aerial.attach(box));
 else startHouseTimeline(box,duration,streetPainter(box));
}
function streetPainter(box){
 const svg=box.querySelector('svg'),k=svg.dataset.streetId,year=box.querySelector('[data-year]'),left=box.querySelector('[data-left]');
 const plots=Array.from(svg.querySelectorAll('[data-site]'));
 return (time,t)=>{
  for(let i=0;i<plots.length;i++){
   const start=sites[i][4];
   if((t<=start&&time<=start)||(t>=start+3.12&&time>=start+3.12))continue;
   plots[i].innerHTML=lot(k,i,time);
  }
  const y=yearAt(time);
  year.textContent=y;
  left.textContent=remaining(time)+' of 7 originals left';
  return y+', '+remaining(time)+' original houses still standing';
 };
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
