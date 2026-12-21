import test from 'node:test';
import assert from 'node:assert/strict';
import {buildHerald} from '../herald.mjs';
import {createHeraldView} from '../herald-view.mjs';

const landing={id:'09c9e264-794a-4611-9a9c-3aa812571ebf',name:'Captain Lee',boat:'nordvind',port:'dutch',crab:760,salmon:95,crabRate:40,gross:10000,net:8500,bonus:0,capacity:1300};

test('newspaper puts total cargo and actual credited money first in both languages',()=>{
 const en=buildHerald(landing,'en'),sv=buildHerald(landing,'sv');
 assert.match(en.summary,/855 kg.*\$850/);
 assert.match(sv.summary,/855 kg.*850/);
 assert.doesNotMatch(en.summary,/\$1,000|per kg/);
 assert.match(en.byline,/Captain Lee.*Nordvind/i);
 assert.match(sv.amountLabel,/utbetalt/i);
 assert.notEqual(en.headline,sv.headline);
 assert.notEqual(en.quote,sv.quote);
 assert.ok(en.quote.length<125);
});

test('scenario-specific stories credit successful boats and tease empty holds',()=>{
 const bad=buildHerald({...landing,crab:110,salmon:0});
 const good=buildHerald({...landing,crab:1300,salmon:0,crabRate:170});
 const rare=buildHerald({...landing,crab:0,salmon:0,gross:5000,net:5000,bonus:5000});
 assert.deepEqual([bad.tone,good.tone,rare.tone],['light','prime','rare']);
 assert.equal(new Set([bad.quote,good.quote,rare.quote]).size,3);
 assert.match(rare.summary,/0 kg.*\$500/);
});

function stubDOM(){
 class Node{
  children=[];attrs={};hidden=false;
  constructor(tag){this.tagName=tag;}
  setAttribute(name,value){this.attrs[name]=value;}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  after(...nodes){const i=feed.children.indexOf(this);feed.children.splice(i+1,0,...nodes);}
 }
 const body=new Node('body'),feed=new Node('div'),camera=new Node('section');
 feed.append(camera,new Node('p'));body.append(feed);
 return {feed,camera,doc:{body,createElement:tag=>new Node(tag),getElementById:id=>id==='deck-monitor'?camera:null}};
}

test('camera brief spends 30 real seconds on screen, queues the next, ignores duplicates and does not seize focus',()=>{
 const {feed,camera,doc}=stubDOM();let clock=0,timeout,due;
 const view=createHeraldView({doc,language:()=> 'en',schedule:(fn,delay)=>{timeout=fn;due=clock+delay;return 1;},cancel:()=>{timeout=null;}});
 const id2='33c9e264-794a-4611-9a9c-3aa812571ebf',issues=[landing,landing,{...landing,id:id2}];
 const next=()=>issues.shift(),[cam,card,status]=feed.children;
 assert.equal(cam,camera);assert.equal(card.className,'harbor-herald herald-brief');assert.equal(card.hidden,true);
 assert.equal(status.attrs.role,'status');
 view.update('world-a',true,next);
 assert.equal(card.hidden,false);assert.equal(issues.length,2);assert.equal(due,30000);
 assert.match(status.textContent,/855 kg.*\$850/);
 clock=29999;view.update('world-a',true,next);
 assert.equal(card.hidden,false);assert.equal(issues.length,2);
 clock=30000;timeout();assert.equal(card.hidden,true);
 view.update('world-a',true,next);assert.equal(card.hidden,false);assert.equal(issues.length,0);assert.equal(due,60000);
 view.update('world-b',false,next);assert.equal(card.hidden,true);assert.equal(timeout,null);
});

test('another open game screen hides the brief without resetting its real-time timer',()=>{
 const {feed,doc}=stubDOM(),view=createHeraldView({doc,language:()=> 'en',schedule:()=>42,cancel:()=>{}});
 const next=()=>landing;
 view.update('world-a',true,next);assert.equal(feed.children[1].hidden,false);
 view.update('world-a',false,next);assert.equal(feed.children[1].hidden,true);
 view.update('world-a',true,next);assert.equal(feed.children[1].hidden,false);
});
