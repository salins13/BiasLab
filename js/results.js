import {recallResults} from './drinks.js';
import {sleepTimes,firstUse,sleepTables} from './sleep.js';
import {SKIP,asObj,parse,valid,mean,median,fmt,pct,percent,rng} from './core.js';
import {choiceLabels,modules,makePrompt} from './modules.js';
import {quizPath,quizPromptFor} from './challenge.js';
import {selfPaced,progressKey,stepSubmission,hasFollowup,followupHistory,readFollowup} from './progress.js';
const spec=(head,rows)=>({head,rows});
const ratio=(n,d)=>d?n+'/'+d+' · '+pct(n,d):'—';
const groupName=a=>choiceLabels[a]||a;
const privateRatio=(n,d,mock)=>!mock&&(d<5||n<3||d-n<3)?'Suppressed':ratio(n,d);
// The latest submitted choice can still be awaiting acknowledgement when
// the presenter closes the challenge. Count it together with saved choices.
function* challengeEntries(room,run){
 const turn=run.id+'_0',history=room.answers?.[progressKey(run.id)],pending=room.answers?.[turn];
 for(const uid of Object.keys(asObj(run.assign))){
  if(room.packets?.[uid]?.[turn]?.quiz?.level!==1)continue;
  yield [uid,quizPath(history?.[uid],pending?.[uid])];
 }
}
function challengeRounds(room,run){
 const rounds=Array.from({length:modules.A7.stages},()=>({}));
 for(const [uid,{choices,stopped}] of challengeEntries(room,run)){
  choices.forEach((q,s)=>{rounds[s][uid]={q};});
  if(stopped)rounds[choices.length][uid]=SKIP;
 }
 return rounds;
}
export function quizCounts(room,run){
 const counts={inProgress:0,finished:0,stopped:0};
 for(const [,path] of challengeEntries(room,run)){
  if(path.finished)counts.finished++;
  else if(path.stopped)counts.stopped++;
  else if(path.choices.length)counts.inProgress++;
 }
 return counts;
}
// Read the initial answer from the open slot until the dashboard saves it.
// Validate each answer against its own question. Missing or skipped follow-ups
// never change the first answer, even if the presenter closes mid-transition.
function* followupEntries(room,run){
 const turn=run.id+'_0',history=room.answers?.[progressKey(run.id)];
 for(const [uid,arm] of Object.entries(run.assign||{})){
  const initial=room.packets?.[uid]?.[turn];
  if(!initial)continue;
  const prior=history?.[uid],saved=readFollowup(run.module,prior);
  if(prior!=null&&(!saved||saved.arm!==arm))continue;
  const raw=room.answers?.[turn]?.[uid];
  const item=raw==null?null:parse(raw);
  let value;
  if(item?.level===(saved?2:1)){
   if(item.skip===true&&item.q===undefined&&item.latency===undefined)value=SKIP;
   else if(item.skip===undefined){
    const prompt=saved?makePrompt(modules[run.module],arm,1,[saved.answer],run.opts):initial;
    if(prompt&&valid(prompt,item))value=Object.fromEntries(prompt.fields.map(({key})=>[key,item[key]]));
   }
  }
  const first=saved?saved.answer:value;
  if(first)yield {uid,first,followup:saved?value:undefined,record:prior??followupHistory(run.module,arm,first),saved};
 }
}
export function followupAdvances(room){
 const run=room?.run;
 if(!selfPaced(run)||!hasFollowup(run.module)||room.state?.phase!=='open'||room.state.turn!==run.id+'_0')return {};
 const updates={};
 for(const {uid,record,saved} of followupEntries(room,run)){
  if(!record||saved)continue;
  updates['answers/'+progressKey(run.id)+'/'+uid]=record;
  updates['answers/'+room.state.turn+'/'+uid]=null;
 }
 return updates;
}
function followupRounds(room,run){
 const rounds=[{},{}];
 for(const {uid,first,followup} of followupEntries(room,run)){
  rounds[0][uid]=first;
  if(followup)rounds[1][uid]=followup;
 }
 return rounds;
}
export function followupCounts(room,run){
 let complete=0,pending=0,skipped=0;
 for(const {record,first,followup} of followupEntries(room,run)){
  if(first===SKIP||followup===SKIP)skipped++;
  else if(record&&!followup)pending++;
  else complete++;
 }
 return {complete,pending,skipped};
}
const pacedRounds=(room,run)=>hasFollowup(run.module)?followupRounds(room,run):challengeRounds(room,run);
export function roundData(room,run,s){
 if(selfPaced(run))return pacedRounds(room,run)[s]||{};
 const k=run.id+'_'+s, out={};
 for(const [u,raw] of Object.entries(asObj(room.answers?.[k]))){
 const prompt=room.packets?.[u]?.[k];const value=parse(raw);
 if(prompt&&valid(prompt,value))out[u]=value;
 }return out;
}
export function individual(room,run,uid,s){return Object.fromEntries(Array.from({length:s},(_,i)=>[i,roundData(room,run,i)[uid]]));}
function dist(values,group,sensitive,mock){let vals=values.map(v=>v.q);const usable=vals.filter(x=>x!=='Not applicable'), list=[...new Set(vals)].sort();
 if(sensitive&&!mock&&(vals.length<5||list.some(x=>vals.filter(y=>y===x).length<3)))return [[group,'Suppressed',vals.length,'—',null]];
 return list.map(value=>{const d=value==='Not applicable'?vals.length:usable.length;const n=vals.filter(x=>x===value).length;return [group,value,n,pct(n,d),percent(n,d)];});}
