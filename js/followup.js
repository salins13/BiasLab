// These are fictional six-month outcomes. Outcomes for both groups of missing patients stay unknown until tracing.
const programmes = [
  {id:'A', enrolled:100, assessed:50, improved:40, tracedImproved:10},
  {id:'B', enrolled:100, assessed:90, improved:54, tracedImproved:6}
];
const visual = stage => ({kind:'followup',stage});
const frame = (stage,title,text) => ({title,text,visual:visual(stage),showOnDashboard:true});
export const followupExercise = {
  title:'Physiotherapy follow-up', kind:'followup',
  prompt:()=>({
    caption:'Researchers wanted to compare outcomes between two physiotherapy programmes. Patients who attended their six-month follow-up visit were recruited for the assessment.',
    visual:visual('report'),
    fields:[{key:'q',type:'choice',text:'Based on these results, which programme would you recommend to a new patient?',
      options:['Programme A','Programme B','Both seem equally effective','I need more information to decide']}]
  }),
  revealLabel:'See who started',
  advanceLabels:['Follow the patients','Compare improvement','Trace the missing patients'],
  frames:[
    frame('start','100 patients started each programme','Both programmes planned to assess all patients after six months. Each figure represents one patient.'),
    frame('loss','Who attended the six-month follow-up visit?','Of the 100 patients who started each programme, 50 attended the visit in Programme A and 90 in Programme B. We don’t yet know whether the missing patients improved.'),
    frame('observed','Improvement among patients who attended','Programme A looks better among those assessed. What if the 50 missing patients in A and the 10 in B had different outcomes?'),
    frame('traced','The comparison reverses','Among the patients traced later, 10 of 50 in A (20%) and 6 of 10 in B (60%) had improved by six months. Leaving them out made A look more successful, while B’s rate stayed the same. This is attrition bias.')
  ],
  presenterNote:'The initial report gives too little information to recommend a programme. Ask what would happen if the missing patients improved at the same rate as those assessed. In B, 6 of 10 improved, matching the 60% among those assessed. In A, 10 of 50 traced patients improved (20%), compared with 80% of those assessed at the follow-up visit. The difference in outcomes explains why loss biased A’s result. The movement illustrates the six-month change. Individual departure dates are unknown. In this example, tracing confirms the outcomes. Never count a missing patient as a treatment failure by default.'
};

const rate=(n,d)=>Math.round(n*100/d)+'%';
function report(){
  return '<div class="fu-report">'+programmes.map(p=>
    '<div class="fu-report-line"><div><b>Programme '+p.id+'</b><span>'+p.improved+' of '+p.assessed+' assessed patients improved</span></div>'+
    '<strong>'+rate(p.improved,p.assessed)+'</strong><div class="fu-meter" aria-hidden="true"><i style="width:'+rate(p.improved,p.assessed)+'"></i></div></div>'
  ).join('')+'</div>';
}

// Each column holds five patients. Put the first missing column of each programme at the same edge of the tray.
const trayShift=p=>527-(17+p.assessed/5*23);
const patient='M0 -12a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9M-7 1Q-7 -1 -3 -1H3Q7 -1 7 1V6Q7 7 5 7H4V12H1V7H-1V12H-4V7H-5Q-7 7-7 6Z';
const shades={retained:'#285e87',lost:'#788592',better:'#007761',same:'#bf5527'};
const splitStage=stage=>stage==='observed'||stage==='loss';
function stateAt(p,stage,i){
  if(i>=p.assessed && splitStage(stage))return 'lost';
  if(stage==='start'||stage==='loss')return 'retained';
  if(i<p.assessed)return i<p.improved?'better':'same';
  // Each column of five traced patients includes one who improved in A and three in B.
  const improvedPerColumn=p.tracedImproved/((p.enrolled-p.assessed)/5);
  return i%5<improvedPerColumn?'better':'same';
}
function people(p,stage){
  let icons='';
  for(let i=0;i<p.enrolled;i++){
    const col=Math.floor(i/5),row=i%5,kind=stateAt(p,stage,i);
    const x=17+col*23, y=18+row*28;
    const moving=i>=p.assessed?' data-fu-move="'+(col-p.assessed/5)+'"':'';
    icons+='<path data-patient="'+p.id+i+'" data-outcome="'+kind+'"'+moving+
      ' fill="'+shades[kind]+'" d="'+patient+'" transform="translate('+(x+(kind==='lost'?trayShift(p):0))+' '+y+')"/>';
  }
  return '<svg class="fu-grid" viewBox="0 0 748 148" aria-hidden="true" focusable="false">'+
    '<rect x="508" y="1" width="239" height="146" rx="10" fill="#f3f6f7" stroke="#a4b3be" stroke-dasharray="6 5" stroke-width="1.6"/>'+
    '<g>'+icons+'</g></svg>';
}
function row(p,stage){
  const outcomes=stage==='observed'||stage==='traced';
  const count=splitStage(stage)?p.assessed:p.enrolled;
  const unknown=p.enrolled-count;
  const totalImproved=p.improved+(stage==='traced'?p.tracedImproved:0);
  const desc=outcomes ? totalImproved+' of '+count+' improved' : stage==='start'?'started':'in follow-up';
  const label=outcomes?'outcomes unknown':'lost to follow-up';
  const status=outcomes?rate(totalImproved,count):count;
  const resolved=stage==='traced';
  const aria='Programme '+p.id+'. '+(outcomes?desc+', '+status+'. '+(count-totalImproved)+' did not improve.':count+' '+desc+'.')+' '+unknown+' '+label+'.';
  return '<div class="fu-row" data-fu-row="'+p.id+'" role="img" aria-label="'+aria+'">'+
    '<div class="fu-stat"><b>Programme '+p.id+'</b><strong data-fu-value>'+status+'</strong><span data-fu-label>'+desc+'</span></div>'+
    '<div class="fu-plot">'+people(p,stage)+
    '<div class="fu-side" '+(unknown?'hidden':'')+'><b data-fu-side-value>'+(resolved?rate(p.improved,p.assessed)+' → '+status:'0')+'</b><span>'+(resolved?p.tracedImproved+' of '+(p.enrolled-p.assessed)+' traced patients improved':label)+'</span></div>'+
    '<div class="fu-lost" '+(unknown?'':'hidden')+'><b data-fu-count>'+unknown+'</b> '+label+'</div></div></div>';
}
function key(color,label){
  return '<span><i style="background:'+shades[color]+'"></i>'+label+'</span>';
}
export function renderFollowup(v,motion=true){
  const stage=v.stage;
  if(stage==='report')return report();
  const animated=motion && (stage==='loss'||stage==='traced');
  const outcomes=stage==='observed'||stage==='traced';
  const legend=outcomes?key('better','Improved')+key('same','Did not improve')+(stage==='observed'?key('lost','Outcome unknown'):''):
    key('retained',stage==='start'?'Enrolled':'In follow-up')+(stage==='loss'?key('lost','Lost to follow-up'):'');
  const labels={start:'Start of treatment',loss:'Six months',observed:'Six-month follow-up visit',traced:'Improvement before and after tracing'};
  const clock=stage==='loss'?'<div class="fu-time"><span>Start</span><span class="fu-track"><i></i></span><span>6 months</span></div>':'<b>'+labels[stage]+'</b>';
  return '<div class="fu" data-followup="'+stage+'">'+
    '<div class="fu-top">'+clock+(animated?'<button type="button" class="fu-toggle" hidden>Replay</button>':'')+'</div>'+
    programmes.map(p=>row(p,stage)).join('')+
    '<div class="fu-key">'+legend+'</div></div>';
}

