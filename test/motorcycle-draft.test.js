import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('The A4 draft runs offline with its original illustrations, vote, reveal and teaching card',()=>{
 const root=new URL('../drafts/motorcycle-lifespan/',import.meta.url);
 const html=readFileSync(new URL('index.html',root),'utf8');
 const images=[...html.matchAll(/<img src="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(images,['assets/motorcycles.jpg','assets/salvage.jpg']);
 for(const path of images)assert.equal(readFileSync(new URL(path,root)).readUInt16BE(0),0xffd8);
 assert.doesNotMatch(html,/<script src|https?:|firebase/i);
 assert.match(html,/Which Motorcycle Will Last Longer\?/);
 assert.match(html,/If both motorcycles were brand new, which would you expect to last longer with daily use\?/);
 assert.match(html,/The scrapyard is missing[\s\S]*include the bikes that wore out early/);
 assert.match(html,/Retrospective cohorts[\s\S]*Q2 Define[\s\S]*Q4 Comparable[\s\S]*Q13 Loss/);
 const choices=[...html.matchAll(/<input type="radio" name="q" value="([^"]+)"/g)].map(([,value])=>({value,checked:false}));
 assert.deepEqual(choices.map(o=>o.value),['1980 cruiser','2025 sports bike']);
 const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"( hidden)?/g)].map(([,id,hidden])=>
  [id,{hidden:Boolean(hidden),querySelector:()=>({focus(){}})}]));
 const document={getElementById:id=>nodes[id],querySelectorAll:()=>choices};
 runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],{document,window:{scrollTo(){}}});
 const visible=()=>['question','reveal','teaching'].filter(id=>!nodes[id].hidden);
 assert.deepEqual(visible(),['question']);
 for(const option of choices){
  option.checked=true;
  nodes.next.onclick();
  assert.deepEqual(visible(),['reveal']);
  assert.equal(nodes.answer.textContent,'Your answer · '+option.value);
  nodes.back.onclick();
  assert.deepEqual(visible(),['question']);
  assert.equal(option.checked,true);
  nodes.next.onclick();
  nodes.next.onclick();
  assert.deepEqual(visible(),['teaching']);
  nodes.next.onclick();
  assert.deepEqual(visible(),['question']);
  assert.ok(choices.every(o=>!o.checked));
 }
 nodes.next.onclick();
 assert.deepEqual(visible(),['reveal']);
 assert.equal(nodes.answer.textContent,'');
});
