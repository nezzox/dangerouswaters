import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../simulation.mjs';
import {createShop} from '../shop.mjs';

function fixture(t,paused=false){
 const state=createGame();
 state.paused=paused;
 const tabs=['skills','fleet','collection'].map(shopTab=>({...element(),dataset:{shopTab}}));
 const elements=new Map();
 const dialog={...element(),showModal(){this.open=true;},close(){this.open=false;this.events.close();}};
 elements.set('career',dialog);
 const originals=new Map(['document','Option'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 t.after(()=>{for(const [key,d] of originals){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}});
 globalThis.Option=class {};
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
function element(){return {dataset:{},events:{},addEventListener(name,fn){this.events[name]=fn;},append(){},replaceChildren(){},add(){},focus(){},querySelectorAll:()=>[],setAttribute(){}};}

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

test('switching between the fleet and collection applies only the fleet tab pause',t=>{
 const {state,shop,dialog,switchTo}=fixture(t);
 shop.open('fleet');
 assert.equal(state.paused,true);
 switchTo('collection');
 assert.equal(state.paused,false);
 switchTo('fleet');
 assert.equal(state.paused,true);
 dialog.close();
 assert.equal(state.paused,false);
});
