// B6 and B6Final bookend the workshop. Drinks are in the photographed order,
// independent of the assigned story. Only the presenter joins the two answers.
import {SKIP,parse,valid,pct} from './core.js';

export const drinks=[
 'Watermelon Juice','Mango Shake','Buttermilk','Cold Coffee','Lime Soda','Rose Milk',
 'Orange Juice','Strawberry Shake','Tender Coconut','Chocolate Shake','Mint Mojito','Grape Juice'
];
export const forgotten='I don’t remember';
const answers=[...drinks].sort((a,b)=>a.localeCompare(b)).concat(forgotten);
const card={
 design:'Retrospective exposure histories in case-control studies',
 prevent:'Record exposures before outcomes occur where possible. Use the same questions and prompts for both groups.',
 review:'Did cases and controls report past exposures in the same way? Could knowing the outcome affect how accurately they remembered?',
 items:{obs:[6,9],cc:[9,11]},
 caveat:'Only the illness message repeated the drink name. The other message asked participants to picture a place. Both prompts could have affected recall, so we cannot isolate the effect of the illness story.'
};
const field=(text,options)=>({key:'q',text,type:'choice',options});
const question='Which drink would you like?';
const welcome='Before we begin, have something sweet… Don’t tell anyone what you chose. 😉';
export const opening={
 title:'Welcome drinks',kind:'welcomeDrinks',arms:['A','B'],
 prompt:({a})=>({drinkGroup:a,fields:[field(question,drinks)]}),
 frames:[{title:'Welcome to BiasLab!',text:welcome}],
 presenterNote:'Give everyone time to read their private message before starting the next activity. Keep the presenter dashboard off the projector.',
 card
};
export const closing={
 title:'Which welcome drink did you choose?',kind:'drinkRecall',arms:['A','B'],
 prompt:()=>({drinkRecall:true,fields:[field('Which welcome drink did you choose at the beginning of today’s workshop?',answers)]}),
 frames:[{title:'One workshop, two messages',showOnDashboard:true,
  text:'One group imagined falling ill. The other planned an evening in Pondicherry. If you chose a place to visit, can you still picture it? Only the illness message repeated the name of the drink. How might these two messages have affected recall? Recall bias can arise when people who become ill remember an earlier exposure differently from those who stay well.'}],
 revealLabel:'Compare recall between groups',
 presenterNote:'Only participants who confirmed a welcome drink receive this question. Ask them to use the same phone and browser.',
 card
};

export function openingChoices(room,openingId){
 const turn=openingId+'_0',choices={};
 if(!openingId)return choices;
 for(const [uid,raw] of Object.entries(room.answers?.[turn]||{})){
  const packet=room.packets?.[uid]?.[turn],answer=parse(raw);
  if(!['A','B'].includes(packet?.drinkGroup)||answer===SKIP||!valid(packet,answer)||!drinks.includes(answer.q))continue;
  choices[uid]={drink:answer.q,group:packet.drinkGroup};
 }
 return choices;
}

export function recallResults(room,run,responses){
 const choices=openingChoices(room,run.opening);
 let total=0;
 const rows=['A','B'].map(group=>{
  const members=Object.keys(choices).filter(uid=>choices[uid].group===group);
  const paired=members.filter(uid=>answers.includes(responses[uid]?.q));
  const n=paired.length;
  total+=n;
  const correct=paired.filter(uid=>responses[uid].q===choices[uid].drink).length;
  const unknown=paired.filter(uid=>responses[uid].q===forgotten).length;
  const cell=x=>n?x+' ('+pct(x,n)+')':'—';
  return [group==='A'?'Suspected food poisoning':'Evening in Pondicherry',members.length,n,cell(correct),cell(n-correct-unknown),cell(unknown)];
 });
 return {total,table:{head:['Message','Chose a drink','Answered','Same drink','Different drink','Couldn’t remember'],rows},
  note:'Percentages use everyone who answered the final question in each group, including “I don’t remember”. Skips and missing answers are excluded.'};
}

