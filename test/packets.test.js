import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,modules,makePrompt} from '../js/modules.js';
import {encodePrompt,decodePrompt} from '../js/packets.js';
import {previewInput} from '../js/presentation.js';

const transmit=packet=>JSON.parse(JSON.stringify(packet));
function roundTrip(id,group,stage=0,opts=defaults,own=previewInput(modules[id],group,stage).own){
 const m=modules[id],packet=makePrompt(m,group,stage,own,opts);
 const wire=encodePrompt(packet,m,group,stage,opts);
 const restored=decodePrompt(transmit(wire));
 assert.equal(JSON.stringify(restored),JSON.stringify(packet),id+' '+group+' '+stage);
 return {packet,wire,restored};
}

test('all assigned prompts round-trip exactly, including private messages and follow-ups',()=>{
 for(const [id,m] of Object.entries(modules)){
  for(const group of m.arms||['All']){
   for(let stage=0;stage<(m.stages||1);stage++){
    const {packet,wire}=roundTrip(id,group,stage);
    if(!packet)continue;
    if(packet.drinkRecall||!makePrompt(m,group,stage,{},defaults)){
     assert.equal(wire,packet);
    }else{
     assert.equal(wire.id,id);
     assert.equal(wire.v,1);
     assert.ok(JSON.stringify(wire).length<JSON.stringify(packet).length);
    }
   }
  }
 }
 assert.equal(roundTrip('B6','B').restored.drinkGroup,'B');
 assert.deepEqual(roundTrip('B10','A').wire,roundTrip('B10','B').wire);
 assert.notDeepEqual(roundTrip('B3','A').wire,roundTrip('B3','B').wire);
});

test('changing and restoring pilot settings preserves timing, spot positions and star counts',()=>{
 const custom={stars:21,spots:26,spotTime:11};
 for(const id of ['B4','B5']){
  for(const group of ['A','B']){
   const {wire,packet}=roundTrip(id,group,0,custom);
   assert.deepEqual(wire.o,id==='B4'?{stars:21}:{spots:26,spotTime:11});
   assert.equal(wire,roundTrip(id,group,0,custom).wire);
   const baseline=roundTrip(id,group).wire;
   assert.equal(baseline.o,undefined);
   assert.deepEqual(decodePrompt(transmit(wire)),packet);
   assert.deepEqual(decodePrompt(baseline),makePrompt(modules[id],group,0,{},defaults));
  }
 }
});

test('personal responses and previous deployments use the original full packet',()=>{
 for(const q of ['Yes','No']){
  const {packet,wire}=roundTrip('B10','B',1,defaults,[{q}]);
  assert.equal(wire,packet);
  assert.equal(wire.preselected,q);
 }
 const legacy={...makePrompt(modules.A1,'A',0,{},defaults),caption:'A previous question'};
 assert.equal(encodePrompt(legacy,modules.A1,'A',0,defaults),legacy);
 assert.equal(decodePrompt(legacy),legacy);
 assert.equal(encodePrompt(null,modules.B8,'A',1,defaults),null);
 assert.equal(decodePrompt(null),null);
 assert.equal(decodePrompt(undefined),null);
});

test('stale versions, mismatched content and unavailable variants cannot display a different question',()=>{
 const {wire}=roundTrip('A1','A');
 for(const update of [{v:2},{id:'removed'},{h:'old'},{a:1},{s:9},{a:12}]){
  assert.throws(()=>decodePrompt({...wire,...update}),{code:'prompt-version'});
 }
});

test('case prompts and map labels read naturally after the workshop introduction',async()=>{
 const {renderVisual}=await import('../js/visuals.js');
 for(const [id,m] of Object.entries(modules)){
  for(const group of m.arms||['All']){
   for(let stage=0;stage<(m.stages||1);stage++){
    const {restored:p}=roundTrip(id,group,stage);
    if(!p)continue;
    const visual=p.visual?renderVisual(p.visual,{motion:false}):'';
    const text=[p.caption,p.questionTitle,JSON.stringify(p.fields),visual].join(' ');
    assert.doesNotMatch(text,/\b(simulat(?:ed|ion)|fictional|synthetic|fictitious|hypothetical)\b/i,id+' '+group+' '+stage);
    if(id==='A10')assert.match(p.caption,/outbreak at a college hostel in Chennai, 12 students from the same wing/);
    if(id==='B10')assert.match(visual,/WARD MAP/);
   }
  }
 }
});
