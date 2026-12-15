import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const root=new URL('../drafts/house-lifespan/',import.meta.url);
const source=readFileSync(new URL('index.html',root),'utf8');
function preview(){
 const page={querySelector:()=>null},next={},back={};
 const document={getElementById:id=>({page,next,back})[id]};
 const script=source.match(/<script>([\s\S]*?)<\/script>/)[1];
 const mountStreet=runInNewContext(script+'\nmountStreet',{document,matchMedia:()=>({matches:true}),window:{scrollTo(){}}});
 return {page,next,back,mountStreet};
}
const normal=s=>s.replaceAll(/blst\d+_/g,'street_');
const lots=html=>Array.from(normal(html).matchAll(/<g transform="translate\((\d+) 319\)" data-site="(\d)"[^>]*><g transform="([^"]+)"><use href="#street_house(\d)"/g),r=>r.slice(1));
test('A5 draft preview, history and end frame use the same seven plots and one stationary house',()=>{
 for(const key of ['house-sky','house-facades']){
  const data=readFileSync(new URL('assets/'+key+'.webp',root));
  assert.equal(data.toString('ascii',8,12),'WEBP');
 }
 const {page,next,back}=preview();
 const initial=page.innerHTML;
 assert.match(initial,/Built to Last\?/);
 assert.match(initial,/Cannot tell from these examples/);
 assert.equal(next.textContent,'Go back 100 years');
 page.onchange({target:{name:'vote',value:'2'}});
 next.onclick();
 const past=page.innerHTML;
 assert.equal(next.textContent,'Watch the street change');
 next.onclick();
 const end=page.innerHTML;
 back.onclick();back.onclick();
 assert.match(page.innerHTML,/value="2" checked/);
 assert.equal(lots(initial).length,7);assert.equal(lots(past).length,7);
 assert.match(initial,/>2026</);assert.doesNotMatch(initial,/originals left|survivorship/i);
 assert.match(past,/>1926</);assert.match(past,/7 of 7 originals left/);
 assert.deepEqual(lots(initial),lots(end));
 assert.match(end,/1 of 7 originals left/);assert.match(end,/Survivorship bias/);
 for(let j=0;j<7;j++){
  const a=lots(initial)[j],b=lots(past)[j];
  assert.equal(a[0],b[0]);assert.ok(+b[3]<5);
  if(j===3)assert.deepEqual(a,b);else assert.ok(+a[3]>=5);
 }
});
test('A5 animation supports seeking through demolition, rebuilding, replay and reduced motion',()=>{
 const {mountStreet}=preview();
 const node=()=>({dataset:{},setAttribute(k,v){this[k]=v}});
 const nodes=new Map(['svg','[data-year]','[data-left]','[data-toggle-street]','[data-end-street]','input'].map(k=>[k,node()]));
 const svg=nodes.get('svg'),plots=Array.from({length:7},node),notes=[{},{}],bar=nodes.get('input');
 svg.dataset.streetId='test_';svg.querySelectorAll=()=>plots;
 const box={...node(),querySelector:k=>nodes.get(k),querySelectorAll:()=>notes,isConnected:true};
 box.dataset.streetAutoplay='no';bar.value='1450';
 mountStreet({querySelector:()=>box});
 assert.equal(notes[0].hidden,false);
 function seek(t){bar.value=String(t);bar.oninput();}
 seek(0);
 assert.equal(nodes.get('[data-year]').textContent,1926);
 assert.ok(notes[0].hidden);
 seek(240);assert.match(plots[1].innerHTML,/polygon/);
 seek(410);assert.match(plots[1].innerHTML,/built/);
 let left=7;
 for(let i=0;i<=1450;i+=10){
  seek(i);
  const n=parseInt(nodes.get('[data-left]').textContent);
  assert.ok(n<=left&&n>=1);
  left=n;
 }
 assert.equal(left,1);
 assert.equal(plots[3].innerHTML,undefined);
 seek(333);nodes.get('[data-end-street]').onclick();
 assert.equal(nodes.get('[data-year]').textContent,2026);
 assert.equal(nodes.get('[data-toggle-street]').textContent,'Replay');
 assert.equal(notes[1].hidden,false);
});