// Only the illness story reinforces the confirmed choice. Never echo free text.
export function privateMessage(group,drink){
 if(!['A','B'].includes(group)||!drinks.includes(drink))return '';
 const story=group==='A'
  ?'<p class="eyebrow">A few hours later</p><h1>Oops!! You began to feel unwell.</h1>'+
   '<img class="drinks-illness-art" src="assets/drinks-hospital.webp" width="900" height="600" alt="A patient with stomach pain resting in a hospital bed with an IV drip.">'+
   '<p>After having your <strong>'+drink+'</strong>, you developed severe abdominal cramps, vomiting and diarrhoea. You were admitted to hospital with suspected food poisoning.</p>'
  :'<p class="eyebrow">Day 2</p><h1>An evening in Pondicherry</h1>'+
   '<p>As you collect your drink, you start thinking about your plans for the evening after the workshop.</p>'+
   '<p><strong>If you could visit just one place in Pondicherry this evening, where would you go?</strong></p>'+
   '<p>Take a moment to think about the last time you were there. If you haven’t been there before, imagine your first visit.</p>'+
   '<p><em>Hold on to that thought. We’ll come back to it later in the session.</em></p>';
 return '<div class="drinks">'+story+'<p class="secret">Psst… keep this message to yourself!</p></div>';
}

export function comparison(drink,answer){
 if(!drinks.includes(drink)||!answers.includes(answer))return '';
 return '<dl class="drinks-result"><div><dt>Your original choice</dt><dd>'+drink+'</dd></div><div><dt>Your final answer</dt><dd>'+answer+'</dd></div></dl>';
}

const photo=counter=>'assets/drinks-'+(counter?'b':'a')+'.webp';
const names=counter=>drinks.slice(counter*6,counter*6+6);
export function countersHTML(projecting=false){
 const intro=projecting?welcome:welcome+'<br>Tap a counter to choose your welcome drink.';
 const tag=projecting?'div':'button';
 return '<h1>Welcome to BiasLab!</h1><p class="intro">'+intro+'</p>'+
  '<div class="drinks-pair">'+['A','B'].map((letter,i)=>
   '<'+tag+(projecting?'':' type="button" data-counter="'+i+'"')+' class="drinks-card">'+
   '<img src="'+photo(i)+'" width="1536" height="1024" alt="'+names(i).join(', ')+'">'+
   '<span>Counter '+letter+'</span></'+tag+'>'
  ).join('')+'</div>';
}

// Six adjoining photo regions form the full counter on wide screens. Phones
// use two columns so each of the printed nameplates stays legible.
export function drinkGrid(counter){
 return '<div class="drinks-grid" role="group" aria-label="Choose one drink">'+
  names(counter).map((name,i)=>
   '<button type="button" data-drink="'+(counter*6+i)+'" aria-label="'+name+'" aria-pressed="false">'+
   '<span class="drink-name">'+name+'</span><img src="'+photo(counter)+'" alt="" width="1536" height="1024">'+
   '<span class="drink-tick" aria-hidden="true">✓</span></button>'
  ).join('')+'</div>';
}
export function mountDrinks(root,submit,onError){
 let busy=false;
 const draw=counter=>{
  let choice;
  const first=counter===undefined;
  const content=first?countersHTML():
   '<p class="eyebrow">Welcome drinks · Counter '+(counter?'B':'A')+'</p><h1>'+question+'</h1>'+
   '<p>Tap a drink, then confirm your choice.</p>'+drinkGrid(counter);
  root.innerHTML=content+'<div class="row drinks-controls">'+(first?'':'<button type="button" data-confirm disabled>Confirm choice</button><button type="button" class="secondary" data-change>Change counter</button>')+
   '<button type="button" class="secondary" data-skip>Skip</button></div>';
  const confirm=root.querySelector('[data-confirm]');
  for(const image of root.querySelectorAll('[data-drink] img')){
   // The name underneath remains tappable even if the picture fails to load.
   image.onerror=()=>image.hidden=true;
   if(image.complete&&!image.naturalWidth)image.hidden=true;
  }
  root.onclick=async e=>{
   const b=e.target.closest('button');
   if(busy||!b||b.disabled)return;
   if(b.hasAttribute('data-counter'))return draw(Number(b.dataset.counter));
   if(b.hasAttribute('data-change'))return draw();
   if(b.hasAttribute('data-drink')){
    choice=drinks[Number(b.dataset.drink)];
    root.querySelectorAll('[data-drink]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    confirm.textContent='Confirm '+choice;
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
