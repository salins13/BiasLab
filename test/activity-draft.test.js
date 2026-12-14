import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {modules} from '../js/modules.js';

test('A11 runs separately from the workshop and tracks all 40 doctors at every slider value',()=>{
 assert.equal(modules.A11,undefined);
 const source=readFileSync(new URL('../drafts/BiasLab-A11-Doctors-Activity-Survey-Draft.html',import.meta.url),'utf8');
 const nodes=Object.fromEntries([...source.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{}]));
 const {poll,chart,reveal,extra,explanation}=nodes;
 poll.reset=()=>{poll.elements={vote:{value:''}};};
 nodes.heading.focus=()=>{};
 chart.classList={add(){},remove(){}};
 const details={};
 const document={getElementById:id=>nodes[id],querySelector:()=>details};
 runInNewContext(source.match(/<script>([\s\S]+?)<\/script>/)[1],{document});
 const counts=()=>['met','missed','unknown'].map(c=>chart.innerHTML.split('class="study-person '+c+'"').length-1);
 assert.deepEqual(counts(),[12,4,24]);
 assert.match(chart.innerHTML,/75%/);
 poll.elements.vote.value='Cannot tell from these responses';
 poll.onsubmit({preventDefault(){}});
 assert.equal(reveal.hidden,false);
 assert.deepEqual(counts(),[18,22,0]);
 assert.match(chart.innerHTML,/45%/);
 for(let i=0;i<=24;i++){
  extra.value=String(i);
  extra.oninput();
  assert.deepEqual(counts(),[12+i,28-i,0]);
  assert.ok(chart.innerHTML.includes('>'+((12+i)*2.5)+'%</strong>'));
  if(i===8)assert.match(explanation.textContent,/Exactly half/);
  if(i===9)assert.match(explanation.textContent,/majority/);
 }
 nodes.reset.onclick();
 assert.equal(reveal.hidden,true);
 assert.deepEqual(counts(),[12,4,24]);
});
