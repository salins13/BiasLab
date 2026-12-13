// The same fictional patients appear in both rounds. Each pair is [survived, total].
const hospitals=[
 {name:'Hospital A',groups:[[72,80],[8,20]]},
 {name:'Hospital B',groups:[[19,20],[36,80]]}
];
const levels=['Less severe','Critically ill'];
const rate=([n,d])=>100*n/d;
const total=h=>h.groups.reduce(([a,b],[n,d])=>[a+n,b+d],[0,0]);
const adjusted=h=>(rate(h.groups[0])+rate(h.groups[1]))/2;
const survival=h=>rate(total(h));
const options=['Hospital A','Hospital B','Both perform equally well','I need more information'];
const visual=(view)=>({kind:'hospital',view});
export const hospitalTitle='Which hospital gets the award?';
export const hospitalExercise={
 kind:'hospital',stages:2,options,
 prompt:({s})=>({
  fields:[{key:'q',type:'choice',text:s?'With this information, which hospital would you recommend now?':'Which hospital would you recommend for the emergency care award?',options}],
  caption:s?'Here are the same 200 patients, grouped by severity at admission. Hospital B is a referral centre. It received 80 critically ill patients, compared with 20 at Hospital A.':'You’re on an awards committee. In this fictional example, each hospital treated 100 emergency patients last month. These are their 30-day survival rates.',
  visual:visual(s?'split':'overall')
 }),
 frames:[
  {title:'Simpson’s paradox',visual:visual('reversal'),showOnDashboard:true,
   text:'Hospital A had higher survival overall. Hospital B had higher survival in both severity groups. How can both be true? At B, 80% of patients were critically ill, compared with 20% at A. These patients were less likely to survive at either hospital.'},
  {title:'What if both hospitals treated the same mix of patients?',visual:visual('standard'),showOnDashboard:true,
   text:'Imagine half the patients at each hospital were critically ill. Averaging each hospital’s two survival rates puts B ahead by 5 percentage points. Severity affected both referral and survival, a form of confounding. Other patient differences could still affect the comparison.'}
 ],
 presenterNote:'Ask what changed between votes. Every patient and outcome stayed the same. The second view shows how sick the patients were when they arrived. A change of vote is a response to new evidence.',
 card:{
  design:'Cohort studies comparing outcomes across hospitals',
  prevent:'Record severity before treatment. Compare patients with similar severity, then apply the same severity distribution to both hospitals.',
  review:'Did the hospitals receive patients with similar prognoses? Check how the authors measured severity and how the adjusted rates compare with the overall rates.',
  items:{obs:[14],cc:[12]},
  caveat:'The reversal is Simpson’s paradox. Severity explains it in this fictional example. Survival rates alone cannot establish which hospital provided better care.'
 }
};
const symbol=alive=>'<circle cy="-5" r="2.3"/><path d="M-2-2h4q2 0 2 2v3h-1.4v4.5H.55V3.6h-1.1v3.9H-2.6V3H-4V0q0-2 2-2Z"/>'+(alive?'':'<path stroke="white" stroke-width="1.25" d="M-2.2 1h4.4"/>');
const colour=alive=>alive?'#097860':'#bc3549';
const icon=alive=>'<svg viewBox="-5 -8 10 16" aria-hidden="true" fill="'+colour(alive)+'">'+symbol(alive)+'</svg>';
// One permanent column per patient. Within each column, the two severity
// groups use separate lanes while rows change. Row order within a lane is stable.
const hospitalLayouts=hospitals.map((h,hi)=>{
 const [survived,count]=total(h);
 const [lessSurvivors,lessCount]=h.groups[0];
 const topRows=lessCount/10, records=[];
 for(let col=0;col<10;col++){
  const inColumn=n=>Math.ceil((n-col)/10);
  const green=inColumn(survived),topGreen=inColumn(lessSurvivors);
  const topRed=topRows-topGreen;
  const next=[0,topRows];
  for(let row=0;row<count/10;row++){
   const id=10*row+col,alive=id<survived;
   const group=(alive ? row>=green-topGreen : row>=10-topRed)?0:1;
   const target=next[group]++;
   records.push({key:'AB'[hi]+'-'+id,id,alive,group,col,row,target,
     x:15.5+25*col, y0:25+30*row, y1:54+20*target+32*group});
  }
 }
 return records.sort((a,b)=>a.id-b.id);
});
const ease=(p,a,b)=>{
 const t=Math.min(1,Math.max(0,(p-a)/(b-a)));
 return t*t*(3-2*t);
};
// Adjacent columns have 25 units of space. The icons are 9.6 units wide
// and 17.8 high. Passing lanes are 12.5 apart and rows are at least 20 apart.
function position(r,t){
 const pass=ease(t,.08,.26)-ease(t,.69,.86);
 const y=r.y0+(r.y1-r.y0)*ease(t,.26,.69);
 return [r.x+(r.group?6.25:-6.25)*pass,y];
}
const translate=([x,y])=>'translate('+Number(x.toFixed(3))+' '+Number(y.toFixed(3))+')';
function patients(h,site,split){
 const rows=hospitalLayouts[site==='A'?0:1];
 const people=rows.map(r=>{
  const label='Patient '+site+(r.id+1)+' · '+(r.alive?'Survived':'Died')+(split?' · '+levels[r.group]:'');
  return '<g data-patient="'+r.key+'" fill="'+colour(r.alive)+'" transform="'+translate(position(r,split?1:0))+'"><title>'+label+'</title><g transform="scale(1.2)">'+symbol(r.alive)+'</g></g>';
 }).join('');
 const captions=split?h.groups.map(([n,d],i)=>'<div class="hc-stratum hc-s'+i+'"><span>'+levels[i]+' · '+d+'</span><b>'+rate([n,d])+'%</b> <small>'+n+' survived · '+(d-n)+' died</small></div>').join(''):'';
 const boundary=60+20*(h.groups[0][1]/10);
 const separator=split?'<path class="hc-separator" d="M6 '+boundary+'H250" stroke="#90afa7" stroke-width="1.5"/>':'';
 return '<div class="hc-grid'+(split?' hc-split':'')+'">'+captions+'<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 320">'+separator+people+'</svg></div>';
}
function player(){
 return '<div class="hc-player" hidden><button type="button" class="hc-play">Pause</button><input type="range" min="0" max="1000" step="1" value="0" aria-label="Regrouping progress"><span class="hc-progress">0%</span></div>';
}
export function mountHospitalMotion(root){
 const chart=root?.querySelector?.('.hc-animated');
 if(!chart||typeof requestAnimationFrame!=='function'||chart.dataset?.ready)return;
 const controls=chart.querySelector('.hc-player');
 if(!controls)return;
 const button=controls.querySelector('button'),slider=controls.querySelector('input'),readout=controls.querySelector('span');
 const records=hospitalLayouts.flat();
 const all=new Map(Array.from(chart.querySelectorAll('[data-patient]'),node=>[node.dataset.patient,node]));
 const icons=records.map(r=>all.get(r.key));
 if(icons.some(icon=>!icon))return;
 chart.dataset.ready='1';
 const duration=4200;
 let ticket=null,progress=0,origin=null,running=false;
 function paint(p){
  progress=Math.max(0,Math.min(p,1));
  for(let i=0;i<icons.length;i++)icons[i].setAttribute('transform',translate(position(records[i],progress)));
  chart.style.setProperty('--hc-labels',ease(progress,.86,.97));
  slider.value=Math.round(progress*1000);
  readout.textContent=Math.round(progress*100)+'%';
  slider.setAttribute('aria-valuetext',readout.textContent+' of regrouping');
  button.textContent=progress>=1?'Replay':running?'Pause':progress>0?'Resume':'Play';
 }
 function frame(time){
  if(!running||!chart.isConnected)return;
  if(origin===null)origin=time-progress*duration;
  paint((time-origin)/duration);
  if(progress<1)ticket=requestAnimationFrame(frame);
  else running=false;
 }
 function pause(){
  running=false;
  if(ticket!==null)cancelAnimationFrame(ticket);
  ticket=null;
  paint(progress);
 }
 function play(){
  running=true;
  origin=null;
  paint(progress>=1?0:progress);
  ticket=requestAnimationFrame(frame);
 }
 button.onclick=()=>running?pause():play();
 slider.onpointerdown=()=>{if(running)pause()};
 slider.oninput=()=>{if(running)pause();paint(Number(slider.value)/1000)};
 controls.hidden=false;
 play();
}

