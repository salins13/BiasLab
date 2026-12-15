import {SKIP,parse} from './core.js';

// Each participant has one writable answer slot and private, presenter-saved
// progress. A level tag keeps a delayed submission out of the next question.
export const pairedFollowup=id=>id==='B10'||id==='B11';
export const hasFollowup=id=>id==='B8'||pairedFollowup(id);
export const supportsSelfPacing=id=>id==='A7'||hasFollowup(id);
export const selfPaced=run=>run?.selfPaced===true&&supportsSelfPacing(run.module);
export const progressKey=id=>id+'_progress';
export const progressForTurn=turn=>progressKey(turn.slice(0,-2));
export function stepSubmission(level,value){
 return JSON.stringify(value===SKIP?{level,skip:true}:{level,q:value.q});
}

// Keep the original B8 record for workshops already in progress. B10 and B11
// start with identical prompts across groups. Save the assigned version with
// the first judgement so phones can restore the right follow-up after a reload.
const probeHistory=JSON.stringify(['No']);
export function followupHistory(id,arm,q){
 if(id==='B8'&&arm==='B'&&q==='No')return probeHistory;
 if(pairedFollowup(id)&&['A','B'].includes(arm)&&['Yes','No'].includes(q))return JSON.stringify({arm,q});
 return null;
}
export function readFollowup(id,raw){
 if(!raw)return null;
 if(id==='B8')return raw===probeHistory?{arm:'B',q:'No'}:null;
 const {arm,q}=parse(raw)??{};
 return followupHistory(id,arm,q)===raw?{arm,q}:null;
}
