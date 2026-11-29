import{test}from 'node:test';import assert from 'node:assert/strict';import{BOATS}from '../catalog.mjs';import{solarCharge,electricBurn}from '../energy.mjs';import{createGame,step,service}from '../simulation.mjs';import{vesselStats}from '../career.mjs';import{restoreSeason,seasonJSON}from '../saves.mjs';import{BERTH}from '../harbor.mjs';
test('nine premium electric hulls have batteries, solar panels and expensive commissioning',()=>{const boats=BOATS.filter(b=>b.powertrain==='electric');assert.equal(boats.length,9);for(const b of boats){assert(b.tank>20000&&b.solarKw>0&&b.price>1e7);assert.equal(b.group,'Electric / solar');assert(b.name.includes(' E '));}});
test('solar can support idle loads but never full-speed propulsion',()=>{const b=BOATS.find(b=>b.powertrain==='electric'),stats={...b,fuelUse:1};assert.equal(solarCharge(stats,0,{front:0},3600),0);assert.equal(solarCharge(stats,12,{front:0},3600),b.solarKw);assert(electricBurn(1,stats,3600)>b.solarKw);assert(electricBurn(0,stats,3600)<b.solarKw);assert(solarCharge(stats,12,{front:1},3600)<b.solarKw);});
test('electric boats charge in sunlight at berth and accept shore charging as energy service',()=>{const s=createGame();s.career.boat=BOATS.find(b=>b.powertrain==='electric').id;Object.assign(s,BERTH,{fuel:1000,hour:12,paused:false,moored:{...BERTH},weatherOverride:'calm',money:1e7});for(let i=0;i<20;i++)step(s,1);assert(s.fuel>1000);service(s,'fuel');assert.equal(s.fuel,vesselStats(s).tank);});
test('legacy diesel fill fractions migrate once to newly electric catalog hulls',()=>{const s=createGame(),b=BOATS.find(b=>b.powertrain==='electric'),m=/boat-(\d+)-(\d+)/.exec(b.id),oldTank=650+(Number(m[1])-1)*65+(Number(m[2])-1)*160;s.career.boat=b.id;s.fuel=oldTank*.5;delete s.energySchema;const loaded=restoreSeason(JSON.parse(JSON.stringify(s)));assert.equal(loaded.fuel,vesselStats(loaded).tank*.5);const again=restoreSeason(JSON.parse(seasonJSON(loaded)));assert.equal(again.fuel,loaded.fuel);});

test('solar readout is the same power used for battery charging, with true zero at night',async()=>{
 const {solarPower}=await import('../energy.mjs');
 const stats={powertrain:'electric',solarKw:70};
 assert.equal(solarPower(stats,12,{front:0}),70);
 assert.equal(solarPower(stats,18,{front:0}),0);
 assert.equal(solarPower(stats,23,{front:0}),0);
 assert(Math.abs(solarPower(stats,32,{front:0})-35)<1e-9);
 assert(solarPower(stats,12,{front:1})<solarPower(stats,12,{front:0}));
 assert.equal(solarPower({powertrain:'diesel',solarKw:70},12,{front:0}),0);
 assert.equal(solarCharge(stats,12,{front:.4},1800),solarPower(stats,12,{front:.4})/2);
});
