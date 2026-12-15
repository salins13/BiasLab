import {activitySurvey,kioskInterview} from './studies.js';

// Counts in these figures are simulated study records, independent of live votes.
const icons={
 person:'<circle cx="12" cy="6" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>',
 cup:'<path d="M3 9h14v5a7 7 0 0 1-14 0zm14 1h2a3 3 0 0 1 0 6h-2M6 6q2-2 0-4m5 4q2-2 0-4"/>',
 factory:'<path d="M2 21V11l7-4v4l7-4v5h1l1-10h3l1 19ZM6 16h1m4 0h1m4 0h1"/>',
 note:'<path d="M5 2h10l4 4v16H5ZM9 9h6m-6 4h6m-6 4h4"/>'
};
const icon=k=>`<svg class="study-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${icons[k]}</svg>`;
const two=(a,b)=>`<div class="study-two">${a}${b}</div>`;
const tile=(k,label,value,caption)=>`<div class="study-tile"><div>${icon(k)}${label}</div><b>${value}</b><small>${caption}</small></div>`;
const result=(value,label)=>`<div class="study-result"><strong>${value}</strong><span>${label}</span></div>`;
const key=(cl,label)=>`<span><i class="${cl}"></i>${label}</span>`;
const legend=(...labels)=>`<div class="study-key">${labels.join('')}</div>`;
const title=text=>`<div class="study-title">${text}</div>`;
const ratio=(n,d)=>(n/d).toFixed(2);
const range=(value,max,initial)=>Number.isInteger(value)&&value>=0&&value<=max?value:initial;

function survey({stage}){
 const laterMet=4;
 const met=stage?12+laterMet:12,known=stage?40:16;
 const people=Array.from({length:40},(_,i)=>{
  const colour=i<12?'met':i<16?'missed':!stage?'unknown':i<16+laterMet?'met':'missed';
  return `<span class="study-person ${colour}" style="--order:${Math.max(i-16,0)}">${icon('person')}</span>`;
 });
 const group=(label,start,end)=>`<div class="study-group"><strong>${label}</strong><div class="study-people" aria-hidden="true">${people.slice(start,end).join('')}</div></div>`;
 return (stage?title('After contacting the other 24 doctors by phone'):'')+
  two(group('16 responded',0,16),group(stage?'24 contacted by phone':'24 did not respond',16,40))+
  legend(key('met',met+' met the target'),key('missed',(known-met)+' fell short'),stage?'':key('unknown','24 unknown'))+
  result(100*met/known+'%',met+(stage?' of all 40 doctors':' of 16 respondents')+' met the target');
}

// The baseline totals and the later breakdown use exactly the same 80 diagnoses.
// In this fictional cohort everyone attended all three visits before any diagnosis.
const histories=[
 {label:'Smoked at every visit',people:700,cases:49},
 {label:'Quit during follow-up',people:300,cases:15},
 {label:'Started or resumed',people:300,cases:9},
 {label:'Did not smoke at any visit',people:700,cases:7}
];
const combine=(a,b)=>({people:a.people+b.people,cases:a.cases+b.cases});
const baseline=[combine(histories[0],histories[1]),combine(histories[2],histories[3])];
const risk=g=>g.cases/g.people;
const percentRisk=g=>Number((100*risk(g)).toFixed(1))+'%';
const fraction=g=>g.cases+' / '+g.people.toLocaleString('en-US');
const visits=['Year 3','Year 6'];
function smoking({stage,value}){
 const [exposed,unexposed]=baseline;
 const initialRR=ratio(risk(exposed),risk(unexposed));
 if(!stage||stage===1){
  const tileFor=(group,label)=>tile('person',label,fraction(group),stage?'Risk · '+percentRisk(group):'Cases / participants');
  return title('New lung cancer diagnoses by year 10')+
   two(tileFor(exposed,'Smoked at baseline'),tileFor(unexposed,'Did not smoke at baseline'))+
   (stage?result(initialRR,'Risk ratio = '+percentRisk(exposed)+' ÷ '+percentRisk(unexposed)):'');
 }
 if(stage===2)return smokingChanges(range(value,1,1));
 const [always,,,never]=histories;
 const rows=histories.map((group,i)=>`<tr class="${i===0||i===3?'smoke-compare':''}"><th scope="row">${group.label}</th><td>${fraction(group)}</td><td>${percentRisk(group)}</td></tr>`).join('');
 return title(icon('calendar')+'Smoking status at baseline, year 3 and year 6')+
  `<table class="study-table smoke-history"><thead><tr><th>Smoking history</th><th>Cases by year 10 / total</th><th>Risk</th></tr></thead><tbody>${rows}</tbody></table>`+
  two(tile('person','RR by baseline status',initialRR,'All 2,000 participants'),
   tile('calendar','RR for smoking at all visits vs none',ratio(risk(always),risk(never)),percentRisk(always)+' ÷ '+percentRisk(never)+' · 1,400 participants'));
}

