import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('A5B uses one set of three WebP assets for each screen size',async()=>{
 const prev=globalThis.matchMedia;
 try {
  for(const small of [false,true]){
   globalThis.matchMedia=query=>({matches:small&&query==='(max-width: 760px)'});
   const {aerial}=await import('../js/aerial.js?small='+small);
   const bytes=new Set();
   for(const stage of ['past','change','today']){
    const svg=aerial.render({stage});
    assert.doesNotMatch(svg,/data:image|base64|\.png/);
    const src=[...svg.matchAll(/xlink:href="(assets\/[^"]+)"/g)].map(x=>x[1]);
    assert.deepEqual(src,['houses','land','trees'].map(n=>'assets/aerial-'+n+(small?'-sm':'')+'.webp'));
    src.forEach(v=>bytes.add(v));
   }
   assert.equal(bytes.size,3);
   let total=0;
   for(const n of bytes){
    const data=readFileSync(new URL('../'+n,import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WEBP');
    total+=data.length;
   }
   assert.ok(total<(small?400000:900000));
  }
 } finally {if(prev===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=prev;}
});

test('The active cache keeps the aircraft and red roofs and excludes A4 and A5 artwork',()=>{
 const manifest=readFileSync(new URL('../cache-index.js',import.meta.url),'utf8');
 assert.doesNotMatch(manifest,/motorcycles\.jpg|salvage\.jpg|house-(sky|facades)\.webp|drafts\//);
 for(const src of ['aircraft-zones.jpg','aerial-land.webp','aerial-trees.webp','aerial-houses.webp']){
  assert.ok(manifest.includes('assets/'+src),src);
 }
});
