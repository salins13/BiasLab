import test from 'node:test';
import assert from 'node:assert/strict';
import {allocate,rng,matching,SKIP,foodItems,valid,classify,correlation,pct} from '../js/core.js';
import {modules,defaults,makePrompt,itemNotes} from '../js/modules.js';
import {geography,applicants,hidden,renderVisual} from '../js/visuals.js';
import {roundData,summarize,simulate} from '../js/results.js';
test('Live prompts, reveals and teaching cards survive JSON serialization without dropping fields',()=>{
 for(const [id,m] of Object.entries(modules)){
  const prompts=(m.arms||['All']).map(a=>makePrompt(m,a,0,{},defaults));
  const payload={prompts,frames:m.frames,card:m.card};
  assert.deepEqual(JSON.parse(JSON.stringify(payload)),payload,id);
 }
});
test('All 27 workshop steps have prompts, renderable stages, and valid NHLBI mappings',()=>{
 assert.equal(Object.keys(modules).length,27);
 for(const [id,m] of Object.entries(modules)){
  assert.ok(m.card&&m.frames.length,id);
  for(const a of m.arms||['All']){
   const p=makePrompt(m,a,0,{},defaults);
   assert.ok(p.fields.length,id);
   if(id==='A8'){
    const report=renderVisual(p.visual);
    assert.match(report,/Programme A.*80%.*Programme B.*60%/s);
    assert.equal((report.match(/class="fu-meter"/g)||[]).length,2);
   }else if(p.visual)assert.match(renderVisual(p.visual),/<svg/);
  }
  for(const f of m.frames)if(f.visual){
   const weightedTable=id==='C2'&&f.visual.stage===2;
   assert.match(renderVisual(f.visual),weightedTable?/<table class="coffee-weights">/:/<svg/,id);
  }
  for(const k of ['obs','cc'])for(const i of m.card.items[k])assert.ok(itemNotes[k][i],id);
 }
});
test('Assignment stays stable, approximately balanced, and fresh allocations may differ',()=>{
 const ids=Array.from({length:23},(_,i)=>'u'+i);const a=allocate({},ids,['A','B','C','D'],rng(73)),b=allocate(a,['new'],['A','B','C','D'],rng(27));
 for(const id of ids)assert.equal(a[id],b[id]);const counts=Object.values(b).reduce((m,g)=>(m[g]=(m[g]||0)+1,m),{});assert.deepEqual(Object.values(counts),[6,6,6,6]);
 assert.notDeepEqual(a,allocate({},ids,['A','B','C','D'],rng(3)));
});
test('Matching does not select on recall or reuse controls',()=>{
 const v={q:'Yes',interval:'2–3 days ago',meal:'Lunch'};const matched=matching({a:v,b:v,c:{q:'No'},d:{q:'No'},e:{q:'No'},f:SKIP},2,rng(7));
 assert.equal(matched.matched,1);assert.equal(Object.keys(matched.out).length,3);
 assert.equal(new Set(Object.values(matched.out).map(r=>r.ref)).size,1);
 assert.deepEqual(foodItems('curd rice, Idly, idli, biriyani, idli, name@example.com'),['curd rice','idli','biryani']);
});
test('Synthetic totals, reversals, and exact counts are reproducible',()=>{
 const geo=geography();assert.equal(geo.filter(p=>p[2]).length,18);assert.deepEqual(geography(),geo);
 assert.equal(geo.filter(p=>p[2]&&p[3]===0).length,9);
 assert.equal(hidden(42,15,'star').filter(p=>p[2]==='star').length,15);
 assert.equal(makePrompt(modules.B5,'A',0,{},defaults).visual.points.length,15);
 const p=applicants();assert.ok(Math.abs(correlation(p.pts))<.12);assert.ok(correlation(p.admitted)<-.25);
 assert.ok((68+6)>(18+39)&&68/80<18/20&&6/20<39/80);
 assert.deepEqual([8+6,2+24],[14,26]);assert.ok(40/50>60/100&&40/100<60/100);
 assert.equal(pct(0,0),'—');
});
test('B9 changes only the expert reading for one untimed image',()=>{
 const m=modules.B9;
 assert.deepEqual(m.arms,['A','B']);
 assert.equal(m.stages||1,1);
 const [a,b]=m.arms.map(arm=>makePrompt(m,arm,0,{},defaults));
 assert.equal(a.caption,'An expert marked this test as negative.');
 assert.equal(b.caption,'An expert marked this test as positive.');
 assert.deepEqual({...a,caption:b.caption},b);
 assert.equal(a.fields.length,1);
 assert.equal(a.fields[0].text,'In your opinion, is this test positive or negative?');
 assert.deepEqual(a.fields[0].options,['Positive','Negative']);
 for(const prompt of [a,b]){
  for(const q of ['Positive','Negative'])assert.ok(valid(prompt,{q}));
  for(const q of ['One line','Two lines'])assert.ok(!valid(prompt,{q}));
  assert.ok(valid(prompt,SKIP));
 }
 assert.equal(makePrompt(m,'A',1,[{q:'Positive'}],defaults),null);
 assert.equal(valid(b,{q:'Red majority'}),false);
 assert.equal(a.duration,undefined);
 assert.equal(a.visual.kind,'rapidTest');
 assert.doesNotMatch(JSON.stringify(a),/data:image|base64/i);
 const image=renderVisual(a.visual);
 assert.match(image,/<image\b/);
 assert.ok(image===renderVisual(b.visual));
 assert.equal(m.frames[0].visual.kind,'rapidTest');
 assert.match(m.frames[0].text,/scripted|fictional|invented|made up|created for|assigned|written for/i);
});
test('Classification metrics distinguish true and false positives',()=>{
 assert.deepEqual(classify([{truth:true,answer:'Yes'},{truth:false,answer:'Yes'}],'Yes'),{tp:1,fn:0,tn:0,fp:1,accuracy:'50%',sensitivity:'100%',specificity:'0%'});
});
test('B2 changes only the stated level of training, accepts one mark and compares the two groups',()=>{
 const m=modules.B2;
 const [a,b]=['A','B'].map(arm=>makePrompt(m,arm,0,{},defaults));
 assert.match(a.caption,/MD Community Medicine \(PSM\)/);
 assert.match(b.caption,/A second-year MBBS student/);
 assert.deepEqual({...a,caption:a.caption.replace('MD Community Medicine (PSM)','MBBS')},b);
 assert.doesNotMatch(a.caption,/expectation bias|observer bias|MBBS/i);
 assert.equal(a.fields.length,1);
 for(const q of [0,3,4,7,8,10])assert.ok(valid(a,{q}));
 for(const q of [-1,3.5,11])assert.ok(!valid(a,{q}));
 const run={id:'r',assign:{u:'A',v:'B'}};
 const room={packets:{u:{r_0:a},v:{r_0:b}},answers:{r_0:{u:'{"q":6}',v:'{"q":8}'}}};
 assert.deepEqual(summarize(m,room,run).table.rows.map(row=>[row[0],row[1],Number(row[2])]),[['Group A',1,6],['Group B',1,8]]);
 assert.match(m.frames[0].title,/expectation bias/i);
});
test('B7 asks both groups about meals and changes only the introductory sentence',()=>{
 const [a,b]=['A','B'].map(arm=>makePrompt(modules.B7,arm,0,{},defaults));
 assert.equal(a.caption,'');
 assert.match(b.caption,/Sometimes people forget/);
 assert.deepEqual({...a,caption:b.caption},b);
 assert.equal(a.sensitive,true);
 assert.deepEqual(a.fields[0].options,['Yes','No']);
 assert.match(a.fields[0].text,/eat a meal without washing your hands first/);
 assert.doesNotMatch(JSON.stringify([a,b,modules.B7.frames]),/patient care|not applicable/i);
 assert.ok(valid(a,SKIP));
 assert.ok(valid(b,{q:'Yes'}));
 assert.ok(valid(a,{q:'No'}));
 assert.ok(!valid(a,{q:'Not applicable'}));
});
test('Valid input and conditional branching',()=>{
 assert.equal(makePrompt(modules.B8,'A',1,{0:{q:'No'}},defaults),null);
 assert.equal(makePrompt(modules.B8,'B',1,{0:{q:'Yes'}},defaults),null);
 assert.ok(makePrompt(modules.B8,'B',1,{0:{q:'No'}},defaults));
 assert.equal(makePrompt(modules.A7,'All',1,{0:{q:modules.A7.key[0],stay:'Stop after this round'}},defaults),null);
 assert.equal(makePrompt(modules.D1,'All',1,{0:SKIP},defaults),null);
 const p=makePrompt(modules.B6,'A',0,{},defaults);
 assert.ok(valid(p,SKIP));assert.ok(valid(p,{q:'Watermelon Juice'}));assert.ok(!valid(p,{q:'I don’t remember'}));
 assert.ok(valid(makePrompt(modules.B6Final,'A',0,{},defaults),{q:'I don’t remember'}));
});
test('B8 shows sparse live counts, ignores invalid replies and distinguishes zero from missing follow-ups',()=>{
 const m=modules.B8,r={id:'r',assign:{a:'A',b:'B',c:'B'}};const packets={},answers={r_0:{a:'{"q":"Yes"}',b:'{"q":"No"}',c:'{"q":"invalid"}'},r_1:{b:'{"q":"Yes"}'}};
 for(const [u,a] of Object.entries(r.assign)){packets[u]={r_0:makePrompt(m,a,0,{},defaults)};if(u==='b')packets[u].r_1=makePrompt(m,a,1,{0:{q:'No'}},defaults);}
 const room={packets,answers};
 assert.deepEqual(Object.keys(roundData(room,r,0)),['a','b']);
 const summary=summarize(m,room,r);
 assert.equal(summary.total,2);
 assert.deepEqual(summary.table.rows,[
  ['Group A','1/1 · 100%','1/1 · 100%','Not probed',0],
  ['Group B','0/1 · 0%','1/1 · 100%','1/1 · 100%',0]
 ]);
 assert.deepEqual(summary,summarize(m,room,r,true));
 delete answers.r_1.b;
 assert.deepEqual(summarize(m,room,r).table.rows[1],['Group B','0/1 · 0%','—','—',1]);
 const empty=summarize(m,{},r);
 assert.equal(empty.total,0);
 assert.deepEqual(empty.table.rows[1],['Group B','—','—','—',0]);
});
test('Empty results are handled for welcome drinks and the rapid test',()=>{
 const r={id:'r',assign:{}};
 assert.doesNotThrow(()=>summarize(modules.B6,{},r));
 assert.doesNotThrow(()=>summarize(modules.B9,{},r));
});
test('Mocks remain valid in all first-round forms',()=>{
 for(const m of Object.values(modules)){
  const ids=Array.from({length:25},(_,i)=>'u'+i),r={id:'r',assign:allocate({},ids,m.arms||['All'],rng(7))},room={packets:{}};
  for(const u of ids)room.packets[u]={r_0:makePrompt(m,r.assign[u],0,{},defaults)};
  const v=simulate(m,r,ids,0,room,'sparse');
  assert.ok(Object.keys(v).length>0);
  for(const [u,raw] of Object.entries(v))assert.ok(valid(room.packets[u].r_0,JSON.parse(raw)));
 }
});
