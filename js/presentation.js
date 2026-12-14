export const topics={A:'Selection & sampling',B:'Measurement & recall',C:'Confounding',D:'Timing',E:'Adjustment'};
export const pilotFields={
 B4:[['stars','Number of stars',4,45]],
 B5:[['spots','Number of blood spots',4,45],['spotTime','Viewing time (seconds)',3,40]],
};
export function workshopActions(state={},run,module,hasNext){
 if(!run)return [['start','Start demonstration']];
 if(module.kind==='quiz'&&run.selfPaced){
  if(state.phase==='open')return [['close','Close challenge']];
  if(state.phase==='closed')return [['show',module.revealLabel]];
 }
 if(module.kind==='quiz'&&state.phase==='revealed'&&!state.teach&&state.frame===0)return [['revealNext','Compare with everyone who started']];
 if(module.kind==='welcomeDrinks')return state.phase==='open'?[['close','Close drink selection']]:[['next','Start A1 · Geographical sampling']];
 if(module.kind==='drinkRecall'&&state.phase==='revealed')return state.teach?[['back','Back to results']]:[['teach','Teaching takeaway']];
 if(module.frames?.[0]?.visual?.kind==='medication'&&state.phase==='revealed'&&!state.teach&&state.frame===0)return [['revealNext','Show why patients stopped']];
 const canAdvance=(run.stage+1)<(module.stages||1);
 if(module.kind==='followup'&&state.phase==='revealed'&&!state.teach&&state.frame<module.frames.length-1){
  return [['revealNext',module.advanceLabels[state.frame]]];
 }
 if(module.kind==='street'&&state.phase==='revealed'&&!state.teach){
  if(state.frame===0)return [['revealNext',module.animationLabel||'Watch the street change']];
  return [['replayStreet','Replay on projector'],['teach','Teaching takeaway'],...(hasNext?[['next','Start next demonstration']]:[])];
 }
 if(module.frames?.[1]?.visual?.kind==='rowSample'&&state.phase==='revealed'&&!state.teach){
  if(state.frame===0)return [['revealNext','Draw one row per neighbourhood'],['teach','Teaching takeaway']];
  return [['resample','Draw again'],['replaySample','Replay same draw'],['teach','Teaching takeaway'],
    ...(hasNext?[['next','Start next demonstration']]:[])];
 }
 if(module.kind==='helmets'&&state.phase==='revealed'){
  const restart=['restartHelmets','Start explanation again'];
  const forward=hasNext?['next','Start next demonstration']:['start','Start selected demonstration'];
  if(state.teach)return [forward,['back','Back to results'],restart];
  if(state.frame<module.frames.length-1){
   return [['revealNext',module.advanceLabels[state.frame]],...(state.frame>0?[restart]:[])];
  }
  const matched=!!state.result?.frame?.visual?.equal;
  return [['toggleHeads',module.comparisonLabels[Number(matched)]],restart,['teach','Teaching takeaway'],forward];
 }
 if(module.kind==='admissions'&&state.phase==='revealed'&&!state.teach&&state.frame<2){
  return [['revealNext',state.frame===0?'Who was missing?':'Include all 16 students']];
 }
 if(module.kind==='nets'){
  if(state.phase==='closed')return canAdvance?[['stage','Show net use and open vote 2']]:[['show','Compare malaria risk']];
  if(state.phase==='revealed'&&!state.teach&&state.frame===0)return [['revealNext','Explain the difference']];
 }
 if(module.kind==='hospital'){
  if(state.phase==='open')return [['close','Close voting and show votes']];
  if(state.phase==='closed')return canAdvance?[['stage','Show severity and open vote 2']]:[['show','Explain the reversal']];
  if(state.phase==='revealed'&&!state.teach&&state.frame===0)return [['revealNext','Compare the same patient mix']];
 }
 if(state.phase==='open')return [['close','Close responses']];
 if(module.kind==='reverse'){
  if(state.phase==='closed')return canAdvance?[['stage','Ask phone users']]:[['show','Show 2×2 table']];
  if(state.phase==='revealed'&&!state.teach&&state.frame===0)return [['revealNext','Show which came first']];
 }
 if(state.phase==='closed')return canAdvance?[['stage','Open next question'],['show','Reveal now']]:[['show',module.revealLabel||'Reveal results']];
 if(state.phase==='revealed'){
   if(state.teach)return [...(hasNext?[['next','Start next demonstration']]:[['start','Start selected demonstration']]),['back','Back to results']];
   if(state.frame+1<module.frames.length)return [['revealNext','Next reveal'],['teach','Teaching takeaway']];
   return [['teach','Teaching takeaway'],...(hasNext?[['next','Start next demonstration']]:[['start','Start selected demonstration']])];
 }
 return [['start','Start demonstration']];
}
export function previewInput(m,a,s){
 if(m.kind==='quiz')return {s,a,own:m.key.slice(0,s).map(q=>({q}))};
 const prior={q:m.kind==='probe'?'No':'Yes'};
 return {s,a,own:m.kind==='nonresponse'?{}:{0:prior,1:prior}};
}

// The projector receives only the fields used to draw released group results.
export function projectorSummary(summary){
 return Object.fromEntries(['table','bars','clouds','extraTables','pairedVotes'].filter(k=>summary[k]!=null).map(k=>[k,summary[k]]));
}
export function facilitatorNotes(summary){
 if(!summary)return [];
 return ['First-round valid responses: '+(summary.total??'suppressed')+'.',summary.note].filter(Boolean);
}
