// A10B uses the same 80 fictional riders in the question and the reveal.
// In this simplified register each person has at most one of the illustrated injuries.
export const riders=Array.from({length:80},(_,i)=>{
 const helmet=i<40,slot=i%40,serious=slot<8,minor=slot>=36;
 const headOnly=!serious&&slot<(helmet?10:20);
 return {id:i+1,slot,helmet,serious,minor,leg:serious||minor,headOnly,admitted:serious||headOnly};
});
function cohort(helmet,equal=false){
 return riders.filter(r=>r.helmet===helmet).map(r=>equal&&r.headOnly&&r.slot>=10?
    {...r,headOnly:false,admitted:false}:r);
}
export function legStats(helmet,admittedOnly,equal=false){
 const group=cohort(helmet,equal).filter(r=>!admittedOnly||r.admitted);
 const n=group.length,injured=group.filter(r=>r.leg).length;
 return {n,injured,percent:100*injured/n};
}

const revealSteps=[
 {title:'The same number of leg injuries',text:'The hospital records alone cannot answer the question. The full crash register shows 12 leg injuries in each group of 40 riders. Eight were serious and four were minor.',focus:'Which group will have more admissions? Look at the serious head injuries.',next:'Admit serious leg injuries'},
 {title:'Which leg injuries lead to admission?',text:'The hospital admits eight riders in each group for serious leg injuries. The four with minor leg injuries in each group receive outpatient care.',focus:'Watch the riders with serious head injuries. They enter hospital next.',next:'Admit serious head injuries'},
 {title:'More head injuries, more admissions',text:'Serious head injuries bring in 2 more riders with helmets and 12 more without helmets. Each group still has eight admissions for leg injuries.',focus:'Twice as many riders without helmets are admitted. Serious head injuries account for all 10 extra admissions.',next:'Compare the hospital records'},
 {title:'What do the hospital records show?',text:'Among all riders, 30% in each group had a leg injury. In hospital, the same eight leg injuries account for 80% of one group and 40% of the other because more riders without helmets were admitted for head injuries.',focus:'Which riders were left out of the hospital records?'}
];
const matched={title:revealSteps[3].title,text:'Now each group has two serious head injuries. The leg injuries stay the same. Both groups have 10 admissions, including eight for leg injuries.',focus:'The difference disappears. In both groups, 80% of admitted riders and 30% of all riders had a leg injury.'};
const comparisonLabels=['What if both groups had 2 head injuries?','Restore 2 vs 12 head injuries'];
function story(stage,equal){return stage===4&&equal?matched:revealSteps[stage-1];}
export function helmetFrame(stage,equal=false,revision=0){
 const {title,text,focus}=story(stage,equal);
 return {title,text:text+' '+focus,visual:{kind:'helmets',stage,equal,revision},showOnDashboard:true};
}
export const helmetExercise={
 title:'Helmets and leg injuries',kind:'helmets',revealLabel:'Who was admitted?',
 prompt:()=>({
  caption:'A hospital in Chennai admitted 30 two-wheeler riders injured in road crashes. Consider all riders involved in these crashes.',
  visual:{kind:'helmets',stage:0},
  fields:[{key:'q',type:'choice',text:'Was the risk of leg injury higher among riders who wore helmets than among those who did not?',options:['Yes','No','Cannot tell from hospital records alone']}]
 }),
 frames:revealSteps.map((_,i)=>helmetFrame(i+1)),
 advanceLabels:revealSteps.map(s=>s.next).filter(Boolean),comparisonLabels,
 presenterNote:'Ask why the share with leg injuries changes when only admitted riders are counted. On the last reveal, equalise the number of serious head injuries, then restore the original figures. The simulated register assumes no overlapping injuries, outpatient care for minor leg injuries and admission for serious head or leg injuries.'
};
function helmetSymbol(helmet){
 const shape=helmet?
  '<path d="M6 30C4 25 4 18 8 12A17 17 0 0 1 39 19H23l2 7 12 4 2 5H16Z" fill="#b3e0d3"/><path d="M24 19h16l-2 6H26Z" fill="#fff"/><path d="M11 17q3-7 10-8M9 29l7 1" fill="none"/>':
  '<path d="M7 37q1-8 11-10c-6-2-7-9-6-13a10 10 0 0 1 20 0v3l3 5h-4l-1 5h-5v2q8 1 10 8Z" fill="#fff"/><path d="M13 20q-5-6-1-11 9-11 20 2l-9 2-4 6-3-2q-3-1-1 4Z" fill="#b3e0d3"/>';
 return '<svg class="hm-symbol" viewBox="0 0 44 42" aria-hidden="true"><g stroke="#134e49" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+shape+'</g></svg>';
}
// Preserve the 30 records, symbols and response options shown before voting closes.
function riderIcon(r){
 const shape=r.leg?'leg':'other';
 return '<svg aria-hidden="true" class="hm-rider hm-'+shape+'" viewBox="0 0 20 36"'+(r.id?' data-rider="'+r.id+'"':'')+' style="--hm-delay:0ms"><g fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><circle cx="10" cy="5" r="3.5"/><path d="M3 20v-6q0-4 4-4h6q4 0 4 4v6h-3v14h-3V22H9v12H6V20Z"/></g>'+
  (r.leg?'<path stroke="white" stroke-width="2.1" d="m4 27 7-3m-7 7 7-3"/>':'')+'</svg>';
}
function hospitalArm(h){
 const a=legStats(h,true);
 const people=riders.filter(r=>r.helmet===h&&r.admitted).map(riderIcon).join('');
 return '<section class="hm-arm"><h3>'+helmetSymbol(h)+(h?'With helmet':'Without helmet')+'</h3><div class="hm-number" aria-live="polite"><strong>'+a.percent+'%</strong><span>'+a.injured+' of '+a.n+' had a leg injury</span></div><div class="hm-people">'+people+'</div></section>';
}
function hospitalChart(motion){
 const legend='<span>'+riderIcon({leg:true})+'Leg injury</span><span>'+riderIcon({})+'No leg injury</span>';
 return '<div class="hm-chart hm-stage-0'+(motion?'':' hm-still')+'"><div class="hm-pair">'+hospitalArm(true)+hospitalArm(false)+'</div><div class="hm-legend">'+legend+'</div></div>';
}

