import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMarketVideo} from '../market-video.mjs';
import {marketCycle,crabGroundQuote,crabCargoQuote} from '../catch-value.mjs';
import {seasonJSON} from '../saves.mjs';

test('only forward price changes play a clip, no repeats, and the popup clears at the end',()=>{
 const panel={hidden:true};
 class Video extends EventTarget {
  clips=[]; ended=false;
  play(){this.clips.push(this.src);return Promise.resolve();}
  pause(){} load(){}
  removeAttribute(k){delete this[k];}
 }
 const video=new Video();
 const controller=createMarketVideo(panel,video,{random:()=>0});
 controller.update('shared-a',2);
 assert.equal(panel.hidden,true);
 controller.update('shared-a',3);
 assert.equal(panel.hidden,false);assert.equal(video.src,'new-price-01.mp4');
 video.ended=true;video.dispatchEvent(new Event('ended'));
 assert.equal(panel.hidden,true);assert.equal(video.src,undefined);
 controller.update('shared-a',2);controller.update('shared-a',3);
 assert.equal(video.clips.length,1);
 controller.update('shared-a',4);
 assert.equal(video.src,'new-price-02.mp4');
 controller.update('shared-b',19);
 assert.equal(panel.hidden,true);assert.equal(video.clips.length,2);
});
test('authoritative market overrides disagreeing local clocks without repricing loaded cargo',()=>{
 const point={id:'test-ground',species:'golden',x:0,y:0};
 const a={x:0,y:0,hour:239,worldHour:239,crabMarketHour:240};
 const b={...a,hour:241,worldHour:241};
 assert.equal(crabGroundQuote(a,point),crabGroundQuote(b,point));
 assert.notEqual(crabGroundQuote(a,point),crabGroundQuote({...a,crabMarketHour:239},point));
 assert.equal(marketCycle(a.crabMarketHour),1);
 assert.equal(crabCargoQuote({...a,cargo:50,crabValue:3250}),65);
 assert.equal('crabMarketHour' in JSON.parse(seasonJSON(a)),false);
});