// The static markup always shows the settled state, including with reduced motion or print.
export function mountFollowup(root){
  for(const node of root.querySelectorAll('[data-followup]')){
    const button=node.querySelector('.fu-toggle');
    if(!button || node.dataset.mounted || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)continue;
    node.dataset.mounted='true';
    const tracing=node.dataset.followup==='traced';
    const bar=node.querySelector('.fu-track i');
    const groups=programmes.map(p=>{
      const row=node.querySelector('[data-fu-row="'+p.id+'"]');
      const columns=(p.enrolled-p.assessed)/5;
      const moving=Array.from(row.querySelectorAll('[data-fu-move]'),(el,i)=>{
        const col=Math.floor(i/5), index=p.assessed+i;
        const order=tracing?col:columns-1-col;
        const delay=columns===2 ? .14+.46*order : .06+.072*order;
        return {el,delay,x:17+Math.floor(index/5)*23,y:18+(i%5)*28,
          outcome:tracing?stateAt(p,'traced',index):'retained'};
      });
      return {p,moving,offset:trayShift(p),value:row.querySelector('[data-fu-value]'),
        detail:row.querySelector('[data-fu-label]'),side:row.querySelector('.fu-side'),
        lost:row.querySelector('.fu-lost'),count:row.querySelector('[data-fu-count]')};
    });
    const duration=tracing?3600:5500;
    let start=0,elapsed=0,playing=false,id;
    const clamp=x=>Math.min(1,Math.max(0,x));
    function paint(t){
      if(bar)bar.style.transform='scaleX('+t+')';
      for(const {p,moving,offset,value,detail,side,lost,count} of groups){
        let displaced=0,improved=p.improved;
        for(const m of moving){
          const part=clamp((t-m.delay)/.26);
          const progress=part*part*(3-2*part);
          const fraction=tracing?1-progress:progress;
          const outside=fraction>=.5;
          if(outside)displaced++;
          else if(m.outcome==='better')improved++;
          m.el.setAttribute('transform','translate('+(m.x+offset*fraction).toFixed(2)+' '+m.y+')');
          m.el.setAttribute('fill',shades[outside?'lost':m.outcome]);
        }
        const present=p.enrolled-displaced;
        value.textContent=tracing?rate(improved,present):present;
        detail.textContent=tracing?improved+' of '+present+' improved':(t>0 && t<1 ? 'in follow-up · '+displaced+' lost' : 'in follow-up');
        count.textContent=displaced;
        side.hidden=tracing?t<.98:t>.055;
        lost.hidden=tracing?t>.02:t<.98;
      }
    }
    function tick(now){
      if(!node.isConnected)return;
      elapsed=Math.min(duration,Math.max(0,now-start));
      paint(elapsed/duration);
      if(elapsed<duration)id=requestAnimationFrame(tick);
      else{playing=false;button.textContent='Replay';}
    }
    function resume(){
      if(elapsed>=duration)elapsed=0;
      start=performance.now()-elapsed;
      paint(elapsed/duration);
      playing=true;button.textContent='Pause';
      id=requestAnimationFrame(tick);
    }
    button.onclick=()=>{
      if(!playing)return resume();
      cancelAnimationFrame(id);playing=false;button.textContent='Resume';
    };
    button.hidden=false;
    resume();
  }
}
