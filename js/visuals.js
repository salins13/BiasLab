import {renderStudy} from './study-charts.js';
import {collisionScene,collisionComparison,collisionCues} from './collision.js';
import {medicationFlow} from './medication.js';
import {renderStreet} from './street.js';
import {renderHelmets} from './helmets.js';
import {renderFollowup} from './followup.js';
import {renderSampling} from './sampling.js';
import {renderNets} from './nets.js';
import {renderHospital} from './hospital.js';
import {renderHotspot} from './hotspot.js';
import {aircraftScene,aircraftAlt,missingAircraftComparison,comparisonAlt} from './aircraft.js';
import {searchScene,bloodScene,survivorScene,painting,neighborhood} from './scenes.js';
import {rng,shuffle} from './core.js';
const R='#a82342', B='#215e94', K='#25384a', G='#8998a4', T='#007969';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const c=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const box=(x,y,w,h,f)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'"/>';
const label=(x,y,s)=>'<text x="'+x+'" y="'+y+'" fill="#14253a" font-family="system-ui" font-size="13">'+esc(s)+'</text>';
const svg=(s,alt,height=290)=>'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 500 '+height+'" role="img" aria-label="'+esc(alt)+'">'+box(0,0,500,290,'#edf2f4')+s+'</svg>';
export function geography(seed=127){
 // Spread cases across the four rows of each fictional neighbourhood.
 // The population is fixed before the independent random row draws.
 const rnd=rng(seed),width=5;
 const casesByRow=[[2,2,3,2],[1,1,1,1],[1,1,1,1],[0,1,0,0]];
 return casesByRow.flatMap((rows,j)=>rows.flatMap((count,r)=>{
  const row=shuffle(Array.from({length:width},(_,i)=>i<count),rnd);
  return row.map((sick,i)=>[35+(j%2)*225+i*38+Math.floor(rnd()*7),
    37+Math.floor(j/2)*120+r*24+Math.floor(rnd()*7),sick,j]);
 }));
}
export function applicants(){const r=rng(731),pts=Array.from({length:480},()=>[r(),r()]);return {pts,admitted:pts.filter(([x,y])=>x>=.75||y>=.75)};}
export function hidden(seed,quantity,kind){const r=rng(seed);return shuffle(Array.from({length:108},(_,i)=>i<quantity),r).map((yes,i)=>[22+(i%15)*32+Math.round(r()*12),25+Math.floor(i/15)*33+Math.round(r()*14),yes?kind:Math.floor(r()*4)]);}
const rounded=(x,y,w,h,fill,r=8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
function person(x,y,f){const mark=f===R?'M-1.7 3h3.4':f===G?'M-1.5 3h.5m1 0h.5':null;return '<g transform="translate('+x+' '+y+')">'+c(0,-4,2.35,f)+'<path d="M-3 0h6v6h-1v4h-1.6v-4h-.8v4h-1.6v-4h-1z" fill="'+f+'"/>'+(mark?'<path d="'+mark+'" stroke="white" stroke-width="1"/>':'')+'</g>';}

// These are categories, not head counts. Audience totals come from the poll.
function workshopSample(){
 const group=(kind,label,detail)=>{
  const mark=kind==='respondents'?'M76 13l4 4 7-8':'M76 10a4 4 0 1 1 6 3q-2 1-2 3m0 4v.1';
  return `<div class="ws-group ws-${kind}">
   <svg viewBox="0 0 96 54" aria-hidden="true" fill="currentColor">
    <g opacity=".58"><circle cx="16" cy="23" r="8"/><circle cx="66" cy="23" r="8"/>
     <path d="M2 49v-3a14 14 0 0 1 24-10q-5 5-5 13zm78 0v-3a14 14 0 0 0-24-10q5 5 5 13z"/></g>
    <circle cx="41" cy="16" r="11"/><path d="M23 51v-4a18 18 0 0 1 36 0v4z"/>
    <path d="M69 15A13 13 0 1 1 80 26l-9 3 2-6a13 13 0 0 1-4-8" fill="var(--ws-bubble)"/>
    <path d="${mark}" fill="none" stroke="var(--ws-mark)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
   </svg>
   <strong>${label}</strong><span>${detail}</span>
  </div>`;
 };
 return `<div class="study-chart workshop-sample">
  <div class="ws-population">
   <strong>All researchers</strong>
   ${group('absent','Did not attend','Views unknown')}
   <div class="ws-attendees">
    <strong>Chose to attend this workshop</strong>
    ${group('silent','Did not answer','Views unknown')}
    ${group('respondents','Answered the poll','Our sample')}
   </div>
  </div>
 </div>`;
}

export function renderVisual(v,{motion=true}={}){if(!v)return '';let s='';
switch(v.kind){
case 'study':return renderStudy(v,motion);
case 'workshopSample':return workshopSample();
case 'nets':return renderNets(v);
case 'helmets':return renderHelmets(v,motion);
case 'followup':return renderFollowup(v,motion);
case 'hospital':return renderHospital(v,motion);
case 'medication':{const chart=medicationFlow(v.stage);return svg(chart.body,chart.alt,chart.height);}
case 'rowSample':return renderSampling(v,motion);
case 'map':s+=neighborhood(v);break;
case 'scatter':{
 for(const n of [0,.25,.5,.75,1]){const x=48+n*416,y=247-n*218;s+='<path d="M'+x+' 29V247M48 '+y+'H464" stroke="#d0dce2" fill="none"/>'+label(x-8,264,String(n));}
 s+='<path d="M48 28v219h418" fill="none" stroke="#26384a"/>';
 for(const [x,y,a] of v.points){const px=48+x*416,py=247-y*218;s+=a===false?box(px-1.4,py-1.4,2.8,2.8,G):c(px,py,2.4,T);}
 s+=label(190,282,'Academic score →')+label(54,18,'Sporting score ↑');break;}
case 'rapidTest':{
 // The two arms share one photograph. Only the debrief magnifies the window.
 const view=v.reveal?'320 329 720 405':'0 168 1448 750';
 const alt=v.reveal?'Two lines in the same window. The line under T is faint.':'A rapid test with a window labelled C and T.';
 const marks=v.reveal?[574,787].map(x=>'<path transform="translate('+x+' 619)" d="M0 0L-20 26H-7V54H7V26H20Z" fill="#125a50" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>').join(''):'';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" role="img" aria-label="'+alt+'" overflow="hidden"><image href="assets/rapid-test.webp" width="1448" height="1086"/>'+marks+'</svg>';
}
case 'hidden':s+=searchScene(v);break;
case 'bloodSpots':{
 const plate=(uv,mark=false)=>svg(bloodScene(v.points,uv,mark),
  'Fabric under '+(uv?'UV':'normal')+' light.'+(mark?' The '+v.points.length+' blood spots are circled.':''));
 if(!v.reveal)return plate(v.ultraviolet);
 const panel=(caption,contents)=>'<figure style="flex:1 1 260px;min-width:0;margin:0"><figcaption style="font:600 15px/1.4 system-ui;color:#193e40;padding:6px 0">'+caption+'</figcaption>'+contents+'</figure>';
 return '<div style="display:flex;flex-wrap:wrap;gap:14px;background:#fff;padding:6px 8px 10px">'+
  panel('A · Normal light (spots circled for the reveal)',plate(false,true))+panel('B · UV light',plate(true))+'</div>';
}
case 'people':{const fills={good:T,bad:R,unknown:G};
 for(const [j,g] of v.groups.entries()){const x=13+(j%2)*242,y=10+Math.floor(j/2)*125;s+=rounded(x,y,232,117,'#fff')+label(x+10,y+20,g[0]);let i=0;for(const [n,fill] of g[1])for(let k=0;k<n;k++,i++)s+=person(x+13+(i%20)*10.6,y+35+Math.floor(i/20)*15,fills[fill]||K);}
 if(v.legend)for(const [j,[kind,name]] of v.legend.entries()){const x=35+j*140;s+=person(x,271,fills[kind]||K)+label(x+12,277,name);}
 break;}
case 'collisionPair':return collisionComparison(motion&&v.playback!=='freeze');
case 'cars':{
 const limit=collisionCues[v.showStar?'B':'A'].limit;
 const alt='A yellow car and a blue car approach each other and make contact. A slower green car passes in the other lane. A roadside sign reads '+limit+' km/h.'+(v.showStar?' A star appears at impact.':'');
 return svg(collisionScene(v.showStar,motion), alt, 230);
}
case 'art':return svg(painting(),'Broad strokes of deep blue and vermilion meet on a textured cream background, crossed by fine curved lines.',294.19);
case 'missingAircraft':return svg(missingAircraftComparison(),comparisonAlt,378);
case 'aircraft':s+=aircraftScene(v.reveal);break;
case 'street':return renderStreet(v,motion);
case 'motor':case 'building':s+=survivorScene(v);break;
case 'dag':{const ys=v.pattern==='confound'?[65,200,200]:[145,145,145],xs=v.pattern==='confound'?[250,120,380]:[85,250,415];const pairs=v.pattern==='confound'?[[0,1],[0,2],[1,2]]:v.pattern==='collider'?[[0,1],[2,1]]:[[0,1],[1,2]];
s+='<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#07665e"/></marker></defs>';
for(const [i,j] of pairs){const dx=xs[j]-xs[i],dy=ys[j]-ys[i],d=Math.hypot(dx,dy),r=dy===0?70:38;s+='<line x1="'+(xs[i]+dx*r/d)+'" y1="'+(ys[i]+dy*r/d)+'" x2="'+(xs[j]-dx*r/d)+'" y2="'+(ys[j]-dy*r/d)+'" stroke="#07665e" stroke-width="3" marker-end="url(#arrow)"/>';}
for(const [i,n] of v.nodes.entries())s+='<rect x="'+(xs[i]-66)+'" y="'+(ys[i]-22)+'" width="132" height="44" rx="8" fill="#c7eae3" stroke="#07665e"/><text x="'+xs[i]+'" y="'+(ys[i]+5)+'" text-anchor="middle" font-family="system-ui" font-size="13">'+esc(n)+'</text>';break;}
case 'hotspot':case 'hotspotReview':return renderHotspot(v);
}
const alts={hidden:v.alt||'Visual search scene. You may skip this visual exercise.',map:'Map of the survey area. Red dots show people with the disease and black dots show people without it.',aircraft:aircraftAlt(v.reveal),motor:v.reveal?'Scrapped motorcycles in a salvage yard.':'A red 1980 cruiser on the left and a blue 2025 sports bike on the right.',building:v.reveal?'A house being demolished.':'A century-old house on the left and a contemporary house on the right.',scatter:'Scatter plot of academic and sporting scores.',dag:'Causal diagram. All arrows are explained in the accompanying text.'};
return svg(s,alts[v.kind]||'Teaching illustration',v.kind==='aircraft'?(v.reveal?485:405):['motor','building'].includes(v.kind)&&!v.reveal?230:290);}