function smokingChanges(visit){
 const n=visit===0?200:histories[1].people;
 const same=baseline[0].people-n;
 const band=(from,to,count,colour)=>`<path d="M0 ${from} C107 ${from} 133 ${to} 240 ${to}" stroke="${colour}" stroke-width="${count*.061}" fill="none"/>`;
 const w=n*.061/2,h=same*.061/2;
 const paths=band(h,h,same,'#00796a')+band(165-h,165-h,same,'#295989')+
  band(61-w,104+w,n,'#b25b28')+band(104+w,61-w,n,'#b25b28');
 const ends=year=>`<div class="study-ends"><strong>${year}</strong><span>1,000 smoke</span><span>1,000 do not</span></div>`;
 return title('50% reported smoking at each visit')+
  `<div class="study-flows">${ends('Baseline')}<svg viewBox="0 0 240 165" aria-hidden="true">${paths}</svg>${ends(visits[visit])}</div>`+
  legend(key('met',same+' kept smoking'),key('blue',same+' remained non-smokers'),key('amber',n+' quit and '+n+' started or resumed'))+
  result((n/10)+'%',(2*n)+' of 2,000 people changed smoking status by '+visits[visit].toLowerCase());
}

const quote='“I filled my bottle at the kiosk before the lecture and left it on my desk.”';
function kiosk(){
 return `<div class="study-record"><strong>${icon('note')}Interview record</strong><p>${quote}</p></div>`;
}

const categories=['Never','Lighter','Heavier'];
const risks=[1,2,10];
const mix=[[500,100,400],[500,400,100]];
const sum=values=>values.reduce((a,b)=>a+b,0);
const count=n=>n.toLocaleString('en-US');
function coffee({stage}){
 const names=['Coffee','No coffee'];
 const cases=mix.map(group=>group.map((n,i)=>risks[i]*n/100));
 const sizes=mix.map(sum),totals=cases.map(sum);
 const rates=totals.map((total,i)=>100*total/sizes[i]);
 if(stage===2)return coffeeWeights(cases,sizes,totals,rates);
 const rr=result(ratio(...rates),'Crude risk ratio');
 if(!stage)return title('New lung cancer diagnoses')+two(...names.map((name,i)=>
  tile(i?'person':'cup',name,totals[i]+' / '+count(sizes[i]),'50% smoked')))+rr;
 const bars=mix.map((group,g)=>{
  const segment=(n,i)=>`<span class="${['grey','blue','amber'][i]}" style="width:${100*n/sizes[g]}%">${n}</span>`;
  return `<div class="study-mix"><strong>${names[g]}</strong><div aria-hidden="true">${group.map(segment).join('')}</div></div>`;
 }).join('');
 const row=(a,b,c,d)=>`<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td><td>${d}</td></tr>`;
 const rows=categories.map((name,i)=>row(name,...mix.map((v,g)=>cases[g][i]+' / '+v[i]),risks[i]+'%')).join('');
 return title(icon('cup')+'Observed number of people by smoking intensity')+
  bars+legend(key('grey','Never'),key('blue','Lighter'),key('amber','Heavier'))+
  `<table class="study-table"><caption>Observed cases / people in each category</caption><thead><tr><th>Smoking</th><th>Coffee</th><th>No coffee</th><th>Risk in both</th></tr></thead><tbody>${rows}</tbody></table>`+rr;
}

