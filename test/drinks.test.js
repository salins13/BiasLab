import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {drinks,forgotten,openingChoices,privateMessage,comparison,countersHTML,drinkGrid} from '../js/drinks.js';
import {summarize} from '../js/results.js';
import {workshopActions,projectorSummary} from '../js/presentation.js';

const packet=(id,arm)=>makePrompt(modules[id],arm,0,{},defaults);
test('Welcome drinks opens the session and returns after C2',()=>{
 const ids=Object.keys(modules);
 assert.deepEqual(ids.slice(0,2),['B6','A1']);
 assert.deepEqual(ids.slice(-2),['C2','B6Final']);
 assert.ok(!ids.includes('A9')&&!ids.includes('E1')&&ids.includes('A11'));
 const actions=(id,phase)=>workshopActions({phase},{module:id,stage:0},modules[id],id==='B6').map(([action])=>action);
 assert.deepEqual(actions('B6','closed'),['next']);
 assert.deepEqual(actions('B6Final','closed'),['show']);
 assert.deepEqual(actions('B6Final','revealed'),['teach']);
});
test('Counters have the twelve drinks in photo order. The two groups get identical text-only recall prompts',()=>{
 assert.equal(drinks.length,12);
 assert.equal(new Set(drinks).size,12);
 assert.equal(packet('B6','A').drinkGroup,'A');
 assert.equal(packet('B6','B').drinkGroup,'B');
 const a=packet('B6Final','A'),b=packet('B6Final','B');
 assert.deepEqual(a,b);
 assert.deepEqual(a.fields[0].options,[...drinks].sort().concat(forgotten));
 assert.equal(a.visual,undefined);
 assert.equal(a.preselected,undefined);
 assert.deepEqual(drinks,[
  'Watermelon Juice','Mango Shake','Buttermilk','Cold Coffee','Lime Soda','Rose Milk',
  'Orange Juice','Strawberry Shake','Tender Coconut','Chocolate Shake','Mint Mojito','Grape Juice'
 ]);
 assert.doesNotMatch(countersHTML(),/recall|memory|poisoning|gossip/i);
 for(const projecting of [false,true]){
  assert.match(countersHTML(projecting),/Before we begin, have something sweet… Don’t tell anyone what you chose\. 😉/);
  assert.doesNotMatch(countersHTML(projecting),/drinks-hospital|feel unwell/);
 }
 assert.doesNotMatch(countersHTML(true),/button|poisoning|Pondicherry|recall/i);
 for(const counter of [0,1]){
  const grid=drinkGrid(counter);
  const targets=[...grid.matchAll(/data-drink="(\d+)" aria-label="([^"]+)"/g)];
  assert.equal(targets.length,6);
  targets.forEach(([,n,label],i)=>{
   assert.equal(Number(n),6*counter+i);
   assert.equal(label,drinks[Number(n)]);
  });
 }
 assert.equal(comparison('<script>','Mango Shake'),'');
 for(const file of ['drinks-a','drinks-b','drinks-hospital']){
  const bytes=readFileSync(new URL('../assets/'+file+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(bytes.length<350000);
 }
});
test('Only the private illness message reinforces the chosen drink, once, for all 12 choices',()=>{
 for(const drink of drinks){
  const illness=privateMessage('A',drink), control=privateMessage('B',drink);
  assert.ok(illness.includes('<p class="eyebrow">A few hours later</p>'));
  assert.match(illness,/<h1>Oops!! You began to feel unwell\.<\/h1>/);
  assert.match(illness,/<img [^>]*src="assets\/drinks-hospital\.webp"/);
  assert.doesNotMatch(control,/<img|Oops!!|hospital|A few hours later|colleagues|<input|<textarea/);
  assert.ok(illness.includes('suspected food poisoning'));
  assert.ok(control.includes('<h1>An evening in Pondicherry</h1>'));
  assert.ok(control.includes('As you collect your drink, you start thinking about your plans for the evening after the workshop.'));
  assert.ok(control.includes('<strong>If you could visit just one place in Pondicherry this evening, where would you go?</strong>'));
  assert.match(control,/last time you were there.*imagine your first visit/);
  assert.ok(control.includes('<em>Hold on to that thought. We’ll come back to it later in the session.</em>'));
  assert.equal(illness.split(drink).length,2);
  assert.deepEqual(drinks.filter(name=>illness.includes(name)),[drink]);
  assert.deepEqual(drinks.filter(name=>control.includes(name)),[]);
  assert.equal(control,privateMessage('B',drinks[0]));
 }
 assert.equal(privateMessage('A','<img>'),'');
 assert.equal(privateMessage('C','Rose Milk'),'');
});
test('Recall matches by session and guest, excludes missing and skipped responses, and projects no individual drinks',()=>{
 const room={packets:{},answers:{opening_0:{},closing_0:{},another_0:{}}};
 const add=(uid,group,initial,recall)=>{
  room.packets[uid]={opening_0:packet('B6',group),closing_0:packet('B6Final',group)};
  const raw=q=>JSON.stringify(q===SKIP?SKIP:{q});
  if(initial)room.answers.opening_0[uid]=raw(initial);
  if(recall)room.answers.closing_0[uid]=raw(recall);
  room.answers.another_0[uid]=raw('Watermelon Juice');
 };
 add('guest1','A','Mango Shake','Mango Shake');
 add('guest2','A','Watermelon Juice','Lime Soda');
 add('guest3','A','Rose Milk',SKIP);
 add('guest4','B','Strawberry Shake',forgotten);
 add('guest5','B','Mango Shake',null);
 add('guest6','B',SKIP,'Watermelon Juice');
 add('guest7','B',null,'Strawberry Shake');
 add('guest8','A','Unknown','Mango Shake');
 add('guest9','A','Grape Juice','Grape Juice');
 room.packets.guest9.opening_0={wedding:'A',fields:[{key:'q',type:'choice',options:['Grape Juice']}]};
 assert.equal(Object.keys(openingChoices(room,'opening')).length,5);
 const summary=summarize(modules.B6Final,room,{id:'closing',opening:'opening'});
 assert.equal(summary.total,3);
 assert.deepEqual(summary.table.rows,[
  ['Suspected food poisoning',3,2,'1 (50%)','1 (50%)','0 (0%)'],
  ['Evening in Pondicherry',2,1,'0 (0%)','0 (0%)','1 (100%)']
 ]);
 assert.deepEqual(projectorSummary(summary),{table:summary.table});
 assert.doesNotMatch(JSON.stringify(summary),/guest\d|Watermelon Juice|Mango Shake|Strawberry Shake|Lime Soda|Rose Milk/);
 assert.equal(summarize(modules.B6Final,room,{id:'closing'}).total,0);
});
