import test from 'node:test';
import assert from 'node:assert/strict';
import {modules} from '../js/modules.js';
import {rowSample,drawRows} from '../js/sampling.js';
import {renderVisual} from '../js/visuals.js';

const [map,draw]=modules.A1.frames;
const {points}=map.visual;
test('A1 selects one of the four original rows from each neighbourhood',()=>{
 assert.equal(draw.showOnDashboard,true);
 assert.equal(draw.visual.points,points);
 for(let i=0;i<8;i++){
  const rows=drawRows();
  assert.equal(rows.length,4);
  assert.ok(rows.every(r=>Number.isInteger(r)&&r>=0&&r<4));
 }
 const hits=new Map(points.map(p=>[p,0]));
 let total=0;
 const frequencies={};
 for(let i=0;i<256;i++){
  const rows=Array.from({length:4},(_,j)=>(i>>(j*2))&3);
  const s=rowSample(points,rows);
  const selected=s.areas.flatMap((a,j)=>{
   const line=a.lines[a.pick];
   assert.equal(line.length,5);
   for(let k=0;k<5;k++){
    const p=line[k];
    assert.equal(p,points[j*20+rows[j]*5+k]);
    hits.set(p,hits.get(p)+1);
   }
   return line;
  });
  assert.equal(new Set(selected).size,20);
  assert.equal(s.size,20);
  assert.equal(s.cases,selected.filter(p=>p[2]).length);
  assert.equal(s.estimate,100*s.cases/20);
  assert.equal(s.prevalence,22.5);
  total+=s.estimate;
  frequencies[s.estimate]=(frequencies[s.estimate]||0)+1;
 }
 assert.deepEqual([...new Set(hits.values())],[64]);
 assert.equal(total/256,22.5);
 assert.deepEqual(frequencies,{20:144,25:96,30:16});
});
test('A1 transfers all 20 original marks without changing status, row or order',()=>{
 for(const rows of [[1,0,1,0],[3,3,0,2],[0,1,2,3],[1,1,1,1]]){
  const v={...draw.visual,rows};
  const html=renderVisual(v);
  const read=key=>Array.from(html.matchAll(new RegExp('data-'+key+'="([0-9-]+)" data-case="(0|1)"','g')),m=>[m[1],m[2]]);
  const people=read('resident'),moved=read('copy');
  assert.equal(people.length,80);assert.equal(moved.length,20);
  assert.deepEqual(moved,people.filter(([id])=>rows[+id[0]]===+id[2]));
  const n=moved.filter(([k,c])=>c==='1').length;
  assert.ok(html.includes(n+' ÷ 20 × 100 = '+n*5+'%'));
  assert.ok(html.includes('18 of 80 = 22.5%'));
  assert.match(renderVisual(v,{motion:false}),/rs-still/);
  assert.equal(renderVisual(v),html);
 }
});
