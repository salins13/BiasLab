// The two prompts are separated by the rest of the workshop. Only the presenter
// reads both sets of responses. The closing packet never contains an answer key.
import {SKIP,parse,valid,pct} from './core.js';

export const dishes=[
 'Idli','Dosa','Medu vada','Lemon rice','Poori','Gulab jamun',
 'Samosa','Garlic naan','Paneer tikka','Curd rice','Appalam','Jalebi'
];
const descriptions=[
 'White steamed rice cakes','Thin rolled golden crêpes','Savoury ring-shaped fritters',
 'Yellow rice with peanuts and curry leaves','Round puffed breads','Brown milk dumplings in syrup',
 'Crisp triangular pastries','Garlic flatbread','Spiced grilled cheese cubes with peppers',
 'Creamy white rice with mustard seeds and curry leaves','Thin, crisp, pale golden lentil wafers','Orange syrup spirals'
];
export const forgotten='I don’t remember';
const answers=[...dishes].sort((a,b)=>a.localeCompare(b)).concat(forgotten);
const card={
 design:'Retrospective exposure histories and case-control studies',
 prevent:'Record exposures before outcomes occur when possible. Use the same questions and prompts for both groups.',
 review:'Were exposure histories collected in the same way in the two groups? Could participants’ knowledge of the outcome affect recall?',
 items:{obs:[6,9],cc:[9,11]},
 caveat:'The illness message also repeated the dish name. Any difference could reflect the extra reminder, the story or chance.'
};
const field=(text,options)=>({key:'q',text,type:'choice',options});
export const opening={
 title:'Wedding reception',kind:'wedding',arms:['A','B'],
 prompt:({a})=>({wedding:a,fields:[field('What’s going on your plate?',dishes)]}),
 frames:[{title:'Enjoy the celebrations!',text:'Psst… don’t tell the friend sitting next to you.'}],
 presenterNote:'Let everyone read their private message before moving on. Keep the presenter dashboard off the projector.',
 card
};
export const closing={
 title:'Which dish did you eat?',kind:'weddingRecall',arms:['A','B'],
 prompt:()=>({weddingRecall:true,fields:[field('Which dish did you eat at the wedding reception?',answers)]}),
 frames:[{title:'One wedding, two messages',showOnDevices:true,
  text:'Some guests were told they had food poisoning. Others heard wedding gossip. Did the groups remember their original choices equally well? Recall bias can arise when people who became ill remember past exposures differently from those who stayed well. The illness story also repeated the dish name, which may have helped people remember.'}],
 revealLabel:'Compare recall between groups',
 presenterNote:'Only guests who confirmed a dish in the opening activity receive this question. Ask everyone to use the same browser.',
 card
};

export function openingChoices(room,openingId){
 const turn=openingId+'_0',choices={};
 if(!openingId)return choices;
 for(const [uid,raw] of Object.entries(room.answers?.[turn]||{})){
  const packet=room.packets?.[uid]?.[turn],answer=parse(raw);
  if(!['A','B'].includes(packet?.wedding)||answer===SKIP||!valid(packet,answer)||!dishes.includes(answer.q))continue;
  choices[uid]={dish:answer.q,group:packet.wedding};
 }
 return choices;
}

export function recallResults(room,run,responses){
 const choices=openingChoices(room,run.opening);
 let total=0;
 const rows=['A','B'].map(group=>{
  const guests=Object.keys(choices).filter(uid=>choices[uid].group===group);
  const paired=guests.filter(uid=>responses[uid]&&responses[uid]!==SKIP);
  const n=paired.length;
  total+=n;
  const correct=paired.filter(uid=>responses[uid].q===choices[uid].dish).length;
  const unknown=paired.filter(uid=>responses[uid].q===forgotten).length;
  const cell=x=>n?x+' ('+pct(x,n)+')':'—';
  return [group==='A'?'Food poisoning':'Wedding gossip',guests.length,n,cell(correct),cell(n-correct-unknown),cell(unknown)];
 });
 return {total,table:{head:['Message','Chose a dish','Answered','Same dish','Different dish','Couldn’t remember'],rows},
  note:'Percentages use everyone who answered the final question in that group, including “I don’t remember”. Skips and missing responses are excluded.'};
}