function coffeeWeights(cases,sizes,totals,rates){
 const population=sum(sizes);
 const pooled=categories.map((_,i)=>sum(mix.map(group=>group[i])));
 const weights=pooled.map(n=>n/population);
 // Smoking status combines lighter and heavier smokers into a single category.
 const status=cases.map(([never,...smokers],g)=>
  weights[0]*100*never/mix[g][0]+(1-weights[0])*100*sum(smokers)/(sizes[g]-mix[g][0]));
 const weighted=cases.map((group,g)=>group.map((n,i)=>weights[i]*100*n/mix[g][i]));
 const adjusted=weighted.map(sum);
 const observed=(n,total,risk)=>`<td>${count(n)}/${count(total)} <span>(${risk}%)</span></td>`;
 const rows=categories.map((name,i)=>{
  const weight=weights[i].toFixed(2);
  return `<tr><th scope="row">${name}</th>
   ${cases.map((group,g)=>observed(group[i],mix[g][i],risks[i])).join('')}
   <td class="coffee-weight">${count(pooled[i])}/${count(population)} <strong>= ${weight}</strong></td>
   ${weighted.map(group=>`<td class="coffee-risk">${weight} × ${risks[i]}% <strong>= ${group[i].toFixed(1)}%</strong></td>`).join('')}
  </tr>`;
 }).join('');
 const comparison=(label,values)=>`<div><dt>${label}</dt><dd>${values.map(n=>n.toFixed(1)+'%').join(' ÷ ')} <strong>= ${ratio(...values)}</strong></dd></div>`;
 return `<div class="scroll" role="region" aria-label="Smoking intensity calculations" tabindex="0"><table class="coffee-weights">
  <caption><strong>Direct standardisation</strong> · Each weight is the share of all ${count(population)} participants in that smoking category.</caption>
  <colgroup></colgroup><colgroup span="2"></colgroup><colgroup></colgroup><colgroup span="2"></colgroup>
  <thead><tr><th scope="col" rowspan="2">Smoking intensity</th><th scope="colgroup" colspan="2">Observed cases / total (risk)</th>
   <th scope="col" rowspan="2">Standard weight</th><th scope="colgroup" colspan="2">Weighted risk</th></tr>
   <tr><th scope="col">Coffee</th><th scope="col">No coffee</th><th scope="col">Coffee</th><th scope="col">No coffee</th></tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><th scope="row">Total</th>${totals.map((n,g)=>observed(n,sizes[g],rates[g].toFixed(1))).join('')}
   <td>${sum(weights).toFixed(2)}</td>${adjusted.map(n=>`<td>${n.toFixed(1)}%</td>`).join('')}</tr></tfoot>
 </table></div>
 <dl class="coffee-ratios">${comparison('Crude RR',rates)}${comparison('Adjusted for smoking status',status)}${comparison('Adjusted for smoking intensity',adjusted)}</dl>`;
}