const person='<g class="hp-shape" stroke-linejoin="round"><circle cx="0" cy="-7.5" r="3.1"/><path d="M-5.8 3v-3.7Q-5.8-3-3-3h6Q5.8-3 5.8-.7V3h-2v7h-2.5V3h-2.6v7h-2.5V3z"/></g>';
function figure(kind){
 return '<g class="hp-'+kind+'">'+person+(kind==='other'?'':'<path class="hp-band" d="'+(kind==='head'?'M-3.7-8h7.4':'M-5 6l5-1m-5 4 5-1')+'"/>')+'</g>';
}
const categories={serious:'Serious leg injury',minor:'Minor leg injury',head:'Serious head injury',other:'Neither injury'};
const keyHTML='<div class="hp-key">'+Object.entries(categories).map(([kind,label])=>
 '<span><svg aria-hidden="true" viewBox="-8 -12 16 24">'+figure(kind)+'</svg>'+label+'</span>').join('')+'</div>';

function inside(r,stage){return stage>=2&&r.serious||stage>=3&&r.headOnly;}
function position(r,admitted){
 const slot=admitted?r.slot:39-r.slot;
 return 'translate('+(24.8+slot%10*25.6).toFixed(1)+'px,'+((admitted?178:14)+Math.floor(slot/10)*26.5)+'px)';
}
function pathIcon(r,{stage,equal,revision}){
 const admitted=inside(r,stage);
 const changed=stage===4&&revision>0&&!r.helmet&&r.slot>=10&&r.slot<20;
 const before=changed?!admitted:inside(r,stage-1);
 const kind=r.serious?'serious':r.minor?'minor':r.headOnly?'head':'other';
 const animate=before!==admitted;
 const style='--hp-to:'+position(r,admitted)+(animate?';--hp-from:'+position(r,before)+';--hp-wait:'+r.slot%10*32+'ms':'');
 return '<g class="hp-rider'+(animate?' hp-move':'')+'" data-rider="'+r.id+'" data-admitted="'+admitted+'" style="'+style+'">'+figure(kind)+'</g>';
}
function pathwayArm(helmet,v){
 const {stage,equal}=v,group=cohort(helmet,equal),all=legStats(helmet,false,equal),hospital=legStats(helmet,true,equal);
 const n=group.filter(r=>inside(r,stage)).length;
 const heads=group.filter(r=>r.headOnly).length,legs=hospital.injured,minor=all.injured-legs;
 const description='Of '+all.n+' riders, '+legs+' had serious leg injuries, '+minor+' had minor leg injuries, '+heads+' had serious head injuries and '+(all.n-all.injured-heads)+' had neither injury. '+n+' admitted so far.';
 const [score,note,metric,detail]=[
  [all.percent+'%','had a leg injury',heads,'serious head injuries'],
  [legs,'admitted for leg injuries',legs+' of '+all.injured,'leg injuries led to admission'],
  [100*n/all.n+'%','of all riders admitted',legs+' + '+heads+' = '+n,'total admissions'],
  [hospital.percent+'%','of admitted riders had a leg injury',legs+' of '+n,'admitted riders had a leg injury']
 ][stage-1];
 const label=helmet?'With helmet':'Without helmet';
 const card='<div class="hp-arm"><div class="hp-name">'+helmetSymbol(helmet)+'<div><strong>'+label+'</strong><span>'+all.n+' riders</span></div></div>'+
 '<svg class="hp-flow" viewBox="0 0 280 229" role="img" aria-label="'+description+'">'+
 '<rect x="7" y="122" width="266" height="103" rx="11" fill="#eaf1f1" stroke="#b8cece"/>'+
 '<path d="M22 144h20m-10-10v20" stroke="#316865" stroke-width="5" stroke-linecap="round"/>'+
 '<text x="51" y="150" fill="#194c4a" font-size="18" font-weight="670">Hospital</text>'+
 '<path d="M19 160H261" stroke="#c5d8d7"/>'+
 (n?'<text x="262" y="150" text-anchor="end" fill="#194c4a" font-size="18" font-weight="660">'+n+' admitted</text>':'<text x="140" y="198" font-size="17" text-anchor="middle" fill="#587471">Before admission</text>')+
 group.map(r=>pathIcon(r,v)).join('')+'</svg>'+
 '<div class="hp-score"><b>'+score+'</b><span>'+note+'</span></div></div>';
 const summary='<div><span>'+label+'</span><b>'+metric+'</b><span>'+detail+'</span></div>';
 return {card,summary};
}
export function renderHelmets(v,motion=true,localComparison=false,response=''){
 if(!v.stage)return hospitalChart(motion);
 const {stage,equal}=v,arms=[pathwayArm(true,v),pathwayArm(false,v)],s=story(stage,equal);
 const toggle=localComparison&&stage===4?'<button type="button" class="hp-toggle" aria-pressed="'+equal+'">'+comparisonLabels[Number(equal)]+'</button>':'';
 return '<div class="hp-reveal'+(motion?'':' hp-still')+'"><div class="hp-layout">'+
  '<div class="hp-figure"><div class="hp-pair">'+arms.map(a=>a.card).join('')+'</div>'+keyHTML+'</div>'+
  '<div class="hp-story" aria-live="polite"><div class="hp-copy">'+s.text+'</div>'+
  '<div class="hp-counts">'+arms.map(a=>a.summary).join('')+'</div>'+
  '<div class="hp-focus">'+s.focus+'</div>'+toggle+response+'</div></div></div>';
}
// In the offline review the switch is local. During a workshop the presenter controls it for everyone.
export function mountHelmetComparison(root){
 let equal=false,revision=0;
 function bind(){
  const button=root.querySelector('.hp-toggle');
  if(!button)return;
  button.onclick=()=>{
   equal=!equal;
   root.querySelector('.hp-reveal').outerHTML=renderHelmets(helmetFrame(4,equal,++revision).visual,true,true);
   bind().focus({preventScroll:true});
  };
  return button;
 }
 bind();
}
export function helmetPage(step,selected,esc){
 const m=helmetExercise,p=m.prompt(),q=p.fields[0],f=m.frames[step-1];
 const title='<p class="eyebrow">A10B · '+(step?'Reveal '+step+' of '+m.frames.length:'Question')+'</p><h1>'+esc(f?f.title:m.title)+'</h1>';
 if(!step){
  const visual=renderHelmets(p.visual);
  const options=q.options.map(o=>'<label class="choice"><input type="radio" name="q" value="'+esc(o)+'"'+(o===selected?' checked':'')+'><span>'+esc(o)+'</span></label>').join('');
  return title+'<p class="intro hm-caption">'+esc(p.caption)+'</p><div class="content split hm-body">'+visual+'<fieldset class="field"><legend>'+esc(q.text)+'</legend>'+options+'</fieldset></div>';
 }
 const response=step===1&&selected?'<p class="preview-response"><b>Your answer</b> · '+esc(selected)+'</p>':'';
 return title+renderHelmets(f.visual,true,true,response);
}


// This describes the original comparison only. In the alternative scenario
// the presenter removes the difference in head injuries between groups.
export function helmetDAG(visual){
 if(visual?.kind!=='helmets'||visual.stage!==4||visual.equal)return '';
 return '<figure class="hp-dag">'+
  '<div class="hp-chain" role="img" aria-label="In this example, helmet use reduces the risk of serious head injury. Serious head injury and serious leg injury can each lead to hospital admission.">'+
   '<span class="hp-node">Helmet use</span>'+
   '<span class="hp-arrow hp-risk"><span>Reduces risk of</span></span>'+
   '<span class="hp-node hp-head-node">Serious head injury</span>'+
   '<span class="hp-arrow"></span>'+
   '<span class="hp-node hp-admission">Hospital admission</span>'+
   '<span class="hp-arrow hp-left"></span>'+
   '<span class="hp-node hp-leg-node">Serious leg injury</span>'+
  '</div>'+
  '<figcaption>What happens when we restrict our analysis to hospitalised riders?</figcaption></figure>';
}