function numeric(values){const a=values.map(v=>v.q);return [a.length,fmt(mean(a)),fmt(median(a)),a.length?Math.min(...a)+'–'+Math.max(...a):'—'];}
function pairedReaders(d,run,groups){
 return Object.keys(d[0]).filter(u=>Object.hasOwn(d[1],u)&&groups.includes(run.assign?.[u]));
}
// Show the selected subset first. The next reveal restores the full denominator.
export function quizFrame(frame,summary,i){
 const [all,stopped,finished]=summary.table.rows;
 if(i===0)return {...frame,table:{head:summary.table.head,rows:[finished]}};
 const gap=summary.accuracyGap;
 const contrast=gap==null?'There are too few responses to compare the groups.':
  gap===0?'The two percentages were equal in this session.':
  'Using only finishers would put first-question accuracy '+fmt(Math.abs(gap))+' percentage points '+(gap>0?'higher':'lower')+' than the figure for everyone who started.';
 return {...frame,text:contrast+' '+frame.text,table:{head:summary.table.head,rows:[finished,stopped,all]}};
}
// Build the comparison from the same privacy-filtered counts used for export.
// Do not send a denominator or bar width for a suppressed arm.
export function handwashingFrame(frame,summary){
 const handwashing={};
 for(const arm of modules.B7.arms){
  const rows=summary.table.rows.filter(([group])=>group===groupName(arm));
  const total=rows.reduce((sum,[,,count])=>sum+count,0);
  if(!total)handwashing[arm]={empty:true};
  else if(rows.some(([,answer])=>answer==='Suppressed'))handwashing[arm]={suppressed:true};
  else handwashing[arm]={yes:rows.find(([,answer])=>answer==='Yes')?.[2]??0,total};
 }
 return {...frame,handwashing};
}
export function summarize(m,room,run,mock=false){
 const data=selfPaced(run)?pacedRounds(room,run):Array.from({length:m.stages||1},(_,s)=>roundData(room,run,s));
 const d=data.map(z=>Object.fromEntries(Object.entries(z).filter(([,v])=>v!==SKIP))), rows=(s,g)=>Object.entries(d[s]||{}).filter(([u])=>!g||run.assign?.[u]===g).map(([,v])=>v);
 if(m.kind==='drinkRecall')return recallResults(room,run,d[0]);
 if(m.kind==='welcomeDrinks')return {total:Object.keys(d[0]).length,note:m.presenterNote};
 const groups=m.arms||['All'];let table=null,bars=[],clouds=[],extraTables=[],note='Descriptive classroom results. A difference is not guaranteed.';
 if(m.kind==='nets'){
   const votes=d.slice(0,run.stage===0?1:2).map(v=>Object.values(v));
   const questions=['Did free nets help?','Adjust for net use?'];
   table=spec(['Answer',...votes.map((v,i)=>questions[i]+' (n = '+v.length+')')],
    m.options.map(choice=>[choice,...votes.map(v=>{
      const n=v.filter(answer=>answer.q===choice).length;
      return v.length?n+' ('+pct(n,v.length)+')':'—';
    })]));
   return {table,total:votes[0].length,note:'These questions ask different things. Each column uses the valid votes for that question, excluding skips.'};
 }else if(m.kind==='hospital'){
   const votes=d.slice(0,run.stage===0?1:2);
   const counts=votes.map(v=>Object.keys(v).length);
   table=spec(['Recommendation',...counts.map((n,i)=>'Round '+(i+1)+' (n = '+n+')')],
    m.options.map(choice=>[choice,...votes.map((v,i)=>{
     const n=Object.values(v).filter(row=>row.q===choice).length;
     return counts[i]?n+' ('+pct(n,counts[i])+')':'—';
    })]));
   const paired=Object.keys(d[0]).filter(u=>d[1][u]);
   const changed=paired.filter(u=>d[0][u].q!==d[1][u].q).length;
   const pairedVotes=paired.length===1?'One person voted twice. Their choice '+(changed?'changed.':'stayed the same.'):paired.length?changed+' of '+paired.length+' people who voted twice changed their choice.':'No one voted in both rounds.';
   return {table,total:counts[0],...(votes.length===2?{pairedVotes}:{}),note:'Percentages use valid votes in each round. Skips are excluded.'};
 }else if(m.kind==='numeric'){
   table=spec(['Group','n','Mean','Median','Range'],groups.map(g=>[groupName(g),...numeric(rows(0,g))]));
   const all=Object.values(d[0]).map(v=>v.q);
   if(all.length){const lo=Math.min(...all),step=Math.max(1,Math.ceil((Math.max(...all)-lo+1)/8));for(const g of groups){const a=rows(0,g).map(v=>v.q);for(let j=0;j<8&&lo+j*step<=Math.max(...all);j++){const low=lo+j*step,n=a.filter(v=>v>=low&&v<low+step).length;bars.push([groupName(g)+' · '+(step===1?low:low+'–'+(low+step-1)),n,a.length?100*n/a.length:0]);}}}
 }else if(m.kind==='quiz'){
   const base=Object.keys(d[0]),round3=Object.keys(d[2]||{}),x=[['All initial respondents',base],['Discontinued / did not complete',base.filter(u=>!round3.includes(u))],['Final completers',base.filter(u=>round3.includes(u))]];
   const correct=us=>us.filter(u=>d[0][u].q===m.key[0]).length;
   const finishers=x[2][1];
   const accuracyGap=finishers.length?percent(correct(finishers),finishers.length)-percent(correct(base),base.length):null;
   table=spec(['Participants','Correct on Level 1'],x.map(([g,us])=>[g,ratio(correct(us),us.length)]));
   return {table,total:base.length,accuracyGap,note:'Compare the same first question across groups.'};
 }else if(m.kind==='probe'){
   table=spec(['Group','Initial Yes','Final Yes','Initial No → Yes among known follow-ups','Unresolved after probe'],groups.map(g=>{
     const entries=Object.entries(d[0]).filter(([u])=>run.assign?.[u]===g), ini=entries.filter(([,v])=>v.q==='Yes').length, probed=g==='B'?entries.filter(([,v])=>v.q==='No'):[];
     const newYes=probed.filter(([u])=>d[1][u]?.q==='Yes').length,resolved=probed.filter(([u])=>d[1][u]).length,missing=probed.length-resolved;
     return [groupName(g),privateRatio(ini,entries.length,mock),privateRatio(ini+newYes,entries.length-missing,mock),g==='B'?privateRatio(newYes,resolved,mock):'Not probed',mock||missing>=3?missing:'—'];
   }));
 }else if(m.kind==='nonresponse'){
   table=spec(['Respondents','Physical activity threshold met'],[[ 'Initial',privateRatio(rows(0).filter(v=>v.q==='Yes').length,rows(0).length,mock)],['Reached on second request',privateRatio(rows(1).filter(v=>v.q==='Yes').length,rows(1).length,mock)]]);
 }else if(m.kind==='reverse'){
   const counts=[[0,0],[0,0]],timing=[0,0,0];
   const timingOpen=selfPaced(run)||run.stage===1;
   for(const [uid,v] of Object.entries(d[0])){
     const t=sleepTimes.indexOf(v.latency);
     if(t<0||t>2)continue;
     counts[v.q==='Yes'?0:1][t===2?1:0]++;
     if(!timingOpen||v.q!=='Yes'||t!==2)continue;
     const reason=firstUse.indexOf(d[1][uid]?.q);
     if(reason>=0)timing[Math.min(reason,2)]++;
   }
   const results=sleepTables(counts,timing,mock);
   table=results.table;
   extraTables=results.extraTables||[];
   note='Each row includes only people who remembered their time to fall asleep. The second table uses only phone users who took over 30 minutes and answered the follow-up. Other and uncertain reasons stay in its denominator.';
   if(!extraTables.length)note+=' No eligible timing responses were available.';
 }else if(m.kind==='expert'||(m.kind==='study'&&m.readings)){
   const interview=m.kind==='study';
   // Old rooms may still contain line counts. Those are not test interpretations.
   let total=0;
   table=spec(['Group',interview?'Student’s status':'Expert reading',...m.options],groups.map(g=>{
     const answers=rows(0,g).filter(v=>m.options.includes(v.q));
     total+=answers.length;
     const count=choice=>ratio(answers.filter(v=>v.q===choice).length,answers.length);
     return [groupName(g),m.readings[g],...m.options.map(count)];
   }));
   return {table,total,note:interview?'Percentages use all valid answers within each group, including Cannot determine. Skips are excluded.':'Percentages use valid positive or negative readings in each group. A dash means no valid responses.'};
 }else if(m.kind==='hotspot'||m.kind==='hostel'){
   const pairs=pairedReaders(d,run,groups),map=m.kind==='hotspot';
   const context=map?'Last year in the outlined ward':'Student’s meal history';
   const labels=map?{A:'Higher total',B:'Lower total'}:{A:'Ate chicken biryani',B:'Did not eat chicken biryani'};
   table=spec([context,'Paired n','Yes in round 1','Yes in round 2','No → Yes','Yes → No'],groups.map(g=>{
     const ids=pairs.filter(u=>run.assign[u]===g);
     const firstYes=ids.filter(u=>d[0][u].q==='Yes');
     const firstNo=ids.filter(u=>d[0][u].q==='No');
     const added=firstNo.filter(u=>d[1][u].q==='Yes').length;
     const removed=firstYes.filter(u=>d[1][u].q==='No').length;
     return [labels[g],ids.length,
       ratio(firstYes.length,ids.length),ratio(firstYes.length+added-removed,ids.length),
       ratio(added,firstNo.length),ratio(removed,firstYes.length)];
   }));
   const interpretation=map?'Compare how often each group changed its judgement.':'Every Yes is a false positive under the case definition.';
   note=pairs.length?interpretation+' Yes rates use everyone in the group who answered both rounds. Each change rate uses only those who gave the starting answer. A dash means nobody was eligible.':'No valid paired responses. Both rounds are required to compare answers.';
 }else{
   const x=groups.flatMap(g=>dist(rows(0,g),groupName(g),m.sensitive,mock));
   table=spec(['Group','Answer','Count','Percent of applicable answers'],x.map(r=>r.slice(0,4)));
   bars=x.filter(r=>r[4]!==null).map(r=>[r[0]+' · '+r[1],r[2],r[4]]);
 }
 const total=Object.keys(d[0]).length,health=m.sensitive||['probe','reverse','nonresponse'].includes(m.kind);
 const releasedTotal=health&&!mock&&total<5?null:total;
 return {table,bars,clouds,...(extraTables.length?{extraTables}:{}),note,total:releasedTotal};
}
// Rehearsal generates each mock participant's entire attempt in one action.
export function simulateChallenge(run,ids,mode){
 const rand=rng(4817),changes={},m=modules.A7;
 for(const uid of ids){
  if(!Object.hasOwn(run.assign||{},uid)||rand()<(mode==='sparse' ? .79 : .10))continue;
  const choices=[];
  for(let s=0;s<m.stages;s++){
   const level=s+1,options=quizPromptFor(choices).fields[0].options;
   const q=options[Math.floor(rand()*options.length)];
   const stop=rand()<(s===0 ? .05 : .25);
   if(stop||level===m.stages){
    if(choices.length)changes['answers/'+progressKey(run.id)+'/'+uid]=JSON.stringify(choices);
    changes['answers/'+run.id+'_0/'+uid]=stepSubmission(level,stop?SKIP:{q});
    break;
   }
   choices.push(q);
  }
 }
 return changes;
}
export function simulateFollowup(run,ids,room,mode){
 const initial=simulate(modules[run.module],run,ids,0,room,mode),rand=rng(4936),updates={};
 for(const [uid,raw] of Object.entries(initial)){
  const answer=parse(raw),slot='answers/'+run.id+'_0/'+uid;
  const record=followupHistory(run.module,run.assign[uid],answer);
  if(record){
   updates['answers/'+progressKey(run.id)+'/'+uid]=record;
   if(rand()<(mode==='sparse'?.5:.1)){
    updates[slot]=stepSubmission(2,SKIP);
    continue;
   }
   const yesRate=run.module==='B8'?.4:.5;
   const q=run.module==='D1'?firstUse[Math.floor(rand()*firstUse.length)]:rand()<yesRate?'Yes':'No';
   updates[slot]=stepSubmission(2,{q});
  }else updates[slot]=stepSubmission(1,answer);
 }
 return updates;
}
export function simulate(m,run,ids,s,room,mode){const rand=rng(4817+s*119), result={};
 for(const u of ids){const p=room.packets?.[u]?.[run.id+'_'+s];if(!p||rand()<(mode==='sparse'?.79:.10))continue;
 const v={};for(const f of p.fields){
 if(f.type==='choice')v[f.key]=f.options[Math.floor(rand()*f.options.length)];
 else if(p.visual?.kind==='bloodSpots'){
  const n=p.visual.points.length;
  const rate=mode==='contrast'?(p.visual.ultraviolet ? .95 : .60):.8;
  v[f.key]=Math.min(f.max,Math.max(0,Math.round(n*(rate+(rand()-.5)*.35))));
 }
 else if(f.type==='number')v[f.key]=Math.max(f.min,Math.min(f.max,Math.round(f.min+(f.max-f.min)*(.2+.52*rand()+(mode==='contrast'&&run.assign?.[u]==='B'?.15:0)))));
 else v[f.key]='';
 }
 if(valid(p,v))result[u]=JSON.stringify(v);
 }return result;
}
