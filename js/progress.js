import {SKIP} from './core.js';

// Each participant has one writable answer slot and private, presenter-saved
// progress. A level tag keeps a delayed submission out of the next question.
export const selfPaced=run=>run?.selfPaced===true&&['A7','B8'].includes(run.module);
export const progressKey=id=>id+'_progress';
export const progressForTurn=turn=>progressKey(turn.slice(0,-2));
export function stepSubmission(level,value){
 return JSON.stringify(value===SKIP?{level,skip:true}:{level,q:value.q});
}

// A saved first No is the only possible intermediate state in B8.
export const probeHistory=JSON.stringify(['No']);
