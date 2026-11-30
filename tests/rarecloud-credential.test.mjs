import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rareCloudCredential} from '../multiplayer.mjs';
test('multiplayer credential persists separately in the browser and fails closed without storage',()=>{
 const m=new Map(), storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const first=rareCloudCredential(storage);
 assert.match(first,/^[0-9a-f]{32}$/);
 assert.equal(rareCloudCredential(storage),first);
 assert.equal(rareCloudCredential({getItem:()=>null,setItem:()=>{throw Error('blocked');}}),null);
});
