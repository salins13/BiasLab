import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {illustrations} from '../js/illustrations.js';
import {aircraftImage} from '../js/aircraft-art.js';
import {renderVisual} from '../js/visuals.js';

test('Illustrations use local JPEGs that resolve relative to the workshop page',()=>{
 const page=new URL('../index.html',import.meta.url);
 for(const src of [...Object.values(illustrations),aircraftImage]){
  assert.match(src,/^assets\/[a-z-]+\.jpg$/);
  const bytes=readFileSync(new URL(src,page));
  assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff',src);
 }
 for(const name of ['illustrations','aircraft-art']){
  const source=readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/data:image|base64,/i);
 }
});

test('Each question and reveal references only its own artwork',()=>{
 const pictures=[
  ['motor',illustrations.motorcycles,illustrations.salvage],
  ['building',illustrations.buildings,illustrations.demolition],
  ['aircraft',aircraftImage,aircraftImage],
  ['missingAircraft',aircraftImage,aircraftImage]
 ];
 for(const [kind,question,released] of pictures){
  for(const reveal of [false,true]){
   const svg=renderVisual({kind,reveal});
   const refs=Array.from(svg.matchAll(/<image\b[^>]*?\bhref="([^"]+)"/g),m=>m[1]);
   assert.deepEqual([...new Set(refs)],[reveal?released:question],kind);
   assert.doesNotMatch(svg,/data:image/i);
  }
 }
});
