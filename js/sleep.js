// Both result views use the same categories as the answer choices.
export const sleepTimes=['Less than 15 minutes','15–30 minutes','More than 30 minutes','Cannot remember'];
export const firstUse=[
 'Before I first tried to fall asleep.',
 'After I tried to sleep, because I couldn’t fall asleep.',
 'After I tried to sleep, for another reason.',
 'Cannot remember'
];
const timingLabels=['Before trying to sleep','Because they couldn’t fall asleep','Other reason or unsure'];
const percent=(n,total)=>Number((100*n/total).toFixed(1))+'%';
const cell=(n,total)=>total?n+' ('+percent(n,total)+')':'—';
export function sleepTables(counts,timing){
 const table={head:['Phone use in bed','Fell asleep within 30 minutes','Took more than 30 minutes to fall asleep'],
  groupSizes:counts.map(([short,long])=>short+long),
  rows:counts.map(([short,long],i)=>
  [i?'No':'Yes',cell(short,short+long),cell(long,short+long)])};
 const total=timing.reduce((a,b)=>a+b,0);
 if(!total)return {table};
 const breakdown={title:total===1?'One phone user took over 30 minutes to fall asleep and answered the follow-up.':
   'Among the '+total+' phone users who took over 30 minutes to fall asleep and answered the follow-up',
  head:['First phone use in bed','Phone users'],
  rows:timingLabels.map((label,i)=>[label,cell(timing[i],total)])};
 if(timing[0]&&timing[1])breakdown.interpretation='For '+percent(timing[0],total)+', phone use came first and could have delayed sleep. For '+percent(timing[1],total)+', difficulty sleeping prompted phone use. This suggests reverse causation.';
 return {table,extraTables:[breakdown]};
}
export function sleepFrame(frame,index,summary){
 const table=index?summary.extraTables?.[0]:summary.table;
 return {...frame,sleepResult:true,caption:index?(table?.title||''):frame.caption,
  text:table?.interpretation||frame.text,...(table?{table}:{})};
}
function sleepAssociation(table,escape){
 const rows=table.rows.map(([used,short,long],i)=>{
  const label=used==='Yes'?'Used a phone in bed':'Didn’t use a phone in bed';
  const size=table.groupSizes?.[i];
  return '<tr><th scope="row">'+label+(size?' <span class="sleep-size">'+escape(size)+(size===1?' person':' people')+'</span>':'')+'</th>'+
   '<td>'+escape(short)+'</td><td>'+escape(long)+'</td></tr>';
 }).join('');
 return '<div class="scroll"><table aria-label="Phone use in bed and time taken to fall asleep">'+
  '<colgroup><col></colgroup><colgroup span="2"></colgroup>'+
  '<thead><tr><td aria-hidden="true"></td>'+
  '<th scope="colgroup" colspan="2">Time taken to fall asleep</th></tr>'+
  '<tr><th scope="col">Phone use in bed</th><th scope="col">30 minutes or less</th><th scope="col">More than 30 minutes</th></tr></thead>'+
  '<tbody>'+rows+'</tbody></table></div>';
}
export function sleepView(frame,escape,displayTable){
 return '<section class="sleep-results '+(frame.timing?'sleep-timing':'sleep-association')+'">'+
  (frame.caption?'<p class="sleep-caption">'+escape(frame.caption)+'</p>':'')+
  (frame.timing||!frame.table?displayTable(frame.table):sleepAssociation(frame.table,escape))+'<p class="sleep-meaning">'+escape(frame.text)+'</p></section>';
}
