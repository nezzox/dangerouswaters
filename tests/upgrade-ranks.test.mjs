import test from 'node:test';
import assert from 'node:assert/strict';
import {SKILLS,PARTS,SKILL_SYSTEMS,PART_SYSTEMS} from '../catalog.mjs';
import {createGame} from '../simulation.mjs';
import {buyItem,vesselStats,toggleAutomation} from '../career.mjs';
import {sonarRadius} from '../sonar-signal.mjs';

test('each rank has its own English and Swedish benefit text',()=>{
 for(const [items,groups] of [[SKILLS,SKILL_SYSTEMS],[PARTS,PART_SYSTEMS]]){
  for(const g of groups.filter(g=>g.maxRank!==1)){
   const entries=items.filter(x=>x.key===g.key);
   for(const lang of ['description','descriptionSv']){
    assert.ok(entries.every(x=>typeof x[lang]==='string'&&x[lang].length>5),g.key+' '+lang);
    assert.equal(new Set(entries.map(x=>x[lang])).size,5,g.key+' '+lang);
   }
  }
 }
 const crab=SKILLS.filter(x=>x.key==='crab');
 assert.match(crab[0].description,/chart/i);
 assert.ok(crab.slice(0,3).every(x=>!x.description.includes('migration')));
 assert.match(crab[3].description,/migration/i);
 assert.match(crab[4].description,/Sonar Autolog/);
 for(const x of PARTS.filter(x=>x.key==='sonar'))assert.ok(x.description.includes(sonarRadius({career:{parts:{sonar:x.rank}}})+' m'));
});
test('automation prerequisites match the actions they unlock',()=>{
 const s=createGame();s.money=1e8;
 assert.equal(buyItem(s,'skills','skill-pickupAll-1').ok,false);
 assert.equal(buyItem(s,'skills','skill-intelligentAutoSet-1').ok,false);
 s.career.vesselSkills={autoDeploy:1,autoHaul:1};
 assert.equal(buyItem(s,'skills','skill-intelligentAutoSet-1').ok,false);
 assert.ok(buyItem(s,'parts','part-sonar-1').ok);
 assert.ok(buyItem(s,'skills','skill-intelligentAutoSet-1').ok);
 assert.ok(buyItem(s,'skills','skill-pickupAll-1').ok);
 assert.ok(toggleAutomation(s,'intelligentAutoSet').ok);
 assert.ok(vesselStats(s).intelligentAutoSet);
});
