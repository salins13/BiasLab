import {defaults,makePrompt,modules} from './modules.js';
import {SKIP} from './core.js';

export const selfPaced=run=>run?.module==='A7'&&run.selfPaced===true;
export const progressKey=id=>id+'_progress';
export const progressForTurn=turn=>progressKey(turn.slice(0,-2));
const m=modules.A7;

export function quizPromptFor(choices){
 return makePrompt(m,'All',choices.length,choices.map(q=>({q})),defaults);
}

// A single open turn lets people work independently. Only the room owner
// can extend the saved history. Recompute all scores from validated choices.
export function quizPath(history,raw){
 const choices=[];
 let stopped=false,invalid=false,accepted=false;
 if(typeof history==='string'){
  try{history=JSON.parse(history);}catch{invalid=true;}
 }
 if(history!=null){
  if(!Array.isArray(history)||history.length>=m.stages)invalid=true;
  else for(const q of history){
   if(!quizPromptFor(choices).fields[0].options.includes(q)){invalid=true;break;}
   choices.push(q);
  }
 }
 if(!invalid&&raw!=null){
  let item;
  try{item=JSON.parse(raw);}catch{}
  if(item?.level!==choices.length+1)invalid=true;
  else if(item.skip===true&&item.q===undefined)stopped=true;
  else if(item.skip===undefined&&quizPromptFor(choices).fields[0].options.includes(item.q)){
   choices.push(item.q);
   accepted=true;
  }else invalid=true;
 }
 const finished=choices.length===m.stages;
 return {choices,stopped,finished,invalid,advance:accepted&&!finished};
}

export function quizSubmission(level,value){
 return JSON.stringify(value===SKIP?{level,skip:true}:{level,q:value.q});
}

// With the existing write-once Firebase rules the dashboard automatically
// saves the current choice and reopens just this participant's input together.
// A final answer or skip stays locked. A pending answer still counts at close.
export function quizAdvances(room){
 const run=room?.run;
 if(!selfPaced(run)||room.state?.phase!=='open')return {};
 const turn=run.id+'_0',prior=progressKey(run.id);
 const updates={};
 for(const [uid,raw] of Object.entries(room.answers?.[turn]||{})){
  if(!run.assign?.[uid]||!room.packets?.[uid]?.[turn]?.quiz)continue;
  const path=quizPath(room.answers?.[prior]?.[uid],raw);
  if(!path.advance)continue;
  updates['answers/'+prior+'/'+uid]=JSON.stringify(path.choices);
  updates['answers/'+turn+'/'+uid]=null;
 }
 return updates;
}
