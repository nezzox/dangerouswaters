import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {createShop} from '../shop.mjs';
import {advanceVoyage} from '../voyage.mjs';
import {createWake} from '../wake.mjs';

function fixture(t,paused=false){
 const state=createGame();
 state.paused=paused;
 const tabs=['skills','parts','boats','fleet','finance','collection'].map(shopTab=>({...element(),dataset:{shopTab}}));
 const elements=new Map();
 const dialog={...element(),showModal(){this.open=true;},close(){this.open=false;this.events.close();}};
 elements.set('career',dialog);
 const originals=new Map(['document','Option','requestAnimationFrame'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 t.after(()=>{for(const [key,d] of originals){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}});
 globalThis.Option=class {};
 globalThis.requestAnimationFrame=()=>0;
 globalThis.document={
  createElement:element,
  createTreeWalker:()=>({nextNode:()=>null}),
  getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);},
  querySelector:element,
  querySelectorAll:()=>tabs,
 };
 dialog.ownerDocument=globalThis.document;
 return {state,shop:createShop(()=>state,()=>{}),dialog,switchTo:tab=>tabs.find(b=>b.dataset.shopTab===tab).onclick()};
}
function element(){return {dataset:{},style:{},events:{},addEventListener(name,fn){this.events[name]=fn;},append(){},prepend(){},replaceChildren(){},add(){},focus(){},querySelectorAll:()=>[],setAttribute(){}};}

test('Special Catches does not pause an active voyage or clear a later pause',t=>{
 const {state,shop,dialog}=fixture(t);
 shop.open('collection');
 assert.equal(dialog.open,true);
 assert.equal(state.paused,false);
 state.paused=true;
 dialog.close();
 assert.equal(state.paused,true);
});

test('Special Catches preserves a manually paused voyage when opened and closed',t=>{
 const {state,shop,dialog}=fixture(t,true);
 shop.open('collection');
 assert.equal(state.paused,true);
 dialog.close();
 assert.equal(state.paused,true);
});

test('Fleet and Finance keep the simulation clock running while open',t=>{
 const {state,shop,dialog,switchTo}=fixture(t);
 const wake=createWake();
 shop.open('fleet');
 let hour=state.hour;
 assert.equal(dialog.open,true);
 advanceVoyage(state,wake,.1,1);
 assert.ok(state.hour>hour);
 switchTo('finance');
 hour=state.hour;
 advanceVoyage(state,wake,.1,1);
 assert.ok(state.hour>hour);
 dialog.close();
 assert.equal(state.paused,false);
});

test('Harbor Shop tabs leave the simulation running and do not undo a later pause',t=>{
 const {state,shop,dialog,switchTo}=fixture(t);
 const wake=createWake();
 shop.open('skills');
 for(const tab of ['skills','parts','boats','finance','skills']){
  switchTo(tab);
  const hour=state.hour;
  advanceVoyage(state,wake,.1,1);
  assert.ok(state.hour>hour,tab);
 }
 state.paused=true;
 dialog.close();
 assert.equal(state.paused,true);
});

test('opening and closing the Harbor Shop preserves manual pause',t=>{
 const {state,shop,dialog,switchTo}=fixture(t,true);
 shop.open('skills');
 switchTo('parts');switchTo('boats');switchTo('fleet');
 dialog.close();
 assert.equal(state.paused,true);
});

test('Fleet and Finance preserve a manually paused voyage',t=>{
 const {state,shop,dialog,switchTo}=fixture(t,true);
 shop.open('fleet');
 switchTo('finance');
 assert.equal(state.paused,true);
 dialog.close();
 assert.equal(state.paused,true);
});
