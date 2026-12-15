import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {modules} from '../js/modules.js';

test('E1 stays out of the live workshop and offline cache',()=>{
 assert.equal(Object.hasOwn(modules,'E1'),false);
 for(const file of ['index.html','cache-index.js']){
  const text=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  assert.doesNotMatch(text,/nets\.js|Mosquito-Nets|drafts\//);
 }
});

test('The E1 draft keeps both questions, choices, risk table and explanation offline',()=>{
 const source=readFileSync(new URL('../drafts/BiasLab-E1-Mosquito-Nets-Draft.html',import.meta.url),'utf8');
 const nodes=Object.fromEntries([...source.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{}]));
 const {slide,next,back}=nodes;
 slide.focus=()=>{};
 const document={getElementById:id=>nodes[id],addEventListener(){}};
 runInNewContext(source.match(/<script>([\s\S]+?)<\/script>/)[1],{document,window:{scrollTo(){}}});
 const vote=value=>slide.oninput({target:{name:'q',value}});
 assert.match(slide.innerHTML,/8 of 100.*17 of 100/);
 vote('Yes');
 next.onclick();
 assert.match(slide.innerHTML,/80 of 100.*20 of 100/);
 assert.match(slide.innerHTML,/once among children who used nets regularly and once among children who didn’t/);
 vote('No');
 next.onclick();
 assert.match(slide.innerHTML,/Where did the difference go\?.*4\/80.*1\/20.*4\/20.*16\/80/);
 back.onclick();
 assert.match(slide.innerHTML,/value="No" checked/);
 next.onclick();
 next.onclick();
 assert.match(slide.innerHTML,/overadjustment bias/);
 assert.match(slide.innerHTML,/Programme helped\? <b>Yes.*Adjust for net use\? <b>No/);
 next.onclick();
 assert.match(slide.innerHTML,/Question 1 of 2/);
 assert.doesNotMatch(slide.innerHTML,/ checked/);
});
