import {defaults,makePrompt,modules} from './modules.js';
import {supportsSelfPacing} from './progress.js';

const version=1,stepVersion=2;
const ids=new Map(Object.entries(modules).map(([id,m])=>[m,id]));
const templates=new Map();

// A content check for clients with another question bank, not an answer key.
function signature(text){
 let hash=2166136261;
 for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
 return (hash>>>0).toString(36);
}

// Cache one set of pilot settings per variant. Never cache personal answers.
function template(id,a,s,opts){
 const m=modules[id],group=(m?.arms||['All'])[a];
 if(!ids.has(m)||!Number.isInteger(a)||!group||!Number.isInteger(s)||s<0||s>=(m.stages||1))return null;
 const key=id+':'+a+':'+s;
 const settings=id==='B4'?['stars']:id==='B5'?['spots','spotTime']:[];
 const previous=templates.get(key);
 if(previous&&settings.every(k=>previous.opts[k]===(opts[k]??defaults[k])))return previous;
 const overrides={};
 for(const k of settings){
  if(opts[k]!=null&&opts[k]!==defaults[k])overrides[k]=opts[k];
 }
 const selected={...defaults,...overrides};
 const prompt=makePrompt(m,group,s,{},selected);
 const json=JSON.stringify(prompt);
 const wire=Object.freeze({v:version,id,...(a?{a}:{}),...(s?{s}:{}),
  ...(Object.keys(overrides).length?{o:Object.freeze(overrides)}:{}),h:signature(json)});
 const entry={opts:selected,json,wire,prompt};
 templates.set(key,entry);
 return entry;
}

export function encodePrompt(packet,m,group,stage=0,opts=defaults,selfPaced=false){
 const id=ids.get(m);
 // The closing drink list uses the presenter's locale-specific sort order.
 if(!packet||!id||packet.drinkRecall)return packet;
 const arm=(m.arms||['All']).indexOf(group);
 if(arm<0)return packet;
 const t=template(id,arm,stage,opts);
 // Personalised follow-ups, scores and unexpected variants travel in full.
 if(!t?.prompt||t.json!==JSON.stringify(packet))return packet;
 // Identical prompts share the same reference, even across different arms.
 const first=arm&&template(id,0,stage,opts);
 const wire=first?.json===t.json?first.wire:t.wire;
 // Older phones must refresh before they can submit a level-tagged answer.
 // Only B8 needs its assignment up front to know whether to wait for a probe.
 if(selfPaced&&stage===0&&supportsSelfPacing(id))return {...(id==='B8'?t.wire:wire),v:stepVersion};
 return wire;
}

export function decodePrompt(packet){
 if(packet==null)return null;
 if(packet.v===undefined)return packet;
 const supported=packet.v===version||(packet.v===stepVersion&&supportsSelfPacing(packet.id)&&!packet.s);
 const t=supported&&template(packet.id,packet.a??0,packet.s??0,packet.o??defaults);
 if(!t?.prompt||t.wire.h!==packet.h){
  const error=new Error('This activity uses a different version of BiasLab. Refresh this page to continue.');
  error.code='prompt-version';
  throw error;
 }
 return t.prompt;
}

// Allow only the navigation data a participant needs. Apply the same filter
// on receipt so a rehearsal or an older presenter cannot render class results.
export function phoneState(value){
 if(!value)return null;
 const state={phase:value.phase,turn:value.turn};
 if(value.selfPaced===true)state.selfPaced=true;
 if(value.phase==='open'){
  if(value.step!=null)state.step=value.step;
  if(value.activity)state.activity=value.activity;
 }
 if(value.upcoming)state.upcoming=value.upcoming;
 if(value.reception)state.reception=true;
 return state;
}
