import test from 'node:test';
import assert from 'node:assert/strict';
import {modules} from '../js/modules.js';
import {presenterNotes,teachingNoteHTML} from '../js/presenter-notes.js';

test('Every demonstration has a private discussion prompt, with drink recall saved for the closing reveal',()=>{
 const ids=Object.keys(modules).filter(id=>id!=='B6');
 assert.deepEqual(Object.keys(presenterNotes).sort(),ids.sort());
 assert.equal(teachingNoteHTML('B6',String),'');
 for(const id of ids){
  const note=presenterNotes[id],html=teachingNoteHTML(id,String);
  assert.match(html,/class="teaching-note"/);
  assert.match(html,/Presenter only/);
  for(const value of [note.name,note.definition,note.example,note.question]){
   assert.ok(value?.trim()&&html.includes(value),'Incomplete note for '+id);
  }
  if(note.related)for(const value of Object.values(note.related))assert.ok(html.includes(value));
  assert.ok(!JSON.stringify(modules[id]).includes(note.example),'Example in shared module '+id);
 }
 assert.match(presenterNotes.A5B.example,/cross-sectional study.*80 years.*lifelong smokers.*died before age 80.*underestimate/i);
 assert.match(presenterNotes.A5B.question,/smoking.*chance of reaching 80/i);
 assert.match(presenterNotes.B3.example,/mineral water/i);
 assert.match(presenterNotes.B2.example,/sanitation award/i);
 assert.match(presenterNotes.B1.related.name,/anchoring/i);
 assert.match(presenterNotes.C1.related.name,/Simpson/);
 assert.match(presenterNotes.B6Final.name,/recall/i);
});
