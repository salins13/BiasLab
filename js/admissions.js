// One simulated hostel wing. Each record is used once in the two fever groups.
export const students=Array.from({length:16},(_,i)=>{
 const fever=i<8,cough=i%8<4;
 return {id:i+1,fever,cough,admitted:fever||cough};
});
export function coughStats(fever,hospitalOnly){
 const group=students.filter(s=>s.fever===fever&&(!hospitalOnly||s.admitted));
 const n=group.length,withCough=group.filter(s=>s.cough).length;
 return {n,withCough,percent:100*withCough/n};
}

export const admissionsExercise={
 title:'Hospital admissions',kind:'admissions',revealLabel:'Compare the two groups',
 prompt:()=>({
  caption:'During a simulated outbreak at a college in Chennai, 12 students from the same hostel wing were admitted to hospital. Each icon represents one student.',
  visual:{kind:'admissions',stage:0},
  fields:[{key:'q',type:'choice',text:'Among the admitted students, which group had a higher percentage with a cough?',options:['Students with fever','Students without fever','The percentage was the same','Not sure']}]
 }),
 frames:[
  {title:'Cough was more common without fever',text:'Half of the students with fever had a cough. All four students without fever had a cough. Who was missing from the hospital records?'},
  {title:'Four students stayed in the hostel',text:'In this example, the hospital admitted everyone with fever, a cough or both. The four students who stayed in the hostel had neither symptom. Which group will they join?'},
  {title:'How did admission change the picture?',text:'Across the whole wing, half of each group had a cough. Students without fever could enter the hospital group only if they had a cough. That admission rule created the apparent link. This is Berkson’s bias, a form of collider bias.'}
 ].map((frame,i)=>({...frame,visual:{kind:'admissions',stage:i+1},showOnDashboard:true})),
 presenterNote:'Ask why the number with a cough stays at four in each group. On the final screen, switch between the hospital and the whole wing to see which students change the denominator.',
};
// The review presents the last sentence as a question or takeaway.
export function admissionText(text){
 const split=text.lastIndexOf('. ')+2;
 const body=text.slice(0,split).trim(),last=text.slice(split);
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return '<p class="intro">'+escape(body)+'</p><p class="adm-take">'+escape(last)+'</p>';
}
const bust='<circle cx="19.5" cy="11.5" r="7.2"/><path d="M5 36v-3.5c0-7.6 6.2-11.6 14.5-11.6S34 24.9 34 32.5V36Z" stroke-linejoin="round"/>';
function person(s,extra=''){
 return '<svg class="adm-person '+(s.cough?'adm-cough':'adm-well')+extra+'" viewBox="0 0 42 41" aria-hidden="true" data-student="'+s.id+'"><g stroke="currentColor" stroke-width="2.1" fill="'+(s.cough?'currentColor':'white')+'">'+bust+'</g>'+
  (s.cough?'<path d="M30 10l4-3m-3 7h6m-7 4 4 3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>':'')+'</svg>';
}
function formatCounts(fever,hospitalOnly,showPercent){
 const {n,withCough,percent}=coughStats(fever,hospitalOnly);
 return '<span class="adm-n">'+withCough+' of '+n+' had a cough</span>'+(showPercent?'<b class="adm-pct">'+percent+'%</b>':'');
}
export function renderAdmissions({stage},motion=true){
 const all=stage===3,showHome=stage>=2;
 const group=fever=>{
  const title=fever?'With fever':'Without fever';
  const visible=students.filter(s=>s.admitted&&s.fever===fever);
  const count=formatCounts(fever,true,stage>0);
  return '<section class="adm-group"><h3>'+title+'</h3>'+
   '<div class="adm-grid'+(!fever&&!showHome?' adm-half':'')+'">'+
   visible.map(s=>person(s)).join('')+'</div>'+
   '<div class="adm-stat">'+(all&&!fever?'<div class="adm-if-hospital">'+count+'</div><div class="adm-if-all">'+formatCounts(false,false,true)+'</div>':count)+'</div></section>';
 };
 const key='<div class="adm-key" aria-hidden="true"><span>'+person(students[0]).replace(/ data-student="[^"]+"/,'')+'Cough</span><span>'+person(students[4]).replace(/ data-student="[^"]+"/,'')+'No cough</span></div>';
 const toggle=all?'<label class="adm-toggle"><input type="checkbox" role="switch" aria-label="Include the four students who stayed in the hostel" checked><span>Hospital only · 12</span><span>Whole wing · 16</span></label>':'';
 const home=showHome?'<div class="adm-tray"><div class="adm-house">'+
  '<svg aria-hidden="true" viewBox="0 0 28 28"><path d="M3 25h22M6 25V5h16v20M10 10h2m4 0h2m-8 5h2m4 0h2m-6 10v-5h4v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'+
  '<div><b>Stayed in the hostel</b><span>4 students with neither symptom</span></div></div>'+
  '<div class="adm-from-home">'+students.filter(s=>!s.admitted).map(s=>person(s,' adm-extra')).join('')+'</div>'+
  (all?'<strong class="adm-if-all adm-joined">Added to the group without fever ↑</strong>':'')+'</div>':'';
 return '<div class="adm-chart adm-phase-'+stage+(motion?'':' adm-still')+'">'+toggle+key+
  '<div class="adm-body" aria-live="polite">'+group(true)+group(false)+home+'</div></div>';
}