const times=['6 months','5 years','10 years','20 years'];
const workers=[[2,12,44,120],[2,12,22,60]];
function factory({stage,value}){
 if(!stage)return title('New cancer diagnoses in six months')+
  two(tile('factory','Exposed','2 / 10,000','0.02%'),tile('factory','Unexposed','2 / 10,000','0.02%'));
 const t=range(value,3,3),xs=[53,146,249,455],y=n=>188-n*1.35;
 const axis=[0,40,80,120].map(n=>`<path d="M45 ${y(n)}H468" stroke="#c3d1d8"/><text x="36" y="${y(n)+5}" text-anchor="end">${n}</text>`).join('')+
  times.map((time,i)=>`<text x="${xs[i]}" y="212" text-anchor="middle">${time}</text>`).join('');
 function series(counts,i){
  const col=i?'#295989':'#00796a',coords=counts.slice(0,t+1).map((n,j)=>[xs[j],y(n)]);
  return `<polyline pathLength="1" points="${coords.join(' ')}" stroke="${col}" fill="none" stroke-width="4"/>`+
   coords.map(([x,y])=>i?`<rect x="${x-4}" y="${y-4}" width="8" height="8" fill="${col}" stroke="white"/>`:
    `<circle cx="${x}" cy="${y}" r="7" fill="${col}"/>`).join('');
 }
 const [a,b]=workers.map(g=>g[t]);
 return title('Cumulative diagnoses per 10,000 workers')+
  `<svg class="study-plot" viewBox="0 0 505 223" role="img" aria-label="Cumulative diagnoses through ${times[t]}">${axis}${workers.map(series).join('')}</svg>`+
  legend(key('met','Exposed · '+a),key('blue','Unexposed · '+b))+
  result(ratio(a,b),'Risk ratio at '+times[t]+' · '+a/100+'% vs '+b/100+'%');
}

const charts={activity:survey,smoking,kiosk,coffee,factory};
export function renderStudy(v,motion=true){
 if(!Object.hasOwn(charts,v.name))return '';
 return `<div class="study-chart study-${v.name}${motion&&v.stage?' study-animate':''}">${charts[v.name](v)}</div>`;
}

// Only the dashboard owns the sliders. Preview locally as the thumb moves,
// and send one small projection change on release.
const controls={
 smoking:{label:'Repeat smoking assessment',max:1,step:1,labels:visits},
 factory:{label:'Follow-up period',max:3,step:1,labels:times}
};
export function studyExplanation({visual:{name,value},text}){
 // Earlier rooms may still hold the old kiosk simulation or a saved slider.
 if(name==='kiosk')return kioskInterview.frames[0].text;
 if(name==='activity'&&value!=null)return activitySurvey.frames[0].text;
 if(name==='smoking'&&value===0)return 'By year 3, 200 people had quit and another 200 had started or resumed smoking. What might another visit reveal?';
 if(name==='factory'&&value!==3){
  return value===2?'At 10 years the two groups have started to diverge. How would the conclusion change if the study ended at five years?':
   'Both groups have the same number of diagnoses so far. Is this long enough to detect a difference that might emerge later?';
 }
 return text;
}

// Keep the audience vote panel open and the slider focused when the value changes.
export function updateStudy(root,frame){
 const container=root.querySelector('.study-chart')?.parentElement;
 if(!container)return false;
 container.innerHTML=renderStudy(frame.visual,false);
 root.querySelector('.study-explanation').textContent=studyExplanation(frame);
 return true;
}
export function mountStudy(root,frame,send){
 const {visual}=frame;
 const container=root.querySelector('.study-chart')?.parentElement;
 if(!container||!Object.hasOwn(controls,visual.name)||!visual.stage||visual.value==null)return;
 const {label,max,step,labels}=controls[visual.name];
 const format=n=>labels?labels[n]:String(n);
 container.insertAdjacentHTML('afterend',`<label class="study-control">${label} <output>${format(visual.value)}</output>
  <input type="range" aria-label="${label}" min="0" max="${max}" step="${step}" value="${visual.value}" aria-valuetext="${format(visual.value)}">
  <span><small>${format(0)}</small><small>${format(max)}</small></span></label>`);
 const host=container.nextElementSibling,input=host.querySelector('input'),output=host.querySelector('output');
 input.oninput=()=>{
  const n=input.valueAsNumber;
  output.textContent=format(n);
  input.setAttribute('aria-valuetext',format(n));
  updateStudy(root,{...frame,visual:{...visual,value:n}});
 };
 let pending,sending=false;
 input.onchange=async()=>{
  pending=input.valueAsNumber;
  if(sending)return;
  sending=true;
  try{
   while(pending!==undefined&&input.isConnected){
    const value=pending;
    pending=undefined;
    await send(value);
   }
  }finally{sending=false;}
 };
}
