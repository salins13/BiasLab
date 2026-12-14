// E1. Simulated counts of children with malaria / children followed in each stratum.
const arms=[
 {name:'Free nets',regular:[4,80],other:[4,20]},
 {name:'Usual practice',regular:[1,20],other:[16,80]}
];
const overall=g=>g.regular.map((x,i)=>x+g.other[i]);
const rate=([events,n])=>100*events/n+'%';
const labels=['Yes','No','Unsure'];
const rows=[['All children',overall],['Regular net use',g=>g.regular],['No regular net use',g=>g.other]];
const risks={
 head:['Net use','Free nets','Usual practice'],
 rows:rows.map(([label,values])=>[label,...arms.map(g=>values(g).join('/')+' ('+rate(values(g))+')')])
};
const visual=view=>({kind:'nets',view});
const proposal='A researcher suggests, “Let’s compare the six-month risk of malaria between the free-net group and the usual-practice group. We’ll do this twice — once among children who used nets regularly and once among children who didn’t.”';
export const netExercise={
 title:'Free mosquito nets and malaria',kind:'nets',stages:2,options:labels,
 prompt:({s})=>({
  caption:s?'After distribution, researchers checked net use before the six-month follow-up began. Some families already owned nets.':'Researchers randomly assigned 200 households to receive free mosquito nets or continue as usual. They followed one child per household for six months.',
  visual:visual(s?'use':'malaria'),
  fields:[{type:'choice',key:'q',options:labels,text:s?'Should we adjust for net use this way to measure the overall effect of distributing free nets?':'Do these results suggest that distributing free nets reduced malaria in children?'}]
 }),
 frames:[
  {title:'Where did the difference go?',showOnDashboard:true,netFrame:true,
   table:risks,text:'Overall, 9 fewer children per 100 developed malaria in the free-net group. Yet when we compare children with the same pattern of net use, both groups have the same risk. What did we leave out?'},
  {title:'Why distribute nets in the first place?',showOnDashboard:true,netFrame:true,visual:visual('path'),
   text:'To help more children sleep under a net. That change is part of the programme’s benefit. Adjusting for net use after distribution can hide this benefit. This is overadjustment bias. To estimate the overall effect, compare the groups as randomly assigned.'}
 ],
 presenterNote:'The first vote asks whether the results suggest a benefit. The second asks whether to adjust for net use. A Yes followed by a No makes sense. Ask when regular net use was measured and whether the programme could have changed it.',
 card:{
  design:'A randomised programme evaluation with one child per household',
  prevent:'For the total effect, compare children by the group their household was assigned to, regardless of subsequent net use.',
  review:'Did the analysis adjust for behaviour that the programme was intended to change? Net use after distribution is a mediator in this example.',
  items:{obs:[],cc:[]},
  caveat:'The data are simulated. Equal risks within the net-use groups do not establish that the programme had no direct effect.'
 }
};
function dots(count,ink){
 const points=Array.from({length:100},(_,i)=>'<circle cx="'+(6+12*(i%10))+'" cy="'+(6+12*Math.floor(i/10))+'" r="'+(i<count?'4.7':'3.9')+'" fill="'+(i<count?ink:'#d4dfde')+'"/>').join('');
 return '<svg viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+points+'</svg>';
}
function pathway(){
 const link='<svg class="mn-arrow" viewBox="0 0 32 22" aria-hidden="true"><path d="M2 11h26m-9-9 9 9-9 9" stroke="#537570" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
 return '<div class="mn-path"><div><strong>Free distribution</strong>100 households received nets</div>'+link+
  '<div class="mn-middle"><strong>More children slept under nets</strong>80% vs 20%</div>'+link+
  '<div><strong>Fewer children developed malaria</strong>8% vs 17%</div></div>';
}
export function renderNets(v){
 if(v.view==='path')return pathway();
 const use=v.view==='use',ink=use?'#08725d':'#b44930';
 const title=use?'Children who regularly slept under a net':'Children who developed malaria in six months';
 return '<div class="mn-chart"><div class="mn-title">'+title+'</div><div class="mn-pair">'+arms.map(g=>{
  const [cases,n]=overall(g),count=use?g.regular[1]:cases;
  return '<div class="mn-group"><div class="mn-name">'+g.name+'</div><b style="color:'+ink+'">'+rate([count,n])+'</b><div class="mn-count">'+count+' of '+n+'</div>'+dots(count,ink)+'</div>';
 }).join('')+'</div><div class="mn-key">Each dot represents one child.</div>'+
 (use?'<div class="mn-proposal">'+proposal+'</div>':'')+'</div>';
}
export function netReveal(frame){
 const f=netExercise.frames[frame.table?0:1];
 if(!f.table)return renderNets(f.visual)+'<p class="mn-explanation">'+f.text+'</p>';
 const t=f.table;
 return '<div class="mn-table"><table><caption>Children who developed malaria in six months</caption><thead><tr>'+t.head.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+
 t.rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(x=>{
  const [count,percent]=x.split(' ');
  return '<td><b>'+percent.slice(1,-1)+'</b><span>'+count+'</span></td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div><p class="mn-explanation">'+f.text+'</p>';
}

