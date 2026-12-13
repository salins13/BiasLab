import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SKIP} from '../js/core.js';
import {modules,makePrompt,defaults} from '../js/modules.js';
import {dishes,forgotten,openingChoices,privateMessage,comparison,countersHTML} from '../js/wedding.js';
import {summarize} from '../js/results.js';
import {workshopActions,projectorSummary} from '../js/presentation.js';

const packet=(id,arm)=>makePrompt(modules[id],arm,0,{},defaults);
test('The wedding opens the session and returns only after E1',()=>{
 const ids=Object.keys(modules);
 assert.deepEqual(ids.slice(0,2),['B6','A1']);
 assert.deepEqual(ids.slice(-2),['E1','B6Final']);
 assert.ok(!ids.includes('A9')&&!ids.includes('A11'));
 const actions=(id,phase)=>workshopActions({phase},{module:id,stage:0},modules[id],id==='B6').map(([action])=>action);
 assert.deepEqual(actions('B6','closed'),['next']);
 assert.deepEqual(actions('B6Final','closed'),['show']);
 assert.deepEqual(actions('B6Final','revealed'),['teach']);
});
test('Counters have the twelve dishes in photo order. The two groups get identical text-only recall prompts',()=>{
 assert.equal(dishes.length,12);
 assert.equal(new Set(dishes).size,12);
 assert.equal(packet('B6','A').wedding,'A');
 assert.equal(packet('B6','B').wedding,'B');
 const a=packet('B6Final','A'),b=packet('B6Final','B');
 assert.deepEqual(a,b);
 assert.deepEqual(a.fields[0].options,[...dishes].sort().concat(forgotten));
 assert.equal(a.visual,undefined);
 assert.equal(a.preselected,undefined);
 assert.doesNotMatch(countersHTML(),/Idli|Samosa|poisoning|gossip/i);
 assert.match(privateMessage('A','Dosa'),/dosa.*food poisoning/);
 assert.doesNotMatch(privateMessage('B','Dosa'),/dosa|food poisoning/i);
 assert.match(privateMessage('B','Dosa'),/gossip/);
 assert.equal(comparison('<script>','Dosa'),'');
 for(const file of ['buffet-a','buffet-b','wedding-hospital']){
  const bytes=readFileSync(new URL('../assets/'+file+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
test('Recall matches by session and guest, excludes missing and skipped responses, and projects no individual dishes',()=>{
 const room={packets:{},answers:{opening_0:{},closing_0:{},another_0:{}}};
 const add=(uid,group,initial,recall)=>{
  room.packets[uid]={opening_0:packet('B6',group),closing_0:packet('B6Final',group)};
  const raw=q=>JSON.stringify(q===SKIP?SKIP:{q});
  if(initial)room.answers.opening_0[uid]=raw(initial);
  if(recall)room.answers.closing_0[uid]=raw(recall);
  room.answers.another_0[uid]=raw('Idli');
 };
 add('guest1','A','Dosa','Dosa');
 add('guest2','A','Idli','Jalebi');
 add('guest3','A','Poori',SKIP);
 add('guest4','B','Samosa',forgotten);
 add('guest5','B','Dosa',null);
 add('guest6','B',SKIP,'Idli');
 add('guest7','B',null,'Samosa');
 add('guest8','A','Unknown','Dosa');
 assert.equal(Object.keys(openingChoices(room,'opening')).length,5);
 const summary=summarize(modules.B6Final,room,{id:'closing',opening:'opening'});
 assert.equal(summary.total,3);
 assert.deepEqual(summary.table.rows,[
  ['Food poisoning',3,2,'1 (50%)','1 (50%)','0 (0%)'],
  ['Wedding gossip',2,1,'0 (0%)','0 (0%)','1 (100%)']
 ]);
 assert.deepEqual(projectorSummary(summary),{table:summary.table});
 assert.doesNotMatch(JSON.stringify(summary),/guest\d|Idli|Dosa|Samosa|Jalebi|Poori/);
 assert.equal(summarize(modules.B6Final,room,{id:'closing'}).total,0);
});
