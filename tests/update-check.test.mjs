import {test} from 'node:test';import assert from 'node:assert/strict';import {createUpdateChecker,newerVersion} from '../update-check.mjs';import {createMessageQueue} from '../message-queue.mjs';
test('release comparison accepts only later semantic versions, including digit boundaries',()=>{assert(newerVersion('0.19.0','0.18.9'));assert(newerVersion('0.18.10','0.18.9'));for(const v of ['0.18.4','0.18.3','bad','<script>','99'])assert(!newerVersion(v,'0.18.4'));});
test('an already-running client discovers a new deployment once per release without reloading',async()=>{let time=0,version='0.18.4',calls=0;const notices=[],checker=createUpdateChecker({currentVersion:'0.18.4',now:()=>time,notify:v=>notices.push(v),fetcher:async(url,options)=>{calls++;assert.equal(options.cache,'no-store');assert(url.includes('check='));return {ok:true,text:async()=>JSON.stringify({version})};}});await checker.check();version='0.18.5';time=60000;assert(await checker.check());await checker.check();time+=60000;await checker.check();assert.deepEqual(notices,['0.18.5']);assert.equal(calls,3);version='0.18.6';time+=60000;await checker.check();assert.deepEqual(notices,['0.18.5','0.18.6']);});
test('offline, invalid and old release responses do not interrupt the game',async()=>{for(const fetcher of [async()=>{throw Error('offline');},async()=>({ok:false}),async()=>({ok:true,text:async()=>'<html>offline</html>'}),async()=>({ok:true,text:async()=>JSON.stringify({version:'0.18.3'})})]){const checker=createUpdateChecker({currentVersion:'0.18.4',notify:()=>assert.fail('unexpected notice'),fetcher});assert.equal(await checker.check(),false);}});
test('update notice uses the popup queue without displacing fleet or repair messages',()=>{const q=createMessageQueue();q.enqueue({kind:'update',text:'New release: Ctrl+F5'});q.collect({log:[{kind:'fleet',text:'Captain request'}]});assert.equal(q.next().kind,'update');assert.equal(q.next().kind,'fleet');assert.equal(q.next(),null);});

test('update callback receives bounded bilingual release notes and popup text includes the selected language',async()=>{const {formatUpdateNotice}=await import('../update-check.mjs');let received;const notes={en:['New feature'],sv:['Ny funktion',12,'x'.repeat(1000)]},checker=createUpdateChecker({currentVersion:'0.18.4',notify:(v,n)=>received={v,n},fetcher:async()=>({ok:true,text:async()=>JSON.stringify({version:'0.18.5',notes})})});assert(await checker.check());assert.equal(received.v,'0.18.5');assert.equal(received.n.sv.length,2);assert(received.n.sv[1].length<=180);const text=formatUpdateNotice(received.v,received.n,'sv');assert(text.includes('Ny funktion'));assert(text.includes('Ctrl+F5'));assert(!text.includes('New feature'));assert(formatUpdateNotice('0.18.5',{},'en').includes('Ctrl+F5'));});

test('automatic refresh waits for a safe uninterrupted countdown and successful saving',async()=>{
 const {createAutoReload}=await import('../update-check.mjs');const actions=[];
 let safe=false,writes=false;
 const update=createAutoReload({safe:()=>safe,save:()=>writes,announce:v=>actions.push(v),reload:v=>actions.push('reload '+v)});
 update.offer('0.18.96');
 update.tick(0);assert.deepEqual(actions,[]);
 safe=true;update.tick(500);
 safe=false;update.tick(1500);
 safe=true;update.tick(2500);update.tick(4400);
 assert.deepEqual(actions,['0.18.96','0.18.96']);
 update.tick(4500);assert.equal(actions.length,2);
 writes=true;update.tick(15000);update.tick(17000);update.tick(20000);
 assert.deepEqual(actions,['0.18.96','0.18.96','0.18.96','reload 0.18.96']);
});

test('automatic refresh does not loop if the previous navigation still served an old client',async()=>{
 const {createAutoReload,takeUpdateResume}=await import('../update-check.mjs');
 const u=createAutoReload({attempted:'0.18.96',safe:()=>true,save:()=>true,announce:()=>assert.fail(),reload:()=>assert.fail()});
 u.offer('0.18.96');u.tick(0);u.tick(5000);
 assert.deepEqual(takeUpdateResume({version:'0.18.96',paused:false,at:100},'0.18.96',200),{paused:false});
 assert.equal(takeUpdateResume({version:'0.18.96',paused:true,at:100},'0.18.95',200),null);
 assert.equal(takeUpdateResume({version:'0.18.96',paused:true,at:100},'0.18.96',400000),null);
});

test('returning player receives just missed, installed releases in descending order',async()=>{
 const {installedUpdates}=await import('../update-check.mjs');
 const releases=['0.18.102','0.18.100','0.18.99','0.18.110'].map(version=>({version,notes:{en:[version]}}));
 assert.deepEqual(installedUpdates(releases,'0.18.102','0.18.99').map(r=>r.version),['0.18.102','0.18.100']);
 assert.deepEqual(installedUpdates(releases,'0.18.102',null).map(r=>r.version),['0.18.102']);
 assert.deepEqual(installedUpdates(releases,'0.18.102','0.18.102'),[]);
});