function comparison(standard){
 const rows=standard?[
  ['Observed',h=>survival(h),'Actual patient mix'],
  ['Standardised',h=>adjusted(h),'50% in each group']
 ]:[
  ['Overall',h=>survival(h),h=>total(h)],
  ...levels.map((name,i)=>[name,h=>rate(h.groups[i]),h=>h.groups[i]])
 ];
 return '<div class="hc-summary"><div class="hc-line hc-header"><span>30-day survival</span><span>Hospital A</span><span>Hospital B</span></div>'+
 rows.map(([label,value,detail],i)=>'<div class="hc-line"><div>'+label+(standard?'<small>'+detail+'</small>':'')+'</div>'+
 hospitals.map(h=>{
  const r=value(h),lead=r>value(hospitals.find(other=>other!==h));
  const sub=standard?(i?'('+h.groups.map(v=>rate(v)+'%').join(' + ')+') ÷ 2':total(h).join(' of ')):detail(h).join(' of ');
  return '<div'+(lead?' class="hc-lead"':'')+'><b>'+r+'%</b><svg class="hc-meter" viewBox="0 0 100 4" aria-hidden="true"><rect width="100" height="4" rx="2" fill="#d4e2df"/><rect width="'+r+'" height="4" rx="2" fill="'+(lead?'#0c7758':'#73888a')+'"/></svg><small>'+sub+'</small></div>';
 }).join('')+'</div>').join('')+
 '<div class="hc-foot"><i></i> Higher survival in each row</div></div>';
}
export function renderHospital(v,motion=true){
 const {view}=v;
 if(view==='reversal'||view==='standard')return comparison(view==='standard');
 const split=view==='split';
 const moving=split&&motion&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 return '<div class="hc-chart'+(moving?' hc-animated':'')+'"><div class="hc-sites">'+hospitals.map((h,i)=>{
  const [n,d]=total(h);
  return '<section class="hc-site"><div class="hc-top"><strong>'+h.name+'</strong><span>'+survival(h)+'%</span></div>'+
   '<div class="hc-totals">'+n+' survived <span>·</span> '+(d-n)+' died</div>'+patients(h,'AB'[i],split)+'</section>';
 }).join('')+'</div><div class="hc-key"><span>'+icon(true)+'Survived 30 days</span><span>'+icon(false)+'Died</span></div>'+(moving?player():'')+'</div>';
}

