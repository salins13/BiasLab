import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shareProjection,watchProjection} from '../js/projection.js';

function channels(t){
 const groups=new Map();
 class Bus{
  constructor(key){this.peers=groups.get(key)||new Set();this.peers.add(this);groups.set(key,this.peers);}
  postMessage(message){for(const peer of this.peers)if(peer!==this)peer.onmessage?.({data:structuredClone(message)});}
  close(){this.peers.delete(this);}
 }
 const original=globalThis.BroadcastChannel;
 globalThis.BroadcastChannel=Bus;
 t.after(()=>{globalThis.BroadcastChannel=original;});
}
test('a local projector receives only public releases and falls back when the presenter closes',t=>{
 channels(t);
 const drawn=[],watches=[];
 const screen=shareProjection('r','owner');
 const publicFrame={turn:'1',phase:'revealed',result:{frame:{title:'Test'}}};
 screen.send(publicFrame);
 const db={user:'owner',watch(path,fn){watches.push(path);fn({phase:'closed'});return ()=>{};}};
 const stop=watchProjection(db,'r',value=>drawn.push(value),assert.fail);
 t.after(stop);
 assert.deepEqual(drawn,[publicFrame]);
 assert.deepEqual(watches,[]);
 screen.send({phase:'open',turn:'2'});
 assert.equal(drawn[1].turn,'2');
 screen.stop();
 assert.deepEqual(watches,['r/control/projection']);
 assert.equal(drawn[2].phase,'closed');
});
test('a browser without local messaging can project new and legacy sessions',t=>{
 const original=globalThis.BroadcastChannel;
 globalThis.BroadcastChannel=undefined;
 t.after(()=>{globalThis.BroadcastChannel=original;});
 const watched=[],closed=[];
 const backend={user:'owner',watch(path,fn){
  watched.push(path);fn(path==='room/state'?{phase:'open'}:null);
  return ()=>closed.push(path);
 }};
 assert.equal(shareProjection('room','owner'),null);
 let phase;
 const stop=watchProjection(backend,'room',value=>{phase=value.phase;},assert.fail);
 assert.deepEqual(watched,['room/control/projection','room/state']);
 assert.equal(phase,'open');
 stop();assert.deepEqual(closed.sort(),watched);
});
