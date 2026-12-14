import {aircraftImage} from './aircraft-art.js';
import {illustrations} from './illustrations.js';

// Match aerial.js at module load so a later phone rotation can't fetch both sets.
const small=typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches;
const shared={
 A3:[aircraftImage],
 A5:['assets/house-sky.webp','assets/house-facades.webp'],
 A5B:['houses','land','trees'].map(n=>'assets/aerial-'+n+(small?'-sm':'')+'.webp'),
 B9:['assets/rapid-test.webp']
};
const questions={
 ...shared,
 A4:[illustrations.motorcycles],
 B3:[illustrations.abstractPainting],
 B6:['assets/drinks-a.webp','assets/drinks-b.webp']
};
const projector={...questions,A4:[illustrations.salvage]};

// Retain only one activity's decoded artwork. A failed hint must never prevent
// an actual question from requesting the file again.
const prepared=new Map();
function load(src,priority){
 const cached=prepared.get(src);
 if(cached){
  if(priority==='high')cached.image.fetchPriority='high';
  return cached.ready;
 }
 const image=new Image();
 image.decoding='async';
 image.fetchPriority=priority;
 const ready=new Promise((resolve,reject)=>{
  if(typeof image.decode==='function'){
   image.src=src;
   resolve(image.decode());
  }else{
   image.onload=()=>resolve();
   image.onerror=reject;
   image.src=src;
  }
 }).catch(()=>{
  if(prepared.get(src)?.image===image)prepared.delete(src);
  throw new Error('The image could not load. Check your connection and try again.');
 });
 prepared.set(src,{image,ready});
 return ready;
}

// Only prepare public artwork. Never infer a participant's assignment,
// prepare a private outcome, or start a timed exposure here.
export function prepareMedia(id,role='participant'){
 const files=role==='projector'?projector:role==='presenter'?shared:questions;
 const sources=Object.hasOwn(files,id)?files[id]:[];
 for(const src of prepared.keys())if(!sources.includes(src))prepared.delete(src);
 const network=globalThis.navigator?.connection;
 if(typeof Image!=='function'||network?.saveData||['slow-2g','2g','3g'].includes(network?.effectiveType))return;
 for(const src of sources)load(src,'low').catch(()=>{});
}

export const isNeighbourhood=visual=>visual?.kind==='street'&&visual.view==='aerial';

// Keep progressive JPEGs and the layered neighbourhood off screen until
// every source has decoded. Reuse any work started by a background hint.
export function readyVisual(visual){
 if(typeof Image!=='function'||!visual)return null;
 const id=isNeighbourhood(visual)?'A5B':visual.reveal?null:
  visual.kind==='art'?'B3':visual.kind==='motor'?'A4':visual.kind==='aircraft'?'A3':null;
 if(!id)return null;
 const sources=questions[id];
 for(const previous of prepared.keys())if(!sources.includes(previous))prepared.delete(previous);
 return Promise.all(sources.map(src=>load(src,'high')));
}