export function privateMessage(group,dish){
 if(!dishes.includes(dish))return '';
 const story=group==='A'
  ?'<img class="buffet-illness-art" src="assets/wedding-hospital.webp" width="900" height="600" alt=""><h1>Unfortunately, the '+dish.toLowerCase()+' you ate gave you food poisoning.</h1><p>You developed severe abdominal cramps, repeated vomiting and diarrhoea. You were admitted to hospital and given fluids through an IV drip.</p>'
  :'<h1>You spent the evening catching up with friends and listening to some very interesting wedding gossip.</h1>';
 return '<div class="buffet"><p class="eyebrow">Later that evening · Fictional scenario</p>'+story+'<p class="secret">Psst… don’t tell the friend sitting next to you.</p></div>';
}

export function comparison(dish,answer){
 if(!dishes.includes(dish)||!answers.includes(answer))return '';
 return '<dl class="buffet-result"><div><dt>Your original choice</dt><dd>'+dish+'</dd></div><div><dt>Your final answer</dt><dd>'+answer+'</dd></div></dl>';
}
export function countersHTML(){
 return '<p class="eyebrow">Opening activity · Wedding reception</p><h1>Welcome to BiasLab!</h1>'+
  '<p class="intro">We’re glad you’re here! Let’s start with a wedding feast. Pick one of the two buffet counters at random.</p>'+
  '<div class="buffet-pair">'+['A','B'].map((letter,i)=>
   '<button type="button" class="buffet-card" data-counter="'+i+'"><img src="assets/buffet-'+letter.toLowerCase()+'.webp" width="1536" height="1024" alt=""><span class="buffet-caption">Counter '+letter+'<span aria-hidden="true">→</span></span></button>'
  ).join('')+'</div>';
}

// Counter and dish selection can be changed up to confirmation. Only one
// validated dish is submitted, through the same write path as the other polls.
export function mountBuffet(root,submit,onError){
 let busy=false;
 const draw=(counter)=>{
  let choice;
  const first=counter===undefined;
  const content=first?countersHTML():
   '<p class="eyebrow">Wedding reception · Counter '+(counter?'B':'A')+'</p><h1>What’s going on your plate?</h1>'+
   '<p>Tap one dish at random, then confirm your choice.</p>'+
   '<div class="buffet-photo"><img src="assets/buffet-'+(counter?'b':'a')+'.webp" alt="" width="1536" height="1024">'+
   '<div class="buffet-targets" role="group" aria-label="Choose one dish">'+
   descriptions.slice(counter*6,counter*6+6).map((label,i)=>'<button type="button" aria-label="'+label+'" data-bowl="'+(i+counter*6)+'" aria-pressed="false"><span aria-hidden="true">✓</span></button>').join('')+
   '</div></div>';
  root.innerHTML=content+'<div class="row buffet-controls">'+(first?'':'<button type="button" data-confirm disabled>Confirm choice</button><button type="button" class="secondary" data-change>Change counter</button>')+
   '<button type="button" class="secondary" data-skip>Skip</button></div>';
  const confirm=root.querySelector('[data-confirm]');
  root.onclick=async e=>{
   const b=e.target.closest('button');
   if(busy||!b||b.disabled)return;
   if(b.hasAttribute('data-counter'))return draw(Number(b.dataset.counter));
   if(b.hasAttribute('data-change'))return draw();
   if(b.hasAttribute('data-bowl')){
    choice=dishes[Number(b.dataset.bowl)];
    root.querySelectorAll('[data-bowl]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    confirm.disabled=false;
    return;
   }
   if(!b.hasAttribute('data-skip')&&(!choice||b!==confirm))return;
   busy=true;b.disabled=true;
   try{await submit(b.hasAttribute('data-skip')?SKIP:{q:choice});}
   catch(err){busy=false;b.disabled=false;onError(err);}
  };
 };
 draw();
 return ()=>{root.onclick=null;};
}
